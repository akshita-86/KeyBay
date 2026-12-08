"""Mechanic MPI endpoints: Step 1 (parse-preview) and Step 2 (confirm-lookup)."""

import asyncio
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import PartCatalog, RepairOrder, SpecialOrderRequest
from app.db.session import AsyncSessionLocal, get_db
from app.schemas.mpi import (
    ConfirmLookupRequest,
    ParsePreviewRequest,
    ParsePreviewResponse,
    PartOptionDTO,
)
from app.schemas.sor import QueueItemDTO, serialize_sor_to_dto
from app.services.note_parser import match_catalog_part, parse_note_with_gemini
from app.services.order_service import find_equivalent_part
from app.services.pii_scrubber import scrub_pii
from app.services.store_lookup import lookup_all_stores
from app.services.vin_decoder import VinDecodedInfo, decode_vin
from app.services.warranty_rules import validate_order_compliance
from app.ws.manager import ws_manager

router = APIRouter(prefix="/api/mpi", tags=["mpi"])


@router.post("/parse-preview", response_model=ParsePreviewResponse)
async def parse_preview(
    payload: ParsePreviewRequest,
    db: AsyncSession = Depends(get_db),
) -> ParsePreviewResponse:
    """Scrub PII, decode VIN via NHTSA, parse note with Gemini, and return SKU preview."""
    ro = await db.scalar(select(RepairOrder).where(RepairOrder.id == payload.ro_id))
    if ro is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Repair Order {payload.ro_id} not found.",
        )

    scrub_result = scrub_pii(payload.raw_note)
    ro_vin_context = VinDecodedInfo(
        vin=ro.vin,
        year=ro.vehicle_year,
        make=ro.vehicle_make,
        model=ro.vehicle_model,
        trim=ro.vehicle_trim,
        drive_type="",
        engine_displacement="",
        source="ro_fallback",
    )

    try:
        nhtsa_vin_info, parsed_note = await asyncio.gather(
            decode_vin(
                ro.vin,
                fallback_year=ro.vehicle_year,
                fallback_make=ro.vehicle_make,
                fallback_model=ro.vehicle_model,
                fallback_trim=ro.vehicle_trim,
            ),
            parse_note_with_gemini(scrub_result.scrubbed_note, ro_vin_context),
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini parsing failed: {exc}",
        ) from exc

    catalog = list((await db.scalars(select(PartCatalog))).all())
    best_part, trim_confidence, alternatives = match_catalog_part(
        parsed_note, nhtsa_vin_info, catalog, ro_type=ro.ro_type
    )

    warranty_hint = (
        "OEM Warranty RO: Only OEM parts are searched and permitted."
        if ro.ro_type == "OEM_WARRANTY"
        else "Customer Pay RO: Both OEM and Aftermarket quotes will be sent to Advisor & Parts."
    )

    return ParsePreviewResponse(
        ro_id=ro.id,
        ro_number=ro.ro_number,
        ro_type=ro.ro_type,
        scrubbed_note=scrub_result.scrubbed_note,
        redacted_items=scrub_result.redacted_items,
        redacted_count=scrub_result.redacted_count,
        vin_decoded=nhtsa_vin_info.to_dict(),
        parsed_part=parsed_note.model_dump(),
        matched_sku=best_part.sku,
        matched_part_name=best_part.name,
        part_brand_type=best_part.part_brand_type,
        trim_confidence=trim_confidence,
        alternatives=[
            PartOptionDTO(
                sku=p.sku,
                name=p.name,
                category=p.category,
                part_brand_type=p.part_brand_type,
                list_price=float(p.list_price),
            )
            for p in alternatives
        ],
        warranty_rule_hint=warranty_hint,
    )


@router.post("/confirm-lookup", response_model=QueueItemDTO)
async def confirm_lookup(
    payload: ConfirmLookupRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> QueueItemDTO:
    """Run parallel 3-store stock/price/ETA lookup and broadcast live sync over WS."""
    ro = await db.scalar(select(RepairOrder).where(RepairOrder.id == payload.ro_id))
    if ro is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Repair Order {payload.ro_id} not found.",
        )

    part = await db.scalar(
        select(PartCatalog).where(PartCatalog.sku == payload.confirmed_sku)
    )
    if part is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Part SKU '{payload.confirmed_sku}' not found in catalog.",
        )

    compliance = validate_order_compliance(ro.ro_type, part.part_brand_type)
    if not compliance.allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=compliance.reason,
        )

    session_factory = getattr(request.app.state, "session_factory", AsyncSessionLocal)

    # On CUSTOMER_PAY ROs, look up both OEM and Aftermarket equivalents in parallel.
    equiv_part: PartCatalog | None = None
    if ro.ro_type == "CUSTOMER_PAY":
        try:
            equiv_part = await find_equivalent_part(db, part)
        except HTTPException:
            equiv_part = None

    if equiv_part is not None:
        store_quotes, equiv_quotes = await asyncio.gather(
            lookup_all_stores(session_factory, part.id),
            lookup_all_stores(session_factory, equiv_part.id),
        )
        raw_options = [
            {
                "sku": part.sku,
                "part_name": part.name,
                "part_brand_type": part.part_brand_type,
                "store_quotes": store_quotes,
            },
            {
                "sku": equiv_part.sku,
                "part_name": equiv_part.name,
                "part_brand_type": equiv_part.part_brand_type,
                "store_quotes": equiv_quotes,
            },
        ]
        # Present OEM first, Aftermarket second for consistent Advisor comparison.
        raw_options.sort(key=lambda opt: 0 if opt["part_brand_type"] == "OEM" else 1)
    else:
        store_quotes = await lookup_all_stores(session_factory, part.id)
        raw_options = [
            {
                "sku": part.sku,
                "part_name": part.name,
                "part_brand_type": part.part_brand_type,
                "store_quotes": store_quotes,
            }
        ]

    vin_payload = dict(payload.vin_decoded or {})
    vin_payload["_brand_options"] = raw_options

    default_store = next(
        (q for q in store_quotes if q["qty_on_hand"] > 0),
        store_quotes[0] if store_quotes else None,
    )

    sor = SpecialOrderRequest(
        ro_id=ro.id,
        raw_note_scrubbed=payload.scrubbed_note,
        parsed_part_name=part.name,
        parsed_position=payload.parsed_position,
        parsed_symptom=payload.parsed_symptom or "inspection replacement",
        urgency=payload.urgency,
        matched_part_id=part.id,
        matched_sku=part.sku,
        trim_confidence=payload.trim_confidence,
        vin_decoded_json=vin_payload,
        store_quotes_json=store_quotes,
        status="QUEUED",
        selected_store_id=default_store["store_id"] if default_store else None,
        total_cost=(
            Decimal(str(default_store["total_cost"])) if default_store else None
        ),
        eta_minutes=default_store["eta_minutes"] if default_store else None,
    )
    db.add(sor)
    await db.commit()

    loaded_sor = await db.scalar(
        select(SpecialOrderRequest)
        .options(
            selectinload(SpecialOrderRequest.repair_order),
            selectinload(SpecialOrderRequest.matched_part),
            selectinload(SpecialOrderRequest.selected_store),
        )
        .where(SpecialOrderRequest.id == sor.id)
    )
    assert loaded_sor is not None
    dto = serialize_sor_to_dto(loaded_sor)
    await ws_manager.broadcast("sor.synced", dto.model_dump(mode="json"))
    return dto

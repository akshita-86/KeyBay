"""Service Advisor approval and Parts Manager queue action endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import OrderAuditLog, PartCatalog, RepairOrder, SpecialOrderRequest
from app.db.session import AsyncSessionLocal, get_db
from app.schemas.sor import (
    AdvisorApprovalRequest,
    QueueItemDTO,
    SorActionRequest,
    serialize_sor_to_dto,
)
from app.services.order_service import apply_part_to_sor, execute_sor_action
from app.services.store_lookup import lookup_all_stores
from app.services.warranty_rules import validate_order_compliance
from app.ws.manager import ws_manager

router = APIRouter(prefix="/api", tags=["sor"])


def _sor_with_relations_query():
    return (
        select(SpecialOrderRequest)
        .options(
            selectinload(SpecialOrderRequest.repair_order),
            selectinload(SpecialOrderRequest.matched_part),
            selectinload(SpecialOrderRequest.selected_store),
        )
        .execution_options(populate_existing=True)
    )


@router.get("/sor/queue", response_model=list[QueueItemDTO])
async def get_sor_queue(db: AsyncSession = Depends(get_db)) -> list[QueueItemDTO]:
    """Return all Special Order Requests for initial hydration of all 3 screens."""
    stmt = _sor_with_relations_query().order_by(SpecialOrderRequest.created_at.desc())
    rows = (await db.scalars(stmt)).all()
    return [serialize_sor_to_dto(row) for row in rows]


@router.post("/advisor/approval")
async def update_advisor_approval(
    payload: AdvisorApprovalRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Toggle Service Advisor Customer Approval (and optional OEM/Aftermarket choice)."""
    ro = await db.scalar(select(RepairOrder).where(RepairOrder.id == payload.ro_id))
    if ro is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Repair Order {payload.ro_id} not found.",
        )

    if payload.sor_id is not None and payload.preferred_sku:
        sor = await db.scalar(
            select(SpecialOrderRequest).where(SpecialOrderRequest.id == payload.sor_id)
        )
        candidate = await db.scalar(
            select(PartCatalog).where(PartCatalog.sku == payload.preferred_sku)
        )
        if sor is None or candidate is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="SOR or preferred part SKU not found.",
            )
        compliance = validate_order_compliance(ro.ro_type, candidate.part_brand_type)
        if not compliance.allowed:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=compliance.reason,
            )

        if sor.matched_sku != candidate.sku and sor.status != "ORDERED":
            cached_options = (sor.vin_decoded_json or {}).get("_brand_options", [])
            matched_opt = next(
                (opt for opt in cached_options if opt.get("sku") == candidate.sku),
                None,
            )
            if matched_opt:
                quotes = matched_opt["store_quotes"]
            else:
                session_factory = getattr(
                    request.app.state, "session_factory", AsyncSessionLocal
                )
                quotes = await lookup_all_stores(session_factory, candidate.id)
            apply_part_to_sor(sor, candidate, quotes)

    ro.customer_approval_status = payload.approval_status
    if payload.sor_id is not None:
        db.add(
            OrderAuditLog(
                sor_id=payload.sor_id,
                actor_role="service_advisor",
                action=f"CUSTOMER_{payload.approval_status}",
                details_json={
                    "ro_number": ro.ro_number,
                    "preferred_sku": payload.preferred_sku,
                },
            )
        )
    await db.commit()

    stmt = _sor_with_relations_query().where(SpecialOrderRequest.ro_id == ro.id)
    updated_sors = [serialize_sor_to_dto(item) for item in (await db.scalars(stmt)).all()]

    event_payload = {
        "ro_id": ro.id,
        "ro_number": ro.ro_number,
        "approval_status": ro.customer_approval_status,
        "updated_sors": [s.model_dump(mode="json") for s in updated_sors],
    }
    await ws_manager.broadcast("advisor.approval_updated", event_payload)
    return event_payload


@router.post("/sor/action", response_model=QueueItemDTO)
async def handle_sor_action(
    payload: SorActionRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> QueueItemDTO:
    """Execute Parts Manager 2-keystroke action with OEM warranty rules & row locks."""
    session_factory = getattr(request.app.state, "session_factory", AsyncSessionLocal)
    sor = await execute_sor_action(
        session=db,
        session_factory=session_factory,
        sor_id=payload.sor_id,
        action=payload.action,
        store_id=payload.store_id,
        substitute_sku=payload.substitute_sku,
    )

    loaded = await db.scalar(
        _sor_with_relations_query().where(SpecialOrderRequest.id == sor.id)
    )
    assert loaded is not None
    dto = serialize_sor_to_dto(loaded)
    await ws_manager.broadcast("sor.action_completed", dto.model_dump(mode="json"))
    return dto

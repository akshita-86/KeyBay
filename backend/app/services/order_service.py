"""Transactional Parts Manager ordering, substitution, hold, and locking service."""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import selectinload

from app.db.models import (
    OrderAuditLog,
    PartCatalog,
    RepairOrder,
    SpecialOrderRequest,
    Store,
    StoreInventory,
)
from app.services.store_lookup import lookup_all_stores
from app.services.warranty_rules import validate_order_compliance


async def _load_sor_locked(
    session: AsyncSession,
    sor_id: uuid.UUID,
) -> SpecialOrderRequest:
    """Fetch a SpecialOrderRequest using SELECT ... FOR UPDATE NOWAIT in PostgreSQL."""
    stmt = (
        select(SpecialOrderRequest)
        .options(
            selectinload(SpecialOrderRequest.repair_order),
            selectinload(SpecialOrderRequest.matched_part),
            selectinload(SpecialOrderRequest.selected_store),
        )
        .where(SpecialOrderRequest.id == sor_id)
        .with_for_update(nowait=True)
    )
    try:
        sor = (await session.execute(stmt)).scalar_one_or_none()
    except DBAPIError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Order row is currently locked by another transaction. Please retry.",
        ) from exc

    if sor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"SpecialOrderRequest {sor_id} not found.",
        )
    return sor


async def find_equivalent_part(
    session: AsyncSession,
    current_part: PartCatalog,
    substitute_sku: str | None = None,
) -> PartCatalog:
    """Find requested substitute SKU or toggle between OEM and Aftermarket equivalent."""
    if substitute_sku:
        part = await session.scalar(
            select(PartCatalog).where(PartCatalog.sku == substitute_sku)
        )
    elif current_part.part_brand_type == "OEM":
        part = await session.scalar(
            select(PartCatalog).where(PartCatalog.oem_equivalent_sku == current_part.sku)
        )
    else:
        part = await session.scalar(
            select(PartCatalog).where(PartCatalog.sku == current_part.oem_equivalent_sku)
        )

    if part is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No equivalent substitute SKU is available for this part.",
        )
    return part


def apply_part_to_sor(
    sor: SpecialOrderRequest,
    part: PartCatalog,
    quotes: list[dict],
) -> None:
    """Apply a part selection and its 3-store quotes onto a SpecialOrderRequest."""
    sor.matched_part_id = part.id
    sor.matched_sku = part.sku
    sor.parsed_part_name = part.name
    sor.store_quotes_json = quotes
    if quotes:
        best = next((q for q in quotes if q["qty_on_hand"] > 0), quotes[0])
        sor.selected_store_id = best["store_id"]
        sor.total_cost = Decimal(str(best["total_cost"]))
        sor.eta_minutes = int(best["eta_minutes"])


def _pick_store_from_quotes(quotes: list[dict], target: str) -> dict:
    """Pick Main Shop ('MAIN') or best Sister Store ('SISTER') from cached quotes."""
    if target == "MAIN":
        candidates = [q for q in quotes if q["is_main"]]
    else:
        candidates = [q for q in quotes if not q["is_main"]]

    if not candidates:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No quote found for store group '{target}'.",
        )
    in_stock = [q for q in candidates if q["qty_on_hand"] > 0]
    return in_stock[0] if in_stock else candidates[0]


async def execute_sor_action(
    session: AsyncSession,
    session_factory: async_sessionmaker[AsyncSession],
    sor_id: uuid.UUID,
    action: str,
    store_id: int | None = None,
    substitute_sku: str | None = None,
) -> SpecialOrderRequest:
    """Execute a Parts Manager queue action inside a locked database transaction."""
    async with session.begin():
        sor = await _load_sor_locked(session, sor_id)
        ro: RepairOrder = sor.repair_order
        part: PartCatalog = sor.matched_part

        if sor.status == "ORDERED":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This part request has already been ordered.",
            )

        if action == "HOLD":
            sor.status = "HELD"
            sor.version += 1
            session.add(
                OrderAuditLog(
                    sor_id=sor.id,
                    actor_role="parts_manager",
                    action="HOLD",
                    details_json={"ro_number": ro.ro_number, "sku": sor.matched_sku},
                )
            )
            return sor

        if action in {"SELECT_STORE_1", "SELECT_STORE_2"}:
            target = "MAIN" if action == "SELECT_STORE_1" else "SISTER"
            chosen = _pick_store_from_quotes(sor.store_quotes_json, target)
            sor.selected_store_id = chosen["store_id"]
            sor.total_cost = Decimal(str(chosen["total_cost"]))
            sor.eta_minutes = int(chosen["eta_minutes"])
            sor.version += 1
            session.add(
                OrderAuditLog(
                    sor_id=sor.id,
                    actor_role="parts_manager",
                    action=action,
                    details_json={"store_code": chosen["store_code"]},
                )
            )
            return sor

        if action == "SUBSTITUTE":
            candidate_part = await find_equivalent_part(session, part, substitute_sku)
            compliance = validate_order_compliance(
                ro.ro_type, candidate_part.part_brand_type
            )
            if not compliance.allowed:
                session.add(
                    OrderAuditLog(
                        sor_id=sor.id,
                        actor_role="parts_manager",
                        action="WARRANTY_BLOCK",
                        details_json={
                            "ro_type": ro.ro_type,
                            "attempted_sku": candidate_part.sku,
                            "reason": compliance.reason,
                        },
                    )
                )
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=compliance.reason,
                )

            quotes = await lookup_all_stores(session_factory, candidate_part.id)
            apply_part_to_sor(sor, candidate_part, quotes)
            sor.version += 1
            session.add(
                OrderAuditLog(
                    sor_id=sor.id,
                    actor_role="parts_manager",
                    action="SUBSTITUTE",
                    details_json={"new_sku": candidate_part.sku},
                )
            )
            return sor

        if action == "CONFIRM_ORDER":
            if ro.customer_approval_status != "APPROVED":
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Service Advisor approval is required before placing this order.",
                )

            compliance = validate_order_compliance(ro.ro_type, part.part_brand_type)
            if not compliance.allowed:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=compliance.reason,
                )

            target_store_id = store_id or sor.selected_store_id
            if target_store_id is None and sor.store_quotes_json:
                first_available = next(
                    (q for q in sor.store_quotes_json if q["qty_on_hand"] > 0),
                    sor.store_quotes_json[0],
                )
                target_store_id = first_available["store_id"]

            if target_store_id is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No fulfillment store selected for this order.",
                )

            inv_stmt = (
                select(StoreInventory)
                .where(
                    StoreInventory.store_id == target_store_id,
                    StoreInventory.part_id == sor.matched_part_id,
                )
                .with_for_update()
            )
            inventory = (await session.execute(inv_stmt)).scalar_one_or_none()
            if inventory is None or inventory.qty_on_hand < 1:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Selected store is out of stock for this part.",
                )

            store = await session.scalar(select(Store).where(Store.id == target_store_id))
            new_qty = inventory.qty_on_hand - 1
            total_cost = (Decimal(inventory.unit_price) + Decimal(inventory.delivery_fee)).quantize(
                Decimal("0.01")
            )

            # Update cached quote snapshots so UI shows live decremented stock.
            updated_quotes = []
            for quote in sor.store_quotes_json:
                item = dict(quote)
                if item.get("store_id") == target_store_id:
                    item["qty_on_hand"] = new_qty
                updated_quotes.append(item)

            updated_vin_json = dict(sor.vin_decoded_json or {})
            if "_brand_options" in updated_vin_json:
                refreshed_options = []
                for opt in updated_vin_json["_brand_options"]:
                    opt_copy = dict(opt)
                    if opt_copy.get("sku") == sor.matched_sku:
                        opt_copy["store_quotes"] = updated_quotes
                    refreshed_options.append(opt_copy)
                updated_vin_json["_brand_options"] = refreshed_options

            # Atomic conditional updates act as defense-in-depth alongside SELECT FOR UPDATE NOWAIT.
            claim_stmt = (
                update(SpecialOrderRequest)
                .where(
                    SpecialOrderRequest.id == sor.id,
                    SpecialOrderRequest.status != "ORDERED",
                )
                .values(
                    selected_store_id=target_store_id,
                    total_cost=total_cost,
                    eta_minutes=inventory.eta_minutes,
                    status="ORDERED",
                    ordered_at=datetime.now(timezone.utc),
                    version=SpecialOrderRequest.version + 1,
                    store_quotes_json=updated_quotes,
                    vin_decoded_json=updated_vin_json,
                )
                .execution_options(synchronize_session=False)
            )
            try:
                claim_result = await session.execute(claim_stmt)
            except DBAPIError as exc:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Order row is locked by a concurrent request.",
                ) from exc

            if claim_result.rowcount != 1:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This part request has already been ordered.",
                )

            inv_update_stmt = (
                update(StoreInventory)
                .where(
                    StoreInventory.id == inventory.id,
                    StoreInventory.qty_on_hand >= 1,
                )
                .values(qty_on_hand=StoreInventory.qty_on_hand - 1)
                .execution_options(synchronize_session=False)
            )
            inv_result = await session.execute(inv_update_stmt)
            if inv_result.rowcount != 1:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Selected store is out of stock for this part.",
                )

            session.add(
                OrderAuditLog(
                    sor_id=sor.id,
                    actor_role="parts_manager",
                    action="CONFIRM_ORDER",
                    details_json={
                        "ro_number": ro.ro_number,
                        "sku": sor.matched_sku,
                        "store_code": store.code if store else str(target_store_id),
                        "total_cost": float(total_cost),
                    },
                )
            )
            return sor

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported SOR action '{action}'.",
        )

"""Pydantic v2 schemas and shared serializer for Special Order Requests (SOR)."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.db.models import SpecialOrderRequest


class StoreQuoteDTO(BaseModel):
    """Per-store inventory, price, delivery fee, and ETA."""

    store_id: int
    store_code: str
    store_name: str
    is_main: bool
    qty_on_hand: int
    unit_price: float
    delivery_fee: float
    total_cost: float
    eta_minutes: int


class BrandOptionQuotesDTO(BaseModel):
    """3-store quotes grouped by OEM vs Aftermarket part option."""

    sku: str
    part_name: str
    part_brand_type: str
    store_quotes: list[StoreQuoteDTO]


class QueueItemDTO(BaseModel):
    """Unified SOR payload synced across Mechanic, Advisor, and Parts Manager."""

    id: str
    ro_id: int
    ro_number: str
    vin: str
    vehicle_display: str
    ro_type: str
    customer_approval_status: str
    bay_number: str
    mechanic_name: str
    advisor_name: str
    raw_note_scrubbed: str
    parsed_part_name: str
    parsed_position: str
    parsed_symptom: str
    urgency: str
    matched_sku: str
    part_brand_type: str
    oem_equivalent_sku: str | None
    trim_confidence: float
    vin_decoded: dict
    store_quotes: list[StoreQuoteDTO]
    brand_options: list[BrandOptionQuotesDTO] = []
    status: str
    selected_store_id: int | None
    selected_store_code: str | None
    total_cost: float | None
    eta_minutes: int | None
    version: int
    ordered_at: datetime | None
    created_at: datetime


class AdvisorApprovalRequest(BaseModel):
    """Service Advisor customer approval update."""

    ro_id: int
    sor_id: uuid.UUID | None = None
    approval_status: Literal["PENDING", "APPROVED", "DECLINED"]
    preferred_sku: str | None = None


class SorActionRequest(BaseModel):
    """Parts Manager 2-keystroke or button action."""

    sor_id: uuid.UUID
    action: Literal[
        "SELECT_STORE_1",
        "SELECT_STORE_2",
        "SUBSTITUTE",
        "HOLD",
        "CONFIRM_ORDER",
    ]
    store_id: int | None = None
    substitute_sku: str | None = None


class RepairOrderDTO(BaseModel):
    """Repair Order summary for dropdowns and role headers."""

    id: int
    ro_number: str
    vin: str
    vehicle_year: int
    vehicle_make: str
    vehicle_model: str
    vehicle_trim: str
    ro_type: str
    customer_approval_status: str
    bay_number: str
    mechanic_name: str
    advisor_name: str


def serialize_sor_to_dto(sor: SpecialOrderRequest) -> QueueItemDTO:
    """Serialize a loaded SpecialOrderRequest ORM row into QueueItemDTO."""
    ro = sor.repair_order
    part = sor.matched_part
    store = sor.selected_store

    vin_data = dict(sor.vin_decoded_json or {})
    raw_brand_options = vin_data.pop("_brand_options", [])

    return QueueItemDTO(
        id=str(sor.id),
        ro_id=sor.ro_id,
        ro_number=ro.ro_number,
        vin=ro.vin,
        vehicle_display=(
            f"{ro.vehicle_year} {ro.vehicle_make} {ro.vehicle_model} {ro.vehicle_trim}"
        ),
        ro_type=ro.ro_type,
        customer_approval_status=ro.customer_approval_status,
        bay_number=ro.bay_number,
        mechanic_name=ro.mechanic_name,
        advisor_name=ro.advisor_name,
        raw_note_scrubbed=sor.raw_note_scrubbed,
        parsed_part_name=sor.parsed_part_name,
        parsed_position=sor.parsed_position,
        parsed_symptom=sor.parsed_symptom,
        urgency=sor.urgency,
        matched_sku=sor.matched_sku,
        part_brand_type=part.part_brand_type,
        oem_equivalent_sku=part.oem_equivalent_sku,
        trim_confidence=sor.trim_confidence,
        vin_decoded=vin_data,
        store_quotes=[StoreQuoteDTO(**q) for q in (sor.store_quotes_json or [])],
        brand_options=[BrandOptionQuotesDTO(**opt) for opt in raw_brand_options],
        status=sor.status,
        selected_store_id=sor.selected_store_id,
        selected_store_code=store.code if store else None,
        total_cost=float(sor.total_cost) if sor.total_cost is not None else None,
        eta_minutes=sor.eta_minutes,
        version=sor.version,
        ordered_at=sor.ordered_at,
        created_at=sor.created_at,
    )

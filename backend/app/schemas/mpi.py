"""Pydantic v2 schemas for Step 1 (Parse & Preview) and Step 2 (Confirm & Lookup)."""

from pydantic import BaseModel, Field


class ParsePreviewRequest(BaseModel):
    """Mechanic input for scrubbing, VIN decoding, and Gemini part matching."""

    ro_id: int
    raw_note: str = Field(min_length=2, max_length=2000)


class PartOptionDTO(BaseModel):
    """Catalog part option displayed in the Mechanic preview dropdown."""

    sku: str
    name: str
    category: str
    part_brand_type: str
    list_price: float


class ParsePreviewResponse(BaseModel):
    """Preview returned to the Mechanic Tablet before confirming submission."""

    ro_id: int
    ro_number: str
    ro_type: str
    scrubbed_note: str
    redacted_items: list[dict[str, str]]
    redacted_count: int
    vin_decoded: dict
    parsed_part: dict
    matched_sku: str
    matched_part_name: str
    part_brand_type: str
    trim_confidence: float
    alternatives: list[PartOptionDTO]
    warranty_rule_hint: str


class ConfirmLookupRequest(BaseModel):
    """Confirmed part request submitted by the Mechanic for multi-store lookup."""

    ro_id: int
    scrubbed_note: str = Field(min_length=2, max_length=2000)
    confirmed_sku: str
    parsed_part_name: str
    parsed_position: str = "unspecified"
    parsed_symptom: str = ""
    urgency: str = "recommended"
    trim_confidence: float = Field(ge=0.0, le=1.0)
    vin_decoded: dict = Field(default_factory=dict)

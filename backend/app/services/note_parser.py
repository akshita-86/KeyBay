"""Gemini structured-output parser for scrubbed mechanic inspection notes.

Strict AI boundary (per Gemini.md):
- Receives ONLY the PII-scrubbed note and vehicle context.
- Returns structured JSON via Pydantic v2.
- Never writes to the database, approves orders, or decides warranty rules.
"""

from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from app.config import get_settings
from app.db.models import PartCatalog
from app.services.vin_decoder import VinDecodedInfo


class ParsedInspectionNote(BaseModel):
    """Structured part extraction produced by Gemini."""

    part_name: str = Field(description="Standardized automotive part name, e.g. 'Strut Assembly'")
    position: Literal[
        "front_left",
        "front_right",
        "rear_left",
        "rear_right",
        "front",
        "rear",
        "unspecified",
    ] = Field(description="Location of the part on the vehicle")
    symptom: str = Field(description="Short defect description, e.g. 'leaking', 'squeaking'")
    urgency: Literal["safety_critical", "recommended", "routine"]
    suggested_category: Literal[
        "suspension",
        "brakes",
        "electrical",
        "drivetrain",
        "cooling",
        "steering",
        "other",
    ]
    confidence: float = Field(ge=0.0, le=1.0, description="Extraction confidence from 0 to 1")


async def parse_note_with_gemini(
    scrubbed_note: str,
    vin_info: VinDecodedInfo,
) -> ParsedInspectionNote:
    """Parse a PII-scrubbed mechanic note using Gemini structured JSON output."""
    settings = get_settings()
    if not settings.gemini_api_key or settings.gemini_api_key == "your_gemini_api_key_here":
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Set a valid Gemini API key in backend/.env."
        )

    client = genai.Client(api_key=settings.gemini_api_key)
    vehicle_summary = (
        f"{vin_info.year or ''} {vin_info.make} {vin_info.model} {vin_info.trim}".strip()
    )
    prompt = (
        "You are an automotive parts assistant helping parse a mechanic's inspection note.\n"
        f"Vehicle: {vehicle_summary}\n"
        f"Inspection Note (PII already scrubbed): {scrubbed_note}\n\n"
        "Extract the part name, vehicle position, symptom, urgency, category, and confidence."
    )

    response = await client.aio.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ParsedInspectionNote,
            temperature=0.1,
        ),
    )

    if response.parsed is not None:
        return ParsedInspectionNote.model_validate(response.parsed)
    if response.text:
        return ParsedInspectionNote.model_validate_json(response.text)
    raise RuntimeError("Gemini returned an empty response while parsing inspection note.")


def match_catalog_part(
    parsed: ParsedInspectionNote,
    vin_info: VinDecodedInfo,
    catalog: list[PartCatalog],
    ro_type: str = "CUSTOMER_PAY",
) -> tuple[PartCatalog, float, list[PartCatalog]]:
    """Score catalog items against the Gemini extraction and NHTSA trim data.

    On OEM_WARRANTY ROs, filters strictly to OEM parts only.
    On CUSTOMER_PAY ROs, prefers OEM as primary match and includes Aftermarket equivalents.
    """
    if not catalog:
        raise ValueError("Parts catalog is empty; seed the database before matching parts.")

    eligible = (
        [p for p in catalog if p.part_brand_type == "OEM"]
        if ro_type == "OEM_WARRANTY"
        else catalog
    )
    if not eligible:
        eligible = catalog

    position_tokens = parsed.position.replace("_", " ").split()
    part_tokens = parsed.part_name.lower().split()

    def _score(part: PartCatalog) -> float:
        score = 0.0
        haystack = f"{part.name} {part.keywords} {part.category}".lower()

        if part.category == parsed.suggested_category:
            score += 0.35
        for token in part_tokens:
            if len(token) > 2 and token in haystack:
                score += 0.20
        for pos in position_tokens:
            if pos != "unspecified" and pos in haystack:
                score += 0.25
        if part.part_brand_type == "OEM":
            score += 0.05
        return score

    ranked = sorted(eligible, key=_score, reverse=True)
    best_part = ranked[0]

    # Combine Gemini parse confidence with VIN trim completeness for trim_confidence.
    trim_bonus = 0.06 if vin_info.trim else -0.10
    position_penalty = -0.12 if parsed.position == "unspecified" else 0.0
    trim_confidence = round(
        max(0.25, min(0.99, parsed.confidence + trim_bonus + position_penalty)),
        2,
    )

    # Collect OEM/Aftermarket equivalent and top category alternatives for editable preview.
    alternatives = [
        p
        for p in ranked
        if p.id != best_part.id
        and (
            p.oem_equivalent_sku == best_part.sku
            or best_part.oem_equivalent_sku == p.sku
            or p.category == best_part.category
        )
    ][:4]

    return best_part, trim_confidence, alternatives

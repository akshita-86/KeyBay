"""Async client for decoding vehicle VINs via the free NHTSA vPIC API."""

from dataclasses import asdict, dataclass

import httpx

from app.config import get_settings


@dataclass(frozen=True)
class VinDecodedInfo:
    """Normalized vehicle attributes decoded from a 17-character VIN."""

    vin: str
    year: int | None
    make: str
    model: str
    trim: str
    drive_type: str
    engine_displacement: str
    source: str  # "nhtsa_vpic" | "ro_fallback"

    def to_dict(self) -> dict:
        return asdict(self)


# Simple in-memory cache so repeated previews for the same VIN do not re-hit NHTSA.
_vin_cache: dict[str, VinDecodedInfo] = {}


async def decode_vin(
    vin: str,
    fallback_year: int | None = None,
    fallback_make: str = "",
    fallback_model: str = "",
    fallback_trim: str = "",
) -> VinDecodedInfo:
    """Decode a VIN using the NHTSA vPIC API, falling back to RO metadata if unreachable."""
    normalized_vin = vin.strip().upper()
    if normalized_vin in _vin_cache:
        return _vin_cache[normalized_vin]

    settings = get_settings()
    url = f"{settings.nhtsa_base_url.rstrip('/')}/DecodeVinValues/{normalized_vin}?format=json"

    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            payload = response.json()

        results = payload.get("Results") or []
        row = results[0] if results else {}

        year_raw = str(row.get("ModelYear") or "").strip()
        year = int(year_raw) if year_raw.isdigit() else fallback_year
        make = str(row.get("Make") or "").strip() or fallback_make
        model = str(row.get("Model") or "").strip() or fallback_model
        trim = str(row.get("Trim") or "").strip() or fallback_trim
        drive_type = str(row.get("DriveType") or "").strip()
        displacement = str(row.get("DisplacementL") or "").strip()

        if make and model:
            info = VinDecodedInfo(
                vin=normalized_vin,
                year=year,
                make=make,
                model=model,
                trim=trim,
                drive_type=drive_type,
                engine_displacement=displacement,
                source="nhtsa_vpic",
            )
            _vin_cache[normalized_vin] = info
            return info
    except (httpx.HTTPError, ValueError, KeyError):
        pass

    return VinDecodedInfo(
        vin=normalized_vin,
        year=fallback_year,
        make=fallback_make,
        model=fallback_model,
        trim=fallback_trim,
        drive_type="",
        engine_displacement="",
        source="ro_fallback",
    )

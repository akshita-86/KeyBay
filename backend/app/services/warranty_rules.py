"""Pure-Python deterministic OEM warranty compliance rules.

Never delegates warranty decisions to AI.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class ComplianceResult:
    """Outcome of checking whether a part is permitted on a Repair Order."""

    allowed: bool
    code: str = "OK"
    reason: str = ""


def validate_order_compliance(ro_type: str, part_brand_type: str) -> ComplianceResult:
    """Block aftermarket parts whenever the Repair Order is OEM_WARRANTY."""
    if ro_type == "OEM_WARRANTY" and part_brand_type != "OEM":
        return ComplianceResult(
            allowed=False,
            code="OEM_WARRANTY_VIOLATION",
            reason=(
                "Aftermarket parts are blocked on OEM Warranty Repair Orders. "
                "Select an OEM SKU to proceed."
            ),
        )
    return ComplianceResult(allowed=True)

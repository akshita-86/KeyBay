"""Unit tests for pure-Python OEM warranty compliance rules."""

from app.services.warranty_rules import validate_order_compliance


def test_blocks_aftermarket_on_oem_warranty_ro() -> None:
    result = validate_order_compliance("OEM_WARRANTY", "AFTERMARKET")
    assert result.allowed is False
    assert result.code == "OEM_WARRANTY_VIOLATION"


def test_allows_oem_on_oem_warranty_ro() -> None:
    result = validate_order_compliance("OEM_WARRANTY", "OEM")
    assert result.allowed is True
    assert result.code == "OK"


def test_allows_both_oem_and_aftermarket_on_customer_pay_ro() -> None:
    assert validate_order_compliance("CUSTOMER_PAY", "OEM").allowed is True
    assert validate_order_compliance("CUSTOMER_PAY", "AFTERMARKET").allowed is True

"""Unit tests for the regex PII scrubber."""

from app.services.pii_scrubber import scrub_pii


def test_scrubs_phone_email_and_customer_names() -> None:
    raw = "front right strut leaking, call John Doe at (555) 234-9876 or john.doe@example.com"
    result = scrub_pii(raw)

    assert "John Doe" not in result.scrubbed_note
    assert "555" not in result.scrubbed_note
    assert "john.doe@example.com" not in result.scrubbed_note
    assert "[REDACTED_NAME]" in result.scrubbed_note
    assert "[REDACTED_PHONE]" in result.scrubbed_note
    assert "[REDACTED_EMAIL]" in result.scrubbed_note
    assert result.redacted_count == 3


def test_scrubs_honorifics_without_corrupting_automotive_terms() -> None:
    raw = "front right strut leaking on Honda Accord for Mr. Robert Vance, text 555-0192"
    result = scrub_pii(raw)

    assert "front right strut leaking" in result.scrubbed_note
    assert "Honda Accord" in result.scrubbed_note
    assert "Robert Vance" not in result.scrubbed_note
    assert "555-0192" not in result.scrubbed_note
    assert result.redacted_count == 2

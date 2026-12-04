"""Regex-based PII scrubber that removes customer names, phones, and emails before AI/DB use."""

import re
from dataclasses import dataclass


PHONE_PATTERN = re.compile(
    r"(?<!\w)(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}(?!\w)"
    r"|(?<!\w)\d{3}[-.\s]\d{4}(?!\w)"
)
EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
HONORIFIC_NAME_PATTERN = re.compile(
    r"\b(?:Mr|Mrs|Ms|Miss|Dr)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b"
)
CUE_NAME_PATTERN = re.compile(
    r"\b(?:customer|cust|client|caller|owner|call|tell|ask|text|notify|for)\s+"
    r"([A-Z][a-z]{1,25}(?:\s+[A-Z][a-z]{1,25})?)\b"
)

# Common automotive words that should never be treated as a person's name.
NON_NAME_WORDS = {
    "Front",
    "Rear",
    "Left",
    "Right",
    "Driver",
    "Passenger",
    "Honda",
    "Accord",
    "Ford",
    "Fusion",
    "Toyota",
    "Camry",
    "Strut",
    "Brake",
    "Alternator",
    "Bearing",
    "Rotor",
    "Warranty",
    "Bay",
    "Shop",
    "Manager",
    "Advisor",
}


@dataclass(frozen=True)
class ScrubResult:
    """Result returned after scrubbing PII from a mechanic inspection note."""

    scrubbed_note: str
    redacted_items: list[dict[str, str]]

    @property
    def redacted_count(self) -> int:
        return len(self.redacted_items)


def scrub_pii(raw_note: str) -> ScrubResult:
    """Redact phone numbers, email addresses, and customer names from raw_note."""
    redacted: list[dict[str, str]] = []
    text = raw_note

    def _replace_email(match: re.Match[str]) -> str:
        redacted.append({"type": "email", "token": "[REDACTED_EMAIL]"})
        return "[REDACTED_EMAIL]"

    def _replace_phone(match: re.Match[str]) -> str:
        redacted.append({"type": "phone", "token": "[REDACTED_PHONE]"})
        return "[REDACTED_PHONE]"

    def _replace_honorific(match: re.Match[str]) -> str:
        redacted.append({"type": "name", "token": "[REDACTED_NAME]"})
        return "[REDACTED_NAME]"

    def _replace_cued_name(match: re.Match[str]) -> str:
        candidate = match.group(1)
        first_word = candidate.split()[0]
        if first_word in NON_NAME_WORDS:
            return match.group(0)
        redacted.append({"type": "name", "token": "[REDACTED_NAME]"})
        prefix = match.group(0)[: match.start(1) - match.start(0)]
        return f"{prefix}[REDACTED_NAME]"

    text = EMAIL_PATTERN.sub(_replace_email, text)
    text = PHONE_PATTERN.sub(_replace_phone, text)
    text = HONORIFIC_NAME_PATTERN.sub(_replace_honorific, text)
    text = CUE_NAME_PATTERN.sub(_replace_cued_name, text)

    return ScrubResult(scrubbed_note=text.strip(), redacted_items=redacted)

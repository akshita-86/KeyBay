"""Integration tests for Step 1 (parse-preview) and Step 2 (confirm-lookup)."""

from unittest.mock import AsyncMock, patch

import pytest

from app.services.note_parser import ParsedInspectionNote
from app.services.vin_decoder import VinDecodedInfo


@pytest.mark.asyncio
async def test_parse_preview_and_confirm_lookup_flow(client) -> None:
    ros_resp = await client.get("/api/ros")
    assert ros_resp.status_code == 200
    ros = ros_resp.json()
    warranty_ro = next(r for r in ros if r["ro_type"] == "OEM_WARRANTY")

    fake_vin = VinDecodedInfo(
        vin=warranty_ro["vin"],
        year=warranty_ro["vehicle_year"],
        make=warranty_ro["vehicle_make"],
        model=warranty_ro["vehicle_model"],
        trim=warranty_ro["vehicle_trim"],
        drive_type="FWD",
        engine_displacement="3.0",
        source="nhtsa_vpic",
    )
    fake_parsed = ParsedInspectionNote(
        part_name="Strut Assembly",
        position="front_right",
        symptom="leaking",
        urgency="safety_critical",
        suggested_category="suspension",
        confidence=0.91,
    )

    with (
        patch("app.routers.mpi.decode_vin", new=AsyncMock(return_value=fake_vin)),
        patch("app.routers.mpi.parse_note_with_gemini", new=AsyncMock(return_value=fake_parsed)),
        patch("app.routers.mpi.ws_manager.broadcast", new=AsyncMock()) as mock_broadcast,
    ):
        preview_resp = await client.post(
            "/api/mpi/parse-preview",
            json={
                "ro_id": warranty_ro["id"],
                "raw_note": "front right strut leaking, tell Sarah 555-829-1122",
            },
        )
        assert preview_resp.status_code == 200
        preview = preview_resp.json()
        assert "Sarah" not in preview["scrubbed_note"]
        assert "555-829-1122" not in preview["scrubbed_note"]
        assert preview["redacted_count"] == 2
        assert preview["matched_sku"] == "OEM-STR-FR-4401"
        assert preview["trim_confidence"] >= 0.9

        confirm_resp = await client.post(
            "/api/mpi/confirm-lookup",
            json={
                "ro_id": warranty_ro["id"],
                "scrubbed_note": preview["scrubbed_note"],
                "confirmed_sku": preview["matched_sku"],
                "parsed_part_name": preview["matched_part_name"],
                "parsed_position": "front_right",
                "parsed_symptom": "leaking",
                "urgency": "safety_critical",
                "trim_confidence": preview["trim_confidence"],
                "vin_decoded": preview["vin_decoded"],
            },
        )
        assert confirm_resp.status_code == 200
        sor = confirm_resp.json()
        assert sor["status"] == "QUEUED"
        assert len(sor["store_quotes"]) == 3
        mock_broadcast.assert_awaited_once()
        assert mock_broadcast.await_args.args[0] == "sor.synced"

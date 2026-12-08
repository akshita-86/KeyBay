"""Integration tests for Step 3: OEM Warranty blocks, Advisor sync, and order locks."""

import asyncio
from unittest.mock import AsyncMock, patch

import pytest


async def _create_sor_for_ro(client, ro_id: int, sku: str = "OEM-STR-FR-4401") -> dict:
    with patch("app.routers.mpi.ws_manager.broadcast", new=AsyncMock()):
        resp = await client.post(
            "/api/mpi/confirm-lookup",
            json={
                "ro_id": ro_id,
                "scrubbed_note": "front right strut leaking",
                "confirmed_sku": sku,
                "parsed_part_name": "Front Right Strut Assembly (OEM)",
                "parsed_position": "front_right",
                "parsed_symptom": "leaking",
                "urgency": "safety_critical",
                "trim_confidence": 0.94,
                "vin_decoded": {"trim": "EX V6"},
            },
        )
    assert resp.status_code == 200
    return resp.json()


@pytest.mark.asyncio
async def test_warranty_blocks_aftermarket_substitution_but_allows_customer_pay(client) -> None:
    ros = (await client.get("/api/ros")).json()
    warranty_ro = next(r for r in ros if r["ro_type"] == "OEM_WARRANTY")
    customer_ro = next(r for r in ros if r["ro_type"] == "CUSTOMER_PAY")

    warranty_sor = await _create_sor_for_ro(client, warranty_ro["id"])
    customer_sor = await _create_sor_for_ro(client, customer_ro["id"])

    with patch("app.routers.sor.ws_manager.broadcast", new=AsyncMock()):
        blocked = await client.post(
            "/api/sor/action",
            json={"sor_id": warranty_sor["id"], "action": "SUBSTITUTE"},
        )
        assert blocked.status_code == 422
        assert "OEM Warranty" in blocked.json()["detail"]

        allowed = await client.post(
            "/api/sor/action",
            json={"sor_id": customer_sor["id"], "action": "SUBSTITUTE"},
        )
        assert allowed.status_code == 200
        assert allowed.json()["matched_sku"] == "AFT-STR-FR-9901"


@pytest.mark.asyncio
async def test_concurrent_confirm_order_prevents_duplicate_orders(client) -> None:
    ros = (await client.get("/api/ros")).json()
    customer_ro = next(r for r in ros if r["ro_type"] == "CUSTOMER_PAY")
    sor = await _create_sor_for_ro(client, customer_ro["id"])

    with patch("app.routers.sor.ws_manager.broadcast", new=AsyncMock()):
        unapproved = await client.post(
            "/api/sor/action",
            json={"sor_id": sor["id"], "action": "CONFIRM_ORDER"},
        )
        assert unapproved.status_code == 422

        approval = await client.post(
            "/api/advisor/approval",
            json={
                "ro_id": customer_ro["id"],
                "sor_id": sor["id"],
                "approval_status": "APPROVED",
            },
        )
        assert approval.status_code == 200
        assert approval.json()["approval_status"] == "APPROVED"

        r1, r2 = await asyncio.gather(
            client.post("/api/sor/action", json={"sor_id": sor["id"], "action": "CONFIRM_ORDER"}),
            client.post("/api/sor/action", json={"sor_id": sor["id"], "action": "CONFIRM_ORDER"}),
        )

    statuses = sorted([r1.status_code, r2.status_code])
    assert statuses == [200, 409]

    winner = r1.json() if r1.status_code == 200 else r2.json()
    assert winner["status"] == "ORDERED"
    main_quote = next(q for q in winner["store_quotes"] if q["is_main"])
    assert main_quote["qty_on_hand"] == 1

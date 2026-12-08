"""Parallel multi-store inventory, cost, and courier ETA lookup."""

import asyncio
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.db.models import Store, StoreInventory


async def _fetch_store_quote(
    session_factory: async_sessionmaker[AsyncSession],
    semaphore: asyncio.Semaphore,
    store_code: str,
    part_id: int,
) -> dict | None:
    """Query one store in its own AsyncSession bounded by a semaphore."""
    async with semaphore:
        async with session_factory() as session:
            stmt = (
                select(Store, StoreInventory)
                .join(StoreInventory, StoreInventory.store_id == Store.id)
                .where(Store.code == store_code, StoreInventory.part_id == part_id)
            )
            row = (await session.execute(stmt)).first()
            if row is None:
                return None

            store, inv = row
            unit_price = Decimal(inv.unit_price)
            delivery_fee = Decimal(inv.delivery_fee)
            total_cost = (unit_price + delivery_fee).quantize(Decimal("0.01"))

            return {
                "store_id": store.id,
                "store_code": store.code,
                "store_name": store.name,
                "is_main": store.is_main,
                "qty_on_hand": inv.qty_on_hand,
                "unit_price": float(unit_price),
                "delivery_fee": float(delivery_fee),
                "total_cost": float(total_cost),
                "eta_minutes": inv.eta_minutes,
            }


async def lookup_all_stores(
    session_factory: async_sessionmaker[AsyncSession],
    part_id: int,
) -> list[dict]:
    """Run parallel stock/price/ETA lookups across Main Shop and all Sister Stores."""
    async with session_factory() as session:
        store_codes = list((await session.scalars(select(Store.code))).all())

    semaphore = asyncio.Semaphore(8)
    results = await asyncio.gather(
        *(
            _fetch_store_quote(session_factory, semaphore, code, part_id)
            for code in store_codes
        )
    )
    quotes = [quote for quote in results if quote is not None]

    # Put in-stock stores first, ordered by fastest ETA then lowest landed cost.
    quotes.sort(key=lambda q: (q["qty_on_hand"] == 0, q["eta_minutes"], q["total_cost"]))
    return quotes

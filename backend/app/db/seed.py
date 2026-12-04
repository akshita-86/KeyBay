"""Initial seed data for KeyBay (3 stores, sample ROs, parts, and inventory)."""

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import PartCatalog, RepairOrder, Store, StoreInventory


SEED_STORES = [
    {
        "code": "MAIN",
        "name": "Main Shop Warehouse",
        "is_main": True,
        "base_delivery_fee": Decimal("0.00"),
        "base_eta_minutes": 0,
    },
    {
        "code": "SISTER_1",
        "name": "Northside Sister Store",
        "is_main": False,
        "base_delivery_fee": Decimal("18.50"),
        "base_eta_minutes": 35,
    },
    {
        "code": "SISTER_2",
        "name": "Westbay Sister Store",
        "is_main": False,
        "base_delivery_fee": Decimal("24.00"),
        "base_eta_minutes": 50,
    },
]

SEED_ROS = [
    {
        "ro_number": "RO-10421",
        "vin": "1HGCM82633A004352",
        "vehicle_year": 2003,
        "vehicle_make": "Honda",
        "vehicle_model": "Accord",
        "vehicle_trim": "EX V6",
        "ro_type": "OEM_WARRANTY",
        "customer_approval_status": "PENDING",
        "bay_number": "Bay 4",
        "mechanic_name": "Alex Rivera",
        "advisor_name": "Priya Nair",
    },
    {
        "ro_number": "RO-10422",
        "vin": "1FTFW1ET5DFC10312",
        "vehicle_year": 2013,
        "vehicle_make": "Ford",
        "vehicle_model": "F-150",
        "vehicle_trim": "XLT 4WD",
        "ro_type": "CUSTOMER_PAY",
        "customer_approval_status": "PENDING",
        "bay_number": "Bay 7",
        "mechanic_name": "Alex Rivera",
        "advisor_name": "Marcus Chen",
    },
    {
        "ro_number": "RO-10423",
        "vin": "4T1B11HK2JU500123",
        "vehicle_year": 2018,
        "vehicle_make": "Toyota",
        "vehicle_model": "Camry",
        "vehicle_trim": "XLE",
        "ro_type": "OEM_WARRANTY",
        "customer_approval_status": "APPROVED",
        "bay_number": "Bay 2",
        "mechanic_name": "Sam Patel",
        "advisor_name": "Priya Nair",
    },
    {
        "ro_number": "RO-10424",
        "vin": "3FA6P0H79HR000421",
        "vehicle_year": 2017,
        "vehicle_make": "Ford",
        "vehicle_model": "Fusion",
        "vehicle_trim": "SE",
        "ro_type": "CUSTOMER_PAY",
        "customer_approval_status": "PENDING",
        "bay_number": "Bay 9",
        "mechanic_name": "Sam Patel",
        "advisor_name": "Marcus Chen",
    },
]

SEED_PARTS = [
    {
        "sku": "OEM-STR-FR-4401",
        "name": "Front Right Strut Assembly (OEM)",
        "category": "suspension",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("285.00"),
        "keywords": "front right strut shock absorber suspension leaking passenger",
    },
    {
        "sku": "AFT-STR-FR-9901",
        "name": "Front Right Strut Assembly (Aftermarket)",
        "category": "suspension",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-STR-FR-4401",
        "list_price": Decimal("169.00"),
        "keywords": "front right strut shock absorber suspension leaking passenger",
    },
    {
        "sku": "OEM-STR-FL-4402",
        "name": "Front Left Strut Assembly (OEM)",
        "category": "suspension",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("285.00"),
        "keywords": "front left strut shock absorber suspension leaking driver",
    },
    {
        "sku": "AFT-STR-FL-9902",
        "name": "Front Left Strut Assembly (Aftermarket)",
        "category": "suspension",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-STR-FL-4402",
        "list_price": Decimal("169.00"),
        "keywords": "front left strut shock absorber suspension leaking driver",
    },
    {
        "sku": "OEM-BRK-FR-2101",
        "name": "Front Ceramic Brake Pad Set (OEM)",
        "category": "brakes",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("142.00"),
        "keywords": "front brake pads squeaking grinding worn caliper",
    },
    {
        "sku": "AFT-BRK-FR-8101",
        "name": "Front Ceramic Brake Pad Set (Aftermarket)",
        "category": "brakes",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-BRK-FR-2101",
        "list_price": Decimal("79.00"),
        "keywords": "front brake pads squeaking grinding worn caliper",
    },
    {
        "sku": "OEM-BRK-RR-2102",
        "name": "Rear Brake Rotor & Pad Kit (OEM)",
        "category": "brakes",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("215.00"),
        "keywords": "rear brake rotor pad pulsing vibration",
    },
    {
        "sku": "AFT-BRK-RR-8102",
        "name": "Rear Brake Rotor & Pad Kit (Aftermarket)",
        "category": "brakes",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-BRK-RR-2102",
        "list_price": Decimal("128.00"),
        "keywords": "rear brake rotor pad pulsing vibration",
    },
    {
        "sku": "OEM-ALT-1005",
        "name": "High-Output Alternator Assembly (OEM)",
        "category": "electrical",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("420.00"),
        "keywords": "alternator battery charging voltage whining",
    },
    {
        "sku": "AFT-ALT-7005",
        "name": "High-Output Alternator Assembly (Aftermarket)",
        "category": "electrical",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-ALT-1005",
        "list_price": Decimal("265.00"),
        "keywords": "alternator battery charging voltage whining",
    },
    {
        "sku": "OEM-HUB-FL-3301",
        "name": "Front Left Wheel Hub Bearing (OEM)",
        "category": "drivetrain",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("195.00"),
        "keywords": "front left wheel bearing hub humming grinding",
    },
    {
        "sku": "AFT-HUB-FL-7301",
        "name": "Front Left Wheel Hub Bearing (Aftermarket)",
        "category": "drivetrain",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-HUB-FL-3301",
        "list_price": Decimal("112.00"),
        "keywords": "front left wheel bearing hub humming grinding",
    },
]


def _inventory_matrix(
    store_code: str, sku: str, list_price: Decimal
) -> tuple[int, Decimal, Decimal, int]:
    """Return (qty_on_hand, unit_price, delivery_fee, eta_minutes) for each store."""
    if store_code == "MAIN":
        # Keep alternators out of stock at MAIN so sister-store delivery is showcased.
        qty = 0 if "ALT" in sku else 2
        return qty, list_price, Decimal("0.00"), 0
    if store_code == "SISTER_1":
        discounted = (list_price * Decimal("0.96")).quantize(Decimal("0.01"))
        return 4, discounted, Decimal("18.50"), 35
    discounted = (list_price * Decimal("0.94")).quantize(Decimal("0.01"))
    return 3, discounted, Decimal("24.00"), 50


async def seed_database(session: AsyncSession) -> None:
    """Insert stores, ROs, parts, and inventory only if the database is empty."""
    existing_store = await session.scalar(select(Store.id).limit(1))
    if existing_store is not None:
        return

    stores: list[Store] = []
    for row in SEED_STORES:
        store = Store(**row)
        session.add(store)
        stores.append(store)

    for ro_data in SEED_ROS:
        session.add(RepairOrder(**ro_data))

    parts: list[PartCatalog] = []
    for part_data in SEED_PARTS:
        part = PartCatalog(**part_data)
        session.add(part)
        parts.append(part)

    await session.flush()

    for store in stores:
        for part in parts:
            qty, price, fee, eta = _inventory_matrix(store.code, part.sku, part.list_price)
            session.add(
                StoreInventory(
                    store_id=store.id,
                    part_id=part.id,
                    qty_on_hand=qty,
                    unit_price=price,
                    delivery_fee=fee,
                    eta_minutes=eta,
                )
            )

    await session.commit()

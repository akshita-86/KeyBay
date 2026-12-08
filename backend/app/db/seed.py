"""Idempotent seed data for KeyBay (23 stores, 14 ROs, 28 parts, and inventory)."""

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
    # 20 additional sister stores across the regional dealer network
    {"code": "SISTER_3", "name": "Eastgate Sister Store", "is_main": False, "base_delivery_fee": Decimal("15.00"), "base_eta_minutes": 25},
    {"code": "SISTER_4", "name": "Southpark Sister Store", "is_main": False, "base_delivery_fee": Decimal("20.00"), "base_eta_minutes": 40},
    {"code": "SISTER_5", "name": "Midtown Parts Hub", "is_main": False, "base_delivery_fee": Decimal("14.00"), "base_eta_minutes": 22},
    {"code": "SISTER_6", "name": "Airport Auto Annex", "is_main": False, "base_delivery_fee": Decimal("26.00"), "base_eta_minutes": 55},
    {"code": "SISTER_7", "name": "Oakridge Sister Store", "is_main": False, "base_delivery_fee": Decimal("19.50"), "base_eta_minutes": 38},
    {"code": "SISTER_8", "name": "Riverbend Parts Depot", "is_main": False, "base_delivery_fee": Decimal("22.00"), "base_eta_minutes": 45},
    {"code": "SISTER_9", "name": "Lakeview Sister Store", "is_main": False, "base_delivery_fee": Decimal("28.00"), "base_eta_minutes": 60},
    {"code": "SISTER_10", "name": "Hilltop Auto Supply", "is_main": False, "base_delivery_fee": Decimal("17.00"), "base_eta_minutes": 32},
    {"code": "SISTER_11", "name": "Metro Central Hub", "is_main": False, "base_delivery_fee": Decimal("12.50"), "base_eta_minutes": 20},
    {"code": "SISTER_12", "name": "Cedar Grove Store", "is_main": False, "base_delivery_fee": Decimal("29.00"), "base_eta_minutes": 65},
    {"code": "SISTER_13", "name": "Harborview Sister Store", "is_main": False, "base_delivery_fee": Decimal("31.00"), "base_eta_minutes": 70},
    {"code": "SISTER_14", "name": "Valley Forge Annex", "is_main": False, "base_delivery_fee": Decimal("23.50"), "base_eta_minutes": 48},
    {"code": "SISTER_15", "name": "Sunset Blvd Depot", "is_main": False, "base_delivery_fee": Decimal("16.50"), "base_eta_minutes": 30},
    {"code": "SISTER_16", "name": "Pinecrest Sister Store", "is_main": False, "base_delivery_fee": Decimal("33.00"), "base_eta_minutes": 75},
    {"code": "SISTER_17", "name": "Grandview Auto Hub", "is_main": False, "base_delivery_fee": Decimal("21.00"), "base_eta_minutes": 42},
    {"code": "SISTER_18", "name": "Bridgewater Store", "is_main": False, "base_delivery_fee": Decimal("27.00"), "base_eta_minutes": 58},
    {"code": "SISTER_19", "name": "Crossroads Parts Annex", "is_main": False, "base_delivery_fee": Decimal("19.00"), "base_eta_minutes": 36},
    {"code": "SISTER_20", "name": "Brookside Sister Store", "is_main": False, "base_delivery_fee": Decimal("25.50"), "base_eta_minutes": 52},
    {"code": "SISTER_21", "name": "Highland Park Hub", "is_main": False, "base_delivery_fee": Decimal("34.00"), "base_eta_minutes": 80},
    {"code": "SISTER_22", "name": "Fairview Sister Store", "is_main": False, "base_delivery_fee": Decimal("35.00"), "base_eta_minutes": 85},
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
    # 10 additional Repair Orders
    {"ro_number": "RO-10425", "vin": "2HGFC2F59HH512340", "vehicle_year": 2017, "vehicle_make": "Honda", "vehicle_model": "Civic", "vehicle_trim": "EX", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 1", "mechanic_name": "Alex Rivera", "advisor_name": "Priya Nair"},
    {"ro_number": "RO-10426", "vin": "JTMWFREV5JJ184210", "vehicle_year": 2018, "vehicle_make": "Toyota", "vehicle_model": "RAV4", "vehicle_trim": "Limited AWD", "ro_type": "OEM_WARRANTY", "customer_approval_status": "PENDING", "bay_number": "Bay 3", "mechanic_name": "Elena Torres", "advisor_name": "Marcus Chen"},
    {"ro_number": "RO-10427", "vin": "1GCUYDED5MZ219804", "vehicle_year": 2021, "vehicle_make": "Chevrolet", "vehicle_model": "Silverado 1500", "vehicle_trim": "LT Trail Boss", "ro_type": "OEM_WARRANTY", "customer_approval_status": "PENDING", "bay_number": "Bay 5", "mechanic_name": "Sam Patel", "advisor_name": "Priya Nair"},
    {"ro_number": "RO-10428", "vin": "4S4BSANC9K3304118", "vehicle_year": 2019, "vehicle_make": "Subaru", "vehicle_model": "Outback", "vehicle_trim": "2.5i Touring", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 6", "mechanic_name": "Elena Torres", "advisor_name": "Marcus Chen"},
    {"ro_number": "RO-10429", "vin": "1N4BL4BV2KC194772", "vehicle_year": 2019, "vehicle_make": "Nissan", "vehicle_model": "Altima", "vehicle_trim": "SV", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 8", "mechanic_name": "Devon Brooks", "advisor_name": "Priya Nair"},
    {"ro_number": "RO-10430", "vin": "KM8J3CA46MU348901", "vehicle_year": 2021, "vehicle_make": "Hyundai", "vehicle_model": "Tucson", "vehicle_trim": "SEL AWD", "ro_type": "OEM_WARRANTY", "customer_approval_status": "PENDING", "bay_number": "Bay 10", "mechanic_name": "Devon Brooks", "advisor_name": "Marcus Chen"},
    {"ro_number": "RO-10431", "vin": "WBA5R1C59KAK92145", "vehicle_year": 2019, "vehicle_make": "BMW", "vehicle_model": "330i", "vehicle_trim": "xDrive", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 11", "mechanic_name": "Alex Rivera", "advisor_name": "Priya Nair"},
    {"ro_number": "RO-10432", "vin": "1C4RJFBG4LC281039", "vehicle_year": 2020, "vehicle_make": "Jeep", "vehicle_model": "Grand Cherokee", "vehicle_trim": "Limited 4x4", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 12", "mechanic_name": "Sam Patel", "advisor_name": "Marcus Chen"},
    {"ro_number": "RO-10433", "vin": "5XYP5DHC6MG154309", "vehicle_year": 2021, "vehicle_make": "Kia", "vehicle_model": "Telluride", "vehicle_trim": "SX AWD", "ro_type": "OEM_WARRANTY", "customer_approval_status": "PENDING", "bay_number": "Bay 3", "mechanic_name": "Elena Torres", "advisor_name": "Priya Nair"},
    {"ro_number": "RO-10434", "vin": "JM3KFBCM8K0523914", "vehicle_year": 2019, "vehicle_make": "Mazda", "vehicle_model": "CX-5", "vehicle_trim": "Grand Touring", "ro_type": "CUSTOMER_PAY", "customer_approval_status": "PENDING", "bay_number": "Bay 6", "mechanic_name": "Devon Brooks", "advisor_name": "Marcus Chen"},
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
    # Extended parts catalog (cooling, steering, suspension, electrical, drivetrain)
    {
        "sku": "OEM-RAD-5101",
        "name": "Aluminum Radiator Assembly (OEM)",
        "category": "cooling",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("340.00"),
        "keywords": "radiator coolant leak overheating cracked tank",
    },
    {
        "sku": "AFT-RAD-9101",
        "name": "Aluminum Radiator Assembly (Aftermarket)",
        "category": "cooling",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-RAD-5101",
        "list_price": Decimal("198.00"),
        "keywords": "radiator coolant leak overheating cracked tank",
    },
    {
        "sku": "OEM-WPM-5201",
        "name": "Engine Water Pump Kit (OEM)",
        "category": "cooling",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("230.00"),
        "keywords": "water pump coolant weep hole overheating belt",
    },
    {
        "sku": "AFT-WPM-9201",
        "name": "Engine Water Pump Kit (Aftermarket)",
        "category": "cooling",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-WPM-5201",
        "list_price": Decimal("135.00"),
        "keywords": "water pump coolant weep hole overheating belt",
    },
    {
        "sku": "OEM-TIE-6101",
        "name": "Outer Tie Rod End Pair (OEM)",
        "category": "steering",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("148.00"),
        "keywords": "tie rod steering play alignment clunk loose",
    },
    {
        "sku": "AFT-TIE-9301",
        "name": "Outer Tie Rod End Pair (Aftermarket)",
        "category": "steering",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-TIE-6101",
        "list_price": Decimal("84.00"),
        "keywords": "tie rod steering play alignment clunk loose",
    },
    {
        "sku": "OEM-LCA-6201",
        "name": "Front Lower Control Arm Assembly (OEM)",
        "category": "suspension",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("260.00"),
        "keywords": "front lower control arm ball joint bushing clunking",
    },
    {
        "sku": "AFT-LCA-9401",
        "name": "Front Lower Control Arm Assembly (Aftermarket)",
        "category": "suspension",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-LCA-6201",
        "list_price": Decimal("152.00"),
        "keywords": "front lower control arm ball joint bushing clunking",
    },
    {
        "sku": "OEM-STR-RR-4403",
        "name": "Rear Right Shock Absorber (OEM)",
        "category": "suspension",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("210.00"),
        "keywords": "rear right shock absorber strut suspension bounce leaking",
    },
    {
        "sku": "AFT-STR-RR-9903",
        "name": "Rear Right Shock Absorber (Aftermarket)",
        "category": "suspension",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-STR-RR-4403",
        "list_price": Decimal("124.00"),
        "keywords": "rear right shock absorber strut suspension bounce leaking",
    },
    {
        "sku": "OEM-STR-RL-4404",
        "name": "Rear Left Shock Absorber (OEM)",
        "category": "suspension",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("210.00"),
        "keywords": "rear left shock absorber strut suspension bounce leaking",
    },
    {
        "sku": "AFT-STR-RL-9904",
        "name": "Rear Left Shock Absorber (Aftermarket)",
        "category": "suspension",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-STR-RL-4404",
        "list_price": Decimal("124.00"),
        "keywords": "rear left shock absorber strut suspension bounce leaking",
    },
    {
        "sku": "OEM-STA-1102",
        "name": "Starter Motor Assembly (OEM)",
        "category": "electrical",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("365.00"),
        "keywords": "starter motor no crank clicking solenoid electrical",
    },
    {
        "sku": "AFT-STA-7102",
        "name": "Starter Motor Assembly (Aftermarket)",
        "category": "electrical",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-STA-1102",
        "list_price": Decimal("220.00"),
        "keywords": "starter motor no crank clicking solenoid electrical",
    },
    {
        "sku": "OEM-AXL-3401",
        "name": "Front CV Axle Shaft Assembly (OEM)",
        "category": "drivetrain",
        "part_brand_type": "OEM",
        "oem_equivalent_sku": None,
        "list_price": Decimal("310.00"),
        "keywords": "front cv axle boot torn clicking turning drivetrain",
    },
    {
        "sku": "AFT-AXL-7401",
        "name": "Front CV Axle Shaft Assembly (Aftermarket)",
        "category": "drivetrain",
        "part_brand_type": "AFTERMARKET",
        "oem_equivalent_sku": "OEM-AXL-3401",
        "list_price": Decimal("178.00"),
        "keywords": "front cv axle boot torn clicking turning drivetrain",
    },
]


def _inventory_matrix(
    store: Store, sku: str, list_price: Decimal
) -> tuple[int, Decimal, Decimal, int]:
    """Return (qty_on_hand, unit_price, delivery_fee, eta_minutes) for any store."""
    if store.is_main:
        # Keep alternators and radiators out of stock at MAIN so sister-store sourcing shines.
        qty = 0 if ("ALT" in sku or "RAD" in sku) else 2
        return qty, list_price, store.base_delivery_fee, store.base_eta_minutes

    # Keep SISTER_1 & SISTER_2 always stocked for deterministic tests, vary newer stores naturally.
    if store.code == "SISTER_1":
        qty = 4
    elif store.code == "SISTER_2":
        qty = 3
    else:
        store_num = int(store.code.split("_")[1])
        qty = 0 if (store_num + len(sku)) % 5 == 0 else ((store_num % 4) + 2)

    return qty, list_price, store.base_delivery_fee, store.base_eta_minutes


async def seed_database(session: AsyncSession) -> None:
    """Idempotently insert missing stores, ROs, parts, and inventory rows."""
    existing_stores = {
        s.code: s for s in (await session.scalars(select(Store))).all()
    }
    for row in SEED_STORES:
        if row["code"] not in existing_stores:
            store = Store(**row)
            session.add(store)
            existing_stores[row["code"]] = store

    existing_ro_nums = set(
        (await session.scalars(select(RepairOrder.ro_number))).all()
    )
    for ro_data in SEED_ROS:
        if ro_data["ro_number"] not in existing_ro_nums:
            session.add(RepairOrder(**ro_data))

    existing_parts = {
        p.sku: p for p in (await session.scalars(select(PartCatalog))).all()
    }
    for part_data in SEED_PARTS:
        if part_data["sku"] not in existing_parts:
            part = PartCatalog(**part_data)
            session.add(part)
            existing_parts[part_data["sku"]] = part

    await session.flush()

    existing_inv_keys = set(
        (
            await session.execute(
                select(StoreInventory.store_id, StoreInventory.part_id)
            )
        ).all()
    )
    for store in existing_stores.values():
        for part in existing_parts.values():
            if (store.id, part.id) not in existing_inv_keys:
                qty, price, fee, eta = _inventory_matrix(
                    store, part.sku, part.list_price
                )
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

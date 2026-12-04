"""Health check and Repair Order listing endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import RepairOrder
from app.db.session import get_db
from app.schemas.sor import RepairOrderDTO

router = APIRouter(prefix="/api", tags=["repair-orders"])


@router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    """Verify API and database connectivity."""
    await db.execute(text("SELECT 1"))
    return {"status": "ok", "db": "connected"}


@router.get("/ros", response_model=list[RepairOrderDTO])
async def list_repair_orders(db: AsyncSession = Depends(get_db)) -> list[RepairOrderDTO]:
    """Return seeded Repair Orders sorted by RO number."""
    result = await db.scalars(select(RepairOrder).order_by(RepairOrder.ro_number))
    rows = result.all()
    return [
        RepairOrderDTO(
            id=ro.id,
            ro_number=ro.ro_number,
            vin=ro.vin,
            vehicle_year=ro.vehicle_year,
            vehicle_make=ro.vehicle_make,
            vehicle_model=ro.vehicle_model,
            vehicle_trim=ro.vehicle_trim,
            ro_type=ro.ro_type,
            customer_approval_status=ro.customer_approval_status,
            bay_number=ro.bay_number,
            mechanic_name=ro.mechanic_name,
            advisor_name=ro.advisor_name,
        )
        for ro in rows
    ]

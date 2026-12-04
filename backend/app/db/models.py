"""PostgreSQL ORM tables for KeyBay."""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base

# Uses native JSONB in PostgreSQL while staying compatible with SQLite in unit tests.
JsonType = JSON().with_variant(JSONB(), "postgresql")


def utcnow() -> datetime:
    """Return the current UTC timestamp."""
    return datetime.now(timezone.utc)


class Store(Base):
    """Main dealership warehouse or sister store location."""

    __tablename__ = "stores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    is_main: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    base_delivery_fee: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0.00"), nullable=False
    )
    base_eta_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    inventory_items: Mapped[list["StoreInventory"]] = relationship(
        back_populates="store", cascade="all, delete-orphan"
    )


class RepairOrder(Base):
    """Repair Order (RO) from Tekion ARC."""

    __tablename__ = "repair_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ro_number: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    vin: Mapped[str] = mapped_column(String(17), nullable=False)
    vehicle_year: Mapped[int] = mapped_column(Integer, nullable=False)
    vehicle_make: Mapped[str] = mapped_column(String(64), nullable=False)
    vehicle_model: Mapped[str] = mapped_column(String(64), nullable=False)
    vehicle_trim: Mapped[str] = mapped_column(String(64), nullable=False)
    ro_type: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # OEM_WARRANTY | CUSTOMER_PAY
    customer_approval_status: Mapped[str] = mapped_column(
        String(32), default="PENDING", nullable=False
    )  # PENDING | APPROVED | DECLINED
    bay_number: Mapped[str] = mapped_column(String(32), nullable=False)
    mechanic_name: Mapped[str] = mapped_column(String(80), nullable=False)
    advisor_name: Mapped[str] = mapped_column(String(80), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    special_orders: Mapped[list["SpecialOrderRequest"]] = relationship(
        back_populates="repair_order", cascade="all, delete-orphan"
    )


class PartCatalog(Base):
    """Master catalog of OEM and Aftermarket parts."""

    __tablename__ = "parts_catalog"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sku: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    part_brand_type: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # OEM | AFTERMARKET
    oem_equivalent_sku: Mapped[str | None] = mapped_column(String(64), nullable=True)
    list_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    keywords: Mapped[str] = mapped_column(Text, default="", nullable=False)

    inventory_items: Mapped[list["StoreInventory"]] = relationship(
        back_populates="part", cascade="all, delete-orphan"
    )


class StoreInventory(Base):
    """Stock count, unit price, delivery fee, and ETA for a part at a store."""

    __tablename__ = "store_inventory"
    __table_args__ = (
        UniqueConstraint("store_id", "part_id", name="uq_store_part"),
        CheckConstraint("qty_on_hand >= 0", name="ck_qty_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    store_id: Mapped[int] = mapped_column(
        ForeignKey("stores.id", ondelete="CASCADE"), nullable=False
    )
    part_id: Mapped[int] = mapped_column(
        ForeignKey("parts_catalog.id", ondelete="CASCADE"), nullable=False
    )
    qty_on_hand: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    delivery_fee: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0.00"), nullable=False
    )
    eta_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    store: Mapped["Store"] = relationship(back_populates="inventory_items")
    part: Mapped["PartCatalog"] = relationship(back_populates="inventory_items")


class SpecialOrderRequest(Base):
    """Part request synced across Mechanic, Advisor, and Parts Manager screens."""

    __tablename__ = "special_order_requests"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    ro_id: Mapped[int] = mapped_column(
        ForeignKey("repair_orders.id", ondelete="CASCADE"), nullable=False
    )
    raw_note_scrubbed: Mapped[str] = mapped_column(Text, nullable=False)
    parsed_part_name: Mapped[str] = mapped_column(String(160), nullable=False)
    parsed_position: Mapped[str] = mapped_column(String(64), nullable=False)
    parsed_symptom: Mapped[str] = mapped_column(String(160), nullable=False)
    urgency: Mapped[str] = mapped_column(String(32), default="recommended", nullable=False)
    matched_part_id: Mapped[int] = mapped_column(
        ForeignKey("parts_catalog.id"), nullable=False
    )
    matched_sku: Mapped[str] = mapped_column(String(64), nullable=False)
    trim_confidence: Mapped[float] = mapped_column(Float, nullable=False)
    vin_decoded_json: Mapped[dict] = mapped_column(JsonType, default=dict, nullable=False)
    store_quotes_json: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="QUEUED", nullable=False
    )  # QUEUED | ORDERED | HELD
    selected_store_id: Mapped[int | None] = mapped_column(
        ForeignKey("stores.id"), nullable=True
    )
    total_cost: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    eta_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    ordered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    repair_order: Mapped["RepairOrder"] = relationship(back_populates="special_orders")
    matched_part: Mapped["PartCatalog"] = relationship(foreign_keys=[matched_part_id])
    selected_store: Mapped["Store | None"] = relationship(foreign_keys=[selected_store_id])
    audit_logs: Mapped[list["OrderAuditLog"]] = relationship(
        back_populates="sor", cascade="all, delete-orphan"
    )


class OrderAuditLog(Base):
    """Audit trail for approvals, warranty blocks, and completed orders."""

    __tablename__ = "order_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sor_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("special_order_requests.id", ondelete="CASCADE"),
        nullable=False,
    )
    actor_role: Mapped[str] = mapped_column(String(32), nullable=False)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    details_json: Mapped[dict] = mapped_column(JsonType, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    sor: Mapped["SpecialOrderRequest"] = relationship(back_populates="audit_logs")

import uuid
from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base
from app.shared.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class DeviceRegisterMapping(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Per-device Modbus register mapping for dynamic parameter acquisition."""

    __tablename__ = "device_register_mappings"
    __table_args__ = (UniqueConstraint("device_id", "parameter_code", name="uq_device_param_code"),)

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    device_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("devices.id", ondelete="CASCADE"), nullable=False, index=True
    )
    parameter_code: Mapped[str] = mapped_column(String(64), nullable=False)
    function_code: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    address: Mapped[int] = mapped_column(Integer, nullable=False)
    count: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    data_type: Mapped[str] = mapped_column(String(16), nullable=False, default="FLOAT32")
    byte_order: Mapped[str] = mapped_column(String(8), nullable=False, default="BIG")
    word_order: Mapped[str] = mapped_column(String(8), nullable=False, default="BIG")
    scaling_factor: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    unit: Mapped[str] = mapped_column(String(32), nullable=False, default="")
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    parameter_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    category: Mapped[str] = mapped_column(String(32), nullable=False, default="Other")
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    decimal_precision: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    scaling_multiplier: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    scaling_divisor: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    offset: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    min_valid_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_valid_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    polling_interval_override_sec: Mapped[int | None] = mapped_column(Integer, nullable=True)
    out_of_range_validation: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

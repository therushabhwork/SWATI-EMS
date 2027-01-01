import uuid
from datetime import date, datetime
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.shared.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Manufacturer(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "manufacturers"

    name: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)


class DeviceModel(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "device_models"
    __table_args__ = (UniqueConstraint("manufacturer_id", "model_code", name="uq_manufacturer_model"),)

    manufacturer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("manufacturers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    model_code: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class CommunicationEndpoint(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Physical TCP/IP converter or serial gateway shared by one or more meters."""

    __tablename__ = "communication_endpoints"

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    created_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    protocol: Mapped[str] = mapped_column(String(32), nullable=False, default="RTU_OVER_TCP")
    host: Mapped[str] = mapped_column(String(255), nullable=False)
    port: Mapped[int] = mapped_column(Integer, nullable=False, default=502)
    serial_port: Mapped[str | None] = mapped_column(String(128), nullable=True)
    baud_rate: Mapped[int] = mapped_column(Integer, nullable=False, default=9600)
    data_bits: Mapped[int] = mapped_column(Integer, nullable=False, default=8)
    parity: Mapped[str] = mapped_column(String(8), nullable=False, default="NONE")
    stop_bits: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    connect_timeout_sec: Mapped[float] = mapped_column(Float, nullable=False, default=5.0)
    response_timeout_sec: Mapped[float] = mapped_column(Float, nullable=False, default=3.0)
    retry_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    reconnect_interval_sec: Mapped[float] = mapped_column(Float, nullable=False, default=10.0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class Device(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Registered energy meter belonging to a tenant."""

    __tablename__ = "devices"
    __table_args__ = (UniqueConstraint("tenant_id", "code", name="uq_tenant_device_code"),)

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    created_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    manufacturer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("manufacturers.id", ondelete="RESTRICT"), nullable=False
    )
    device_model_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("device_models.id", ondelete="RESTRICT"), nullable=False
    )
    endpoint_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("communication_endpoints.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    code: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    slave_id: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    polling_interval_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    connection_status: Mapped[str] = mapped_column(String(32), nullable=False, default="DISCONNECTED")
    acquisition_status: Mapped[str] = mapped_column(String(32), nullable=False, default="STOPPED")
    last_reading_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    site: Mapped[str | None] = mapped_column(String(128), nullable=True)
    serial_number: Mapped[str | None] = mapped_column(String(128), nullable=True)
    meter_profile: Mapped[str | None] = mapped_column(String(128), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    installation_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    device_status: Mapped[str] = mapped_column(String(16), nullable=False, default="Active")
    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    reconnection_interval_sec: Mapped[float] = mapped_column(Float, nullable=False, default=10.0)
    acquisition_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    max_retry_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    retry_delay_sec: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    reconnection_delay_sec: Mapped[float] = mapped_column(Float, nullable=False, default=10.0)
    stale_data_threshold_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=60)
    comm_quality_validation: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    endpoint: Mapped["CommunicationEndpoint"] = relationship("CommunicationEndpoint", lazy="selectin")

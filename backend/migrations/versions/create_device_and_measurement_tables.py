"""create device and measurement tables

Revision ID: create_device_and_measurement_tables
Revises: 0001_foundation
Create Date: 2026-12-15 13:05:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "device_and_measurements"
down_revision: Union[str, None] = "0001_foundation"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "manufacturers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False, unique=True),
        sa.Column("code", sa.String(64), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "device_models",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("manufacturer_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("manufacturers.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("model_code", sa.String(64), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("manufacturer_id", "model_code", name="uq_manufacturer_model"),
    )

    op.create_table(
        "communication_endpoints",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("protocol", sa.String(32), nullable=False, server_default="RTU_OVER_TCP"),
        sa.Column("host", sa.String(255), nullable=False),
        sa.Column("port", sa.Integer(), nullable=False, server_default="502"),
        sa.Column("serial_port", sa.String(128), nullable=True),
        sa.Column("baud_rate", sa.Integer(), nullable=False, server_default="9600"),
        sa.Column("data_bits", sa.Integer(), nullable=False, server_default="8"),
        sa.Column("parity", sa.String(8), nullable=False, server_default="NONE"),
        sa.Column("stop_bits", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("connect_timeout_sec", sa.Float(), nullable=False, server_default="5.0"),
        sa.Column("response_timeout_sec", sa.Float(), nullable=False, server_default="3.0"),
        sa.Column("retry_attempts", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("reconnect_interval_sec", sa.Float(), nullable=False, server_default="10.0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "devices",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("manufacturer_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("manufacturers.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("device_model_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("device_models.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("endpoint_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("communication_endpoints.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("code", sa.String(64), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("slave_id", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("polling_interval_sec", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("connection_status", sa.String(32), nullable=False, server_default="DISCONNECTED"),
        sa.Column("acquisition_status", sa.String(32), nullable=False, server_default="STOPPED"),
        sa.Column("last_reading_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("tenant_id", "code", name="uq_tenant_device_code"),
    )

    op.execute("""
        CREATE TABLE device_measurements (
            id BIGSERIAL,
            tenant_id UUID NOT NULL REFERENCES tenants(id),
            device_id UUID NOT NULL REFERENCES devices(id),
            parameter_code VARCHAR(64) NOT NULL,
            value NUMERIC(18, 6) NOT NULL,
            unit VARCHAR(32) NOT NULL DEFAULT '',
            quality VARCHAR(16) NOT NULL DEFAULT 'GOOD',
            measured_at TIMESTAMPTZ NOT NULL,
            received_at TIMESTAMPTZ NOT NULL,
            sample_seq INTEGER NOT NULL DEFAULT 0,
            ingestion_batch_id UUID NULL,
            PRIMARY KEY (id, measured_at),
            UNIQUE (tenant_id, device_id, parameter_code, measured_at, sample_seq)
        ) PARTITION BY RANGE (measured_at);
    """)
    op.execute("CREATE TABLE device_measurements_default PARTITION OF device_measurements DEFAULT;")
    op.execute("CREATE INDEX ix_dm_tenant_device_time ON device_measurements (tenant_id, device_id, measured_at DESC);")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS device_measurements CASCADE;")
    op.drop_table("devices")
    op.drop_table("communication_endpoints")
    op.drop_table("device_models")
    op.drop_table("manufacturers")

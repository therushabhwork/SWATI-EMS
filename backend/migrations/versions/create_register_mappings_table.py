"""create register mappings table

Revision ID: create_register_mappings
Revises: device_and_measurements
Create Date: 2026-12-15 13:52:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "create_register_mappings"
down_revision: Union[str, None] = "device_and_measurements"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "device_register_mappings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("device_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("devices.id", ondelete="CASCADE"), nullable=False),
        sa.Column("parameter_code", sa.String(64), nullable=False),
        sa.Column("function_code", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("address", sa.Integer(), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False, server_default="2"),
        sa.Column("data_type", sa.String(16), nullable=False, server_default="FLOAT32"),
        sa.Column("byte_order", sa.String(8), nullable=False, server_default="BIG"),
        sa.Column("word_order", sa.String(8), nullable=False, server_default="BIG"),
        sa.Column("scaling_factor", sa.Float(), nullable=False, server_default="1.0"),
        sa.Column("unit", sa.String(32), nullable=False, server_default=""),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("device_id", "parameter_code", name="uq_device_param_code"),
    )
    op.create_index("ix_drm_device_id", "device_register_mappings", ["device_id"])


def downgrade() -> None:
    op.drop_table("device_register_mappings")

"""add device and register metadata

Revision ID: add_device_register_meta
Revises: create_register_mappings
Create Date: 2026-12-25 16:12:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "add_device_register_meta"
down_revision: Union[str, None] = "create_register_mappings"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("devices", sa.Column("site", sa.String(128), nullable=True))
    op.add_column("devices", sa.Column("serial_number", sa.String(128), nullable=True))
    op.add_column("devices", sa.Column("meter_profile", sa.String(128), nullable=True))
    op.add_column("devices", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("devices", sa.Column("installation_date", sa.Date(), nullable=True))
    op.add_column("devices", sa.Column("device_status", sa.String(16), nullable=False, server_default="Active"))
    op.add_column("devices", sa.Column("retry_count", sa.Integer(), nullable=False, server_default="3"))
    op.add_column("devices", sa.Column("reconnection_interval_sec", sa.Float(), nullable=False, server_default="10.0"))
    op.add_column("devices", sa.Column("acquisition_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")))
    op.add_column("devices", sa.Column("max_retry_attempts", sa.Integer(), nullable=False, server_default="3"))
    op.add_column("devices", sa.Column("retry_delay_sec", sa.Float(), nullable=False, server_default="1.0"))
    op.add_column("devices", sa.Column("reconnection_delay_sec", sa.Float(), nullable=False, server_default="10.0"))
    op.add_column("devices", sa.Column("stale_data_threshold_sec", sa.Integer(), nullable=False, server_default="60"))
    op.add_column("devices", sa.Column("comm_quality_validation", sa.Boolean(), nullable=False, server_default=sa.text("true")))

    op.add_column("device_register_mappings", sa.Column("parameter_name", sa.String(128), nullable=True))
    op.add_column("device_register_mappings", sa.Column("category", sa.String(32), nullable=False, server_default="Other"))
    op.add_column("device_register_mappings", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("device_register_mappings", sa.Column("decimal_precision", sa.Integer(), nullable=False, server_default="2"))
    op.add_column("device_register_mappings", sa.Column("scaling_multiplier", sa.Float(), nullable=False, server_default="1.0"))
    op.add_column("device_register_mappings", sa.Column("scaling_divisor", sa.Float(), nullable=False, server_default="1.0"))
    op.add_column("device_register_mappings", sa.Column("offset", sa.Float(), nullable=False, server_default="0.0"))
    op.add_column("device_register_mappings", sa.Column("min_valid_value", sa.Float(), nullable=True))
    op.add_column("device_register_mappings", sa.Column("max_valid_value", sa.Float(), nullable=True))
    op.add_column("device_register_mappings", sa.Column("polling_interval_override_sec", sa.Integer(), nullable=True))
    op.add_column("device_register_mappings", sa.Column("out_of_range_validation", sa.Boolean(), nullable=False, server_default=sa.text("false")))


def downgrade() -> None:
    for col in (
        "out_of_range_validation", "polling_interval_override_sec", "max_valid_value", "min_valid_value",
        "offset", "scaling_divisor", "scaling_multiplier", "decimal_precision", "description", "category", "parameter_name"
    ):
        op.drop_column("device_register_mappings", col)
    for col in (
        "comm_quality_validation", "stale_data_threshold_sec", "reconnection_delay_sec", "retry_delay_sec",
        "max_retry_attempts", "acquisition_enabled", "reconnection_interval_sec", "retry_count",
        "device_status", "installation_date", "description", "meter_profile", "serial_number", "site"
    ):
        op.drop_column("devices", col)

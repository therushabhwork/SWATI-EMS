import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.modules.devices.models.device import Device
from app.modules.measurements.models.measurement import DeviceMeasurement


def _parse_csv(raw: Optional[str]) -> list[str]:
    if not raw:
        return []
    return [item.strip() for item in raw.split(",") if item.strip()]


def _parse_uuid_list(raw: Optional[str], field_name: str) -> list[uuid.UUID]:
    items = _parse_csv(raw)
    out: list[uuid.UUID] = []
    for item in items:
        try:
            out.append(uuid.UUID(item))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid UUID in {field_name}: {item}")
    return out


def _parse_dt(raw: Optional[str], field_name: str) -> Optional[datetime]:
    if not raw:
        return None
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid datetime in {field_name}")


def apply_reading_filters(
    stmt: Any,
    tenant_id: uuid.UUID,
    *,
    device_id: Optional[uuid.UUID] = None,
    parameter_code: Optional[str] = None,
    device_ids: Optional[str] = None,
    parameter_codes: Optional[str] = None,
    qualities: Optional[str] = None,
    units: Optional[str] = None,
    min_value: Optional[float] = None,
    max_value: Optional[float] = None,
    measured_from: Optional[str] = None,
    measured_to: Optional[str] = None,
    reading_id: Optional[int] = None,
    received_from: Optional[str] = None,
    received_to: Optional[str] = None,
    min_sample_seq: Optional[int] = None,
    max_sample_seq: Optional[int] = None,
    ingestion_batch_ids: Optional[str] = None,
):
    stmt = stmt.where(DeviceMeasurement.tenant_id == tenant_id)

    dev_list = _parse_uuid_list(device_ids, "device_ids")
    if device_id:
        dev_list.append(device_id)
    if dev_list:
        stmt = stmt.where(DeviceMeasurement.device_id.in_(dev_list))

    param_list = _parse_csv(parameter_codes)
    if parameter_code:
        param_list.append(parameter_code)
    if param_list:
        stmt = stmt.where(DeviceMeasurement.parameter_code.in_(param_list))

    qual_list = _parse_csv(qualities)
    if qual_list:
        stmt = stmt.where(DeviceMeasurement.quality.in_(qual_list))

    unit_list = _parse_csv(units)
    if unit_list:
        stmt = stmt.where(DeviceMeasurement.unit.in_(unit_list))

    if min_value is not None and max_value is not None and min_value > max_value:
        raise HTTPException(status_code=400, detail="min_value cannot be greater than max_value")
    if min_value is not None:
        stmt = stmt.where(DeviceMeasurement.value >= min_value)
    if max_value is not None:
        stmt = stmt.where(DeviceMeasurement.value <= max_value)

    m_from = _parse_dt(measured_from, "measured_from")
    m_to = _parse_dt(measured_to, "measured_to")
    if m_from and m_to and m_from > m_to:
        raise HTTPException(status_code=400, detail="measured_from cannot be after measured_to")
    if m_from:
        stmt = stmt.where(DeviceMeasurement.measured_at >= m_from)
    if m_to:
        stmt = stmt.where(DeviceMeasurement.measured_at <= m_to)

    if reading_id is not None:
        stmt = stmt.where(DeviceMeasurement.id == reading_id)

    r_from = _parse_dt(received_from, "received_from")
    r_to = _parse_dt(received_to, "received_to")
    if r_from and r_to and r_from > r_to:
        raise HTTPException(status_code=400, detail="received_from cannot be after received_to")
    if r_from:
        stmt = stmt.where(DeviceMeasurement.received_at >= r_from)
    if r_to:
        stmt = stmt.where(DeviceMeasurement.received_at <= r_to)

    if min_sample_seq is not None and max_sample_seq is not None and min_sample_seq > max_sample_seq:
        raise HTTPException(status_code=400, detail="min_sample_seq cannot be greater than max_sample_seq")
    if min_sample_seq is not None:
        stmt = stmt.where(DeviceMeasurement.sample_seq >= min_sample_seq)
    if max_sample_seq is not None:
        stmt = stmt.where(DeviceMeasurement.sample_seq <= max_sample_seq)

    batch_list = _parse_uuid_list(ingestion_batch_ids, "ingestion_batch_ids")
    if batch_list:
        stmt = stmt.where(DeviceMeasurement.ingestion_batch_id.in_(batch_list))

    return stmt


async def get_reading_filter_options(db: AsyncSession, tenant_id: uuid.UUID) -> dict[str, Any]:
    meters_rows = (
        await db.execute(select(Device.id, Device.name, Device.code).where(Device.tenant_id == tenant_id).order_by(Device.name))
    ).all()
    params = (
        await db.execute(
            select(DeviceMeasurement.parameter_code)
            .where(DeviceMeasurement.tenant_id == tenant_id)
            .distinct()
            .order_by(DeviceMeasurement.parameter_code)
        )
    ).scalars().all()
    units = (
        await db.execute(
            select(DeviceMeasurement.unit)
            .where(DeviceMeasurement.tenant_id == tenant_id, DeviceMeasurement.unit != "")
            .distinct()
            .order_by(DeviceMeasurement.unit)
        )
    ).scalars().all()
    qualities = (
        await db.execute(
            select(DeviceMeasurement.quality)
            .where(DeviceMeasurement.tenant_id == tenant_id)
            .distinct()
            .order_by(DeviceMeasurement.quality)
        )
    ).scalars().all()
    return {
        "meters": [{"value": str(r.id), "label": f"{r.name} ({r.code})"} for r in meters_rows],
        "parameters": [{"value": p, "label": p} for p in params],
        "units": [{"value": u, "label": u} for u in units],
        "qualities": [{"value": q, "label": q} for q in qualities],
    }

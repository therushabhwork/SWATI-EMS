import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.logging.logger import get_logger
from app.core.permissions.dependencies import require_tenant_admin
from app.core.security.models import User
from app.database import get_db
from app.modules.communication.drivers.modbus_driver import GatewayConnectionPool
from app.modules.devices.models.device import (
    CommunicationEndpoint,
    Device,
    DeviceModel,
    Manufacturer,
)
from app.modules.devices.schemas.device_schema import (
    AcquisitionConfigUpdate,
    DeviceCreate,
    DeviceOut,
    EndpointCreate,
)
from app.modules.measurements.models.measurement import DeviceMeasurement
from app.modules.registers.models.register_mapping import DeviceRegisterMapping
from app.modules.registers.services.address_normalization import normalize_modbus_address
from app.modules.registers.services.decoder import decode_registers

logger = get_logger(__name__)
router = APIRouter(prefix="/tenant/admin", tags=["Tenant Admin"])
_diag_pool = GatewayConnectionPool()


class ScanBlockRequest(BaseModel):
    address: int = Field(0, ge=0, le=65536)
    address_format: str = "ZERO_BASED"
    length: int = Field(20, ge=1, le=125)
    function_code: int = Field(3, ge=1, le=4)


class TestRegisterRequest(BaseModel):
    address: int = Field(..., ge=0, le=65536)
    address_format: str = "ZERO_BASED"
    count: int = Field(2, ge=1, le=125)
    function_code: int = Field(3, ge=1, le=4)
    data_type: str = "FLOAT32"
    byte_order: str = "BIG"
    word_order: str = "BIG"
    byte_layout: str | None = None
    scaling_factor: float = 1.0
    scaling_divisor: float = 1.0


class RegisterMappingCreate(TestRegisterRequest):
    parameter_code: str = Field(..., min_length=1, max_length=64)
    parameter_name: str | None = None
    category: str = "Other"
    description: str | None = None
    decimal_precision: int = Field(2, ge=0, le=8)
    scaling_multiplier: float = 1.0
    offset: float = 0.0
    min_valid_value: float | None = None
    max_valid_value: float | None = None
    polling_interval_override_sec: int | None = Field(None, ge=1, le=3600)
    out_of_range_validation: bool = False
    unit: str = ""
    is_enabled: bool = True


@router.get("/dashboard")
async def admin_dashboard(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    tid = current_user.tenant_id
    total = (await db.execute(select(func.count(Device.id)).where(Device.tenant_id == tid))).scalar() or 0
    connected = (
        await db.execute(
            select(func.count(Device.id)).where(Device.tenant_id == tid, Device.connection_status == "CONNECTED")
        )
    ).scalar() or 0
    running = (
        await db.execute(
            select(func.count(Device.id)).where(Device.tenant_id == tid, Device.acquisition_status == "RUNNING")
        )
    ).scalar() or 0
    return {
        "total_devices": total,
        "connected_devices": connected,
        "disconnected_devices": total - connected,
        "active_acquisition": running,
    }


@router.get("/catalog")
async def get_catalog(
    _: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    mfrs = (await db.execute(select(Manufacturer).order_by(Manufacturer.name))).scalars().all()
    models = (await db.execute(select(DeviceModel).order_by(DeviceModel.name))).scalars().all()
    return {
        "manufacturers": [{"id": str(m.id), "code": m.code, "name": m.name} for m in mfrs],
        "models": [
            {"id": str(m.id), "manufacturer_id": str(m.manufacturer_id), "code": m.model_code, "name": m.name}
            for m in models
        ],
    }


@router.get("/endpoints")
async def list_endpoints(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(CommunicationEndpoint)
        .where(CommunicationEndpoint.tenant_id == current_user.tenant_id)
        .order_by(CommunicationEndpoint.created_at.desc())
    )
    return res.scalars().all()


@router.post("/endpoints", status_code=status.HTTP_201_CREATED)
async def create_endpoint(
    payload: EndpointCreate,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    ep = CommunicationEndpoint(tenant_id=current_user.tenant_id, **payload.model_dump())
    db.add(ep)
    await db.commit()
    await db.refresh(ep)
    logger.info("Created gateway endpoint %s (%s:%d %s)", ep.name, ep.host, ep.port, ep.protocol)
    return ep


def _split_csv(val: str | None) -> list[str]:
    if not val:
        return []
    return [v.strip() for v in val.split(",") if v.strip()]


@router.get("/devices/filter-options")
async def get_device_filter_options(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    tid = current_user.tenant_id
    mfg_rows = (
        await db.execute(
            select(Manufacturer.id, Manufacturer.name)
            .join(Device, Device.manufacturer_id == Manufacturer.id)
            .where(Device.tenant_id == tid)
            .distinct()
            .order_by(Manufacturer.name)
        )
    ).all()
    model_rows = (
        await db.execute(
            select(DeviceModel.id, DeviceModel.name, DeviceModel.manufacturer_id)
            .join(Device, Device.device_model_id == DeviceModel.id)
            .where(Device.tenant_id == tid)
            .distinct()
            .order_by(DeviceModel.name)
        )
    ).all()
    profiles = (
        await db.execute(
            select(Device.meter_profile)
            .where(Device.tenant_id == tid, Device.meter_profile.isnot(None))
            .distinct()
            .order_by(Device.meter_profile)
        )
    ).scalars().all()
    statuses = (
        await db.execute(
            select(Device.device_status)
            .where(Device.tenant_id == tid, Device.device_status.isnot(None))
            .distinct()
            .order_by(Device.device_status)
        )
    ).scalars().all()
    intervals = (
        await db.execute(
            select(Device.polling_interval_sec)
            .where(Device.tenant_id == tid)
            .distinct()
            .order_by(Device.polling_interval_sec)
        )
    ).scalars().all()
    slave_ids = (
        await db.execute(
            select(Device.slave_id)
            .where(Device.tenant_id == tid)
            .distinct()
            .order_by(Device.slave_id)
        )
    ).scalars().all()
    sites = (
        await db.execute(
            select(Device.site)
            .where(Device.tenant_id == tid, Device.site.isnot(None))
            .distinct()
            .order_by(Device.site)
        )
    ).scalars().all()

    return {
        "manufacturers": [{"id": str(r.id), "name": r.name} for r in mfg_rows],
        "device_models": [
            {"id": str(r.id), "name": r.name, "manufacturer_id": str(r.manufacturer_id)}
            for r in model_rows
        ],
        "meter_profiles": [{"value": p, "label": p} for p in profiles],
        "device_statuses": [{"value": s, "label": s} for s in statuses],
        "acquisition_enabled": [
            {"value": "true", "label": "Enabled"},
            {"value": "false", "label": "Disabled"},
        ],
        "polling_intervals": [{"value": str(i), "label": f"{i} seconds"} for i in intervals],
        "slave_ids": [{"value": str(s), "label": str(s)} for s in slave_ids],
        "sites": [{"value": s, "label": s} for s in sites],
        "freshness": [
            {"value": "Fresh", "label": "Fresh"},
            {"value": "Stale", "label": "Stale"},
            {"value": "Never Read", "label": "Never Read"},
        ],
    }


@router.get("/devices", response_model=list[DeviceOut])
async def list_devices(
    search: str | None = None,
    manufacturer_ids: str | None = None,
    device_model_ids: str | None = None,
    meter_profiles: str | None = None,
    device_statuses: str | None = None,
    acquisition_enabled: str | None = None,
    polling_intervals: str | None = None,
    slave_ids: str | None = None,
    sites: str | None = None,
    connection_statuses: str | None = None,
    acquisition_statuses: str | None = None,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Device).where(Device.tenant_id == current_user.tenant_id)

    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            (Device.name.ilike(q)) | (Device.code.ilike(q)) | (Device.serial_number.ilike(q))
        )

    mfg_list = _split_csv(manufacturer_ids)
    if mfg_list:
        stmt = stmt.where(Device.manufacturer_id.in_(mfg_list))

    mdl_list = _split_csv(device_model_ids)
    if mdl_list:
        stmt = stmt.where(Device.device_model_id.in_(mdl_list))

    prof_list = _split_csv(meter_profiles)
    if prof_list:
        stmt = stmt.where(Device.meter_profile.in_(prof_list))

    stat_list = _split_csv(device_statuses)
    if stat_list:
        stmt = stmt.where(Device.device_status.in_(stat_list))

    acq_en_list = _split_csv(acquisition_enabled)
    if acq_en_list:
        bools = [v.lower() == "true" for v in acq_en_list]
        stmt = stmt.where(Device.acquisition_enabled.in_(bools))

    int_list = [int(v) for v in _split_csv(polling_intervals) if v.isdigit()]
    if int_list:
        stmt = stmt.where(Device.polling_interval_sec.in_(int_list))

    slave_list = [int(v) for v in _split_csv(slave_ids) if v.isdigit()]
    if slave_list:
        stmt = stmt.where(Device.slave_id.in_(slave_list))

    site_list = _split_csv(sites)
    if site_list:
        stmt = stmt.where(Device.site.in_(site_list))

    conn_list = _split_csv(connection_statuses)
    if conn_list:
        stmt = stmt.where(Device.connection_status.in_(conn_list))

    acq_stat_list = _split_csv(acquisition_statuses)
    if acq_stat_list:
        stmt = stmt.where(Device.acquisition_status.in_(acq_stat_list))

    res = await db.execute(stmt.order_by(Device.created_at.desc()))
    return res.scalars().all()


class BulkDeletePayload(BaseModel):
    ids: list[str]


@router.post("/devices/bulk-delete")
async def bulk_delete_devices(
    payload: BulkDeletePayload,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    if not payload.ids:
        return {"deleted": 0}
    from sqlalchemy import delete as sql_delete
    res = await db.execute(
        sql_delete(Device).where(
            Device.tenant_id == current_user.tenant_id,
            Device.id.in_(payload.ids),
        )
    )
    await db.commit()
    return {"deleted": res.rowcount or 0}


@router.post("/devices", response_model=DeviceOut, status_code=status.HTTP_201_CREATED)
async def create_device(
    payload: DeviceCreate,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(
            select(Device).where(Device.tenant_id == current_user.tenant_id, Device.code == payload.code)
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=400, detail="Device code already exists for this tenant")

    try:
        device = Device(tenant_id=current_user.tenant_id, **payload.model_dump())
        db.add(device)
        await db.commit()
        await db.refresh(device)
        logger.info("Registered device %s (slave_id=%d) for tenant %s", device.code, device.slave_id, current_user.tenant_id)
        return device
    except Exception as exc:
        await db.rollback()
        logger.exception("Failed to create device %s: %s", payload.code, exc)
        raise HTTPException(status_code=400, detail=f"Failed to create device: {exc}")


async def _get_tenant_device(device_id: uuid.UUID, tenant_id: uuid.UUID, db: AsyncSession) -> Device:
    res = await db.execute(select(Device).where(Device.id == device_id, Device.tenant_id == tenant_id))
    device = res.scalar_one_or_none()
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@router.get("/devices/{device_id}", response_model=DeviceOut)
async def get_device(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    return await _get_tenant_device(device_id, current_user.tenant_id, db)


@router.put("/devices/{device_id}/acquisition-config", response_model=DeviceOut)
async def update_acquisition_config(
    device_id: uuid.UUID,
    payload: AcquisitionConfigUpdate,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    for k, v in payload.model_dump().items():
        setattr(device, k, v)
    await db.commit()
    await db.refresh(device)
    return device


@router.post("/devices/{device_id}/test-connection")
async def test_connection(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    ep = device.endpoint
    try:
        regs = await _diag_pool.read_registers(
            host=ep.host,
            port=ep.port,
            protocol=ep.protocol,
            slave_id=device.slave_id,
            address=0,
            count=2,
            function_code=3,
            timeout=ep.response_timeout_sec,
        )
        device.connection_status = "CONNECTED"
        device.last_error = None
        await db.commit()
        return {"status": "CONNECTED", "sample_registers": regs}
    except Exception as exc:
        device.connection_status = "DISCONNECTED"
        device.last_error = str(exc)
        await db.commit()
        logger.warning("Connection test failed for device %s: %s", device.code, exc)
        return {"status": "FAILED", "error": str(exc)}


@router.post("/devices/{device_id}/scan-block")
async def scan_block(
    device_id: uuid.UUID,
    payload: ScanBlockRequest,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    ep = device.endpoint
    try:
        norm_addr = normalize_modbus_address(payload.address, payload.address_format, payload.function_code)
        res = await _diag_pool.read_points(
            host=ep.host,
            port=ep.port,
            protocol=ep.protocol,
            slave_id=device.slave_id,
            address=norm_addr,
            count=payload.length,
            function_code=payload.function_code,
            timeout=ep.response_timeout_sec,
            retries=ep.retry_attempts,
            serial_port=ep.serial_port,
            baud_rate=ep.baud_rate,
            data_bits=ep.data_bits,
            parity=ep.parity,
            stop_bits=ep.stop_bits,
        )
        return {
            "protocol_address": norm_addr,
            "slave_id": device.slave_id,
            "function_code": payload.function_code,
            "values": res.values,
            "response_time_ms": round(res.response_time_ms, 2),
        }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Block scan failed: {exc}")


@router.post("/devices/{device_id}/test-register")
async def test_register(
    device_id: uuid.UUID,
    payload: TestRegisterRequest,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    ep = device.endpoint
    try:
        norm_addr = normalize_modbus_address(payload.address, payload.address_format, payload.function_code)
        res = await _diag_pool.read_points(
            host=ep.host,
            port=ep.port,
            protocol=ep.protocol,
            slave_id=device.slave_id,
            address=norm_addr,
            count=payload.count,
            function_code=payload.function_code,
            timeout=ep.response_timeout_sec,
            retries=ep.retry_attempts,
            serial_port=ep.serial_port,
            baud_rate=ep.baud_rate,
            data_bits=ep.data_bits,
            parity=ep.parity,
            stop_bits=ep.stop_bits,
        )
        decoded = decode_registers(
            res.values,
            data_type=payload.data_type,
            byte_order=payload.byte_order,
            word_order=payload.word_order,
            scaling_factor=payload.scaling_factor,
            scaling_divisor=payload.scaling_divisor,
            byte_layout=payload.byte_layout,
        )
        return {
            "protocol_address": norm_addr,
            "raw_registers": res.values,
            "decoded_value": decoded,
            "response_time_ms": round(res.response_time_ms, 2),
        }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Register read failed: {exc}")


@router.get("/devices/{device_id}/registers")
async def list_device_registers(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    await _get_tenant_device(device_id, current_user.tenant_id, db)
    res = await db.execute(
        select(DeviceRegisterMapping)
        .where(DeviceRegisterMapping.device_id == device_id, DeviceRegisterMapping.tenant_id == current_user.tenant_id)
        .order_by(DeviceRegisterMapping.address)
    )
    return res.scalars().all()


@router.post("/devices/{device_id}/registers", status_code=status.HTTP_201_CREATED)
async def create_device_register(
    device_id: uuid.UUID,
    payload: RegisterMappingCreate,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    await _get_tenant_device(device_id, current_user.tenant_id, db)
    mapping_data = {
        k: v for k, v in payload.model_dump().items() if hasattr(DeviceRegisterMapping, k)
    }
    addr_fmt = str(getattr(payload, "address_format", "") or "").upper()
    if addr_fmt in {"1_BASED", "ONE_BASED", "MODICON", "MODSCAN"} and mapping_data.get("address", 0) > 0:
        mapping_data["address"] -= 1
    mapping = DeviceRegisterMapping(
        tenant_id=current_user.tenant_id,
        device_id=device_id,
        **mapping_data,
    )
    db.add(mapping)
    await db.commit()
    await db.refresh(mapping)
    logger.info("Added register mapping %s (addr=%d) for device %s", mapping.parameter_code, mapping.address, device_id)
    return mapping


@router.post("/devices/{device_id}/start")
async def start_acquisition(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    device.acquisition_status = "RUNNING"
    device.is_enabled = True
    await db.commit()
    logger.info("Started acquisition for device %s", device.code)
    return {"id": str(device.id), "acquisition_status": device.acquisition_status}


@router.post("/devices/{device_id}/stop")
async def stop_acquisition(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
    device.acquisition_status = "STOPPED"
    await db.commit()
    logger.info("Stopped acquisition for device %s", device.code)
    return {"id": str(device.id), "acquisition_status": device.acquisition_status}


@router.get("/monitoring/live")
async def live_monitoring(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Device).where(Device.tenant_id == current_user.tenant_id).order_by(Device.code)
    )
    devices = res.scalars().all()
    return [
        {
            "id": str(d.id),
            "code": d.code,
            "name": d.name,
            "connection_status": d.connection_status,
            "acquisition_status": d.acquisition_status,
            "last_reading_at": d.last_reading_at.isoformat() if d.last_reading_at else None,
            "last_error": d.last_error,
        }
        for d in devices
    ]


@router.get("/readings")
async def list_readings(
    device_id: uuid.UUID | None = None,
    parameter_code: str | None = None,
    limit: int = Query(100, ge=1, le=1000),
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(DeviceMeasurement, Device.name)
        .join(Device, DeviceMeasurement.device_id == Device.id)
        .where(DeviceMeasurement.tenant_id == current_user.tenant_id)
    )
    if device_id:
        stmt = stmt.where(DeviceMeasurement.device_id == device_id)
    if parameter_code:
        stmt = stmt.where(DeviceMeasurement.parameter_code == parameter_code)
    stmt = stmt.order_by(DeviceMeasurement.measured_at.desc()).limit(limit)

    rows = (await db.execute(stmt)).all()
    return [
        {
            "id": r.id,
            "device_id": str(r.device_id),
            "meter_name": meter_name,
            "parameter_code": r.parameter_code,
            "value": float(r.value),
            "unit": r.unit,
            "quality": r.quality,
            "measured_at": r.measured_at.isoformat(),
        }
        for r, meter_name in rows
    ]

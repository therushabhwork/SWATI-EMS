import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.permissions.dependencies import require_tenant_user
from app.core.security.models import User
from app.database import get_db
from app.modules.devices.models.device import CommunicationEndpoint, Device, DeviceModel, Manufacturer
from app.modules.registers.models.register_mapping import DeviceRegisterMapping
from app.modules.devices.schemas.device_schema import DeviceCreate, DeviceOut, EndpointCreate
from app.tenant.admin.routes.admin_routes import RegisterMappingCreate
from app.modules.measurements.models.measurement import DeviceMeasurement

router = APIRouter(prefix="/tenant/user", tags=["Tenant User"])


@router.get("/dashboard")
async def user_dashboard(
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    total = (
        await db.execute(select(func.count(Device.id)).where(Device.tenant_id == current_user.tenant_id))
    ).scalar() or 0
    connected = (
        await db.execute(
            select(func.count(Device.id)).where(
                Device.tenant_id == current_user.tenant_id, Device.connection_status == "CONNECTED"
            )
        )
    ).scalar() or 0
    return {"total_devices": total, "connected_devices": connected}


@router.get("/devices")
async def list_user_devices(
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Device)
        .where(Device.tenant_id == current_user.tenant_id, Device.created_by_user_id == current_user.id)
        .order_by(Device.created_at.desc())
    )
    return res.scalars().all()


@router.get("/catalog")
async def user_get_catalog(
    _: User = Depends(require_tenant_user),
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


@router.post("/manufacturers", status_code=status.HTTP_201_CREATED)
async def user_create_manufacturer(
    payload: dict,
    _: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Manufacturer name is required")
    existing = (await db.execute(select(Manufacturer).where(func.lower(Manufacturer.name) == name.lower()))).scalar_one_or_none()
    if existing:
        return {"id": str(existing.id), "code": existing.code, "name": existing.name}
    mfr = Manufacturer(code=name.upper().replace(" ", "_")[:32], name=name)
    db.add(mfr)
    await db.commit()
    await db.refresh(mfr)
    return {"id": str(mfr.id), "code": mfr.code, "name": mfr.name}


@router.post("/device-models", status_code=status.HTTP_201_CREATED)
async def user_create_device_model(
    payload: dict,
    _: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    name = (payload.get("name") or "").strip()
    mfr_id = payload.get("manufacturer_id")
    if not name or not mfr_id:
        raise HTTPException(status_code=400, detail="Manufacturer ID and model name are required")
    existing = (
        await db.execute(
            select(DeviceModel).where(
                DeviceModel.manufacturer_id == uuid.UUID(str(mfr_id)),
                func.lower(DeviceModel.name) == name.lower(),
            )
        )
    ).scalar_one_or_none()
    if existing:
        return {"id": str(existing.id), "manufacturer_id": str(existing.manufacturer_id), "code": existing.model_code, "name": existing.name}
    model = DeviceModel(manufacturer_id=uuid.UUID(str(mfr_id)), model_code=name.upper().replace(" ", "_")[:32], name=name)
    db.add(model)
    await db.commit()
    await db.refresh(model)
    return {"id": str(model.id), "manufacturer_id": str(model.manufacturer_id), "code": model.model_code, "name": model.name}


@router.get("/sites")
async def user_list_sites(
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(Device.site)
            .where(Device.tenant_id == current_user.tenant_id, Device.site.is_not(None), Device.site != "")
            .distinct()
            .order_by(Device.site)
        )
    ).scalars().all()
    return [{"name": s} for s in rows]


@router.get("/endpoints")
async def user_list_endpoints(
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(CommunicationEndpoint)
        .where(CommunicationEndpoint.tenant_id == current_user.tenant_id)
        .order_by(CommunicationEndpoint.created_at.desc())
    )
    return res.scalars().all()


@router.post("/endpoints", status_code=status.HTTP_201_CREATED)
async def user_create_endpoint(
    payload: EndpointCreate,
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    ep = CommunicationEndpoint(tenant_id=current_user.tenant_id, **payload.model_dump())
    db.add(ep)
    await db.commit()
    await db.refresh(ep)
    return ep


@router.post("/devices", status_code=status.HTTP_201_CREATED, response_model=DeviceOut)
async def user_create_device(
    payload: DeviceCreate,
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(select(Device).where(Device.tenant_id == current_user.tenant_id, Device.code == payload.code))
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=400, detail="Device code already exists for this tenant")
    device = Device(tenant_id=current_user.tenant_id, created_by_user_id=current_user.id, **payload.model_dump())
    db.add(device)
    await db.commit()
    await db.refresh(device)
    return device


@router.get("/devices/{device_id}", response_model=DeviceOut)
async def user_get_device(
    device_id: uuid.UUID,
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Device).where(
            Device.id == device_id,
            Device.tenant_id == current_user.tenant_id,
            Device.created_by_user_id == current_user.id,
        )
    )
    device = res.scalar_one_or_none()
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    out = DeviceOut.model_validate(device)
    if device.endpoint:
        out.endpoint_name = device.endpoint.name
        out.protocol = device.endpoint.protocol
        out.host = device.endpoint.host
        out.port = device.endpoint.port
        out.connect_timeout_sec = device.endpoint.connect_timeout_sec
    mfr = (await db.execute(select(Manufacturer.name).where(Manufacturer.id == device.manufacturer_id))).scalar_one_or_none()
    mdl = (await db.execute(select(DeviceModel.name).where(DeviceModel.id == device.device_model_id))).scalar_one_or_none()
    out.manufacturer_name = mfr
    out.model_name = mdl
    return out


@router.post("/devices/{device_id}/registers", status_code=status.HTTP_201_CREATED)
async def user_create_device_register(
    device_id: uuid.UUID,
    payload: RegisterMappingCreate,
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Device).where(
            Device.id == device_id,
            Device.tenant_id == current_user.tenant_id,
            Device.created_by_user_id == current_user.id,
        )
    )
    device = res.scalar_one_or_none()
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    reg = DeviceRegisterMapping(tenant_id=current_user.tenant_id, device_id=device.id, **payload.model_dump())
    db.add(reg)
    await db.commit()
    await db.refresh(reg)
    return reg


@router.get("/readings/filter-options")
async def get_user_reading_filter_options(
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    from app.modules.measurements.services.reading_filter_service import get_reading_filter_options

    return await get_reading_filter_options(db, current_user.tenant_id)


@router.get("/readings")
async def list_user_readings(
    device_id: uuid.UUID | None = None,
    parameter_code: str | None = None,
    device_ids: str | None = None,
    parameter_codes: str | None = None,
    qualities: str | None = None,
    units: str | None = None,
    min_value: float | None = None,
    max_value: float | None = None,
    measured_from: str | None = None,
    measured_to: str | None = None,
    reading_id: int | None = None,
    received_from: str | None = None,
    received_to: str | None = None,
    min_sample_seq: int | None = None,
    max_sample_seq: int | None = None,
    ingestion_batch_ids: str | None = None,
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    from app.modules.measurements.services.reading_filter_service import apply_reading_filters

    stmt = select(DeviceMeasurement, Device.name).join(Device, DeviceMeasurement.device_id == Device.id)
    stmt = apply_reading_filters(
        stmt,
        current_user.tenant_id,
        device_id=device_id,
        parameter_code=parameter_code,
        device_ids=device_ids,
        parameter_codes=parameter_codes,
        qualities=qualities,
        units=units,
        min_value=min_value,
        max_value=max_value,
        measured_from=measured_from,
        measured_to=measured_to,
        reading_id=reading_id,
        received_from=received_from,
        received_to=received_to,
        min_sample_seq=min_sample_seq,
        max_sample_seq=max_sample_seq,
        ingestion_batch_ids=ingestion_batch_ids,
    )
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

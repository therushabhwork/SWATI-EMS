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


@router.post("/manufacturers", status_code=status.HTTP_201_CREATED)
async def create_manufacturer(
    payload: dict,
    _: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    name = (payload.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Manufacturer name is required")
    existing = (await db.execute(select(Manufacturer).where(func.lower(Manufacturer.name) == name.lower()))).scalar_one_or_none()
    if existing:
        return {"id": str(existing.id), "code": existing.code, "name": existing.name}
    code = name.upper().replace(" ", "_")[:32]
    mfr = Manufacturer(code=code, name=name)
    db.add(mfr)
    await db.commit()
    await db.refresh(mfr)
    return {"id": str(mfr.id), "code": mfr.code, "name": mfr.name}


@router.post("/device-models", status_code=status.HTTP_201_CREATED)
async def create_device_model(
    payload: dict,
    _: User = Depends(require_tenant_admin),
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
    code = name.upper().replace(" ", "_")[:32]
    model = DeviceModel(manufacturer_id=uuid.UUID(str(mfr_id)), model_code=code, name=name)
    db.add(model)
    await db.commit()
    await db.refresh(model)
    return {"id": str(model.id), "manufacturer_id": str(model.manufacturer_id), "code": model.model_code, "name": model.name}


@router.get("/sites")
async def list_sites(
    current_user: User = Depends(require_tenant_admin),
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


@router.get("/departments")
async def list_company_departments(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import case, func
    from app.core.security.models import Role, UserRole

    rows = (
        await db.execute(
            select(
                Role.id.label("dept_id"),
                Role.name.label("dept_name"),
                func.count(User.id).label("total_users"),
                func.coalesce(func.sum(case((User.is_active.is_(True), 1), else_=0)), 0).label("active_users"),
                func.coalesce(func.sum(case((User.is_active.is_(False), 1), else_=0)), 0).label("inactive_users"),
            )
            .select_from(User)
            .outerjoin(UserRole, UserRole.user_id == User.id)
            .outerjoin(Role, Role.id == UserRole.role_id)
            .where(User.tenant_id == current_user.tenant_id)
            .group_by(Role.id, Role.name)
            .order_by(Role.name)
        )
    ).all()

    departments = [
        {
            "id": str(r.dept_id) if r.dept_id else "unassigned",
            "name": r.dept_name or "Unassigned Department",
            "total_users": int(r.total_users or 0),
            "active_users": int(r.active_users or 0),
            "inactive_users": int(r.inactive_users or 0),
        }
        for r in rows
    ]
    return {"total_departments": len(departments), "departments": departments}


@router.get("/departments/{dept_id}/users")
async def list_company_department_users(
    dept_id: str,
    search: str | None = None,
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 10,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import func
    from app.core.security.models import Role, UserRole

    stmt = (
        select(User, Role.name.label("role_name"))
        .outerjoin(UserRole, UserRole.user_id == User.id)
        .outerjoin(Role, Role.id == UserRole.role_id)
        .where(User.tenant_id == current_user.tenant_id)
    )
    if dept_id == "unassigned":
        stmt = stmt.where(UserRole.role_id.is_(None))
    else:
        stmt = stmt.where(UserRole.role_id == dept_id)

    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where((User.full_name.ilike(q)) | (User.email.ilike(q)))

    if status_filter == "Active":
        stmt = stmt.where(User.is_active.is_(True))
    elif status_filter == "Inactive":
        stmt = stmt.where(User.is_active.is_(False))

    total = (await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one()
    offset = max(0, (page - 1) * page_size)
    rows = (
        await db.execute(stmt.order_by(User.created_at.desc()).offset(offset).limit(page_size))
    ).all()

    items = [
        {
            "id": str(u.id),
            "full_name": u.full_name or u.email,
            "email": u.email,
            "is_active": u.is_active,
            "role": "Admin" if role_name == "TENANT_ADMIN" else "User" if role_name == "TENANT_USER" else (role_name or "User"),
            "created_at": u.created_at.isoformat(),
        }
        for u, role_name in rows
    ]
    total_pages = max(1, (total + page_size - 1) // page_size)
    return {"items": items, "total": total, "page": page, "total_pages": total_pages}


@router.post("/departments/{dept_id}/users", status_code=status.HTTP_201_CREATED)
async def create_company_department_user(
    dept_id: str,
    payload: dict,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.auth import hash_password
    from app.core.security.models import Role, UserRole

    email = (payload.get("email") or "").strip().lower()
    full_name = (payload.get("full_name") or "").strip()
    password = payload.get("password") or ""
    if not email or not full_name or len(password) < 6:
        raise HTTPException(status_code=400, detail="Full name, email, and 6+ char password required")

    existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")

    role_obj = None
    if dept_id != "unassigned":
        role_obj = (await db.execute(select(Role).where(Role.id == dept_id))).scalar_one_or_none()
    if role_obj is None:
        role_obj = (await db.execute(select(Role).where(Role.name == "TENANT_USER"))).scalar_one_or_none()

    user = User(
        tenant_id=current_user.tenant_id,
        email=email,
        full_name=full_name,
        password_hash=hash_password(password),
        is_active=bool(payload.get("is_active", True)),
        is_super_admin=False,
    )
    db.add(user)
    await db.flush()
    if role_obj:
        db.add(UserRole(user_id=user.id, role_id=role_obj.id))
    await db.commit()
    return {"id": str(user.id), "email": user.email, "full_name": user.full_name}


@router.get("/users/{user_id}")
async def get_company_user_details(
    user_id: str,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.models import Role, UserRole

    row = (
        await db.execute(
            select(User, Role.name.label("role_name"))
            .outerjoin(UserRole, UserRole.user_id == User.id)
            .outerjoin(Role, Role.id == UserRole.role_id)
            .where(User.id == user_id, User.tenant_id == current_user.tenant_id)
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="User not found")
    u, role_name = row
    return {
        "id": str(u.id),
        "full_name": u.full_name or u.email,
        "email": u.email,
        "is_active": u.is_active,
        "role": "Admin" if role_name == "TENANT_ADMIN" else "User" if role_name == "TENANT_USER" else (role_name or "User"),
        "created_at": u.created_at.isoformat(),
    }


@router.patch("/users/{user_id}")
async def update_company_user(
    user_id: str,
    payload: dict,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    user = (
        await db.execute(select(User).where(User.id == user_id, User.tenant_id == current_user.tenant_id))
    ).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "full_name" in payload and payload["full_name"] is not None:
        user.full_name = payload["full_name"].strip()
    if "email" in payload and payload["email"] is not None:
        user.email = payload["email"].strip().lower()
    if "is_active" in payload:
        user.is_active = bool(payload["is_active"])
    await db.commit()
    return {"id": str(user.id), "full_name": user.full_name, "email": user.email, "is_active": user.is_active}


@router.post("/users/{user_id}/reset-password")
async def reset_company_user_password(
    user_id: str,
    payload: dict,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.auth import hash_password

    new_pw = payload.get("newPassword") or ""
    if len(new_pw) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    user = (
        await db.execute(select(User).where(User.id == user_id, User.tenant_id == current_user.tenant_id))
    ).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    user.password_hash = hash_password(new_pw)
    await db.commit()
    return {"success": True}


@router.delete("/users/{user_id}")
async def delete_company_user(
    user_id: str,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import delete as sql_delete

    res = await db.execute(
        sql_delete(User).where(
            User.id == user_id,
            User.tenant_id == current_user.tenant_id,
            User.is_super_admin.is_(False),
        )
    )
    await db.commit()
    if (res.rowcount or 0) == 0:
        raise HTTPException(status_code=404, detail="User not found or protected")
    return {"deleted": True}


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


@router.patch("/devices/{device_id}")
async def update_device_inline(
    device_id: str,
    payload: dict,
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    device = (
        await db.execute(
            select(Device).where(Device.id == device_id, Device.tenant_id == current_user.tenant_id)
        )
    ).scalar_one_or_none()
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    for field in ("name", "code", "site", "serial_number", "description", "device_status"):
        if field in payload:
            setattr(device, field, payload[field])
    if "polling_interval_sec" in payload and payload["polling_interval_sec"] is not None:
        device.polling_interval_sec = int(payload["polling_interval_sec"])
    await db.commit()
    await db.refresh(device)
    return device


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
        device = Device(tenant_id=current_user.tenant_id, created_by_user_id=current_user.id, **payload.model_dump())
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
    device = await _get_tenant_device(device_id, current_user.tenant_id, db)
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


@router.get("/readings/filter-options")
async def get_admin_reading_filter_options(
    current_user: User = Depends(require_tenant_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.modules.measurements.services.reading_filter_service import get_reading_filter_options

    return await get_reading_filter_options(db, current_user.tenant_id)


@router.get("/readings")
async def list_readings(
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
    limit: int = Query(100, ge=1, le=1000),
    current_user: User = Depends(require_tenant_admin),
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

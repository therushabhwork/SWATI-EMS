from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.permissions.dependencies import require_tenant_user
from app.core.security.models import User
from app.database import get_db
from app.modules.devices.models.device import Device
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
        select(Device).where(Device.tenant_id == current_user.tenant_id).order_by(Device.created_at.desc())
    )
    return res.scalars().all()


@router.get("/readings")
async def list_user_readings(
    limit: int = Query(50, ge=1, le=500),
    current_user: User = Depends(require_tenant_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(DeviceMeasurement)
        .where(DeviceMeasurement.tenant_id == current_user.tenant_id)
        .order_by(DeviceMeasurement.measured_at.desc())
        .limit(limit)
    )
    rows = res.scalars().all()
    return [
        {
            "id": r.id,
            "device_id": str(r.device_id),
            "parameter_code": r.parameter_code,
            "value": float(r.value),
            "unit": r.unit,
            "quality": r.quality,
            "measured_at": r.measured_at.isoformat(),
        }
        for r in rows
    ]

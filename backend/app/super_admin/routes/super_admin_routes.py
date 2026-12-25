from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.logging.logger import get_logger
from app.core.permissions.dependencies import require_super_admin
from app.core.security.models import User
from app.database import get_db
from app.super_admin.models.tenant import Tenant

logger = get_logger(__name__)
router = APIRouter(prefix="/super-admin", tags=["Super Admin"])


class CompanyCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=255)
    notes: str | None = None


@router.get("/dashboard")
async def super_admin_dashboard(
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    total_companies = (await db.execute(select(func.count(Tenant.id)))).scalar() or 0
    active_companies = (
        await db.execute(select(func.count(Tenant.id)).where(Tenant.is_active.is_(True)))
    ).scalar() or 0
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    return {
        "total_companies": total_companies,
        "active_companies": active_companies,
        "total_users": total_users,
    }


@router.get("/companies")
async def list_companies(
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Tenant).order_by(Tenant.created_at.desc()))
    companies = res.scalars().all()
    return [
        {
            "id": str(c.id),
            "code": c.code,
            "name": c.name,
            "is_active": c.is_active,
            "notes": c.notes,
            "created_at": c.created_at.isoformat(),
        }
        for c in companies
    ]


@router.post("/companies", status_code=status.HTTP_201_CREATED)
async def create_company(
    payload: CompanyCreate,
    admin: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = (await db.execute(select(Tenant).where(Tenant.code == payload.code))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=400, detail="Company code already exists")
    company = Tenant(code=payload.code, name=payload.name, notes=payload.notes, is_active=True)
    db.add(company)
    await db.commit()
    await db.refresh(company)
    logger.info("Super Admin %s created company %s (%s)", admin.email, company.code, company.id)
    return {"id": str(company.id), "code": company.code, "name": company.name, "is_active": company.is_active}

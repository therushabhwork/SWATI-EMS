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


@router.get("/companies/filter-options")
async def get_company_filter_options(
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(select(Tenant.code, Tenant.name).order_by(Tenant.name))).all()
    return {
        "statuses": [
            {"value": "Active", "label": "Active"},
            {"value": "Inactive", "label": "Inactive"},
        ],
        "codes": [{"value": r.code, "label": r.code} for r in rows],
        "names": [{"value": r.name, "label": r.name} for r in rows],
    }


@router.get("/companies")
async def list_companies(
    search: str | None = None,
    statuses: str | None = None,
    codes: str | None = None,
    names: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Tenant)
    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where((Tenant.name.ilike(q)) | (Tenant.code.ilike(q)))

    if statuses:
        status_list = [s.strip().lower() for s in statuses.split(",") if s.strip()]
        if "active" in status_list and "inactive" not in status_list:
            stmt = stmt.where(Tenant.is_active.is_(True))
        elif "inactive" in status_list and "active" not in status_list:
            stmt = stmt.where(Tenant.is_active.is_(False))

    if codes:
        code_list = [c.strip() for c in codes.split(",") if c.strip()]
        if code_list:
            stmt = stmt.where(Tenant.code.in_(code_list))

    if names:
        name_list = [n.strip() for n in names.split(",") if n.strip()]
        if name_list:
            stmt = stmt.where(Tenant.name.in_(name_list))

    if start_date:
        from datetime import datetime
        try:
            stmt = stmt.where(Tenant.created_at >= datetime.fromisoformat(start_date))
        except ValueError:
            pass
    if end_date:
        from datetime import datetime
        try:
            stmt = stmt.where(Tenant.created_at <= datetime.fromisoformat(f"{end_date}T23:59:59"))
        except ValueError:
            pass

    res = await db.execute(stmt.order_by(Tenant.created_at.desc()))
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


@router.patch("/companies/{company_id}/status")
async def update_company_status(
    company_id: str,
    payload: dict,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    tenant = (await db.execute(select(Tenant).where(Tenant.id == company_id))).scalar_one_or_none()
    if tenant is None:
        raise HTTPException(status_code=404, detail="Company not found")
    tenant.is_active = bool(payload.get("is_active", not tenant.is_active))
    await db.commit()
    await db.refresh(tenant)
    return {"id": str(tenant.id), "is_active": tenant.is_active}


@router.post("/companies/bulk-delete")
async def bulk_delete_companies(
    payload: dict,
    current_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    ids = payload.get("ids") or []
    if not ids:
        return {"deleted": 0}
    from sqlalchemy import delete as sql_delete
    res = await db.execute(sql_delete(Tenant).where(Tenant.id.in_(ids)))
    await db.commit()
    return {"deleted": res.rowcount or 0}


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

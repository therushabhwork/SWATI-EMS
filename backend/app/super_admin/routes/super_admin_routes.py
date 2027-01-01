from fastapi import APIRouter, Depends, HTTPException, Request, status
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


@router.get("/platform-departments")
async def list_platform_departments(
    _: User = Depends(require_super_admin),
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
async def list_platform_department_users(
    dept_id: str,
    search: str | None = None,
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 10,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import func
    from app.core.security.models import Role, UserRole

    stmt = (
        select(User, Role.name.label("role_name"))
        .outerjoin(UserRole, UserRole.user_id == User.id)
        .outerjoin(Role, Role.id == UserRole.role_id)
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


@router.get("/companies/{company_id}/departments/{dept_id}/users")
async def list_department_users(
    company_id: str,
    dept_id: str,
    search: str | None = None,
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 10,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import func
    from app.core.security.models import Role, UserRole

    stmt = (
        select(User, Role.name.label("role_name"))
        .outerjoin(UserRole, UserRole.user_id == User.id)
        .outerjoin(Role, Role.id == UserRole.role_id)
        .where(User.tenant_id == company_id)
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


@router.get("/users/{user_id}")
async def get_user_details(
    user_id: str,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.models import Role, UserRole

    row = (
        await db.execute(
            select(User, Role.name.label("role_name"))
            .outerjoin(UserRole, UserRole.user_id == User.id)
            .outerjoin(Role, Role.id == UserRole.role_id)
            .where(User.id == user_id)
        )
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="User not found")
    u, role_name = row
    return {
        "id": str(u.id),
        "tenant_id": str(u.tenant_id) if u.tenant_id else None,
        "full_name": u.full_name or u.email,
        "email": u.email,
        "is_active": u.is_active,
        "role": "Admin" if role_name == "TENANT_ADMIN" else "User" if role_name == "TENANT_USER" else (role_name or "User"),
        "raw_role": role_name,
        "created_at": u.created_at.isoformat(),
    }


@router.post("/companies/{company_id}/departments/{dept_id}/users", status_code=status.HTTP_201_CREATED)
async def create_department_user(
    company_id: str,
    dept_id: str,
    payload: dict,
    _: User = Depends(require_super_admin),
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
        tenant_id=company_id,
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


@router.patch("/users/{user_id}")
async def update_department_user(
    user_id: str,
    payload: dict,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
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
async def reset_user_password(
    user_id: str,
    payload: dict,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.auth import hash_password

    new_pw = payload.get("newPassword") or ""
    if len(new_pw) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    user.password_hash = hash_password(new_pw)
    await db.commit()
    return {"success": True}


@router.delete("/users/{user_id}")
async def delete_department_user(
    user_id: str,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import delete as sql_delete
    res = await db.execute(sql_delete(User).where(User.id == user_id, User.is_super_admin.is_(False)))
    await db.commit()
    if (res.rowcount or 0) == 0:
        raise HTTPException(status_code=404, detail="User not found or protected")
    return {"deleted": True}


@router.get("/companies/{company_id}/details")
async def get_company_details(
    company_id: str,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import case, func
    from app.core.security.models import Role, UserRole

    tenant = (await db.execute(select(Tenant).where(Tenant.id == company_id))).scalar_one_or_none()
    if tenant is None:
        raise HTTPException(status_code=404, detail="Company not found")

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
            .where(User.tenant_id == company_id)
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

    return {
        "company": {
            "id": str(tenant.id),
            "name": tenant.name,
            "code": tenant.code,
            "is_active": tenant.is_active,
            "created_at": tenant.created_at.isoformat(),
            "site_url": "/tenant/admin/dashboard",
        },
        "department_summary": {
            "total_departments": len(departments),
            "departments": departments,
        },
    }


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


@router.post("/companies/provision", status_code=status.HTTP_201_CREATED)
async def provision_company(
    payload: dict,
    admin_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security.auth import hash_password
    from app.core.security.models import Role, UserRole

    comp = payload.get("company") or {}
    adm = payload.get("admin") or {}
    usr = payload.get("defaultUser") or {}

    comp_name = (comp.get("name") or "").strip()
    comp_code = (comp.get("code") or "").strip()
    if not comp_name or not comp_code:
        raise HTTPException(status_code=400, detail="Company name and code are required")

    adm_email = (adm.get("email") or "").strip().lower()
    usr_email = (usr.get("email") or "").strip().lower()
    if not adm_email or not usr_email:
        raise HTTPException(status_code=400, detail="Admin and default user emails are required")
    if adm_email == usr_email:
        raise HTTPException(status_code=400, detail="Admin and default user emails must be different")

    adm_pw = adm.get("password") or ""
    usr_pw = usr.get("password") or ""
    if len(adm_pw) < 6 or len(usr_pw) < 6:
        raise HTTPException(status_code=400, detail="Passwords must be at least 6 characters")

    existing_tenant = (
        await db.execute(select(Tenant).where(Tenant.code == comp_code))
    ).scalar_one_or_none()
    if existing_tenant is not None:
        raise HTTPException(status_code=400, detail="Company code already exists")

    existing_emails = (
        await db.execute(select(User.email).where(User.email.in_([adm_email, usr_email])))
    ).scalars().all()
    if existing_emails:
        raise HTTPException(status_code=400, detail=f"Email already exists: {existing_emails[0]}")

    roles_rows = (
        await db.execute(select(Role).where(Role.name.in_(["TENANT_ADMIN", "TENANT_USER"])))
    ).scalars().all()
    role_map = {r.name: r for r in roles_rows}
    if "TENANT_ADMIN" not in role_map or "TENANT_USER" not in role_map:
        raise HTTPException(status_code=500, detail="Required roles not configured in database")

    try:
        tenant = Tenant(
            code=comp_code,
            name=comp_name,
            notes=comp.get("website") or None,
            is_active=bool(comp.get("isActive", True)),
        )
        db.add(tenant)
        await db.flush()

        adm_user = User(
            tenant_id=tenant.id,
            email=adm_email,
            full_name=(adm.get("fullName") or "").strip(),
            password_hash=hash_password(adm_pw),
            is_active=True,
            is_super_admin=False,
        )
        db.add(adm_user)
        await db.flush()
        db.add(UserRole(user_id=adm_user.id, role_id=role_map["TENANT_ADMIN"].id))

        def_user = User(
            tenant_id=tenant.id,
            email=usr_email,
            full_name=(usr.get("fullName") or "").strip(),
            password_hash=hash_password(usr_pw),
            is_active=True,
            is_super_admin=False,
        )
        db.add(def_user)
        await db.flush()
        db.add(UserRole(user_id=def_user.id, role_id=role_map["TENANT_USER"].id))

        await db.commit()
    except Exception as exc:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))

    return {
        "success": True,
        "message": "Company and initial accounts created successfully.",
        "data": {
            "company": {"id": str(tenant.id), "code": tenant.code, "name": tenant.name},
            "admin": {"id": str(adm_user.id), "fullName": adm_user.full_name, "email": adm_user.email, "role": "Company Admin"},
            "defaultUser": {"id": str(def_user.id), "fullName": def_user.full_name, "email": def_user.email, "role": "Company User"},
        },
    }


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


@router.get("/ingestion-monitoring")
async def get_ingestion_monitoring(
    request: Request,
    _: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import text

    acquisition_manager = getattr(request.app.state, "acquisition_manager", None)
    if acquisition_manager is None:
        raise HTTPException(status_code=503, detail="Acquisition manager not initialized")

    metrics = acquisition_manager.pipeline.repository.get_metrics()
    pg_connected = True
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        pg_connected = False

    tenants_rows = (await db.execute(select(Tenant.id, Tenant.name))).all()
    tenant_map = {str(t.id): t.name for t in tenants_rows}
    for t in metrics["tenants"]:
        t["tenant_name"] = tenant_map.get(t["tenant_id"], t["tenant_id"])
        t["status"] = "Backlogged" if t["pending_count"] > 5000 else "Healthy"

    pending = metrics["pending_readings"]
    overall_status = "Critical" if not pg_connected or pending >= metrics["max_pending_readings"] else ("Backlogged" if pending > 5000 else "Healthy")
    return {
        **metrics,
        "overall_status": overall_status,
        "postgres_connected": pg_connected,
        "sqlite_wal_active": True,
    }

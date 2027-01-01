from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security.auth import hash_password
from app.core.security.models import Role, User, UserRole


async def provision_department_user(
    db: AsyncSession,
    tenant_id: str,
    dept_id: str,
    payload: dict,
    allow_admin_role: bool = True,
) -> dict:
    email = (payload.get("email") or "").strip().lower()
    full_name = (payload.get("full_name") or "").strip()
    password = payload.get("password") or ""
    if not email or not full_name or len(password) < 6:
        raise HTTPException(status_code=400, detail="Full name, email, and 6+ char password required")

    existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")

    requested_role = payload.get("role_id") or dept_id
    role_obj = None
    if requested_role and requested_role != "unassigned":
        role_obj = (await db.execute(select(Role).where(Role.id == requested_role))).scalar_one_or_none()
    if role_obj is None:
        role_obj = (await db.execute(select(Role).where(Role.name == "TENANT_USER"))).scalar_one_or_none()

    if role_obj and role_obj.name == "SUPER_ADMIN":
        raise HTTPException(status_code=403, detail="Cannot assign SUPER_ADMIN role")
    if not allow_admin_role and role_obj and role_obj.name == "TENANT_ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized to assign TENANT_ADMIN role")

    user = User(
        tenant_id=tenant_id,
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
    await db.refresh(user)
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "role": role_obj.name if role_obj else "TENANT_USER",
        "is_active": user.is_active,
    }

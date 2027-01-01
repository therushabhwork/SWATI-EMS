import uuid
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.security.auth import decode_access_token
from app.core.security.models import User
from app.database import get_db

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided",
        )
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
        )

    stmt = select(User).where(User.id == user_id, User.is_active.is_(True))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )
    return user


def _user_role_names(user: User) -> set[str]:
    return {ur.role.name for ur in user.roles if ur.role is not None}


async def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_super_admin and "SUPER_ADMIN" not in _user_role_names(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin privileges required",
        )
    return current_user


async def require_tenant_admin(
    request: Request,
    current_user: User = Depends(get_current_user),
) -> User:
    roles = _user_role_names(current_user)
    if current_user.is_super_admin or "SUPER_ADMIN" in roles:
        x_tenant_id = request.headers.get("X-Tenant-Id")
        if x_tenant_id:
            try:
                current_user.tenant_id = uuid.UUID(x_tenant_id)
            except ValueError:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid X-Tenant-Id")
    if current_user.tenant_id is None or ("TENANT_ADMIN" not in roles and "SUPER_ADMIN" not in roles):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tenant Admin privileges required",
        )
    return current_user


async def require_tenant_user(current_user: User = Depends(get_current_user)) -> User:
    roles = _user_role_names(current_user)
    if current_user.tenant_id is None or not ({"TENANT_USER", "TENANT_ADMIN", "SUPER_ADMIN"} & roles):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tenant User privileges required",
        )
    return current_user

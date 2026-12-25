import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.logging.logger import get_logger
from app.core.permissions.dependencies import get_current_user
from app.core.security.auth import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.core.security.models import User
from app.database import get_db

logger = get_logger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: dict


def _serialize_user(user: User, roles: list[str]) -> dict:
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "tenant_id": str(user.tenant_id) if user.tenant_id else None,
        "roles": roles,
        "is_super_admin": user.is_super_admin,
    }


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.email == payload.email, User.is_active.is_(True))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        logger.warning("Failed login attempt for email=%s", payload.email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    roles = [ur.role.name for ur in user.roles if ur.role is not None]
    access_token = create_access_token(
        subject=str(user.id),
        tenant_id=str(user.tenant_id) if user.tenant_id else None,
        roles=roles,
        is_super_admin=user.is_super_admin,
    )
    refresh_token = create_refresh_token(subject=str(user.id))
    logger.info("User logged in: email=%s roles=%s tenant_id=%s", user.email, roles, user.tenant_id)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=_serialize_user(user, roles),
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_session(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    try:
        decoded = decode_token(payload.refresh_token)
        if decoded.get("type") != "refresh":
            raise ValueError("Invalid token type")
        user_id = uuid.UUID(decoded["sub"])
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    stmt = select(User).where(User.id == user_id, User.is_active.is_(True))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

    roles = [ur.role.name for ur in user.roles if ur.role is not None]
    access_token = create_access_token(
        subject=str(user.id),
        tenant_id=str(user.tenant_id) if user.tenant_id else None,
        roles=roles,
        is_super_admin=user.is_super_admin,
    )
    new_refresh = create_refresh_token(subject=str(user.id))
    logger.info("Session refreshed for user=%s", user.email)
    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh,
        user=_serialize_user(user, roles),
    )


@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    logger.info("User signed out: email=%s", current_user.email)
    return {"status": "signed_out"}


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    roles = [ur.role.name for ur in current_user.roles if ur.role is not None]
    return _serialize_user(current_user, roles)

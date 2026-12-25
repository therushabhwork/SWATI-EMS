from fastapi import APIRouter
from app.core.security.routes import router as auth_router
from app.database import check_database_health
from app.super_admin.routes.super_admin_routes import router as super_admin_router
from app.tenant.admin.routes.admin_routes import router as tenant_admin_router
from app.tenant.users.routes.user_routes import router as tenant_user_router

api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)
api_router.include_router(super_admin_router)
api_router.include_router(tenant_admin_router)
api_router.include_router(tenant_user_router)


@api_router.get("/health", tags=["Health"])
async def health_check():
    db_ok = await check_database_health()
    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
    }

import asyncio
import sys

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from sqlalchemy import select
from app.config import get_settings
from app.core.logging.logger import get_logger, setup_logging
from app.core.security.auth import hash_password
from app.core.security.models import Role, User, UserRole
from app.database import AsyncSessionLocal
from app.modules.devices.models.device import DeviceModel, Manufacturer
from app.super_admin.models.tenant import Tenant

settings = get_settings()
setup_logging(log_level=settings.LOG_LEVEL, log_format=settings.LOG_FORMAT)
logger = get_logger(__name__)


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        # 1. Seed Roles
        role_defs = {
            "SUPER_ADMIN": "Platform-wide Super Administrator",
            "TENANT_ADMIN": "Company / Tenant Administrator",
            "TENANT_USER": "Company / Tenant Operator",
        }
        roles_map: dict[str, Role] = {}
        for name, desc in role_defs.items():
            res = await db.execute(select(Role).where(Role.name == name))
            role = res.scalar_one_or_none()
            if role is None:
                role = Role(name=name, description=desc)
                db.add(role)
                await db.flush()
                logger.info("Created role: %s", name)
            roles_map[name] = role

        # 2. Seed Default Tenant
        res = await db.execute(select(Tenant).where(Tenant.code == settings.DEFAULT_TENANT_CODE))
        tenant = res.scalar_one_or_none()
        if tenant is None:
            tenant = Tenant(
                code=settings.DEFAULT_TENANT_CODE,
                name=settings.DEFAULT_TENANT_NAME,
                is_active=True,
                notes="Phase 1 default tenant",
            )
            db.add(tenant)
            await db.flush()
            logger.info("Created default tenant: %s (%s)", tenant.code, tenant.id)

        # 3. Seed Users
        users_to_seed = [
            ("superadmin@ems.local", "Super Admin", "SuperAdmin@123!", None, True, "SUPER_ADMIN"),
            ("admin@default-ems.local", "Tenant Admin", "TenantAdmin@123!", tenant.id, False, "TENANT_ADMIN"),
            ("operator@default-ems.local", "Tenant Operator", "Operator@123!", tenant.id, False, "TENANT_USER"),
        ]
        for email, full_name, pwd, t_id, is_sa, role_name in users_to_seed:
            res = await db.execute(select(User).where(User.email == email))
            user = res.scalar_one_or_none()
            if user is None:
                user = User(
                    tenant_id=t_id,
                    email=email,
                    full_name=full_name,
                    password_hash=hash_password(pwd),
                    is_active=True,
                    is_super_admin=is_sa,
                )
                db.add(user)
                await db.flush()
                db.add(UserRole(user_id=user.id, role_id=roles_map[role_name].id))
                logger.info("Created user: %s with role %s", email, role_name)

        # 4. Seed Default Manufacturer & Model (ABB M1M 12)
        res = await db.execute(select(Manufacturer).where(Manufacturer.code == "ABB"))
        mfr = res.scalar_one_or_none()
        if mfr is None:
            mfr = Manufacturer(code="ABB", name="ABB")
            db.add(mfr)
            await db.flush()
            logger.info("Created manufacturer: ABB")

        res = await db.execute(
            select(DeviceModel).where(DeviceModel.manufacturer_id == mfr.id, DeviceModel.model_code == "M1M_12")
        )
        if res.scalar_one_or_none() is None:
            db.add(DeviceModel(manufacturer_id=mfr.id, model_code="M1M_12", name="ABB M1M 12"))
            logger.info("Created device model: ABB M1M 12")

        await db.commit()
        logger.info("Database seeding completed successfully.")


if __name__ == "__main__":
    asyncio.run(seed())

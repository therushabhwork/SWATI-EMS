from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    APP_NAME: str = "EMS-Automation"
    APP_ENV: str = "development"
    DEBUG: bool = True
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "detailed"  # "detailed" for human-readable terminal, "json" for structured

    # Server
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8010
    CORS_ORIGINS: str = "http://localhost:5180,http://127.0.0.1:5180"

    # Database
    DATABASE_URL: str = "postgresql+psycopg://ems_user:ems_dev_password_2026@localhost:5432/ems_db"
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_POOL_RECYCLE: int = 1800
    DB_QUERY_TIMEOUT: int = 30

    # Security
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Default Tenant
    DEFAULT_TENANT_CODE: str = "DEFAULT_EMS"
    DEFAULT_TENANT_NAME: str = "Default Industrial EMS"

    # Modbus & Acquisition
    MODBUS_CONNECT_TIMEOUT: float = 5.0
    MODBUS_RESPONSE_TIMEOUT: float = 3.0
    MODBUS_RETRY_ATTEMPTS: int = 3
    MODBUS_RECONNECT_INTERVAL: float = 10.0
    ACQUISITION_WORKER_COUNT: int = 4
    MAX_DEVICE_CONCURRENCY: int = 50
    DEFAULT_POLLING_INTERVAL_SEC: int = 10

    # Ingestion & Durable Spool
    INGESTION_BATCH_SIZE: int = 1000
    INGESTION_FLUSH_INTERVAL_SEC: float = 2.0
    INGESTION_QUEUE_CAPACITY: int = 50000
    SPOOL_DIR: str = "./spool"
    SPOOL_MAX_DISK_MB: int = 2048

    # Retention
    RETENTION_MEASUREMENTS_DAYS: int = 365
    RETENTION_RAW_READINGS_DAYS: int = 7
    RETENTION_ERRORS_DAYS: int = 30
    RETENTION_AUDIT_DAYS: int = 365

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

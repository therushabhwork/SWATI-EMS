import asyncio
import sys
import time
from contextlib import asynccontextmanager

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.core.logging.logger import get_logger, setup_logging
from app.database import check_database_health, engine
from app.modules.acquisition.workers.acquisition_manager import AcquisitionManager
from app.routes.api_routes import api_router

settings = get_settings()
setup_logging(log_level=settings.LOG_LEVEL, log_format=settings.LOG_FORMAT)
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s in %s mode on %s:%s", settings.APP_NAME, settings.APP_ENV, settings.BACKEND_HOST, settings.BACKEND_PORT)
    db_ok = await check_database_health()
    logger.info("PostgreSQL initial connectivity: %s", "OK" if db_ok else "FAILED")
    acq_manager = AcquisitionManager()
    app.state.acquisition_manager = acq_manager
    await acq_manager.start()
    yield
    logger.info("Shutting down %s; stopping acquisition and disposing database engine pool...", settings.APP_NAME)
    await acq_manager.stop()
    await engine.dispose()
    logger.info("Shutdown complete.")


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start_time) * 1000
    logger.info(
        "HTTP %s %s -> %d (%.2f ms)",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response


app.include_router(api_router)

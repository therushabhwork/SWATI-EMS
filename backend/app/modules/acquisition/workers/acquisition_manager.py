import asyncio
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import List
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from app.config import get_settings
from app.core.logging.logger import get_logger
from app.database import AsyncSessionLocal
from app.modules.communication.drivers.modbus_driver import GatewayConnectionPool
from app.modules.devices.models.device import Device
from app.modules.ingestion.buffer.ingestion_pipeline import (
    BoundedIngestionPipeline,
    MeasurementRecord,
)
from app.modules.measurements.models.measurement import DeviceMeasurement
from app.modules.registers.models.register_mapping import DeviceRegisterMapping
from app.modules.registers.services.decoder import (
    RegisterSpec,
    decode_registers,
    group_contiguous_registers,
)

logger = get_logger(__name__)
settings = get_settings()


class AcquisitionManager:
    """Coordinates background device polling and batch ingestion."""

    def __init__(self) -> None:
        self.pool = GatewayConnectionPool()
        self.pipeline = BoundedIngestionPipeline(
            batch_size=settings.INGESTION_BATCH_SIZE,
            flush_interval_sec=settings.INGESTION_FLUSH_INTERVAL_SEC,
            queue_capacity=settings.INGESTION_QUEUE_CAPACITY,
            spool_dir=settings.SPOOL_DIR,
        )
        self._running = False
        self._tasks: List[asyncio.Task] = []
        self._last_polled: dict[str, float] = {}
        self._stats: dict[str, dict] = {}

    def get_device_stats(self, device_id: str) -> dict:
        return self._stats.get(
            device_id,
            {"total_polls": 0, "successful_polls": 0, "failed_polls": 0, "avg_response_time_ms": 0.0},
        )

    def reset_device_stats(self, device_id: str) -> dict:
        self._stats[device_id] = {
            "total_polls": 0,
            "successful_polls": 0,
            "failed_polls": 0,
            "avg_response_time_ms": 0.0,
        }
        return self._stats[device_id]

    async def _persist_batch(self, batch_id: str, records: List[MeasurementRecord]) -> None:
        async with AsyncSessionLocal() as db:
            rows = [
                {
                    "tenant_id": uuid.UUID(r.tenant_id),
                    "device_id": uuid.UUID(r.device_id),
                    "parameter_code": r.parameter_id,
                    "value": Decimal(str(r.value)),
                    "unit": r.unit_id,
                    "quality": r.quality,
                    "measured_at": datetime.fromisoformat(r.measured_at),
                    "received_at": datetime.fromisoformat(r.received_at),
                    "sample_seq": r.sample_seq,
                    "ingestion_batch_id": uuid.UUID(batch_id),
                }
                for r in records
            ]
            stmt = insert(DeviceMeasurement).values(rows).on_conflict_do_nothing()
            await db.execute(stmt)
            await db.commit()

    async def _poll_loop(self) -> None:
        logger.info("Acquisition poll loop started.")
        while self._running:
            try:
                async with AsyncSessionLocal() as db:
                    res = await db.execute(
                        select(Device).where(Device.is_enabled.is_(True), Device.acquisition_status == "RUNNING")
                    )
                    devices = res.scalars().all()
                    for dev in devices:
                        dev_key = str(dev.id)
                        now_mono = asyncio.get_running_loop().time()
                        last_t = self._last_polled.get(dev_key, 0.0)
                        if (now_mono - last_t) < max(1, dev.polling_interval_sec):
                            continue
                        self._last_polled[dev_key] = now_mono

                        ep = dev.endpoint
                        now_iso = datetime.now(timezone.utc).isoformat()
                        stat = self._stats.setdefault(
                            dev_key,
                            {"total_polls": 0, "successful_polls": 0, "failed_polls": 0, "avg_response_time_ms": 0.0},
                        )
                        try:
                            mappings = (
                                await db.execute(
                                    select(DeviceRegisterMapping).where(
                                        DeviceRegisterMapping.device_id == dev.id,
                                        DeviceRegisterMapping.is_enabled.is_(True),
                                    )
                                )
                            ).scalars().all()
                            specs = [
                                RegisterSpec(
                                    parameter_code=m.parameter_code,
                                    address=m.address,
                                    count=m.count,
                                    data_type=m.data_type,
                                    byte_order=m.byte_order,
                                    word_order=m.word_order,
                                    scaling_factor=m.scaling_factor,
                                    unit=m.unit,
                                    function_code=m.function_code,
                                )
                                for m in mappings
                            ]
                            for group in group_contiguous_registers(specs):
                                start_addr = group[0].address
                                end_addr = max(s.address + s.count for s in group)
                                total_count = end_addr - start_addr
                                stat["total_polls"] += 1
                                res = await self.pool.read_points(
                                    host=ep.host,
                                    port=ep.port,
                                    protocol=ep.protocol,
                                    slave_id=dev.slave_id,
                                    address=start_addr,
                                    count=total_count,
                                    function_code=group[0].function_code,
                                    timeout=ep.response_timeout_sec,
                                    retries=ep.retry_attempts,
                                    serial_port=ep.serial_port,
                                    baud_rate=ep.baud_rate,
                                    data_bits=ep.data_bits,
                                    parity=ep.parity,
                                    stop_bits=ep.stop_bits,
                                )
                                stat["successful_polls"] += 1
                                prev_avg = stat["avg_response_time_ms"]
                                n_ok = stat["successful_polls"]
                                stat["avg_response_time_ms"] = ((prev_avg * (n_ok - 1)) + res.response_time_ms) / n_ok

                                for spec in group:
                                    offset_idx = spec.address - start_addr
                                    raw_slice = res.values[offset_idx : offset_idx + spec.count]
                                    try:
                                        decoded_val = decode_registers(
                                            raw_slice,
                                            data_type=spec.data_type,
                                            byte_order=spec.byte_order,
                                            word_order=spec.word_order,
                                            scaling_factor=spec.scaling_factor,
                                            scaling_divisor=spec.scaling_divisor,
                                            offset=spec.offset,
                                            byte_layout=spec.byte_layout,
                                        )
                                        quality = "GOOD"
                                    except Exception:
                                        decoded_val = 0.0
                                        quality = "BAD"
                                    await self.pipeline.enqueue(
                                        MeasurementRecord(
                                            tenant_id=str(dev.tenant_id),
                                            device_id=dev_key,
                                            parameter_id=spec.parameter_code,
                                            value=decoded_val,
                                            unit_id=spec.unit,
                                            quality=quality,
                                            measured_at=now_iso,
                                            received_at=now_iso,
                                        )
                                    )
                            dev.connection_status = "CONNECTED"
                            dev.last_reading_at = datetime.now(timezone.utc)
                            dev.last_error = None
                        except Exception as exc:
                            stat["failed_polls"] += 1
                            dev.connection_status = "DISCONNECTED"
                            dev.last_error = str(exc)
                            logger.warning("Polling failed for device %s: %s", dev.code, exc)
                    await db.commit()
            except Exception as exc:
                logger.error("Acquisition poll loop error: %s", exc)
            await asyncio.sleep(settings.DEFAULT_POLLING_INTERVAL_SEC)

    async def start(self) -> None:
        self._running = True
        self._tasks = [
            asyncio.create_task(self.pipeline.run_flusher(self._persist_batch), name="ingestion-flusher"),
            asyncio.create_task(self._poll_loop(), name="acquisition-poller"),
        ]

    async def stop(self) -> None:
        self._running = False
        self.pipeline.stop()
        for t in self._tasks:
            t.cancel()
        await asyncio.gather(*self._tasks, return_exceptions=True)
        await self.pool.close_all()

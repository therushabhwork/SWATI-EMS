import asyncio
import time
import uuid
from dataclasses import dataclass
from typing import List
from app.core.logging.logger import get_logger
from app.modules.ingestion.persistent_queue.queue_config import SqliteQueueConfig
from app.modules.ingestion.persistent_queue.queue_repository import SqliteQueueRepository
from app.modules.ingestion.persistent_queue.sqlite_manager import SqliteWalManager

logger = get_logger(__name__)


@dataclass
class MeasurementRecord:
    tenant_id: str
    device_id: str
    parameter_id: str
    value: float
    unit_id: str
    quality: str
    measured_at: str
    received_at: str
    sample_seq: int = 0


class BoundedIngestionPipeline:
    """Bounded persistent SQLite WAL queue with batch flushing to PostgreSQL."""

    def __init__(
        self,
        batch_size: int = 1000,
        flush_interval_sec: float = 2.0,
        queue_capacity: int = 50000,
        spool_dir: str = "./spool",
    ) -> None:
        self.batch_size = batch_size
        self.flush_interval_sec = flush_interval_sec
        self.queue_capacity = queue_capacity
        self._running = False
        self._backoff_sec = 0.0
        config = SqliteQueueConfig(
            db_path=f"{spool_dir}/ems_ingestion_queue.db",
            batch_size=batch_size,
            flush_interval_sec=flush_interval_sec,
        )
        self.sqlite_manager = SqliteWalManager(config)
        self.repository = SqliteQueueRepository(self.sqlite_manager)

    async def enqueue(self, record: MeasurementRecord) -> None:
        """Persist measurement to SQLite WAL with backpressure if queue is full."""
        while True:
            accepted = await asyncio.to_thread(self.repository.enqueue, record)
            if accepted:
                return
            logger.warning("SQLite WAL queue capacity reached; applying acquisition backpressure")
            await asyncio.sleep(0.5)

    async def run_flusher(self, persist_fn) -> None:
        """Continuously drain SQLite WAL queue in bounded batches and persist to PostgreSQL."""
        self._running = True
        logger.info(
            "SQLite WAL ingestion flusher started (batch_size=%d, flush_interval=%.1fs)",
            self.batch_size,
            self.flush_interval_sec,
        )
        cycles = 0
        while self._running:
            rows = await asyncio.to_thread(self.repository.fetch_pending_batch, self.batch_size)
            if not rows:
                await asyncio.sleep(self.flush_interval_sec)
                continue

            row_ids = [r[0] for r in rows]
            records = [
                MeasurementRecord(
                    tenant_id=r[1]["tenant_id"],
                    device_id=r[1]["device_id"],
                    parameter_id=r[1]["parameter_id"],
                    value=r[1]["value"],
                    unit_id=r[1]["unit_id"],
                    quality=r[1]["quality"],
                    measured_at=r[1]["measured_at"],
                    received_at=r[1]["received_at"],
                    sample_seq=r[1]["sample_seq"],
                )
                for r in rows
            ]
            batch_id = str(uuid.uuid4())
            try:
                await persist_fn(batch_id, records)
                await asyncio.to_thread(self.repository.delete_batch, row_ids)
                self._backoff_sec = 0.0
                cycles += 1
                if cycles % 30 == 0:
                    await asyncio.to_thread(self.sqlite_manager.checkpoint_wal)
                logger.info("Committed ingestion batch %s (%d rows)", batch_id, len(records))
            except Exception as exc:
                await asyncio.to_thread(self.repository.mark_batch_failed, row_ids)
                self._backoff_sec = min(
                    self.sqlite_manager.config.max_backoff_sec,
                    max(self.flush_interval_sec, self._backoff_sec * 2 or self.flush_interval_sec),
                )
                logger.error(
                    "Failed to persist batch %s (retained %d rows in SQLite WAL, retry in %.1fs): %s",
                    batch_id,
                    len(records),
                    self._backoff_sec,
                    exc,
                )
                await asyncio.sleep(self._backoff_sec)
                continue

            if len(rows) < self.batch_size:
                await asyncio.sleep(self.flush_interval_sec)

    def stop(self) -> None:
        self._running = False

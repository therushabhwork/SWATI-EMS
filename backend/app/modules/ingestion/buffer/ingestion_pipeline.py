import asyncio
import hashlib
import json
import os
import time
import uuid
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import List
from app.core.logging.logger import get_logger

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
    """Bounded in-memory buffer with batch flushing and durable local WAL spool."""

    def __init__(
        self,
        batch_size: int = 1000,
        flush_interval_sec: float = 2.0,
        queue_capacity: int = 50000,
        spool_dir: str = "./spool",
    ) -> None:
        self.batch_size = batch_size
        self.flush_interval_sec = flush_interval_sec
        self.queue: asyncio.Queue[MeasurementRecord] = asyncio.Queue(maxsize=queue_capacity)
        self.spool_path = Path(spool_dir)
        self.spool_path.mkdir(parents=True, exist_ok=True)
        self._running = False

    async def enqueue(self, record: MeasurementRecord) -> None:
        """Enqueue a measurement with explicit backpressure if bounded queue is full."""
        await self.queue.put(record)

    def _write_spool_batch(self, batch_id: str, records: List[MeasurementRecord]) -> Path:
        payload = json.dumps([asdict(r) for r in records], separators=(",", ":")).encode("utf-8")
        checksum = hashlib.sha256(payload).hexdigest()
        envelope = {"batch_id": batch_id, "sha256": checksum, "count": len(records), "records": [asdict(r) for r in records]}
        file_path = self.spool_path / f"{batch_id}.spool.json"
        file_path.write_text(json.dumps(envelope), encoding="utf-8")
        return file_path

    async def run_flusher(self, persist_fn) -> None:
        """Continuously drain bounded queue into batches and persist to PostgreSQL."""
        self._running = True
        logger.info(
            "Ingestion flusher started (batch_size=%d, flush_interval=%.1fs, capacity=%d)",
            self.batch_size,
            self.flush_interval_sec,
            self.queue.maxsize,
        )
        while self._running or not self.queue.empty():
            batch: List[MeasurementRecord] = []
            deadline = time.monotonic() + self.flush_interval_sec

            while len(batch) < self.batch_size:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                try:
                    item = await asyncio.wait_for(self.queue.get(), timeout=remaining)
                    batch.append(item)
                except asyncio.TimeoutError:
                    break

            if not batch:
                continue

            batch_id = str(uuid.uuid4())
            spool_file = self._write_spool_batch(batch_id, batch)
            try:
                await persist_fn(batch_id, batch)
                os.remove(spool_file)
                logger.info("Committed ingestion batch %s (%d rows)", batch_id, len(batch))
            except Exception as exc:
                logger.error("Failed to persist batch %s (retained in spool %s): %s", batch_id, spool_file, exc)

    def stop(self) -> None:
        self._running = False

from dataclasses import dataclass
import os


@dataclass(frozen=True)
class SqliteQueueConfig:
    db_path: str = os.getenv("EMS_SQLITE_QUEUE_PATH", "./spool/ems_ingestion_queue.db")
    journal_mode: str = "WAL"
    synchronous_mode: str = "FULL"
    batch_size: int = 1000
    flush_interval_sec: float = 2.0
    max_pending_readings: int = 500_000
    max_db_bytes: int = 1_073_741_824  # 1 GB
    busy_timeout_ms: int = 5000
    max_backoff_sec: float = 30.0

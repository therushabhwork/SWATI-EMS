import sqlite3
import threading
from pathlib import Path
from app.modules.ingestion.persistent_queue.queue_config import SqliteQueueConfig


class SqliteWalManager:
    """Thread-safe SQLite WAL connection manager for persistent ingestion."""

    def __init__(self, config: SqliteQueueConfig | None = None) -> None:
        self.config = config or SqliteQueueConfig()
        Path(self.config.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = self._open_connection()
        self._init_schema()

    def _open_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(
            self.config.db_path,
            timeout=self.config.busy_timeout_ms / 1000.0,
            check_same_thread=False,
            isolation_level=None,
        )
        conn.row_factory = sqlite3.Row
        conn.execute(f"PRAGMA journal_mode={self.config.journal_mode};")
        conn.execute(f"PRAGMA synchronous={self.config.synchronous_mode};")
        conn.execute(f"PRAGMA busy_timeout={self.config.busy_timeout_ms};")
        return conn

    def _init_schema(self) -> None:
        with self._lock:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS pending_measurements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    tenant_id TEXT NOT NULL,
                    device_id TEXT NOT NULL,
                    parameter_id TEXT NOT NULL,
                    value REAL NOT NULL,
                    unit_id TEXT NOT NULL,
                    quality TEXT NOT NULL,
                    measured_at TEXT NOT NULL,
                    received_at TEXT NOT NULL,
                    sample_seq INTEGER NOT NULL DEFAULT 0,
                    retry_count INTEGER NOT NULL DEFAULT 0,
                    last_attempt_at TEXT NULL,
                    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                );
                """
            )
            self._conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_pending_tenant_id ON pending_measurements(tenant_id, id);"
            )

    @property
    def lock(self) -> threading.Lock:
        return self._lock

    @property
    def conn(self) -> sqlite3.Connection:
        return self._conn

    def checkpoint_wal(self) -> None:
        with self._lock:
            self._conn.execute("PRAGMA wal_checkpoint(PASSIVE);")

    def get_storage_bytes(self) -> int:
        db_file = Path(self.config.db_path)
        wal_file = Path(f"{self.config.db_path}-wal")
        total = db_file.stat().st_size if db_file.exists() else 0
        total += wal_file.stat().st_size if wal_file.exists() else 0
        return total

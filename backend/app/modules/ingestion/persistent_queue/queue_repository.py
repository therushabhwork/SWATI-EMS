from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple
from app.modules.ingestion.persistent_queue.sqlite_manager import SqliteWalManager


class SqliteQueueRepository:
    """Persistent SQLite WAL repository for bounded, crash-safe ingestion."""

    def __init__(self, manager: SqliteWalManager) -> None:
        self.manager = manager
        self.total_synced: int = 0
        self.failed_attempts: int = 0

    def enqueue(self, record: Any) -> bool:
        data = asdict(record)
        with self.manager.lock:
            cur = self.manager.conn.cursor()
            pending_count = cur.execute("SELECT COUNT(*) FROM pending_measurements").fetchone()[0]
            if pending_count >= self.manager.config.max_pending_readings:
                return False
            if self.manager.get_storage_bytes() >= self.manager.config.max_db_bytes:
                return False
            cur.execute("BEGIN IMMEDIATE;")
            try:
                cur.execute(
                    """
                    INSERT INTO pending_measurements
                    (tenant_id, device_id, parameter_id, value, unit_id, quality, measured_at, received_at, sample_seq)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        data["tenant_id"],
                        data["device_id"],
                        data["parameter_id"],
                        float(data["value"]),
                        data["unit_id"],
                        data["quality"],
                        data["measured_at"],
                        data["received_at"],
                        int(data.get("sample_seq", 0)),
                    ),
                )
                cur.execute("COMMIT;")
                return True
            except Exception:
                cur.execute("ROLLBACK;")
                raise

    def fetch_pending_batch(self, limit: int = 1000) -> List[Tuple[int, Dict[str, Any]]]:
        with self.manager.lock:
            rows = self.manager.conn.execute(
                """
                SELECT id, tenant_id, device_id, parameter_id, value, unit_id, quality, measured_at, received_at, sample_seq
                FROM pending_measurements
                ORDER BY id ASC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [(int(r["id"]), dict(r)) for r in rows]

    def delete_batch(self, row_ids: List[int]) -> None:
        if not row_ids:
            return
        placeholders = ",".join("?" for _ in row_ids)
        with self.manager.lock:
            cur = self.manager.conn.cursor()
            cur.execute("BEGIN IMMEDIATE;")
            try:
                cur.execute(f"DELETE FROM pending_measurements WHERE id IN ({placeholders})", row_ids)
                cur.execute("COMMIT;")
                self.total_synced += len(row_ids)
            except Exception:
                cur.execute("ROLLBACK;")
                raise

    def mark_batch_failed(self, row_ids: List[int]) -> None:
        if not row_ids:
            return
        now_iso = datetime.now(timezone.utc).isoformat()
        placeholders = ",".join("?" for _ in row_ids)
        with self.manager.lock:
            cur = self.manager.conn.cursor()
            cur.execute("BEGIN IMMEDIATE;")
            try:
                cur.execute(
                    f"UPDATE pending_measurements SET retry_count = retry_count + 1, last_attempt_at = ? WHERE id IN ({placeholders})",
                    [now_iso, *row_ids],
                )
                cur.execute("COMMIT;")
                self.failed_attempts += 1
            except Exception:
                cur.execute("ROLLBACK;")
                raise

    def get_metrics(self) -> Dict[str, Any]:
        with self.manager.lock:
            row = self.manager.conn.execute(
                "SELECT COUNT(*) AS cnt, MIN(created_at) AS oldest FROM pending_measurements"
            ).fetchone()
            tenant_rows = self.manager.conn.execute(
                """
                SELECT tenant_id, COUNT(*) AS pending_count, MIN(created_at) AS oldest
                FROM pending_measurements
                GROUP BY tenant_id
                ORDER BY pending_count DESC
                """
            ).fetchall()
        return {
            "pending_readings": int(row["cnt"]) if row else 0,
            "oldest_pending_at": row["oldest"] if row else None,
            "total_synced": self.total_synced,
            "failed_attempts": self.failed_attempts,
            "sqlite_storage_bytes": self.manager.get_storage_bytes(),
            "max_pending_readings": self.manager.config.max_pending_readings,
            "max_db_bytes": self.manager.config.max_db_bytes,
            "tenants": [
                {
                    "tenant_id": r["tenant_id"],
                    "pending_count": int(r["pending_count"]),
                    "oldest_pending_at": r["oldest"],
                }
                for r in tenant_rows
            ],
        }

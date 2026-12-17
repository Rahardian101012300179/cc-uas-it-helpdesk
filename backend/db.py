"""SQLite storage helpers for the IT Helpdesk API.

The database lives outside the code image (default /data/helpdesk.db) so it can
be mounted as a Docker named volume and survive container rebuilds.
"""

import os
import sqlite3
from datetime import datetime, timezone

DB_PATH = os.getenv("DB_PATH", "/data/helpdesk.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    reporter_name TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    priority TEXT CHECK (priority IN ('Low', 'Med', 'High')),
    status TEXT DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);
"""

SEED_CATEGORIES = ("Network", "Hardware", "Software", "Account")

# (title, description, reporter_name, category_name, priority)
SEED_TICKETS = (
    (
        "Wi-Fi keeps dropping in Lab 3",
        "Students lose the campus Wi-Fi connection every few minutes in Lab 3 of the ICT building.",
        "Rani Pratama",
        "Network",
        "High",
    ),
    (
        "Projector in B203 will not power on",
        "The classroom B203 projector shows no power LED at all; power cable and outlet already checked.",
        "Dimas Nugroho",
        "Hardware",
        "Med",
    ),
    (
        "Cannot log in to SIAKAD",
        "Login fails with 'invalid credential' and the password reset e-mail never arrives.",
        "Sari Wulandari",
        "Account",
        "High",
    ),
)


def utc_now():
    """Timestamp format used for created_at / updated_at."""
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def get_conn():
    """Open a configured SQLite connection (WAL, FK on, 10s busy timeout)."""
    parent = os.path.dirname(DB_PATH)
    if parent:
        os.makedirs(parent, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    """Create the schema and seed reference data once (idempotent)."""
    conn = get_conn()
    try:
        with conn:
            conn.executescript(SCHEMA)
            seeded = conn.execute("SELECT COUNT(*) AS n FROM categories").fetchone()["n"]
            if seeded:
                return False
            conn.executemany(
                "INSERT INTO categories (name) VALUES (?)",
                [(name,) for name in SEED_CATEGORIES],
            )
            ids = {row["name"]: row["id"] for row in conn.execute("SELECT id, name FROM categories")}
            now = utc_now()
            conn.executemany(
                "INSERT INTO tickets "
                "(title, description, reporter_name, category_id, priority, status, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, 'Open', ?, ?)",
                [
                    (title, desc, reporter, ids[cat], prio, now, now)
                    for title, desc, reporter, cat, prio in SEED_TICKETS
                ],
            )
        return True
    finally:
        conn.close()

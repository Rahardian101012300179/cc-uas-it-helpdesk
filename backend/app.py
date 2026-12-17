"""IT Helpdesk REST API.

Every response body carries "handled_by" and every response carries the
X-Handled-By header, both set to the serving container's hostname (the Docker
container ID). That makes it visible which replica answered a request.
"""

import socket

from flask import Flask, jsonify, request

import db

CONTAINER_ID = socket.gethostname()

app = Flask(__name__)

PRIORITIES = ("Low", "Med", "High")
STATUS_FLOW = ("Open", "In Progress", "Resolved")

TICKET_SELECT = (
    "SELECT t.id, t.title, t.description, t.reporter_name, t.category_id, "
    "c.name AS category_name, t.priority, t.status, t.created_at, t.updated_at "
    "FROM tickets t JOIN categories c ON c.id = t.category_id"
)


def _body(data, status=200):
    payload = dict(data)
    payload["handled_by"] = CONTAINER_ID
    return jsonify(payload), status


def _error(message, status):
    return _body({"error": message}, status)


@app.after_request
def add_handled_by_header(response):
    response.headers["X-Handled-By"] = CONTAINER_ID
    return response


def _clean(value):
    return value.strip() if isinstance(value, str) else ""


def _parse_category_id(raw):
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


def _fetch_ticket(conn, ticket_id):
    row = conn.execute(TICKET_SELECT + " WHERE t.id = ?", (ticket_id,)).fetchone()
    return dict(row) if row else None


@app.get("/health")
def health():
    return _body({"status": "healthy", "service": "it-helpdesk-api"})


@app.get("/categories")
def list_categories():
    conn = db.get_conn()
    try:
        rows = conn.execute("SELECT id, name FROM categories ORDER BY id").fetchall()
    finally:
        conn.close()
    return _body({"categories": [dict(row) for row in rows]})


@app.get("/tickets")
def list_tickets():
    clauses, params = [], []
    for column, value in (
        ("t.status", request.args.get("status")),
        ("t.priority", request.args.get("priority")),
        ("t.category_id", request.args.get("category_id")),
    ):
        if value:
            clauses.append(column + " = ?")
            params.append(value)
    sql = TICKET_SELECT
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY t.id DESC"

    conn = db.get_conn()
    try:
        rows = conn.execute(sql, params).fetchall()
    finally:
        conn.close()
    return _body({"tickets": [dict(row) for row in rows], "total": len(rows)})


@app.get("/tickets/<int:ticket_id>")
def get_ticket(ticket_id):
    conn = db.get_conn()
    try:
        ticket = _fetch_ticket(conn, ticket_id)
    finally:
        conn.close()
    if ticket is None:
        return _error("Ticket not found", 404)
    return _body({"ticket": ticket})


@app.post("/tickets")
def create_ticket():
    data = request.get_json(silent=True) or {}
    title = _clean(data.get("title"))
    description = _clean(data.get("description"))
    reporter_name = _clean(data.get("reporter_name"))
    priority = data.get("priority")
    category_id = _parse_category_id(data.get("category_id"))

    if not title:
        return _error("title must not be empty", 400)
    if not description:
        return _error("description must not be empty", 400)
    if not reporter_name:
        return _error("reporter_name must not be empty", 400)
    if priority not in PRIORITIES:
        return _error("priority must be one of: Low, Med, High", 400)
    if category_id is None:
        return _error("category_id must be an integer", 400)

    conn = db.get_conn()
    try:
        exists = conn.execute("SELECT 1 FROM categories WHERE id = ?", (category_id,)).fetchone()
        if exists is None:
            return _error("category_id does not exist", 400)
        now = db.utc_now()
        with conn:
            cursor = conn.execute(
                "INSERT INTO tickets "
                "(title, description, reporter_name, category_id, priority, status, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, 'Open', ?, ?)",
                (title, description, reporter_name, category_id, priority, now, now),
            )
            ticket_id = cursor.lastrowid
        ticket = _fetch_ticket(conn, ticket_id)
    finally:
        conn.close()
    return _body({"ticket": ticket}, 201)


@app.put("/tickets/<int:ticket_id>")
def update_ticket(ticket_id):
    data = request.get_json(silent=True) or {}
    conn = db.get_conn()
    try:
        if _fetch_ticket(conn, ticket_id) is None:
            return _error("Ticket not found", 404)

        updates, params = [], []
        for field in ("title", "description"):
            if field in data:
                value = _clean(data.get(field))
                if not value:
                    return _error(field + " must not be empty", 400)
                updates.append(field + " = ?")
                params.append(value)
        if "priority" in data:
            if data["priority"] not in PRIORITIES:
                return _error("priority must be one of: Low, Med, High", 400)
            updates.append("priority = ?")
            params.append(data["priority"])
        if "category_id" in data:
            category_id = _parse_category_id(data["category_id"])
            if category_id is None:
                return _error("category_id must be an integer", 400)
            exists = conn.execute("SELECT 1 FROM categories WHERE id = ?", (category_id,)).fetchone()
            if exists is None:
                return _error("category_id does not exist", 400)
            updates.append("category_id = ?")
            params.append(category_id)

        if not updates:
            return _error("no updatable field provided", 400)

        updates.append("updated_at = ?")
        params.extend([db.utc_now(), ticket_id])
        with conn:
            conn.execute("UPDATE tickets SET " + ", ".join(updates) + " WHERE id = ?", params)
        ticket = _fetch_ticket(conn, ticket_id)
    finally:
        conn.close()
    return _body({"ticket": ticket})


@app.put("/tickets/<int:ticket_id>/progress")
def advance_progress(ticket_id):
    conn = db.get_conn()
    try:
        row = conn.execute("SELECT status FROM tickets WHERE id = ?", (ticket_id,)).fetchone()
        if row is None:
            return _error("Ticket not found", 404)
        current = row["status"]
        if current == "Resolved":
            return _error("Ticket is already Resolved", 400)
        next_status = STATUS_FLOW[STATUS_FLOW.index(current) + 1]
        with conn:
            conn.execute(
                "UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?",
                (next_status, db.utc_now(), ticket_id),
            )
        ticket = _fetch_ticket(conn, ticket_id)
    finally:
        conn.close()
    return _body({"ticket": ticket})


@app.delete("/tickets/<int:ticket_id>")
def delete_ticket(ticket_id):
    conn = db.get_conn()
    try:
        with conn:
            cursor = conn.execute("DELETE FROM tickets WHERE id = ?", (ticket_id,))
        if cursor.rowcount == 0:
            return _error("Ticket not found", 404)
    finally:
        conn.close()
    return _body({"status": "deleted", "id": ticket_id})


db.init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)

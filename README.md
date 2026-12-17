# IT Helpdesk — Campus Ticketing System

**Topik 4 — Containerized IT Helpdesk (Load Balanced + Persistent Storage)**

Group A:

| Nama | NIM |
| --- | --- |
| Rahardian Rafi Satria Hutama | 101012300179 |
| M. Rahim A. Malik. M | 101012330099 |
| Fajar Hafizh Zakarya | 101012300412 |
| Mochamad Torie Prasetya | 101012330386 |

## Overview

Sistem helpdesk IT kampus: user melaporkan tiket gangguan (jaringan, hardware,
software, akun), lalu tiket diproses `Open -> In Progress -> Resolved`.

Arsitektur: satu `loadbalancer` (nginx:alpine) di depan dua replika `backend`
(Flask + gunicorn). State disimpan di SQLite pada named volume `it-helpdesk-data`
sehingga data tetap ada walau container backend dihapus/dibuat ulang. Setiap
response memuat header `X-Handled-By` (hostname container) untuk membuktikan
request benar-benar dilayani oleh replika yang berbeda.

```
                            +-------------------------------+
                            |  nginx:alpine (loadbalancer)  |
   browser :HOST_PORT ------|  :80                          |
                            |  upstream backend_cluster     |
                            +---------------+---------------+
                                            | app-net (bridge)
                        +-------------------+-------------------+
                        |                                       |
                +-------v--------+                     +--------v-------+
                | backend #1     |                     | backend #2     |
                | Flask+gunicorn |                     | Flask+gunicorn |
                | :5000          |                     | :5000          |
                +-------+--------+                     +--------+-------+
                        |                                       |
                        +-------------------+-------------------+
                                            |
                                 +----------v-----------+
                                 | volume it-helpdesk-data |
                                 | /data/helpdesk.db (WAL) |
                                 +----------------------+
```

## Struktur

```
cc-uas-it-helpdesk/
├── backend/            # Flask API (app.py, db.py, Dockerfile, requirements.txt)
├── frontend/           # index.html, style.css, app.js (vanilla JS, di-mount read-only)
├── nginx/nginx.conf    # config load balancer (di-mount read-only)
├── docker-compose.yml
├── .env.example
└── README.md
```

## API

Base URL: `http://127.0.0.1:${HOST_PORT:-8090}` (di-proxy langsung tanpa prefix `/api`).
Semua response JSON berisi `handled_by`, dan semua response punya header `X-Handled-By`.

| Method | Path | Body / Query | Sukses | Error |
| --- | --- | --- | --- | --- |
| GET | `/health` | — | 200 `{status,service,handled_by}` | — |
| GET | `/categories` | — | 200 `{categories:[{id,name}],handled_by}` | — |
| GET | `/tickets` | `?status=&priority=&category_id=` | 200 `{tickets:[...],total,handled_by}` | — |
| GET | `/tickets/<id>` | — | 200 `{ticket:{...},handled_by}` | 404 `{error}` |
| POST | `/tickets` | `{title,description,reporter_name,category_id,priority}` | 201 `{ticket,handled_by}` | 400 `{error}` |
| PUT | `/tickets/<id>` | subset `{title,description,priority,category_id}` | 200 `{ticket,handled_by}` | 400, 404 |
| PUT | `/tickets/<id>/progress` | — | 200 `{ticket,handled_by}` (status naik 1 langkah) | 400 `Ticket is already Resolved`, 404 |
| DELETE | `/tickets/<id>` | — | 200 `{status:"deleted",id,handled_by}` | 404 |

Nilai valid: `priority` ∈ {`Low`,`Med`,`High`}; `status` ∈ {`Open`,`In Progress`,`Resolved`};
`category_id` harus ada di tabel `categories`.

Contoh:

```bash
curl http://127.0.0.1:8090/health
curl -X POST http://127.0.0.1:8090/tickets -H "Content-Type: application/json" \
  -d '{"title":"Printer offline","description":"Printer lantai 2 tidak terdeteksi","reporter_name":"Torie","category_id":2,"priority":"High"}'
curl -X PUT http://127.0.0.1:8090/tickets/1/progress
curl -X DELETE http://127.0.0.1:8090/tickets/1
```

## Cara Run Lokal

```bash
cp .env.example .env          # opsional: ubah HOST_PORT bila 8090 terpakai
docker compose up -d --build --scale backend=2
docker compose restart loadbalancer     # refresh DNS upstream setelah scale
```

Buka `http://127.0.0.1:8090` — UI menampilkan badge `X-Handled-By`, tombol
**Ping Server**, form tiket baru, filter, tombol progress, dan tombol delete.

Bersihkan (data tetap aman di named volume):

```bash
docker compose down            # TANPA -v, agar data tidak hilang
```

Bukti load balancing:

```bash
for i in $(seq 1 6); do curl -s -D - -o /dev/null http://127.0.0.1:8090/health | grep -i x-handled-by; done
```

Bukti persistensi data (data immunity): buat tiket penanda, hapus satu replika
(`docker rm -f <container>`), `docker compose up -d --scale backend=2`,
`docker compose restart loadbalancer`, lalu `GET /tickets` — tiket penanda masih ada.
Hapus tiket penanda setelah uji.

## Diagram

_(placeholder — sisipkan diagram arsitektur / screenshot UI di sini)_

## Pengujian Beban (k6)

_(placeholder — hasil/skrip k6 dari Lead Testing & Performance dimasukkan di sini)_

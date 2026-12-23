# Campus IT Helpdesk — Topik 4

Aplikasi **Helpdesk Tiket Gangguan IT Kampus** berbasis arsitektur *multi-container* dengan **Nginx Load Balancer (Round Robin)**, **Flask/Gunicorn Backend** yang dapat di-*scale*, persistensi data menggunakan **Named Volume**, pengujian beban **k6**, dan otomatisasi **CI/CD Jenkins**.

---

## 1. Identitas Kelompok & Pembagian Peran

| No | Nama | NIM | Peran |
| :--- | :--- | :--- | :--- |
| 1 | Rahardian Rafi Satria Hutama | 101012300179 | Backend & Compose/Nginx |
| 2 | M. Rahim A. Malik. M | 101012330099 | CI/CD Jenkins & k6 |
| 3 | Fajar Hafizh Zakarya | 101012300412 | Dokumentasi & Testing |
| 4 | Mochamad Torie Prasetya | 101012330386 | Frontend UI |

---

## 2. Topik & Fitur Utama

**Topik 4 — Helpdesk Tiket Gangguan IT Kampus** menyediakan sistem pelaporan dan pelacakan kendala IT kampus dengan fitur utama:

- **Relasi 2 Entitas:** Tabel `categories` (`Network`, `Hardware`, `Software`, `Account`) berelasi *one-to-many* dengan tabel `tickets`.
- **Tingkat Prioritas (case-sensitive):** `Low`, `Med`, dan `High` (menggunakan `Med`, bukan `Medium`).
- **Workflow Status Bertahap:** `Open` → `In Progress` → `Resolved` (tiket yang sudah `Resolved` tidak dapat dimajukan lagi dan akan mengembalikan HTTP `400`).
- **Persistensi Data (Data Immunity):** Database disimpan pada Docker Named Volume `it-helpdesk-data` sehingga data tiket tetap aman meskipun container backend dihapus atau dibuat ulang.
- **Pelacakan Load Balancer:** Setiap respons HTTP backend menyertakan header `X-Handled-By: <container-id>` (serta field `handled_by` pada JSON) untuk memverifikasi distribusi *Round Robin* Nginx.

---

## 3. Diagram Arsitektur

```mermaid
flowchart TB
    subgraph ClientLayer["Pengguna & Pengujian"]
        Client["Browser / curl"]
        K6["grafana/k6 Load Test"]
    end

    subgraph Runtime["Docker Runtime (Custom Bridge Network: app-net)"]
        LB["Nginx Load Balancer\nHost :8090 → Container :80\n(Round Robin)"]
        B1["backend-1\nPort :5000"]
        B2["backend-2\nPort :5000"]
        VOL[("Named Volume\nit-helpdesk-data:/data")]
    end

    subgraph CICD["Jalur CI/CD"]
        GH["GitHub Repository"]
        WH["Webhook / Tunnel"]
        JK["Jenkins Pipeline\n(4 Stages)"]
    end

    Client -->|"HTTP :8090"| LB
    K6 -->|"HTTP :80 (via app-net)"| LB
    LB -->|"Proxy endpoint"| B1
    LB -->|"Proxy endpoint"| B2
    B1 --> VOL
    B2 --> VOL

    GH --> WH --> JK -->|"docker compose up -d --build"| Runtime
```

---

## 4. Daftar Endpoint API

Semua nilai enum bersifat *case-sensitive*:
- `priority`: `Low` | `Med` | `High`
- `status`: `Open` | `In Progress` | `Resolved`

| Method | Endpoint | Deskripsi | Body / Query Filter | Status HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Cek kesehatan server & uji distribusi Round Robin (`X-Handled-By`) | — | `200` |
| `GET` | `/categories` | Mengambil daftar kategori (`Network`, `Hardware`, `Software`, `Account`) | — | `200` |
| `GET` | `/tickets` | Mengambil daftar tiket dengan filter opsional | `?status=&priority=&category_id=` | `200` |
| `GET` | `/tickets/{id}` | Mengambil detail satu tiket berdasarkan ID | — | `200`, `404` |
| `POST` | `/tickets` | Membuat tiket baru | `{ title, description, reporter_name, category_id, priority }` | `201`, `400` |
| `PUT` | `/tickets/{id}` | Memperbarui detail tiket | `{ title, description, priority, category_id }` | `200`, `400`, `404` |
| `PUT` | `/tickets/{id}/progress` | Memajukan status tiket (`Open` → `In Progress` → `Resolved`) | — | `200`, `400`, `404` |
| `DELETE` | `/tickets/{id}` | Menghapus tiket berdasarkan ID | — | `200`, `404` |

---

## 5. Panduan Instalasi & Pengujian Lokal

### a. Konfigurasi Environment
Salin template environment terlebih dahulu:
```bash
cp .env.example .env
```

### b. Menjalankan Klaster (2 Replika Backend)
Jalankan build dan *scaling* backend menjadi 2 replika, lalu restart Nginx agar daftar *upstream* DNS backend langsung terbarui:
```bash
docker compose up -d --build --scale backend=2 && docker compose restart loadbalancer
```

### c. Mengakses Antarmuka Web (UI)
Buka browser di alamat:
```text
[http://127.0.0.1:8090](http://127.0.0.1:8090)
```

### d. Uji Round Robin (`X-Handled-By`)
Jalankan perintah berikut beberapa kali untuk memastikan nilai header `X-Handled-By` bergantian antar container backend:
```bash
curl -i [http://127.0.0.1:8090/health](http://127.0.0.1:8090/health)
```
Atau langsung 6 kali beruntun di Bash:
```bash
for i in {1..6}; do
  echo -n "Req $i: "
  curl -sI [http://127.0.0.1:8090/health](http://127.0.0.1:8090/health) | grep -i '^x-handled-by:' | tr -d '\r'
done
```

### e. Uji Data Immunity (Persistensi Volume)
1. Catat nama container backend yang sedang aktif:
   ```bash
   docker compose ps
   ```
2. Buat minimal satu tiket melalui UI atau `POST /tickets`, lalu hapus paksa container backend:
   ```bash
   docker rm -f <backend-container>
   ```
3. Jalankan ulang klaster dan restart load balancer:
   ```bash
   docker compose up -d --scale backend=2 && docker compose restart loadbalancer
   ```
4. Verifikasi tiket sebelumnya masih tersimpan di Named Volume `it-helpdesk-data`:
   ```bash
   curl -s [http://127.0.0.1:8090/tickets](http://127.0.0.1:8090/tickets)
   ```

### f. Menjalankan Load Test `grafana/k6` via Docker
Jalankan container `grafana/k6` yang terhubung ke network `it-helpdesk_app-net` (sesuaikan nama network dengan hasil `docker network ls` apabila nama *project* Compose berbeda):
```bash
docker run --rm -i --network it-helpdesk_app-net \
  -v "$(pwd)/tests:/tests" \
  grafana/k6 run /tests/<nama-script-k6>.js
```
*(Ganti `<nama-script-k6>.js` dengan nama file skrip k6 yang ada di folder `tests/`.)*

### g. Menjalankan Automated Smoke Test
```bash
bash tests/smoke_test.sh
```
Untuk menguji URL/port lain:
```bash
BASE_URL=[http://127.0.0.1:8090](http://127.0.0.1:8090) bash tests/smoke_test.sh
```

---

## 6. Tabel Hasil Benchmark k6 (1 vs 2 vs 3 Replika)

> Salin angka final dari `tests/k6_benchmark.md` ke tabel berikut sebelum finalisasi PR.

| Metrik | 1 Replika | 2 Replika | 3 Replika |
| :--- | :---: | :---: | :---: |
| Throughput (RPS) | — | — | — |
| Avg Latency (ms) | — | — | — |
| P95 Latency (ms) | — | — | — |
| Error Rate (%) | — | — | — |
| Checks Passed (%) | — | — | — |
| Status Threshold | — | — | — |

**Analisis Singkat:**
*(Ganti paragraf ini setelah angka `tests/k6_benchmark.md` dimasukkan — jelaskan tren perubahan Throughput/RPS, latensi rata-rata & P95, Error Rate, serta alasan teknis ketika berpindah dari 1 → 2 → 3 replika.)*

---

## 7. Ringkasan CI/CD Pipeline

Pipeline didefinisikan pada `Jenkinsfile` di root repository dengan 4 *stage* utama dan dipicu secara otomatis melalui **GitHub Webhook** (via *tunnel* jika Jenkins berjalan lokal) setiap kali ada *push* atau *merge* ke branch target.

| Stage | Nama Stage | Deskripsi Singkat |
| :---: | :--- | :--- |
| 1 | `Checkout SCM` | Menarik kode terbaru dari repository GitHub ke *workspace* Jenkins. |
| 2 | `Syntax & Integrity Test` | Memvalidasi sintaks dan kelengkapan konfigurasi/kode sebelum proses *build*. |
| 3 | `Build & Scale Deploy` | Membangun *image* terbaru dan menjalankan deployment layanan dengan *scaling* melalui Docker Compose. |
| 4 | `Health Check Verification` | Memverifikasi endpoint `/health` merespons HTTP `200` setelah deployment selesai. |

# Laporan Benchmark Stress Test k6 - Campus IT Helpdesk

## 1. Spesifikasi Host & Perintah Pengujian
- **OS:** Windows 11 (Docker Desktop + Git Bash)
- **CPU:** AMD Ryzen 7 6800H 
- **RAM:** 16 GB
- **Network Docker:** `cc-uas-it-helpdesk_app-net`
- **Profil Beban:** Ramp-up 10s -> 20 VU, 20s -> 50 VU, 15s -> 50 VU, 10s -> 0 VU (total durasi 55 detik, `sleep(0.3)` per iterasi, endpoint `GET /tickets` dan `GET /categories`).

**Perintah eksekusi:**
```bash
# Ubah skala replika (1, 2, atau 3)
docker compose up -d --scale backend=<N> && docker compose restart loadbalancer

# Jalankan grafana/k6 di dalam network Docker
docker run --rm -i --network cc-uas-it-helpdesk_app-net grafana/k6 run -e BASE_URL=http://loadbalancer:80 - < tests/stress_test.js
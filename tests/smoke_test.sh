#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:8090}"
TMP_DIR="$(mktemp -d)"
CREATED_ID=""

cleanup() {
  if [[ -n "${CREATED_ID}" ]]; then
    echo ">> Cleanup: menghapus tiket uji #${CREATED_ID}..."
    curl -sS -o /dev/null -X DELETE "${BASE_URL}/tickets/${CREATED_ID}" || true
  fi
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

fail() {
  echo "[FAIL] $1" >&2
  exit 1
}

get_handled_by() {
  local hdr_file="$1"
  local val
  val="$(grep -i '^x-handled-by:' "${hdr_file}" \vert{} tail -n1 \vert{} cut -d':' -f2- \vert{} tr -d '\r' \vert{} sed 's/^[[:space:]]*//;s/[[:space:]]*$//' || true)"
  echo "${val:--}"
}

extract_json_field() {
  local body_file="$1"
  local field="$2"
  local val=""

  if command -v python3 >/dev/null 2>&1; then
    val="$(python3 -c '
import json, sys
key = sys.argv[1]
d = json.load(sys.stdin)
target = d.get("ticket") if isinstance(d.get("ticket"), dict) else d
v = target.get(key, "")
print("" if v is None else v)
' "${field}" < "${body_file}" 2>/dev/null || true)"
  fi

  if [[ -z "${val}" ]] && command -v python >/dev/null 2>&1; then
    val="$(python -c '
import json, sys
key = sys.argv[1]
d = json.load(sys.stdin)
target = d.get("ticket") if isinstance(d.get("ticket"), dict) else d
v = target.get(key, "")
print("" if v is None else v)
' "${field}" < "${body_file}" 2>/dev/null || true)"
  fi

  if [[ -z "${val}" ]]; then
    if [[ "${field}" == "id" ]]; then
      val="$(grep -oE '"id"[[:space:]]*:[[:space:]]*[0-9]+' "${body_file}" | head -n1 | grep -oE '[0-9]+' || true)"
    elif [[ "${field}" == "status" ]]; then
      val="$(grep -oE '"status"[[:space:]]*:[[:space:]]*"[^"]+"' "${body_file}" | head -n1 | sed -E 's/.*"status"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/' || true)"
    fi
  fi

  echo "${val}"
}

assert_status() {
  local actual="$1"
  local expected="$2"
  local label="$3"
  local body_file="$4"
  if [[ "${actual}" != "${expected}" ]]; then
    echo "Respons body:" >&2
    cat "${body_file}" >&2 || true
    echo "" >&2
    fail "${label} (expected HTTP ${expected}, got HTTP${actual})"
  fi
}

echo "=== Campus IT Helpdesk Smoke Test ==="
echo "BASE_URL: ${BASE_URL}"
echo ""

# 1. Health & Round Robin (6x)
echo "[1/6] Health & Round Robin (6x GET /health)"
for i in $(seq 1 6); do
  hdr="${TMP_DIR}/health_${i}.hdr"
  body="${TMP_DIR}/health_${i}.json"
  code="$(curl -sS -D "${hdr}" -o "${body}" -w "\%{http_code}" "${BASE_URL}/health")"
  assert_status "${code}" "200" "GET /health #${i}" "${body}"
  node="$(get_handled_by "${hdr}")"
  echo "  #${i} HTTP ${code} \vert{} X-Handled-By:${node}"
done

# 2. Read Categories & Tickets
echo "[2/6] Read Categories & Tickets"
cat_body="${TMP_DIR}/categories.json"
cat_code="$(curl -sS -o "${cat_body}" -w "\%{http_code}" "${BASE_URL}/categories")"
assert_status "${cat_code}" "200" "GET /categories" "${cat_body}"
echo "  GET /categories -> HTTP ${cat_code} OK"

tkt_body="${TMP_DIR}/tickets.json"
tkt_code="$(curl -sS -o "${tkt_body}" -w "\%{http_code}" "${BASE_URL}/tickets")"
assert_status "${tkt_code}" "200" "GET /tickets" "${tkt_body}"
echo "  GET /tickets -> HTTP ${tkt_code} OK"

# 3. Create Ticket (POST /tickets -> 201)
echo "[3/6] Create Ticket (valid payload)"
create_body="${TMP_DIR}/create.json"
create_payload='{"title":"[SMOKE TEST] Gangguan Wi-Fi sementara","description":"Tiket otomatis untuk smoke test dan akan dihapus kembali.","reporter_name":"Smoke Tester","category_id":1,"priority":"High"}'
create_code="$(curl -sS -o "${create_body}" -w "%{http_code}" \
  -X POST -H "Content-Type: application/json" \
  -d "${create_payload}" "${BASE_URL}/tickets")"
assert_status "${create_code}" "201" "POST /tickets (valid)" "${create_body}"

CREATED_ID="$(extract_json_field "${create_body}" "id")"
if [[ -z "${CREATED_ID}" ]]; then
  echo "Respons body:" >&2
  cat "${create_body}" >&2 || true
  fail "Gagal mengambil ID tiket dari respons POST /tickets"
fi
echo "  POST /tickets -> HTTP ${create_code} OK (ID:${CREATED_ID})"

# 4. Validation Error (400)
echo "[4/6] Validation Error (empty title & invalid priority)"
bad_title_body="${TMP_DIR}/bad_title.json"
bad_title_code="$(curl -sS -o "${bad_title_body}" -w "%{http_code}" \
  -X POST -H "Content-Type: application/json" \
  -d '{"title":"","description":"Test invalid title","reporter_name":"Smoke Tester","category_id":1,"priority":"Low"}' \
  "${BASE_URL}/tickets")"
assert_status "${bad_title_code}" "400" "POST /tickets (empty title)" "${bad_title_body}"
echo "  Empty title -> HTTP ${bad_title_code} OK"

bad_prio_body="${TMP_DIR}/bad_prio.json"
bad_prio_code="$(curl -sS -o "${bad_prio_body}" -w "%{http_code}" \
  -X POST -H "Content-Type: application/json" \
  -d '{"title":"Test invalid priority","description":"Memakai Medium seharusnya 400","reporter_name":"Smoke Tester","category_id":1,"priority":"Medium"}' \
  "${BASE_URL}/tickets")"
assert_status "${bad_prio_code}" "400" "POST /tickets (invalid priority)" "${bad_prio_body}"
echo "  Invalid priority ('Medium') -> HTTP ${bad_prio_code} OK"

# 5. Workflow Transition (Open -> In Progress -> Resolved -> 400)
echo "[5/6] Workflow Transition (3x PUT /tickets/${CREATED_ID}/progress)"
p1_body="${TMP_DIR}/prog1.json"
p1_code="$(curl -sS -o "${p1_body}" -w "%{http_code}" -X PUT "${BASE_URL}/tickets/${CREATED_ID}/progress")"
assert_status "${p1_code}" "200" "Progress #1 (Open -> In Progress)" "${p1
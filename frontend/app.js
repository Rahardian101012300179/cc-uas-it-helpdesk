// Semua URL relatif; semua teks dari API dimasukkan lewat textContent.
const $ = (id) => document.getElementById(id);
const form = $("form");
let editingId = null;

function notify(message, isError) {
  $("notice").textContent = message;
  $("notice").className = isError ? "error" : "";
}

async function request(url, method = "GET", body) {
  const options = { method, cache: "no-store" };
  if (body) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  $("handled").textContent = res.headers.get("X-Handled-By") || data.handled_by || "-";
  if (!res.ok) throw new Error(data.error || "HTTP " + res.status);
  return data;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, onClick, className) {
  const node = element("button", label, className);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function card(t) {
  const box = element("article", "", "ticket " + t.priority);
  const actions = element("div", "", "actions");
  if (t.status !== "Resolved") {
    const label = t.status === "Open" ? "Mulai kerjakan" : "Tandai selesai";
    actions.append(button(label, () => act("/tickets/" + t.id + "/progress", "PUT", "Status tiket diperbarui"), "primary"));
  }
  actions.append(
    button("Edit", () => startEdit(t)),
    button("Hapus", () => {
      if (confirm("Hapus tiket #" + t.id + "?")) act("/tickets/" + t.id, "DELETE", "Tiket dihapus");
    }, "danger")
  );
  box.append(
    element("h3", "#" + t.id + " " + t.title),
    element("p", t.description),
    element("small", "Prioritas " + t.priority + ", " + t.category_name),
    element("small", t.reporter_name + ", " + new Date(t.updated_at).toLocaleString("id-ID")),
    actions
  );
  return box;
}

async function load() {
  const params = new URLSearchParams();
  [["status", "f-status"], ["priority", "f-priority"], ["category_id", "f-category"]].forEach(([key, id]) => {
    if ($(id).value) params.set(key, $(id).value);
  });
  try {
    const data = await request("/tickets?" + params);
    document.querySelectorAll(".column").forEach((column) => {
      const items = data.tickets.filter((t) => t.status === column.dataset.status);
      column.querySelector("span").textContent = "(" + items.length + ")";
      column.lastElementChild.replaceChildren(
        ...(items.length ? items.map(card) : [element("p", "Tidak ada tiket.", "empty")])
      );
    });
  } catch (err) {
    notify("Gagal memuat tiket: " + err.message, true);
  }
}

async function act(url, method, success) {
  try {
    await request(url, method);
    notify(success);
    if (method === "DELETE") stopEdit();
  } catch (err) {
    notify(err.message, true);
  }
  load();
}

function setMode(id) {
  editingId = id;
  $("form-title").textContent = id ? "Edit tiket #" + id : "Lapor gangguan";
  $("submit").textContent = id ? "Simpan perubahan" : "Kirim tiket";
  $("cancel").hidden = !id;
  // Backend tidak mengizinkan nama pelapor diubah.
  $("reporter-field").hidden = Boolean(id);
  form.elements.reporter_name.disabled = Boolean(id);
}

function startEdit(t) {
  setMode(t.id);
  ["title", "description", "priority", "category_id"].forEach((name) => (form.elements[name].value = t[name]));
  form.elements.title.focus();
}

function stopEdit() {
  form.reset();
  setMode(null);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form));
  payload.category_id = Number(payload.category_id);
  try {
    await request(editingId ? "/tickets/" + editingId : "/tickets", editingId ? "PUT" : "POST", payload);
    notify(editingId ? "Perubahan disimpan" : "Tiket terkirim");
    stopEdit();
    load();
  } catch (err) {
    notify(err.message, true);
  }
});

async function loadCategories() {
  try {
    const { categories } = await request("/categories");
    categories.forEach((c) => {
      form.elements.category_id.add(new Option(c.name, c.id));
      $("f-category").add(new Option(c.name, c.id));
    });
  } catch (err) {
    notify("Gagal memuat kategori: " + err.message, true);
  }
}

$("cancel").addEventListener("click", stopEdit);
$("refresh").addEventListener("click", load);
$("ping").addEventListener("click", async () => {
  try {
    await request("/health");
    notify("Server sehat, dijawab oleh " + $("handled").textContent);
  } catch (err) {
    notify("Server bermasalah: " + err.message, true);
  }
});
["f-status", "f-priority", "f-category"].forEach((id) => $(id).addEventListener("change", load));
loadCategories().then(load);

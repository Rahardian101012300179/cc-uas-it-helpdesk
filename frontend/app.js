// Vanilla JS frontend for the IT Helpdesk API.
// Paths are relative (no /api prefix) because nginx proxies /tickets,
// /categories and /health straight to the backend cluster.
// All dynamic values are inserted with textContent (never innerHTML).

const api = {
  health: "/health",
  categories: "/categories",
  tickets: "/tickets",
};

const el = (id) => document.getElementById(id);

function setBadge(containerId) {
  el("handled-badge").textContent = "X-Handled-By: " + (containerId || "-");
}

function setNotice(message, isError) {
  const notice = el("notice");
  notice.textContent = message || "";
  notice.classList.toggle("error", Boolean(isError));
}

async function request(url, options) {
  const res = await fetch(url, options);
  let data = {};
  try {
    data = await res.json();
  } catch (err) {
    data = { error: "Invalid JSON response (HTTP " + res.status + ")" };
  }
  const handled = res.headers.get("X-Handled-By") || data.handled_by;
  if (handled) setBadge(handled);
  if (!res.ok) throw new Error(data.error || "HTTP " + res.status);
  return data;
}

function cell(row, text, className) {
  const td = document.createElement("td");
  td.textContent = text == null ? "-" : String(text);
  if (className) td.className = className;
  row.appendChild(td);
  return td;
}

function actionButton(label, handler) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", handler);
  return btn;
}

async function pingServer() {
  try {
    const data = await request(api.health);
    setNotice("Ping OK: " + data.status + " (" + data.service + ")");
    el("summary").textContent = "handled_by: " + (data.handled_by || "-");
  } catch (err) {
    setNotice("Ping failed: " + err.message, true);
  }
}

function fillCategories(select, categories) {
  select.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "All";
  if (select.id === "f-category") all.textContent = "Select category";
  select.appendChild(all);
  categories.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = String(c.id);
    opt.textContent = c.name;
    select.appendChild(opt);
  });
  if (select.id === "f-category" && categories.length) select.value = String(categories[0].id);
}

async function loadCategories() {
  try {
    const data = await request(api.categories);
    fillCategories(el("filter-category"), data.categories || []);
    fillCategories(el("f-category"), data.categories || []);
  } catch (err) {
    setNotice("Cannot load categories: " + err.message, true);
  }
}

async function loadTickets() {
  const params = new URLSearchParams();
  if (el("filter-status").value) params.set("status", el("filter-status").value);
  if (el("filter-priority").value) params.set("priority", el("filter-priority").value);
  if (el("filter-category").value) params.set("category_id", el("filter-category").value);

  const tbody = el("ticket-rows");
  try {
    const data = await request(api.tickets + (params.toString() ? "?" + params : ""));
    const tickets = data.tickets || [];
    el("summary").textContent = tickets.length + " of " + (data.total == null ? tickets.length : data.total) + " ticket(s)";
    tbody.replaceChildren();
    if (!tickets.length) {
      const tr = document.createElement("tr");
      cell(tr, "No tickets match this filter.", "empty").colSpan = 8;
      tbody.appendChild(tr);
      return;
    }
    tickets.forEach((t) => tbody.appendChild(renderRow(t)));
  } catch (err) {
    setNotice("Cannot load tickets: " + err.message, true);
  }
}

function renderRow(ticket) {
  const tr = document.createElement("tr");
  cell(tr, ticket.id);
  cell(tr, ticket.title + " \u2014 " + ticket.description);
  cell(tr, ticket.category_name);
  cell(tr, ticket.priority, "pill priority-" + ticket.priority);
  cell(tr, ticket.status, "pill status-" + String(ticket.status).replace(" ", ""));
  cell(tr, ticket.reporter_name);
  cell(tr, ticket.updated_at);

  const actions = document.createElement("td");
  actions.className = "actions";
  if (ticket.status !== "Resolved") {
    const next = ticket.status === "Open" ? "In Progress" : "Resolved";
    actions.appendChild(actionButton("-> " + next, () => advance(ticket.id)));
  }
  actions.appendChild(actionButton("Delete", () => remove(ticket.id))).classList.add("danger");
  tr.appendChild(actions);
  return tr;
}

async function advance(id) {
  try {
    const data = await request(api.tickets + "/" + id + "/progress", { method: "PUT" });
    setNotice("Ticket #" + id + " is now " + data.ticket.status);
  } catch (err) {
    setNotice("Progress failed: " + err.message, true);
  }
  loadTickets();
}

async function remove(id) {
  try {
    await request(api.tickets + "/" + id, { method: "DELETE" });
    setNotice("Ticket #" + id + " deleted");
  } catch (err) {
    setNotice("Delete failed: " + err.message, true);
  }
  loadTickets();
}

async function createTicket(event) {
  event.preventDefault();
  const payload = {
    title: el("f-title").value.trim(),
    description: el("f-description").value.trim(),
    reporter_name: el("f-reporter").value.trim(),
    priority: el("f-priority").value,
    category_id: Number(el("f-category").value),
  };
  try {
    const data = await request(api.tickets, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setNotice("Ticket #" + data.ticket.id + " created (" + data.ticket.status + ")");
    el("create-form").reset();
    fillCategories(el("f-category"), (await request(api.categories)).categories || []);
    loadTickets();
  } catch (err) {
    setNotice("Create failed: " + err.message, true);
  }
}

el("ping-btn").addEventListener("click", pingServer);
el("refresh-btn").addEventListener("click", loadTickets);
el("create-form").addEventListener("submit", createTicket);
["filter-status", "filter-priority", "filter-category"].forEach((id) =>
  el(id).addEventListener("change", loadTickets)
);

loadCategories().then(loadTickets);
pingServer();

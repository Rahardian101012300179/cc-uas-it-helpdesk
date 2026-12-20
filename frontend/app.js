"use strict";

const ALLOWED_PRIORITIES = new Set(["Low", "Med", "High"]);
const ALLOWED_STATUSES = new Set(["Open", "In Progress", "Resolved"]);
const DEFAULT_PROFILE = {
  nim: "101012300412",
  name: "FAJAR HAFIZH ZAKARYA",
};

const I18N = {
  id: {
    menuTitle: "Helpdesk Menu",
    navHome: "Beranda",
    navCreate: "Buat Tiket",
    navTickets: "Riwayat Tiket",
    navMonitor: "Monitor Server",
    navFaq: "FAQ Helpdesk",
    profileEditTitle: "Identitas Pelapor Aktif",
    profileNimLabel: "NIM / ID",
    profileNameLabel: "Nama Lengkap",
    saveBtn: "Simpan",
    welcomeTitle: "Selamat Datang di IT Helpdesk",
    welcomeDesc:
      "Layanan terpadu pelaporan gangguan jaringan, perangkat keras, perangkat lunak, dan akun kampus.",
    statTotal: "Total Tiket",
    btnCreateNew: "+ Buat Tiket Baru",
    btnViewHistory: "Lihat Riwayat Tiket",
    createTitle: "Buat Tiket Baru",
    createSub:
      "Isi formulir kendala IT di bawah untuk mengirim laporan ke sistem helpdesk.",
    labelTitle: "Judul Kendala",
    labelReporter: "Nama Pelapor",
    labelCategory: "Kategori",
    labelPriority: "Prioritas",
    labelDesc: "Deskripsi Kendala",
    priorityGuideTitle: "Panduan Prioritas",
    priorityGuideText:
      "Low: kendala ringan · Med: mengganggu sebagian · High: layanan terhenti total.",
    btnClear: "Bersihkan",
    btnSubmit: "Kirim Tiket",
    ticketsTitle: "Riwayat Tiket",
    showingLabel: "Menampilkan",
    ticketsUnit: "tiket",
    btnRefresh: "Muat Ulang",
    btnReset: "Reset",
    btnCancel: "Batal",
    monitorTitle: "Monitor Server & Load Balancer",
    monitorSub:
      "Pantau status endpoint /health dan pembagian request Round Robin lewat header X-Handled-By.",
    monHealthLabel: "Status Server",
    monLastNodeLabel: "Container Terakhir",
    monUniqueLabel: "Container Aktif Terdeteksi",
    monUniqueHint: "Replica backend",
    monDistTitle: "Distribusi Request per Container",
    monLogTitle: "Log Request API Terakhir",
    faqTitle: "FAQ Campus IT Helpdesk",
    faqSub:
      "Pertanyaan yang sering diajukan seputar penggunaan aplikasi dan alur penanganan tiket.",
    editSub: "Perbarui judul, kategori, prioritas, atau deskripsi tiket.",
    btnStartProgress: "Proses (In Progress)",
    btnMarkResolved: "Selesaikan (Resolved)",
    btnEdit: "Edit",
    btnDelete: "Hapus",
    emptyTitle: "Belum ada tiket",
    emptyFilteredTitle: "Tiket tidak ditemukan",
    emptyDesc: "Gunakan menu Buat Tiket untuk mengirim laporan kendala baru.",
    emptyFilteredDesc: "Coba ubah filter atau kata kunci pencarian.",
    faqs: [
      {
        q: "Kategori masalah apa saja yang tersedia?",
        a: "Daftar kategori diambil langsung dari backend (/categories), meliputi Network, Hardware, Software, dan Account.",
      },
      {
        q: "Apa arti tingkat prioritas Low, Med, dan High?",
        a: "Low untuk kendala minor yang tidak menghambat pekerjaan. Med (bukan Medium) untuk gangguan sebagian. High untuk gangguan mendesak atau layanan utama tidak bisa diakses.",
      },
      {
        q: "Bagaimana alur perubahan status tiket?",
        a: "Setiap tiket dimulai dari Open, kemudian dimajukan bertahap melalui endpoint PUT /tickets/{id}/progress menjadi In Progress hingga Resolved.",
      },
      {
        q: "Apa maksud nilai Node / X-Handled-By di pojok atas dan Monitor Server?",
        a: "Nilai tersebut adalah ID container backend yang melayani permintaanmu. Saat ada beberapa replica backend, Nginx membaginya secara Round Robin sehingga ID ini akan bergantian.",
      },
      {
        q: "Apakah tiket yang sudah dibuat bisa diubah atau dihapus?",
        a: "Bisa. Buka menu Riwayat Tiket, lalu tekan Edit untuk memperbarui detail (PUT /tickets/{id}) atau Hapus untuk menghapus tiket dengan konfirmasi terlebih dahulu (DELETE /tickets/{id}).",
      },
    ],
  },
  en: {
    menuTitle: "Helpdesk Menu",
    navHome: "Home",
    navCreate: "Submit Ticket",
    navTickets: "Ticket History",
    navMonitor: "Server Monitor",
    navFaq: "FAQ Helpdesk",
    profileEditTitle: "Active Reporter Profile",
    profileNimLabel: "Student ID / NIM",
    profileNameLabel: "Full Name",
    saveBtn: "Save",
    welcomeTitle: "Welcome to IT Helpdesk",
    welcomeDesc:
      "Unified campus portal for reporting network, hardware, software, and account issues.",
    statTotal: "Total Tickets",
    btnCreateNew: "+ Submit New Ticket",
    btnViewHistory: "View Ticket History",
    createTitle: "Submit a New Ticket",
    createSub:
      "Fill out the issue form below to send a request directly to the IT helpdesk backend.",
    labelTitle: "Issue Title",
    labelReporter: "Reporter Name",
    labelCategory: "Category",
    labelPriority: "Priority",
    labelDesc: "Description",
    priorityGuideTitle: "Priority Guide",
    priorityGuideText:
      "Low: minor issue · Med: partial disruption · High: critical service outage.",
    btnClear: "Clear",
    btnSubmit: "Submit Ticket",
    ticketsTitle: "Ticket History",
    showingLabel: "Showing",
    ticketsUnit: "ticket(s)",
    btnRefresh: "Refresh",
    btnReset: "Reset",
    btnCancel: "Cancel",
    monitorTitle: "Server & Load Balancer Monitor",
    monitorSub:
      "Inspect /health status and Round Robin container distribution via the X-Handled-By header.",
    monHealthLabel: "Server Status",
    monLastNodeLabel: "Last Container",
    monUniqueLabel: "Detected Containers",
    monUniqueHint: "Backend replicas",
    monDistTitle: "Request Distribution per Container",
    monLogTitle: "Recent API Request Log",
    faqTitle: "Campus IT Helpdesk FAQ",
    faqSub: "Frequently asked questions about ticketing workflows and load balancing.",
    editSub: "Update ticket title, category, priority, or description.",
    btnStartProgress: "Move to In Progress",
    btnMarkResolved: "Mark as Resolved",
    btnEdit: "Edit",
    btnDelete: "Delete",
    emptyTitle: "No tickets yet",
    emptyFilteredTitle: "No matching tickets",
    emptyDesc: "Use Submit Ticket to create a new support request.",
    emptyFilteredDesc: "Try clearing the search query or adjusting filters.",
    faqs: [
      {
        q: "Which issue categories are supported?",
        a: "Categories are loaded dynamically from GET /categories (Network, Hardware, Software, and Account).",
      },
      {
        q: "What do Low, Med, and High priorities mean?",
        a: "Low is for minor issues. Med (exact enum, not Medium) is for partial impact. High is for urgent outages blocking essential campus services.",
      },
      {
        q: "How does ticket status progression work?",
        a: "Tickets begin as Open and advance sequentially via PUT /tickets/{id}/progress to In Progress and finally Resolved.",
      },
      {
        q: "What is X-Handled-By shown in the header and Monitor view?",
        a: "It identifies which backend container handled your HTTP request. With multiple replicas behind Nginx, Round Robin alternates this container ID.",
      },
      {
        q: "Can I edit or delete submitted tickets?",
        a: "Yes. Open Ticket History to edit details (PUT /tickets/{id}) or delete a ticket after confirmation (DELETE /tickets/{id}).",
      },
    ],
  },
};

const els = {
  appWrapper: document.getElementById("appWrapper"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebarBackdrop"),
  brandHomeLink: document.getElementById("brandHomeLink"),
  hamburgerBtn: document.getElementById("hamburgerBtn"),
  mobileMenuBtn: document.getElementById("mobileMenuBtn"),
  sideFloatToggle: document.getElementById("sideFloatToggle"),
  floatIcon: document.getElementById("floatIcon"),
  // Profile
  avatarInitials: document.getElementById("avatarInitials"),
  displayNim: document.getElementById("displayNim"),
  displayName: document.getElementById("displayName"),
  profileToggleBtn: document.getElementById("profileToggleBtn"),
  profilePopover: document.getElementById("profilePopover"),
  profileForm: document.getElementById("profileForm"),
  profileNimInput: document.getElementById("profileNimInput"),
  profileNameInput: document.getElementById("profileNameInput"),
  topProfileBtn: document.getElementById("topProfileBtn"),
  // Top controls
  topNodeBtn: document.getElementById("topNodeBtn"),
  topStatusDot: document.getElementById("topStatusDot"),
  topNodeCode: document.getElementById("topNodeCode"),
  sideHealthDot: document.getElementById("sideHealthDot"),
  sideHealthText: document.getElementById("sideHealthText"),
  sideNodeCode: document.getElementById("sideNodeCode"),
  langBtn: document.getElementById("langBtn"),
  langCode: document.getElementById("langCode"),
  langFlagId: document.getElementById("langFlagId"),
  langFlagEn: document.getElementById("langFlagEn"),
  // Navigation
  navItems: Array.from(document.querySelectorAll(".nav-item[data-view]")),
  sidebarTicketBadge: document.getElementById("sidebarTicketBadge"),
  views: {
    home: document.getElementById("view-home"),
    create: document.getElementById("view-create"),
    tickets: document.getElementById("view-tickets"),
    monitor: document.getElementById("view-monitor"),
    faq: document.getElementById("view-faq"),
  },
  // Home
  homeTotal: document.getElementById("homeTotal"),
  homeOpen: document.getElementById("homeOpen"),
  homeInProgress: document.getElementById("homeInProgress"),
  homeResolved: document.getElementById("homeResolved"),
  homeHealthPill: document.getElementById("homeHealthPill"),
  homeHealthText: document.getElementById("homeHealthText"),
  homeNodeId: document.getElementById("homeNodeId"),
  homeGoCreateBtn: document.getElementById("homeGoCreateBtn"),
  homeGoTicketsBtn: document.getElementById("homeGoTicketsBtn"),
  homeStatButtons: Array.from(document.querySelectorAll("[data-home-filter]")),
  // Create form
  ticketForm: document.getElementById("ticketForm"),
  title: document.getElementById("title"),
  reporterName: document.getElementById("reporter_name"),
  categorySelect: document.getElementById("category_id"),
  prioritySelect: document.getElementById("priority"),
  description: document.getElementById("description"),
  resetFormBtn: document.getElementById("resetFormBtn"),
  submitBtn: document.getElementById("submitBtn"),
  // Tickets view
  showingCount: document.getElementById("showingCount"),
  ticketsNodeBadge: document.getElementById("ticketsNodeBadge"),
  refreshBtn: document.getElementById("refreshBtn"),
  statusTabs: Array.from(document.querySelectorAll("#statusTabs .tab-btn")),
  searchInput: document.getElementById("searchInput"),
  filterPriority: document.getElementById("filterPriority"),
  filterCategory: document.getElementById("filterCategory"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  ticketList: document.getElementById("ticketList"),
  // Monitor view
  monHealthStatus: document.getElementById("monHealthStatus"),
  monHealthDesc: document.getElementById("monHealthDesc"),
  monLastNode: document.getElementById("monLastNode"),
  monUniqueCount: document.getElementById("monUniqueCount"),
  monPingBtn: document.getElementById("monPingBtn"),
  monBurstBtn: document.getElementById("monBurstBtn"),
  monClearBtn: document.getElementById("monClearBtn"),
  monDistList: document.getElementById("monDistList"),
  monLogBody: document.getElementById("monLogBody"),
  // FAQ
  faqList: document.getElementById("faqList"),
  // Edit Modal
  editModal: document.getElementById("editModal"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  editTicketId: document.getElementById("editTicketId"),
  editForm: document.getElementById("editForm"),
  editTitle: document.getElementById("editTitle"),
  editCategory: document.getElementById("editCategory"),
  editPriority: document.getElementById("editPriority"),
  editDescription: document.getElementById("editDescription"),
  editError: document.getElementById("editError"),
  editSaveBtn: document.getElementById("editSaveBtn"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  toastContainer: document.getElementById("toastContainer"),
};

const state = {
  lang: "id",
  activeView: "home",
  activeStatus: "",
  editingId: null,
  profile: { ...DEFAULT_PROFILE },
  categoriesMap: new Map(),
  lastTickets: [],
  nodeCounts: new Map(),
  requestLogs: [],
  lastNode: "-",
  healthOk: null,
};

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.id[key] || key;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function getInitials(name) {
  const parts = String(name || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function safePriority(val) {
  return ALLOWED_PRIORITIES.has(val) ? val : "Med";
}

function safeStatus(val) {
  return ALLOWED_STATUSES.has(val) ? val : "Open";
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(state.lang === "id" ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showToast(message, type = "success") {
  const toast = el("div", `toast is-${type}`, message);
  els.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

/* ===== Profile Persistence ===== */
function loadProfile() {
  try {
    const raw = localStorage.getItem("helpdesk_profile");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.name) state.profile.name = String(parsed.name);
      if (parsed && parsed.nim) state.profile.nim = String(parsed.nim);
    }
  } catch {
    // Use default
  }
  applyProfile();
}

function applyProfile() {
  els.displayNim.textContent = state.profile.nim;
  els.displayName.textContent = state.profile.name.toUpperCase();
  els.avatarInitials.textContent = getInitials(state.profile.name);
  els.profileNimInput.value = state.profile.nim;
  els.profileNameInput.value = state.profile.name;
  if (!els.reporterName.value.trim()) {
    els.reporterName.value = state.profile.name;
  }
}

/* ===== Language Toggle ===== */
function applyLanguage() {
  document.documentElement.lang = state.lang;
  els.langCode.textContent = state.lang.toUpperCase();
  els.langFlagId.hidden = state.lang !== "id";
  els.langFlagEn.hidden = state.lang !== "en";

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    if (key) node.textContent = t(key);
  });

  renderFaq();
  renderTickets(getSearchedTickets());
}

/* ===== Sidebar & Views ===== */
function closeMobileSidebar() {
  els.appWrapper.classList.remove("is-mobile-open");
  els.sidebarBackdrop.hidden = true;
}

function toggleDesktopSidebar() {
  const collapsed = els.appWrapper.classList.toggle("is-collapsed");
  els.floatIcon.textContent = collapsed ? "\u00bb" : "\u00ab";
}

function switchView(viewName) {
  if (!els.views[viewName]) return;
  state.activeView = viewName;

  Object.entries(els.views).forEach(([key, section]) => {
    section.hidden = key !== viewName;
  });

  els.navItems.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.view === viewName);
  });

  closeMobileSidebar();

  if (viewName === "tickets") {
    loadTickets(true);
  } else if (viewName === "monitor") {
    renderMonitor();
  }
}

/* ===== API & Node Tracking ===== */
function recordNode(method, path, statusCode, res, data) {
  const containerId = res.headers.get("X-Handled-By") || (data && data.handled_by) || "-";
  state.lastNode = containerId;

  els.topNodeCode.textContent = containerId;
  els.sideNodeCode.textContent = containerId;
  els.homeNodeId.textContent = containerId;
  els.ticketsNodeBadge.textContent = containerId;
  els.monLastNode.textContent = containerId;

  if (containerId !== "-") {
    state.nodeCounts.set(containerId, (state.nodeCounts.get(containerId) || 0) + 1);
  }

  state.requestLogs.unshift({ method, path, statusCode, containerId });
  if (state.requestLogs.length > 10) state.requestLogs.length = 10;
  renderMonitor();
  return containerId;
}

function updateHealthUI(isOk, label) {
  state.healthOk = isOk;
  const cls = isOk ? "is-ok" : "is-err";
  els.topStatusDot.className = `status-dot ${cls}`;
  els.sideHealthDot.className = `status-dot ${cls}`;
  els.sideHealthText.textContent = label;
  els.homeHealthPill.className = `meta-pill ${cls}`;
  els.homeHealthText.textContent = label;
  els.monHealthStatus.textContent = label;
  els.monHealthStatus.style.color = isOk ? "#059669" : "#dc2626";
}

async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  recordNode(method, path, res.status, res, data);
  return { res, data };
}

async function checkHealth(silent = false) {
  try {
    const { res, data } = await apiRequest("/health");
    if (res.ok) {
      updateHealthUI(true, "Server Online");
      els.monHealthDesc.textContent = "GET /health · HTTP 200 OK";
      if (!silent) {
        const node = res.headers.get("X-Handled-By") || data.handled_by || "-";
        showToast(`Health OK — Node ${node}`, "info");
      }
    } else {
      updateHealthUI(false, `HTTP ${res.status}`);
      els.monHealthDesc.textContent = `GET /health · Error ${res.status}`;
      if (!silent) showToast(`Health error (HTTP ${res.status})`, "error");
    }
  } catch {
    updateHealthUI(false, "Offline");
    els.monHealthDesc.textContent = "Cannot reach /health";
    if (!silent) showToast("Cannot reach backend server.", "error");
  }
}

async function runBurstTest() {
  els.monBurstBtn.disabled = true;
  let okCount = 0;
  const nodes = new Set();

  try {
    for (let i = 0; i < 6; i += 1) {
      try {
        const { res, data } = await apiRequest("/health");
        if (res.ok) {
          okCount += 1;
          const id = res.headers.get("X-Handled-By") || data.handled_by;
          if (id) nodes.add(id);
          updateHealthUI(true, "Server Online");
        }
      } catch {
        updateHealthUI(false, "Offline");
      }
      await new Promise((r) => setTimeout(r, 120));
    }
    showToast(`Round Robin: ${okCount}/6 OK (${nodes.size} container)`, "success");
  } finally {
    els.monBurstBtn.disabled = false;
  }
}

function renderMonitor() {
  els.monUniqueCount.textContent = String(state.nodeCounts.size);

  els.monDistList.replaceChildren();
  if (state.nodeCounts.size === 0) {
    els.monDistList.appendChild(
      el("p", "muted-note", state.lang === "id" ? "Belum ada data distribusi." : "No distribution data yet.")
    );
  } else {
    let total = 0;
    state.nodeCounts.forEach((v) => {
      total += v;
    });
    state.nodeCounts.forEach((count, id) => {
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const row = el("div", "dist-row");
      const head = el("div", "dist-row-head");
      head.appendChild(el("span", null, id));
      head.appendChild(el("span", null, `${count}x (${pct}%)`));
      const bg = el("div", "dist-bar-bg");
      const fill = el("div", "dist-bar-fill");
      fill.style.width = `${pct}%`;
      bg.appendChild(fill);
      row.append(head, bg);
      els.monDistList.appendChild(row);
    });
  }

  els.monLogBody.replaceChildren();
  state.requestLogs.forEach((entry) => {
    const tr = el("tr");
    const tdMethod = el("td");
    tdMethod.appendChild(el("span", `method-pill ${entry.method}`, entry.method));
    const tdPath = el("td", "mono", entry.path);
    const tdStatus = el("td", "mono", String(entry.statusCode));
    const tdNode = el("td", "mono", entry.containerId);
    tr.append(tdMethod, tdPath, tdStatus, tdNode);
    els.monLogBody.appendChild(tr);
  });
}

/* ===== Categories & Tickets ===== */
async function loadCategories() {
  try {
    const { res, data } = await apiRequest("/categories");
    if (!res.ok) throw new Error("Failed");
    const categories = Array.isArray(data.categories) ? data.categories : [];

    els.categorySelect.replaceChildren();
    els.editCategory.replaceChildren();
    els.filterCategory.replaceChildren();
    state.categoriesMap.clear();

    const allOpt = el("option", null, "All Categories");
    allOpt.value = "";
    els.filterCategory.appendChild(allOpt);

    categories.forEach((cat) => {
      state.categoriesMap.set(String(cat.id), cat.name);

      const o1 = el("option", null, cat.name);
      o1.value = String(cat.id);
      els.categorySelect.appendChild(o1);

      const o2 = el("option", null, cat.name);
      o2.value = String(cat.id);
      els.editCategory.appendChild(o2);

      const o3 = el("option", null, cat.name);
      o3.value = String(cat.id);
      els.filterCategory.appendChild(o3);
    });
  } catch {
    els.categorySelect.replaceChildren();
    const errOpt = el("option", null, "Failed to load");
    errOpt.value = "";
    els.categorySelect.appendChild(errOpt);
  }
}

function updateStats(tickets, reportedTotal) {
  let open = 0;
  let inProgress = 0;
  let resolved = 0;
  tickets.forEach((tk) => {
    if (tk.status === "Open") open += 1;
    else if (tk.status === "In Progress") inProgress += 1;
    else if (tk.status === "Resolved") resolved += 1;
  });
  const total = typeof reportedTotal === "number" ? reportedTotal : tickets.length;
  els.homeTotal.textContent = String(total);
  els.homeOpen.textContent = String(open);
  els.homeInProgress.textContent = String(inProgress);
  els.homeResolved.textContent = String(resolved);
  els.sidebarTicketBadge.textContent = String(total);
}

async function refreshSummaryStats() {
  try {
    const { res, data } = await apiRequest("/tickets");
    if (!res.ok) return;
    const tickets = Array.isArray(data.tickets) ? data.tickets : [];
    updateStats(tickets, data.total);
  } catch {
    // keep current
  }
}

function buildTicketUrl() {
  const params = new URLSearchParams();
  if (state.activeStatus) params.set("status", state.activeStatus);
  if (els.filterPriority.value) params.set("priority", els.filterPriority.value);
  if (els.filterCategory.value) params.set("category_id", els.filterCategory.value);
  const q = params.toString();
  return q ? `/tickets?${q}` : "/tickets";
}

function renderSkeletons() {
  els.ticketList.replaceChildren();
  for (let i = 0; i < 3; i += 1) {
    els.ticketList.appendChild(el("div", "skeleton-card"));
  }
}

async function loadTickets(showLoading = false) {
  if (showLoading) renderSkeletons();
  const url = buildTicketUrl();

  try {
    const { res, data } = await apiRequest(url);
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    const tickets = Array.isArray(data.tickets) ? data.tickets : [];
    state.lastTickets = tickets;
    if (url === "/tickets") updateStats(tickets, data.total);
    renderTickets(getSearchedTickets());
  } catch (err) {
    state.lastTickets = [];
    els.showingCount.textContent = "0";
    els.ticketList.replaceChildren();
    const box = el("div", "empty-state");
    box.appendChild(el("strong", null, err.message || "Failed to load tickets."));
    els.ticketList.appendChild(box);
  }
}

function getSearchedTickets() {
  const q = els.searchInput.value.trim().toLowerCase();
  if (!q) return state.lastTickets;
  return state.lastTickets.filter((tk) =>
    [`#${tk.id}`, tk.title, tk.description, tk.reporter_name, tk.category_name || ""]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

function renderTickets(tickets) {
  els.showingCount.textContent = String(tickets.length);
  els.ticketList.replaceChildren();

  if (tickets.length === 0) {
    const hasFilter = Boolean(
      state.activeStatus ||
        els.filterPriority.value ||
        els.filterCategory.value ||
        els.searchInput.value.trim()
    );
    const box = el("div", "empty-state");
    box.appendChild(el("strong", null, hasFilter ? t("emptyFilteredTitle") : t("emptyTitle")));
    box.appendChild(el("p", null, hasFilter ? t("emptyFilteredDesc") : t("emptyDesc")));
    els.ticketList.appendChild(box);
    return;
  }

  tickets.forEach((tk) => {
    const priority = safePriority(tk.priority);
    const status = safeStatus(tk.status);
    const statusSlug = status.replace(/\s+/g, "-");
    const catName =
      tk.category_name || state.categoriesMap.get(String(tk.category_id)) || "-";

    const card = el("article", `ticket-card stripe-${priority}`);

    const head = el("div", "ticket-head");
    const titleRow = el("div", "ticket-title-row");
    titleRow.appendChild(el("span", "mono-id", `#${tk.id}`));
    titleRow.appendChild(el("h3", "ticket-title", tk.title));

    const badges = el("div", "ticket-badges");
    badges.appendChild(el("span", "badge badge-cat", catName));
    badges.appendChild(el("span", `badge badge-priority-${priority}`, priority));
    badges.appendChild(el("span", `badge badge-status-${statusSlug}`, status));
    head.append(titleRow, badges);

    const desc = el("p", "ticket-desc", tk.description);

    const track = el("div", "progress-track");
    const level = status === "Open" ? 1 : status === "In Progress" ? 2 : 3;
    ["Open", "In Progress", "Resolved"].forEach((label, idx) => {
      const done = idx + 1 <= level;
      const step = el(
        "div",
        `progress-step${done ? " is-done" : ""}${status === "Resolved" && done ? " is-resolved" : ""}`
      );
      step.appendChild(el("span", "step-bar"));
      step.appendChild(el("span", null, label));
      track.appendChild(step);
    });

    const footer = el("div", "ticket-footer");
    const meta = el("div", "ticket-meta");
    const repWrap = el("span");
    repWrap.appendChild(el("strong", null, `${tk.reporter_name || "-"}`));
    const timeWrap = el("span", null, formatDate(tk.created_at));
    meta.append(repWrap, timeWrap);

    const actions = el("div", "ticket-actions");
    if (status === "Open") {
      const pBtn = el("button", "btn btn-primary btn-sm", t("btnStartProgress"));
      pBtn.type = "button";
      pBtn.addEventListener("click", () => progressTicket(tk.id, pBtn));
      actions.appendChild(pBtn);
    } else if (status === "In Progress") {
      const rBtn = el("button", "btn btn-success-soft btn-sm", t("btnMarkResolved"));
      rBtn.type = "button";
      rBtn.addEventListener("click", () => progressTicket(tk.id, rBtn));
      actions.appendChild(rBtn);
    }

    const editBtn = el("button", "btn btn-secondary btn-sm", t("btnEdit"));
    editBtn.type = "button";
    editBtn.addEventListener("click", () => openEditModal(tk));

    const delBtn = el("button", "btn btn-danger-ghost btn-sm", t("btnDelete"));
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteTicket(tk.id, tk.title));

    actions.append(editBtn, delBtn);
    footer.append(meta, actions);
    card.append(head, desc, track, footer);
    els.ticketList.appendChild(card);
  });
}

/* ===== FAQ Renderer ===== */
function renderFaq() {
  els.faqList.replaceChildren();
  const items = t("faqs");
  if (!Array.isArray(items)) return;

  items.forEach((item, idx) => {
    const wrap = el("div", "faq-item");
    const btn = el("button", "faq-q");
    btn.type = "button";
    btn.setAttribute("aria-expanded", idx === 0 ? "true" : "false");
    btn.appendChild(el("span", null, item.q));
    const sign = el("span", null, idx === 0 ? "−" : "+");
    btn.appendChild(sign);

    const ans = el("div", "faq-a", item.a);
    ans.hidden = idx !== 0;

    btn.addEventListener("click", () => {
      const willOpen = ans.hidden;
      ans.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
      sign.textContent = willOpen ? "−" : "+";
    });

    wrap.append(btn, ans);
    els.faqList.appendChild(wrap);
  });
}

/* ===== CRUD Handlers ===== */
async function handleCreateSubmit(e) {
  e.preventDefault();
  const payload = {
    title: els.title.value.trim(),
    description: els.description.value.trim(),
    reporter_name: els.reporterName.value.trim(),
    category_id: Number(els.categorySelect.value),
    priority: safePriority(els.prioritySelect.value),
  };

  if (!payload.title || !payload.reporter_name || !payload.description || !payload.category_id) {
    showToast("Lengkapi semua kolom tiket.", "error");
    return;
  }

  els.submitBtn.disabled = true;
  try {
    const { res, data } = await apiRequest("/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      showToast(data.error || data.message || `Error HTTP ${res.status}`, "error");
      return;
    }

    els.ticketForm.reset();
    els.reporterName.value = state.profile.name;
    els.prioritySelect.value = "Med";
    const id = (data.ticket && data.ticket.id) || data.id;
    showToast(id ? `Tiket #${id} berhasil dikirim.` : "Tiket berhasil dikirim.", "success");
    await refreshSummaryStats();
    switchView("tickets");
  } catch {
    showToast("Gagal menghubungi server.", "error");
  } finally {
    els.submitBtn.disabled = false;
  }
}

async function progressTicket(id, btn) {
  if (btn) btn.disabled = true;
  try {
    const { res, data } = await apiRequest(`/tickets/${id}/progress`, { method: "PUT" });
    if (!res.ok) {
      showToast(data.error || data.message || `Error HTTP ${res.status}`, "error");
      if (btn) btn.disabled = false;
      return;
    }
    const newStatus = (data.ticket && data.ticket.status) || data.status || "";
    showToast(`Tiket #${id} → ${newStatus}`, "success");
    const unfiltered = buildTicketUrl() === "/tickets";
    await loadTickets(false);
    if (!unfiltered) await refreshSummaryStats();
  } catch {
    showToast("Gagal memperbarui status.", "error");
    if (btn) btn.disabled = false;
  }
}

async function deleteTicket(id, title) {
  if (!confirm(`Hapus tiket #${id} — "${title}"?`)) return;
  try {
    const { res, data } = await apiRequest(`/tickets/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast(data.error || data.message || `Error HTTP ${res.status}`, "error");
      return;
    }
    showToast(`Tiket #${id} dihapus.`, "info");
    const unfiltered = buildTicketUrl() === "/tickets";
    await loadTickets(false);
    if (!unfiltered) await refreshSummaryStats();
  } catch {
    showToast("Gagal menghapus tiket.", "error");
  }
}

/* ===== Edit Modal ===== */
function openEditModal(tk) {
  state.editingId = tk.id;
  els.editTicketId.textContent = String(tk.id);
  els.editTitle.value = tk.title || "";
  els.editDescription.value = tk.description || "";
  els.editCategory.value = String(tk.category_id);
  els.editPriority.value = safePriority(tk.priority);
  els.editError.hidden = true;
  els.editModal.hidden = false;
  els.editTitle.focus();
}

function closeEditModal() {
  state.editingId = null;
  els.editModal.hidden = true;
  els.editError.hidden = true;
}

async function handleEditSubmit(e) {
  e.preventDefault();
  if (!state.editingId) return;

  const payload = {
    title: els.editTitle.value.trim(),
    description: els.editDescription.value.trim(),
    category_id: Number(els.editCategory.value),
    priority: safePriority(els.editPriority.value),
  };

  els.editSaveBtn.disabled = true;
  try {
    const { res, data } = await apiRequest(`/tickets/${state.editingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      els.editError.textContent = data.error || data.message || `HTTP ${res.status}`;
      els.editError.hidden = false;
      return;
    }

    const updatedId = state.editingId;
    closeEditModal();
    showToast(`Tiket #${updatedId} diperbarui.`, "success");
    await loadTickets(false);
  } catch {
    els.editError.textContent = "Network error.";
    els.editError.hidden = false;
  } finally {
    els.editSaveBtn.disabled = false;
  }
}

/* ===== Filters ===== */
function setStatusFilter(status) {
  state.activeStatus = status;
  els.statusTabs.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.status === status);
  });
  if (state.activeView === "tickets") {
    loadTickets(true);
  } else {
    switchView("tickets");
  }
}

function resetFilters() {
  state.activeStatus = "";
  els.filterPriority.value = "";
  els.filterCategory.value = "";
  els.searchInput.value = "";
  els.statusTabs.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.status === "");
  });
  loadTickets(true);
}

/* ===== Event Bindings ===== */
els.navItems.forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});
els.brandHomeLink.addEventListener("click", (e) => {
  e.preventDefault();
  switchView("home");
});
els.hamburgerBtn.addEventListener("click", () => {
  if (window.innerWidth <= 820) closeMobileSidebar();
  else toggleDesktopSidebar();
});
els.sideFloatToggle.addEventListener("click", toggleDesktopSidebar);
els.mobileMenuBtn.addEventListener("click", () => {
  els.appWrapper.classList.add("is-mobile-open");
  els.sidebarBackdrop.hidden = false;
});
els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

els.profileToggleBtn.addEventListener("click", () => {
  const open = !els.profilePopover.hidden;
  els.profilePopover.hidden = open;
  els.profileToggleBtn.setAttribute("aria-expanded", String(!open));
});

els.topProfileBtn.addEventListener("click", () => {
  if (els.appWrapper.classList.contains("is-collapsed")) {
    toggleDesktopSidebar();
  }
  els.profilePopover.hidden = false;
  els.profileToggleBtn.setAttribute("aria-expanded", "true");
});

els.profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const nim = els.profileNimInput.value.trim() || DEFAULT_PROFILE.nim;
  const name = els.profileNameInput.value.trim() || DEFAULT_PROFILE.name;
  state.profile = { nim, name };
  try {
    localStorage.setItem("helpdesk_profile", JSON.stringify(state.profile));
  } catch {
    // ignore
  }
  applyProfile();
  els.reporterName.value = name;
  els.profilePopover.hidden = true;
  showToast(state.lang === "id" ? "Profil pelapor diperbarui." : "Reporter profile saved.", "success");
});

document.addEventListener("click", (e) => {
  if (
    !els.profilePopover.hidden &&
    !els.profilePopover.contains(e.target) &&
    !els.profileToggleBtn.contains(e.target) &&
    !els.topProfileBtn.contains(e.target)
  ) {
    els.profilePopover.hidden = true;
    els.profileToggleBtn.setAttribute("aria-expanded", "false");
  }
});

els.langBtn.addEventListener("click", () => {
  state.lang = state.lang === "id" ? "en" : "id";
  applyLanguage();
});

els.topNodeBtn.addEventListener("click", () => switchView("monitor"));
els.homeGoCreateBtn.addEventListener("click", () => switchView("create"));
els.homeGoTicketsBtn.addEventListener("click", () => switchView("tickets"));
els.homeStatButtons.forEach((btn) => {
  btn.addEventListener("click", () => setStatusFilter(btn.dataset.homeFilter || ""));
});

els.ticketForm.addEventListener("submit", handleCreateSubmit);
els.resetFormBtn.addEventListener("click", () => {
  els.ticketForm.reset();
  els.reporterName.value = state.profile.name;
  els.prioritySelect.value = "Med";
});

els.refreshBtn.addEventListener("click", async () => {
  await loadTickets(true);
  if (buildTicketUrl() !== "/tickets") await refreshSummaryStats();
});
els.searchInput.addEventListener("input", () => renderTickets(getSearchedTickets()));
els.filterPriority.addEventListener("change", () => loadTickets(true));
els.filterCategory.addEventListener("change", () => loadTickets(true));
els.resetFiltersBtn.addEventListener("click", resetFilters);
els.statusTabs.forEach((btn) => {
  btn.addEventListener("click", () => setStatusFilter(btn.dataset.status || ""));
});

els.monPingBtn.addEventListener("click", () => checkHealth(false));
els.monBurstBtn.addEventListener("click", runBurstTest);
els.monClearBtn.addEventListener("click", () => {
  state.nodeCounts.clear();
  state.requestLogs = [];
  renderMonitor();
});

els.closeModalBtn.addEventListener("click", closeEditModal);
els.cancelEditBtn.addEventListener("click", closeEditModal);
els.modalBackdrop.addEventListener("click", closeEditModal);
els.editForm.addEventListener("submit", handleEditSubmit);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !els.editModal.hidden) closeEditModal();
});

/* ===== Boot ===== */
(async function init() {
  loadProfile();
  applyLanguage();
  await checkHealth(true);
  await loadCategories();
  await loadTickets(false);
})();
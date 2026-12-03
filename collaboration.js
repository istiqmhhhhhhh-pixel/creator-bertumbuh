const CHECKLIST_ITEMS = [
  "Terima sampel dan dokumentasi",
  "Baca dan pahami brief",
  "Produksi konten",
  "Posting sesuai jadwal",
  "Cek pembayaran dan closing"
];
let data = { ...window.CREATOR_CLOUD_WORKSPACE };
data.collabs = Array.isArray(data.collabs) ? data.collabs.filter(Boolean) : [];
data.invoices = Array.isArray(data.invoices) ? data.invoices.filter(Boolean) : [];

const app = document.getElementById("collabApp");
const toastNode = document.getElementById("collabToast");
let view = "home";
let selectedId = null;
let listFilter = "all";
let searchQuery = "";
let invoicePreviewVisible = false;
let invoiceDraft = null;
let editorReturnView = "list";
let editorStep = 1;
let editorDraft = null;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function collabIcon(name) {
  const paths = {
    home: '<path d="m3.5 10 8.5-7 8.5 7"/><path d="M5.5 9v11h13V9M9 20v-6h6v6"/>',
    add: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
    partnership: '<path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H6.4A3.4 3.4 0 0 0 3 18.4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M17 11a3.5 3.5 0 1 0 0-7M17 15h.6a3.4 3.4 0 0 1 3.4 3.4V20"/>',
    brand: '<path d="M4 20V8l8-5 8 5v12"/><path d="M8 20v-6h8v6M8 9h.01M12 9h.01M16 9h.01"/>',
    terms: '<path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M14 3v6h6M8 13h8M8 17h8"/>',
    platform: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M8 9l3 2-3 2M14 13h3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    brief: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    details: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/>',
    status: '<path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    summary: '<path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    paid: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M7 8h.01M17 16h.01"/>',
    gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 7v14"/><path d="M12 7H8.5a2.5 2.5 0 1 1 2.5-2.5V7Zm0 0h3.5A2.5 2.5 0 1 0 13 4.5V7Z"/>',
    money: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M16 12h2M6 8.5c1.4 0 2.2-.5 2.7-1.5M6 15.5c1.4 0 2.2.5 2.7 1.5"/><circle cx="12" cy="12" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    barter: '<path d="M7 7h13l-3-3M17 17H4l3 3"/><path d="M20 7v4M4 17v-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5m7 7-7-7 7-7"/>',
    receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v4h14v-4"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    edit: '<path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5 4 16.5Z"/><path d="m13.5 7 3.5 3.5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g>${paths[name] || paths.list}</g></svg>`;
}

function collabPlatformIcon(platform) {
  const icons = {
    Instagram: '<defs><linearGradient id="igGradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#feda75"/><stop offset=".48" stop-color="#d62976"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5" fill="url(#igGradient)" stroke="none"/><rect x="7" y="7" width="10" height="10" rx="3" fill="none" stroke="#fff"/><circle cx="12" cy="12" r="2.4" fill="none" stroke="#fff"/><circle cx="17" cy="7.5" r=".8" fill="#fff" stroke="none"/>',
    TikTok: '<path d="M14 4v10.2a3.3 3.3 0 1 1-3-3.3" fill="none" stroke="#111827" stroke-width="2.8"/><path d="M15.5 5.5c.7 1.8 1.9 2.8 3.5 3" fill="none" stroke="#25f4ee" stroke-width="2.2"/><path d="M14 4v10.2a3.3 3.3 0 1 1-3-3.3" fill="none" stroke="#fe2c55" stroke-width="1.2"/>',
    YouTube: '<rect x="2.5" y="5" width="19" height="14" rx="4" fill="#ff0033" stroke="none"/><path d="m10 9 5 3-5 3V9Z" fill="#fff" stroke="none"/>',
    Facebook: '<circle cx="12" cy="12" r="10" fill="#1877f2" stroke="none"/><path d="M13.5 20v-7h2.4l.4-2.8h-2.8V8.4c0-.8.3-1.3 1.4-1.3h1.5V4.6c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v1.9H8v2.8h2.5v7h3Z" fill="#fff" stroke="none"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[platform] || ""}</svg>`;
}

function money(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(value) {
  if (!value) return "Belum dicatat";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Belum dicatat" : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function persist() {
  window.creatorCloud.mergeWorkspace(data);
  return true;
}

window.addEventListener("beforeunload",()=>{void window.creatorCloud.flushWrites();});

function showToast(message) {
  toastNode.textContent = message;
  toastNode.classList.add("show");
  setTimeout(() => toastNode.classList.remove("show"), 2400);
}

function normalizeCollab(item) {
  item.sampleReceived = item.sampleReceived || item.sampleDate || "";
  item.productQuantity = Math.max(0, Number(item.productQuantity ?? item.sampleCount) || 0);
  item.serviceType = item.serviceType || item.deliverable || "Kerja sama konten";
  item.vtCount = Math.max(0, Number(item.vtCount) || 0);
  item.reelsCount = Math.max(0, Number(item.reelsCount) || 0);
  if (!Number(item.videoCount) && (item.vtCount || item.reelsCount)) {
    item.videoCount = item.vtCount + item.reelsCount;
    item.vtCount = 0;
    item.reelsCount = 0;
  }
  item.storyCount = Math.max(0, Number(item.storyCount) || 0);
  item.feedCount = Math.max(0, Number(item.feedCount) || 0);
  item.videoCount = Math.max(0, Number(item.videoCount) || 0);
  item.carouselCount = Math.max(0, Number(item.carouselCount) || 0);
  item.platforms = Array.isArray(item.platforms) ? item.platforms : [];
  item.payment = item.payment || (item.type === "Barter" ? "Lunas" : "Belum ditagih");
  item.status = item.status || "Sampel diterima";
  item.checklist = Array.isArray(item.checklist)
    ? CHECKLIST_ITEMS.map((_, index) => Boolean(item.checklist[index]))
    : CHECKLIST_ITEMS.map(() => false);
}

data.collabs.forEach(normalizeCollab);

function getCollab(id) {
  return data.collabs.find(item => String(item.id) === String(id));
}

function getInvoice(collabId) {
  return data.invoices.find(invoice => String(invoice.collabId) === String(collabId));
}

function completedCount(item) {
  return item.checklist.filter(Boolean).length;
}

function isComplete(item) {
  return ["Selesai", "Completed"].includes(item.status)
    || (completedCount(item) === CHECKLIST_ITEMS.length && (item.type === "Barter" || item.payment === "Lunas"));
}

function isWaitingPayment(item) {
  return item.type === "Paid"
    && item.payment !== "Lunas"
    && (item.payment !== "Belum ditagih" || Boolean(getInvoice(item.id)) || item.status === "Menunggu Pembayaran");
}

function displayStatus(item) {
  if (isComplete(item)) return "Selesai";
  if (isWaitingPayment(item)) return "Menunggu Pembayaran";
  if (["New Lead", "Negotiation", "Approved"].includes(item.status)) return item.status;
  return item.status || "Berjalan";
}

function matchesFilter(item) {
  if (listFilter === "running") return !isComplete(item) && !isWaitingPayment(item);
  if (listFilter === "payment") return isWaitingPayment(item);
  if (listFilter === "done") return isComplete(item);
  return true;
}

function renderList() {
  const query = searchQuery.trim().toLocaleLowerCase("id");
  const filtered = data.collabs.filter(item => {
    const text = [item.brand, item.serviceType, item.deliverable, item.status, item.payment, item.type].join(" ").toLocaleLowerCase("id");
    return matchesFilter(item) && (!query || text.includes(query));
  });
  const filters = [
    ["all", "Semua", data.collabs.length],
    ["running", "Berjalan", data.collabs.filter(item => !isComplete(item) && !isWaitingPayment(item)).length],
    ["payment", "Menunggu Pembayaran", data.collabs.filter(isWaitingPayment).length],
    ["done", "Selesai", data.collabs.filter(isComplete).length]
  ];
  return `<section class="collab-panel" id="collabList">
    <div class="collab-panel-head"><div><h2>Daftar Kerja Sama</h2></div></div>
    <div class="collab-list-tools"><label class="collab-search">${collabIcon("search")}<input type="search" data-action="search" value="${escapeHtml(searchQuery)}" placeholder="Cari brand, jenis kerja sama, atau status..." aria-label="Cari kerja sama"></label></div>
    <div class="collab-filter-list" role="group" aria-label="Filter kerja sama">${filters.map(([key,label,count]) => `<button type="button" class="collab-filter ${listFilter === key ? "active" : ""}" data-filter="${key}" aria-pressed="${listFilter === key}">${label}<span>${count}</span></button>`).join("")}</div>
    <div class="collab-list">${filtered.map(renderCard).join("") || '<div class="collab-empty"><b>Belum ada kerja sama</b>Tambahkan kerja sama pertamamu untuk mulai mencatat progresnya.</div>'}</div>
  </section>`;
}

function renderHome() {
  return `<section class="collab-heading">
    <div><span class="collab-eyebrow">PARTNERSHIP MANAGER</span><h1>List Collaboration</h1><p>Catat kerja sama dengan brand dari sampel diterima sampai pembayaran selesai.</p></div>
  </section>${renderStats()}<div class="collab-home-actions"><button class="collab-primary collab-home-add" type="button" data-action="add">${collabIcon("add")} Tambah Kerjasama</button><button class="collab-secondary collab-home-invoice" type="button" data-action="home-invoice">${collabIcon("receipt")} Buat Invoice</button></div>`;
}

function renderStats() {
  const paid = data.collabs.filter(item => item.type === "Paid");
  const total = paid.reduce((sum, item) => sum + (Number(item.fee) || 0), 0);
  const unpaid = paid.filter(item => item.payment !== "Lunas").reduce((sum, item) => sum + (Number(item.fee) || 0), 0);
  const barter = data.collabs.filter(item => item.type === "Barter").length;
  return `<section class="collab-stats" aria-label="Ringkasan kerja sama">${[
    ["partnership", data.collabs.length, "Total kerja sama"],
    ["money", `Rp ${money(total)}`, "Nilai paid partnership"],
    ["clock", `Rp ${money(unpaid)}`, "Belum lunas"],
    ["barter", barter, "Kerja sama barter"]
  ].map(([icon,value,label]) => `<article class="collab-stat"><span class="collab-stat-icon">${collabIcon(icon)}</span><div><strong>${value}</strong><small>${label}</small></div></article>`).join("")}</section>`;
}

function renderCard(item) {
  const progress = completedCount(item);
  const delivery = [
    item.videoCount ? `${item.videoCount} Video / Reels / VT` : "",
    item.vtCount ? `${item.vtCount} VT` : "",
    item.reelsCount ? `${item.reelsCount} Reels` : "",
    item.carouselCount ? `${item.carouselCount} Carousel` : "",
    item.storyCount ? `${item.storyCount} Story` : "",
    item.feedCount ? `${item.feedCount} Feed` : ""
  ].filter(Boolean).join(" · ") || item.deliverable || "Deliverables belum ditentukan";
  return `<article class="collab-card" tabindex="0" role="button" data-action="detail" data-id="${escapeHtml(item.id)}" aria-label="Detail kerja sama ${escapeHtml(item.brand)}">
    <div class="collab-card-top">${item.brandLogo?.data ? `<img class="collab-brand-avatar" src="${escapeHtml(item.brandLogo.data)}" alt="">` : `<span class="collab-brand-avatar" aria-hidden="true">${escapeHtml((item.brand || "?").trim().slice(0,1).toUpperCase())}</span>`}<div class="collab-card-brand"><strong>${escapeHtml(item.brand || "Brand tanpa nama")}</strong><small>${escapeHtml(item.serviceType)} · ${escapeHtml(item.type || "Paid")}</small></div><span class="collab-status ${isComplete(item) ? "done" : isWaitingPayment(item) ? "waiting" : "running"}">${escapeHtml(displayStatus(item))}</span></div>
    <div class="collab-card-facts"><span>${collabIcon("calendar")} Sampel: ${formatDate(item.sampleReceived)}</span><span>${collabIcon("box")} ${item.productQuantity} barang</span><span>${collabIcon("money")} ${escapeHtml(item.payment || "Belum ditagih")}</span><span>${collabIcon("receipt")} ${escapeHtml(delivery)}</span></div>
    <div class="collab-card-progress"><span>Checklist</span><b>${progress}/${CHECKLIST_ITEMS.length}</b><span class="collab-progress-track"><i style="width:${progress / CHECKLIST_ITEMS.length * 100}%"></i></span><span class="collab-card-open">${collabIcon("arrow")}</span></div>
  </article>`;
}

function renderDetail(item) {
  const invoice = getInvoice(item.id);
  const platforms = item.platforms.join(", ") || "Belum dipilih";
  const rows = [
    ["Brand", item.brand || "Brand tanpa nama"],
    ["Kategori brand", item.brandCategory || "Belum dicatat"],
    ["Kontak PIC", item.pic || "Belum dicatat"],
    ["Tanggal sampel diterima", formatDate(item.sampleReceived)],
    ["Tanggal penawaran", formatDate(item.offerDate)],
    ["Jumlah barang / sampel", `${item.productQuantity} pcs`],
    ["Jenis kerja sama", `${item.type === "Barter" ? "Barter" : "Paid"} · ${item.serviceType}`],
    ["Platform", platforms],
    ["Jumlah Video / Reels / VT", `${item.videoCount || item.vtCount + item.reelsCount}`],
    ["Jumlah Carousel", `${item.carouselCount}`],
    ["Jumlah Story", `${item.storyCount}`],
    ["Jumlah Feed", `${item.feedCount}`],
    ["Fee / nilai barter", item.type === "Barter" ? `Barter · Rp ${money(item.barterValue || 0)}${item.product ? ` · ${item.product}` : ""}` : `Rp ${money(item.fee)}`],
    ["Status pembayaran", item.type === "Paid" ? item.payment : "Tidak berlaku · barter"],
    ["Deadline", formatDate(item.deadline)],
    ["YC (Yellow Card)", item.ycEnabled ? "Aktif" : "Tidak aktif"],
    ["Link produk", item.productUrl || "Belum ditambahkan"],
    ["BC (Boosted Code)", item.bcEnabled ? item.boostedCode || "Aktif" : "Tidak aktif"],
    ["PK (Product Knowledge)", item.productKnowledge || "Belum ditambahkan"],
    ["Dokumen PK", item.pkDocument?.name || "Belum dilampirkan"],
    ["MoU", item.mouDocument?.name || "Belum dilampirkan"],
    ["Link konten / brief", item.contentUrl || "Belum ditambahkan"]
  ];
  const documents = [["Dokumen PK",item.pkDocument],["MoU",item.mouDocument]].filter(([,file]) => file?.data);
  return `<section class="collab-heading collab-subheading"><div><button class="collab-back" type="button" data-action="list">${collabIcon("back")} Kembali ke list</button><span class="collab-eyebrow">PARTNERSHIP MANAGER</span><h1>Detail Collaboration</h1><p>${escapeHtml(item.brand)} · ${escapeHtml(displayStatus(item))} · ${escapeHtml(item.serviceType)}</p></div><div class="collab-detail-actions"><button class="collab-secondary" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">${collabIcon("edit")} Edit</button><button class="collab-primary" type="button" data-action="invoice" data-id="${escapeHtml(item.id)}">${collabIcon("receipt")}${invoice ? "Lihat / Edit Invoice" : "Buat Invoice"}</button><button class="collab-delete" type="button" data-action="delete" data-id="${escapeHtml(item.id)}">${collabIcon("trash")} Hapus</button></div></section>
  <section class="collab-detail-grid"><article class="collab-panel"><div class="collab-panel-head"><div><h2>Informasi Kerja Sama</h2><p>Brand, sampel, deliverables, dan pembayaran.</p></div><span class="collab-status ${isComplete(item) ? "done" : isWaitingPayment(item) ? "waiting" : "running"}">${escapeHtml(displayStatus(item))}</span></div><dl class="collab-detail-facts">${rows.map(([label,value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>${documents.length ? `<div class="collab-brief"><b>Dokumen pendukung</b><p>${documents.map(([label,file]) => `<a href="${escapeHtml(file.data)}" download="${escapeHtml(file.name)}">${escapeHtml(label)} · ${escapeHtml(file.name)}</a>`).join("<br>")}</p></div>` : ""}${item.sow ? `<div class="collab-brief"><b>SOW</b><p>${escapeHtml(item.sow)}</p></div>` : ""}${item.brief ? `<div class="collab-brief"><b>Brief dari brand</b><p>${escapeHtml(item.brief)}</p></div>` : ""}${item.direction ? `<div class="collab-brief"><b>Arahan khusus</b><p>${escapeHtml(item.direction)}</p></div>` : ""}${item.notes ? `<div class="collab-brief"><b>Catatan tambahan</b><p>${escapeHtml(item.notes)}</p></div>` : ""}</article>
  <article class="collab-panel"><div class="collab-panel-head"><div><h2>Progress Kerja Sama</h2><p>${completedCount(item)} dari ${CHECKLIST_ITEMS.length} langkah selesai.</p></div></div><label class="collab-inline-payment">Status penerimaan sampel<select data-sample-received="${escapeHtml(item.id)}"><option value="no" ${item.checklist[0] ? "" : "selected"}>Belum diterima</option><option value="yes" ${item.checklist[0] ? "selected" : ""}>Sudah diterima</option></select></label><ol class="collab-checklist">${CHECKLIST_ITEMS.slice(1).map((label,index) => { const checkIndex = index + 1; return `<li><label><input type="checkbox" data-check="${checkIndex}" data-id="${escapeHtml(item.id)}" ${item.checklist[checkIndex] ? "checked" : ""}><span>${label}</span></label></li>`; }).join("")}</ol><label class="collab-inline-payment">Status pembayaran<select data-payment="${escapeHtml(item.id)}" ${item.type === "Barter" ? "disabled" : ""}>${["Belum ditagih","Menunggu Pembayaran","Menunggu DP","DP diterima","Menunggu pelunasan","Lunas"].map(status => `<option ${item.payment === status ? "selected" : ""}>${status}</option>`).join("")}</select></label></article></section>`;
}

function renderInvoicePicker() {
  return `<section class="collab-heading collab-subheading"><div><button class="collab-back" type="button" data-action="home">${collabIcon("back")} Kembali ke Home</button><span class="collab-eyebrow">INVOICE KERJA SAMA</span><h1>Buat Invoice</h1><p>Pilih kerja sama yang akan dibuatkan invoicenya.</p></div></section><section class="collab-panel collab-invoice-picker"><div class="collab-panel-head"><div><h2>Pilih Kerja Sama</h2><p>Invoice akan terhubung dengan brand yang dipilih.</p></div></div><div class="collab-invoice-picker-list">${data.collabs.map(item => `<article class="collab-invoice-picker-item"><div><strong>${escapeHtml(item.brand || "Brand tanpa nama")}</strong><small>${escapeHtml(item.serviceType || item.deliverable || "Layanan belum ditentukan")} · ${escapeHtml(item.type || "Paid")}</small></div><button class="collab-primary" type="button" data-action="select-invoice" data-id="${escapeHtml(item.id)}">${collabIcon("receipt")}${getInvoice(item.id) ? "Lihat / Edit Invoice" : "Buat Invoice"}</button></article>`).join("") || '<div class="collab-empty"><b>Belum ada kerja sama</b>Tambahkan kerja sama terlebih dahulu sebelum membuat invoice.</div>'}</div></section>`;
}

function nextInvoiceNumber() {
  const prefix = `INV-${localDateKey().slice(0,7).replace("-","")}-`;
  const sequence = data.invoices.reduce((max, invoice) => {
    const match = String(invoice.number || "").match(new RegExp(`^${prefix}(\\d+)$`));
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0) + 1;
  return `${prefix}${String(sequence).padStart(3,"0")}`;
}

function deliverySummary(item) {
  const items = [
    item.videoCount ? `${item.videoCount} Video / Reels / VT` : "",
    item.vtCount ? `${item.vtCount} Video VT` : "",
    item.reelsCount ? `${item.reelsCount} Reels` : "",
    item.carouselCount ? `${item.carouselCount} Carousel` : "",
    item.storyCount ? `${item.storyCount} Story` : "",
    item.feedCount ? `${item.feedCount} Feed` : ""
  ].filter(Boolean);
  return items.length ? items.join(" + ") : item.deliverable || item.serviceType || "Layanan konten";
}

function invoiceDescription(item) {
  const deliverables = deliverySummary(item);
  return item.serviceType && item.serviceType !== deliverables
    ? `${item.serviceType} · ${deliverables}`
    : item.serviceType || "Kerja sama konten";
}

function invoiceLineItems(invoice, item) {
  const categories = [
    ["video", Number(item.videoCount) || (Number(item.vtCount) || 0) + (Number(item.reelsCount) || 0), "Video / Reels / VT"],
    ["carousel", Number(item.carouselCount) || 0, "Carousel"],
    ["story", Number(item.storyCount) || 0, "Story"],
    ["feed", Number(item.feedCount) || 0, "Feed"]
  ].filter(([, quantity]) => quantity > 0);
  const packages = Array.isArray(invoice.packages) ? invoice.packages : [];
  if (!categories.length && !packages.length) {
    return [{
      kind: "package",
      key: "package",
      label: invoice.description || deliverySummary(item),
      quantity: Math.max(1, Number(invoice.quantity) || 1),
      unitPrice: Math.max(0, Number(invoice.unitPrice) || 0)
    }];
  }
  const categoryRates = invoice.categoryRates || {};
  const legacyTotal = Math.max(0, Number(invoice.quantity) || 1) * Math.max(0, Number(invoice.unitPrice) || 0);
  const totalQuantity = categories.reduce((sum, [, quantity]) => sum + quantity, 0);
  const legacyRate = totalQuantity ? Math.round(legacyTotal / totalQuantity) : 0;
  const categoryLines = categories.map(([key, quantity, label]) => ({
    kind: "category",
    key,
    label,
    quantity,
    unitPrice: Math.max(0, Number(categoryRates[key] ?? invoice[`rate_${key}`] ?? legacyRate) || 0)
  }));
  const packageLines = packages.map((entry, index) => ({
    kind: "custom",
    key: `custom-${index}`,
    label: entry.label || `Paket ${index + 1}`,
    quantity: Math.max(1, Number(entry.quantity) || 1),
    unitPrice: Math.max(0, Number(entry.unitPrice) || 0)
  }));
  return [...categoryLines, ...packageLines];
}

function invoiceLineTotal(line) {
  return line.quantity * line.unitPrice;
}

function invoiceSubtotal(invoice, item) {
  return invoiceLineItems(invoice, item).reduce((sum, line) => sum + invoiceLineTotal(line), 0);
}

function invoiceValues(item) {
  const saved = getInvoice(item.id);
  return saved ? {
    ...saved,
    senderName: saved.senderName || "CREATOR WORKSPACE",
    signatureMode: saved.signatureMode || "text",
    signatureText: saved.signatureText || "",
    signatureImage: saved.signatureImage || ""
  } : {
    collabId: item.id,
    senderName: "CREATOR WORKSPACE",
    signatureMode: "text",
    signatureText: "",
    signatureImage: "",
    number: nextInvoiceNumber(),
    recipient: item.brand,
    invoiceDate: localDateKey(),
    dueDate: item.deadline || "",
    description: invoiceDescription(item),
    quantity: 1,
    unitPrice: Number(item.fee) || 0,
    notes: item.paymentNotes || "",
    payment: item.payment || "Belum ditagih"
  };
}

function renderInvoice(item) {
  const invoice = invoiceDraft?.collabId === String(item.id)
    ? {
      ...invoiceDraft,
      senderName: invoiceDraft.senderName || "CREATOR WORKSPACE",
      signatureMode: invoiceDraft.signatureMode || "text",
      signatureText: invoiceDraft.signatureText || "",
      signatureImage: invoiceDraft.signatureImage || "",
      packages: invoiceDraft.packages || []
    }
    : invoiceValues(item);
  const lines = invoiceLineItems(invoice, item);
  const subtotal = lines.reduce((sum, line) => sum + invoiceLineTotal(line), 0);
  return `<section class="collab-heading collab-subheading"><div><button class="collab-back" type="button" data-action="detail" data-id="${escapeHtml(item.id)}">${collabIcon("back")} Kembali ke detail</button><span class="collab-eyebrow">INVOICE KERJA SAMA</span><h1>Buat Invoice</h1><p>Invoice terhubung langsung dengan kerja sama ${escapeHtml(item.brand)}.</p></div><span class="collab-status ${item.payment === "Lunas" ? "done" : "waiting"}">${escapeHtml(item.payment)}</span></section>
  <form id="invoiceForm" data-collab-id="${escapeHtml(item.id)}"><section class="collab-panel invoice-panel"><div class="collab-panel-head"><div><h2>Data Invoice</h2><p>Informasi penerima, tanggal, dan nomor invoice otomatis.</p></div></div><div class="invoice-fields">
    <label class="wide">Nama creator / agency<input name="senderName" required maxlength="100" value="${escapeHtml(invoice.senderName)}" placeholder="Nama pribadi atau nama agency"></label>
    <label>Kepada (Brand)<input name="recipient" required maxlength="120" value="${escapeHtml(invoice.recipient)}"></label>
    <label>Nomor invoice<input name="number" required maxlength="40" value="${escapeHtml(invoice.number)}"></label>
    <label>Tanggal invoice<input name="invoiceDate" type="date" required value="${escapeHtml(invoice.invoiceDate)}"></label>
    <label>Tanggal jatuh tempo<input name="dueDate" type="date" required value="${escapeHtml(invoice.dueDate)}"></label>
    <label class="wide">Nama paket / layanan<input name="description" required maxlength="220" value="${escapeHtml(invoice.description)}"></label>
    <div class="invoice-category-pricing wide"><table class="invoice-line-table"><thead><tr><th>Kategori / Paket</th><th>Jumlah</th><th>Harga Satuan</th><th>Total</th></tr></thead><tbody>${lines.map(line => `<tr data-invoice-line="${escapeHtml(line.key)}"><td>${line.kind === "custom" ? `<input class="invoice-package-name" type="text" maxlength="120" value="${escapeHtml(line.label)}" data-package-field="label" data-package-index="${line.key.slice(7)}" aria-label="Nama paket tambahan">` : escapeHtml(line.label)}</td><td>${line.kind === "custom" ? `<input class="invoice-package-quantity" type="number" min="1" step="1" value="${line.quantity}" data-package-field="quantity" data-package-index="${line.key.slice(7)}" aria-label="Jumlah paket">` : money(line.quantity)}</td><td><label class="invoice-rate-field"><span class="sr-only">Harga satuan ${escapeHtml(line.label)}</span><input type="number" min="0" max="1000000000" step="1000" name="${line.kind === "custom" ? `packageRate_${line.key.slice(7)}` : `rate_${escapeHtml(line.key)}`}" ${line.kind === "custom" ? `data-package-field="unitPrice" data-package-index="${line.key.slice(7)}"` : `data-invoice-rate="${escapeHtml(line.key)}" data-quantity="${line.quantity}"`} value="${line.unitPrice}" aria-label="Harga satuan ${escapeHtml(line.label)}"></label></td><td><span data-line-total="${escapeHtml(line.key)}">Rp ${money(invoiceLineTotal(line))}</span>${line.kind === "custom" ? `<button class="invoice-package-remove" type="button" data-action="invoice-remove-package" data-package-index="${line.key.slice(7)}" aria-label="Hapus ${escapeHtml(line.label)}">×</button>` : ""}</td></tr>`).join("")}</tbody></table><button class="collab-secondary invoice-add-package" type="button" data-action="invoice-add-package">${collabIcon("add")} Tambah Paketan</button></div>
    <label>Status pembayaran<select name="payment">${["Belum ditagih","Menunggu Pembayaran","Menunggu DP","DP diterima","Menunggu pelunasan","Lunas"].map(status => `<option ${invoice.payment === status ? "selected" : ""}>${status}</option>`).join("")}</select></label>
    <label class="wide">Catatan pembayaran<textarea name="notes" rows="3" maxlength="500">${escapeHtml(invoice.notes)}</textarea></label>
    <fieldset class="invoice-signature-fields wide"><legend>Tanda tangan digital <small>(opsional)</small></legend><label>Jenis tanda tangan<select name="signatureMode"><option value="text" ${invoice.signatureMode === "text" ? "selected" : ""}>Teks huruf sambung</option><option value="image" ${invoice.signatureMode === "image" ? "selected" : ""}>Foto tanda tangan</option></select></label><label class="invoice-signature-text" ${invoice.signatureMode === "image" ? "hidden" : ""}>Nama untuk tanda tangan<input name="signatureText" maxlength="100" value="${escapeHtml(invoice.signatureText)}" placeholder="Ketik nama yang akan ditampilkan"></label><label class="invoice-signature-upload" ${invoice.signatureMode !== "image" ? "hidden" : ""}>Unggah foto tanda tangan<input name="signatureFile" type="file" accept="image/png,image/jpeg,image/webp"><small>PNG, JPG, atau WEBP maksimal 500 KB.</small></label><div class="invoice-signature-preview" data-signature-preview>${invoice.signatureMode === "image" && invoice.signatureImage ? `<img src="${escapeHtml(invoice.signatureImage)}" alt="Preview tanda tangan">` : invoice.signatureMode === "text" && invoice.signatureText ? `<span>${escapeHtml(invoice.signatureText)}</span>` : '<small>Preview tanda tangan akan tampil di sini.</small>'}</div></fieldset>
  </div><div class="invoice-totals"><div><span>Subtotal</span><b id="invoiceSubtotal">Rp ${money(subtotal)}</b></div><div><span>Total pembayaran</span><b id="invoiceTotal">Rp ${money(subtotal)}</b></div></div></section>
  <div class="invoice-actions"><button class="collab-secondary" type="button" data-action="preview-invoice">${collabIcon("receipt")} Preview Invoice</button><button class="collab-primary" type="submit">${collabIcon("check")} Simpan Invoice</button><button class="collab-primary" type="button" data-action="pdf">${collabIcon("download")} Buat PDF</button></div><div id="invoicePreview" class="invoice-preview-wrap" ${invoicePreviewVisible ? "" : "hidden"}></div></form>`;
}

function updateEditorSummary() {
  const form = app.querySelector("#collabForm");
  const summary = form?.querySelector("#collabSummary");
  if (!form || !summary) return;
  const get = name => form.elements[name]?.value?.trim() || "";
  const platforms = [...form.querySelectorAll('[name="platform"]:checked')].map(input => input.value);
  const content = [
    ["Video / Reels / VT", get("videoCount")],
    ["Feed / Single Post", get("feedCount")],
    ["Carousel", get("carouselCount")],
    ["Story", get("storyCount")]
  ].filter(([,count]) => Number(count) > 0).map(([label,count]) => `${label} × ${count}`);
  const type = form.elements.type?.value || "Paid";
  const typeValue = type === "Barter"
    ? `Barter · Rp ${money(get("barterValue"))}${get("product") ? ` · ${get("product")}` : ""}`
    : `Paid · Rp ${money(get("fee"))}`;
  const rows = [
    ["Brand", get("brand") || "Belum diisi"],
    ["Platform", platforms.join(", ") || "Belum dipilih"],
    ["Konten", content.join(" · ") || "Belum ditentukan"],
    ["Jenis layanan", get("serviceType") || deliverySummary(Object.fromEntries(new FormData(form).entries()))],
    ["Kerja sama", typeValue],
    ["Tanggal sampel", formatDate(get("sampleReceived"))],
    ["Deadline", formatDate(get("deadline"))],
    ["Brief", get("brief") || "Belum diisi"]
  ];
  summary.innerHTML = rows.map(([label,value]) => `<div class="collab-summary-row"><small>${escapeHtml(label)}</small><b>${escapeHtml(value)}</b></div>`).join("");
  const serviceCount = form.elements.serviceType.value.length;
  const counter = form.querySelector("[data-char-count]");
  if (counter) counter.textContent = `${serviceCount} / 100`;
}

function setEditorStep(step) {
  const form = app.querySelector("#collabForm");
  if (!form) return;
  editorStep = Math.max(1, Math.min(4, Number(step) || 1));
  form.querySelectorAll(".collab-wizard-panel").forEach(panel => {
    panel.hidden = Number(panel.dataset.step) !== editorStep;
  });
  form.querySelectorAll(".collab-wizard-step").forEach(button => {
    const number = Number(button.dataset.wizardStep);
    const active = number === editorStep;
    button.classList.toggle("active", active);
    button.classList.toggle("complete", number < editorStep);
    button.setAttribute("aria-current", active ? "step" : "false");
    const badge = button.querySelector("span");
    if (badge) badge.innerHTML = number < editorStep ? collabIcon("check") : String(number);
  });
  form.querySelector(".collab-wizard-back").hidden = editorStep === 1;
  form.querySelector(".collab-wizard-next").hidden = editorStep === 4;
  form.querySelector(".collab-wizard-submit").hidden = editorStep !== 4;
  updateEditorSummary();
}

function validateEditorStep(step) {
  const panel = app.querySelector(`.collab-wizard-panel[data-step="${step}"]`);
  const invalid = [...(panel?.querySelectorAll(":invalid") || [])].find(input => !input.disabled);
  if (!invalid) return true;
  invalid.reportValidity();
  invalid.focus();
  return false;
}

function captureEditorDraft(form) {
  const values = Object.fromEntries(new FormData(form).entries());
  values.platforms = [...form.querySelectorAll('[name="platform"]:checked')].map(input => input.value);
  values.ycEnabled = form.elements.ycEnabled.checked;
  values.bcEnabled = form.elements.bcEnabled.checked;
  for (const field of ["videoCount","carouselCount","storyCount","feedCount","productQuantity","fee","barterValue"]) {
    values[field] = Number(values[field]) || 0;
  }
  for (const field of ["brandLogoFile","pkDocumentFile","mouDocumentFile"]) delete values[field];
  return values;
}

function saveEditorDraft() {
  const form = app.querySelector("#collabForm");
  if (!form) return;
  editorDraft = captureEditorDraft(form);
  window.creatorCloud.saveDocument("collaborationDrafts", "current", editorDraft);
  showToast("Draft kerja sama tersimpan.");
}

function renderEditor(item = {}) {
  const value = (key, fallback = "") => escapeHtml(item[key] ?? fallback);
  const checked = key => item[key] ? "checked" : "";
  const options = (values, selected) => values.map(option => `<option value="${escapeHtml(option)}" ${selected === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("");
  const platformOptions = ["Instagram", "TikTok", "YouTube", "Facebook"];
  const categoryOptions = ["Beauty & Skincare", "Fashion", "Food & Beverage", "Lifestyle", "Technology", "Travel", "Home & Living", "Lainnya"];
  const logo = item.brandLogo?.data ? `<img src="${item.brandLogo.data}" alt="Logo ${value("brand", "brand")}" data-logo-preview>` : `<span data-logo-placeholder>Logo brand</span>`;
  const attachment = (key, label) => item[key]?.name
    ? `<small class="collab-upload-current" data-current-upload="${key}">File tersimpan: ${escapeHtml(item[key].name)}</small>`
    : `<small class="collab-upload-current" data-current-upload="${key}" hidden></small>`;
  const countField = (name, label, icon, description) => `<div class="collab-count-option"><input class="collab-count-check" type="checkbox" data-count-toggle="${name}" aria-label="Pilih ${label}" ${Number(item[name]) > 0 ? "checked" : ""}><span class="collab-count-icon">${collabIcon(icon)}</span><span class="collab-count-label"><b>${label}</b><small>${description}</small></span><div class="collab-count-stepper"><button type="button" data-stepper="${name}" data-delta="-1" aria-label="Kurangi ${label}">−</button><input name="${name}" type="number" min="0" step="1" value="${value(name, 0)}" aria-label="Jumlah ${label}"><button type="button" data-stepper="${name}" data-delta="1" aria-label="Tambah ${label}">＋</button></div></div>`;
  const sectionHeader = (icon, title, description) => `<header><span class="collab-section-icon">${collabIcon(icon)}</span><div><h2>${title}</h2><p>${description}</p></div></header>`;
  return `<section class="collab-heading collab-editor-heading"><div><h1>${item.id ? "Edit Kerja Sama" : "Tambah Kerja Sama"}</h1><p>Lengkapi detail kerja sama brand atau campaign.</p></div></section>
  <form id="collabForm" class="collab-editor-form collab-wizard" novalidate>
    <input type="hidden" name="id" value="${value("id")}">
    <nav class="collab-wizard-progress" aria-label="Langkah formulir">
      ${[["Platform & Konten","platform"],["Detail Kerja Sama","terms"],["Timeline & Brief","brief"],["Ringkasan","summary"]].map(([label,key],index)=>`<button type="button" class="collab-wizard-step ${editorStep===index+1?"active":""}" data-wizard-step="${index+1}" aria-current="${editorStep===index+1?"step":"false"}"><span>${editorStep>index+1?collabIcon("check"):index+1}</span><small>${label}</small></button>`).join("")}
    </nav>
    <section class="collab-wizard-panel" data-step="1">
      <article class="collab-editor-section" id="platform-content">${sectionHeader("platform","Platform Konten","Pilih platform tempat kamu akan mempublikasikan konten.")}
        <fieldset class="collab-choice-field"><legend class="sr-only">Platform konten</legend><div class="collab-platform-grid">${platformOptions.map(platform => `<label><input type="checkbox" name="platform" value="${platform}" ${item.platforms?.includes(platform) ? "checked" : ""}><span><i>${collabPlatformIcon(platform)}</i>${platform}</span></label>`).join("")}</div></fieldset>
      </article>
      <article class="collab-editor-section" id="content-types">${sectionHeader("platform","Jenis Konten & Jumlah","Tentukan jenis konten yang akan dibuat beserta jumlahnya.")}
        <fieldset class="collab-choice-field"><legend class="sr-only">Jenis konten dan jumlah</legend><div class="collab-count-grid">
          ${countField("videoCount","Video / Reels / VT","platform","Video pendek (Reels, TikTok, atau Video)")}
          ${countField("feedCount","Feed / Single Post","image","Postingan foto atau single post")}
          ${countField("carouselCount","Carousel","layers","Postingan bergambar beberapa slide")}
          ${countField("storyCount","Story","clock","Konten story (foto atau video)")}
        </div></fieldset>
      </article>
      <article class="collab-editor-section collab-service-section"><label class="collab-service-label" for="collabService"><span><i>${collabIcon("terms")}</i><span><b>Jenis Layanan</b> <small>(Opsional)</small><em>Tulis jenis layanan secara spesifik (akan muncul di ringkasan kerja sama).</em></span></span><span class="collab-service-input"><input id="collabService" name="serviceType" maxlength="100" value="${value("serviceType")}" placeholder="Contoh: Video Review, Product Mention, Unboxing, dll."><small data-char-count>0 / 100</small></span></label></article>
    </section>
    <section class="collab-wizard-panel" data-step="2" hidden>
      <article class="collab-editor-section" id="brand-info">${sectionHeader("brand","Informasi Brand","Kenali brand dan orang yang menjadi kontak utama.")}
        <div class="collab-editor-grid"><label><span class="collab-field-label">Nama brand <b>*</b></span><input name="brand" required maxlength="100" value="${value("brand")}" placeholder="Contoh: Delima Beauty"></label>
        <label><span class="collab-field-label">Kategori brand</span><select name="brandCategory"><option value="">Pilih kategori</option>${options(categoryOptions, item.brandCategory)}</select></label>
        <label><span class="collab-field-label">Kontak PIC <small>(opsional)</small></span><input name="pic" maxlength="100" value="${value("pic")}" placeholder="Nama, nomor, atau email PIC"></label>
        <label><span class="collab-field-label">Logo brand <small>(opsional, maks. 500 KB)</small></span><input name="brandLogoFile" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <div class="collab-logo-preview">${logo}</div></div>
      </article>
      <article class="collab-editor-section" id="collab-terms">${sectionHeader("terms","Detail Kerja Sama","Tentukan bentuk kerja sama dan nilai yang disepakati.")}
        <fieldset class="collab-choice-field"><legend>Jenis kerja sama <b>*</b></legend><div class="collab-choice-row"><label><input type="radio" name="type" value="Paid" ${item.type !== "Barter" ? "checked" : ""}><span>${collabIcon("paid")}<span>Paid Partnership</span></span></label><label><input type="radio" name="type" value="Barter" ${item.type === "Barter" ? "checked" : ""}><span>${collabIcon("gift")}<span>Barter Value</span></span></label></div></fieldset>
        <div class="collab-editor-grid"><label><span class="collab-field-label">Fee (Rp)</span><input name="fee" type="number" min="0" step="1000" value="${value("fee")}" placeholder="0"></label>
        <label><span class="collab-field-label">Nilai barter (Rp)</span><input name="barterValue" type="number" min="0" step="1000" value="${value("barterValue",0)}" placeholder="0"></label>
        <label><span class="collab-field-label">Produk barter <small>(opsional)</small></span><input name="product" maxlength="160" value="${value("product")}" placeholder="Nama produk / sampel"></label>
        <label><span class="collab-field-label">Jumlah barang / sampel</span><input name="productQuantity" type="number" min="0" step="1" value="${value("productQuantity",0)}"></label></div>
      </article>
    </section>
    <section class="collab-wizard-panel" data-step="3" hidden>
      <article class="collab-editor-section" id="timeline">${sectionHeader("calendar","Timeline","Atur tanggal penting kerja sama.")}
        <div class="collab-editor-grid"><label><span class="collab-field-label">Tanggal penawaran</span><input name="offerDate" type="date" value="${value("offerDate")}"></label>
        <label><span class="collab-field-label">Tanggal sampel diterima</span><input name="sampleReceived" type="date" value="${value("sampleReceived")}"></label>
        <label><span class="collab-field-label">Deadline posting</span><input name="deadline" type="date" value="${value("deadline")}"></label>
        <label><span class="collab-field-label">Status kerja sama</span><select name="status">${options(["Sampel diterima","Produksi","Menunggu Posting","Menunggu Pembayaran","Selesai","New Lead","Negotiation","Approved","Production","Published","Completed"], item.status || "Sampel diterima")}</select></label>
        <label><span class="collab-field-label">Status pembayaran</span><select name="payment">${options(["Belum ditagih","Menunggu Pembayaran","Menunggu DP","DP diterima","Menunggu pelunasan","Lunas"], item.payment || (item.type === "Barter" ? "Lunas" : "Belum ditagih"))}</select></label></div>
      </article>
      <article class="collab-editor-section" id="scope-brief">${sectionHeader("brief","Timeline & Brief","Catat deliverables, arahan, dan kebutuhan brand.")}
        <div class="collab-editor-grid"><label class="wide"><span class="collab-field-label">SOW (Scope of Work) <b>*</b></span><textarea name="sow" rows="3" required maxlength="1500" placeholder="Pekerjaan dan deliverables yang harus dilakukan">${value("sow")}</textarea></label>
        <label class="wide"><span class="collab-field-label">Brief dari brand <b>*</b></span><textarea name="brief" rows="4" required maxlength="3000" placeholder="Tujuan konten, pesan utama, dan poin yang wajib disampaikan">${value("brief")}</textarea></label>
        <label class="wide"><span class="collab-field-label">Arahan khusus pembuatan konten <small>(opsional)</small></span><textarea name="direction" rows="3" maxlength="1500" placeholder="Tone, visual, durasi, CTA, atau arahan lainnya">${value("direction")}</textarea></label>
        <label class="wide"><span class="collab-field-label">Link brief / konten <small>(opsional)</small></span><input name="contentUrl" type="url" maxlength="500" value="${value("contentUrl")}" placeholder="https://..."></label>
        <label class="wide"><span class="collab-field-label">Catatan tambahan <small>(opsional)</small></span><textarea name="notes" rows="3" maxlength="2000" placeholder="Catatan yang perlu diingat">${value("notes")}</textarea></label></div>
      </article>
      <article class="collab-editor-section" id="extra-details">${sectionHeader("details","Detail Tambahan","Kode, tautan produk, dan dokumen pendukung (opsional).")}
        <label class="collab-toggle-row"><input type="checkbox" name="ycEnabled" ${checked("ycEnabled")}><span>YC (Yellow Card)</span></label>
        <div class="collab-editor-grid"><label class="wide"><span class="collab-field-label">Link produk</span><input name="productUrl" type="url" maxlength="500" value="${value("productUrl")}" placeholder="https://..."></label></div>
        <label class="collab-toggle-row"><input type="checkbox" name="bcEnabled" ${checked("bcEnabled")}><span>BC (Boosted Code)</span></label>
        <div class="collab-editor-grid"><label class="wide"><span class="collab-field-label">Kode BC</span><input name="boostedCode" maxlength="160" value="${value("boostedCode")}" placeholder="Contoh: BRAND_CREATOR_01"></label>
        <label class="wide"><span class="collab-field-label">PK (Product Knowledge)</span><textarea name="productKnowledge" rows="2" maxlength="1500" placeholder="Catatan pengetahuan produk">${value("productKnowledge")}</textarea></label>
        <label><span class="collab-field-label">Dokumen PK <small>(PDF / gambar, maks. 750 KB)</small></span><input name="pkDocumentFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp">${attachment("pkDocument","Dokumen PK")}</label>
        <label><span class="collab-field-label">MoU / dokumen kerja sama <small>(PDF / gambar, maks. 750 KB)</small></span><input name="mouDocumentFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp">${attachment("mouDocument","MoU")}</label></div>
      </article>
    </section>
    <section class="collab-wizard-panel" data-step="4" hidden><article class="collab-editor-section">${sectionHeader("summary","Ringkasan Kerja Sama","Periksa kembali detail sebelum menyimpan.")}<div class="collab-summary" id="collabSummary"></div></article></section>
    <div class="collab-editor-actions collab-wizard-actions"><button class="collab-secondary" type="button" data-action="wizard-draft">Simpan sebagai Draft</button><span class="collab-wizard-spacer"></span><button class="collab-secondary collab-wizard-back" type="button" data-action="wizard-back">Kembali</button><button class="collab-primary collab-wizard-next" type="button" data-action="wizard-next">Lanjutkan ${collabIcon("arrow")}</button><button class="collab-primary collab-wizard-submit" type="submit">${collabIcon("check")} Simpan Kerja Sama</button></div>
  </form>`;
}

function invoiceMarkup(invoice, item) {
  const lines = invoiceLineItems(invoice, item);
  const subtotal = lines.reduce((sum, line) => sum + invoiceLineTotal(line), 0);
  const signature = invoice.signatureMode === "image" && invoice.signatureImage
    ? `<img src="${escapeHtml(invoice.signatureImage)}" alt="Tanda tangan ${escapeHtml(invoice.senderName || "")}">`
    : invoice.signatureMode === "text" && invoice.signatureText
      ? `<span>${escapeHtml(invoice.signatureText)}</span>`
      : "";
  const signatureBlock = signature
    ? `<section class="invoice-signature"><small>Hormat kami,</small><div>${signature}</div><b>${escapeHtml(invoice.senderName || "CREATOR WORKSPACE")}</b></section>`
    : "";
  return `<article class="invoice-document"><header class="invoice-document-head"><div><span>${escapeHtml(invoice.senderName || "CREATOR WORKSPACE")}</span><h2>INVOICE</h2></div><div><b>${escapeHtml(invoice.number)}</b><small>Tanggal: ${formatDate(invoice.invoiceDate)}</small><small>Jatuh tempo: ${formatDate(invoice.dueDate)}</small></div></header><section class="invoice-recipient"><small>TAGIHAN KEPADA</small><b>${escapeHtml(invoice.recipient || item.brand)}</b></section><section class="invoice-scope"><small>PAKET / LAYANAN</small><b>${escapeHtml(invoice.description || "Kerja sama konten")}</b></section><table class="invoice-line-table"><thead><tr><th>Kategori / Paket</th><th>Jumlah</th><th>Harga Satuan</th><th>Total</th></tr></thead><tbody>${lines.map(line => `<tr><td>${escapeHtml(line.label)}</td><td>${money(line.quantity)}</td><td>Rp ${money(line.unitPrice)}</td><td>Rp ${money(invoiceLineTotal(line))}</td></tr>`).join("")}</tbody></table><div class="invoice-document-total"><span>Subtotal & Total Pembayaran</span><b>Rp ${money(subtotal)}</b></div><div class="invoice-payment-note"><b>Catatan Pembayaran</b><p>${escapeHtml(invoice.notes || "Terima kasih atas kerja samanya.")}</p><small>Status pembayaran: ${escapeHtml(invoice.payment)}</small></div>${signatureBlock}</article>`;
}

function render() {
  const topBar = document.querySelector(".collab-top");
  if (topBar) topBar.hidden = view !== "home";
  const isAdding = view === "editor" && !selectedId;
  const activeTab = isAdding ? "add" : view === "home" || view === "invoice-picker" ? "home" : "show-list";
  document.querySelectorAll(".collab-bottom-tab").forEach(button => {
    const active = button.dataset.action === activeTab;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (view === "editor") {
    const item = selectedId ? getCollab(selectedId) : (editorDraft || {});
    if (selectedId && !item) { view = "list"; selectedId = null; }
    else {
      app.innerHTML = renderEditor(item || editorDraft || {});
      app.querySelector("#collabForm").addEventListener("submit", saveCollab);
      setEditorStep(editorStep);
      return;
    }
  }
  if (view === "detail") {
    const item = getCollab(selectedId);
    if (!item) { view = "list"; selectedId = null; }
    else { app.innerHTML = renderDetail(item); return; }
  }
  if (view === "invoice") {
    const item = getCollab(selectedId);
    if (!item) { view = "list"; selectedId = null; }
    else {
      app.innerHTML = renderInvoice(item);
      document.getElementById("invoiceForm").addEventListener("submit", saveInvoice);
      updateInvoicePreview();
      return;
    }
  }
  if (view === "invoice-picker") {
    app.innerHTML = renderInvoicePicker();
    return;
  }
  app.innerHTML = view === "home" ? renderHome() : renderList();
}

function openEditor(item = {}) {
  editorReturnView = item.id ? "detail" : "list";
  selectedId = item.id || null;
  editorStep = 1;
  editorDraft = item.id ? null : {};
  if (!item.id) {
    editorDraft = window.creatorCloud.getDocument("collaborationDrafts", "current") || {};
  }
  view = "editor";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
  app.querySelector('[name="platform"]')?.focus();
}

async function saveCollab(event) {
  event.preventDefault();
  const formNode = event.currentTarget;
  const invalid = [...formNode.elements].find(control => !control.disabled && !control.checkValidity());
  if (invalid) {
    const invalidStep = Number(invalid.closest(".collab-wizard-panel")?.dataset.step) || editorStep;
    setEditorStep(invalidStep);
    invalid.focus();
    invalid.reportValidity();
    return;
  }
  const formData = new FormData(formNode);
  const values = Object.fromEntries(formData.entries());
  values.platforms = formData.getAll("platform");
  values.ycEnabled = formData.has("ycEnabled");
  values.bcEnabled = formData.has("bcEnabled");
  for (const field of ["productQuantity","videoCount","carouselCount","storyCount","feedCount","fee","barterValue"]) {
    const value = Number(values[field]) || 0;
    if (!Number.isSafeInteger(value) || value < 0) { showToast("Jumlah dan fee harus berupa angka nol atau lebih."); return; }
    values[field] = value;
  }
  if (values.type === "Paid" && formData.get("fee") === "") { setEditorStep(2); showToast("Masukkan fee untuk Paid Partnership."); formNode.elements.fee.focus(); return; }
  if (values.type === "Barter" && formData.get("barterValue") === "") { setEditorStep(2); showToast("Masukkan nilai untuk kerja sama barter."); formNode.elements.barterValue.focus(); return; }
  values.vtCount = 0;
  values.reelsCount = 0;
  values.deliverable = deliverySummary(values);
  values.serviceType = values.serviceType.trim() || values.deliverable;
  const item = values.id ? getCollab(values.id) : null;
  if (values.id && !item) { showToast("Kerja sama tidak ditemukan."); return; }
  try {
    values.brandLogo = await readUpload(formNode.elements.brandLogoFile.files[0], 500 * 1024, "Logo");
    values.pkDocument = await readUpload(formNode.elements.pkDocumentFile.files[0], 750 * 1024, "Dokumen PK");
    values.mouDocument = await readUpload(formNode.elements.mouDocumentFile.files[0], 750 * 1024, "Dokumen MoU");
  } catch (error) {
    showToast(error.message);
    return;
  }
  delete values.brandLogoFile;
  delete values.pkDocumentFile;
  delete values.mouDocumentFile;
  if (item) {
    for (const field of ["brandLogo","pkDocument","mouDocument"]) {
      if (!values[field]) values[field] = item[field] || null;
    }
    Object.assign(item, values);
    normalizeCollab(item);
    const invoice = getInvoice(item.id);
    if (invoice) {
      invoice.recipient = item.brand;
      invoice.description = invoiceDescription(item);
      invoice.quantity = 1;
      invoice.unitPrice = Number(item.fee) || 0;
      invoice.payment = item.payment;
    }
  } else {
    const created = { ...values, id: Date.now() + Math.floor(Math.random() * 1000), checklist: CHECKLIST_ITEMS.map(() => false) };
    normalizeCollab(created);
    data.collabs.unshift(created);
    selectedId = null;
  }
  if (!persist()) return;
  window.creatorCloud.deleteDocument("collaborationDrafts", "current");
  editorDraft = null;
  view = editorReturnView;
  render();
  showToast("Data kerja sama tersimpan.");
}

function readUpload(file, maxBytes, label) {
  if (!file) return Promise.resolve(null);
  if (file.size > maxBytes) return Promise.reject(new Error(`${label} terlalu besar. Batas ukuran ${Math.floor(maxBytes / 1024)} KB.`));
  const allowedTypes = ["image/png","image/jpeg","image/webp","application/pdf"];
  if (!allowedTypes.includes(file.type) || (label === "Logo" && file.type === "application/pdf")) {
    return Promise.reject(new Error(`${label}: format file tidak didukung.`));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve({ name: file.name, type: file.type, data: reader.result }));
    reader.addEventListener("error", () => reject(new Error(`${label} gagal dibaca.`)));
    reader.readAsDataURL(file);
  });
}

function updatePayment(item, status) {
  if (!["Belum ditagih","Menunggu Pembayaran","Menunggu DP","DP diterima","Menunggu pelunasan","Lunas"].includes(status)) return;
  item.payment = status;
  if (status === "Lunas") item.checklist[4] = true;
  const invoice = getInvoice(item.id);
  if (invoice) invoice.payment = status;
  if (persist()) render();
}

function captureInvoiceDraft(formNode) {
  const previous = invoiceDraft?.collabId === formNode.dataset.collabId
    ? invoiceDraft
    : getInvoice(formNode.dataset.collabId);
  const values = {
    ...Object.fromEntries(new FormData(formNode).entries()),
    collabId: formNode.dataset.collabId,
    categoryRates: {},
    packages: [],
    signatureImage: previous?.signatureImage || ""
  };
  delete values.signatureFile;
  for (const input of formNode.querySelectorAll("[data-invoice-rate]")) {
    values.categoryRates[input.dataset.invoiceRate] = Number(input.value) || 0;
  }
  values.packages = [...formNode.querySelectorAll("[data-package-field='label']")].map(labelInput => {
    const index = Number(labelInput.dataset.packageIndex);
    return {
      label: labelInput.value,
      quantity: formNode.querySelector(`[data-package-field="quantity"][data-package-index="${index}"]`)?.value || "1",
      unitPrice: formNode.querySelector(`[data-package-field="unitPrice"][data-package-index="${index}"]`)?.value || "0"
    };
  });
  invoiceDraft = values;
  return values;
}

function updateInvoiceSignaturePreview(formNode) {
  const mode = formNode.elements.signatureMode.value;
  const textField = formNode.querySelector(".invoice-signature-text");
  const uploadField = formNode.querySelector(".invoice-signature-upload");
  const preview = formNode.querySelector("[data-signature-preview]");
  const text = formNode.elements.signatureText.value.trim();
  const image = invoiceDraft?.signatureImage || getInvoice(formNode.dataset.collabId)?.signatureImage || "";
  textField.hidden = mode !== "text";
  uploadField.hidden = mode !== "image";
  if (!preview) return;
  preview.innerHTML = mode === "image" && image
    ? `<img src="${escapeHtml(image)}" alt="Preview tanda tangan">`
    : mode === "text" && text
      ? `<span>${escapeHtml(text)}</span>`
      : "<small>Preview tanda tangan akan tampil di sini.</small>";
}

function collectInvoiceForm(formNode) {
  const values = captureInvoiceDraft(formNode);
  const item = getCollab(values.collabId);
  if (!item) { showToast("Data kerja sama untuk invoice tidak ditemukan."); return null; }
  for (const input of formNode.querySelectorAll("[data-invoice-rate]")) {
    const rate = Number(input.value);
    if (!Number.isSafeInteger(rate) || rate < 0 || rate > 1000000000) {
      showToast("Harga satuan tiap kategori harus berupa angka bulat nol atau lebih.");
      return null;
    }
  }
  values.packages = values.packages.map(entry => ({
    label: entry.label.trim(),
    quantity: Number(entry.quantity),
    unitPrice: Number(entry.unitPrice)
  }));
  if (values.packages.some(entry => !entry.label || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1
      || !Number.isSafeInteger(entry.unitPrice) || entry.unitPrice < 0 || entry.unitPrice > 1000000000)) {
    showToast("Lengkapi nama paket, jumlah minimal 1, dan harga satuan yang valid.");
    return null;
  }
  const lines = invoiceLineItems(values, item);
  values.quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  values.total = lines.reduce((sum, line) => sum + invoiceLineTotal(line), 0);
  if (!Number.isSafeInteger(values.quantity) || !Number.isSafeInteger(values.total)) {
    showToast("Jumlah atau total tagihan melebihi batas angka yang didukung.");
    return null;
  }
  values.unitPrice = values.quantity ? Math.round(values.total / values.quantity) : 0;
  return values;
}

function saveInvoice(event) {
  event.preventDefault();
  const values = collectInvoiceForm(event.currentTarget);
  if (!values) return;
  const item = getCollab(values.collabId);
  if (!item) { showToast("Data kerja sama untuk invoice tidak ditemukan."); return; }
  const invoice = getInvoice(item.id);
  if (invoice) Object.assign(invoice, values);
  else data.invoices.push({ id: Date.now() + Math.floor(Math.random() * 1000), ...values });
  item.fee = values.total;
  item.payment = values.payment;
  item.paymentNotes = values.notes;
  if (values.payment === "Lunas") item.checklist[4] = true;
  if (!persist()) return;
  showToast("Invoice dan status pembayaran tersimpan.");
  render();
}

function updateInvoiceTotals(formNode) {
  const rateInputs = [
    ...formNode.querySelectorAll("[data-invoice-rate]"),
    ...formNode.querySelectorAll("[data-package-field='unitPrice']")
  ];
  const total = rateInputs.reduce((sum, input) => {
    const rate = Math.max(0, Number(input.value) || 0);
    const index = input.dataset.packageIndex;
    const quantityInput = index == null
      ? null
      : formNode.querySelector(`[data-package-field="quantity"][data-package-index="${index}"]`);
    const quantity = quantityInput ? Math.max(1, Number(quantityInput.value) || 1) : Number(input.dataset.quantity) || 0;
    const key = index == null ? input.dataset.invoiceRate : `custom-${index}`;
    const lineTotal = rate * quantity;
    const lineTotalNode = formNode.querySelector(`[data-line-total="${key}"]`);
    if (lineTotalNode) lineTotalNode.textContent = `Rp ${money(lineTotal)}`;
    return sum + lineTotal;
  }, 0);
  const subtotalNode = document.getElementById("invoiceSubtotal");
  const totalNode = document.getElementById("invoiceTotal");
  if (subtotalNode) subtotalNode.textContent = `Rp ${money(total)}`;
  if (totalNode) totalNode.textContent = `Rp ${money(total)}`;
  if (invoicePreviewVisible) updateInvoicePreview();
}

function currentInvoice() {
  const formNode = document.getElementById("invoiceForm");
  return formNode ? collectInvoiceForm(formNode) : null;
}

function updateInvoicePreview() {
  const wrapper = document.getElementById("invoicePreview");
  const formNode = document.getElementById("invoiceForm");
  if (!wrapper || !formNode || !invoicePreviewVisible) return;
  const invoice = currentInvoice();
  const item = getCollab(formNode.dataset.collabId);
  if (invoice && item) wrapper.innerHTML = invoiceMarkup(invoice, item);
}

function openInvoicePdf() {
  const invoice = currentInvoice();
  const item = getCollab(selectedId);
  if (!invoice || !item) return;
  const printWindow = window.open("", "_blank");
  if (!printWindow) { showToast("Izinkan pop-up browser untuk membuat PDF."); return; }
  const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map(link => `<link rel="stylesheet" href="${escapeHtml(link.href)}">`)
    .join("");
  printWindow.onload = async () => {
    await printWindow.document.fonts.ready;
    await Promise.all([...printWindow.document.images].map(image => image.decode()));
    printWindow.focus();
    printWindow.print();
  };
  printWindow.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(invoice.number)} — Invoice</title>${stylesheets}<style>.invoice-print-body{margin:0;min-width:0;background:#fff;color:#173b5b;font-family:var(--sans)}.invoice-print-body .invoice-document{width:100%;max-width:none;margin:0}@page{size:A4;margin:12mm}@media print{html,body{margin:0!important;background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.invoice-print-body .invoice-document{break-inside:avoid}}</style></head><body class="invoice-print-body">${invoiceMarkup(invoice, item)}</body></html>`);
  printWindow.document.close();
}

app.addEventListener("click", event => {
  const invoicePackageAction = event.target.closest("[data-action='invoice-add-package'],[data-action='invoice-remove-package']");
  if (invoicePackageAction) {
    const formNode = document.getElementById("invoiceForm");
    if (!formNode) return;
    const invoice = captureInvoiceDraft(formNode);
    if (!Array.isArray(invoice.packages)) invoice.packages = [];
    if (invoicePackageAction.dataset.action === "invoice-add-package") {
      invoice.packages.push({ label: `Paket ${invoice.packages.length + 1}`, quantity: "1", unitPrice: "0" });
    } else {
      invoice.packages.splice(Number(invoicePackageAction.dataset.packageIndex), 1);
    }
    render();
    return;
  }
  const stepper = event.target.closest("[data-stepper]");
  if (stepper) {
    const form = app.querySelector("#collabForm");
    const input = form?.elements[stepper.dataset.stepper];
    if (!input) return;
    const checkbox = form.querySelector(`[data-count-toggle="${stepper.dataset.stepper}"]`);
    input.value = String(Math.max(0, (Number(input.value) || 0) + Number(stepper.dataset.delta)));
    if (checkbox) checkbox.checked = Number(input.value) > 0;
    updateEditorSummary();
    return;
  }
  const button = event.target.closest("[data-action],[data-filter],[data-wizard-step]");
  if (!button) return;
  if (button.dataset.wizardStep) { setEditorStep(button.dataset.wizardStep); return; }
  if (button.dataset.filter) { listFilter = button.dataset.filter; view = "list"; render(); return; }
  const action = button.dataset.action;
  const item = getCollab(button.dataset.id || selectedId);
  if (action === "wizard-next") {
    if (!validateEditorStep(editorStep)) return;
    setEditorStep(editorStep + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (action === "wizard-back") {
    setEditorStep(editorStep - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (action === "wizard-draft") { saveEditorDraft(); return; }
  if (action === "add") openEditor();
  if (action === "home-invoice") { view = "invoice-picker"; selectedId = null; render(); return; }
  if (action === "home") { view = "home"; selectedId = null; render(); return; }
  if (action === "select-invoice" && item) { selectedId = item.id; view = "invoice"; invoicePreviewVisible = false; invoiceDraft = null; render(); return; }
  if (action === "show-list") {
    if (view !== "list") { view = "list"; selectedId = null; render(); }
    document.getElementById("collabList")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (action === "cancel-editor") {
    view = editorReturnView;
    render();
  }
  if (action === "detail" && item) { selectedId = item.id; view = "detail"; render(); }
  if (action === "list") { view = "list"; render(); }
  if (action === "edit" && item) openEditor(item);
  if (action === "invoice" && item) { selectedId = item.id; view = "invoice"; invoicePreviewVisible = false; invoiceDraft = null; render(); }
  if (action === "delete" && item && window.confirm(`Hapus kerja sama dan invoice dengan ${item.brand}?`)) {
    data.collabs = data.collabs.filter(entry => entry !== item);
    data.invoices = data.invoices.filter(invoice => String(invoice.collabId) !== String(item.id));
    selectedId = null;
    view = "list";
    if (persist()) render();
  }
  if (action === "preview-invoice") { invoicePreviewVisible = !invoicePreviewVisible; render(); }
  if (action === "pdf") openInvoicePdf();
});

document.querySelector(".collab-bottom-nav").addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "add") openEditor();
  if (button.dataset.action === "home" || button.dataset.action === "show-list") {
    view = button.dataset.action === "home" ? "home" : "list";
    selectedId = null;
    render();
    if (view === "list") {
    document.getElementById("collabList")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
});

app.addEventListener("keydown", event => {
  const card = event.target.closest(".collab-card");
  if (card && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    selectedId = card.dataset.id;
    view = "detail";
    render();
  }
});

app.addEventListener("input", event => {
  if (event.target.form === app.querySelector("#collabForm")) {
    if (event.target.matches('input[type="number"][name$="Count"]')) {
      const checkbox = app.querySelector(`[data-count-toggle="${event.target.name}"]`);
      if (checkbox) checkbox.checked = Number(event.target.value) > 0;
    }
    updateEditorSummary();
  }
  if (event.target.dataset.action === "search") {
    const cursor = event.target.selectionStart;
    searchQuery = event.target.value;
    render();
    const input = app.querySelector('[data-action="search"]');
    input.focus();
    input.setSelectionRange(cursor, cursor);
  }
  if (event.target.form === document.getElementById("invoiceForm")) {
    captureInvoiceDraft(event.target.form);
    if (event.target.name === "signatureText") updateInvoiceSignaturePreview(event.target.form);
    updateInvoiceTotals(event.target.form);
  }
});

app.addEventListener("change", event => {
  if (event.target.form === document.getElementById("invoiceForm")) {
    const formNode = event.target.form;
    if (event.target.name === "signatureMode") {
      captureInvoiceDraft(formNode);
      updateInvoiceSignaturePreview(formNode);
    }
    if (event.target.name === "signatureFile" && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.size > 500 * 1024 || !["image/png","image/jpeg","image/webp"].includes(file.type)) {
        event.target.value = "";
        showToast("Tanda tangan harus berupa PNG, JPG, atau WEBP maksimal 500 KB.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        captureInvoiceDraft(formNode).signatureImage = reader.result;
        updateInvoiceSignaturePreview(formNode);
        updateInvoicePreview();
      });
      reader.addEventListener("error", () => showToast("Foto tanda tangan gagal dibaca."));
      reader.readAsDataURL(file);
    }
  }
  if (event.target.matches('[data-count-toggle]')) {
    const count = app.querySelector(`[name="${event.target.dataset.countToggle}"]`);
    if (!event.target.checked) count.value = "0";
    else if (Number(count.value) < 1) count.value = "1";
  }
  if (event.target.form === app.querySelector("#collabForm")) updateEditorSummary();
  if (event.target.name === "brandLogoFile" && event.target.files[0]) {
    const file = event.target.files[0];
    if (file.size > 500 * 1024 || !["image/png","image/jpeg","image/webp"].includes(file.type)) {
      showToast("Logo harus berupa PNG, JPG, atau WEBP maksimal 500 KB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const preview = app.querySelector(".collab-logo-preview");
      preview.innerHTML = `<img src="${reader.result}" alt="Preview logo brand" data-logo-preview>`;
    });
    reader.addEventListener("error", () => showToast("Logo gagal dibaca."));
    reader.readAsDataURL(file);
  }
  for (const [field, label] of [["pkDocumentFile","Dokumen PK"],["mouDocumentFile","Dokumen MoU"]]) {
    if (event.target.name !== field || !event.target.files[0]) continue;
    const file = event.target.files[0];
    if (file.size > 750 * 1024 || !["application/pdf","image/png","image/jpeg","image/webp"].includes(file.type)) {
      showToast(`${label} harus berupa PDF atau gambar maksimal 750 KB.`);
      event.target.value = "";
      continue;
    }
    const current = app.querySelector(`[data-current-upload="${field === "pkDocumentFile" ? "pkDocument" : "mouDocument"}"]`);
    current.textContent = `File dipilih: ${file.name}`;
    current.hidden = false;
  }
  if (event.target.dataset.check != null) {
    const item = getCollab(event.target.dataset.id);
    const index = Number(event.target.dataset.check);
    if (!item || index < 0 || index >= CHECKLIST_ITEMS.length) return;
    item.checklist[index] = event.target.checked;
    if (index === 4 && event.target.checked && item.type === "Paid" && item.payment !== "Lunas") item.payment = "Lunas";
    const invoice = getInvoice(item.id);
    if (invoice) invoice.payment = item.payment;
    if (persist()) render();
  }
  if (event.target.dataset.sampleReceived) {
    const item = getCollab(event.target.dataset.sampleReceived);
    if (!item) return;
    const received = event.target.value === "yes";
    item.checklist[0] = received;
    item.sampleReceived = received ? item.sampleReceived || localDateKey() : "";
    if (persist()) render();
  }
  if (event.target.dataset.payment) {
    const item = getCollab(event.target.dataset.payment);
    if (item) updatePayment(item, event.target.value);
  }
});

render();

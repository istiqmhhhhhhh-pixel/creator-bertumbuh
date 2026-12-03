const services = [
  ["feed", "Feed / Single Post", "Konten satu gambar"],
  ["carousel", "Carousel", "Maksimal 10 slide"],
  ["reels", "Reels / Video", "Video hingga 60 detik"],
  ["story1", "Story 1 Frame", "Satu frame"],
  ["story3", "Story 3 Frame", "Tiga frame"],
  ["live", "Live", "Sesi live hingga 60 menit"],
  ["bundle", "Paket Bundling", "Paket kerja sama khusus"]
];
const iconPaths = {
  feed: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 15 11 12l2 2 2-2 3 3"/><circle cx="9" cy="9" r="1"/>',
  carousel: '<rect x="7" y="4" width="13" height="15" rx="2"/><path d="M4 8v11a2 2 0 0 0 2 2h10"/>',
  reels: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3zM8 5l3 4m3-4 3 4"/>',
  story1: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  story3: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 8 8"/>',
  live: '<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13m13-13a9 9 0 0 1 0 13"/>',
  bundle: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.7 7.5 4.4 7.5-4.4M12 12v8.5"/>',
  sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/>',
  audience: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1a5.5 5.5 0 0 1 11 0v1z"/><path d="M16 5.5a3 3 0 0 1 0 5.8m1 2.2a5 5 0 0 1 3.5 4.8V19h-4"/>',
  package: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.7 7.5 4.4 7.5-4.4M12 12v9"/>',
  terms: '<path d="M12 3 20 6v5c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.3 2.3 4.7-4.8"/>',
  note: '<path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8m-8 4h8m-8 4h5"/>',
  verified: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 9"/>'
};
function rateIcon(name, className = "rate-icon") {
  const paths = iconPaths[name];
  return paths ? `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>` : "";
}
const defaults = {
  profile: {
    name: "", username: "", bio: "", email: "", socialUrl: "", photo: "",
    instagram: 0, tiktok: 0, youtube: 0, engagement: "", demographics: "",
    terms: "", benefits: "", notes: ""
  },
  prices: Object.fromEntries(services.map(([key]) => [key, 0]))
};
const toastNode = document.getElementById("rateToast");
const rateForm = document.getElementById("rateForm");
let sharedSnapshot = null;
let workspaceData = { ...window.CREATOR_CLOUD_WORKSPACE };
const legacyPrices = Object.fromEntries(services.map(([key]) => [key, 0]));
for (const legacy of Array.isArray(workspaceData.rates) ? workspaceData.rates : []) {
  const name = String(legacy.name || "").toLowerCase();
  const key = name.includes("carousel") ? "carousel"
    : name.includes("reel") || name.includes("video") ? "reels"
      : name.includes("live") ? "live"
      : name.includes("feed") || name.includes("single") ? "feed"
        : name.includes("story") && (name.includes("3") || name.includes("tiga")) ? "story3"
          : name.includes("story") ? "story1" : null;
  if (key && !legacyPrices[key]) legacyPrices[key] = Number(legacy.price) || 0;
}
let savedData = {
  profile: { ...defaults.profile, ...(workspaceData.rateCard?.profile || {}), name: workspaceData.rateCard?.profile?.name ?? workspaceData.brand?.name ?? "" },
  prices: { ...legacyPrices, ...defaults.prices, ...(workspaceData.rateCard?.prices || {}) }
};
let pendingPhoto = savedData.profile.photo;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function formatPrice(value) {
  return Number(value) > 0 ? `Rp ${formatNumber(value)}` : "Hubungi untuk harga";
}

function safePhoto(value) {
  if (typeof value !== "string") return "";
  if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function showToast(message) {
  toastNode.textContent = message;
  toastNode.classList.add("show");
  setTimeout(() => toastNode.classList.remove("show"), 2600);
}

function persistRateCard() {
  workspaceData.rateCard = savedData;
  window.creatorCloud.mergeWorkspace({ rateCard: savedData });
  return true;
}

function activeData() {
  return sharedSnapshot || savedData;
}

function renderHome() {
  const { profile, prices } = activeData();
  const name = profile.name || workspaceData.brand?.name || "My Creator Brand";
  const photo = safePhoto(profile.photo);
  const photoNode = document.getElementById("homeProfilePhoto");
  photoNode.innerHTML = photo
    ? `<img src="${photo}" alt="Foto ${escapeHtml(name)}">`
    : escapeHtml(initials(name));
  document.getElementById("homeProfileName").textContent = name;
  document.getElementById("homeProfileBio").textContent = profile.bio || "Lengkapi profil dan deskripsi singkatmu agar brand mengenal gaya kontenmu.";
  document.getElementById("homeProfileSocials").innerHTML = `${profile.username
    ? `<span class="profile-handle">@${escapeHtml(profile.username.replace(/^@/, ""))}</span>`
    : '<span class="profile-handle">Username media sosial belum ditambahkan</span>'}
    <span class="profile-stat">IG ${formatNumber(profile.instagram)} · Reels</span>`;
  const serviceOrder = { reels: 0, carousel: 1, feed: 2 };
  const activeServices = services
    .filter(([key]) => Number(prices[key]) > 0)
    .sort(([first], [second]) => (serviceOrder[first] ?? 3) - (serviceOrder[second] ?? 3))
    .slice(0, 3);
  document.getElementById("activeRates").innerHTML = activeServices.length
    ? activeServices.map(([key, title, detail]) => `<button class="active-rate-card" type="button" data-open-preview>
        <span class="active-rate-icon">${rateIcon(key)}</span>
        <strong>${escapeHtml(title)}</strong>
        <small>${escapeHtml(detail)}</small>
        <b>${formatPrice(prices[key])}</b>
      </button>`).join("")
    : '<div class="empty-rates"><span>Belum ada harga yang diatur.</span><button type="button" id="editPricesFromHome">Lengkapi Rate Card <span aria-hidden="true">→</span></button></div>';
  document.getElementById("editPricesFromHome")?.addEventListener("click", openEditor);
  document.querySelectorAll("[data-open-preview]").forEach(card => card.addEventListener("click", openPreview));
}

function initials(name) {
  const words = String(name || "Creator").trim().split(/\s+/).slice(0, 2);
  return words.map(word => word[0] || "").join("").toUpperCase();
}

function openEditor() {
  if (sharedSnapshot) return;
  fillForm();
  renderEditorPhoto();
  setScreen("editor");
}

function avatarMarkup(profile, className) {
  const photo = safePhoto(profile.photo);
  return photo
    ? `<div class="${className}"><img src="${photo}" alt="Foto ${escapeHtml(profile.name || "kreator")}"></div>`
    : `<div class="${className}"><span class="kit-photo-placeholder">${escapeHtml(initials(profile.name))}</span></div>`;
}

function renderPrices() {
  document.getElementById("priceFields").innerHTML = services.map(([key, title, detail]) => `<label class="price-row">${rateIcon(key, "price-icon")}<span class="price-label">${title}<small>${detail}</small></span><input name="price_${key}" type="number" min="0" step="1000" inputmode="numeric" placeholder="Rp 0" aria-label="Harga ${title}"></label>`).join("");
}

function fillForm() {
  pendingPhoto = savedData.profile.photo;
  const profile = savedData.profile;
  for (const [key, value] of Object.entries(profile)) {
    const field = rateForm.elements[key];
    if (field && key !== "photo") field.value = value ?? "";
  }
  for (const [key, price] of Object.entries(savedData.prices)) {
    const field = rateForm.elements[`price_${key}`];
    if (field) field.value = price || "";
  }
}

function setScreen(screen) {
  document.querySelector(".rate-shell").classList.toggle("preview-mode", screen !== "home");
  document.getElementById("homeScreen").hidden = screen !== "home";
  document.getElementById("editorScreen").hidden = screen !== "editor";
  document.getElementById("previewScreen").hidden = screen !== "preview";
  document.querySelectorAll(".rate-home-tab").forEach(tab => {
    const active = ["homeNav", "previewHomeNav"].includes(tab.id) ? screen === "home"
      : ["openMyRateCard", "previewMyRateCardNav"].includes(tab.id) ? screen === "preview" : false;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMediaKit() {
  const { profile, prices } = activeData();
  const avatar = avatarMarkup(profile, "kit-photo");
  const userName = profile.username ? `@${escapeHtml(profile.username.replace(/^@/, ""))}` : "Content Creator";
  document.getElementById("mediaKit").innerHTML = `<header class="kit-top">
    <div class="kit-intro">${rateIcon("sparkle", "kit-flower")}<span class="kit-label">CREATOR MEDIA KIT</span><h1>Rate Card<br>Kerja Sama</h1>
      <p class="kit-name">${escapeHtml(profile.name || "Nama Kreator")} <span class="verified" aria-label="Profil kreator">${rateIcon("verified")}</span></p>
      <p class="kit-handle">${userName}</p>
      <p class="kit-bio">${escapeHtml(profile.bio || "Tambahkan deskripsi singkat tentang konten dan audiensmu.")}</p>
      ${profile.email ? `<p class="kit-contact">${escapeHtml(profile.email)}</p>` : ""}
    </div>${avatar}</header>
    <div class="kit-band">${rateIcon("audience")} Audiens &amp; Reach</div>
    <section class="kit-audience" aria-label="Data audiens">
      <div class="audience-cell"><small>Instagram</small><strong>${formatNumber(profile.instagram)}</strong><span>Followers</span></div>
      <div class="audience-cell"><small>TikTok</small><strong>${formatNumber(profile.tiktok)}</strong><span>Followers</span></div>
      <div class="audience-cell"><small>YouTube</small><strong>${formatNumber(profile.youtube)}</strong><span>Subscribers</span></div>
    </section>
    ${profile.engagement ? `<div class="kit-extra-stats"><span>Engagement rate <b>${escapeHtml(profile.engagement)}%</b></span></div>` : ""}
    ${profile.demographics ? `<p class="kit-demographics"><b>Demografi audiens:</b> ${escapeHtml(profile.demographics)}</p>` : ""}
    <div class="kit-band">${rateIcon("package")} Paket Kerja Sama</div>
    <section class="kit-price-list">${services.map(([key, title]) => `<div class="kit-price">${rateIcon(key)}<span>${title}</span><b>${formatPrice(prices[key])}</b></div>`).join("")}</section>
    <section class="kit-bottom">
      <div class="kit-info"><h3>${rateIcon("terms")}Ketentuan &amp; Fasilitas</h3>${profile.terms ? `<p>${escapeHtml(profile.terms)}</p>` : '<p>Ketentuan kerja sama dapat disesuaikan dengan kebutuhan brand.</p>'}${profile.benefits ? `<ul>${profile.benefits.split(/\n+/).filter(Boolean).map(item => `<li>${escapeHtml(item.replace(/^[-•]\s*/, ""))}</li>`).join("")}</ul>` : ""}</div>
      <div class="kit-info"><h3>${rateIcon("note")}Catatan &amp; Kontak</h3><p>${escapeHtml(profile.notes || "Harga dapat disesuaikan dengan kebutuhan brand.")}${profile.email ? `\n${escapeHtml(profile.email)}` : ""}</p></div>
    </section>
    <footer class="kit-footer"><span>${escapeHtml(profile.socialUrl || userName)}</span><span>Terima kasih atas kesempatan kolaborasinya.</span></footer>`;
}

function collectFormData() {
  const profile = {};
  for (const key of Object.keys(defaults.profile)) {
    if (key === "photo") {
      profile.photo = pendingPhoto;
    } else {
      profile[key] = rateForm.elements[key].value.trim();
    }
  }
  for (const key of ["instagram", "tiktok", "youtube"]) profile[key] = Math.max(0, Number(profile[key]) || 0);
  if (profile.engagement !== "") profile.engagement = Math.min(100, Math.max(0, Number(profile.engagement) || 0));
  const prices = Object.fromEntries(services.map(([key]) => [key, Math.max(0, Number(rateForm.elements[`price_${key}`].value) || 0)]));
  return { profile, prices };
}

function saveChanges(event) {
  event.preventDefault();
  savedData = collectFormData();
  if (!persistRateCard()) return;
  pendingPhoto = savedData.profile.photo;
  renderHome();
  showToast("Perubahan Rate Card berhasil disimpan.");
  setScreen("home");
}

async function resizePhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Pilih file gambar.");
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Foto tidak dapat dibuka. Coba file JPG, PNG, atau WebP.");
  }
  const canvas = document.createElement("canvas");
  const edge = 640;
  const scale = Math.min(edge / bitmap.width, edge / bitmap.height, 1);
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser tidak mendukung pemrosesan foto.");
  context.fillStyle = "#f3edf2";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

function renderEditorPhoto() {
  const input = document.getElementById("photoInput");
  const oldPreview = document.getElementById("photoPreview");
  if (oldPreview) oldPreview.remove();
  const photo = safePhoto(pendingPhoto);
  if (!photo) return;
  const preview = document.createElement("img");
  preview.id = "photoPreview";
  preview.src = photo;
  preview.alt = "Pratinjau foto profil";
  preview.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 8px #173b5b22";
  input.insertAdjacentElement("afterend", preview);
}

function bytesToBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToText(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}

function shareLink() {
  const snapshot = JSON.stringify(savedData);
  const link = `${location.href.split("#")[0]}#share=${bytesToBase64Url(snapshot)}`;
  if (navigator.share) {
    navigator.share({ title: "Rate Card Kreator", text: "Lihat profil dan Rate Card saya.", url: link }).catch(error => {
      if (error.name !== "AbortError") showToast("Link Rate Card gagal dibagikan.");
    });
    return;
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(link).then(() => showToast("Link Rate Card disalin. Bagikan melalui WhatsApp atau email."))
      .catch(error => {
        console.error("Gagal menyalin link Rate Card.", error);
        showToast("Link gagal disalin. Periksa izin clipboard browser.");
      });
    return;
  }
  window.prompt("Salin link Rate Card ini:", link);
}

function openPreview() {
  renderMediaKit();
  setScreen("preview");
}

function normalizePdfText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[–—]/g, "-")
    .replace(/[•·]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\xFF]/g, "")
    .trim();
}

function downloadRateCardPdf() {
  const JsPdf = window.jspdf?.jsPDF;
  if (!JsPdf) throw new Error("Komponen PDF belum berhasil dimuat.");

  const { profile, prices } = activeData();
  const pdf = new JsPdf({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const colors = {
    ink: [31, 45, 68],
    muted: [103, 119, 137],
    gold: [164, 135, 82],
    line: [226, 218, 204],
    paper: [251, 249, 245],
    white: [255, 254, 251]
  };
  let cursorY = 0;

  function drawPageHeader(firstPage = false) {
    pdf.setFillColor(...colors.paper);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");
    pdf.setDrawColor(...colors.gold);
    pdf.setLineWidth(0.7);
    pdf.line(margin, 13, margin + 16, 13);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...colors.gold);
    pdf.text(firstPage ? "CREATOR MEDIA KIT" : "CREATOR BERTUMBUH  /  RATE CARD", margin, 19);
    pdf.setDrawColor(...colors.line);
    pdf.setLineWidth(0.25);
    pdf.line(margin, 23, pageWidth - margin, 23);
    cursorY = firstPage ? 30 : 31;
  }

  function ensureSpace(height) {
    if (cursorY + height <= 275) return;
    pdf.addPage();
    drawPageHeader();
  }

  function addParagraph(value, options = {}) {
    const text = normalizePdfText(value);
    if (!text) return;
    const fontSize = options.fontSize || 9;
    const lineHeight = fontSize * 0.48;
    const width = options.width || contentWidth;
    const x = options.x || margin;
    pdf.setFont("helvetica", options.bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...(options.color || colors.muted));
    const lines = pdf.splitTextToSize(text, width);
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      pdf.text(line, x, cursorY);
      cursorY += lineHeight;
    }
    cursorY += options.gap ?? 1;
  }

  function addSection(title) {
    ensureSpace(14);
    cursorY += 5;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...colors.gold);
    pdf.text(normalizePdfText(title).toUpperCase(), margin, cursorY);
    cursorY += 3;
    pdf.setDrawColor(...colors.line);
    pdf.setLineWidth(0.25);
    pdf.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 7;
  }

  drawPageHeader(true);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(...colors.ink);
  pdf.text("RATE CARD", margin, cursorY + 1);
  pdf.setFontSize(12);
  pdf.setTextColor(...colors.gold);
  pdf.text("KERJA SAMA", margin, cursorY + 8);

  const photoX = pageWidth - margin - 36;
  const photoY = 29;
  pdf.setFillColor(243, 237, 226);
  pdf.roundedRect(photoX, photoY, 36, 43, 3, 3, "F");
  let photoAdded = false;
  if (/^data:image\/(?:jpeg|png);base64,/i.test(profile.photo || "")) {
    try {
      pdf.addImage(profile.photo, profile.photo.startsWith("data:image/png") ? "PNG" : "JPEG", photoX, photoY, 36, 43);
      photoAdded = true;
    } catch (error) {
      console.warn("Foto profil tidak dapat dimasukkan ke PDF.", error);
    }
  }
  if (!photoAdded) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);
    pdf.setTextColor(...colors.gold);
    pdf.text(normalizePdfText(initials(profile.name)), photoX + 18, photoY + 24, { align: "center" });
  }

  cursorY = 60;
  addParagraph(profile.name || "Nama Kreator", { fontSize: 15, bold: true, color: colors.ink, width: 130, gap: 1 });
  if (profile.username) addParagraph(`@${String(profile.username).replace(/^@/, "")}`, { fontSize: 9, color: colors.gold, width: 130, gap: 2 });
  if (profile.bio) addParagraph(profile.bio, { fontSize: 9, width: 130, gap: 1 });
  if (profile.email) addParagraph(profile.email, { fontSize: 8, width: 130, gap: 1 });
  cursorY = Math.max(cursorY, photoY + 47);

  addSection("Audiens & Reach");
  const audience = [
    ["INSTAGRAM", profile.instagram, "Followers"],
    ["TIKTOK", profile.tiktok, "Followers"],
    ["YOUTUBE", profile.youtube, "Subscribers"]
  ];
  const cardGap = 4;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  audience.forEach(([label, amount, unit], index) => {
    const x = margin + index * (cardWidth + cardGap);
    pdf.setFillColor(...colors.white);
    pdf.setDrawColor(...colors.line);
    pdf.roundedRect(x, cursorY - 2, cardWidth, 20, 2, 2, "FD");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(...colors.gold);
    pdf.text(label, x + 3, cursorY + 3);
    pdf.setFontSize(12);
    pdf.setTextColor(...colors.ink);
    pdf.text(formatNumber(amount), x + 3, cursorY + 10);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...colors.muted);
    pdf.text(unit, x + 3, cursorY + 15);
  });
  cursorY += 24;
  if (profile.engagement) addParagraph(`Engagement rate: ${profile.engagement}%`, { fontSize: 8, bold: true, color: colors.ink });
  if (profile.demographics) addParagraph(`Demografi audiens: ${profile.demographics}`, { fontSize: 8 });

  addSection("Paket Kerja Sama");
  services.forEach(([key, title, detail], index) => {
    ensureSpace(13);
    pdf.setFillColor(...colors.gold);
    pdf.circle(margin + 2, cursorY - 1, 1, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...colors.ink);
    pdf.text(normalizePdfText(title), margin + 7, cursorY);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...colors.muted);
    pdf.text(normalizePdfText(detail), margin + 7, cursorY + 4);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...colors.gold);
    pdf.text(normalizePdfText(formatPrice(prices[key])), pageWidth - margin, cursorY, { align: "right" });
    cursorY += 9;
    pdf.setDrawColor(...colors.line);
    pdf.setLineWidth(0.2);
    pdf.line(margin + 7, cursorY, pageWidth - margin, cursorY);
    cursorY += 3;
  });

  addSection("Ketentuan & Fasilitas");
  addParagraph(profile.terms || "Ketentuan kerja sama dapat disesuaikan dengan kebutuhan brand.", { fontSize: 8 });
  if (profile.benefits) addParagraph(profile.benefits, { fontSize: 8 });
  if (profile.notes) {
    addSection("Catatan");
    addParagraph(profile.notes, { fontSize: 8 });
  }
  if (profile.socialUrl) addParagraph(`Media sosial: ${profile.socialUrl}`, { fontSize: 8, color: colors.gold });

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(...colors.line);
    pdf.setLineWidth(0.25);
    pdf.line(margin, 283, pageWidth - margin, 283);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...colors.muted);
    pdf.text("CREATOR BERTUMBUH", margin, 289);
    pdf.text(`${page} / ${pageCount}`, pageWidth - margin, 289, { align: "right" });
  }

  const fileLabel = normalizePdfText(profile.name || "creator")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "creator";
  pdf.save(`rate-card-${fileLabel}.pdf`);
}

function handlePdfDownload() {
  try {
    downloadRateCardPdf();
    showToast("PDF berhasil diunduh. Periksa folder Unduhan perangkat.");
  } catch (error) {
    console.error("Gagal mengunduh PDF Rate Card.", error);
    showToast(error.message || "PDF Rate Card gagal diunduh.");
  }
}

function loadSharedSnapshot() {
  const match = location.hash.match(/^#share=(.+)$/);
  if (!match) return;
  try {
    const snapshot = JSON.parse(base64UrlToText(match[1]));
    if (!snapshot?.profile || !snapshot?.prices) throw new Error("Format link Rate Card tidak valid.");
    savedData = {
      profile: { ...defaults.profile, ...snapshot.profile, photo: safePhoto(snapshot.profile.photo) },
      prices: { ...defaults.prices, ...snapshot.prices }
    };
    sharedSnapshot = savedData;
    document.getElementById("editFromHome").disabled = true;
    document.getElementById("editFromHome").textContent = "Rate Card dibagikan";
    document.getElementById("previewEditBottom").hidden = true;
    setScreen("preview");
    renderMediaKit();
  } catch (error) {
    console.error("Link Rate Card tidak dapat dibuka.", error);
    showToast("Link Rate Card tidak valid atau rusak.");
  }
}

renderPrices();
fillForm();
renderEditorPhoto();
renderHome();
document.getElementById("editFromHome").addEventListener("click", openEditor);
document.getElementById("editProfileFromHome").addEventListener("click", openEditor);
document.getElementById("viewAllRates").addEventListener("click", openPreview);
document.getElementById("previewHomeNav").addEventListener("click", () => setScreen("home"));
document.getElementById("previewMyRateCardNav").addEventListener("click", openPreview);
document.getElementById("openMyRateCard").addEventListener("click", openPreview);
document.getElementById("previewEditBottom").addEventListener("click", () => {
  fillForm();
  renderEditorPhoto();
  setScreen("editor");
});
document.getElementById("downloadHomePdf").addEventListener("click", handlePdfDownload);
document.getElementById("previewDownload").addEventListener("click", handlePdfDownload);
document.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  pendingPhoto = savedData.profile.photo;
  setScreen("home");
}));
rateForm.addEventListener("submit", saveChanges);
document.getElementById("photoInput").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    pendingPhoto = await resizePhoto(file);
    renderEditorPhoto();
    showToast("Foto diperbarui. Simpan perubahan untuk menerapkan.");
  } catch (error) {
    showToast(error.message || "Foto gagal diproses.");
  } finally {
    event.target.value = "";
  }
});
loadSharedSnapshot();
if (location.hash === "#preview" && !sharedSnapshot) openPreview();

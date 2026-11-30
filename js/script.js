/* =========================================================
   Web GIS Fasilitas Kesehatan Gresik
   Leaflet.js + OpenStreetMap (tanpa backend / database)
   Fitur: marker fasilitas + polyline/polygon yang bisa
   ditambah, diubah, dan dihapus (disimpan di localStorage).
   ========================================================= */

/* ---------- 0. UTILITAS ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isMobile = () => window.matchMedia("(max-width: 800px)").matches;
const fmt = (n, d = 2) => n.toLocaleString("id-ID", { maximumFractionDigits: d });

/* ---------- 1. DATA FASILITAS ---------- */
// Catatan: koordinat bersifat perkiraan dan sebagian nama adalah data contoh.
const facilities = [
  {
    id: 1, name: "RSUD Ibnu Sina Gresik", category: "Rumah Sakit",
    address: "Jl. Dr. Wahidin Sudirohusodo, Kec. Kebomas, Gresik",
    description: "Rumah sakit umum daerah rujukan utama di Kabupaten Gresik dengan layanan IGD 24 jam, rawat inap, dan poliklinik spesialis.",
    hours: "IGD 24 jam; poliklinik 07.00 - 14.00", coords: [-7.1559, 112.6339]
  },
  {
    id: 2, name: "RS Semen Gresik", category: "Rumah Sakit",
    address: "Jl. Veteran, Kec. Gresik, Gresik",
    description: "Rumah sakit swasta dengan layanan rawat jalan, rawat inap, laboratorium, dan radiologi untuk masyarakat umum.",
    hours: "IGD 24 jam; poliklinik 08.00 - 15.00", coords: [-7.1605, 112.6410]
  },
  {
    id: 3, name: "RS Petrokimia Gresik", category: "Rumah Sakit",
    address: "Jl. Jenderal Ahmad Yani, Kec. Gresik, Gresik",
    description: "Rumah sakit dengan fasilitas rawat inap, IGD, dan poliklinik spesialis yang melayani karyawan maupun masyarakat umum.",
    hours: "IGD 24 jam; poliklinik 07.30 - 14.30", coords: [-7.1648, 112.6535]
  },
  {
    id: 4, name: "Puskesmas Kebomas", category: "Puskesmas",
    address: "Kec. Kebomas, Gresik",
    description: "Pusat kesehatan masyarakat tingkat kecamatan: pemeriksaan umum, KIA/KB, imunisasi, dan promosi kesehatan.",
    hours: "Senin - Sabtu, 07.30 - 14.00", coords: [-7.1523, 112.6290]
  },
  {
    id: 5, name: "Puskesmas Gresik", category: "Puskesmas",
    address: "Kec. Gresik, Gresik",
    description: "Melayani pemeriksaan umum, kesehatan ibu dan anak, imunisasi, gizi, serta pelayanan gigi dan mulut.",
    hours: "Senin - Sabtu, 07.30 - 14.00", coords: [-7.1568, 112.6527]
  },
  {
    id: 6, name: "Klinik Pratama Gresik Kota (data contoh)", category: "Klinik",
    address: "Pusat Kota Gresik, Kec. Gresik",
    description: "Klinik pratama untuk pemeriksaan umum, konsultasi dokter, tindakan ringan, dan layanan farmasi.",
    hours: "Setiap hari, 08.00 - 20.00", coords: [-7.1590, 112.6562]
  },
  {
    id: 7, name: "Klinik Medika Kebomas (data contoh)", category: "Klinik",
    address: "Kec. Kebomas, Gresik",
    description: "Klinik rawat jalan dengan dokter umum, dokter gigi, dan laboratorium sederhana.",
    hours: "Senin - Sabtu, 09.00 - 21.00", coords: [-7.1640, 112.6360]
  },
  {
    id: 8, name: "Puskesmas Sidayu", category: "Puskesmas",
    address: "Kec. Sidayu, Gresik (wilayah utara)",
    description: "Puskesmas yang melayani wilayah Sidayu dan sekitarnya: pengobatan umum, KIA, imunisasi, dan posyandu.",
    hours: "Senin - Sabtu, 07.30 - 14.00", coords: [-6.9900, 112.5780]
  },
  {
    id: 9, name: "Puskesmas Cerme", category: "Puskesmas",
    address: "Kec. Cerme, Gresik (wilayah selatan)",
    description: "Layanan kesehatan dasar untuk wilayah Cerme: pemeriksaan umum, kesehatan ibu dan anak, serta imunisasi.",
    hours: "Senin - Sabtu, 07.30 - 14.00", coords: [-7.2150, 112.6310]
  }
];

const CATEGORY = {
  "Rumah Sakit": { cls: "rs",     letter: "H" },
  "Klinik":      { cls: "klinik", letter: "K" },
  "Puskesmas":   { cls: "pkm",    letter: "P" }
};

/* ---------- 2. DATA BENTUK (POLYLINE & POLYGON) ---------- */
// type: "line" | "polygon"; coords: [[lat, lng], ...]
const DEFAULT_SHAPES = [
  {
    id: "d1", type: "line", name: "Jalur Gresik - Kebomas", color: "#e08a00",
    description: "Jalur penghubung RSUD Ibnu Sina, Puskesmas Gresik, dan RS Petrokimia Gresik (perkiraan).",
    coords: [
      [-7.1559, 112.6339], [-7.1575, 112.6385], [-7.1600, 112.6430],
      [-7.1585, 112.6480], [-7.1568, 112.6527], [-7.1610, 112.6545], [-7.1648, 112.6535]
    ]
  },
  {
    id: "d2", type: "polygon", name: "Area Layanan Kebomas", color: "#0f5c63",
    description: "Gambaran wilayah layanan kesehatan di sekitar Kecamatan Kebomas (ilustratif, bukan batas administratif resmi).",
    coords: [
      [-7.1480, 112.6230], [-7.1470, 112.6420], [-7.1560, 112.6460],
      [-7.1700, 112.6440], [-7.1720, 112.6300], [-7.1600, 112.6220]
    ]
  }
];

const STORAGE_KEY = "webgis-gresik-shapes-v1";

function loadShapes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return data;
    }
  } catch (err) { /* localStorage tidak tersedia: pakai data bawaan */ }
  return JSON.parse(JSON.stringify(DEFAULT_SHAPES));
}
function saveShapes() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(shapes)); }
  catch (err) { toast("Perubahan tidak dapat disimpan di browser ini."); }
}

let shapes = loadShapes();

/* ---------- 3. INISIALISASI PETA ---------- */
const map = L.map("map", { zoomControl: false, preferCanvas: true }).setView([-7.1600, 112.6400], 12);

const baseLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, crossOrigin: true,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

L.control.zoom({ position: "bottomright" }).addTo(map);
L.control.scale({ imperial: false, maxWidth: 140, position: "bottomleft" }).addTo(map);

/* ---------- 4. MARKER FASILITAS ---------- */
const markerLayer = L.layerGroup().addTo(map);
const markers = {};
let selectedId = null;

function makeIcon(category) {
  const c = CATEGORY[category];
  return L.divIcon({
    className: "",
    html: `<div class="marker-pin ${c.cls}"><span>${c.letter}</span></div>`,
    iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -34]
  });
}

function popupHTML(f) {
  const c = CATEGORY[f.category];
  return `
    <div class="popup">
      <span class="badge ${c.cls}">${f.category}</span>
      <h3>${esc(f.name)}</h3>
      <p><strong>Alamat:</strong> ${esc(f.address)}</p>
      <p>${esc(f.description)}</p>
    </div>`;
}

function addMarker(f) {
  const m = L.marker(f.coords, { icon: makeIcon(f.category), title: f.name, keyboard: true })
    .bindPopup(popupHTML(f));
  m.on("click", () => { if (!mode) selectFacility(f.id, false); });
  markers[f.id] = m;
}
facilities.forEach(addMarker);

/* ---------- 5. PANEL LOKASI ---------- */
const el = {
  list: document.getElementById("list"),
  empty: document.getElementById("empty"),
  search: document.getElementById("searchInput"),
  filters: document.getElementById("filters"),
  detail: document.getElementById("detail"),
  panel: document.getElementById("panel"),
  handle: document.getElementById("panelHandle")
};

let activeCategory = "all";
let query = "";

function visibleFacilities() {
  return facilities.filter(f =>
    (activeCategory === "all" || f.category === activeCategory) &&
    (f.name + " " + f.address).toLowerCase().includes(query)
  );
}

function render() {
  const items = visibleFacilities();

  el.list.innerHTML = "";
  items.forEach(f => {
    const c = CATEGORY[f.category];
    const li = document.createElement("li");
    if (f.id === selectedId) li.classList.add("selected");
    li.innerHTML = `
      <button type="button" data-id="${f.id}">
        <span class="pin ${c.cls}">${c.letter}</span>
        <span>
          <div class="name">${esc(f.name)}</div>
          <div class="addr">${esc(f.address)}</div>
        </span>
      </button>`;
    el.list.appendChild(li);
  });
  el.empty.hidden = items.length > 0;

  // Hanya tambah/hapus marker yang berubah, agar popup yang sedang terbuka tidak tertutup
  const keep = new Set(items.map(f => markers[f.id]));
  markerLayer.getLayers().forEach(l => { if (!keep.has(l)) markerLayer.removeLayer(l); });
  items.forEach(f => { if (!markerLayer.hasLayer(markers[f.id])) markerLayer.addLayer(markers[f.id]); });

  const count = cat => facilities.filter(f => f.category === cat).length;
  document.getElementById("count-all").textContent = facilities.length;
  document.getElementById("count-rs").textContent = count("Rumah Sakit");
  document.getElementById("count-klinik").textContent = count("Klinik");
  document.getElementById("count-pkm").textContent = count("Puskesmas");

  Object.entries(markers).forEach(([id, m]) => {
    const node = m.getElement();
    if (node) node.firstElementChild.classList.toggle("active", Number(id) === selectedId);
  });
}

function selectFacility(id, moveMap = true) {
  const f = facilities.find(x => x.id === id);
  if (!f) return;
  selectedId = id;
  switchTab("lokasi");

  const c = CATEGORY[f.category];
  const badge = document.getElementById("detailBadge");
  badge.textContent = f.category;
  badge.className = "badge " + c.cls;
  document.getElementById("detailName").textContent = f.name;
  document.getElementById("detailAddress").textContent = f.address;
  document.getElementById("detailDesc").textContent = f.description;
  document.getElementById("detailHours").textContent = f.hours;
  document.getElementById("detailCoord").textContent = f.coords[0].toFixed(5) + ", " + f.coords[1].toFixed(5);
  document.getElementById("detailRoute").href =
    `https://www.openstreetmap.org/directions?to=${f.coords[0]}%2C${f.coords[1]}`;
  el.detail.hidden = false;

  if (moveMap) {
    map.flyTo(f.coords, 15, { duration: 0.8 });
    map.once("moveend", () => markers[id].openPopup());
    if (isMobile()) setCollapsed(true);
  }
  render();
  el.detail.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function clearSelection() {
  selectedId = null;
  el.detail.hidden = true;
  map.closePopup();
  render();
}

el.list.addEventListener("click", e => {
  const btn = e.target.closest("button[data-id]");
  if (btn) selectFacility(Number(btn.dataset.id));
});

el.filters.addEventListener("click", e => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  el.filters.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  chip.classList.add("active");
  activeCategory = chip.dataset.cat;
  render();
  fitToVisible();
});

el.search.addEventListener("input", () => {
  query = el.search.value.trim().toLowerCase();
  render();
});

document.getElementById("detailClose").addEventListener("click", clearSelection);
document.getElementById("btnReset").addEventListener("click", () => { clearSelection(); fitToVisible(); });

function fitToVisible() {
  const items = visibleFacilities();
  if (!items.length) return;
  map.flyToBounds(L.latLngBounds(items.map(f => f.coords)), { paddingTopLeft: [60, 130], paddingBottomRight: [60, 70], maxZoom: 15, duration: 0.8 });
}

map.on("click", () => {
  if (mode) return;
  if (selectedId !== null) { selectedId = null; el.detail.hidden = true; render(); }
});

/* ---------- 6. TAB & PANEL (BOTTOM SHEET) ---------- */
function switchTab(name) {
  document.querySelectorAll(".tab").forEach(t => {
    const on = t.dataset.tab === name;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", String(on));
  });
  document.getElementById("tab-lokasi").hidden = name !== "lokasi";
  document.getElementById("tab-bentuk").hidden = name !== "bentuk";
  document.getElementById("tab-layout").hidden = name !== "layout";
}
document.querySelectorAll(".tab").forEach(t =>
  t.addEventListener("click", () => switchTab(t.dataset.tab)));

function setCollapsed(state) {
  el.panel.classList.toggle("collapsed", state);
  el.handle.setAttribute("aria-expanded", String(!state));
}
el.handle.addEventListener("click", () => setCollapsed(!el.panel.classList.contains("collapsed")));

/* ---------- 7. HITUNG PANJANG & LUAS ---------- */
function lengthKm(coords) {
  const R = 6371;
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const [la1, lo1] = coords[i - 1].map(x => x * Math.PI / 180);
    const [la2, lo2] = coords[i].map(x => x * Math.PI / 180);
    const a = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2;
    total += 2 * R * Math.asin(Math.sqrt(a));
  }
  return total;
}
function areaKm2(coords) {
  // Proyeksi equirectangular lokal, cukup akurat untuk area kecil
  const R = 6371;
  const lat0 = coords.reduce((s, c) => s + c[0], 0) / coords.length * Math.PI / 180;
  const pts = coords.map(([la, lo]) => [R * (lo * Math.PI / 180) * Math.cos(lat0), R * (la * Math.PI / 180)]);
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}
function measureText(s) {
  return s.type === "line"
    ? `Garis, ${s.coords.length} titik, ${fmt(lengthKm(s.coords))} km`
    : `Area, ${s.coords.length} titik, ${fmt(areaKm2(s.coords))} km\u00B2`;
}

/* ---------- 8. LAYER BENTUK ---------- */
const lineGroup = L.layerGroup().addTo(map);
const polyGroup = L.layerGroup().addTo(map);
const shapeLayers = {};
let selectedShapeId = null;

const MIN_POINTS = { line: 2, polygon: 3 };

function shapePopup(s) {
  return `
    <div class="popup">
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.description || "Tanpa deskripsi.")}</p>
      <p><strong>${measureText(s)}</strong></p>
    </div>`;
}

function buildLayer(s) {
  const sel = s.id === selectedShapeId;
  const isLine = s.type === "line";
  const layer = isLine
    ? L.polyline(s.coords, { color: s.color, weight: sel ? 7 : 5, opacity: 0.9, dashArray: "10 8", lineCap: "round" })
    : L.polygon(s.coords, { color: s.color, weight: sel ? 4 : 2, fillColor: s.color, fillOpacity: sel ? 0.28 : 0.16 });

  layer.on("click", e => {
    if (mode) return;
    L.DomEvent.stopPropagation(e);
    selectShapeInList(s.id);
    L.popup().setLatLng(e.latlng).setContent(shapePopup(s)).openOn(map);
  });
  (isLine ? lineGroup : polyGroup).addLayer(layer);
  shapeLayers[s.id] = layer;
}

function renderShapeLayers() {
  lineGroup.clearLayers();
  polyGroup.clearLayers();
  Object.keys(shapeLayers).forEach(k => delete shapeLayers[k]);
  shapes.forEach(buildLayer);
}

function renderShapeList() {
  const ul = document.getElementById("shapeList");
  ul.innerHTML = "";
  shapes.forEach(s => {
    const icon = s.type === "line"
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18 10 8l5 6 5-9"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"><path d="M5 7l9-3 5 8-4 8-10-3z"/></svg>';
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="shape-item ${s.id === selectedShapeId ? "selected" : ""}" data-id="${esc(s.id)}">
        <div class="shape-main" data-act="zoom">
          <span class="shape-chip" style="background:${esc(s.color)}">${icon}</span>
          <span>
            <div class="name">${esc(s.name)}</div>
            <div class="addr">${measureText(s)}</div>
          </span>
        </div>
        <div class="shape-btns">
          <button type="button" class="btn-sm" data-act="zoom">Lihat</button>
          <button type="button" class="btn-sm" data-act="vertex">Edit titik di peta</button>
          <button type="button" class="btn-sm" data-act="info">Ubah data</button>
          <button type="button" class="btn-sm danger" data-act="del">Hapus</button>
        </div>
      </div>`;
    ul.appendChild(li);
  });
  document.getElementById("shapeEmpty").hidden = shapes.length > 0;
}

function refreshShapes() {
  renderShapeLayers();
  renderShapeList();
  saveShapes();
}

function selectShapeInList(id) {
  selectedShapeId = id;
  switchTab("bentuk");
  renderShapeLayers();
  renderShapeList();
  const item = document.querySelector(`.shape-item[data-id="${CSS.escape(id)}"]`);
  if (item) item.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function zoomToShape(id) {
  const s = shapes.find(x => x.id === id);
  if (!s) return;
  map.flyToBounds(L.latLngBounds(s.coords), { padding: [70, 70], maxZoom: 16, duration: 0.8 });
  if (isMobile()) setCollapsed(true);
}

document.getElementById("shapeList").addEventListener("click", e => {
  const target = e.target.closest("[data-act]");
  const item = e.target.closest(".shape-item");
  if (!target || !item) return;
  const id = item.dataset.id;
  const s = shapes.find(x => x.id === id);
  if (!s) return;

  switch (target.dataset.act) {
    case "zoom":
      selectShapeInList(id);
      zoomToShape(id);
      break;
    case "vertex":
      startVertexEdit(id);
      break;
    case "info":
      selectShapeInList(id);
      openForm("edit", s);
      break;
    case "del":
      if (confirm(`Hapus "${s.name}"? Tindakan ini tidak dapat dibatalkan.`)) {
        shapes = shapes.filter(x => x.id !== id);
        if (selectedShapeId === id) selectedShapeId = null;
        map.closePopup();
        refreshShapes();
        toast("Bentuk dihapus.");
      }
      break;
  }
});

// Toggle lapisan
document.getElementById("toggleLine").addEventListener("change", e => {
  e.target.checked ? lineGroup.addTo(map) : map.removeLayer(lineGroup);
});
document.getElementById("togglePoly").addEventListener("change", e => {
  e.target.checked ? polyGroup.addTo(map) : map.removeLayer(polyGroup);
});

/* ---------- 9. FORM TAMBAH / UBAH ---------- */
const form = {
  root: document.getElementById("shapeForm"),
  title: document.getElementById("formTitle"),
  type: document.getElementById("fType"),
  name: document.getElementById("fName"),
  desc: document.getElementById("fDesc"),
  color: document.getElementById("fColor"),
  coords: document.getElementById("fCoords"),
  error: document.getElementById("fError")
};
let formState = { mode: "new", id: null };

const DEFAULT_COLOR = { line: "#e08a00", polygon: "#0f5c63" };

function coordsToText(coords) {
  return coords.map(c => c[0].toFixed(6) + ", " + c[1].toFixed(6)).join("\n");
}

function parseCoords(text) {
  const lines = text.split(/\n|;/).map(l => l.trim()).filter(Boolean);
  const coords = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[\s,]+/).filter(Boolean);
    if (parts.length !== 2) return { error: `Baris ${i + 1} tidak valid. Gunakan format: latitude, longitude.` };
    const lat = Number(parts[0]), lng = Number(parts[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { error: `Baris ${i + 1} harus berisi angka.` };
    if (lat < -90 || lat > 90) return { error: `Baris ${i + 1}: latitude harus antara -90 dan 90.` };
    if (lng < -180 || lng > 180) return { error: `Baris ${i + 1}: longitude harus antara -180 dan 180.` };
    coords.push([lat, lng]);
  }
  return { coords };
}

function openForm(kind, data = {}) {
  cancelMode();
  switchTab("bentuk");
  formState = { mode: kind, id: data.id || null };
  form.title.textContent = kind === "edit" ? "Ubah data bentuk" : "Tambah bentuk baru";
  form.type.value = data.type || "line";
  form.name.value = data.name || "";
  form.desc.value = data.description || "";
  form.color.value = data.color || DEFAULT_COLOR[form.type.value];
  form.coords.value = data.coords ? coordsToText(data.coords) : "";
  form.error.hidden = true;
  form.root.hidden = false;
  if (isMobile()) setCollapsed(false);
  form.root.scrollIntoView({ block: "nearest", behavior: "smooth" });
  form.name.focus({ preventScroll: true });
}

function closeForm() {
  form.root.hidden = true;
  formState = { mode: "new", id: null };
}

form.type.addEventListener("change", () => {
  // Ganti warna bawaan hanya saat pengguna belum mengubahnya
  if (Object.values(DEFAULT_COLOR).includes(form.color.value)) form.color.value = DEFAULT_COLOR[form.type.value];
});

form.root.addEventListener("submit", e => {
  e.preventDefault();
  const showError = msg => { form.error.textContent = msg; form.error.hidden = false; };

  const name = form.name.value.trim();
  if (!name) return showError("Nama wajib diisi.");

  const parsed = parseCoords(form.coords.value);
  if (parsed.error) return showError(parsed.error);

  let coords = parsed.coords;
  const type = form.type.value;
  // Hilangkan titik penutup yang sama dengan titik awal pada area
  if (type === "polygon" && coords.length > 1) {
    const a = coords[0], b = coords[coords.length - 1];
    if (a[0] === b[0] && a[1] === b[1]) coords = coords.slice(0, -1);
  }
  if (coords.length < MIN_POINTS[type]) {
    return showError(`${type === "line" ? "Garis" : "Area"} membutuhkan minimal ${MIN_POINTS[type]} titik.`);
  }

  const data = { type, name, description: form.desc.value.trim(), color: form.color.value, coords };

  if (formState.mode === "edit") {
    const s = shapes.find(x => x.id === formState.id);
    if (s) Object.assign(s, data);
    selectedShapeId = formState.id;
    toast("Perubahan disimpan.");
  } else {
    const id = "s" + Date.now();
    shapes.push({ id, ...data });
    selectedShapeId = id;
    toast("Bentuk baru ditambahkan.");
  }
  closeForm();
  refreshShapes();
  zoomToShape(selectedShapeId);
});

document.getElementById("fCancel").addEventListener("click", closeForm);
document.getElementById("btnManual").addEventListener("click", () => openForm("new"));
document.getElementById("btnDrawLine").addEventListener("click", () => startDraw("line"));
document.getElementById("btnDrawPoly").addEventListener("click", () => startDraw("polygon"));

/* ---------- 10. MODE GAMBAR & EDIT TITIK ---------- */
let mode = null;            // null | "draw" | "edit"
const bar = {
  root: document.getElementById("modeBar"),
  text: document.getElementById("modeText"),
  undo: document.getElementById("modeUndo"),
  done: document.getElementById("modeDone"),
  cancel: document.getElementById("modeCancel")
};

function showBar(text, withUndo) {
  bar.text.textContent = text;
  bar.undo.hidden = !withUndo;
  bar.root.hidden = false;
}

/* --- Gambar baru --- */
let draw = { type: null, points: [], preview: null, dots: null };

function startDraw(type) {
  cancelMode();
  closeForm();
  map.closePopup();
  mode = "draw";
  draw = {
    type, points: [],
    preview: type === "line"
      ? L.polyline([], { color: DEFAULT_COLOR.line, weight: 4, dashArray: "6 8" }).addTo(map)
      : L.polygon([], { color: DEFAULT_COLOR.polygon, weight: 2, fillOpacity: 0.15, dashArray: "6 6" }).addTo(map),
    dots: L.layerGroup().addTo(map)
  };
  map.doubleClickZoom.disable();
  map.getContainer().classList.add("drawing");
  if (isMobile()) setCollapsed(true);
  updateDrawBar();
}

function updateDrawBar() {
  const n = draw.points.length, need = MIN_POINTS[draw.type];
  const label = draw.type === "line" ? "garis" : "area";
  showBar(`Klik peta untuk menambah titik ${label}. Titik: ${n} (minimal ${need}).`, true);
}

map.on("click", e => {
  if (mode !== "draw") return;
  draw.points.push([e.latlng.lat, e.latlng.lng]);
  draw.preview.setLatLngs(draw.points);
  L.circleMarker(e.latlng, { radius: 5, color: "#fff", weight: 2, fillColor: "#0f5c63", fillOpacity: 1, interactive: false }).addTo(draw.dots);
  updateDrawBar();
});

function finishDraw() {
  const { type, points } = draw;
  if (points.length < MIN_POINTS[type]) {
    toast(`Tambahkan minimal ${MIN_POINTS[type]} titik dulu.`);
    return;
  }
  const kept = points.slice();
  cancelMode();
  openForm("new", { type, coords: kept });
}

/* --- Edit titik di peta --- */
let edit = { id: null, handles: null, snapshot: null };

function startVertexEdit(id) {
  cancelMode();
  closeForm();
  map.closePopup();
  const s = shapes.find(x => x.id === id);
  if (!s) return;
  mode = "edit";
  selectedShapeId = id;
  switchTab("bentuk");
  renderShapeLayers();
  renderShapeList();
  edit = { id, handles: L.layerGroup().addTo(map), snapshot: JSON.stringify(shapes) };
  zoomToShape(id);
  if (isMobile()) setCollapsed(true);
  buildHandles();
  bar.cancel.hidden = false;
  showBar("Seret titik putih untuk memindahkan. Klik titik kecil untuk menambah titik. Klik kanan atau klik ganda titik putih untuk menghapus.", false);
}

function buildHandles() {
  const s = shapes.find(x => x.id === edit.id);
  const layer = shapeLayers[edit.id];
  if (!s || !layer) return;
  edit.handles.clearLayers();
  layer.setLatLngs(s.coords);

  // Titik utama
  s.coords.forEach((c, i) => {
    const m = L.marker(c, {
      draggable: true, keyboard: false,
      icon: L.divIcon({ className: "vtx", iconSize: [18, 18] })
    }).addTo(edit.handles);

    m.on("drag", ev => {
      const p = ev.target.getLatLng();
      s.coords[i] = [p.lat, p.lng];
      layer.setLatLngs(s.coords);
    });
    m.on("dragend", buildHandles);

    const remove = ev => {
      L.DomEvent.stop(ev);
      if (s.coords.length <= MIN_POINTS[s.type]) {
        toast(`${s.type === "line" ? "Garis" : "Area"} minimal ${MIN_POINTS[s.type]} titik.`);
        return;
      }
      s.coords.splice(i, 1);
      buildHandles();
    };
    m.on("contextmenu", remove);
    m.on("dblclick", remove);
  });

  // Titik tengah untuk menambah titik baru
  const segCount = s.type === "polygon" ? s.coords.length : s.coords.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = s.coords[i], b = s.coords[(i + 1) % s.coords.length];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m = L.marker(mid, {
      keyboard: false,
      icon: L.divIcon({ className: "vtx mid", iconSize: [12, 12] })
    }).addTo(edit.handles);
    m.on("click", ev => {
      L.DomEvent.stop(ev);
      s.coords.splice(i + 1, 0, mid);
      buildHandles();
    });
  }
  renderShapeList();
}

function finishEdit() {
  cancelMode(true);
  refreshShapes();
  toast("Perubahan titik disimpan.");
}

/* --- Kontrol bersama --- */
function cancelMode(keepChanges = false) {
  if (mode === "draw") {
    map.removeLayer(draw.preview);
    map.removeLayer(draw.dots);
    map.doubleClickZoom.enable();
    map.getContainer().classList.remove("drawing");
  }
  if (mode === "edit") {
    map.removeLayer(edit.handles);
    if (!keepChanges) {
      // Batalkan: kembalikan ke kondisi sebelum edit titik
      shapes = JSON.parse(edit.snapshot);
      refreshShapes();
    }
  }
  mode = null;
  bar.root.hidden = true;
}

bar.undo.addEventListener("click", () => {
  if (mode !== "draw" || !draw.points.length) return;
  draw.points.pop();
  draw.preview.setLatLngs(draw.points);
  const layers = draw.dots.getLayers();
  if (layers.length) draw.dots.removeLayer(layers[layers.length - 1]);
  updateDrawBar();
});
bar.done.addEventListener("click", () => {
  if (mode === "draw") finishDraw();
  else if (mode === "edit") finishEdit();
});
bar.cancel.addEventListener("click", () => { cancelMode(); toast("Dibatalkan."); });

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && mode) { cancelMode(); toast("Dibatalkan."); }
});


/* ---------- 11. EKSPOR & RESET ---------- */
document.getElementById("btnExport").addEventListener("click", () => {
  const geojson = {
    type: "FeatureCollection",
    features: shapes.map(s => ({
      type: "Feature",
      properties: { name: s.name, description: s.description, color: s.color, type: s.type },
      geometry: s.type === "line"
        ? { type: "LineString", coordinates: s.coords.map(c => [c[1], c[0]]) }
        : { type: "Polygon", coordinates: [[...s.coords, s.coords[0]].map(c => [c[1], c[0]])] }
    }))
  };
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/geo+json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "garis-dan-area-gresik.geojson";
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById("btnResetShapes").addEventListener("click", () => {
  if (!confirm("Kembalikan garis dan area ke data bawaan? Perubahan Anda akan hilang.")) return;
  cancelMode(true);
  closeForm();
  shapes = JSON.parse(JSON.stringify(DEFAULT_SHAPES));
  selectedShapeId = null;
  refreshShapes();
  toast("Data bawaan dikembalikan.");
});

/* ---------- 12. TOAST ---------- */
let toastTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- 13. MULAI ---------- */
render();
renderShapeLayers();
renderShapeList();
map.fitBounds(L.latLngBounds(facilities.map(f => f.coords)), { paddingTopLeft: [60, 130], paddingBottomRight: [60, 70] });
if (isMobile()) setCollapsed(true);

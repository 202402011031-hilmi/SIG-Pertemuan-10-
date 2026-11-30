/* =========================================================
   Layout peta, CRUD marker, warna/simbol, dan ekspor JPG/PDF
   Dimuat setelah script.js (memakai variabel global miliknya).
   ========================================================= */
const $ = id => document.getElementById(id);
const FAC_KEY = "webgis-gresik-fac-v1", STYLE_KEY = "webgis-gresik-style-v1";
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast("Perubahan tidak dapat disimpan di browser ini."); } }
};

/* ---------- Warna & simbol kategori ---------- */
const BASE_COLOR = { rs: "#d6453d", klinik: "#2f6fdb", pkm: "#1f9d6b" };
const savedStyle = store.get(STYLE_KEY) || {};
function applyStyle() {
  Object.values(CATEGORY).forEach(c => {
    const s = savedStyle[c.cls] || {};
    c.color = s.color || BASE_COLOR[c.cls];
    c.letter = s.letter || c.letter;
    document.documentElement.style.setProperty("--" + c.cls, c.color);
  });
}
function restyleMarkers() {
  facilities.forEach(f => markers[f.id] && markers[f.id].setIcon(makeIcon(f.category)));
  render();
}
function buildStyleEditor() {
  $("styleRows").innerHTML = Object.entries(CATEGORY).map(([name, c]) => `
    <div class="style-row"><span>${name}</span>
      <input type="color" data-cls="${c.cls}" value="${c.color}" aria-label="Warna ${name}" />
      <input type="text" data-cls="${c.cls}" maxlength="2" value="${esc(c.letter)}" aria-label="Simbol ${name}" />
    </div>`).join("");
}
$("styleRows").addEventListener("input", e => {
  const i = e.target, c = Object.values(CATEGORY).find(x => x.cls === i.dataset.cls);
  if (!c) return;
  if (i.type === "color") c.color = i.value; else c.letter = i.value.trim().toUpperCase() || c.letter;
  savedStyle[c.cls] = { color: c.color, letter: c.letter };
  store.set(STYLE_KEY, savedStyle);
  applyStyle(); restyleMarkers();
});

/* ---------- Legenda & teks layout ---------- */
function renderLegend() {
  const n = cat => facilities.filter(f => f.category === cat).length;
  $("layLegend").innerHTML = "<h3>Legenda</h3>" +
    Object.entries(CATEGORY).map(([k, c]) =>
      `<div><i class="lg-pin" style="background:${c.color}">${esc(c.letter)}</i>${k} (${n(k)})</div>`).join("") +
    '<div><span class="swatch line"></span>Garis</div><div><span class="swatch poly"></span>Area</div>';
}
const _render = render;
render = function () { _render(); renderLegend(); };

[["inTitle", "layTitle"], ["inSub", "laySub"], ["inAuthor", "layAuthor"], ["inSource", "laySource"]].forEach(([i, o]) => {
  const sync = () => { $(o).textContent = $(i).value; };
  $(i).addEventListener("input", sync); sync();
});
function updateGeo() {
  const c = map.getCenter();
  $("layGeo").textContent = `Proyeksi Web Mercator (EPSG:3857) | Pusat ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)} | Zoom ${map.getZoom()} | ${new Date().toLocaleDateString("id-ID", { dateStyle: "long" })}`;
}
map.on("moveend zoomend", updateGeo);

/* ---------- CRUD marker lokasi ---------- */
const fc = { root: $("facForm"), name: $("fcName"), cat: $("fcCat"), addr: $("fcAddr"), desc: $("fcDesc"), hours: $("fcHours"), coord: $("fcCoord"), err: $("fcError") };
let facEditId = null;
fc.cat.innerHTML = Object.keys(CATEGORY).map(k => `<option>${k}</option>`).join("");
const saveFac = () => store.set(FAC_KEY, facilities);
function rebuildMarkers() {
  Object.keys(markers).forEach(k => delete markers[k]);
  facilities.forEach(addMarker);
  render();
}
function openFacForm(f, coords) {
  cancelMode(); switchTab("lokasi");
  facEditId = f ? f.id : null;
  $("facTitle").textContent = f ? "Ubah lokasi" : "Tambah lokasi";
  fc.name.value = f ? f.name : ""; fc.cat.value = f ? f.category : "Rumah Sakit";
  fc.addr.value = f ? f.address : ""; fc.desc.value = f ? f.description : ""; fc.hours.value = f ? f.hours : "";
  fc.coord.value = (f ? f.coords : coords).map(n => Number(n).toFixed(6)).join(", ");
  fc.err.hidden = true; fc.root.hidden = false;
  if (isMobile()) setCollapsed(false);
  fc.root.scrollIntoView({ block: "nearest", behavior: "smooth" });
  fc.name.focus({ preventScroll: true });
}
fc.root.addEventListener("submit", e => {
  e.preventDefault();
  const bad = m => { fc.err.textContent = m; fc.err.hidden = false; };
  const name = fc.name.value.trim();
  if (!name) return bad("Nama wajib diisi.");
  const p = parseCoords(fc.coord.value);
  if (p.error || p.coords.length !== 1) return bad(p.error || "Isi satu titik: latitude, longitude.");
  const data = { name, category: fc.cat.value, address: fc.addr.value.trim() || "-", description: fc.desc.value.trim() || "-", hours: fc.hours.value.trim() || "-", coords: p.coords[0] };
  let f = facilities.find(x => x.id === facEditId);
  if (f) Object.assign(f, data); else { f = { id: Date.now(), ...data }; facilities.push(f); }
  saveFac(); fc.root.hidden = true; rebuildMarkers();
  selectFacility(f.id); toast("Lokasi disimpan.");
});
$("fcCancel").addEventListener("click", () => { fc.root.hidden = true; });
$("detailEdit").addEventListener("click", () => { const f = facilities.find(x => x.id === selectedId); if (f) openFacForm(f); });
$("detailDel").addEventListener("click", () => {
  const f = facilities.find(x => x.id === selectedId);
  if (!f || !confirm(`Hapus "${f.name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
  facilities.splice(facilities.indexOf(f), 1);
  saveFac(); clearSelection(); rebuildMarkers(); toast("Lokasi dihapus.");
});

// Mode "tempatkan lokasi baru" dengan klik di peta
$("btnAddFac").addEventListener("click", () => {
  cancelMode(); mode = "place";
  map.getContainer().classList.add("drawing");
  if (isMobile()) setCollapsed(true);
  showBar("Klik peta untuk menentukan posisi lokasi baru.", false);
});
map.on("click", e => {
  if (mode !== "place") return;
  mode = null; bar.root.hidden = true; map.getContainer().classList.remove("drawing");
  openFacForm(null, [e.latlng.lat, e.latlng.lng]);
});
const _showBar = showBar;
showBar = (t, u) => { bar.done.hidden = mode === "place"; _showBar(t, u); };
const _cancel = cancelMode;
cancelMode = k => { map.getContainer().classList.remove("drawing"); _cancel(k); };

/* ---------- Ekspor JPG / PDF ---------- */
const PAGE_PX = { landscape: [1123, 794], portrait: [794, 1123] };   // A4 pada 96 dpi (A3 berproporsi sama)
const tilesReady = () => new Promise(res => setTimeout(() => {
  if (!baseLayer.isLoading()) return res();
  baseLayer.once("load", res); setTimeout(res, 10000);
}, 500));

async function capture(orient, scale) {
  if (typeof html2canvas === "undefined") throw new Error("html2canvas belum termuat. Periksa koneksi internet.");
  cancelMode(true); map.closePopup();
  const wrap = document.querySelector(".map-wrap"), c = map.getCenter(), z = map.getZoom(), [w, h] = PAGE_PX[orient];
  document.body.classList.add("exporting");
  wrap.style.width = w + "px"; wrap.style.height = h + "px";
  try {
    map.invalidateSize(false); map.setView(c, z, { animate: false });
    await tilesReady();
    return await html2canvas(wrap, { useCORS: true, scale, backgroundColor: "#ffffff", logging: false });
  } finally {
    document.body.classList.remove("exporting");
    wrap.style.width = wrap.style.height = "";
    map.invalidateSize(false); map.setView(c, z, { animate: false });
  }
}
async function runExport(fn) {
  const btns = [$("btnJpg"), $("btnPdf")];
  btns.forEach(b => b.disabled = true);
  toast("Menyiapkan ekspor, mohon tunggu...");
  try { await fn(); toast("Ekspor selesai."); }
  catch (err) { console.error(err); toast("Ekspor gagal: " + err.message); }
  finally { btns.forEach(b => b.disabled = false); }
}
$("btnJpg").addEventListener("click", () => runExport(async () => {
  const cv = await capture($("exOrient").value, 3);
  const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.95));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "peta-faskes-gresik.jpg"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}));
$("btnPdf").addEventListener("click", () => runExport(async () => {
  if (!window.jspdf) throw new Error("jsPDF belum termuat. Periksa koneksi internet.");
  const size = $("exSize").value, o = $("exOrient").value;
  const cv = await capture(o, size === "a3" ? 3 : 2);
  const pdf = new window.jspdf.jsPDF({ orientation: o, unit: "mm", format: size });
  pdf.addImage(cv.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
  pdf.setProperties({ title: $("inTitle").value, author: $("inAuthor").value });
  pdf.save(`peta-faskes-gresik-${size.toUpperCase()}-${o}.pdf`);
}));

/* ---------- Mulai ---------- */
applyStyle(); buildStyleEditor();
const savedFac = store.get(FAC_KEY);
if (Array.isArray(savedFac) && savedFac.length) facilities.splice(0, facilities.length, ...savedFac);
rebuildMarkers(); restyleMarkers(); updateGeo();

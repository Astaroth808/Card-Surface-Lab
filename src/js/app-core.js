/* ===== App core: state, history, layer helpers, preview rendering, viewport ===== */
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const APP_NAME = 'Card Surface Lab';
const FEEDBACK_EMAIL = ''; // put your support address here to prefill feedback emails
const WORK_MAX = 2000;

const S = {
  src: null, srcW: 0, srcH: 0, srcName: '', crop: 0,
  W: 0, H: 0, art: null, artData: null, lum: null, sobel: null,
  card: { w: 63.5, h: 88 }, layers: [], activeId: null, sel: new Set(), origVisible: true,
  globalColor: { ...R.colorDefaults }, step: 'mask', tool: 'wand', fxTab: 'lines', fh: { ...FH.defaults },
  view: { s: 1, tx: 0, ty: 0 }, hand: false, space: false, dirty: false, clipboard: null, selOutside: false,
  preview: null, shape: null, projName: 'Untitled project'
};
let layerSeq = 0, hueSeq = 0, verSeq = 1;
const maskIds = new WeakMap(); let maskSeq = 1;
const mid = (m) => { if (!m) return 0; let v = maskIds.get(m); if (!v) { v = maskSeq++; maskIds.set(m, v); } return v; };

/* ---------- layers ---------- */
function newLayerObj(o = {}) {
  layerSeq++;
  return Object.assign({ id: U.uid(), name: 'Layer ' + layerSeq, type: 'layer', parent: null, visible: true, locked: false, content: $('#layerContent').value || 'mask',
    mask: M.empty(S.W, S.H), art: null, hue: (hueSeq++ * 137.5) % 360, lines: { ...P.defaults }, dots: { ...R.dotDefaults }, color: { ...R.colorDefaults },
    free: { strokes: [], guides: [], patches: [], color: '#000000', opacity: 100, clip: true, flowSpacing: 0.8, flowThickness: 0.12, v: verSeq++ }, parts: null }, o);
}
function cloneLayer(l) { return { ...l, lines: { ...l.lines }, dots: { ...l.dots }, color: { ...l.color }, free: { ...l.free, strokes: l.free.strokes.slice(), guides: l.free.guides.slice(), patches: l.free.patches.slice() }, parts: l.parts ? l.parts.map(cloneLayer) : null }; }
const byId = (id) => S.layers.find(l => l.id === id);
const active = () => byId(S.activeId) || null;
const children = (g) => S.layers.filter(l => l.parent === g.id);
const isLeaf = (l) => l && l.type !== 'group';
function effVisible(l) { if (!l.visible) return false; if (l.parent) { const g = byId(l.parent); if (g && !g.visible) return false; } return true; }
function layerMask(l) {
  if (l.type === 'group') { const ch = children(l); const key = ch.map(c => mid(c.mask)).join(','); if (l._uk !== key) { l._um = M.union(ch.map(c => c.mask), S.W * S.H); l._uk = key; } return l._um; }
  return l.mask;
}
function hasTexture(l) { return (l.lines.enabled) || (l.dots.enabled) || l.free.strokes.length || l.free.guides.length || l.free.patches.length || (l.parts && l.parts.some(hasTexture)); }
/* bottom-to-top draw order */
function drawOrder() { const out = []; const tops = S.layers.filter(l => !l.parent); for (let i = tops.length - 1; i >= 0; i--) { const t = tops[i]; if (t.type === 'group') { const ch = children(t); for (let j = ch.length - 1; j >= 0; j--) out.push(ch[j]); } out.push(t); } return out; }

/* ---------- history ---------- */
const HIST = { stack: [], idx: -1, lastKey: null, lastT: 0 };
function snap() { return { layers: S.layers.map(cloneLayer), activeId: S.activeId, sel: [...S.sel], globalColor: { ...S.globalColor }, origVisible: S.origVisible }; }
function commit(label, key) {
  const now = performance.now();
  const st = Object.assign(snap(), { label, t: Date.now() });
  if (key && key === HIST.lastKey && now - HIST.lastT < 900 && HIST.idx === HIST.stack.length - 1) { HIST.stack[HIST.idx] = st; }
  else { HIST.stack.length = HIST.idx + 1; HIST.stack.push(st); if (HIST.stack.length > 60) HIST.stack.shift(); HIST.idx = HIST.stack.length - 1; }
  HIST.lastKey = key || null; HIST.lastT = now; markDirty(); refreshAll();
}
function resetHistory() { HIST.stack = [Object.assign(snap(), { label: 'Opened artwork', t: Date.now() })]; HIST.idx = 0; HIST.lastKey = null; }
function restore(st) { S.layers = st.layers.map(cloneLayer); S.activeId = st.activeId; S.sel = new Set(st.sel); S.globalColor = { ...st.globalColor }; S.origVisible = st.origVisible; S.shape = null; markDirty(); refreshAll(true); }
function undo() { if (HIST.idx > 0) { HIST.idx--; HIST.lastKey = null; restore(HIST.stack[HIST.idx]); toast('Undo'); } }
function redo() { if (HIST.idx < HIST.stack.length - 1) { HIST.idx++; HIST.lastKey = null; restore(HIST.stack[HIST.idx]); toast('Redo'); } }
function markDirty() { S.dirty = true; $('#saveDot').classList.remove('saved'); $('#saveState').textContent = '· Unsaved changes'; scheduleRecovery(); }

/* ---------- artwork ---------- */
function cropRect() { const cw = S.card.w + 2 * S.crop, ch = S.card.h + 2 * S.crop; const px = S.crop * S.srcW / cw, py = S.crop * S.srcH / ch; return [Math.round(px), Math.round(py), Math.max(1, Math.round(S.srcW - 2 * px)), Math.max(1, Math.round(S.srcH - 2 * py))]; }
function buildWork() {
  const [cx, cy, cw, ch] = cropRect(); const sc = Math.min(1, WORK_MAX / Math.max(cw, ch)); const W = Math.max(1, Math.round(cw * sc)), H = Math.max(1, Math.round(ch * sc));
  const oldW = S.W, oldH = S.H; S.W = W; S.H = H; const c = U.canvas(W, H); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(S.src, cx, cy, cw, ch, 0, 0, W, H);
  S.art = c; S.artData = g.getImageData(0, 0, W, H); S.lum = M.lum(S.artData, W, H); S.sobel = null; lumCache.clear(); artCache.clear(); fxCache.clear();
  if (oldW && (oldW !== W || oldH !== H)) { const rs = (l) => { if (l.mask) l.mask = M.resize(l.mask, oldW, oldH, W, H); if (l.art) l.art = resizeImageData(l.art, W, H); if (l.parts) l.parts.forEach(rs); }; S.layers.forEach(rs); }
  const cv = $('#cv'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
}
function resizeImageData(id, W, H) { const c = U.canvas(id.width, id.height); c.getContext('2d').putImageData(id, 0, 0); const c2 = U.canvas(W, H); const g = c2.getContext('2d'); g.drawImage(c, 0, 0, W, H); return g.getImageData(0, 0, W, H); }
function setArtwork(img, name, keepCrop) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (w * h > 50e6) { toast('That image is over 50 megapixels. Please use a smaller file.', true); return false; }
  const replacing = !!S.src; const c = U.canvas(w, h); c.getContext('2d').drawImage(img, 0, 0); S.src = c; S.srcW = w; S.srcH = h; S.srcName = name || 'artwork';
  if (!replacing && !keepCrop) S.crop = 0;
  buildWork(); $('#drop').classList.add('hide'); fitView();
  if (!replacing) { S.projName = (name || 'Untitled').replace(/\.[^.]+$/, ''); resetHistory(); }
  else commit('replace artwork');
  refreshAll(true); return true;
}
function loadImageFile(file) { return new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(url), 1000); }; im.onerror = () => rej(new Error('Could not read ' + file.name)); im.src = url; }); }
const kx = () => S.W / S.card.w, ky = () => S.H / S.card.h; // work px per mm
const sobel = () => S.sobel || (S.sobel = M.sobel(S.lum, S.W, S.H));

/* ---------- caches ---------- */
const lumCache = new Map(), artCache = new Map(), fxCache = new Map();
function lumSampler(smoothPct) {
  const r = Math.round((smoothPct || 0) / 100 * 1.2 * kx()); const key = r;
  let L = lumCache.get(key); if (!L) { L = r >= 1 ? M.blurF(M.blurF(S.lum, S.W, S.H, r), S.W, S.H, r) : S.lum; lumCache.set(key, L); }
  return R.sampler(L, S.W, S.H, S.card.w, S.card.h);
}
function globalArt() { const k = 'g' + JSON.stringify(S.globalColor); let c = artCache.get(k); if (!c) { c = U.canvas(S.W, S.H); c.getContext('2d').putImageData(R.adjust(S.artData, S.globalColor), 0, 0); artCache.set(k, c); } return c; }
function editedArt(l) {
  const k = l.id + JSON.stringify(l.color) + JSON.stringify(S.globalColor) + mid(l.mask) + (l.art ? 'a' : ''); const hit = artCache.get(l.id); if (hit && hit.k === k) return hit.c;
  let base = l.art ? R.adjust(l.art, S.globalColor) : R.adjust(S.artData, S.globalColor); base = R.adjust(base, l.color); const c = U.canvas(S.W, S.H); const g = c.getContext('2d'); g.putImageData(base, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(M.toCanvas(layerMask(l), S.W, S.H), 0, 0); artCache.set(l.id, { k, c }); return c;
}

/* ---------- effect rendering (shared by preview + export) ---------- */
/* T = {w,h,sx,sy, exp:bool, lumArr?:Float32 at w*h} */
function maskAt(l, T) { const m = layerMask(l); const mc = M.toCanvas(m, S.W, S.H); if (T.w === S.W && T.h === S.H) return mc; const c = U.canvas(T.w, T.h); const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(mc, 0, 0, T.w, T.h); return c; }
function clipTo(c, mc) { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0); g.restore(); return c; }
function drawOpts(T, fx, color) { return { sx: T.sx, sy: T.sy, color: color || fx.color, lum: lumSampler(fx.smoothing), shading: fx.shading, toneRange: fx.toneRange, Wmm: S.card.w, Hmm: S.card.h }; }
function linesCanvas(fx, T) {
  const c = U.canvas(T.w, T.h); const geo = P.generate(fx, S.card.w, S.card.h, lumSampler(fx.smoothing)); if (fx.pattern === 'interference') geo.fieldShade = fx.thickness / 2;
  R.drawGeo(c.getContext('2d'), geo, drawOpts(T, fx)); return c;
}
const flowCache = new Map();
function freeCanvas(l, T) {
  const f = l.free; if (!f.strokes.length && !f.guides.length && !f.patches.length) return null;
  const c = U.canvas(T.w, T.h); const g = c.getContext('2d'); const geo = { strokes: [], fills: [], dots: [] };
  for (const s of f.strokes) FH.strokeGeo(s, geo);
  if (f.guides.length) { const k = l.id + ':' + f.guides.map(g => g.id).join(',') + ':' + f.flowSpacing + ':' + f.flowThickness + ':' + S.card.w + 'x' + S.card.h; let fl = flowCache.get(k);
    if (!fl) { fl = FH.flowGeo(f.guides, [0, 0, S.card.w, S.card.h], f.flowSpacing, f.flowThickness, 7); flowCache.set(k, fl); if (flowCache.size > 30) flowCache.delete(flowCache.keys().next().value); } geo.strokes.push(...fl); }
  R.drawGeo(g, geo, { sx: T.sx, sy: T.sy, color: f.color, lum: null, shading: false, Wmm: S.card.w, Hmm: S.card.h });
  for (const pt of f.patches) { const pg = P.generate(pt.p, S.card.w, S.card.h, lumSampler(pt.p.smoothing)); const tmp = U.canvas(T.w, T.h); R.drawGeo(tmp.getContext('2d'), pg, drawOpts(T, pt.p, f.color));
    g.save(); g.beginPath(); for (let i = 0; i < pt.pts.length; i += 2) { const x = pt.pts[i] * T.sx, y = pt.pts[i + 1] * T.sy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.clip(); g.drawImage(tmp, 0, 0); g.restore(); }
  return c;
}
function lumAt(T) { if (T.lumArr) return T.lumArr; if (T.w === S.W && T.h === S.H) return (T.lumArr = S.lum); const c = U.canvas(T.w, T.h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(T.artCanvas || S.art, 0, 0, T.w, T.h); T.lumArr = M.lum(g.getImageData(0, 0, T.w, T.h), T.w, T.h); return T.lumArr; }
function dotsCanvas(l, T, mc) {
  const dp = l.dots; const md = mc.getContext('2d').getImageData(0, 0, T.w, T.h).data; const ma = new Uint8Array(T.w * T.h); for (let p = 0; p < ma.length; p++) ma[p] = md[p * 4 + 3];
  const bits = R.dotMap(lumAt(T), ma, T.w, T.h, T.sx, dp, 1); return R.bitsToCanvas(bits, T.w, T.h, dp.color);
}
/* returns {lines, fh, dots} canvases for one layer (parts merged for comp layers) */
function renderFx(l, T) {
  if (l.parts) { const out = { lines: null, fh: null, dots: null }; for (const p of l.parts.slice().reverse()) { const r = renderFx(p, T); for (const k of ['lines', 'fh', 'dots']) if (r[k]) { if (!out[k]) out[k] = U.canvas(T.w, T.h); const g = out[k].getContext('2d'); g.globalAlpha = 1; g.drawImage(r[k], 0, 0); } } return out; }
  const needMask = l.lines.enabled || l.dots.enabled || (l.free.clip && (l.free.strokes.length || l.free.guides.length || l.free.patches.length));
  const mc = needMask ? maskAt(l, T) : null; const out = { lines: null, fh: null, dots: null };
  if (l.lines.enabled) { out.lines = clipTo(linesCanvas(l.lines, T), mc); if (T.exp && T.crisp) R.threshold(out.lines); }
  const fc = freeCanvas(l, T); if (fc) { out.fh = l.free.clip ? clipTo(fc, mc) : fc; if (T.exp && T.crisp) R.threshold(out.fh); }
  if (l.dots.enabled) out.dots = dotsCanvas(l, T, mc);
  return out;
}
function opacityOf(l, k) { return k === 'lines' ? l.lines.opacity / 100 : k === 'dots' ? l.dots.opacity / 100 : l.free.opacity / 100; }
/* preview cache per layer */
function fxKey(l) { const part = (x) => JSON.stringify([x.lines, x.dots, x.free.v, x.free.color, x.free.clip, x.free.flowSpacing, x.free.flowThickness, mid(x.mask), x.parts ? x.parts.map(part) : 0]); return part(l) + (l.type === 'group' ? layerMask(l) && l._uk : '') + S.card.w + 'x' + S.card.h + 'W' + S.W; }
function previewFx(l) { const k = fxKey(l); const hit = fxCache.get(l.id); if (hit && hit.k === k) return hit.r; const r = renderFx(l, { w: S.W, h: S.H, sx: kx(), sy: ky(), exp: false }); fxCache.set(l.id, { k, r }); return r; }

/* ---------- preview compositing ---------- */
let rq = 0, checker = null;
function scheduleRender() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; try { renderNow(); } catch (e) { console.error(e); toast('Preview error: ' + e.message, true); } }); }
function renderNow() {
  const cv = $('#cv'); if (!S.src) return; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S.W, S.H);
  if ($('#pvBlack').checked) { g.fillStyle = '#000'; g.fillRect(0, 0, S.W, S.H); }
  else { if (!checker) { const t = U.canvas(16, 16), tg = t.getContext('2d'); tg.fillStyle = '#fff'; tg.fillRect(0, 0, 16, 16); tg.fillStyle = '#e6e6ec'; tg.fillRect(0, 0, 8, 8); tg.fillRect(8, 8, 8, 8); checker = g.createPattern(t, 'repeat'); } g.fillStyle = checker; g.fillRect(0, 0, S.W, S.H); }
  if ($('#pvOrig').checked && S.origVisible) g.drawImage(globalArt(), 0, 0);
  const order = drawOrder();
  if ($('#pvEdit').checked) for (const l of order) if (l.type !== 'group' && effVisible(l) && (l.content === 'artwork' || !R.isNeutral(l.color) || l.art)) g.drawImage(editedArt(l), 0, 0);
  for (const l of order) { if (!effVisible(l)) continue; const r = previewFx(l);
    if ($('#pvDots').checked && r.dots) { g.globalAlpha = opacityOf(l, 'dots'); g.drawImage(r.dots, 0, 0); }
    if ($('#pvLines').checked && r.lines) { g.globalAlpha = opacityOf(l, 'lines'); g.drawImage(r.lines, 0, 0); }
    if ($('#pvFh').checked && r.fh) { g.globalAlpha = opacityOf(l, 'fh'); g.drawImage(r.fh, 0, 0); }
    g.globalAlpha = 1; }
  if ($('#pvMask').checked && (S.step === 'mask')) g.drawImage(maskOverlay(), 0, 0);
  if (S.preview) g.drawImage(previewOverlay(), 0, 0);
  if (S.brushCanvas) { g.globalAlpha = 0.55; g.drawImage(S.brushCanvas, 0, 0); g.globalAlpha = 1; }
  drawOverlay();
}
let moKey = '', moCanvas = null;
function maskOverlay() {
  const key = S.layers.map(l => l.id + mid(l.mask) + l.visible + (l.id === S.activeId)).join('|') + S.W;
  if (key === moKey && moCanvas) return moCanvas; moKey = key; moCanvas = U.canvas(S.W, S.H); const id = moCanvas.getContext('2d').createImageData(S.W, S.H); const d = id.data;
  const leaves = S.layers.filter(l => l.type !== 'group' && effVisible(l) && l.id !== S.activeId);
  for (const l of leaves) { const [r, g, b] = U.hslToRgb(l.hue / 360, 0.7, 0.55); const m = l.mask; if (!m) continue; for (let p = 0; p < m.length; p++) if (m[p] >= 128) { const i = p * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 60; } }
  const a = active(); if (a) { const m = layerMask(a); const o = M.outline(m, S.W, S.H); for (let p = 0; p < m.length; p++) { const i = p * 4; if (o[p]) { const k = ((p % S.W) + ((p / S.W) | 0)) % 6 < 3; d[i] = k ? 255 : 30; d[i + 1] = k ? 255 : 30; d[i + 2] = k ? 255 : 40; d[i + 3] = 255; } else if (m[p] >= 128) { d[i] = 70; d[i + 1] = 120; d[i + 2] = 255; d[i + 3] = 95; } } }
  moCanvas.getContext('2d').putImageData(id, 0, 0); return moCanvas;
}
function previewOverlay() { if (S.preview._c) return S.preview._c; const c = M.toCanvas(S.preview.mask, S.W, S.H, [40, 110, 255, 140]); S.preview._c = c; return c; }

/* ---------- viewport ---------- */
function applyView() { const v = S.view; $('#stage').style.transform = `translate(${v.tx}px,${v.ty}px) scale(${v.s})`; $('#cv').style.imageRendering = v.s >= 2 ? 'pixelated' : 'auto'; $('#zLbl').textContent = Math.round(v.s * 100) + '%'; drawOverlay(); }
function fitView() { const vp = $('#viewport').getBoundingClientRect(); if (!S.W) return; const s = Math.min((vp.width - 60) / S.W, (vp.height - 120) / S.H); S.view.s = Math.max(0.02, s); S.view.tx = (vp.width - S.W * S.view.s) / 2; S.view.ty = (vp.height - S.H * S.view.s) / 2 - 10; applyView(); }
function zoomAt(f, sx, sy) { const v = S.view; const ns = U.clamp(v.s * f, 0.02, 32); const ix = (sx - v.tx) / v.s, iy = (sy - v.ty) / v.s; v.s = ns; v.tx = sx - ix * ns; v.ty = sy - iy * ns; applyView(); }
function toImg(e) { const r = $('#viewport').getBoundingClientRect(); return [(e.clientX - r.left - S.view.tx) / S.view.s, (e.clientY - r.top - S.view.ty) / S.view.s]; }
const toScr = (x, y) => [x * S.view.s + S.view.tx, y * S.view.s + S.view.ty];
const imgToMM = (x, y) => [x / kx(), y / ky()];
const mmToScr = (x, y) => toScr(x * kx(), y * ky());

/* ---------- toasts / busy ---------- */
function toast(msg, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), bad ? 5200 : 2200); }
function busy(on, text) { $('#busy').classList.toggle('act', !!on); if (text) $('#busyText').textContent = text; }
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

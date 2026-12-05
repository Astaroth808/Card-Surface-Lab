/* ===== Tools: mask selection tools, freehand drawing, overlay, pointer & keyboard ===== */
const ICON = {
  wand: '<path d="M4 20 15 9M14 4v3M18 6l-2 2M20 10h-3M11 5l1 2"/>', colorRange: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', tone: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 0 0 0-16z" fill="currentColor"/>',
  box: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="3.5"/>', rectangle: '<rect x="4" y="6" width="16" height="12"/>', ellipse: '<ellipse cx="12" cy="12" rx="8" ry="6"/>',
  polygon: '<path d="M5 18 8 5l11 4-3 9z"/><circle cx="5" cy="18" r="1.3"/><circle cx="8" cy="5" r="1.3"/><circle cx="19" cy="9" r="1.3"/>', lasso: '<path d="M6 16c-3-4 1-11 8-10s6 8 0 9c-3 1-6 0-6 3s2 3 3 3"/>',
  brush: '<path d="M4 20c3 0 4-2 4-4l9-9 2 2-9 9c-2 0-4 1-4 4"/>', smartBrush: '<path d="M4 20c3 0 4-2 4-4l9-9 2 2-9 9c-2 0-4 1-4 4"/><path d="M17 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>', erase: '<path d="M8 20h12M5 15l9-9 5 5-9 9H8z"/>',
  pen: '<path d="M4 20c4-1 6-6 9-9s5-5 7-7"/>', rake: '<path d="M3 8c6-3 12 3 18 0M3 12c6-3 12 3 18 0M3 16c6-3 12 3 18 0"/>', hatch: '<path d="M3 15c6-6 12-6 18 0M6 9l1 5M10 7v6M14 7v6M18 9l-1 5"/>',
  zigzag: '<path d="M3 14l3-5 3 7 3-7 3 7 3-7 3 5"/>', wave: '<path d="M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>', loops: '<path d="M3 15c2 0 3-6 5-6s1 5-1 5 0-6 4-6 2 5 0 5 1-6 5-6 2 5 3 5"/>',
  scales: '<path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M6 15a3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>', beads: '<circle cx="5" cy="14" r="1.8" fill="currentColor"/><circle cx="10" cy="11" r="1.8" fill="currentColor"/><circle cx="15" cy="10" r="1.8" fill="currentColor"/><circle cx="20" cy="11" r="1.8" fill="currentColor"/>',
  spray: '<circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="8" r="1" fill="currentColor"/><circle cx="16" cy="14" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="12" cy="18" r="1" fill="currentColor"/><circle cx="18" cy="11" r="1" fill="currentColor"/>',
  echo: '<path d="M6 12a6 6 0 1 1 12 0 6 6 0 1 1-12 0M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0"/>', spiro: '<path d="M12 4c5 0 2 8 0 8s-5-8 0-8zm8 8c0 5-8 2-8 0s8-5 8 0zm-8 8c-5 0-2-8 0-8s5 8 0 8zm-8-8c0-5 8-2 8 0s-8 5-8 0z"/>',
  flow: '<path d="M3 7c5-3 9 3 18 0M3 12c5-3 9 3 18 0M3 17c5-3 9 3 18 0" stroke-dasharray="2 2"/><path d="M17 4l4 3-4 3"/>', patch: '<path d="M5 6l12-2 3 10-9 6-6-5z"/><path d="M7 9l7-3M7 13l10-5M9 17l9-6"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v9c0 4-2 7-6 7s-5-2-7-5l-2-3a1.5 1.5 0 0 1 2.5-1.5L8 13"/>'
};
ICON.fherase = ICON.erase;
const TOOLS = [
  { id: 'wand', name: 'Magic Wand', key: 'w', label: 'Magic Wand — click a color', help: 'Click a color to select it. Adjust sensitivity only if it selects too much or too little.', opts: ['wand', 'snap0'] },
  { id: 'colorRange', name: 'Color Range', label: 'Color Range — matching colors', help: 'Click a color on the card to preview every matching pixel, then Apply.', opts: ['colorRange'] },
  { id: 'tone', name: 'Tone Mask', label: 'Tone Mask — brightness', help: 'Choose a tonal range and preview the blue mask, then Apply.', opts: ['tone'] },
  { id: 'box', name: 'Smart Box', label: 'Smart Box — subject inside a box', help: 'Drag a box around a subject. The studio separates it from the background colors at the box edge.', opts: [] },
  { id: 'rectangle', name: 'Rectangle', key: 'm', label: 'Rectangle — move four corners', help: 'Drag a rectangle, then drag any of its four corners to reshape. Enter finishes.', opts: ['shape'] },
  { id: 'ellipse', name: 'Circle / Ellipse', key: 'c', label: 'Circle / Ellipse — reshape four points', help: 'Drag an ellipse (Shift for a circle), then drag its four points to reshape. Enter finishes.', opts: ['shape'] },
  { id: 'polygon', name: 'Lasso Pen', key: 'l', label: 'Lasso Pen — editable anchors', help: 'Click to place anchors or press and drag to trace. Click the first anchor or press Enter to close; drag anchors to refine; Enter again applies.', opts: ['shape', 'snap'] },
  { id: 'lasso', name: 'Free Lasso', label: 'Free Lasso — draw freehand', help: 'Draw around an area. Releasing closes and applies the shape.', opts: [] },
  { id: 'brush', name: 'Brush', key: 'b', label: 'Brush — paint selection', help: 'Paint to add to the mask. Hold Alt/Option to paint it away. [ and ] change the size.', opts: ['brush'] },
  { id: 'smartBrush', name: 'Smart Brush', label: 'Smart Brush — similar colors', help: 'Paints only pixels similar to the color under the brush centre. Uses Color sensitivity.', opts: ['brush', 'wand'] },
  { id: 'erase', name: 'Eraser', key: 'e', label: 'Eraser — remove selection', help: 'Paint to remove from the mask.', opts: ['brush'] }
];

/* ---------- toolbar ---------- */
function buildToolbar() {
  const tb = $('#toolbar'); tb.innerHTML = ''; const svg = (k) => `<svg viewBox="0 0 24 24">${ICON[k] || ''}</svg>`;
  const showFree = S.step === 'design' && S.fxTab === 'free';
  if (S.step === 'mask') { for (const t of TOOLS) { const b = document.createElement('button'); b.innerHTML = svg(t.id); b.title = t.name + (t.key ? ` (${t.key.toUpperCase()})` : ''); b.className = S.tool === t.id && !S.hand ? 'on' : ''; b.onclick = () => setTool(t.id); tb.appendChild(b); if (t.id === 'tone' || t.id === 'lasso') tb.appendChild(Object.assign(document.createElement('span'), { className: 'tsep' })); } }
  else if (showFree) { for (const t of FH.tools) { const b = document.createElement('button'); b.innerHTML = svg(t.id === 'erase' ? 'fherase' : t.id); b.title = t.name + (t.key ? ` (${t.key})` : ''); b.className = S.fh.tool === t.id && !S.hand ? 'on' : ''; b.onclick = () => setFhTool(t.id); tb.appendChild(b); } }
  tb.classList.toggle('hide', !(S.step === 'mask' || showFree));
  $('#handBtn').classList.toggle('on', S.hand); updateCursor();
}
function setTool(id) {
  if (S.shape && S.tool !== id) finishShape();
  S.tool = id; S.hand = false; S.preview = null; if (S.step !== 'mask') setStep('mask');
  $('#toolSel').value = id; const t = TOOLS.find(x => x.id === id); $('#toolHelp').textContent = t.help;
  $$('.toolopt').forEach(e => e.classList.add('hide'));
  for (const o of t.opts) { if (o === 'snap0') continue; const el = $('#opt-' + o); if (el) el.classList.remove('hide'); }
  if (id === 'tone') updateTonePreview(); if (id === 'colorRange' && S.crRGB) updateCRPreview();
  buildToolbar(); scheduleRender();
}
function setFhTool(id) { S.fh.tool = id; S.hand = false; buildToolbar(); if (typeof buildFreePanel === 'function') buildFreePanel(); drawOverlay(); }
function updateCursor() { const vp = $('#viewport'); vp.classList.remove('pan', 'cross', 'none'); if (S.hand || S.space) vp.classList.add('pan'); else if (brushLike()) vp.classList.add('none'); else vp.classList.add('cross'); }
function brushLike() { return (S.step === 'mask' && ['brush', 'smartBrush', 'erase'].includes(S.tool)) || (S.step === 'design' && S.fxTab === 'free' && ['spray', 'erase'].includes(S.fh.tool)); }

/* ---------- applying selections ---------- */
function workingLayer(create = true) {
  let a = active(); if (a && a.type === 'layer') return a;
  if (a && (a.type === 'group' || a.parts)) { toast(a.type === 'group' ? 'Folders have no mask of their own. Choose or create a layer inside it.' : 'Merged layers keep their parts read-only. Choose another layer.', true); return null; }
  if (!create) return null; a = newLayerObj(); S.layers.unshift(a); S.activeId = a.id; S.sel = new Set([a.id]); return a;
}
function applySelection(sel, mode, label = 'selection') {
  if (!S.src) return; const L = workingLayer(); if (!L) return; if (L.locked) { toast('This layer is locked. Unlock it to edit its mask.', true); return; }
  if (S.selOutside) { sel = M.invert(sel); S.selOutside = false; $('#selOutside').checked = false; }
  L.mask = M.combine(L.mask, sel, mode); commit(label);
}
const modeOf = (e) => (e && e.altKey ? 'subtract' : 'add');
function finishShape() {
  const sh = S.shape; if (!sh) return; S.shape = null; let m = null;
  if (sh.type === 'polygon' || sh.type === 'lasso') { if (sh.pts.length >= 3) m = M.polyMask(S.W, S.H, sh.pts.flat()); }
  else if (sh.type === 'rectangle') m = M.polyMask(S.W, S.H, sh.pts.flat());
  else if (sh.type === 'ellipse') m = M.raster(S.W, S.H, g => { g.beginPath(); M.ellipsePath(g, sh.pts); g.fill(); });
  if (m) applySelection(m, sh.mode, sh.type); else drawOverlay();
}
function cancelShape() { S.shape = null; S.preview = null; S.brushCanvas = null; scheduleRender(); }
function updateTonePreview() {
  if (!S.src || S.tool !== 'tone') return; const lo = +$('#toneLo').value / 100, hi = +$('#toneHi').value / 100;
  const alpha = new Uint8Array(S.W * S.H); const d = S.artData.data; for (let p = 0; p < alpha.length; p++) alpha[p] = d[p * 4 + 3];
  S.preview = { mask: M.tone(S.lum, S.W, S.H, Math.min(lo, hi), Math.max(lo, hi), +$('#toneSm').value, $('#toneInv').checked, alpha) }; scheduleRender();
}
function updateCRPreview() { if (!S.src || !S.crRGB) return; const m = M.colorRange(S.artData, S.W, S.H, S.crRGB, +$('#crSim').value); S.preview = { mask: m }; $('#crInfo').textContent = `${(M.count(m) / m.length * 100).toFixed(1)}% of the card matches. Apply to use it.`; scheduleRender(); }

/* ---------- pointer handling ---------- */
let drag = null;
const vp = () => $('#viewport');
function scrPt(e) { const r = vp().getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function nearAnchor(pts, sx, sy, r = 9) { for (let i = 0; i < pts.length; i++) { const [x, y] = toScr(pts[i][0], pts[i][1]); if (Math.hypot(x - sx, y - sy) <= r) return i; } return -1; }
function onDown(e) {
  if (!S.src) return; vp().setPointerCapture(e.pointerId); const [sx, sy] = scrPt(e); const [ix, iy] = toImg(e);
  if (e.button === 1 || S.hand || S.space || (S.step === 'export') || (S.step === 'design' && S.fxTab !== 'free')) { drag = { type: 'pan', sx, sy, tx: S.view.tx, ty: S.view.ty }; vp().classList.add('drag'); return; }
  if (S.step === 'design') return fhDown(e, ix, iy);
  const t = S.tool; const mode = modeOf(e);
  if (t === 'wand') { const m = M.wand(S.artData, S.W, S.H, ix, iy, +$('#wandTol').value, $('#wandAll').checked); applySelection(m, mode, 'magic wand'); return; }
  if (t === 'colorRange') { const x = U.clamp(ix | 0, 0, S.W - 1), y = U.clamp(iy | 0, 0, S.H - 1); const i = (y * S.W + x) * 4, d = S.artData.data; S.crRGB = [d[i], d[i + 1], d[i + 2]]; $('#crColor').value = U.rgbToHex(...S.crRGB); updateCRPreview(); return; }
  if (t === 'tone') return;
  if (t === 'box' || t === 'lasso') { drag = { type: t, pts: [[ix, iy]], mode }; return; }
  if (t === 'rectangle' || t === 'ellipse') {
    if (S.shape && S.shape.type === t) { const k = nearAnchor(S.shape.pts, sx, sy); if (k >= 0) { drag = { type: 'anchor', k }; return; } if (inShape(S.shape, ix, iy)) { drag = { type: 'move', last: [ix, iy] }; return; } finishShape(); }
    drag = { type: 'newshape', t, a: [ix, iy], mode }; S.shape = { type: t, pts: shapePts(t, ix, iy, ix, iy), mode }; return; }
  if (t === 'polygon') {
    const sh = S.shape && S.shape.type === 'polygon' ? S.shape : null;
    if (sh && sh.closed) { const k = nearAnchor(sh.pts, sx, sy); if (k >= 0) { drag = { type: 'anchor', k }; return; } finishShape(); return; }
    let p = [ix, iy]; if ($('#snapEdge').checked) p = M.snap(sobel(), S.W, S.H, ix, iy, 5);
    if (sh && sh.pts.length >= 3 && nearAnchor([sh.pts[0]], sx, sy, 10) === 0) { sh.closed = true; drawOverlay(); return; }
    if (!sh) S.shape = { type: 'polygon', pts: [p], closed: false, mode }; else sh.pts.push(p);
    drag = { type: 'trace', last: [sx, sy] }; drawOverlay(); return; }
  if (t === 'brush' || t === 'smartBrush' || t === 'erase') {
    const tmp = new Uint8Array(S.W * S.H); S.brushCanvas = U.canvas(S.W, S.H); drag = { type: 'brush', tmp, last: [ix, iy], mode: t === 'erase' ? 'subtract' : mode };
    dab(ix, iy); scheduleRender(); return; }
}
function dab(x, y) {
  const r = +$('#brushSize').value / 2; const d = drag; let filter = null;
  if (S.tool === 'smartBrush') { const xi = U.clamp(x | 0, 0, S.W - 1), yi = U.clamp(y | 0, 0, S.H - 1); const i = (yi * S.W + xi) * 4, a = S.artData.data; const cr = a[i], cg = a[i + 1], cb = a[i + 2]; const md = M.tolToDist(+$('#wandTol').value), md2 = md * md;
    filter = (p) => { const q = p * 4; const dr = a[q] - cr, dg = a[q + 1] - cg, db = a[q + 2] - cb; return dr * dr + dg * dg + db * db <= md2; }; }
  M.stampCircle(d.tmp, S.W, S.H, x, y, r, 255, filter);
  const x0 = Math.max(0, Math.floor(x - r)), y0 = Math.max(0, Math.floor(y - r)), w = Math.min(S.W, Math.ceil(x + r) + 1) - x0, h = Math.min(S.H, Math.ceil(y + r) + 1) - y0; if (w <= 0 || h <= 0) return;
  const g = S.brushCanvas.getContext('2d'); const id = g.createImageData(w, h); const col = d.mode === 'subtract' ? [255, 60, 90] : [60, 140, 255];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d.tmp[(y0 + j) * S.W + x0 + i]) { const q = (j * w + i) * 4; id.data[q] = col[0]; id.data[q + 1] = col[1]; id.data[q + 2] = col[2]; id.data[q + 3] = 255; }
  g.putImageData(id, x0, y0);
}
function shapePts(t, x0, y0, x1, y1) { const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1); if (t === 'rectangle') return [[ax, ay], [bx, ay], [bx, by], [ax, by]]; const cx = (ax + bx) / 2, cy = (ay + by) / 2; return [[cx, ay], [bx, cy], [cx, by], [ax, cy]]; }
function inShape(sh, x, y) { if (sh.type === 'ellipse') { const P2 = sh.pts; const cx = (P2[0][0] + P2[2][0]) / 2, cy = (P2[1][1] + P2[3][1]) / 2, rx = Math.abs(P2[1][0] - P2[3][0]) / 2, ry = Math.abs(P2[2][1] - P2[0][1]) / 2; return ((x - cx) / (rx || 1)) ** 2 + ((y - cy) / (ry || 1)) ** 2 <= 1; } return U.pointInPoly(x, y, sh.pts.flat()); }
let hover = null;
function onMove(e) {
  const [sx, sy] = scrPt(e); const [ix, iy] = toImg(e); hover = [ix, iy, sx, sy];
  if (!drag) { if (brushLike() || (S.step === 'design' && S.fxTab === 'free')) drawOverlay(); return; }
  const d = drag;
  if (d.type === 'pan') { S.view.tx = d.tx + sx - d.sx; S.view.ty = d.ty + sy - d.sy; applyView(); return; }
  if (d.type === 'fh') return fhMove(e, ix, iy);
  if (d.type === 'box' || d.type === 'lasso') { d.pts.push([ix, iy]); drawOverlay(); return; }
  if (d.type === 'newshape') { let [x1, y1] = [ix, iy]; if (e.shiftKey) { const s = Math.max(Math.abs(x1 - d.a[0]), Math.abs(y1 - d.a[1])); x1 = d.a[0] + Math.sign(x1 - d.a[0] || 1) * s; y1 = d.a[1] + Math.sign(y1 - d.a[1] || 1) * s; } S.shape.pts = shapePts(d.t, d.a[0], d.a[1], x1, y1); drawOverlay(); return; }
  if (d.type === 'anchor') { const sh = S.shape; let p = [ix, iy]; if (sh.type === 'polygon' && $('#snapEdge').checked) p = M.snap(sobel(), S.W, S.H, ix, iy, 5); sh.pts[d.k] = p; drawOverlay(); return; }
  if (d.type === 'move') { const dx = ix - d.last[0], dy = iy - d.last[1]; S.shape.pts = S.shape.pts.map(p => [p[0] + dx, p[1] + dy]); d.last = [ix, iy]; drawOverlay(); return; }
  if (d.type === 'trace') { if (Math.hypot(sx - d.last[0], sy - d.last[1]) > 5) { S.shape.pts.push([ix, iy]); d.last = [sx, sy]; drawOverlay(); } return; }
  if (d.type === 'brush') { const r = +$('#brushSize').value / 2; const L = Math.hypot(ix - d.last[0], iy - d.last[1]); const n = Math.max(1, Math.ceil(L / Math.max(1, r / 3))); for (let i = 1; i <= n; i++) dab(d.last[0] + (ix - d.last[0]) * i / n, d.last[1] + (iy - d.last[1]) * i / n); d.last = [ix, iy]; scheduleRender(); return; }
}
function onUp(e) {
  const d = drag; drag = null; vp().classList.remove('drag'); if (!d) return;
  if (d.type === 'fh') return fhUp(d);
  if (d.type === 'box') { const xs = d.pts.map(p => p[0]), ys = d.pts.map(p => p[1]); const m = M.smartBox(S.artData, S.W, S.H, d.pts[0][0], d.pts[0][1], xs[xs.length - 1], ys[ys.length - 1]); if (M.isEmpty(m)) { toast('Smart Box could not find a subject. Try a box that fits more tightly.'); drawOverlay(); return; } applySelection(m, d.mode, 'smart box'); return; }
  if (d.type === 'lasso') { if (d.pts.length > 3) applySelection(M.polyMask(S.W, S.H, d.pts.flat()), d.mode, 'free lasso'); else drawOverlay(); return; }
  if (d.type === 'newshape') { const P2 = S.shape.pts; const w = Math.abs(P2[1][0] - P2[3][0]) + Math.abs(P2[0][0] - P2[2][0]), h = Math.abs(P2[2][1] - P2[0][1]) + Math.abs(P2[1][1] - P2[3][1]); if (w + h < 4) S.shape = null; drawOverlay(); return; }
  if (d.type === 'brush') { const m = d.tmp; S.brushCanvas = null; applySelection(m, d.mode, S.tool); return; }
  drawOverlay();
}

/* ---------- freehand ---------- */
function fhLayer() {
  let a = active(); if (a && a.locked) { toast('This layer is locked.', true); return null; }
  if (a && a.parts) { toast('Merged layers are read-only. Choose another layer.', true); return null; }
  if (a) return a; a = newLayerObj({ name: 'Freehand', mask: M.full(S.W, S.H) }); S.layers.unshift(a); S.activeId = a.id; S.sel = new Set([a.id]); return a;
}
function fhDown(e, ix, iy) {
  const L = fhLayer(); if (!L) return; const [x, y] = imgToMM(ix, iy); const o = { ...S.fh }; const pr = e.pressure && e.pointerType === 'pen' ? e.pressure : 0.5;
  if (o.tool === 'erase') { drag = { type: 'fh', erase: true, L, hits: 0 }; fhErase(x, y); return; }
  drag = { type: 'fh', L, tool: o.tool, o, pts: [x, y], pr: [pr], sm: [x, y], t0: performance.now(), lastT: performance.now(), r: [] };
  if (o.tool === 'spray') sprayAt(x, y);
  drawOverlay();
}
function fhMove(e, ix, iy) {
  const d = drag; const [x, y] = imgToMM(ix, iy);
  if (d.erase) { fhErase(x, y); return; }
  if (d.tool === 'spiro') { d.end = [x, y]; drawOverlay(); return; }
  if (d.tool === 'spray') { sprayAt(x, y); drawOverlay(); return; }
  const k = 1 - U.clamp(d.o.smoothing / 100, 0, 0.95) * 0.9; d.sm = [d.sm[0] + (x - d.sm[0]) * k, d.sm[1] + (y - d.sm[1]) * k];
  const n = d.pts.length; if (Math.hypot(d.sm[0] - d.pts[n - 2], d.sm[1] - d.pts[n - 1]) < 0.04) return;
  const now = performance.now(); let pr; if (e.pointerType === 'pen' && e.pressure) pr = e.pressure; else { const v = Math.hypot(d.sm[0] - d.pts[n - 2], d.sm[1] - d.pts[n - 1]) / Math.max(1, now - d.lastT); pr = U.clamp(0.75 - v * 1.2, 0.3, 0.75); }
  d.lastT = now; d.pts.push(d.sm[0], d.sm[1]); d.pr.push(pr); drawOverlay();
}
function sprayAt(x, y) { const d = drag; const R0 = d.o.size; const n = Math.max(1, Math.round(d.o.count * 1.5)); const rnd = Math.random; for (let i = 0; i < n; i++) { const a = rnd() * U.TAU, r = Math.sqrt(rnd()) * R0; d.pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r); d.r.push(d.o.thickness / 2 * (0.6 + rnd() * 0.8)); } }
function fhErase(x, y) { const d = drag, L = d.L, f = L.free; const r = S.fh.size; const before = f.strokes.length + f.guides.length + f.patches.length;
  f.strokes = f.strokes.filter(s => !FH.hit(s, x, y, r)); f.guides = f.guides.filter(s => !FH.hit({ ...s, tool: 'pen', o: { size: 0 } }, x, y, r)); f.patches = f.patches.filter(p => !U.pointInPoly(x, y, p.pts));
  if (f.strokes.length + f.guides.length + f.patches.length !== before) { f.v = verSeq++; d.hits++; scheduleRender(); } drawOverlay(); }
function fhUp(d) {
  if (d.erase) { if (d.hits) commit('erase strokes'); return; }
  const L = d.L, f = L.free; const o = d.o; let pts = d.pts;
  if (o.jitter > 0 && pts.length > 2) { const a = o.jitter / 100 * Math.max(o.size, 0.5) * 0.5, sc = Math.max(o.spacing, 0.5) * 2, sd = Math.random() * 1000; pts = pts.map((v, i) => v + U.noise(pts[i - (i % 2)] / sc + sd, pts[i - (i % 2) + 1] / sc, i % 2 ? 7 : 3) * a); }
  const copies = FH.symmetry(pts, o.sym, o.symN, S.card.w, S.card.h);
  const oo = { thickness: o.thickness, size: o.size, spacing: o.spacing, count: o.count, angle: o.angle, taper: o.taper, pressure: o.pressure, lobes: o.lobes, ratio: o.ratio };
  if (d.tool === 'spiro') { const e2 = d.end || [pts[0] + 5, pts[1]]; const rad = Math.max(0.5, Math.hypot(e2[0] - pts[0], e2[1] - pts[1])); for (const c of copies) f.strokes.push({ id: U.uid(), tool: 'spiro', pts: [c[0], c[1]], radius: rad, o: oo }); }
  else if (d.tool === 'flow') { if (pts.length < 6) { drawOverlay(); return; } for (const c of copies) f.guides.push({ id: U.uid(), pts: c }); }
  else if (d.tool === 'patch') { if (pts.length < 8) { drawOverlay(); return; } const p = { ...P.defaults, enabled: true, pattern: o.patchPattern, direction: o.patchDir, spacing: o.patchSpacing, thickness: o.thickness, size: Math.max(o.size, o.patchSpacing * 2), seed: Math.floor(Math.random() * 999) }; for (const c of copies) f.patches.push({ id: U.uid(), pts: U.chaikin(c, 1, true), p }); }
  else { for (const c of copies) f.strokes.push({ id: U.uid(), tool: d.tool, pts: c, pr: d.pr.slice(), r: d.r.length ? d.r.slice() : undefined, o: oo }); }
  f.v = verSeq++; commit('freehand ' + d.tool);
}

/* ---------- overlay (screen space) ---------- */
function drawOverlay() {
  const c = $('#ov'); const r = vp().getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); if (!S.src) return;
  const line = (pts, closed, col = '#fff', dash) => { if (pts.length < 2) return; g.beginPath(); pts.forEach((p, i) => { const [x, y] = toScr(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (closed) g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.setLineDash([]); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = col; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const anchors = (pts) => { for (const p of pts) { const [x, y] = toScr(p[0], p[1]); g.fillStyle = '#fff'; g.strokeStyle = '#6b4bff'; g.lineWidth = 2; g.beginPath(); g.rect(x - 5, y - 5, 10, 10); g.fill(); g.stroke(); } };
  const sh = S.shape;
  if (sh) {
    if (sh.type === 'ellipse') { g.beginPath(); const sp = sh.pts.map(p => toScr(p[0], p[1])); M.ellipsePath(g, sp); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]); anchors(sh.pts); }
    else { line(sh.pts, sh.type !== 'polygon' || sh.closed, '#fff', [6, 4]); anchors(sh.pts); if (sh.type === 'polygon' && !sh.closed && hover) line([sh.pts[sh.pts.length - 1], [hover[0], hover[1]]], false, '#a99cff', [3, 3]); }
  }
  if (drag && (drag.type === 'lasso')) line(drag.pts, false, '#fff');
  if (drag && drag.type === 'box') { const a = drag.pts[0], b = drag.pts[drag.pts.length - 1]; line([a, [b[0], a[1]], b, [a[0], b[1]]], true, '#ffd84d', [5, 4]); }
  // freehand
  if (S.step === 'design' && S.fxTab === 'free') {
    const a = active(); if (a && S.fh.showGuides) for (const gd of a.free.guides) { const pts = []; for (let i = 0; i < gd.pts.length; i += 2) pts.push([gd.pts[i] * kx(), gd.pts[i + 1] * ky()]); line(pts, false, '#4dd2ff', [4, 4]); }
    if (a && S.fh.sym !== 'none') { g.strokeStyle = 'rgba(255,216,77,.6)'; g.setLineDash([2, 4]); g.lineWidth = 1; const [cx, cy] = toScr(S.W / 2, S.H / 2); const big = 4000; g.beginPath(); if (['mirrorV', 'quad', 'kaleido'].includes(S.fh.sym)) { g.moveTo(cx, cy - big); g.lineTo(cx, cy + big); } if (['mirrorH', 'quad', 'kaleido'].includes(S.fh.sym)) { g.moveTo(cx - big, cy); g.lineTo(cx + big, cy); } if (['radial', 'kaleido'].includes(S.fh.sym)) for (let k = 0; k < S.fh.symN; k++) { const an = k * U.TAU / S.fh.symN - Math.PI / 2; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * big, cy + Math.sin(an) * big); } g.stroke(); g.setLineDash([]); }
    if (drag && drag.type === 'fh' && !drag.erase) {
      const d = drag; const copies = FH.symmetry(d.pts, d.o.sym, d.o.symN, S.card.w, S.card.h);
      if (d.tool === 'spray') { g.fillStyle = d.o.color || '#000'; for (const cp of copies) for (let i = 0; i < cp.length; i += 2) { const [x, y] = mmToScr(cp[i], cp[i + 1]); g.beginPath(); g.arc(x, y, Math.max(0.8, d.o.thickness / 2 * kx() * S.view.s), 0, U.TAU); g.fillStyle = '#ff4d8d'; g.fill(); } }
      else if (d.tool === 'spiro') { const e2 = d.end || [d.pts[0], d.pts[1]]; const rad = Math.hypot(e2[0] - d.pts[0], e2[1] - d.pts[1]); for (const cp of copies) { const [x, y] = mmToScr(cp[0], cp[1]); g.beginPath(); g.arc(x, y, rad * kx() * S.view.s, 0, U.TAU); g.strokeStyle = '#ff4d8d'; g.lineWidth = 1.5; g.stroke(); } }
      else for (const cp of copies) { const pts = []; for (let i = 0; i < cp.length; i += 2) pts.push([cp[i] * kx(), cp[i + 1] * ky()]); line(pts, d.tool === 'patch', '#ff4d8d'); }
    }
    if (hover && ['spray', 'erase'].includes(S.fh.tool)) { const rr = S.fh.size * kx() * S.view.s; g.beginPath(); g.arc(hover[2], hover[3], Math.max(2, rr), 0, U.TAU); g.strokeStyle = '#000'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); }
  }
  if (S.step === 'mask' && hover && brushLike() && !S.hand && !S.space) { const rr = +$('#brushSize').value / 2 * S.view.s; g.beginPath(); g.arc(hover[2], hover[3], Math.max(2, rr), 0, U.TAU); g.strokeStyle = '#000'; g.lineWidth = 3; g.stroke(); g.strokeStyle = S.tool === 'erase' ? '#ff6b8b' : '#fff'; g.lineWidth = 1.3; g.stroke(); }
}

/* ---------- keyboard ---------- */
function onKey(e) {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'range';
  const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
  if (e.key === 'Escape') { $$('.modal.act').forEach(m => m.classList.remove('act')); if (S.shape || S.preview) cancelShape(); return; }
  if (typing) return;
  if (mod) {
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
    else if (k === 's') { e.preventDefault(); saveProject(); } else if (k === 'o') { e.preventDefault(); $('#fProject').click(); }
    else if (k === 'g') { e.preventDefault(); groupSel(); } else if (k === 'e') { e.preventDefault(); mergeSel(false); }
    else if (k === 'c') { copyMask(); } else if (k === 'v') { pasteMask(); } else if (k === 'a') { e.preventDefault(); selectAll(); }
    return;
  }
  if (e.key === ' ') { if (!S.space) { S.space = true; updateCursor(); } e.preventDefault(); return; }
  if (e.key === 'Enter') { if (S.shape) { if (S.shape.type === 'polygon' && !S.shape.closed && S.shape.pts.length >= 3) { finishShape(); } else finishShape(); } return; }
  if (e.key === '?') { $('#mHelp').classList.add('act'); return; }
  if (k === 'f') { fitView(); return; } if (e.key === '0' && !(S.step === 'design' && S.fxTab === 'free')) { zoomTo1(); return; }
  if (k === 'h') { S.hand = !S.hand; buildToolbar(); return; }
  if (e.key === '[' || e.key === ']') { const f = e.key === '[' ? 0.85 : 1.18; if (S.step === 'design' && S.fxTab === 'free') { S.fh.size = U.clamp(+(S.fh.size * f).toFixed(2), 0.1, 30); buildFreePanel(); drawOverlay(); } else { const v = U.clamp(Math.round(+$('#brushSize').value * f), 1, 400); setPair('brushSize', v); drawOverlay(); } return; }
  if (S.step === 'design' && S.fxTab === 'free' && /^[0-9]$/.test(e.key)) { const t = FH.tools.find(t => t.key === e.key); if (t) setFhTool(t.id); return; }
  const t = TOOLS.find(t => t.key === k); if (t) setTool(t.id);
}
function onKeyUp(e) { if (e.key === ' ') { S.space = false; updateCursor(); } }
function zoomTo1() { const r = vp().getBoundingClientRect(); zoomAt(1 / S.view.s, r.width / 2, r.height / 2); }

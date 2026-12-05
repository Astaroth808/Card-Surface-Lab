/* ===== Print sheets, cut templates, units, card sizes, presets, defaults, history, bleed detection ===== */
const CARD_SIZES = [['63.5x88', 'Standard TCG · 63.5 × 88 mm'], ['63x88', 'Standard · 63 × 88 mm'], ['59x86', 'Japanese small · 59 × 86 mm'], ['63.5x88.9', 'Poker · 2.5 × 3.5 in'], ['57.15x88.9', 'Bridge · 2.25 × 3.5 in'], ['70x120', 'Tarot · 70 × 120 mm'], ['44x68', 'Mini Euro · 44 × 68 mm'], ['41x63', 'Mini American · 41 × 63 mm'], ['89x51', 'Business card · 89 × 51 mm'], ['70x70', 'Square · 70 × 70 mm'], ['custom', 'Custom size']];
const PAGE_SIZES = { letter: [215.9, 279.4, 'Letter · 8.5 × 11 in'], legal: [215.9, 355.6, 'Legal · 8.5 × 14 in'], tabloid: [279.4, 431.8, 'Tabloid · 11 × 17 in'], a4: [210, 297, 'A4 · 210 × 297 mm'], a3: [297, 420, 'A3 · 297 × 420 mm'], custom: [215.9, 279.4, 'Custom page size'] };
const SHEET_DEF = { page: 'letter', pw: 215.9, ph: 279.4, landscape: false, cols: 3, rows: 3, margin: 6.35, gapX: 0, gapY: 0, center: true, guides: 'margin', guideColor: '#000000', guideW: 0.25, guideLen: 5,
  reg: false, regInset: 10, regSize: 5, regLen: 20, radius: 3, dpi: 600, pdf: true, pdfLayers: true, png: true, svg: true };
const EXPORT_DEF = { mode: 'card', units: 'mm', card: { w: 63.5, h: 88 }, dpi: 1200, bleed: 0, crisp: true, merged: false, project: false };
S.sheet = { ...SHEET_DEF }; S.units = 'mm'; S.expMode = 'card';
const toU = (mm) => S.units === 'in' ? mm / 25.4 : mm, fromU = (v) => S.units === 'in' ? v * 25.4 : v;
const fmtU = (mm) => +toU(mm).toFixed(S.units === 'in' ? 3 : 2);
const uLbl = () => S.units === 'in' ? 'in' : 'mm';
const bleedMM = () => Math.max(0, fromU(+$('#expBleed').value || 0));
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('This browser blocked local storage, so that could not be saved.', true); return false; } };

/* ---------- units & card size ---------- */
function syncUnitFields() {
  $('#cardW').value = fmtU(S.card.w); $('#cardH').value = fmtU(S.card.h); $('#cardW').step = $('#cardH').step = S.units === 'in' ? 0.01 : 0.1;
  $$('.uLbl').forEach(e => e.textContent = uLbl()); $$('[data-units]').forEach(b => b.classList.toggle('on', b.dataset.units === S.units));
  const k = S.card.w + 'x' + S.card.h; $('#cardSizeSel').value = CARD_SIZES.some(c => c[0] === k) ? k : 'custom';
}
function setUnits(u) { const b = bleedMM(); S.units = u; $('#expBleed').value = fmtU(b); $('#expBleed').step = u === 'in' ? 0.005 : 0.1; syncUnitFields(); buildSheetBox(); updateExportPanel(); }

/* ---------- bleed detection ---------- */
function bleedHint() {
  if (!S.src || S.crop) return null; const a = S.srcW / S.srcH, W = S.card.w, H = S.card.h; if (Math.abs(1 - a) < 1e-6) return null;
  const c = (a * H - W) / (2 * (1 - a)); if (!isFinite(c)) return null;
  if (Math.abs(c) < 0.35) return { kind: 'none' };
  if (c >= 0.35 && c <= 8) { const common = [1, 1.5, 2, 3, 3.175, 4, 5]; let best = Math.round(c * 10) / 10, bd = 0.25; for (const v of common) if (Math.abs(v - c) < bd) { bd = Math.abs(v - c); best = v; } return { kind: 'bleed', mm: best }; }
  return { kind: 'mismatch' };
}
function updateBleedHint() {
  const box = $('#cropHint'); if (!box) return; const h = bleedHint(); const locked = S.layers.some(l => l.mask && !M.isEmpty(l.mask)); box.innerHTML = '';
  if (!h || locked) return;
  if (h.kind === 'none') { box.textContent = 'Artwork matches the card size: no bleed detected.'; return; }
  if (h.kind === 'mismatch') { box.textContent = `Artwork proportions don't match ${S.card.w} × ${S.card.h} mm. Check the card size in Export.`; return; }
  box.append(el('span', {}, `Detected about ${h.mm} mm bleed on each edge. `)); const b = el('button', { class: 'soft small' }, 'Trim detected bleed'); b.onclick = () => { $('#cropMM').value = h.mm; $('#cropBtn').click(); }; box.appendChild(b);
}

/* ---------- sheet layout ---------- */
function pageDims() { const sh = S.sheet; let [pw, ph] = sh.page === 'custom' ? [sh.pw, sh.ph] : PAGE_SIZES[sh.page]; if (sh.landscape) [pw, ph] = [ph, pw]; return [pw, ph]; }
function sheetLayout() {
  const sh = S.sheet; const [pw, ph] = pageDims(); const b = bleedMM(); const cw = S.card.w + 2 * b, ch = S.card.h + 2 * b;
  const tw = sh.cols * cw + (sh.cols - 1) * sh.gapX, th = sh.rows * ch + (sh.rows - 1) * sh.gapY;
  const ox = sh.center ? (pw - tw) / 2 : sh.margin, oy = sh.center ? (ph - th) / 2 : sh.margin;
  const fits = tw <= pw - 2 * sh.margin + 0.01 && th <= ph - 2 * sh.margin + 0.01 && sh.cols > 0 && sh.rows > 0;
  const cells = []; for (let r = 0; r < sh.rows; r++) for (let c = 0; c < sh.cols; c++) cells.push({ r, c, x: ox + c * (cw + sh.gapX), y: oy + r * (ch + sh.gapY) });
  const regClash = sh.reg && (Math.min(ox, oy) < sh.regInset + sh.regSize + 1);
  return { pw, ph, b, cw, ch, tw, th, ox, oy, fits, cells, regClash };
}
function autoFit() { const sh = S.sheet; const [pw, ph] = pageDims(); const b = bleedMM(); sh.cols = Math.max(1, Math.floor((pw - 2 * sh.margin + sh.gapX) / (S.card.w + 2 * b + sh.gapX))); sh.rows = Math.max(1, Math.floor((ph - 2 * sh.margin + sh.gapY) / (S.card.h + 2 * b + sh.gapY))); }
/* draw guides + registration marks; k = px per mm */
function drawGuides(g, L, k) {
  const sh = S.sheet; g.save(); g.strokeStyle = sh.guideColor; g.fillStyle = sh.guideColor; g.lineWidth = Math.max(1, sh.guideW * k); g.lineCap = 'butt';
  const b = L.b; const tx = [], ty = []; for (let c = 0; c < sh.cols; c++) { const x0 = L.ox + c * (L.cw + sh.gapX) + b; tx.push(x0, x0 + S.card.w); } for (let r = 0; r < sh.rows; r++) { const y0 = L.oy + r * (L.ch + sh.gapY) + b; ty.push(y0, y0 + S.card.h); }
  const seg = (x0, y0, x1, y1) => { g.moveTo(x0 * k, y0 * k); g.lineTo(x1 * k, y1 * k); }; g.beginPath(); const len = sh.guideLen, pad = 1;
  if (sh.guides === 'margin') { for (const x of tx) { seg(x, Math.max(0, L.oy - pad - len), x, L.oy - pad); seg(x, L.oy + L.th + pad, x, Math.min(L.ph, L.oy + L.th + pad + len)); } for (const y of ty) { seg(Math.max(0, L.ox - pad - len), y, L.ox - pad, y); seg(L.ox + L.tw + pad, y, Math.min(L.pw, L.ox + L.tw + pad + len), y); } }
  else if (sh.guides === 'full') { for (const x of tx) seg(x, 0, x, L.ph); for (const y of ty) seg(0, y, L.pw, y); }
  else if (sh.guides === 'corners') { for (const cl of L.cells) { const x0 = cl.x + b, y0 = cl.y + b, x1 = x0 + S.card.w, y1 = y0 + S.card.h; const roomX = (cl.c === 0 || cl.c === sh.cols - 1) ? len : Math.min(len, sh.gapX / 2), roomY = (cl.r === 0 || cl.r === sh.rows - 1) ? len : Math.min(len, sh.gapY / 2);
      const lx = (side) => (side < 0 ? (cl.c === 0 ? len : roomX) : (cl.c === sh.cols - 1 ? len : roomX)), ly = (side) => (side < 0 ? (cl.r === 0 ? len : roomY) : (cl.r === sh.rows - 1 ? len : roomY));
      for (const [cx, cy, sx, sy] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]]) { const ax = lx(sx), ay = ly(sy); if (ax > b + 0.3) seg(cx + sx * (b + 0.3), cy, cx + sx * ax, cy); if (ay > b + 0.3) seg(cx, cy + sy * (b + 0.3), cx, cy + sy * ay); } } }
  g.stroke();
  if (sh.reg) { const i = sh.regInset, s = sh.regSize, Ln = sh.regLen, t = 1; g.fillStyle = '#000'; g.fillRect(i * k, i * k, s * k, s * k);
    g.fillRect((L.pw - i - Ln) * k, i * k, Ln * k, t * k); g.fillRect((L.pw - i - t) * k, i * k, t * k, Ln * k);
    g.fillRect(i * k, (L.ph - i - t) * k, Ln * k, t * k); g.fillRect(i * k, (L.ph - i - Ln) * k, t * k, Ln * k); }
  g.restore();
}
function cutSVG(L) {
  const sh = S.sheet; const r = Math.min(sh.radius, S.card.w / 2, S.card.h / 2); let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${L.pw}mm" height="${L.ph}mm" viewBox="0 0 ${L.pw} ${L.ph}">\n<g fill="none" stroke="#ff0000" stroke-width="0.1">\n`;
  for (const c of L.cells) s += `<rect x="${(c.x + L.b).toFixed(3)}" y="${(c.y + L.b).toFixed(3)}" width="${S.card.w}" height="${S.card.h}" rx="${r}" ry="${r}"/>\n`;
  s += '</g>\n'; if (sh.reg) { const i = sh.regInset, z = sh.regSize, Ln = sh.regLen; s += `<g fill="#000"><rect x="${i}" y="${i}" width="${z}" height="${z}"/><rect x="${L.pw - i - Ln}" y="${i}" width="${Ln}" height="1"/><rect x="${L.pw - i - 1}" y="${i}" width="1" height="${Ln}"/><rect x="${i}" y="${L.ph - i - 1}" width="${Ln}" height="1"/><rect x="${i}" y="${L.ph - i - Ln}" width="1" height="${Ln}"/></g>\n`; }
  return s + '</svg>\n';
}
function drawSheetPreview() {
  const c = $('#sheetPrev'); if (!c) return; const L = sheetLayout(); const W = 250, k = W / L.pw, H = Math.round(L.ph * k); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px';
  const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d8d4e6'; g.strokeRect(0.5, 0.5, W - 1, H - 1);
  g.setLineDash([3, 3]); g.strokeStyle = '#b9b3cf'; g.strokeRect(S.sheet.margin * k, S.sheet.margin * k, (L.pw - 2 * S.sheet.margin) * k, (L.ph - 2 * S.sheet.margin) * k); g.setLineDash([]);
  const src = S.src ? $('#cv') : null;
  for (const cl of L.cells) { const x = cl.x * k, y = cl.y * k, w = L.cw * k, h = L.ch * k; if (src) { g.drawImage(src, (cl.x + L.b) * k, (cl.y + L.b) * k, S.card.w * k, S.card.h * k); } else { g.fillStyle = '#ece9f6'; g.fillRect((cl.x + L.b) * k, (cl.y + L.b) * k, S.card.w * k, S.card.h * k); }
    if (L.b > 0) { g.strokeStyle = 'rgba(107,75,255,.5)'; g.strokeRect(x, y, w, h); } }
  drawGuides(g, L, k);
  if (!L.fits) { g.strokeStyle = '#c02646'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3); }
  const info = $('#sheetInfo'); const n = S.sheet.cols * S.sheet.rows; const px = Math.round(L.pw * S.sheet.dpi / 25.4) + ' × ' + Math.round(L.ph * S.sheet.dpi / 25.4);
  info.innerHTML = L.fits ? `${n} card${n > 1 ? 's' : ''} per sheet · ${px} px at ${S.sheet.dpi} DPI${L.regClash ? '<br><span style="color:var(--warn)">Cards come close to the registration marks; increase the margin.</span>' : ''}` : `<span style="color:var(--bad)">The grid doesn't fit inside the margins. Reduce rows/columns, spacing or margin, or use Auto-fit.</span>`;
}
function buildSheetBox() {
  const box = $('#sheetBox'); if (!box) return; box.innerHTML = ''; const sh = S.sheet; const u = uLbl();
  const set = (k, v, rebuild) => { sh[k] = v; if (rebuild) buildSheetBox(); updateExportPanel(); };
  const num = (label, k, mm, min, max, step) => { const l = el('label', { class: 'small grow' }, `${label}${mm ? ` (${u})` : ''}`); const i = el('input', { type: 'number', min, max, step: mm && S.units === 'in' ? 0.01 : step, style: 'width:100%' }); i.value = mm ? fmtU(sh[k]) : sh[k]; i.oninput = () => { const v = +i.value; if (isNaN(v)) return; set(k, mm ? fromU(v) : Math.round(v)); }; l.appendChild(i); return l; };
  const row = (...xs) => { const r = el('div', { class: 'row', style: 'margin:6px 0' }); r.append(...xs); return r; };
  const ps = el('select'); for (const [k, v] of Object.entries(PAGE_SIZES)) ps.appendChild(el('option', { value: k }, v[2])); ps.value = sh.page; ps.onchange = () => set('page', ps.value, true);
  box.append(el('div', { class: 'lab', style: 'font-weight:600;font-size:12.5px;margin-top:6px' }, 'Page size'), ps);
  if (sh.page === 'custom') box.appendChild(row(num('Width', 'pw', true, 50, 1200, 0.1), num('Height', 'ph', true, 50, 1200, 0.1)));
  const orient = el('button', { class: 'small' }, sh.landscape ? '⇆ Landscape' : '⇅ Portrait'); orient.title = 'Swap orientation'; orient.onclick = () => set('landscape', !sh.landscape, true);
  const fit = el('button', { class: 'small soft' }, 'Auto-fit cards'); fit.onclick = () => { autoFit(); buildSheetBox(); updateExportPanel(); };
  box.appendChild(row(orient, fit));
  box.appendChild(row(num('Columns', 'cols', false, 1, 20, 1), num('Rows', 'rows', false, 1, 20, 1)));
  box.appendChild(row(num('Margin', 'margin', true, 0, 50, 0.1), num('Gap X', 'gapX', true, 0, 30, 0.1), num('Gap Y', 'gapY', true, 0, 30, 0.1)));
  box.appendChild(checkCtl('Center the grid on the page', sh.center, v => set('center', v)));
  box.appendChild(selectCtl('Cut guides', [['margin', 'Lines in the page margins (guillotine)'], ['corners', 'Corner crop marks'], ['full', 'Full lines across the page'], ['none', 'None']], sh.guides, v => set('guides', v, true)));
  if (sh.guides !== 'none') { const cc = el('input', { type: 'color' }); cc.value = sh.guideColor; cc.oninput = () => set('guideColor', cc.value); const cl = el('label', { class: 'small' }, 'Color'); cl.appendChild(cc); box.appendChild(row(num('Guide length', 'guideLen', true, 1, 30, 0.5), num('Line width', 'guideW', true, 0.05, 2, 0.05), cl)); }
  box.appendChild(checkCtl('Registration marks for Silhouette / print-and-cut', sh.reg, v => set('reg', v, true)));
  if (sh.reg) box.appendChild(row(num('Mark inset', 'regInset', true, 3, 30, 0.5), num('Square', 'regSize', true, 2, 15, 0.5), num('L length', 'regLen', true, 5, 50, 1)));
  box.appendChild(row(num('Cutter corner radius', 'radius', true, 0, 10, 0.1)));
  box.appendChild(selectCtl('Sheet resolution', [['300', '300 DPI · fast proofs'], ['600', '600 DPI · home printing'], ['1200', '1200 DPI · large files']], String(sh.dpi), v => set('dpi', +v)));
  const outs = el('div', { class: 'small', style: 'margin-top:6px' }, '<b>Include</b>');
  outs.append(checkCtl('PDF for printing (flattened on white)', sh.pdf, v => set('pdf', v, true)));
  if (sh.pdf) outs.append(checkCtl('Add a PDF page per layer, as separation proofs', sh.pdfLayers, v => set('pdfLayers', v)));
  outs.append(checkCtl('Transparent PNG sheet per layer + a guides sheet (for UV printers)', sh.png, v => set('png', v)), checkCtl('SVG cut template (card outlines and registration marks)', sh.svg, v => set('svg', v)));
  box.appendChild(outs);
  const pv = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:8px' }); pv.append(el('canvas', { id: 'sheetPrev' }), el('div', { class: 'small mut', id: 'sheetInfo', style: 'text-align:center' })); box.appendChild(pv);
  drawSheetPreview();
}
async function doSheetExport() {
  if (!needArt()) return; const L = sheetLayout(); if (!L.fits) { toast('The card grid does not fit on the page. Adjust the layout first.', true); return; } const sh = S.sheet;
  if (!sh.pdf && !sh.png && !sh.svg) { toast('Choose at least one sheet output.', true); return; }
  const dpi = sh.dpi, k = dpi / 25.4, PW = Math.round(L.pw * k), PH = Math.round(L.ph * k); if (PW * PH > 200e6) { toast('That sheet is too large to render at this resolution. Choose a lower DPI.', true); return; }
  busy(true, 'Rendering card layers…'); await nextFrame();
  try {
    const out = await renderExport(dpi, { bleedMM: L.b, crisp: $('#expCrisp').checked, merged: true }); const files = []; const base = U.safeName(S.projName);
    const place = (c, white) => { const s = U.canvas(PW, PH), g = s.getContext('2d'); if (white) { g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH); } for (const cl of L.cells) g.drawImage(c, Math.round(cl.x * k), Math.round(cl.y * k)); return s; };
    if (sh.png) { for (const it of out.items) { busy(true, `Sheet: ${it.name}…`); await nextFrame(); files.push({ name: `sheet_${it.file}`, data: await U.canvasToPNG(place(it.c, false), dpi) }); }
      const gs = U.canvas(PW, PH); drawGuides(gs.getContext('2d'), L, k); files.push({ name: 'sheet_cut_guides.png', data: await U.canvasToPNG(gs, dpi) }); }
    if (sh.pdf) { busy(true, 'Building PDF…'); await nextFrame(); const pages = []; const wPt = L.pw / 25.4 * 72, hPt = L.ph / 25.4 * 72;
      const page = async (c) => { const s = place(c, true); drawGuides(s.getContext('2d'), L, k); pages.push({ wPt, hPt, pxW: PW, pxH: PH, jpeg: await U.canvasToJPEG(s) }); };
      await page(out.merged); if (sh.pdfLayers) for (const it of out.items) { busy(true, `PDF page: ${it.name}…`); await nextFrame(); await page(it.c); }
      files.push({ name: `${base}_sheet.pdf`, data: new Uint8Array(await U.pdf(pages).arrayBuffer()) }); }
    if (sh.svg) files.push({ name: `${base}_cut_template.svg`, data: new TextEncoder().encode(cutSVG(L)) });
    busy(false); const ok = files.length === 1 ? await U.download(new Blob([files[0].data]), files[0].name) : await U.download(U.zip(files), `${base}_print_sheet_${dpi}dpi.zip`);
    if (ok) toast(`Exported ${files.length} sheet file${files.length > 1 ? 's' : ''}.`);
  } catch (e) { console.error(e); toast('Sheet export failed: ' + e.message, true); }
  busy(false);
}
function setExpMode(m) { S.expMode = m; $$('[data-expmode]').forEach(b => b.classList.toggle('on', b.dataset.expmode === m)); $('#sheetBox').classList.toggle('hide', m !== 'sheet'); $('#cardOnly').classList.toggle('hide', m !== 'card'); $('#downloadBtn').textContent = m === 'sheet' ? 'Download print sheet' : 'Download files'; if (m === 'sheet') buildSheetBox(); updateExportPanel(); }

/* ---------- export defaults ---------- */
function currentExportSettings() { return { mode: S.expMode, units: S.units, card: { ...S.card }, dpi: +$('#expDPI').value, bleed: bleedMM(), crisp: $('#expCrisp').checked, merged: $('#expMerged').checked, project: $('#expProject').checked, sheet: { ...S.sheet } }; }
function applyExportSettings(d) {
  d = { ...EXPORT_DEF, ...d }; S.units = d.units; S.card = { ...d.card }; $('#expDPI').value = d.dpi; $('#expBleed').value = fmtU(d.bleed); $('#expCrisp').checked = d.crisp; $('#expMerged').checked = d.merged; $('#expProject').checked = d.project;
  S.sheet = { ...SHEET_DEF, ...(d.sheet || {}) }; syncUnitFields(); setExpMode(d.mode || 'card'); fxCache.clear(); lumCache.clear(); if (S.src) refreshAll(true); else updateExportPanel();
}

/* ---------- texture presets ---------- */
const BUILTIN_PRESETS = [
  { name: 'Holo scales', builtin: true, lines: { enabled: true, pattern: 'dragon-scales', size: 2.4, thickness: 0.14, shape: 45 } },
  { name: 'Banknote guilloché', builtin: true, lines: { enabled: true, pattern: 'guilloche', guilloche: 'rosette', spacing: 0.6, length: 6, shape: 70, thickness: 0.1 } },
  { name: 'Woodcut shading', builtin: true, lines: { enabled: true, pattern: 'straight', spacing: 0.6, thickness: 0.15, direction: 35, shading: true, toneRange: 100, smoothing: 35 } },
  { name: 'Fine stipple', builtin: true, lines: { enabled: false }, dots: { enabled: true, method: 'blue', coverage: 12, dotSize: 2 } },
  { name: 'Leopard varnish', builtin: true, lines: { enabled: true, pattern: 'leopard-rosettes', size: 2.4, flow: 22, irr: 35, cluster: 30, edge: 30, sizeVar: 45 } },
  { name: 'Topographic flow', builtin: true, lines: { enabled: true, pattern: 'woodgrain', spacing: 0.7, thickness: 0.12, length: 10, shape: 70, flow: 35 } }
];
const userPresets = () => lsGet('csl-presets', []);
function buildPresetBox() {
  const box = $('#presetBox'); if (!box) return; box.innerHTML = ''; const L = active(); if (!L || L.parts) return;
  const all = [...BUILTIN_PRESETS, ...userPresets()]; const sel = el('select', { class: 'grow' }); sel.appendChild(el('option', { value: '' }, 'Choose a texture preset…'));
  all.forEach((p, i) => sel.appendChild(el('option', { value: i }, escapeHtml(p.name) + (p.builtin ? '' : ' (yours)'))));
  const ap = el('button', { class: 'small' }, 'Apply'); ap.onclick = () => { const p = all[+sel.value]; if (!p || sel.value === '') { toast('Pick a preset first.', true); return; } if (!editable(L)) return;
    L.lines = { ...P.defaults, ...(p.lines ? (p.builtin ? { ...P.defaults, ...p.lines } : p.lines) : L.lines) }; if (p.dots) L.dots = { ...R.dotDefaults, ...p.dots }; else if (p.builtin) L.dots = { ...L.dots, enabled: false };
    if (p.free) { L.free = { ...L.free, ...p.free, v: verSeq++ }; } if (p.fh) Object.assign(S.fh, p.fh); commit('preset ' + p.name); buildDesignPanel(true); toast(`Applied “${p.name}”.`); };
  const del = el('button', { class: 'small', title: 'Delete your selected preset' }, '🗑'); del.onclick = () => { const p = all[+sel.value]; if (!p || sel.value === '') return; if (p.builtin) { toast('Built-in presets can’t be deleted.', true); return; } lsSet('csl-presets', userPresets().filter(x => x.name !== p.name)); buildPresetBox(); toast('Preset deleted.'); };
  const r1 = el('div', { class: 'row' }); r1.append(sel, ap, del);
  const nm = el('input', { type: 'text', placeholder: 'Name this layer’s settings' }); const sv = el('button', { class: 'small' }, 'Save preset');
  sv.onclick = () => { const n = nm.value.trim(); if (!n) { nm.focus(); toast('Type a name for the preset.', true); return; } const list = userPresets().filter(x => x.name !== n); list.push({ name: n, lines: { ...L.lines }, dots: { ...L.dots }, free: { color: L.free.color, opacity: L.free.opacity, clip: L.free.clip, flowSpacing: L.free.flowSpacing, flowThickness: L.free.flowThickness }, fh: { ...S.fh } }); if (lsSet('csl-presets', list)) { toast(`Saved preset “${n}”.`); buildPresetBox(); } };
  const r2 = el('div', { class: 'row', style: 'margin-top:5px' }); r2.append(nm, sv);
  box.append(el('div', { class: 'lab', style: 'font-weight:600;font-size:12.5px;margin-bottom:3px' }, 'Texture presets'), r1, r2, el('div', { class: 'small mut', style: 'margin-top:3px' }, 'Presets save Lines, Dot Map and freehand settings in this browser.'));
}

/* ---------- history panel ---------- */
const prettyLabel = (s) => { s = (s || 'edit').replace(/^fx$/, 'effect setting'); return s.charAt(0).toUpperCase() + s.slice(1); };
function renderHistory() {
  const box = $('#histList'); if (!box) return; box.innerHTML = ''; const n = HIST.stack.length; if (!n) { box.appendChild(el('div', { class: 'small mut' }, 'No actions yet.')); return; }
  const from = Math.max(0, n - 30); for (let i = n - 1; i >= from; i--) { const st = HIST.stack[i]; const b = el('button', { class: 'hitem' + (i === HIST.idx ? ' on' : '') + (i > HIST.idx ? ' future' : ''), title: i > HIST.idx ? 'Redo up to here' : 'Go back to this step' }, `${escapeHtml(prettyLabel(st.label))}<span class="mut">${st.t ? new Date(st.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>`);
    b.onclick = () => { if (i === HIST.idx) return; HIST.idx = i; HIST.lastKey = null; restore(HIST.stack[i]); }; box.appendChild(b); }
}

function wirePrint() {
  const cs = $('#cardSizeSel'); for (const [v, t] of CARD_SIZES) cs.appendChild(el('option', { value: v }, t));
  cs.onchange = () => { if (cs.value === 'custom') { $('#cardW').focus(); return; } const [w, h] = cs.value.split('x').map(Number); S.card = { w, h }; syncUnitFields(); fxCache.clear(); lumCache.clear(); refreshAll(true); markDirty(); };
  $$('[data-units]').forEach(b => b.onclick = () => setUnits(b.dataset.units)); $$('[data-expmode]').forEach(b => b.onclick = () => setExpMode(b.dataset.expmode));
  $('#saveDefaultsBtn').onclick = () => { if (lsSet('csl-defaults', currentExportSettings())) toast('Saved as your defaults for new projects.'); };
  $('#loadDefaultsBtn').onclick = () => { const d = lsGet('csl-defaults', null); if (!d) { toast('No saved defaults yet.', true); return; } applyExportSettings(d); toast('Your defaults restored.'); };
  $('#factoryBtn').onclick = () => { applyExportSettings(EXPORT_DEF); toast('Factory export settings restored.'); };
  const d = lsGet('csl-defaults', null); applyExportSettings(d || EXPORT_DEF);
}

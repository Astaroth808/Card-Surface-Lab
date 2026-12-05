/* ===== UI: panels, layers, design controls, export, projects, recovery, landing, init ===== */
const el = (tag, attrs = {}, html) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } if (html != null) e.innerHTML = html; return e; };
function setPair(id, v) { const a = $('#' + id), b = $('#' + id + 'R'); if (a) a.value = v; if (b) b.value = v; }
const expPxPerMM = () => (+$('#expDPI').value || 1200) / 25.4;

/* ---------- step / tabs ---------- */
function setStep(st) { S.step = st; $$('#steps button').forEach(b => b.classList.toggle('on', b.dataset.step === st)); $$('.sec').forEach(s => s.classList.toggle('act', s.id === 'sec-' + st)); if (st !== 'mask') { S.preview = null; if (S.shape) finishShape(); } else if (S.tool === 'tone') updateTonePreview(); buildToolbar(); refreshAll(true); }
function setFxTab(t) { S.fxTab = t; $$('#fxTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); $$('.fxtab').forEach(x => x.classList.toggle('hide', x.id !== 'tab-' + t)); buildToolbar(); buildDesignPanel(true); drawOverlay(); }

/* ---------- refresh ---------- */
function refreshAll(force) { renderHistory(); updateBleedHint(); renderLayerList(); updateMaskPanel(); buildDesignPanel(force); updateExportPanel(); updateStatus(); $('#undoBtn').disabled = HIST.idx <= 0; $('#redoBtn').disabled = HIST.idx >= HIST.stack.length - 1; scheduleRender(); }
function updateStatus() {
  if (!S.src) { $('#statusMain').textContent = 'Upload a card to start'; $('#statusSub').textContent = 'No artwork loaded'; return; }
  const a = active(); const pct = a ? (M.count(layerMask(a)) / (S.W * S.H) * 100).toFixed(1) : null;
  $('#statusMain').textContent = a ? `${a.name} · ${pct}% of card ${a.type === 'group' ? 'covered by children' : 'selected'}` : `${S.layers.length} layer${S.layers.length === 1 ? '' : 's'} · no working layer`;
  const [, , cw, ch] = cropRect(); $('#statusSub').textContent = `${S.card.w} × ${S.card.h} mm · source ${S.srcW} × ${S.srcH} px${S.crop ? ` · trimmed to ${cw} × ${ch}` : ''}`;
  const hasMask = S.layers.some(l => l.mask && !M.isEmpty(l.mask)); $('#cropBtn').disabled = hasMask; $('#cropReset').disabled = hasMask || !S.crop; $('#cropMM').disabled = hasMask;
  $('#cropState').textContent = hasMask ? 'Crop locked once masks exist. Replace the artwork to change it.' : S.crop ? `Trimmed ${S.crop} mm per edge. Original preserved.` : 'Your original artwork is preserved.';
  $('#projName').textContent = S.projName;
}

/* ---------- layers panel ---------- */
let lastClicked = null, dragId = null;
function renderLayerList() {
  const list = $('#layerList'); list.innerHTML = ''; $('#layerCount').textContent = S.layers.length; $('#layerEmpty') && null;
  if (!S.layers.length) list.appendChild(el('div', { class: 'small mut' }, S.src ? 'Choose a selection tool and click the artwork to begin Layer 1.' : 'Your layers appear here after you upload artwork.'));
  const rowFor = (l, child) => {
    const r = el('div', { class: 'lrow' + (l.id === S.activeId ? ' act' : '') + (child ? ' child' : '') + (effVisible(l) ? '' : ' hidden'), draggable: 'true' });
    const cb = el('input', { type: 'checkbox' }); cb.checked = S.sel.has(l.id); cb.onclick = (e) => { e.stopPropagation(); if (cb.checked) S.sel.add(l.id); else S.sel.delete(l.id); refreshAll(); };
    const [h1, h2, h3] = U.hslToRgb(l.hue / 360, 0.7, 0.55); const sw = el('span', { class: 'sw', style: `background:rgb(${h1 | 0},${h2 | 0},${h3 | 0})` });
    const icon = l.type === 'group' ? (l.collapsed ? '▸ 📁' : '▾ 📁') : l.parts ? '⧉' : l.content === 'artwork' ? '🖼' : '▦';
    const ic = el('span', { title: l.type === 'group' ? 'Folder' : l.parts ? 'Merged layer (keeps textures)' : l.content === 'artwork' ? 'Artwork layer' : 'Print mask layer' }, icon); if (l.type === 'group') ic.onclick = (e) => { e.stopPropagation(); l.collapsed = !l.collapsed; renderLayerList(); };
    const fx = []; if (l.lines.enabled) fx.push('L'); if (l.dots.enabled) fx.push('D'); if (l.free.strokes.length || l.free.guides.length || l.free.patches.length) fx.push('F');
    const nm = el('span', { class: 'lname', title: 'Double-click to rename' }, `${escapeHtml(l.name)} ${fx.length ? `<span class="mut small">· ${fx.join('')}</span>` : ''}`);
    nm.ondblclick = (e) => { e.stopPropagation(); const inp = el('input', { type: 'text', value: l.name }); nm.replaceWith(inp); inp.focus(); inp.select(); const done = () => { const v = inp.value.trim(); if (v && v !== l.name) { l.name = v; commit('rename'); } else renderLayerList(); }; inp.onblur = done; inp.onkeydown = (ev) => { if (ev.key === 'Enter') inp.blur(); if (ev.key === 'Escape') { inp.value = l.name; inp.blur(); } }; };
    const eye = el('button', { title: l.visible ? 'Hide (excluded from export)' : 'Show (included in export)' }, l.visible ? '👁' : '◌'); eye.onclick = (e) => { e.stopPropagation(); l.visible = !l.visible; commit('visibility'); };
    const lock = el('button', { title: l.locked ? 'Unlock' : 'Lock' }, l.locked ? '🔒' : '🔓'); lock.onclick = (e) => { e.stopPropagation(); l.locked = !l.locked; commit('lock'); };
    r.append(cb, sw, ic, nm, eye, lock);
    r.onclick = (e) => { if (e.shiftKey && lastClicked) { const ids = flatList().map(x => x.id); const a = ids.indexOf(lastClicked), b = ids.indexOf(l.id); const [lo, hi] = [Math.min(a, b), Math.max(a, b)]; for (let i = lo; i <= hi; i++) S.sel.add(ids[i]); }
      else if (e.ctrlKey || e.metaKey) { if (S.sel.has(l.id)) S.sel.delete(l.id); else S.sel.add(l.id); } else S.sel = new Set([l.id]);
      S.activeId = l.id; lastClicked = l.id; if (S.shape) finishShape(); refreshAll(true); };
    r.ondragstart = (e) => { dragId = l.id; e.dataTransfer.effectAllowed = 'move'; }; r.ondragover = (e) => { e.preventDefault(); r.classList.add('dragover'); }; r.ondragleave = () => r.classList.remove('dragover');
    r.ondrop = (e) => { e.preventDefault(); r.classList.remove('dragover'); if (!dragId || dragId === l.id) return; const d = byId(dragId); if (!d || (d.type === 'group' && l.parent)) return; S.layers.splice(S.layers.indexOf(d), 1); d.parent = d.type === 'group' ? null : l.type === 'group' ? l.id : l.parent; S.layers.splice(S.layers.indexOf(l) + (l.type === 'group' ? 1 : 0), 0, d); commit('reorder'); };
    return r;
  };
  for (const l of S.layers) { if (l.parent) continue; list.appendChild(rowFor(l, false)); if (l.type === 'group' && !l.collapsed) for (const c of children(l)) list.appendChild(rowFor(c, true)); }
  $('#origEye').textContent = S.origVisible ? '👁' : '◌'; $('#origRow').classList.toggle('hidden', !S.origVisible);
  $('#selCount').textContent = `${S.sel.size} selected`;
}
function flatList() { const o = []; for (const l of S.layers) { if (l.parent) continue; o.push(l); if (l.type === 'group' && !l.collapsed) o.push(...children(l)); } return o; }
const escapeHtml = (s) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function selLayers() { return S.layers.filter(l => S.sel.has(l.id)); }
function needArt() { if (!S.src) { toast('Upload artwork first.', true); return false; } return true; }
function addLayer(l, makeActive = true) { const a = active(); const idx = a ? S.layers.indexOf(a) : 0; if (a && a.type !== 'group' && a.parent) l.parent = a.parent; S.layers.splice(Math.max(0, idx), 0, l); if (makeActive) { S.activeId = l.id; S.sel = new Set([l.id]); } return l; }
function groupSel() { if (!needArt()) return; const ls = selLayers().filter(l => l.type !== 'group' && !l.locked); if (!ls.length) { toast('Select one or more unlocked layers to group.', true); return; }
  const g = newLayerObj({ type: 'group', name: 'Folder ' + (S.layers.filter(l => l.type === 'group').length + 1), mask: null }); layerSeq--; const first = Math.min(...ls.map(l => S.layers.indexOf(l)));
  for (const l of ls) { S.layers.splice(S.layers.indexOf(l), 1); l.parent = g.id; } S.layers.splice(Math.min(first, S.layers.length), 0, g); const at = S.layers.indexOf(g); S.layers.splice(at + 1, 0, ...ls); S.activeId = g.id; S.sel = new Set([g.id]); commit('group'); }
function ungroupSel() { const g = active(); if (!g || g.type !== 'group') { toast('Choose a folder first.', true); return; } for (const c of children(g)) c.parent = null; S.layers.splice(S.layers.indexOf(g), 1); S.activeId = null; S.sel.clear(); commit('ungroup'); }
function mergeSel(keep) {
  if (!needArt()) return; const ls = selLayers().filter(l => l.type !== 'group'); if (ls.length < 2) { toast('Select two or more layers to merge.', true); return; } if (ls.some(l => l.locked)) { toast('Unlock the selected layers first.', true); return; }
  const top = ls[0]; const idx = S.layers.indexOf(top); let m;
  if (keep) m = newLayerObj({ name: 'Merged ' + ls.map(l => l.name).join(' + ').slice(0, 40), parts: ls.map(cloneLayer), mask: M.union(ls.map(l => l.mask), S.W * S.H), parent: top.parent });
  else m = newLayerObj({ ...cloneLayer(top), id: U.uid(), name: top.name + ' (merged)', mask: M.union(ls.map(l => l.mask), S.W * S.H), parts: null, parent: top.parent });
  for (const l of ls) S.layers.splice(S.layers.indexOf(l), 1); S.layers.splice(Math.min(idx, S.layers.length), 0, m); S.activeId = m.id; S.sel = new Set([m.id]); commit(keep ? 'merge keep textures' : 'merge masks'); }
function moveSel(dir) { const a = active(); if (!a) return; const sib = S.layers.filter(l => l.parent === a.parent); const i = sib.indexOf(a), j = i + dir; if (j < 0 || j >= sib.length) return; const other = sib[j];
  const block = (l) => l.type === 'group' ? [l, ...children(l)] : [l]; const A = block(a), B = block(other); const all = S.layers.filter(l => !A.includes(l)); let at = all.indexOf(other); if (dir > 0) at += B.length; all.splice(at, 0, ...A); S.layers = all; commit('move'); }
function dupSel() { const a = active(); if (!a) return; const copy = (l, parent) => { const c = cloneLayer(l); c.id = U.uid(); c.name = l.name + ' copy'; c.parent = parent; c.free = { ...c.free, v: verSeq++ }; return c; };
  const c = copy(a, a.parent); const idx = S.layers.indexOf(a); const kids = a.type === 'group' ? children(a).map(k => copy(k, c.id)) : []; S.layers.splice(idx, 0, c, ...kids); S.activeId = c.id; S.sel = new Set([c.id]); commit('duplicate'); }
function delSel() { const ls = selLayers().length ? selLayers() : (active() ? [active()] : []); if (!ls.length) return; const kill = new Set(); for (const l of ls) { kill.add(l.id); if (l.type === 'group') children(l).forEach(c => kill.add(c.id)); }
  S.layers = S.layers.filter(l => !kill.has(l.id)); S.activeId = null; S.sel.clear(); commit('delete'); toast(`Deleted ${kill.size} layer${kill.size > 1 ? 's' : ''}. Undo restores ${kill.size > 1 ? 'them' : 'it'}.`); }
function selectAll() { S.sel = new Set(S.layers.map(l => l.id)); refreshAll(); }
function copyMask() { const a = active(); if (!a || a.type === 'group') { toast('Choose a layer with a mask to copy.', true); return; } S.clipboard = layerMask(a).slice(); toast('Mask copied'); }
function pasteMask() { if (!S.clipboard) { toast('Copy a mask first.', true); return; } if (S.clipboard.length !== S.W * S.H) { toast('The copied mask no longer matches this artwork.', true); return; } applySelection(S.clipboard, 'add', 'paste mask'); }
function refine(kind) { const a = workingLayer(false); if (!a) { toast('Choose a layer to refine.', true); return; } if (a.locked) { toast('This layer is locked.', true); return; } const amt = +$('#refAmt').value; const m = a.mask;
  const alpha = new Uint8Array(S.W * S.H); const d = S.artData.data; for (let p = 0; p < alpha.length; p++) alpha[p] = d[p * 4 + 3];
  const area = Math.max(64, Math.round(amt * amt * 40));
  a.mask = kind === 'grow' ? M.grow(m, S.W, S.H, amt, alpha) : kind === 'shrink' ? M.shrink(m, S.W, S.H, amt) : kind === 'smooth' ? M.smooth(m, S.W, S.H, amt) : kind === 'holes' ? M.fillHoles(m, S.W, S.H, area) : M.removeSpecks(m, S.W, S.H, area); commit('refine ' + kind); }

/* ---------- mask panel ---------- */
function updateMaskPanel() { const a = active(); $('#workLayer').textContent = a ? a.name + (a.locked ? ' (locked)' : '') : 'First selection creates Layer 1'; if (a && a.type === 'layer') $('#layerContent').value = a.content; $('#opt-shape').classList.toggle('hide', !['rectangle', 'ellipse', 'polygon'].includes(S.tool)); }

/* ---------- design panel ---------- */
let dpKey = '';
function rangeCtl(meta, val, onSet, fmtPx) {
  const w = el('div', { class: 'ctl' }); const num = el('input', { type: 'number', min: meta.min, max: meta.max, step: meta.step }); num.value = +(+val).toFixed(3);
  const unit = el('span', {}, meta.unit === 'mm' ? `mm <span class="px">· ${Math.round(val * expPxPerMM())} px</span>` : meta.unit);
  const lab = el('div', { class: 'lab' }, `<span>${meta.label}</span>`); const v = el('span', { class: 'v' }); v.append(num, unit); lab.appendChild(v);
  const rng = el('input', { type: 'range', min: meta.min, max: meta.max, step: meta.step }); rng.value = val;
  const upd = (x, from) => { x = U.clamp(+x, meta.min, meta.max); if (isNaN(x)) return; if (from !== num) num.value = +x.toFixed(3); if (from !== rng) rng.value = x; if (meta.unit === 'mm') unit.querySelector('.px').textContent = `· ${Math.round(x * expPxPerMM())} px`; onSet(x); };
  num.oninput = () => upd(num.value, num); rng.oninput = () => upd(rng.value, rng); w.append(lab, rng); return w;
}
function checkCtl(label, val, onSet) { const l = el('label', { class: 'chk' }); const c = el('input', { type: 'checkbox' }); c.checked = !!val; c.onchange = () => onSet(c.checked); l.append(c, el('span', {}, label)); return l; }
function colorCtl(label, val, onSet) { const r = el('div', { class: 'row ctl' }, `<span class="grow" style="font-weight:600;font-size:12.5px">${label}</span>`); const c = el('input', { type: 'color' }); c.value = val; c.oninput = () => onSet(c.value); r.appendChild(c); return r; }
function selectCtl(label, opts, val, onSet) { const l = el('label', { class: 'ctl' }, `<div class="lab">${label}</div>`); const s = el('select'); for (const [v, t] of opts) s.appendChild(el('option', { value: v }, t)); s.value = val; s.onchange = () => onSet(s.value); l.appendChild(s); return l; }
function editable(L) { if (!L) return false; if (L.locked) { toast('This layer is locked. Unlock it to change its effects.', true); return false; } return true; }
function setFx(L, part, key, v, rebuild) { if (!editable(L)) { buildDesignPanel(true); return; } L[part][key] = v; if (part === 'free') L.free.v = verSeq++; commit('fx', L.id + part + key); if (rebuild) buildDesignPanel(true); }
function buildDesignPanel(force) {
  const L = active(); const key = [S.activeId, S.fxTab, L && L.lines.pattern, L && L.lines.guilloche, L && L.type, L && !!L.parts, S.fh.tool].join('|'); if (!force && key === dpKey) return; dpKey = key;
  $('#layerName').value = L ? L.name : ''; $('#layerName').disabled = !L; $('#groupNote').classList.toggle('hide', !(L && L.type === 'group')); $('#compNote').classList.toggle('hide', !(L && L.parts));
  $('#noLayerNote').classList.toggle('hide', !!L || S.fxTab === 'free');
  buildPresetBox(); const ro = L && L.parts; buildLinesTab(ro ? null : L); buildDotsTab(ro ? null : L); buildColorTab(ro ? null : L, !!ro); buildFreePanel();
}
function buildLinesTab(L) {
  const box = $('#tab-lines'); box.innerHTML = ''; if (!L) return; const fx = L.lines; const set = (k, v, rb) => setFx(L, 'lines', k, v, rb);
  box.appendChild(el('h4', {}, 'Vector line textures')); box.appendChild(checkCtl('Enable vector texture', fx.enabled, v => set('enabled', v)));
  const pr = el('div', { class: 'ctl' }, '<div class="lab">Pattern</div>'); const pb = el('button', { class: 'patbtn' }, `<span>${P.byId[fx.pattern].name}</span><span class="mut small">Browse ▸</span>`); pb.onclick = () => openPatterns(L); pr.appendChild(pb); box.appendChild(pr);
  const sel = el('select'); for (const p of P.list) sel.appendChild(el('option', { value: p.id }, p.name)); sel.value = fx.pattern; sel.onchange = () => { set('pattern', sel.value, true); if (!fx.enabled) set('enabled', true, true); }; box.appendChild(sel);
  box.appendChild(el('div', { class: 'small mut', style: 'margin:6px 0' }, P.byId[fx.pattern].desc));
  const q = el('div', { class: 'ctl' }, '<div class="lab">Quick detail</div>'); const seg = el('div', { class: 'seg' }); for (const [k, t] of [['fine', 'Fine'], ['balanced', 'Balanced'], ['bold', 'Bold']]) { const b = el('button', { title: k === 'fine' ? 'Small detailed marks and fine lines' : k === 'bold' ? 'Larger, bolder marks and thicker strokes' : 'Balanced linework for card-size printing' }, t); b.onclick = () => { if (!editable(L)) return; Object.assign(L.lines, P.quick[k]); commit('quick detail'); buildDesignPanel(true); }; seg.appendChild(b); } q.appendChild(seg); box.appendChild(q);
  const cs = P.byId[fx.pattern].c.split(' ');
  if (cs.includes('guilloche')) box.appendChild(selectCtl('Guilloché construction', [['braid', 'Interlaced ribbon'], ['rosette', 'Engine-turned rosette']], fx.guilloche, v => set('guilloche', v, true)));
  const main = ['size', 'gap', 'irr', 'mark', 'flow', 'spacing', 'thickness', 'direction', 'density'];
  const g1 = el('div', { class: 'grp' }, '<div class="gt">Size &amp; direction</div>'); for (const k of main) if (cs.includes(k)) g1.appendChild(rangeCtl(P.controls[k], fx[k], v => set(k, v))); box.appendChild(g1);
  if (/leopard|cheetah|zebra|tiger|snake|crocodile/.test(fx.pattern)) { const b = el('button', { style: 'width:100%' }, 'Naturalize pattern'); b.title = 'Gentle organic variation that keeps your scale, gap and colors'; b.onclick = () => { if (!editable(L)) return; Object.assign(L.lines, { flow: Math.max(fx.flow, 22), irr: Math.max(fx.irr, 35), cluster: Math.max(fx.cluster, 30), edge: Math.max(fx.edge, 30), sizeVar: Math.max(fx.sizeVar, 45) }); commit('naturalize'); buildDesignPanel(true); }; g1.appendChild(b); }
  const g2 = el('div', { class: 'grp' }, '<div class="gt">Card shading</div>'); g2.appendChild(checkCtl('Follow card shading — lines get thicker in shadows and thinner in highlights; they stop where they would be thinner than 1 px at 1200 DPI', fx.shading, v => set('shading', v)));
  g2.appendChild(rangeCtl({ label: 'Tone range', min: 0, max: 100, step: 1, unit: '%' }, fx.toneRange, v => set('toneRange', v))); g2.appendChild(rangeCtl({ label: 'Smoothing', min: 0, max: 100, step: 1, unit: '%' }, fx.smoothing, v => set('smoothing', v)));
  g2.appendChild(el('div', { class: 'small mut' }, 'Tone range sets how much widths change from highlights to shadows. Smoothing evens out grain so transitions stay gradual.')); box.appendChild(g2);
  const g3 = el('div', { class: 'grp' }, '<div class="gt">Color</div>'); g3.appendChild(colorCtl('Line color', fx.color, v => set('color', v))); g3.appendChild(rangeCtl({ label: 'Texture opacity', min: 0, max: 100, step: 1, unit: '%' }, fx.opacity, v => set('opacity', v))); box.appendChild(g3);
  const fine = ['roundness', 'stretch', 'coverage', 'veinVar', 'sizeVar', 'cluster', 'edge', 'seed', 'shape', 'length', 'minLen', 'cx', 'cy'].filter(k => cs.includes(k));
  const g4 = el('details', { class: 'grp help', open: '' }, '<summary>Fine-tune pattern</summary>'); g4.appendChild(checkCtl('Refined pattern geometry (smoother curves and rounded cells; off = classic)', fx.refined, v => set('refined', v)));
  for (const k of fine) { if (k === 'sizeVar' && main.includes(k)) continue; g4.appendChild(rangeCtl(P.controls[k], fx[k], v => set(k, k === 'seed' ? Math.round(v) : v))); if (k === 'seed') { const b = el('button', { class: 'small' }, '🎲 New variation'); b.onclick = () => { set('seed', Math.floor(Math.random() * 999), true); }; g4.appendChild(b); g4.appendChild(el('div', { class: 'small mut' }, 'Same settings always produce identical PNGs.')); } }
  if (cs.includes('invert')) g4.appendChild(checkCtl('Invert: fill gaps instead of cells', fx.invert, v => set('invert', v)));
  box.appendChild(g4);
}
function buildDotsTab(L) {
  const box = $('#tab-dots'); box.innerHTML = ''; box.appendChild(el('h4', {}, 'Dot Map'));
  const mk = el('button', { style: 'width:100%;margin:6px 0' }, 'Make a full-card Dot Map'); mk.onclick = () => { if (!needArt()) return; const l = addLayer(newLayerObj({ name: 'Dot Map', mask: M.full(S.W, S.H) })); l.dots.enabled = true; commit('full-card dot map'); buildDesignPanel(true); };
  if (!L) { box.appendChild(el('div', { class: 'small mut' }, 'Dot Map needs a selected mask layer. To map the whole card, create one here.')); box.appendChild(mk); return; }
  const dp = L.dots; const set = (k, v, rb) => setFx(L, 'dots', k, v, rb);
  box.appendChild(checkCtl('Enable Dot Map', dp.enabled, v => set('enabled', v))); box.appendChild(mk);
  box.appendChild(el('div', { class: 'note' }, dp.reverse ? 'Darker areas receive more dots. Export generates the dots at print resolution.' : 'Brighter areas receive more dots. Export generates the dots at print resolution.'));
  box.appendChild(rangeCtl({ label: 'Target dot coverage', min: 1, max: 90, step: 1, unit: '%' }, dp.coverage, v => set('coverage', v)));
  box.appendChild(checkCtl('Reverse tones', dp.reverse, v => set('reverse', v, true)));
  const g = el('div', { class: 'grp' }, '<div class="gt">Extra dither controls</div>');
  g.appendChild(selectCtl('Method', [['fs', 'Stochastic · Floyd–Steinberg'], ['atkinson', 'Atkinson (lighter, crisper)'], ['blue', 'Blue noise (even, no worms)'], ['bayer', 'Ordered · Bayer 8×8'], ['random', 'Random stipple'], ['halftone', 'Halftone dots (AM)']], dp.method, v => set('method', v, true)));
  if (dp.method === 'halftone') { g.appendChild(rangeCtl({ label: 'Halftone cell', min: 0.15, max: 4, step: 0.01, unit: 'mm' }, dp.cell, v => set('cell', v))); g.appendChild(rangeCtl({ label: 'Screen angle', min: 0, max: 90, step: 1, unit: '°' }, dp.angle, v => set('angle', v))); }
  else g.appendChild(rangeCtl({ label: 'Dot size (px at 1200 DPI)', min: 1, max: 12, step: 1, unit: 'px' }, dp.dotSize, v => set('dotSize', Math.round(v))));
  g.appendChild(colorCtl('Dot color', dp.color, v => set('color', v))); g.appendChild(rangeCtl({ label: 'Dot opacity', min: 0, max: 100, step: 1, unit: '%' }, dp.opacity, v => set('opacity', v)));
  g.appendChild(el('div', { class: 'small mut' }, 'Tip: tiny single-pixel dots may be below what your printer can lay down. Raise Dot size after a test print.')); box.appendChild(g);
}
function buildColorTab(L, readOnly) {
  const box = $('#tab-color'); box.innerHTML = ''; if (readOnly) return; const tgt = L ? L.color : S.globalColor;
  box.appendChild(el('h4', {}, L ? 'Layer artwork color' : 'Original artwork color')); box.appendChild(el('div', { class: 'small mut' }, L ? 'Adjusts the artwork inside this layer. Set Layer content to Artwork to export it as a color layer.' : 'No layer selected: these settings adjust the whole original artwork.'));
  const set = (k, v) => { if (L) setFx(L, 'color', k, v); else { S.globalColor[k] = v; commit('global color', 'gc' + k); } };
  const C = [['hue', 'Hue', -180, 180, 1, '°'], ['sat', 'Saturation', 0, 200, 1, '%'], ['bright', 'Brightness', -100, 100, 1, ''], ['contrast', 'Contrast', -100, 100, 1, '']];
  for (const [k, lab, mn, mx, st, u] of C) box.appendChild(rangeCtl({ label: lab, min: mn, max: mx, step: st, unit: u }, tgt[k], v => set(k, v)));
  box.appendChild(colorCtl('Artwork tint', tgt.tint, v => set('tint', v))); box.appendChild(rangeCtl({ label: 'Tint strength', min: 0, max: 100, step: 1, unit: '%' }, tgt.tintStr, v => set('tintStr', v)));
  box.appendChild(rangeCtl({ label: 'Artwork opacity', min: 0, max: 100, step: 1, unit: '%' }, tgt.opacity, v => set('opacity', v)));
  const rb = el('button', { style: 'width:100%;margin-top:8px' }, 'Reset artwork colors'); rb.onclick = () => { if (L) { if (!editable(L)) return; L.color = { ...R.colorDefaults }; } else S.globalColor = { ...R.colorDefaults }; commit('reset color'); buildDesignPanel(true); }; box.appendChild(rb);
}
function buildFreePanel() {
  const box = $('#tab-free'); if (!box) return; box.innerHTML = ''; const L = active(); const o = S.fh;
  if (L && L.parts) { box.appendChild(el('div', { class: 'note' }, 'Merged layers are read-only.')); return; }
  box.appendChild(el('h4', {}, 'Freehand pattern tools')); box.appendChild(el('div', { class: 'small mut', style: 'margin-bottom:6px' }, 'Draw directly on the card. Strokes are stored as vectors in millimetres and rendered crisp at export resolution.' + (L ? '' : ' Drawing without a layer creates a full-card “Freehand” layer.')));
  const grid = el('div', { class: 'fhgrid' }); for (const t of FH.tools) { const b = el('button', { class: o.tool === t.id ? 'on' : '', title: t.desc + (t.key ? ` (${t.key})` : '') }, `<svg viewBox="0 0 24 24" style="width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block;margin:0 auto 2px">${ICON[t.id === 'erase' ? 'fherase' : t.id] || ''}</svg>${t.name}`); b.onclick = () => setFhTool(t.id); grid.appendChild(b); } box.appendChild(grid);
  box.appendChild(el('div', { class: 'note' }, FH.tools.find(t => t.id === o.tool).desc));
  const set = (k, v, rb) => { o[k] = v; if (rb) buildFreePanel(); drawOverlay(); };
  const t = o.tool; const g = el('div', { class: 'grp' }, '<div class="gt">Brush</div>');
  const need = { thickness: !['beads', 'flow', 'erase'].includes(t), size: ['hatch', 'zigzag', 'wave', 'loops', 'scales', 'beads', 'spray', 'erase', 'patch'].includes(t), spacing: ['rake', 'hatch', 'zigzag', 'wave', 'loops', 'beads', 'echo'].includes(t), count: ['rake', 'scales', 'spray', 'echo', 'spiro'].includes(t), angle: t === 'hatch', smooth: !['spray', 'erase', 'spiro'].includes(t), jitter: !['spray', 'erase', 'spiro', 'flow'].includes(t) };
  const sizeLabel = { hatch: 'Tick length', zigzag: 'Amplitude', wave: 'Amplitude', loops: 'Loop size', scales: 'Scale size', beads: 'Bead diameter', spray: 'Spray radius', erase: 'Eraser radius', patch: 'Cell size (cell patterns)' }[t] || 'Size';
  const countLabel = { rake: 'Lines', scales: 'Rows', spray: 'Dots per move', echo: 'Echo copies', spiro: 'Layers' }[t] || 'Count';
  if (need.thickness) g.appendChild(rangeCtl({ label: t === 'spray' ? 'Dot diameter' : 'Line thickness', min: 0.03, max: 3, step: 0.01, unit: 'mm' }, o.thickness, v => set('thickness', v)));
  if (need.size) g.appendChild(rangeCtl({ label: sizeLabel, min: 0.1, max: 30, step: 0.05, unit: 'mm' }, o.size, v => set('size', v)));
  if (need.spacing) g.appendChild(rangeCtl({ label: 'Spacing', min: 0.1, max: 10, step: 0.05, unit: 'mm' }, o.spacing, v => set('spacing', v)));
  if (need.count) g.appendChild(rangeCtl({ label: countLabel, min: 1, max: t === 'spray' ? 40 : 20, step: 1, unit: '' }, o.count, v => set('count', Math.round(v))));
  if (need.angle) g.appendChild(rangeCtl({ label: 'Tick angle', min: 0, max: 180, step: 1, unit: '°' }, o.angle, v => set('angle', v)));
  if (t === 'spiro') { g.appendChild(rangeCtl({ label: 'Lobes', min: 2, max: 40, step: 1, unit: '' }, o.lobes, v => set('lobes', Math.round(v)))); g.appendChild(rangeCtl({ label: 'Loop depth', min: 0, max: 100, step: 1, unit: '%' }, o.ratio, v => set('ratio', v))); }
  if (t === 'pen') { g.appendChild(checkCtl('Pressure / speed sets width', o.pressure, v => set('pressure', v))); g.appendChild(checkCtl('Taper stroke ends', o.taper, v => set('taper', v))); }
  if (need.smooth) g.appendChild(rangeCtl({ label: 'Stabilizer', min: 0, max: 100, step: 1, unit: '%' }, o.smoothing, v => set('smoothing', v)));
  if (need.jitter) g.appendChild(rangeCtl({ label: 'Hand jitter', min: 0, max: 100, step: 1, unit: '%' }, o.jitter, v => set('jitter', v)));
  if (t === 'patch') { g.appendChild(selectCtl('Patch pattern', P.list.map(p => [p.id, p.name]), o.patchPattern, v => set('patchPattern', v))); g.appendChild(rangeCtl({ label: 'Patch direction', min: 0, max: 180, step: 1, unit: '°' }, o.patchDir, v => set('patchDir', v))); g.appendChild(rangeCtl({ label: 'Patch spacing', min: 0.1, max: 6, step: 0.05, unit: 'mm' }, o.patchSpacing, v => set('patchSpacing', v))); }
  box.appendChild(g);
  if (!['erase', 'flow', 'patch'].includes(t) || t === 'patch') { const gs = el('div', { class: 'grp' }, '<div class="gt">Symmetry</div>'); gs.appendChild(selectCtl('Mode', [['none', 'Off'], ['mirrorV', 'Mirror left / right'], ['mirrorH', 'Mirror top / bottom'], ['quad', 'Four-way mirror'], ['radial', 'Radial (rotate copies)'], ['kaleido', 'Kaleidoscope']], o.sym, v => set('sym', v, true)));
    if (['radial', 'kaleido'].includes(o.sym)) gs.appendChild(rangeCtl({ label: 'Segments', min: 2, max: 24, step: 1, unit: '' }, o.symN, v => set('symN', Math.round(v)))); gs.appendChild(el('div', { class: 'small mut' }, 'Mirrors around the card centre.')); box.appendChild(gs); }
  if (L) { const f = L.free; const sl = (k, v, rb) => setFx(L, 'free', k, v, rb); const gl = el('div', { class: 'grp' }, `<div class="gt">This layer's freehand · ${f.strokes.length} strokes · ${f.guides.length} guides · ${f.patches.length} patches</div>`);
    gl.appendChild(colorCtl('Ink color', f.color, v => sl('color', v))); gl.appendChild(rangeCtl({ label: 'Freehand opacity', min: 0, max: 100, step: 1, unit: '%' }, f.opacity, v => sl('opacity', v)));
    gl.appendChild(checkCtl('Clip freehand to this layer’s mask', f.clip, v => sl('clip', v)));
    if (t === 'flow' || f.guides.length) { gl.appendChild(rangeCtl({ label: 'Flow line spacing', min: 0.2, max: 6, step: 0.05, unit: 'mm' }, f.flowSpacing, v => sl('flowSpacing', v))); gl.appendChild(rangeCtl({ label: 'Flow line thickness', min: 0.03, max: 2, step: 0.01, unit: 'mm' }, f.flowThickness, v => sl('flowThickness', v)));
      gl.appendChild(checkCtl('Show guide strokes while drawing', o.showGuides, v => { o.showGuides = v; drawOverlay(); })); const cg = el('button', { class: 'small' }, 'Clear guides'); cg.onclick = () => { if (!editable(L)) return; L.free.guides = []; L.free.v = verSeq++; commit('clear guides'); buildFreePanel(); }; gl.appendChild(cg); }
    const row = el('div', { class: 'seg', style: 'margin-top:8px' }); const ul = el('button', {}, 'Remove last stroke'); ul.onclick = () => { if (!editable(L)) return; const lists = [f.strokes, f.guides, f.patches]; let best = null; for (const li of lists) if (li.length) best = li; if (!best) return; best.pop(); f.v = verSeq++; commit('remove stroke'); buildFreePanel(); };
    const ca = el('button', {}, 'Clear all freehand'); ca.onclick = () => { if (!editable(L)) return; L.free = { ...L.free, strokes: [], guides: [], patches: [], v: verSeq++ }; commit('clear freehand'); buildFreePanel(); toast('Freehand cleared. Undo brings it back.'); };
    row.append(ul, ca); gl.appendChild(row); box.appendChild(gl); }
}

/* ---------- pattern browser ---------- */
const thumbCache = new Map();
function patThumb(id) { if (thumbCache.has(id)) return thumbCache.get(id); const c = U.canvas(256, 172); const p = { ...P.defaults, pattern: id, spacing: 1.2, thickness: 0.28, size: 4, gap: 0.35, length: 10, shape: 45, irr: 20, minLen: 0, cx: 50, cy: 50 }; try { const geo = P.generate(p, 32, 21.5, null); if (id === 'interference') geo.fieldShade = 0; R.drawGeo(c.getContext('2d'), geo, { sx: 8, sy: 8, color: '#1d1b26', Wmm: 32, Hmm: 21.5 }); } catch (e) { console.error(id, e); } thumbCache.set(id, c); return c; }
let patTarget = null;
function openPatterns(L) { patTarget = L; $('#patSearch').value = ''; renderPatterns(''); $('#mPatterns').classList.add('act'); setTimeout(() => $('#patSearch').focus(), 50); }
function renderPatterns(q) { const box = $('#patGroups'); box.innerHTML = ''; q = q.toLowerCase(); let any = false; const groups = [...new Set(P.list.map(p => p.group))];
  for (const gname of groups) { const items = P.list.filter(p => p.group === gname && (p.name + ' ' + p.desc + ' ' + gname).toLowerCase().includes(q)); if (!items.length) continue; any = true; box.appendChild(el('h4', { style: 'margin-top:10px' }, gname)); const grid = el('div', { class: 'patgrid' });
    for (const p of items) { const b = el('button', { class: patTarget && patTarget.lines.pattern === p.id ? 'on' : '', title: p.desc }); const tc = patThumb(p.id); const c = U.canvas(256, 172); c.getContext('2d').drawImage(tc, 0, 0); b.append(c, el('span', {}, p.name)); b.onclick = () => { if (patTarget && editable(patTarget)) { patTarget.lines.pattern = p.id; patTarget.lines.enabled = true; commit('pattern'); buildDesignPanel(true); } $('#mPatterns').classList.remove('act'); }; grid.appendChild(b); }
    box.appendChild(grid); } $('#patNone').classList.toggle('hide', any); }

/* ---------- export ---------- */
function exportItems() { const items = []; if (!S.src) return items; if (S.origVisible) items.push({ kind: 'orig', name: 'Original artwork' }); for (const l of drawOrder()) { if (!effVisible(l)) continue; if (l.type === 'group' && !hasTexture(l)) continue; items.push({ kind: 'layer', l, name: l.name }); } return items; }
function updateExportPanel() {
  const dpi = +$('#expDPI').value; const w = Math.round(S.card.w * dpi / 25.4), h = Math.round(S.card.h * dpi / 25.4); const b = bleedMM(); const bw = Math.round((S.card.w + 2 * b) * dpi / 25.4), bh = Math.round((S.card.h + 2 * b) * dpi / 25.4);
  $('#sizeInfo').textContent = `At ${dpi} DPI that is ${w} × ${h} px${b ? ` (${bw} × ${bh} px with bleed)` : ''}. Upscaling artwork cannot recreate missing detail.`;
  const items = exportItems(); $('#expSummary').textContent = `${items.length} visible item${items.length === 1 ? '' : 's'} · ${dpi} DPI PNG`; $('#expStatus').textContent = items.length ? 'Will export: ' + items.map(i => i.name).join(', ') : '0 visible layers'; $('#downloadBtn').disabled = !items.length;
  const ul = $('#checks'); ul.innerHTML = ''; const add = (cls, t) => ul.appendChild(el('li', { class: cls }, t));
  if (!S.src) { $('#checkTitle').textContent = 'Output check · import artwork to begin'; return; }
  const [, , cw, ch] = cropRect(); const eff = Math.min(cw / (S.card.w / 25.4), ch / (S.card.h / 25.4)); const ar1 = cw / ch, ar2 = S.card.w / S.card.h; let issues = 0;
  if (eff >= 600) add('ok', `Artwork resolution about ${Math.round(eff)} DPI at trim size.`); else if (eff >= 300) { add('warn', `Artwork is about ${Math.round(eff)} DPI; it will be upscaled to ${dpi} DPI.`); issues++; } else { add('bad', `Artwork is only about ${Math.round(eff)} DPI. Expect soft color edges.`); issues++; }
  if (Math.abs(ar1 / ar2 - 1) > 0.015) { add('warn', `Artwork aspect (${ar1.toFixed(3)}) differs from the card (${ar2.toFixed(3)}); it will be stretched to fit. Trim bleed or change the canvas size.`); issues++; } else add('ok', 'Artwork matches the card proportions.');
  if (!items.length) { add('bad', 'No visible layers to export.'); issues++; } else add('ok', `${items.length} file${items.length > 1 ? 's' : ''} on one registered frame.`);
  const empty = items.filter(i => i.l && i.l.type === 'layer' && !i.l.parts && M.isEmpty(i.l.mask)); if (empty.length) { add('warn', 'Empty mask: ' + empty.map(i => i.l.name).join(', ')); issues++; }
  const minMM = 25.4 / dpi; const thin = items.filter(i => i.l && i.l.lines.enabled && i.l.lines.thickness < minMM * 1.5 && !/cellular|snake|croc|leopard|cheetah|zebra|tiger/.test(i.l.lines.pattern)); if (thin.length) { add('warn', `Very thin lines (under ${(minMM * 1.5).toFixed(3)} mm) on: ${thin.map(i => i.l.name).join(', ')}.`); issues++; }
  if (b > 0) add('ok', `Bleed ${U.fmt(b)} mm per edge using edge-pixel extension.`);
  if (S.expMode === 'sheet') { const L = sheetLayout(); if (!L.fits) { add('bad', 'Print sheet: the card grid does not fit inside the margins.'); issues++; } else add('ok', `Print sheet: ${S.sheet.cols * S.sheet.rows} cards on ${PAGE_SIZES[S.sheet.page][2].split(' ·')[0]}.`); drawSheetPreview(); }
  $('#checkTitle').textContent = issues ? `Output check · ${issues} thing${issues > 1 ? 's' : ''} to review` : 'Output check · ready';
}
/* render every export item at dpi; returns canvases with bleed */
async function renderExport(dpi, opt) {
  const items = exportItems(); const pxmm = dpi / 25.4; const w = Math.round(S.card.w * pxmm), h = Math.round(S.card.h * pxmm); const bleedPx = Math.round((opt.bleedMM || 0) * pxmm); const crisp = opt.crisp;
  const [cx, cy, cw, ch] = cropRect(); const artC = U.canvas(w, h); const ag = artC.getContext('2d'); ag.imageSmoothingQuality = 'high'; ag.drawImage(S.src, cx, cy, cw, ch, 0, 0, w, h);
  const T = { w, h, sx: w / S.card.w, sy: h / S.card.h, exp: true, crisp, artCanvas: artC }; const artData = () => ag.getImageData(0, 0, w, h);
  const merged = opt.merged ? U.canvas(w, h) : null; const out = []; let n = 0; const pad = (x) => String(x).padStart(2, '0');
  for (const it of items) {
    busy(true, `Rendering ${it.name} at ${dpi} DPI…`); await nextFrame(); let c;
    if (it.kind === 'orig') { c = U.canvas(w, h); c.getContext('2d').putImageData(R.adjust(artData(), S.globalColor), 0, 0); }
    else { const l = it.l;
      if (hasTexture(l)) { const r = renderFx(l, T); c = U.canvas(w, h); const g = c.getContext('2d'); for (const k of ['dots', 'lines', 'fh']) if (r[k]) { g.globalAlpha = opacityOf(l, k); g.drawImage(r[k], 0, 0); } g.globalAlpha = 1; }
      else if (l.content === 'artwork') { let base; if (l.art) { const t = U.canvas(l.art.width, l.art.height); t.getContext('2d').putImageData(l.art, 0, 0); const t2 = U.canvas(w, h); const g2 = t2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(t, 0, 0, w, h); base = g2.getImageData(0, 0, w, h); } else base = artData();
        base = R.adjust(R.adjust(base, S.globalColor), l.color); c = U.canvas(w, h); c.getContext('2d').putImageData(base, 0, 0); clipTo(c, maskAt(l, T)); }
      else { c = U.canvas(w, h); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); clipTo(c, maskAt(l, T)); if (crisp) R.threshold(c); } }
    if (merged) merged.getContext('2d').drawImage(c, 0, 0);
    out.push({ name: it.name, file: it.kind === 'orig' ? `${pad(n++)}_Original_artwork.png` : `${pad(n++)}_${U.safeName(it.l.name)}.png`, c: R.bleed(c, bleedPx) });
  }
  return { items: out, merged: merged ? R.bleed(merged, bleedPx) : null, w, h, bleedPx };
}
async function doExport() {
  if (!needArt()) return; if (!exportItems().length) { toast('Nothing visible to export.', true); return; }
  if (S.expMode === 'sheet') return doSheetExport();
  const dpi = +$('#expDPI').value; busy(true, 'Preparing artwork…'); await nextFrame();
  try {
    const r = await renderExport(dpi, { bleedMM: bleedMM(), crisp: $('#expCrisp').checked, merged: $('#expMerged').checked }); const files = [];
    for (const it of r.items) { busy(true, `Encoding ${it.name}…`); await nextFrame(); files.push({ name: it.file, data: await U.canvasToPNG(it.c, dpi) }); }
    if (r.merged) { busy(true, 'Combining…'); await nextFrame(); files.push({ name: 'all_visible_layers_combined.png', data: await U.canvasToPNG(r.merged, dpi) }); }
    if ($('#expProject').checked) files.push({ name: U.safeName(S.projName) + '.cardlab.json', data: new TextEncoder().encode(await projectJSON()) });
    const base = U.safeName(S.projName);
    busy(false); const ok = files.length === 1 ? await U.download(new Blob([files[0].data], { type: 'image/png' }), base + '_' + files[0].name) : await U.download(U.zip(files), `${base}_${dpi}dpi_layers.zip`);
    if (ok) toast(`Exported ${files.length} file${files.length > 1 ? 's' : ''}.`);
  } catch (e) { console.error(e); toast('Export failed: ' + e.message, true); }
  busy(false);
}

/* ---------- project files ---------- */
function idToURL(id) { const c = U.canvas(id.width, id.height); c.getContext('2d').putImageData(id, 0, 0); return c.toDataURL('image/png'); }
function urlToId(url, W, H) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const c = U.canvas(W, H), g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H); res(g.getImageData(0, 0, W, H)); }; im.onerror = rej; im.src = url; }); }
function serLayer(l) { return { id: l.id, name: l.name, type: l.type, parent: l.parent, visible: l.visible, locked: l.locked, content: l.content, hue: l.hue, collapsed: !!l.collapsed, lines: l.lines, dots: l.dots, color: l.color, free: { ...l.free, v: undefined },
  mask: l.type === 'group' || !l.mask ? null : M.encode(l.mask, S.W, S.H), art: l.art ? idToURL(l.art) : null, parts: l.parts ? l.parts.map(serLayer) : null }; }
async function projectJSON() {
  return JSON.stringify({ format: 'card-surface-lab', version: 1, app: APP_NAME, savedAt: new Date().toISOString(), name: S.projName, card: S.card, crop: S.crop, origVisible: S.origVisible, globalColor: S.globalColor,
    export: currentExportSettings(), srcName: S.srcName, artwork: S.src.toDataURL('image/png'), W: S.W, H: S.H, layers: S.layers.map(serLayer) });
}
async function saveProject() { if (!needArt()) return; busy(true, 'Saving project…'); await nextFrame(); try { const j = await projectJSON(); busy(false); if (!(await U.download(new Blob([j], { type: 'application/json' }), U.safeName(S.projName) + '.cardlab.json'))) return; S.dirty = false; $('#saveDot').classList.add('saved'); $('#saveState').textContent = '· Saved ' + new Date().toLocaleTimeString(); } catch (e) { toast('Save failed: ' + e.message, true); } busy(false); }
async function loadProjectText(text) {
  const d = JSON.parse(text); if (d.format !== 'card-surface-lab') throw new Error('This is not a ' + APP_NAME + ' project file.');
  busy(true, 'Opening project…'); await nextFrame();
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Artwork in the project could not be read.')); i.src = d.artwork; });
  S.src = null; S.layers = []; S.W = 0; S.H = 0; S.card = { ...d.card }; S.crop = d.crop || 0; syncUnitFields(); $('#cropMM').value = S.crop || 3;
  setArtwork(im, d.srcName, true); S.projName = d.name || 'Project';
  S.origVisible = d.origVisible !== false; S.globalColor = { ...R.colorDefaults, ...d.globalColor };
  if (d.export) applyExportSettings({ ...currentExportSettings(), ...d.export, card: { ...S.card } });
  const deser = async (s) => { const l = newLayerObj({ ...s, lines: { ...P.defaults, ...s.lines }, dots: { ...R.dotDefaults, ...s.dots }, color: { ...R.colorDefaults, ...s.color }, free: { strokes: [], guides: [], patches: [], color: '#000000', opacity: 100, clip: true, flowSpacing: 0.8, flowThickness: 0.12, ...s.free, v: verSeq++ }, mask: null, art: null, parts: null });
    l.mask = s.mask ? await M.decode(s.mask, S.W, S.H) : (s.type === 'group' ? null : M.empty(S.W, S.H)); if (s.art) l.art = await urlToId(s.art, S.W, S.H); if (s.parts) l.parts = await Promise.all(s.parts.map(deser)); return l; };
  S.layers = await Promise.all((d.layers || []).map(deser)); layerSeq = S.layers.length; S.activeId = S.layers[0] ? S.layers[0].id : null; S.sel = new Set(S.activeId ? [S.activeId] : []);
  resetHistory(); S.dirty = false; $('#saveDot').classList.add('saved'); $('#saveState').textContent = '· Opened'; refreshAll(true); busy(false); toast('Project opened');
}
async function openProjectFile(file) { try { await loadProjectText(await file.text()); } catch (e) { busy(false); toast(e.message, true); } }

/* ---------- local recovery (IndexedDB) ---------- */
const IDB = { db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { try { const r = indexedDB.open('card-surface-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('drafts'); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async op(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('drafts', mode); const st = tx.objectStore('drafts'); const rq = fn(st); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); },
  put(k, v) { return this.op('readwrite', s => s.put(v, k)); }, get(k) { return this.op('readonly', s => s.get(k)); }, del(k) { return this.op('readwrite', s => s.delete(k)); } };
const scheduleRecovery = U.debounce(async () => { if (!$('#recoveryOn').checked || !S.src) return; try { const json = await projectJSON(); await IDB.put('draft', { t: Date.now(), name: S.projName, json }); updateRecoveryInfo(); } catch (e) { /* storage unavailable or full */ } }, 5000);
async function updateRecoveryInfo() { try { const d = await IDB.get('draft'); $('#recoverBtn').disabled = !d; $('#recoveryInfo').textContent = d ? `Draft “${d.name}” from ${new Date(d.t).toLocaleString()} (${(d.json.length / 1e6).toFixed(1)} MB).` : 'No recovery draft.'; return d; } catch (e) { $('#recoveryInfo').textContent = 'Local storage is unavailable in this browser context.'; return null; } }

/* ---------- feedback ---------- */
function fbReport() { const env = $('#fbEnv').checked ? `\n\nEnvironment: ${navigator.userAgent}\nViewport: ${innerWidth}×${innerHeight} @${devicePixelRatio}x\nApp: ${APP_NAME}` : ''; return `Type: ${$('#fbType').value}\nImpact: ${$('#fbSev').value}\nSummary: ${$('#fbSum').value}\n\nDetails:\n${$('#fbDet').value}\n\nSteps:\n${$('#fbSteps').value}${env}`; }

/* ---------- demo art + landing hero ---------- */
function makeDemoArt(w, h) {
  const c = U.canvas(w, h), g = c.getContext('2d'); const s = w / 635; const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#2b1055'); bg.addColorStop(0.55, '#7597de'); bg.addColorStop(1, '#f6d365'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4af37'; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.beginPath(); g.roundRect(22 * s, 22 * s, w - 44 * s, h - 44 * s, 26 * s); g.fill();
  const sun = g.createRadialGradient(w * 0.62, h * 0.33, 10 * s, w * 0.62, h * 0.33, 150 * s); sun.addColorStop(0, '#fff6c8'); sun.addColorStop(0.4, '#ffb347'); sun.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a6b'; g.beginPath(); g.moveTo(22 * s, h * 0.6); g.lineTo(w * 0.25, h * 0.4); g.lineTo(w * 0.45, h * 0.55); g.lineTo(w * 0.7, h * 0.36); g.lineTo(w - 22 * s, h * 0.58); g.lineTo(w - 22 * s, h * 0.66); g.lineTo(22 * s, h * 0.66); g.fill();
  g.fillStyle = '#21183f'; g.beginPath(); g.moveTo(22 * s, h * 0.66); g.lineTo(w * 0.3, h * 0.5); g.lineTo(w * 0.55, h * 0.64); g.lineTo(w * 0.8, h * 0.52); g.lineTo(w - 22 * s, h * 0.62); g.lineTo(w - 22 * s, h * 0.7); g.lineTo(22 * s, h * 0.7); g.fill();
  g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(w * 0.42, h * 0.42, 70 * s, 42 * s, -0.4, 0, U.TAU); g.fill(); g.beginPath(); g.moveTo(w * 0.36, h * 0.4); g.lineTo(w * 0.2, h * 0.28); g.lineTo(w * 0.33, h * 0.44); g.fill(); g.beginPath(); g.moveTo(w * 0.5, h * 0.38); g.lineTo(w * 0.72, h * 0.22); g.lineTo(w * 0.52, h * 0.44); g.fill();
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(40 * s, 36 * s, w - 80 * s, 56 * s, 12 * s); g.fill(); g.fillStyle = '#21183f'; g.font = `bold ${30 * s}px system-ui,sans-serif`; g.fillText('Aurora Drake', 58 * s, 75 * s); g.font = `bold ${22 * s}px system-ui,sans-serif`; g.fillText('HP 120', w - 160 * s, 74 * s);
  g.fillStyle = 'rgba(255,250,235,.95)'; g.beginPath(); g.roundRect(40 * s, h * 0.72, w - 80 * s, h * 0.22, 14 * s); g.fill(); g.fillStyle = '#5b4b8a'; for (let i = 0; i < 5; i++) g.fillRect(64 * s, h * 0.75 + i * 26 * s, (w - 128 * s) * (i === 4 ? 0.5 : 1), 9 * s);
  return c;
}
function drawHero() { const c = $('#heroCanvas'); if (!c) return; const g = c.getContext('2d'); const art = makeDemoArt(635, 880); g.drawImage(art, 0, 0);
  const geo = P.generate({ ...P.defaults, pattern: 'guilloche', guilloche: 'rosette', spacing: 0.9, length: 7, shape: 60, cx: 62, cy: 33, thickness: 0.1 }, 63.5, 88, null);
  const t = U.canvas(635, 880); R.drawGeo(t.getContext('2d'), geo, { sx: 10, sy: 10, color: '#ffffff', Wmm: 63.5, Hmm: 88 }); const tg = t.getContext('2d'); tg.globalCompositeOperation = 'destination-in'; tg.fillRect(22, 100, 591, 520); g.globalAlpha = 0.55; g.drawImage(t, 0, 0); g.globalAlpha = 1;
  const g2 = P.generate({ ...P.defaults, pattern: 'dragon-scales', size: 2.2, thickness: 0.12, shape: 40 }, 63.5, 88, null); const t2 = U.canvas(635, 880); R.drawGeo(t2.getContext('2d'), g2, { sx: 10, sy: 10, color: '#ffe9a8', Wmm: 63.5, Hmm: 88 }); const t2g = t2.getContext('2d'); t2g.globalCompositeOperation = 'destination-in'; t2g.beginPath(); t2g.ellipse(266, 370, 75, 45, -0.4, 0, U.TAU); t2g.fill(); g.globalAlpha = 0.8; g.drawImage(t2, 0, 0); g.globalAlpha = 1; }

/* ---------- import layers ---------- */
async function importLayers(files) {
  if (!needArt()) return; const mode = $('#importMode').value; const [cx, cy, cw, ch] = cropRect(); let added = 0;
  for (const f of files) { try { const im = await loadImageFile(f); const w = im.naturalWidth, h = im.naturalHeight; let sxr;
      if (Math.abs(w - S.srcW) <= 1 && Math.abs(h - S.srcH) <= 1) sxr = [cx, cy, cw, ch]; else if (Math.abs(w - cw) <= 1 && Math.abs(h - ch) <= 1) sxr = [0, 0, w, h];
      else { toast(`${f.name}: ${w} × ${h} px doesn't match the original (${S.srcW} × ${S.srcH}) or trimmed (${cw} × ${ch}) size.`, true); continue; }
      const c = U.canvas(S.W, S.H), g = c.getContext('2d'); g.drawImage(im, sxr[0], sxr[1], sxr[2], sxr[3], 0, 0, S.W, S.H); const id = g.getImageData(0, 0, S.W, S.H); const d = id.data; const m = new Uint8Array(S.W * S.H);
      for (let p = 0; p < m.length; p++) { const i = p * 4, a = d[i + 3], lum = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; m[p] = (mode === 'artwork' ? a >= 16 : mode === 'alpha' ? a >= 128 : mode === 'dark' ? a >= 128 && lum < 0.5 : a >= 128 && lum >= 0.5) ? 255 : 0; }
      const l = newLayerObj({ name: f.name.replace(/\.[^.]+$/, ''), mask: m, content: mode === 'artwork' ? 'artwork' : 'mask', art: mode === 'artwork' ? id : null }); addLayer(l); added++;
    } catch (e) { toast(e.message, true); } }
  if (added) { commit('import layers'); toast(`Imported ${added} layer${added > 1 ? 's' : ''}.`); }
}

/* ---------- themes ---------- */
const THEMES = [['system', 'Theme: System'], ['light', 'Theme: Light'], ['dark', 'Theme: Dark'], ['pixel', 'Theme: Pixel art'], ['tokyo', 'Theme: Future Tokyo']];
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme(pref) {
  if (!THEMES.some(t => t[0] === pref)) pref = 'system';
  const resolved = pref === 'system' ? (darkMQ && darkMQ.matches ? 'dark' : 'light') : pref;
  document.body.dataset.theme = resolved; document.body.dataset.themePref = pref; $$('.themesel').forEach(s => s.value = pref);
  checker = null; scheduleRender(); drawOverlay();
}
function initThemes() {
  $$('.themesel').forEach(sel => { sel.innerHTML = ''; for (const [v, t] of THEMES) sel.appendChild(el('option', { value: v }, t)); sel.onchange = () => { try { localStorage.setItem('csl-theme', sel.value); } catch (e) { } applyTheme(sel.value); }; });
  let pref = null; try { pref = localStorage.getItem('csl-theme'); } catch (e) { }
  applyTheme(pref || 'system');
  if (darkMQ) { const f = () => { if (document.body.dataset.themePref === 'system') applyTheme('system'); }; if (darkMQ.addEventListener) darkMQ.addEventListener('change', f); else if (darkMQ.addListener) darkMQ.addListener(f); }
}

/* ---------- wiring ---------- */
function wire() {
  // routing
  const route = () => { const st = location.hash === '#studio'; $('#home').classList.toggle('act', !st); $('#studio').classList.toggle('act', st); if (st) { setTimeout(() => { if (S.src) fitView(); drawOverlay(); }, 30); } };
  window.addEventListener('hashchange', route); $$('[data-go]').forEach(b => b.onclick = () => { location.hash = '#studio'; }); route();
  // theme
  initThemes();
  // steps & tabs
  $$('#steps button').forEach(b => b.onclick = () => setStep(b.dataset.step)); $$('#fxTabs button').forEach(b => b.onclick = () => setFxTab(b.dataset.tab));
  $('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
  // files
  const pickArt = () => $('#fArt').click(); $('#chooseArtBtn').onclick = pickArt; $('#importArtBtn').onclick = pickArt;
  $('#fArt').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await loadImageFile(f); if (setArtwork(im, f.name)) { const h = bleedHint(); if (h && h.kind === 'bleed') toast(`This artwork seems to include about ${h.mm} mm of bleed. Trim it under the canvas.`); } } catch (er) { toast(er.message, true); } };
  $('#demoBtn').onclick = () => { setArtwork(makeDemoArt(1500, 2079), 'Sample card.png'); toast('Sample card loaded. Try Magic Wand on the red dragon.'); };
  $('#openBtn').onclick = $('#openBtn2').onclick = () => $('#fProject').click(); $('#saveBtn').onclick = $('#saveBtn2').onclick = saveProject;
  $('#fProject').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openProjectFile(f); };
  $('#importLayersBtn').onclick = () => { if (needArt()) $('#fLayers').click(); }; $('#fLayers').onchange = (e) => { const fs = [...e.target.files]; e.target.value = ''; importLayers(fs); };
  const dz = $('#viewport'); dz.addEventListener('dragover', (e) => { e.preventDefault(); $('#drop').classList.add('over'); }); dz.addEventListener('dragleave', () => $('#drop').classList.remove('over'));
  dz.addEventListener('drop', async (e) => { e.preventDefault(); $('#drop').classList.remove('over'); const f = [...e.dataTransfer.files]; if (!f.length) return; if (/json/.test(f[0].type) || /\.json$/i.test(f[0].name)) return openProjectFile(f[0]); if (!S.src) { try { setArtwork(await loadImageFile(f[0]), f[0].name); } catch (er) { toast(er.message, true); } } else importLayers(f); });
  // layers panel
  $('#fullCardBtn').onclick = () => { if (!needArt()) return; addLayer(newLayerObj({ name: 'Full card', mask: M.full(S.W, S.H) })); commit('full card'); toast('Full card created. Further selections edit this same layer.'); };
  $('#groupBtn').onclick = groupSel; $('#ungroupBtn').onclick = ungroupSel; $('#mergeBtn').onclick = () => mergeSel(false); $('#mergeKeepBtn').onclick = () => mergeSel(true);
  $('#selAllBtn').onclick = selectAll; $('#deselBtn').onclick = () => { S.sel.clear(); refreshAll(); }; $('#upBtn').onclick = () => moveSel(-1); $('#downBtn').onclick = () => moveSel(1); $('#dupBtn').onclick = dupSel; $('#delBtn').onclick = delSel;
  $('#origEye').onclick = () => { S.origVisible = !S.origVisible; commit('original visibility'); };
  // mask panel
  const ts = $('#toolSel'); for (const t of TOOLS) ts.appendChild(el('option', { value: t.id }, t.label)); ts.onchange = () => setTool(ts.value);
  $('#layerContent').onchange = () => { const a = active(); if (a && a.type === 'layer') { if (!editable(a)) return; a.content = $('#layerContent').value; commit('content'); } };
  $('#newLayerBtn').onclick = () => { if (!needArt()) return; addLayer(newLayerObj()); commit('new layer'); };
  $('#selOutside').onchange = (e) => { S.selOutside = e.target.checked; };
  $('#invertBtn').onclick = () => { const a = workingLayer(false); if (!a) { toast('Choose a layer first.', true); return; } if (a.locked) { toast('This layer is locked.', true); return; } a.mask = M.invert(a.mask); commit('invert'); };
  $$('[data-refine]').forEach(b => b.onclick = () => refine(b.dataset.refine)); $('#copyMaskBtn').onclick = copyMask; $('#pasteMaskBtn').onclick = pasteMask;
  for (const id of ['wandTol', 'crSim', 'brushSize', 'toneLo', 'toneHi', 'toneSm', 'refAmt']) { const a = $('#' + id), b = $('#' + id + 'R'); const f = (src) => { const v = src.value; if (src === a) b.value = v; else a.value = v; if (id === 'crSim') debCR(); if (/^tone/.test(id)) { if (id !== 'toneSm') $('#toneRegion').value = 'custom'; debTone(); } drawOverlay(); }; a.oninput = () => f(a); b.oninput = () => f(b); }
  const debCR = U.debounce(updateCRPreview, 60), debTone = U.debounce(updateTonePreview, 60);
  $('#toneRegion').onchange = () => { const r = $('#toneRegion').value; const m = { shadows: [0, 33], midtones: [33, 66], highlights: [66, 100] }[r]; if (m) { setPair('toneLo', m[0]); setPair('toneHi', m[1]); } updateTonePreview(); }; $('#toneInv').onchange = updateTonePreview;
  $('#toneApply').onclick = () => { if (!S.preview) updateTonePreview(); if (S.preview) { const m = S.preview.mask; S.preview = null; applySelection(m, $('#toneMode').value, 'tone mask'); updateTonePreview(); } };
  $('#crColor').oninput = () => { S.crRGB = U.hexToRgb($('#crColor').value); updateCRPreview(); };
  $('#crApply').onclick = () => { if (!S.preview) { toast('Click the artwork or pick a color first.', true); return; } const m = S.preview.mask; S.preview = null; applySelection(m, $('#crMode').value, 'color range'); };
  $('#finishBtn').onclick = finishShape; $('#cancelBtn').onclick = cancelShape;
  // design
  $('#layerName').oninput = () => { const a = active(); if (a) { a.name = $('#layerName').value || a.name; commit('rename', 'rn' + a.id); } };
  $('#pushGroupBtn').onclick = () => { const g = active(); if (!g || g.type !== 'group') return; let n = 0; for (const c of children(g)) { if (c.locked) continue; c.lines = { ...g.lines }; c.dots = { ...g.dots }; c.color = { ...g.color }; c.free = { ...c.free, strokes: [...c.free.strokes, ...g.free.strokes], guides: [...c.free.guides, ...g.free.guides], patches: [...c.free.patches, ...g.free.patches], color: g.free.color, v: verSeq++ }; n++; }
    g.lines = { ...g.lines, enabled: false }; g.dots = { ...g.dots, enabled: false }; g.color = { ...R.colorDefaults }; g.free = { ...g.free, strokes: [], guides: [], patches: [], v: verSeq++ }; commit('apply folder settings'); buildDesignPanel(true); toast(`Copied to ${n} layer${n === 1 ? '' : 's'}.`); };
  $('#printerSel').onchange = () => { const p = P.printers[$('#printerSel').value]; $('#printerNote').textContent = p ? p.note : 'No device assumptions. Run a print test to find reliable minimum feature sizes. Exports stay at your chosen DPI.'; };
  $('#printerApply').onclick = () => { const p = P.printers[$('#printerSel').value]; const a = active(); if (!p) { toast('Choose a printer preset first.', true); return; } if (!a || !editable(a)) { toast('Choose a layer first.', true); return; } a.lines.thickness = Math.max(a.lines.thickness, p.thickness); a.lines.spacing = Math.max(a.lines.spacing, p.spacing); a.lines.gap = Math.max(a.lines.gap, p.gap); commit('printer detail'); buildDesignPanel(true); toast('Starting detail applied. Confirm with a test print.'); };
  $('#patSearch').oninput = () => renderPatterns($('#patSearch').value);
  // export
  $('#downloadBtn').onclick = doExport; ['expDPI', 'expBleed'].forEach(id => $('#' + id).oninput = () => { updateExportPanel(); buildDesignPanel(true); });
  const cardChange = () => { const w = +fromU(+$('#cardW').value).toFixed(3), h = +fromU(+$('#cardH').value).toFixed(3); if (w >= 10 && h >= 10) { S.card = { w, h }; const k = w + 'x' + h; $('#cardSizeSel').value = CARD_SIZES.some(c => c[0] === k) ? k : 'custom'; fxCache.clear(); lumCache.clear(); refreshAll(true); markDirty(); } }; $('#cardW').oninput = cardChange; $('#cardH').oninput = cardChange;
  // crop
  $('#cropBtn').onclick = () => { if (!needArt()) return; const v = +$('#cropMM').value; if (!(v > 0)) return; S.crop = v; buildWork(); fitView(); refreshAll(true); markDirty(); toast(`Trimmed ${v} mm from every edge.`); };
  $('#cropReset').onclick = () => { if (!needArt()) return; S.crop = 0; buildWork(); fitView(); refreshAll(true); markDirty(); };
  // modals
  $('#helpBtn').onclick = () => $('#mHelp').classList.add('act'); $('#feedbackBtn').onclick = () => $('#mFeedback').classList.add('act'); $('#backupsBtn').onclick = () => { updateRecoveryInfo(); $('#mBackups').classList.add('act'); };
  $$('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').classList.remove('act')); $$('.modal').forEach(m => m.onclick = (e) => { if (e.target === m) m.classList.remove('act'); });
  $('#fbMail').onclick = () => { const sub = encodeURIComponent(`[${APP_NAME}] ${$('#fbType').value}: ${$('#fbSum').value}`); location.href = `mailto:${FEEDBACK_EMAIL}?subject=${sub}&body=${encodeURIComponent(fbReport())}`; };
  $('#fbCopy').onclick = async () => { try { await navigator.clipboard.writeText(fbReport()); toast('Report copied'); } catch (e) { toast('Copy failed. Select the text manually.', true); } };
  $('#recoveryOn').onchange = () => { try { localStorage.setItem('csl-recovery', $('#recoveryOn').checked ? '1' : '0'); } catch (e) { } if ($('#recoveryOn').checked) scheduleRecovery(); };
  try { if (localStorage.getItem('csl-recovery') === '0') $('#recoveryOn').checked = false; } catch (e) { }
  $('#recoverBtn').onclick = async () => { const d = await updateRecoveryInfo(); if (!d) return; $('#mBackups').classList.remove('act'); try { await loadProjectText(d.json); } catch (e) { busy(false); toast(e.message, true); } };
  $('#clearRecoveryBtn').onclick = async () => { try { await IDB.del('draft'); } catch (e) { } updateRecoveryInfo(); toast('Local recovery drafts cleared.'); };
  // preview toggles
  $$('#pvToggles input').forEach(i => i.onchange = scheduleRender);
  // viewport
  const v = $('#viewport'); v.addEventListener('pointerdown', onDown); v.addEventListener('pointermove', onMove); v.addEventListener('pointerup', onUp); v.addEventListener('pointercancel', onUp); v.addEventListener('pointerleave', () => { hover = null; drawOverlay(); });
  v.addEventListener('dblclick', () => { if (S.shape && S.shape.type === 'polygon' && !S.shape.closed && S.shape.pts.length >= 3) { S.shape.pts.pop(); S.shape.closed = true; drawOverlay(); } });
  v.addEventListener('wheel', (e) => { if (!S.src) return; e.preventDefault(); const [sx, sy] = scrPt(e); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), sx, sy); else { S.view.tx -= e.deltaX; S.view.ty -= e.deltaY; applyView(); } }, { passive: false });
  $('#zIn').onclick = () => { const r = v.getBoundingClientRect(); zoomAt(1.25, r.width / 2, r.height / 2); }; $('#zOut').onclick = () => { const r = v.getBoundingClientRect(); zoomAt(0.8, r.width / 2, r.height / 2); }; $('#zFit').onclick = fitView; $('#z100').onclick = zoomTo1;
  $('#handBtn').onclick = () => { S.hand = !S.hand; buildToolbar(); };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('resize', () => drawOverlay());
  window.addEventListener('beforeunload', (e) => { if (S.dirty && S.src) { e.preventDefault(); e.returnValue = ''; } });
  // panel splitters
  $$('.split').forEach(sp => sp.addEventListener('pointerdown', (e) => { const side = sp.dataset.side; const pane = side === 'left' ? $('#layersPanel') : $('#props'); const x0 = e.clientX, w0 = pane.getBoundingClientRect().width; sp.setPointerCapture(e.pointerId);
    const mv = (ev) => { const dx = ev.clientX - x0; pane.style.width = U.clamp(side === 'left' ? w0 + dx : w0 - dx, 180, 560) + 'px'; drawOverlay(); }; const up = () => { sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); }; sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); }));
}
function init() {
  document.title = APP_NAME + ' · Masks, Line Textures, Dot Maps & Freehand Patterns'; $$('.appname').forEach(e => e.textContent = APP_NAME);
  wire(); wirePrint(); setTool('wand'); setFxTab('lines'); setStep('mask'); drawHero(); refreshAll(true);
  setTimeout(() => { try { buildShowcase(); } catch (e) { console.error(e); } }, 30);
  U.downloadsReady();
  updateRecoveryInfo().then(d => { if (d) toast(`A recovery draft (“${d.name}”) is available under Project backups.`); });
}
init();

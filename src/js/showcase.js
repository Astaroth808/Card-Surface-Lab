/* ===== Landing showcase: holo card effects (adapted from Astaroth808/Card-Effecta, public domain) ===== */
function sparkleURL(size = 512, n = 300, seed = 7) {
  const c = U.canvas(size, size), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size); const rnd = U.rng(seed);
  const cols = ['255,255,255', '160,245,255', '255,170,240', '255,240,150'];
  for (let i = 0; i < n; i++) {
    const x = rnd() * size, y = rnd() * size, r = 0.6 + rnd() ** 3 * 2.6, col = cols[(rnd() * cols.length) | 0], a = 0.5 + rnd() * 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, U.TAU); g.fill();
    if (r > 1.8) { g.strokeStyle = `rgba(${col},${a * 0.8})`; g.lineWidth = 0.8; const L = r * 5; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke(); }
  }
  return c.toDataURL('image/png');
}
function patternMaskURL(params, w, h, clip) {
  const c = U.canvas(w, h), g = c.getContext('2d'); const geo = P.generate({ ...P.defaults, ...params }, 63.5, 88, null);
  R.drawGeo(g, geo, { sx: w / 63.5, sy: h / 88, color: '#fff', Wmm: 63.5, Hmm: 88 });
  if (clip) { g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#fff'; clip(g, w, h); }
  return c.toDataURL('image/png');
}
/* art window of makeDemoArt (in 635-wide units) */
const artWin = (g, w, h) => { const s = w / 635; g.beginPath(); g.rect(22 * s, 100 * s, w - 44 * s, h * 0.7 - 100 * s); };
function reverseMaskURL(w, h) { const c = U.canvas(w, h), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; artWin(g, w, h); g.fill(); return c.toDataURL('image/png'); }

function holoCard(o) {
  const card = el('div', { class: 'hcard' + (o.cls ? ' ' + o.cls : '') });
  if (o.artURL) card.style.setProperty('--art', `url(${o.artURL})`); else card.classList.add('noart');
  if (o.canvas) { o.canvas.classList.add('hc-l'); card.appendChild(o.canvas); }
  const grad = el('div', { class: 'hc-l hc-grad' + (o.rainbow ? ' rainbow' : '') }), spark = el('div', { class: 'hc-l hc-spark' });
  if (o.grad !== false) card.appendChild(grad); if (o.spark !== false) card.appendChild(spark);
  if (o.mask) for (const l of [grad, spark]) { l.style.webkitMaskImage = l.style.maskImage = `url(${o.mask})`; l.style.webkitMaskSize = l.style.maskSize = '100% 100%'; }
  if (o.tag) card.appendChild(el('span', { class: 'hc-tag' }, o.tag));
  if (o.delay != null) card.style.setProperty('--d', o.delay + 's');
  attachHolo(card, o.tilt !== false); return card;
}
const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* pointer tracking ported from Card-Effecta's jQuery mousemove handler */
function attachHolo(card, tilt) {
  const move = (e) => { const r = card.getBoundingClientRect(); const fx = U.clamp((e.clientX - r.left) / r.width, 0, 1), fy = U.clamp((e.clientY - r.top) / r.height, 0, 1);
    card.style.setProperty('--px', Math.abs(Math.floor(fx * 100) - 100) + '%'); card.style.setProperty('--py', Math.abs(Math.floor(fy * 100) - 100) + '%');
    if (tilt && !reduceMotion()) { card.style.setProperty('--ry', ((fx - 0.5) * 16).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((0.5 - fy) * 16).toFixed(2) + 'deg'); }
    card.classList.add('active'); };
  const out = () => { card.classList.remove('active'); card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
  card.addEventListener('pointermove', move); card.addEventListener('pointerleave', out); card.addEventListener('pointercancel', out);
}
function buildShowcase() {
  const row = $('#fxBreak'), grid = $('#fxGrid'); if (!row || !grid) return;
  const W = 480, H = Math.round(480 * 88 / 63.5); const art = makeDemoArt(W, H).toDataURL('image/jpeg', 0.9); const spark = sparkleURL();
  document.documentElement.style.setProperty('--spark', `url(${spark})`);
  // the four-step breakdown from the repo: art + gradient (color-dodge) + sparkle (color-dodge) = holo
  const op = (t) => el('span', { class: 'fxop' }, t);
  row.append(
    holoCard({ artURL: art, grad: false, spark: false, cls: 'small', tag: 'Card art', tilt: false }), op('+'),
    holoCard({ spark: false, cls: 'small solo', tag: 'Gradient', tilt: false }), op('+'),
    holoCard({ grad: false, cls: 'small solo', tag: 'Sparkle', tilt: false }), op('='),
    holoCard({ artURL: art, cls: 'big', tag: 'Holo', delay: 0 }));
  const items = [
    { t: 'Classic holo', d: 'The Card-Effecta shine: a rainbow band and sparkles that follow your pointer.', o: { artURL: art } },
    { t: 'Sparkle foil', d: 'Glitter only. Pair with a Dot Map layer for a printed glitter varnish.', o: { artURL: art, grad: false, cls: 'sparkle' } },
    { t: 'Reverse holo', d: 'Foil everywhere except the picture. Studio: Full-card layer, then subtract a Rectangle.', o: { artURL: art, rainbow: true, mask: reverseMaskURL(W, H) } },
    { t: 'Etched guilloché', d: 'Shine through an engine-turned rosette. Studio: Lines → Guilloché · Engine-turned rosette.', o: { artURL: art, rainbow: true, mask: patternMaskURL({ pattern: 'guilloche', guilloche: 'rosette', spacing: 0.7, length: 6, shape: 70, thickness: 0.16, cx: 62, cy: 33 }, W, H, artWin) } },
    { t: 'Scale foil', d: 'Dragon-scale texture across the whole card. Studio: Lines → Dragon scales.', o: { artURL: art, mask: patternMaskURL({ pattern: 'dragon-scales', size: 3, thickness: 0.22, shape: 45 }, W, H) } },
    { t: 'Cosmos stipple', d: 'Brightness-driven dots catch the light. Studio: Dot Map with blue-noise dithering.', o: { artURL: art, cls: 'sparkle', mask: dotMaskURL(W, H) } }
  ];
  items.forEach((it, i) => { const f = el('figure', { class: 'fxitem' }); f.appendChild(holoCard({ ...it.o, delay: i * 1.7 })); f.appendChild(el('figcaption', {}, `<b>${it.t}</b><span>${it.d}</span>`)); grid.appendChild(f); });
  // hero card becomes a live holo too
  const hc = $('#heroCanvas'); if (hc && !hc.closest('.hcard')) { const wrap = holoCard({ canvas: null, cls: 'hero', mask: reverseMaskURL(W, H), rainbow: true, delay: 0.6 }); hc.replaceWith(wrap); wrap.insertBefore(hc, wrap.firstChild); hc.classList.add('hc-l'); }
}
function dotMaskURL(w, h) {
  const art = makeDemoArt(w, h); const g = art.getContext('2d'); const id = g.getImageData(0, 0, w, h); const L = M.lum(id, w, h); const ma = new Uint8Array(w * h).fill(255);
  const bits = R.dotMap(L, ma, w, h, w / 63.5 * 0.6, { ...R.dotDefaults, coverage: 22, method: 'blue', dotSize: 1 }, 3); return R.bitsToCanvas(bits, w, h, '#ffffff').toDataURL('image/png');
}

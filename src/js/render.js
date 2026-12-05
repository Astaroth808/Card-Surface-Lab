/* ===== Renderer: draws pattern geometry, fields, dot maps and colour adjustments at any resolution ===== */
const R = {};
R.EXPORT_PX_PER_MM = 1200 / 25.4;
R.MIN_W_MM = 25.4 / 1200; // 1 px at 1200 DPI

/* draw geometry {strokes, fills, field, invertFill} onto g (already sized), scale sx/sy px per mm */
R.drawGeo = function (g, geo, o) {
  const { sx, sy, color, lum, shading, toneRange } = o; const tr = (toneRange ?? 100) / 100;
  const fac = (x, y) => (shading && lum) ? U.clamp(1 + tr * (0.5 - lum(x, y)) * 2, 0, 3) : 1;
  g.save(); g.setTransform(sx, 0, 0, sy, 0, 0); g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  // strokes
  const buckets = new Map(); const add = (w, x0, y0, x1, y1) => { if (w < R.MIN_W_MM * 0.999) return; const q = Math.max(R.MIN_W_MM, Math.round(w / 0.004) * 0.004); let p = buckets.get(q); if (!p) { p = new Path2D(); buckets.set(q, p); } p.moveTo(x0, y0); p.lineTo(x1, y1); };
  const plain = new Map(); const CH = 3000; const flushPlain = []; // chunk huge paths: big single paths are very slow to raster
  for (const s of geo.strokes || []) {
    const pts = s.pts; const n = pts.length / 2; if (n < 2) continue;
    const varW = (shading && lum) || s.ws;
    if (!varW) { const w = Math.max(s.w, o.minW || 0); if (w < R.MIN_W_MM * 0.999) continue; const q = Math.round(w * 2000) / 2000; let p = plain.get(q); if (!p || p._n > CH) { if (p) flushPlain.push([q, p]); p = new Path2D(); p._n = 0; plain.set(q, p); } p._n += n;
      p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); if (s.closed) p.closePath(); continue; }
    const segs = s.closed ? n : n - 1;
    for (let i = 0; i < segs; i++) { const j = (i + 1) % n; const x0 = pts[i * 2], y0 = pts[i * 2 + 1], x1 = pts[j * 2], y1 = pts[j * 2 + 1];
      let w = s.w * (s.ws ? (s.ws[i] + s.ws[j]) / 2 : 1); w *= fac((x0 + x1) / 2, (y0 + y1) / 2); add(w, x0, y0, x1, y1); }
  }
  for (const [w, p] of flushPlain) { g.lineWidth = w; g.stroke(p); }
  for (const [w, p] of plain) { g.lineWidth = w; g.stroke(p); }
  for (const [w, p] of buckets) { g.lineWidth = w; g.stroke(p); }
  // fills
  const fills = geo.fills || [];
  if (fills.length || geo.invertFill) {
    let path = new Path2D(); let pn = 0;
    if (geo.invertFill) { path.rect(-50, -50, o.Wmm + 100, o.Hmm + 100); }
    for (const f of fills) { if (!geo.invertFill && pn > CH) { g.fill(path); path = new Path2D(); pn = 0; } pn += f.pts.length / 2; let pts = f.pts; if (shading && lum) { const [cx, cy] = U.centroid(pts); const s = Math.sqrt(fac(cx, cy)); if (s <= 0.02) continue; pts = U.scalePts(pts, cx, cy, s); }
      path.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]); path.closePath(); }
    g.fill(path, geo.invertFill ? 'evenodd' : 'nonzero');
  }
  // circles (dots)
  if (geo.dots && geo.dots.length) { const path = new Path2D(); for (const d of geo.dots) { path.moveTo(d[0] + d[2], d[1]); path.arc(d[0], d[1], d[2], 0, U.TAU); } g.fill(path); }
  g.restore();
  if (geo.field) R.drawField(g, geo.field, o, geo.fieldShade || 0.8);
};
R.drawField = function (g, field, o, shadeAmp) {
  const W = g.canvas.width, H = g.canvas.height; const { sx, sy, color, lum, shading, toneRange } = o; const tr = (toneRange ?? 100) / 100;
  const st = Math.max(1, Math.round(Math.min(sx, sy) * 0.06)); const gw = Math.ceil(W / st) + 2, gh = Math.ceil(H / st) + 2; const V = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = i * st / sx, y = j * st / sy; let v = field(x, y); if (shading && lum) v += tr * (0.5 - lum(x, y)) * 2 * shadeAmp; V[j * gw + i] = v; }
  const id = g.createImageData(W, H); const d = id.data; const [r, gg, b] = U.hexToRgb(color);
  for (let y = 0; y < H; y++) { const fy = y / st, j = fy | 0, ty = fy - j; for (let x = 0; x < W; x++) { const fx = x / st, i = fx | 0, tx = fx - i; const k = j * gw + i;
    const v = (V[k] * (1 - tx) + V[k + 1] * tx) * (1 - ty) + (V[k + gw] * (1 - tx) + V[k + gw + 1] * tx) * ty;
    if (v > 0) { const q = (y * W + x) * 4; d[q] = r; d[q + 1] = gg; d[q + 2] = b; d[q + 3] = 255; } } }
  const tmp = U.canvas(W, H); tmp.getContext('2d').putImageData(id, 0, 0); g.drawImage(tmp, 0, 0);
};

/* luminance sampler in mm from a Float32 map at (w,h) covering card (Wmm,Hmm) */
R.sampler = function (L, w, h, Wmm, Hmm) {
  const kx = w / Wmm, ky = h / Hmm;
  return (x, y) => { let fx = x * kx - 0.5, fy = y * ky - 0.5; if (fx < 0) fx = 0; if (fy < 0) fy = 0; if (fx > w - 1.001) fx = w - 1.001; if (fy > h - 1.001) fy = h - 1.001;
    const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, k = j * w + i; return (L[k] * (1 - tx) + L[k + 1] * tx) * (1 - ty) + (L[k + w] * (1 - tx) + L[k + w + 1] * tx) * ty; };
};

/* ---- Dot Map ---- */
let BLUE = null;
R.blueNoise = function () {
  if (BLUE) return BLUE; const N = 64, NN = N * N; const E = new Float32Array(NN), rank = new Float32Array(NN), set = new Uint8Array(NN); const rnd = U.rng(1234);
  const rad = 4, sig2 = 2 * 1.9 * 1.9; const K = []; for (let dy = -rad * 2; dy <= rad * 2; dy++) for (let dx = -rad * 2; dx <= rad * 2; dx++) K.push(dx, dy, Math.exp(-(dx * dx + dy * dy) / sig2));
  for (let r = 0; r < NN; r++) {
    let best = -1, bv = 1e18; for (let p = 0; p < NN; p++) if (!set[p]) { const v = E[p] + rnd() * 1e-6; if (v < bv) { bv = v; best = p; } }
    set[best] = 1; rank[best] = (r + 0.5) / NN; const bx = best % N, by = (best / N) | 0;
    for (let k = 0; k < K.length; k += 3) { const x = (bx + K[k] + N) % N, y = (by + K[k + 1] + N) % N; E[y * N + x] += K[k + 2]; }
  }
  BLUE = { N, rank }; return BLUE;
};
const BAYER8 = (() => { const m = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]; return m.map(r => r.map(v => (v + 0.5) / 64)); })();
R.dotDefaults = { enabled: false, coverage: 10, reverse: false, method: 'fs', dotSize: 1, cell: 0.6, angle: 45, color: '#000000', opacity: 100 };
/* L: Float32 lum at (w,h); mask: Uint8 alpha at (w,h); pxPerMM of this output */
R.dotMap = function (L, mask, w, h, pxPerMM, dp, seed = 0) {
  const out = new Uint8Array(w * h); const tgt = dp.coverage / 100;
  const n = Math.max(1, Math.round((dp.dotSize || 1) * pxPerMM / R.EXPORT_PX_PER_MM));
  const val = (l) => dp.reverse ? 1 - l : l;
  if (dp.method === 'halftone') {
    const c = Math.max(2, dp.cell * pxPerMM); const a = dp.angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    let sum = 0, cnt = 0; for (let p = 0; p < w * h; p += 7) if (mask[p] >= 128) { sum += val(L[p]); cnt++; } const k = cnt ? tgt / Math.max(1e-4, sum / cnt) : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (mask[p] < 128) continue; const v = U.clamp(val(L[p]) * k, 0, 1); if (v <= 0) continue;
      const u = (x * ca + y * sa) / c, t = (-x * sa + y * ca) / c; const fu = u - Math.floor(u) - 0.5, ft = t - Math.floor(t) - 0.5; if (fu * fu + ft * ft < v / Math.PI) out[p] = 255; }
    return out;
  }
  const gw = Math.ceil(w / n), gh = Math.ceil(h / n); const V = new Float32Array(gw * gh), on = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = Math.min(w - 1, i * n + (n >> 1)), y = Math.min(h - 1, j * n + (n >> 1)); const p = y * w + x; on[j * gw + i] = mask[p] >= 128 ? 1 : 0; V[j * gw + i] = val(L[p]); }
  // normalise towards target coverage (iterate to account for clamping)
  let k = 1; for (let it = 0; it < 4; it++) { let s = 0, c = 0; for (let q = 0; q < V.length; q++) if (on[q]) { s += U.clamp(V[q] * k, 0, 1); c++; } if (!c || s <= 0) break; k *= tgt / (s / c); }
  for (let q = 0; q < V.length; q++) V[q] = U.clamp(V[q] * k, 0, 1);
  const B = new Uint8Array(gw * gh); const rnd = U.rng(seed + 77);
  if (dp.method === 'fs' || dp.method === 'atkinson') {
   let kk = 1; const cells = on.reduce((a, b) => a + b, 0) || 1;
   for (let pass = 0; pass < (dp.method === 'atkinson' ? 4 : 1); pass++) {
    const E = new Float32Array(V.length); for (let q = 0; q < V.length; q++) E[q] = U.clamp(V[q] * kk, 0, 1); B.fill(0);
    for (let j = 0; j < gh; j++) { const ltr = j % 2 === 0; for (let ii = 0; ii < gw; ii++) { const i = ltr ? ii : gw - 1 - ii, q = j * gw + i; if (!on[q]) continue; const old = E[q], nv = old >= 0.5 ? 1 : 0; B[q] = nv; const e = old - nv; const dx = ltr ? 1 : -1;
      const put = (di, dj, f) => { const x = i + di * dx, y = j + dj; if (x < 0 || x >= gw || y >= gh) return; const r = y * gw + x; if (on[r]) E[r] += e * f; };
      if (dp.method === 'fs') { put(1, 0, 7 / 16); put(-1, 1, 3 / 16); put(0, 1, 5 / 16); put(1, 1, 1 / 16); }
      else { put(1, 0, 1 / 8); put(2, 0, 1 / 8); put(-1, 1, 1 / 8); put(0, 1, 1 / 8); put(1, 1, 1 / 8); put(0, 2, 1 / 8); } } }
    let got = 0; for (let q = 0; q < B.length; q++) got += B[q]; got /= cells; if (got <= 0 || Math.abs(got - tgt) < tgt * 0.03) break; kk *= U.clamp(tgt / got, 0.5, 4);
   }
  } else if (dp.method === 'bayer') { for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const q = j * gw + i; if (on[q] && V[q] > BAYER8[j & 7][i & 7]) B[q] = 1; } }
  else if (dp.method === 'blue') { const bn = R.blueNoise(); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const q = j * gw + i; if (on[q] && V[q] > bn.rank[(j & 63) * 64 + (i & 63)]) B[q] = 1; } }
  else { for (let q = 0; q < V.length; q++) if (on[q] && V[q] > rnd()) B[q] = 1; }
  for (let y = 0; y < h; y++) { const j = (y / n) | 0; for (let x = 0; x < w; x++) { const p = y * w + x; if (mask[p] >= 128 && B[j * gw + ((x / n) | 0)]) out[p] = 255; } }
  return out;
};
R.bitsToCanvas = function (bits, w, h, color) { const c = U.canvas(w, h), g = c.getContext('2d'); const id = g.createImageData(w, h), d = id.data; const [r, gg, b] = U.hexToRgb(color);
  for (let p = 0; p < w * h; p++) if (bits[p]) { const i = p * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255; } g.putImageData(id, 0, 0); return c; };

/* ---- colour adjustments ---- */
R.colorDefaults = { hue: 0, sat: 100, bright: 0, contrast: 0, tint: '#ffffff', tintStr: 0, opacity: 100 };
R.isNeutral = (c) => !c || (c.hue === 0 && c.sat === 100 && c.bright === 0 && c.contrast === 0 && c.tintStr === 0 && c.opacity === 100);
R.adjust = function (src, c) {
  const out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height); if (R.isNeutral(c)) return out; const d = out.data;
  const cv = c.contrast * 2.55, cf = (259 * (cv + 255)) / (255 * (259 - cv)), br = c.bright * 2.55; const doHS = c.hue !== 0 || c.sat !== 100; const hs = c.hue / 360, ss = c.sat / 100;
  const [tr, tg, tb] = U.hexToRgb(c.tint); const ts = c.tintStr / 100; const op = c.opacity / 100;
  for (let i = 0; i < d.length; i += 4) { let r = d[i], g = d[i + 1], b = d[i + 2];
    if (doHS) { let [h, s, l] = U.rgbToHsl(r, g, b); h = (h + hs + 1) % 1; s = U.clamp(s * ss, 0, 1); [r, g, b] = U.hslToRgb(h, s, l); }
    r = cf * (r + br - 128) + 128; g = cf * (g + br - 128) + 128; b = cf * (b + br - 128) + 128;
    if (ts) { r = r + (r * tr / 255 - r) * ts; g = g + (g * tg / 255 - g) * ts; b = b + (b * tb / 255 - b) * ts; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = d[i + 3] * op; }
  return out;
};
/* edge-pixel bleed: returns new canvas with b px replicated around */
R.bleed = function (c, b) {
  if (b <= 0) return c; const W = c.width, H = c.height; const o = U.canvas(W + 2 * b, H + 2 * b), g = o.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(c, b, b);
  g.drawImage(c, 0, 0, W, 1, b, 0, W, b); g.drawImage(c, 0, H - 1, W, 1, b, H + b, W, b);
  g.drawImage(c, 0, 0, 1, H, 0, b, b, H); g.drawImage(c, W - 1, 0, 1, H, W + b, b, b, H);
  g.drawImage(c, 0, 0, 1, 1, 0, 0, b, b); g.drawImage(c, W - 1, 0, 1, 1, W + b, 0, b, b); g.drawImage(c, 0, H - 1, 1, 1, 0, H + b, b, b); g.drawImage(c, W - 1, H - 1, 1, 1, W + b, H + b, b, b);
  return o;
};
R.threshold = function (c) { const g = c.getContext('2d'); const id = g.getImageData(0, 0, c.width, c.height); const d = id.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0; g.putImageData(id, 0, 0); return c; };

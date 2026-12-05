/* ===== Mask engine: selections & refinement. Masks are Uint8Array(W*H), 0 or 255 ===== */
const M = {};
M.empty = (W, H) => new Uint8Array(W * H);
M.full = (W, H) => new Uint8Array(W * H).fill(255);
M.isEmpty = (m) => { for (let i = 0; i < m.length; i++) if (m[i] >= 128) return false; return true; };
M.count = (m) => { let c = 0; for (let i = 0; i < m.length; i++) if (m[i] >= 128) c++; return c; };
M.invert = (m) => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] >= 128 ? 0 : 255; return o; };
M.union = (list, n) => { const o = new Uint8Array(n); for (const m of list) if (m) for (let i = 0; i < n; i++) if (m[i] >= 128) o[i] = 255; return o; };
M.combine = function (base, sel, mode) {
  const n = sel.length; const o = new Uint8Array(n);
  if (mode === 'replace') { for (let i = 0; i < n; i++) o[i] = sel[i] >= 128 ? 255 : 0; return o; }
  for (let i = 0; i < n; i++) {
    const a = base ? base[i] >= 128 : false, b = sel[i] >= 128;
    o[i] = (mode === 'subtract' ? a && !b : mode === 'intersect' ? a && b : a || b) ? 255 : 0;
  }
  return o;
};
const cdist2 = (d, i, r, g, b) => { const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b; return dr * dr + dg * dg + db * db; };
M.tolToDist = (tol) => Math.pow(U.clamp(tol, 0, 100) / 100, 1.35) * 441.7;

M.wand = function (img, W, H, x, y, tol, contiguous) {
  const d = img.data; const out = new Uint8Array(W * H);
  x = x | 0; y = y | 0; if (x < 0 || y < 0 || x >= W || y >= H) return out;
  const si = (y * W + x) * 4; const r = d[si], g = d[si + 1], b = d[si + 2], a0 = d[si + 3];
  const md = M.tolToDist(tol), md2 = md * md;
  const ok = (p) => { const i = p * 4; if ((d[i + 3] < 16) !== (a0 < 16)) return false; return cdist2(d, i, r, g, b) <= md2; };
  if (!contiguous) { for (let p = 0; p < W * H; p++) if (ok(p)) out[p] = 255; return out; }
  const seen = new Uint8Array(W * H); const st = [y * W + x]; seen[y * W + x] = 1;
  while (st.length) {
    const p = st.pop(); if (!ok(p)) continue; out[p] = 255;
    const px = p % W, py = (p / W) | 0;
    if (px > 0 && !seen[p - 1]) { seen[p - 1] = 1; st.push(p - 1); }
    if (px < W - 1 && !seen[p + 1]) { seen[p + 1] = 1; st.push(p + 1); }
    if (py > 0 && !seen[p - W]) { seen[p - W] = 1; st.push(p - W); }
    if (py < H - 1 && !seen[p + W]) { seen[p + W] = 1; st.push(p + W); }
  }
  return out;
};
M.colorRange = function (img, W, H, rgb, simPct) {
  const d = img.data, out = new Uint8Array(W * H); const md = simPct / 100 * 441.7, md2 = md * md;
  for (let p = 0; p < W * H; p++) { const i = p * 4; if (d[i + 3] >= 16 && cdist2(d, i, rgb[0], rgb[1], rgb[2]) <= md2) out[p] = 255; }
  return out;
};
M.lum = function (img, W, H) {
  const d = img.data, L = new Float32Array(W * H);
  for (let p = 0; p < W * H; p++) { const i = p * 4; L[p] = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; }
  return L;
};
M.blurF = function (src, W, H, r) {
  r = Math.round(r); if (r < 1) return src;
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H); const k = 2 * r + 1;
  for (let y = 0; y < H; y++) {
    let s = 0; const row = y * W;
    for (let x = -r; x <= r; x++) s += src[row + U.clamp(x, 0, W - 1)];
    for (let x = 0; x < W; x++) { tmp[row + x] = s / k; s += src[row + Math.min(W - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[U.clamp(y, 0, H - 1) * W + x];
    for (let y = 0; y < H; y++) { out[y * W + x] = s / k; s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; }
  }
  return out;
};
M.tone = function (lum, W, H, lo, hi, smoothPct, invert, alpha) {
  const r = smoothPct / 100 * Math.max(W, H) * 0.01;
  const L = r >= 1 ? M.blurF(M.blurF(lum, W, H, r), W, H, r) : lum;
  const out = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    if (alpha && alpha[p] < 16) continue;
    let s = L[p] >= lo && L[p] <= hi; if (invert) s = !s; if (s) out[p] = 255;
  }
  return out;
};
M.raster = function (W, H, draw) {
  const c = U.canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g);
  const d = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) if (d[p * 4 + 3] >= 128) out[p] = 255;
  return out;
};
M.polyMask = (W, H, pts) => M.raster(W, H, g => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); });
M.ellipsePath = function (g, P) { // P = [top,right,bottom,left] points
  const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, k = 0.5523;
  g.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4];
    g.bezierCurveTo(a[0] + k * (b[0] - cx), a[1] + k * (b[1] - cy), b[0] + k * (a[0] - cx), b[1] + k * (a[1] - cy), b[0], b[1]);
  }
  g.closePath();
};
M.stampCircle = function (m, W, H, cx, cy, r, v, filter) {
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r)); const r2 = r * r;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy > r2) continue;
    const p = y * W + x; if (filter && !filter(p)) continue; m[p] = v;
  }
};
/* chamfer distance transform: distance (px) from each pixel to nearest pixel where on(p) */
M.dist = function (m, W, H, onVal) {
  const INF = 1e9, D = new Float32Array(W * H); const a = 1, b = 1.4142;
  for (let p = 0; p < W * H; p++) D[p] = ((m[p] >= 128) === onVal) ? 0 : INF;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; let v = D[p]; if (v === 0) continue;
    if (x > 0) v = Math.min(v, D[p - 1] + a);
    if (y > 0) { v = Math.min(v, D[p - W] + a); if (x > 0) v = Math.min(v, D[p - W - 1] + b); if (x < W - 1) v = Math.min(v, D[p - W + 1] + b); }
    D[p] = v;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const p = y * W + x; let v = D[p]; if (v === 0) continue;
    if (x < W - 1) v = Math.min(v, D[p + 1] + a);
    if (y < H - 1) { v = Math.min(v, D[p + W] + a); if (x < W - 1) v = Math.min(v, D[p + W + 1] + b); if (x > 0) v = Math.min(v, D[p + W - 1] + b); }
    D[p] = v;
  }
  return D;
};
M.grow = function (m, W, H, r, alpha) { const D = M.dist(m, W, H, true); const o = new Uint8Array(W * H); for (let p = 0; p < W * H; p++) if (D[p] <= r && (!alpha || alpha[p] >= 16 || m[p] >= 128)) o[p] = 255; return o; };
M.shrink = function (m, W, H, r) { const D = M.dist(m, W, H, false); const o = new Uint8Array(W * H); for (let p = 0; p < W * H; p++) if (D[p] > r) o[p] = 255; return o; };
M.smooth = function (m, W, H, r) {
  const f = new Float32Array(W * H); for (let p = 0; p < W * H; p++) f[p] = m[p] >= 128 ? 1 : 0;
  const b = M.blurF(M.blurF(f, W, H, Math.max(1, r)), W, H, Math.max(1, r)); const o = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) if (b[p] >= 0.5) o[p] = 255; return o;
};
M.components = function (m, W, H, val, cb) { // cb(pixels[], touchesBorder)
  const seen = new Uint8Array(W * H); const st = [];
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || ((m[s] >= 128) !== val)) continue;
    const px = []; let border = false; st.push(s); seen[s] = 1;
    while (st.length) {
      const p = st.pop(); px.push(p); const x = p % W, y = (p / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of nb) if (q >= 0 && !seen[q] && ((m[q] >= 128) === val)) { seen[q] = 1; st.push(q); }
    }
    cb(px, border);
  }
};
M.fillHoles = function (m, W, H, maxArea) { const o = m.slice(); M.components(m, W, H, false, (px, border) => { if (!border && px.length <= maxArea) for (const p of px) o[p] = 255; }); return o; };
M.removeSpecks = function (m, W, H, maxArea) { const o = m.slice(); M.components(m, W, H, true, (px) => { if (px.length <= maxArea) for (const p of px) o[p] = 0; }); return o; };
M.sobel = function (lum, W, H) {
  const G = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x;
    const gx = lum[p - W + 1] + 2 * lum[p + 1] + lum[p + W + 1] - lum[p - W - 1] - 2 * lum[p - 1] - lum[p + W - 1];
    const gy = lum[p + W - 1] + 2 * lum[p + W] + lum[p + W + 1] - lum[p - W - 1] - 2 * lum[p - W] - lum[p - W + 1];
    G[p] = Math.hypot(gx, gy);
  }
  return G;
};
M.snap = function (G, W, H, x, y, r = 5) {
  let best = -1, bx = x, by = y;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r * r) continue; const xx = Math.round(x + dx), yy = Math.round(y + dy);
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const g = G[yy * W + xx] - 0.002 * (dx * dx + dy * dy);
    if (g > best) { best = g; bx = xx; by = yy; }
  }
  return best > 0.25 ? [bx, by] : [x, y];
};
function kmeans(samples, k, iters = 8) {
  if (!samples.length) return [];
  const cs = []; for (let i = 0; i < k; i++) cs.push(samples[Math.floor(i * samples.length / k)].slice());
  for (let it = 0; it < iters; it++) {
    const sum = cs.map(() => [0, 0, 0, 0]);
    for (const s of samples) { let bi = 0, bd = 1e12; for (let c = 0; c < k; c++) { const d = (s[0] - cs[c][0]) ** 2 + (s[1] - cs[c][1]) ** 2 + (s[2] - cs[c][2]) ** 2; if (d < bd) { bd = d; bi = c; } } const t = sum[bi]; t[0] += s[0]; t[1] += s[1]; t[2] += s[2]; t[3]++; }
    for (let c = 0; c < k; c++) if (sum[c][3]) cs[c] = [sum[c][0] / sum[c][3], sum[c][1] / sum[c][3], sum[c][2] / sum[c][3]];
  }
  return cs;
}
M.smartBox = function (img, W, H, x0, y0, x1, y1) {
  const d = img.data; x0 = U.clamp(Math.round(Math.min(x0, x1)), 0, W - 1); x1 = U.clamp(Math.round(Math.max(x0, x1)), 0, W - 1);
  y0 = U.clamp(Math.round(Math.min(y0, y1)), 0, H - 1); y1 = U.clamp(Math.round(Math.max(y0, y1)), 0, H - 1);
  const bw = x1 - x0, bh = y1 - y0; const out = new Uint8Array(W * H); if (bw < 4 || bh < 4) return out;
  const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const bg = [], fg = []; const band = Math.max(2, Math.round(Math.min(bw, bh) * 0.03));
  const stepB = Math.max(1, Math.round((bw + bh) * 2 * band / 2500));
  for (let x = x0; x <= x1; x += stepB) for (let b = 0; b < band; b++) { bg.push(px(x, y0 + b)); bg.push(px(x, y1 - b)); }
  for (let y = y0; y <= y1; y += stepB) for (let b = 0; b < band; b++) { bg.push(px(x0 + b, y)); bg.push(px(x1 - b, y)); }
  const stepF = Math.max(1, Math.round(Math.sqrt(bw * bh * 0.25 / 2500)));
  for (let y = Math.round(y0 + bh * 0.3); y < y0 + bh * 0.7; y += stepF) for (let x = Math.round(x0 + bw * 0.3); x < x0 + bw * 0.7; x += stepF) fg.push(px(x, y));
  const B = kmeans(bg, 6), F = kmeans(fg, 6);
  const near = (c, set) => { let m = 1e12; for (const s of set) { const v = (c[0] - s[0]) ** 2 + (c[1] - s[1]) ** 2 + (c[2] - s[2]) ** 2; if (v < m) m = v; } return Math.sqrt(m); };
  const bd = bg.map(s => near(s, B)).sort((a, b) => a - b); const thr = (bd[Math.floor(bd.length * 0.9)] || 10) * 1.3 + 12;
  const tmp = new Uint8Array(W * H);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y); const db = near(c, B), df = near(c, F);
    if (db > thr || df * 1.15 < db) tmp[y * W + x] = 255;
  }
  // keep components touching the central region
  let keep = new Uint8Array(W * H);
  const cx0 = x0 + bw * 0.25, cx1 = x0 + bw * 0.75, cy0 = y0 + bh * 0.25, cy1 = y0 + bh * 0.75; let best = null, bestN = 0;
  M.components(tmp, W, H, true, (pxs) => {
    let inC = 0; for (const p of pxs) { const x = p % W, y = (p / W) | 0; if (x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1) inC++; }
    if (inC > 0 && pxs.length > bw * bh * 0.01) for (const p of pxs) keep[p] = 255;
    if (pxs.length > bestN) { bestN = pxs.length; best = pxs; }
  });
  if (M.isEmpty(keep) && best) for (const p of best) keep[p] = 255;
  keep = M.fillHoles(keep, W, H, bw * bh);
  return M.smooth(keep, W, H, 2);
};
/* mask -> canvas with color (for overlays & clipping) */
M.toCanvas = function (m, W, H, rgba = [255, 255, 255, 255], into) {
  const c = into || U.canvas(W, H); const g = c.getContext('2d'); const id = g.createImageData(W, H); const d = id.data;
  for (let p = 0; p < W * H; p++) if (m[p] >= 128) { const i = p * 4; d[i] = rgba[0]; d[i + 1] = rgba[1]; d[i + 2] = rgba[2]; d[i + 3] = rgba[3]; }
  g.putImageData(id, 0, 0); return c;
};
M.outline = function (m, W, H) {
  const o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (m[p] < 128) continue;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || m[p - 1] < 128 || m[p + 1] < 128 || m[p - W] < 128 || m[p + W] < 128) o[p] = 255;
  }
  return o;
};
M.resize = function (m, W, H, W2, H2) {
  if (W === W2 && H === H2) return m.slice();
  const c = M.toCanvas(m, W, H); const c2 = U.canvas(W2, H2); const g = c2.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, W2, H2);
  const d = g.getImageData(0, 0, W2, H2).data; const o = new Uint8Array(W2 * H2); for (let p = 0; p < W2 * H2; p++) if (d[p * 4 + 3] >= 128) o[p] = 255; return o;
};
M.encode = function (m, W, H) { return M.toCanvas(m, W, H).toDataURL('image/png'); };
M.decode = function (url, W, H) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const c = U.canvas(W, H), g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; const o = new Uint8Array(W * H); for (let p = 0; p < W * H; p++) if (d[p * 4 + 3] >= 128) o[p] = 255; res(o); }; im.onerror = rej; im.src = url; });
};

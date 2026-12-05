/* ===== Freehand pattern tools: strokes drawn by hand become crisp vector textures ===== */
const FH = {};
FH.tools = [
  { id: 'pen', name: 'Pen', key: '1', desc: 'Smooth line. Pen pressure or speed sets the width; ends taper.' },
  { id: 'rake', name: 'Rake', key: '2', desc: 'Several parallel lines that follow your stroke.' },
  { id: 'hatch', name: 'Hatch', key: '3', desc: 'Short ticks across your stroke at an even spacing.' },
  { id: 'zigzag', name: 'Zigzag', key: '4', desc: 'A zigzag that follows your stroke.' },
  { id: 'wave', name: 'Wave', key: '5', desc: 'A smooth wave that follows your stroke.' },
  { id: 'loops', name: 'Loops', key: '6', desc: 'Cursive loops along your stroke.' },
  { id: 'scales', name: 'Scale trail', key: '7', desc: 'Rows of scale arcs laid along your stroke.' },
  { id: 'beads', name: 'Bead trail', key: '8', desc: 'Evenly spaced solid dots along your stroke.' },
  { id: 'spray', name: 'Stipple spray', key: '9', desc: 'Random dots sprayed around the pointer.' },
  { id: 'echo', name: 'Contour echo', key: '0', desc: 'Your stroke plus offset copies, like contour lines. Close the loop for rings.' },
  { id: 'spiro', name: 'Spirograph', key: '', desc: 'Press and drag to place a spirograph rosette; drag distance sets its size.' },
  { id: 'flow', name: 'Flow guides', key: '', desc: 'Draw guide strokes; streamlines fill the layer and follow them.' },
  { id: 'patch', name: 'Pattern patch', key: '', desc: 'Draw a closed shape and fill it with any line pattern at its own angle.' },
  { id: 'erase', name: 'Stroke eraser', key: '', desc: 'Touch strokes to delete them.' }
];
FH.defaults = { tool: 'pen', thickness: 0.15, size: 1.2, spacing: 0.8, count: 5, angle: 90, jitter: 0, smoothing: 50, taper: true, pressure: true,
  sym: 'none', symN: 6, color: '#000000', clip: true, opacity: 100, lobes: 7, ratio: 35, flowSpacing: 0.8, showGuides: true,
  patchPattern: 'straight', patchDir: 45, patchSpacing: 0.6 };

function tangents(pts) { const n = pts.length / 2, T = new Array(pts.length); for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = pts[b * 2] - pts[a * 2], ty = pts[b * 2 + 1] - pts[a * 2 + 1]; const L = Math.hypot(tx, ty) || 1; T[i * 2] = tx / L; T[i * 2 + 1] = ty / L; } return T; }
function closedish(pts, tol) { const n = pts.length; return n > 8 && Math.hypot(pts[0] - pts[n - 2], pts[1] - pts[n - 1]) < tol; }

/* convert one stored stroke to geometry */
FH.strokeGeo = function (s, out) {
  const o = s.o; const pts = s.pts; if (!pts || pts.length < 2) return;
  const w = o.thickness; const A = o.size / 2; const sp = Math.max(0.05, o.spacing);
  switch (s.tool) {
    case 'pen': {
      if (pts.length < 4) { out.dots.push([pts[0], pts[1], w / 2]); break; }
      const r = U.resample(pts, Math.max(0.05, w * 0.6), false); const n = r.length / 2; const ws = new Array(n);
      const pr = s.pr || []; const L = n - 1;
      for (let i = 0; i < n; i++) { let f = o.pressure && pr.length ? U.clamp(pr[Math.round(i / L * (pr.length - 1))] * 1.6, 0.15, 2) : 1; if (o.taper) { const t = i / L; f *= Math.min(1, Math.min(t, 1 - t) * 6 + 0.12); } ws[i] = f; }
      out.strokes.push({ pts: r, w, ws, closed: false }); break; }
    case 'rake': { const r = U.resample(pts, Math.max(0.1, sp * 0.3), false); const n = Math.max(1, o.count | 0);
      for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * sp; out.strokes.push({ pts: U.offsetLine(r, off, false), w, closed: false }); } break; }
    case 'hatch': { const r = U.resample(pts, sp, false); const T = tangents(r); const a = (o.angle - 90) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < r.length; i += 2) { let nx = -T[i + 1], ny = T[i]; const rx = nx * ca - ny * sa, ry = nx * sa + ny * ca; out.strokes.push({ pts: [r[i] - rx * A, r[i + 1] - ry * A, r[i] + rx * A, r[i + 1] + ry * A], w, closed: false }); } break; }
    case 'zigzag': { const r = U.resample(pts, sp / 2, false); const T = tangents(r); const o2 = []; let sg = 1; for (let i = 0; i < r.length; i += 2) { o2.push(r[i] - T[i + 1] * A * sg, r[i + 1] + T[i] * A * sg); sg = -sg; } out.strokes.push({ pts: o2, w, closed: false }); break; }
    case 'wave': { const r = U.resample(pts, sp / 16, false); const T = tangents(r); const o2 = []; for (let i = 0; i < r.length; i += 2) { const ph = Math.sin((i / 2) / 16 * U.TAU) * A; o2.push(r[i] - T[i + 1] * ph, r[i + 1] + T[i] * ph); } out.strokes.push({ pts: o2, w, closed: false }); break; }
    case 'loops': { const r = U.resample(pts, sp / 20, false); const T = tangents(r); const o2 = []; for (let i = 0; i < r.length; i += 2) { const th = (i / 2) / 20 * U.TAU; const tt = -Math.sin(th) * A * 1.4, nn = Math.cos(th) * A; o2.push(r[i] + T[i] * tt - T[i + 1] * nn, r[i + 1] + T[i + 1] * tt + T[i] * nn); } out.strokes.push({ pts: o2, w, closed: false }); break; }
    case 'scales': { const rows = Math.max(1, Math.min(6, o.count | 0)); for (let k = 0; k < rows; k++) { const base = U.offsetLine(U.resample(pts, 0.1, false), k * A * 0.9, false); const r = U.resample(base, A * 2, false); const T = tangents(r); const shift = (k % 2) * A;
        for (let i = 0; i < r.length; i += 2) { const cx = r[i] + T[i] * shift, cy = r[i + 1] + T[i + 1] * shift; const ang = Math.atan2(T[i + 1], T[i]); const arc = []; for (let j = 0; j <= 12; j++) { const a = ang + Math.PI * j / 12; arc.push(cx + Math.cos(a) * A, cy + Math.sin(a) * A); } out.strokes.push({ pts: arc, w, closed: false }); } } break; }
    case 'beads': { const r = U.resample(pts, sp, false); for (let i = 0; i < r.length; i += 2) out.dots.push([r[i], r[i + 1], A]); break; }
    case 'spray': { for (let i = 0; i < pts.length; i += 2) out.dots.push([pts[i], pts[i + 1], (s.r && s.r[i / 2]) || w / 2]); break; }
    case 'echo': { const cl = closedish(pts, Math.max(1.5, sp * 2)); const base = U.chaikin(U.resample(pts, Math.max(0.15, sp * 0.4), cl), 1, cl); const n = Math.max(1, o.count | 0);
      out.strokes.push({ pts: base, w, closed: cl }); for (let k = 1; k <= n; k++) { out.strokes.push({ pts: U.offsetLine(base, k * sp, cl), w, closed: cl }); if (!cl) out.strokes.push({ pts: U.offsetLine(base, -k * sp, cl), w, closed: cl }); } break; }
    case 'spiro': { const [cx, cy] = pts; const Rr = s.radius || 5; const lobes = Math.max(2, o.lobes | 0); const ratio = o.ratio / 100; const layers = Math.max(1, Math.min(12, o.count | 0));
      for (let L = 0; L < layers; L++) { const R0 = Rr * (1 - L * 0.12); if (R0 <= 0) break; const r = R0 / lobes, d = r * (0.4 + ratio * 1.6); const c = []; const N = lobes * 60; const rot = L * Math.PI / lobes / 2;
        for (let i = 0; i <= N; i++) { const t = i / N * U.TAU; const x = (R0 - r) * Math.cos(t) + d * Math.cos((R0 - r) / r * t), y = (R0 - r) * Math.sin(t) - d * Math.sin((R0 - r) / r * t); const ca = Math.cos(rot), sa = Math.sin(rot); c.push(cx + x * ca - y * sa, cy + x * sa + y * ca); }
        out.strokes.push({ pts: c, w, closed: true }); } break; }
    default: break;
  }
};
/* flow streamlines from guide strokes, inside (x0,y0,x1,y1) mm */
FH.flowGeo = function (guides, box, spacing, w, seed) {
  const segs = []; for (const g of guides) { const p = g.pts; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1]; const L = Math.hypot(dx, dy); if (L < 1e-6) continue; segs.push(p[i - 2], p[i - 1], p[i], p[i + 1], Math.cos(2 * Math.atan2(dy, dx)), Math.sin(2 * Math.atan2(dy, dx))); } }
  if (!segs.length) return [];
  const [x0, y0, x1, y1] = box; const gs = Math.max(spacing, 0.8); const gw = Math.ceil((x1 - x0) / gs) + 2, gh = Math.ceil((y1 - y0) / gs) + 2; const GX = new Float32Array(gw * gh), GY = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = x0 + i * gs, y = y0 + j * gs; let c = 0, s = 0;
    for (let k = 0; k < segs.length; k += 6) { const ax = segs[k], ay = segs[k + 1], bx = segs[k + 2], by = segs[k + 3]; const vx = bx - ax, vy = by - ay; let t = ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy); t = U.clamp(t, 0, 1); const dx = x - (ax + vx * t), dy = y - (ay + vy * t); const wgt = 1 / (dx * dx + dy * dy + 0.5); c += segs[k + 4] * wgt; s += segs[k + 5] * wgt; }
    const a = Math.atan2(s, c) / 2; GX[j * gw + i] = Math.cos(a); GY[j * gw + i] = Math.sin(a); }
  const dirAt = (x, y, px, py) => { const fx = U.clamp((x - x0) / gs, 0, gw - 1.001), fy = U.clamp((y - y0) / gs, 0, gh - 1.001); const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, k = j * gw + i;
    // interpolate in doubled-angle space
    const ang = (q) => Math.atan2(GY[q], GX[q]) * 2; let c = 0, s = 0; const ws = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty], qs = [k, k + 1, k + gw, k + gw + 1];
    for (let m = 0; m < 4; m++) { const a = ang(qs[m]); c += Math.cos(a) * ws[m]; s += Math.sin(a) * ws[m]; } const a = Math.atan2(s, c) / 2; let dx = Math.cos(a), dy = Math.sin(a); if (dx * px + dy * py < 0) { dx = -dx; dy = -dy; } return [dx, dy]; };
  const dsep = spacing, dtest = spacing * 0.55, cell = dsep; const cw = Math.ceil((x1 - x0) / cell) + 1, ch = Math.ceil((y1 - y0) / cell) + 1; const occ = new Array(cw * ch);
  const cellOf = (x, y) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); return i < 0 || j < 0 || i >= cw || j >= ch ? -1 : j * cw + i; };
  const near = (x, y, d, lineId) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { if (a < 0 || b < 0 || a >= cw || b >= ch) continue; const L = occ[b * cw + a]; if (!L) continue; for (let k = 0; k < L.length; k += 3) { if (L[k + 2] === lineId) continue; if ((L[k] - x) ** 2 + (L[k + 1] - y) ** 2 < d * d) return true; } } return false; };
  const lines = []; const step = spacing * 0.3; const rnd = U.rng(seed + 5); const seeds = [];
  for (let y = y0 + dsep / 2; y < y1; y += dsep) for (let x = x0 + dsep / 2; x < x1; x += dsep) seeds.push([x + (rnd() - 0.5) * dsep * 0.5, y + (rnd() - 0.5) * dsep * 0.5]);
  for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j], seeds[i]]; }
  let id = 0;
  for (const sd of seeds) { if (near(sd[0], sd[1], dsep, -1)) continue; id++; const half = (sgn) => { const out = []; let x = sd[0], y = sd[1]; let [px, py] = dirAt(x, y, 1, 0); px *= sgn; py *= sgn;
      for (let k = 0; k < 4000; k++) { const [dx, dy] = dirAt(x, y, px, py); const nx = x + dx * step, ny = y + dy * step; if (nx < x0 || ny < y0 || nx > x1 || ny > y1) break; if (near(nx, ny, dtest, id)) break; out.push(nx, ny); x = nx; y = ny; px = dx; py = dy; } return out; };
    const f = half(1), b = half(-1); const pts = []; for (let i = b.length - 2; i >= 0; i -= 2) pts.push(b[i], b[i + 1]); pts.push(sd[0], sd[1]); for (let i = 0; i < f.length; i++) pts.push(f[i]);
    if (pts.length < 8) continue; for (let i = 0; i < pts.length; i += 2) { const c = cellOf(pts[i], pts[i + 1]); if (c < 0) continue; (occ[c] || (occ[c] = [])).push(pts[i], pts[i + 1], id); }
    lines.push({ pts, w, closed: false }); }
  return lines;
};
/* apply symmetry to a freshly drawn point list (mm). returns array of point lists */
FH.symmetry = function (pts, mode, n, W, H) {
  const cx = W / 2, cy = H / 2; const map = (f) => { const o = new Array(pts.length); for (let i = 0; i < pts.length; i += 2) { const r = f(pts[i] - cx, pts[i + 1] - cy); o[i] = r[0] + cx; o[i + 1] = r[1] + cy; } return o; };
  const res = [pts];
  if (mode === 'mirrorV' || mode === 'quad') res.push(map((x, y) => [-x, y]));
  if (mode === 'mirrorH' || mode === 'quad') res.push(map((x, y) => [x, -y]));
  if (mode === 'quad') res.push(map((x, y) => [-x, -y]));
  if (mode === 'radial' || mode === 'kaleido') { for (let k = 1; k < n; k++) { const a = k * U.TAU / n, ca = Math.cos(a), sa = Math.sin(a); res.push(map((x, y) => [x * ca - y * sa, x * sa + y * ca])); if (mode === 'kaleido') res.push(map((x, y) => { const xx = x * ca - y * sa, yy = x * sa + y * ca; return [xx, -yy]; })); } if (mode === 'kaleido') res.push(map((x, y) => [x, -y])); }
  return res;
};
/* stroke hit test for eraser */
FH.hit = function (s, x, y, r) {
  const p = s.tool === 'spiro' ? null : s.pts; if (s.tool === 'spiro') return Math.abs(Math.hypot(x - s.pts[0], y - s.pts[1]) - (s.radius || 5) * 0.7) < (s.radius || 5) * 0.45 || Math.hypot(x - s.pts[0], y - s.pts[1]) < r * 2;
  const reach = r + (s.o.size || 0) / 2 + (s.tool === 'rake' || s.tool === 'echo' ? (s.o.count || 1) * s.o.spacing : 0);
  for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < reach * reach) return true; return false;
};

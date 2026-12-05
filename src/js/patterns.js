/* ===== Pattern engine: 33 vector line textures. Geometry is in millimetres. ===== */
const P = {};
P.defaults = {
  enabled: false, pattern: 'straight', size: 2, gap: 0.15, irr: 20, mark: 100, flow: 0, spacing: 0.7, thickness: 0.12,
  direction: 0, density: 100, shape: 35, length: 8, minLen: 0.5, cx: 50, cy: 50, roundness: 42, stretch: 0, coverage: 100,
  veinVar: 35, sizeVar: 35, invert: false, cluster: 0, edge: 0, seed: 0, refined: true, guilloche: 'braid',
  shading: false, toneRange: 100, smoothing: 25, color: '#000000', opacity: 100
};
const LINE = 'spacing thickness direction density irr flow';
const CELL = 'size gap direction irr flow roundness stretch coverage sizeVar invert seed';
const ANIMAL = 'size gap mark direction irr flow sizeVar cluster edge seed';
P.list = [
  { id: 'straight', name: 'Parallel lines', group: 'Lines and ribbons', desc: 'Crisp parallel hatching. Rotate Direction to match the artwork.', c: LINE },
  { id: 'wave', name: 'Smooth waves', group: 'Lines and ribbons', desc: 'Even sine waves. Shape strength sets the height, Pattern length the wavelength.', c: LINE + ' shape length' },
  { id: 'zigzag', name: 'Zigzag', group: 'Lines and ribbons', desc: 'Sharp triangular waves for a faceted, energetic texture.', c: LINE + ' shape length' },
  { id: 'scallop', name: 'Scallops', group: 'Lines and ribbons', desc: 'Rows of joined arcs, like stacked shell edges.', c: LINE + ' size shape' },
  { id: 'chevron', name: 'Chevron ribbons', group: 'Lines and ribbons', desc: 'Bundles of V-shaped lines separated by open bands.', c: LINE + ' shape length' },
  { id: 'split', name: 'Branching lines', group: 'Lines and ribbons', desc: 'Lines that wander and fork like cracks or roots.', c: LINE + ' seed' },
  { id: 'cross', name: 'Crosshatch', group: 'Interlocking lattices', desc: 'Two perpendicular sets of hatching.', c: LINE },
  { id: 'weave', name: 'Woven lines', group: 'Interlocking lattices', desc: 'Basket-weave blocks of short lines that alternate direction.', c: LINE + ' size gap' },
  { id: 'herringbone', name: 'Herringbone weave', group: 'Interlocking lattices', desc: 'Columns of diagonal hatching that alternate slope.', c: LINE + ' size' },
  { id: 'hex', name: 'Hexagon grid', group: 'Interlocking lattices', desc: 'Honeycomb outlines.', c: 'size thickness direction density irr flow' },
  { id: 'scales', name: 'Interlocking scales', group: 'Interlocking lattices', desc: 'Overlapping fish-scale arcs in offset rows.', c: 'size thickness direction density irr flow' },
  { id: 'dragon-scales', name: 'Dragon scales · pointed', group: 'Organic textures', desc: 'Pointed scale outlines in offset rows. Shape strength lengthens the points.', c: 'size thickness direction density irr flow shape' },
  { id: 'cellular-scales', name: 'Cellular scales · solid fill', group: 'Organic textures', desc: 'Solid Voronoi cells separated by thin gaps.', c: CELL },
  { id: 'leaf-veins', name: 'Leaf veins', group: 'Organic textures', desc: 'A two-level network of major and minor veins.', c: 'size thickness direction irr flow veinVar seed' },
  { id: 'woodgrain', name: 'Wood grain', group: 'Organic textures', desc: 'Flowing grain lines that bend around knots.', c: LINE + ' length shape seed' },
  { id: 'snake-skin', name: 'Snake · diamond scales', group: 'Animal skin patterns', desc: 'Diamond scales on a staggered lattice.', c: CELL },
  { id: 'crocodile-skin', name: 'Crocodile · armor scutes', group: 'Animal skin patterns', desc: 'Rows of rounded rectangular scutes of varied width.', c: CELL },
  { id: 'leopard-rosettes', name: 'Leopard · broken rosettes', group: 'Animal skin patterns', desc: 'Broken rings of spots around open centres.', c: ANIMAL },
  { id: 'cheetah-spots', name: 'Cheetah · solid spots', group: 'Animal skin patterns', desc: 'Scattered solid spots with natural size variation.', c: ANIMAL },
  { id: 'zebra-stripes', name: 'Zebra · flowing stripes', group: 'Animal skin patterns', desc: 'Bold stripes that flow and fork.', c: 'size mark direction flow shape length edge seed' },
  { id: 'tiger-stripes', name: 'Tiger · tapered stripes', group: 'Animal skin patterns', desc: 'Tapered, curved stripes that fade at the ends.', c: ANIMAL + ' length' },
  { id: 'labyrinth', name: 'Labyrinth maze', group: 'Mathematical linework', desc: 'A single connected maze on a square grid.', c: 'size thickness direction density flow seed' },
  { id: 'greek-key', name: 'Greek-key meander', group: 'Mathematical linework', desc: 'Repeating squared meander bands.', c: 'size thickness direction density flow' },
  { id: 'hilbert', name: 'Hilbert curve', group: 'Mathematical linework', desc: 'One continuous space-filling curve.', c: 'spacing thickness direction density flow' },
  { id: 'truchet', name: 'Truchet arcs', group: 'Mathematical linework', desc: 'Random quarter-arc tiles forming meandering paths.', c: 'size thickness direction density flow seed' },
  { id: 'rays', name: 'Radial rays', group: 'Radial and decorative', desc: 'Lines radiating from a centre point.', c: 'spacing thickness direction density irr flow minLen cx cy' },
  { id: 'circles', name: 'Concentric rings', group: 'Radial and decorative', desc: 'Evenly spaced rings around a centre point.', c: 'spacing thickness density irr flow cx cy' },
  { id: 'spiral', name: 'Spiral', group: 'Radial and decorative', desc: 'An Archimedean spiral from a centre point.', c: 'spacing thickness direction density flow cx cy' },
  { id: 'petals', name: 'Floral rosettes', group: 'Radial and decorative', desc: 'Tiled rose curves. Shape strength adds petals.', c: 'size thickness direction density flow shape' },
  { id: 'refraction', name: 'Gradient lens · refraction', group: 'Optical linework', desc: 'Parallel lines bent by the artwork’s brightness, like light through glass.', c: LINE + ' shape size' },
  { id: 'interference', name: 'Two-source interference', group: 'Optical linework', desc: 'Fringes from two overlapping wave sources.', c: 'spacing thickness direction length cx cy' },
  { id: 'guilloche', name: 'Guilloché · engine engraving', group: 'Optical linework', desc: 'Banknote-style interlaced curves.', c: 'spacing thickness direction density shape length cx cy guilloche' },
  { id: 'moire', name: 'Moiré hatch', group: 'Optical linework', desc: 'Two hatch sets at a slight angle that beat against each other.', c: LINE + ' shape' }
];
P.byId = Object.fromEntries(P.list.map(p => [p.id, p]));
P.controls = {
  size: { label: 'Pattern size', min: 0.3, max: 20, step: 0.05, unit: 'mm' },
  gap: { label: 'Gap width', min: 0.03, max: 3, step: 0.01, unit: 'mm' },
  irr: { label: 'Irregularity', min: 0, max: 100, step: 1, unit: '%' },
  mark: { label: 'Mark thickness', min: 20, max: 200, step: 1, unit: '%' },
  flow: { label: 'Organic flow', min: 0, max: 100, step: 1, unit: '%' },
  spacing: { label: 'Spacing', min: 0.1, max: 10, step: 0.01, unit: 'mm' },
  thickness: { label: 'Thickness', min: 0.02, max: 3, step: 0.01, unit: 'mm' },
  direction: { label: 'Direction', min: 0, max: 180, step: 1, unit: '°' },
  density: { label: 'Density', min: 5, max: 100, step: 1, unit: '%' },
  shape: { label: 'Shape strength', min: 0, max: 100, step: 1, unit: '%' },
  length: { label: 'Pattern length', min: 1, max: 60, step: 0.1, unit: 'mm' },
  minLen: { label: 'Minimum line length', min: 0, max: 30, step: 0.1, unit: 'mm' },
  cx: { label: 'Center X', min: 0, max: 100, step: 1, unit: '%' },
  cy: { label: 'Center Y', min: 0, max: 100, step: 1, unit: '%' },
  roundness: { label: 'Roundness', min: 0, max: 100, step: 1, unit: '%' },
  stretch: { label: 'Stretch', min: 0, max: 100, step: 1, unit: '%' },
  coverage: { label: 'Cell coverage', min: 10, max: 100, step: 1, unit: '%' },
  veinVar: { label: 'Vein variation', min: 0, max: 100, step: 1, unit: '%' },
  sizeVar: { label: 'Cell size variation', min: 0, max: 100, step: 1, unit: '%' },
  cluster: { label: 'Natural clustering', min: 0, max: 100, step: 1, unit: '%' },
  edge: { label: 'Fine edge detail', min: 0, max: 100, step: 1, unit: '%' },
  seed: { label: 'Pattern variation / seed', min: 0, max: 999, step: 1, unit: '' }
};

/* ---------- generators (local frame, centred on 0,0, before rotation) ---------- */
const G = {};
function arcPts(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return o; }
function rows(C, step, fn) { const R = C.R; let k = 0; for (let y = -R; y <= R; y += step, k++) fn(y, k); }
function jit(C, amt) { return (C.rnd() - 0.5) * amt; }

G.straight = C => { const { p, R } = C; rows(C, p.spacing, (y) => { const yy = y + jit(C, p.spacing * p.irr / 100 * 0.8); C.line([-R, yy, R, yy]); }); };
G.cross = C => { G.straight(C); const { p, R } = C; for (let x = -R; x <= R; x += p.spacing) { const xx = x + jit(C, p.spacing * p.irr / 100 * 0.8); C.line([xx, -R, xx, R]); } };
G.moire = C => { G.straight(C); const { p, R } = C; const a = (2 + p.shape / 100 * 10) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  rows(C, p.spacing, (y) => { const pts = [-R, y, R, y]; for (let i = 0; i < 4; i += 2) { const x = pts[i], yy = pts[i + 1]; pts[i] = x * ca - yy * sa; pts[i + 1] = x * sa + yy * ca; } C.line(pts); }); };
G.wave = C => { const { p, R } = C; const L = p.length, A = L * 0.35 * p.shape / 100, n = 24;
  rows(C, p.spacing, (y, k) => { const pts = []; const ph = jit(C, p.irr / 100 * 2); for (let x = -R; x <= R + L / n; x += L / n) pts.push(x, y + A * Math.sin(x / L * U.TAU + ph)); C.line(pts); }); };
G.zigzag = C => { const { p, R } = C; const L = p.length, A = L * 0.35 * p.shape / 100;
  rows(C, p.spacing, (y) => { const pts = []; let s = 1; for (let x = -R - L; x <= R + L; x += L / 2) { pts.push(x, y + A * s); s = -s; } C.line(pts); }); };
G.scallop = C => { const { p, R } = C; const z = p.size, h = z * 0.5 * Math.max(0.05, p.shape / 50);
  rows(C, p.spacing, (y, k) => { const pts = []; const off = (k % 2) * z / 2; for (let x = -R - z + off; x <= R + z; x += z / 12) { const t = ((x - off) / z % 1 + 1) % 1; pts.push(x, y + h * Math.sin(Math.PI * t)); } C.line(pts); }); };
G.chevron = C => { const { p, R } = C; const L = p.length, A = L * 0.5 * Math.max(0.05, p.shape / 50); const per = 4, band = p.spacing * (per + 2);
  for (let y0 = -R - A; y0 <= R + A; y0 += band) for (let i = 0; i < per; i++) { const y = y0 + i * p.spacing; const pts = []; let s = 1; for (let x = -R - L; x <= R + L; x += L / 2) { pts.push(x, y + A * s); s = -s; } C.line(pts); } };
G.split = C => {
  const { p, R } = C; const s = p.spacing, cell = s * 0.85, n = Math.ceil(2 * R / cell) + 2; const occ = new Int32Array(n * n).fill(-1);
  const ci = (x, y) => { const i = Math.floor((x + R) / cell), j = Math.floor((y + R) / cell); return i < 0 || j < 0 || i >= n || j >= n ? -2 : j * n + i; };
  const strands = []; let id = 0; for (let x = -R; x <= R; x += s * 2.2) strands.push({ x: x + jit(C, s), y: R, a: -Math.PI / 2, id: id++, pts: [] });
  const step = s * 0.5; let guard = 0;
  while (strands.length && guard++ < 400000) {
    const st = strands.pop(); st.pts.push(st.x, st.y); let life = 0;
    while (life++ < 100000) {
      st.a += (C.rnd() - 0.5) * 0.25 * (0.4 + p.irr / 100) + (-Math.PI / 2 - st.a) * 0.08;
      const nx = st.x + Math.cos(st.a) * step, ny = st.y + Math.sin(st.a) * step; const c = ci(nx, ny);
      if (c === -2) { st.pts.push(nx, ny); break; }
      if (occ[c] !== -1 && occ[c] !== st.id) break;
      occ[c] = st.id; st.x = nx; st.y = ny; st.pts.push(nx, ny);
      if (C.rnd() < 0.015 + p.irr / 100 * 0.04) { const b = { x: nx, y: ny, a: st.a + (C.rnd() < 0.5 ? -1 : 1) * (0.45 + C.rnd() * 0.3), id: id++, pts: [] }; strands.push(b); }
    }
    if (st.pts.length > 4) C.line(st.pts);
  }
};
G.weave = C => { const { p, R } = C; const z = Math.max(p.size, p.spacing * 2); const n = Math.max(2, Math.round((z - p.gap) / p.spacing)); const inset = p.gap / 2;
  for (let y = -R; y < R; y += z) for (let x = -R; x < R; x += z) { const odd = (Math.round((x + R) / z) + Math.round((y + R) / z)) % 2; for (let i = 0; i < n; i++) { const t = inset + (i + 0.5) * (z - 2 * inset) / n; if (odd) C.line([x + t, y + inset, x + t, y + z - inset]); else C.line([x + inset, y + t, x + z - inset, y + t]); } } };
G.herringbone = C => { const { p, R } = C; const z = p.size; const s = p.spacing * Math.SQRT2; let k = 0;
  for (let x0 = -R; x0 < R; x0 += z, k++) { const sg = k % 2 ? 1 : -1, x1 = x0 + z; for (let c = -2 * R - z; c <= 2 * R + z; c += s) { const ya = sg * x0 + c, yb = sg * x1 + c; if (Math.max(ya, yb) < -R || Math.min(ya, yb) > R) continue; C.line([x0, ya, x1, yb]); } } };
G.hex = C => { const { p, R } = C; const r = p.size / 2, w = Math.sqrt(3) * r; let k = 0;
  for (let y = -R; y <= R + r; y += 1.5 * r, k++) for (let x = -R + (k % 2) * w / 2; x <= R + w; x += w) { if (!C.near(x, y, r)) continue; const pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } C.line(pts, true); } };
G.scales = C => { const { p, R } = C; const z = p.size; let k = 0;
  for (let y = -R; y <= R + z; y += z * 0.5, k++) for (let x = -R + (k % 2) * z / 2; x <= R + z; x += z) if (C.near(x, y, z)) C.line(arcPts(x, y, z / 2, 0, Math.PI, 16)); };
G['dragon-scales'] = C => { const { p, R } = C; const z = p.size, h = z * (0.45 + p.shape / 100 * 0.8); let k = 0;
  for (let y = -R; y <= R + z; y += z * 0.55, k++) for (let x = -R + (k % 2) * z / 2; x <= R + z; x += z) {
    if (!C.near(x, y, z)) continue; const pts = []; const a = [x - z / 2, y], tip = [x, y + h], b = [x + z / 2, y];
    for (let i = 0; i <= 10; i++) { const t = i / 10; const cx = x - z * 0.5, cy = y + h * 0.75; pts.push((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * tip[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * tip[1]); }
    for (let i = 1; i <= 10; i++) { const t = i / 10; const cx = x + z * 0.5, cy = y + h * 0.75; pts.push((1 - t) ** 2 * tip[0] + 2 * (1 - t) * t * cx + t * t * b[0], (1 - t) ** 2 * tip[1] + 2 * (1 - t) * t * cy + t * t * b[1]); }
    C.line(pts);
  } };
function voronoi(C, z, jitter, sy = 1) {
  const R = C.R; const n = Math.ceil(2 * R / z) + 3; const seeds = []; const at = (i, j) => seeds[j * n + i];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r1 = U.hash(i, j, C.seed * 7 + 1), r2 = U.hash(i, j, C.seed * 7 + 2); seeds.push([-R - z + (i + 0.5 + (r1 - 0.5) * jitter) * z, (-R - z + (j + 0.5 + (r2 - 0.5) * jitter) * z) * sy]); }
  const cells = [];
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const s = at(i, j); if (!C.near(s[0], s[1], z * 2)) continue; let poly = [s[0] - z * 3, s[1] - z * 3 * sy, s[0] + z * 3, s[1] - z * 3 * sy, s[0] + z * 3, s[1] + z * 3 * sy, s[0] - z * 3, s[1] + z * 3 * sy];
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const q = at(ii, jj);
      const a = q[0] - s[0], b = q[1] - s[1], c = (q[0] * q[0] + q[1] * q[1] - s[0] * s[0] - s[1] * s[1]) / 2; poly = U.clipHalf(poly, a, b, c); if (poly.length < 6) break; }
    if (poly.length >= 6) cells.push({ poly, s, i, j });
  }
  return cells;
}
function shapeCell(C, poly, cx, cy, gap, cov, rough) {
  // shrink by gap (approx) then coverage, then round
  let r = 0; for (let i = 0; i < poly.length; i += 2) r += Math.hypot(poly[i] - cx, poly[i + 1] - cy); r /= poly.length / 2;
  const s = Math.max(0.05, (r - gap / 2) / r) * cov; let o = U.scalePts(poly, cx, cy, s);
  if (C.p.refined) o = U.chaikin(o, Math.round(rough * 4), true);
  return o;
}
G['cellular-scales'] = C => { const { p } = C; const cells = voronoi(C, p.size, 0.2 + p.irr / 100 * 0.8 + p.sizeVar / 100 * 0.4, 1 + p.stretch / 100);
  for (const c of cells) { const [cx, cy] = U.centroid(c.poly); const sv = 1 - p.sizeVar / 100 * 0.35 * U.hash(c.i, c.j, C.seed + 5); C.fill(shapeCell(C, c.poly, cx, cy, p.gap, p.coverage / 100 * sv, p.roundness / 100)); }
  if (p.invert) C.invertFill = true; };
G['leaf-veins'] = C => { const { p } = C; const big = voronoi(C, p.size * 3, 0.9), small = voronoi(C, p.size, 0.6 + p.veinVar / 100 * 0.4);
  for (const c of small) C.line(U.chaikin(c.poly, p.refined ? 1 : 0, true), true, p.thickness * (0.6 + p.veinVar / 100 * 0.8 * U.hash(c.i, c.j, 9)));
  for (const c of big) C.line(c.poly, true, p.thickness * 2.4); };
G.woodgrain = C => { const { p, R } = C; const L = p.length * 3; const knots = []; const nk = Math.round(R * R / (L * L) * 1.2) + 1;
  for (let i = 0; i < nk; i++) knots.push([(C.rnd() * 2 - 1) * R, (C.rnd() * 2 - 1) * R, p.spacing * (2 + C.rnd() * 4)]);
  const dy = (x, y) => { let d = U.fbm(x / L, y / (L * 0.25), C.seed + 3, 3) * L * 0.15 * (0.3 + p.shape / 100); for (const k of knots) { const ex = (x - k[0]) / (k[2] * 3), ey = (y - k[1]) / (k[2] * 1.4); const e = Math.exp(-(ex * ex + ey * ey)); d += Math.sign(y - k[1] || 1) * k[2] * 1.2 * e; } return d; };
  rows(C, p.spacing, (y) => { const pts = []; for (let x = -R; x <= R; x += p.spacing * 0.6) pts.push(x, y + dy(x, y)); C.line(pts); });
  for (const k of knots) for (let r = k[2] * 0.25; r < k[2] * 0.9; r += p.spacing) { const pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * U.TAU; pts.push(k[0] + Math.cos(a) * r * 2.2, k[1] + Math.sin(a) * r); } C.line(pts, true); } };
G['snake-skin'] = C => { const { p, R } = C; const z = p.size, zh = z * 0.5 * (1 + p.stretch / 100) * 1.25; let k = 0;
  for (let y = -R; y <= R + zh; y += zh, k++) for (let x = -R + (k % 2) * z / 2; x <= R + z; x += z) {
    const v = 1 - p.sizeVar / 100 * 0.3 * U.hash(Math.round(x * 10), Math.round(y * 10), C.seed); const jx = jit(C, z * p.irr / 100 * 0.2), jy = jit(C, zh * p.irr / 100 * 0.2);
    const poly = [x + jx, y - zh + jy, x + z / 2 + jx, y + jy, x + jx, y + zh + jy, x - z / 2 + jx, y + jy];
    C.fill(shapeCell(C, poly, x + jx, y + jy, p.gap * 1.6, p.coverage / 100 * v, p.roundness / 100)); }
  if (p.invert) C.invertFill = true; };
G['crocodile-skin'] = C => { const { p, R } = C; const z = p.size; const rh = z * 0.9; let k = 0;
  for (let y = -R; y <= R + rh; y += rh, k++) { let x = -R - z * C.rnd(); while (x < R + z) { const w = z * (0.7 + C.rnd() * (0.4 + p.sizeVar / 100 * 1.2)) * (1 + p.stretch / 100);
      const poly = [x, y, x + w, y, x + w, y + rh, x, y + rh]; const cx = x + w / 2, cy = y + rh / 2; const j = p.irr / 100 * 0.15 * z;
      const jp = poly.map((v, i) => v + jit(C, j)); C.fill(shapeCell(C, jp, cx, cy, p.gap * 1.4, p.coverage / 100, p.roundness / 100)); x += w; } }
  if (p.invert) C.invertFill = true; };
function blob(C, cx, cy, rx, ry, rotA, n, edge) { const o = []; const ca = Math.cos(rotA), sa = Math.sin(rotA); const s = C.rnd() * 100;
  for (let i = 0; i < n; i++) { const a = i / n * U.TAU; const nr = 1 + U.noise(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5, C.seed) * 0.18 + U.noise(Math.cos(a) * 5 + s, Math.sin(a) * 5, C.seed + 4) * 0.12 * edge; const x = Math.cos(a) * rx * nr, y = Math.sin(a) * ry * nr; o.push(cx + x * ca - y * sa, cy + x * sa + y * ca); }
  return o; }
function scatter(C, z, fn) { const R = C.R; const g = z; for (let y = -R; y <= R; y += g) for (let x = -R; x <= R; x += g) { const cl = C.p.cluster / 100; const cxo = U.noise(x / (z * 4), y / (z * 4), C.seed + 11) * z * cl; const px = x + g * 0.5 + jit(C, g * (0.3 + C.p.irr / 100 * 0.6)) + cxo, py = y + g * 0.5 + jit(C, g * (0.3 + C.p.irr / 100 * 0.6)) + cxo * 0.6; if (C.near(px, py, g)) fn(px, py); } }
G['cheetah-spots'] = C => { const { p } = C; const z = p.size; scatter(C, z, (x, y) => { const r = z * 0.24 * p.mark / 100 * (1 - p.sizeVar / 100 * 0.5 * C.rnd()); if (r < p.gap * 0.3) return; C.fill(blob(C, x, y, r, r * (0.8 + C.rnd() * 0.35), C.rnd() * Math.PI, 28, p.edge / 100)); }); };
G['leopard-rosettes'] = C => { const { p } = C; const z = p.size * 1.6; scatter(C, z, (x, y) => {
  const R0 = z * 0.3 * (1 - p.sizeVar / 100 * 0.3 * C.rnd()); const th = Math.max(p.gap, R0 * 0.32 * p.mark / 100); const nseg = 3 + Math.floor(C.rnd() * 3); const a0 = C.rnd() * U.TAU; const gapA = 0.25 + C.rnd() * 0.3;
  for (let i = 0; i < nseg; i++) { const s = a0 + i * U.TAU / nseg + gapA / 2, e = a0 + (i + 1) * U.TAU / nseg - gapA / 2; const pts = []; const n = 10; const e1 = p.edge / 100;
    for (let k = 0; k <= n; k++) { const a = s + (e - s) * k / n; const rr = R0 + th / 2 + U.noise(a * 3, i, C.seed) * th * 0.3 * (1 + e1); pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9); }
    for (let k = n; k >= 0; k--) { const a = s + (e - s) * k / n; const rr = R0 - th / 2 + U.noise(a * 3 + 9, i, C.seed) * th * 0.3 * (1 + e1); pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9); }
    C.fill(U.chaikin(pts, 2, true)); }
  if (C.rnd() < 0.35) { const r = R0 * 0.25; C.fill(blob(C, x, y, r, r, 0, 16, p.edge / 100)); } }); };
G['zebra-stripes'] = C => { const { p } = C; const z = p.size * 1.5, L = p.length * 2.5, amp = (0.4 + p.shape / 100 * 1.6); const duty = U.clamp(0.5 * p.mark / 100, 0.08, 0.92); const k = Math.cos(Math.PI * duty);
  C.field = (x, y) => { const w = U.fbm(x / L, y / L, C.seed + 1, 3) * L * 0.25 * amp; const e = p.edge / 100 * U.noise(x / (z * 0.3), y / (z * 0.3), C.seed + 8) * 0.25; return Math.sin((y + w) / z * U.TAU) - k + e; }; };
G['tiger-stripes'] = C => { const { p, R } = C; const z = p.size, L = p.length * 1.5; let row = 0;
  for (let y0 = -R; y0 <= R; y0 += L * 1.1, row++) for (let x = -R + (row % 2) * z / 2; x <= R; x += z * (0.8 + C.rnd() * 0.6)) {
    const len = L * (0.5 + C.rnd() * 0.7) * (1 - p.sizeVar / 100 * 0.4 * C.rnd()); const wMax = z * 0.22 * p.mark / 100; const n = 16; const yb = y0 + jit(C, L * 0.4); const L1 = [], L2 = [];
    for (let i = 0; i <= n; i++) { const t = i / n; const yy = yb + t * len; const xx = x + U.noise(yy / (L * 0.6), x, C.seed + 2) * z * 0.6 * (0.3 + p.irr / 100) + U.noise(x, yy / z, C.seed + 9) * z * 0.15 * p.edge / 100; const w = wMax * Math.pow(Math.sin(Math.PI * t), 0.7) + 1e-4; L1.push(xx - w, yy); L2.push(xx + w, yy); }
    const poly = L1.slice(); for (let i = L2.length - 2; i >= 0; i -= 2) poly.push(L2[i], L2[i + 1]); C.fill(poly); } };
G.labyrinth = C => { const { p, R } = C; const z = p.size; const n = Math.min(400, Math.ceil(2 * R / z)); const N = n * n; const vis = new Uint8Array(N); const wallR = new Uint8Array(N).fill(1), wallD = new Uint8Array(N).fill(1);
  const st = [Math.floor(C.rnd() * N)]; vis[st[0]] = 1;
  while (st.length) { const c = st[st.length - 1]; const i = c % n, j = (c / n) | 0; const nb = []; if (i > 0 && !vis[c - 1]) nb.push(c - 1); if (i < n - 1 && !vis[c + 1]) nb.push(c + 1); if (j > 0 && !vis[c - n]) nb.push(c - n); if (j < n - 1 && !vis[c + n]) nb.push(c + n);
    if (!nb.length) { st.pop(); continue; } const q = nb[Math.floor(C.rnd() * nb.length)]; if (q === c + 1) wallR[c] = 0; else if (q === c - 1) wallR[q] = 0; else if (q === c + n) wallD[c] = 0; else wallD[q] = 0; vis[q] = 1; st.push(q); }
  const o = -n * z / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = j * n + i, x = o + i * z, y = o + j * z; if (wallR[c]) C.line([x + z, y, x + z, y + z]); if (wallD[c]) C.line([x, y + z, x + z, y + z]); }
  C.line([o, o, o + n * z, o]); C.line([o, o, o, o + n * z]); };
G['greek-key'] = C => { const { p, R } = C; const a = p.size / 4; const unit = [[0, 0], [0, 3], [3, 3], [3, 1], [1, 1], [1, 0]];
  for (let y = -R; y <= R; y += a * 4.5) { const pts = []; for (let x = -R - 4 * a; x <= R + 4 * a; x += 4 * a) for (const u of unit) pts.push(x + u[0] * a, y + (3 - u[1]) * a); pts.push(R + 8 * a, y + 3 * a); C.line(pts); } };
G.hilbert = C => { const { p, R } = C; const side = 2 * R; let ord = 1; while (side / (1 << ord) > p.spacing && ord < 9) ord++; const n = 1 << ord, cell = side / n; const pts = [];
  for (let d = 0; d < n * n; d++) { let rx, ry, t = d, x = 0, y = 0; for (let s = 1; s < n; s *= 2) { rx = 1 & (t / 2); ry = 1 & (t ^ rx); if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } const tmp = x; x = y; y = tmp; } x += s * rx; y += s * ry; t = Math.floor(t / 4); } pts.push(-R + (x + 0.5) * cell, -R + (y + 0.5) * cell); }
  C.line(pts); };
G.truchet = C => { const { p, R } = C; const z = p.size;
  for (let y = -R; y < R; y += z) for (let x = -R; x < R; x += z) { if (C.rnd() < 0.5) { C.line(arcPts(x, y, z / 2, 0, Math.PI / 2, 8)); C.line(arcPts(x + z, y + z, z / 2, Math.PI, Math.PI * 1.5, 8)); } else { C.line(arcPts(x + z, y, z / 2, Math.PI / 2, Math.PI, 8)); C.line(arcPts(x, y + z, z / 2, -Math.PI / 2, 0, 8)); } } };
G.rays = C => { const { p } = C; const [cx, cy] = C.center; const Rm = C.maxR; const ref = Math.min(C.W, C.H) / 2; const n = Math.max(6, Math.round(U.TAU * ref / p.spacing)); const off = p.direction * Math.PI / 180;
  for (let i = 0; i < n; i++) { const a = off + i / n * U.TAU + jit(C, U.TAU / n * p.irr / 100); const r0 = p.minLen + C.rnd() * p.irr / 100 * ref * 0.3; C.line([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * Rm, cy + Math.sin(a) * Rm]); } };
G.circles = C => { const { p } = C; const [cx, cy] = C.center; for (let r = p.spacing; r <= C.maxR; r += p.spacing) { const rr = r + jit(C, p.spacing * p.irr / 100 * 0.6); const n = Math.max(24, Math.ceil(U.TAU * rr / 0.3)); C.line(arcPts(cx, cy, rr, 0, U.TAU, n)); } };
G.spiral = C => { const { p } = C; const [cx, cy] = C.center; const pts = []; const off = p.direction * Math.PI / 180; let th = 0;
  while (true) { const r = p.spacing * th / U.TAU; if (r > C.maxR) break; pts.push(cx + Math.cos(th + off) * r, cy + Math.sin(th + off) * r); th += Math.min(0.3, 0.25 / Math.max(r, 0.5)); } C.line(pts); };
G.petals = C => { const { p, R } = C; const z = p.size; const k = Math.round(3 + p.shape / 100 * 5); const w = z, h = z * Math.sqrt(3) / 2; let row = 0;
  for (let y = -R; y <= R + z; y += h, row++) for (let x = -R + (row % 2) * w / 2; x <= R + z; x += w) { if (!C.near(x, y, z)) continue; const pts = []; const r = z * 0.46; const n = 64; for (let i = 0; i <= n; i++) { const t = i / n * (k % 2 ? Math.PI : U.TAU); const rr = r * Math.cos(k * t); pts.push(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } C.line(pts); C.line(arcPts(x, y, r * 0.18, 0, U.TAU, 16), true); } };
G.refraction = C => { const { p, R } = C; const A = p.size * (0.3 + p.shape / 100 * 2.5);
  const disp = (lx, ly) => { if (C.lum) { const [x, y] = C.toCard(lx, ly); return (C.lum(x, y) - 0.5) * 2 * A; } const r2 = (lx * lx + ly * ly) / (C.W * C.W * 0.12); return -ly * Math.exp(-r2) * A / (p.size * 2); };
  rows(C, p.spacing, (y) => { const pts = []; const st = Math.max(0.1, p.spacing * 0.5); for (let x = -R; x <= R; x += st) pts.push(x, y + disp(x, y)); C.line(pts); }); };
G.interference = C => { const { p } = C; const lam = p.spacing * 2; const a = p.direction * Math.PI / 180; const [cx, cy] = C.center; const d = p.length;
  const s1 = [cx - Math.cos(a) * d / 2, cy - Math.sin(a) * d / 2], s2 = [cx + Math.cos(a) * d / 2, cy + Math.sin(a) * d / 2];
  C.fieldCard = true;
  C.field = (x, y) => { const dx1 = x - s1[0], dy1 = y - s1[1], dx2 = x - s2[0], dy2 = y - s2[1]; const r1 = Math.hypot(dx1, dy1) || 1e-6, r2 = Math.hypot(dx2, dy2) || 1e-6;
    const gs = Math.max(0.25, Math.hypot(dx1 / r1 + dx2 / r2, dy1 / r1 + dy2 / r2)), gd = Math.max(0.25, Math.hypot(dx1 / r1 - dx2 / r2, dy1 / r1 - dy2 / r2));
    const u = (r1 + r2) / lam, v = (r1 - r2) / lam; const du = Math.abs(((u % 1) + 1) % 1 - 0.5) * lam / gs, dv = Math.abs(((v % 1) + 1) % 1 - 0.5) * lam / gd;
    return C.p.thickness / 2 - Math.min(du, dv); }; };
G.guilloche = C => { const { p, R } = C; const sh = 0.15 + p.shape / 100;
  if (p.guilloche === 'rosette') { const [cx0, cy0] = C.center; const off = p.direction * Math.PI / 180; const lc = (x, y) => [x - cx0, y - cy0];
    for (let R0 = p.length; R0 <= C.maxR + p.length; R0 += p.length) { const lobes = Math.max(6, Math.round(R0 / p.length * 9)); const ncur = Math.max(4, Math.round(p.length / p.spacing / 1.5));
      for (let c = 0; c < ncur; c++) { const ph = c / ncur * U.TAU / lobes; const pts = []; const n = Math.max(200, lobes * 30); for (let i = 0; i <= n; i++) { const t = i / n * U.TAU; const r = R0 + Math.sin(lobes * t + ph * lobes) * p.length * 0.45 * sh; pts.push(cx0 + Math.cos(t + off) * r, cy0 + Math.sin(t + off) * r); } C.cardLine(pts); } }
    return; }
  const L = p.length, bandH = L * 0.7; const ncur = Math.max(3, Math.round(bandH / p.spacing / 1.2));
  for (let y0 = -R; y0 <= R; y0 += bandH) for (let c = 0; c < ncur; c++) { const ph = c / ncur * U.TAU; const pts = []; for (let x = -R; x <= R; x += L / 40) { const env = 0.5 + 0.5 * Math.sin(x / (L * 3) * U.TAU); pts.push(x, y0 + bandH / 2 + Math.sin(x / L * U.TAU + ph) * bandH * 0.48 * sh * (0.6 + 0.4 * env) + Math.sin(x / L * 2 * U.TAU - ph) * bandH * 0.1 * sh); } C.line(pts); } };

/* ---------- generate: run a generator and post-process into card coordinates ---------- */
P.generate = function (p, W, H, lum) {
  const D = Math.hypot(W, H); const pad = 2 * Math.max(p.spacing, p.size, p.length * 0.5); const R = D / 2 + pad;
  const a = p.direction * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); const cxC = W / 2, cyC = H / 2;
  const center = [W * p.cx / 100, H * p.cy / 100];
  const maxR = Math.max(Math.hypot(center[0], center[1]), Math.hypot(W - center[0], center[1]), Math.hypot(center[0], H - center[1]), Math.hypot(W - center[0], H - center[1]));
  const radial = ['rays', 'circles', 'spiral', 'interference'].includes(p.pattern) || (p.pattern === 'guilloche' && p.guilloche === 'rosette');
  const toCard = (x, y) => [cxC + x * ca - y * sa, cyC + x * sa + y * ca];
  const near = (lx, ly, m = 0) => { const x = cxC + lx * ca - ly * sa, y = cyC + lx * sa + ly * ca; const q = m + pad; return x > -q && y > -q && x < W + q && y < H + q; };
  const C = { near, p, W, H, R, D, seed: p.seed | 0, rnd: U.rng((p.seed | 0) * 9973 + 17), lum, toCard, center, maxR, strokes: [], fills: [], field: null, invertFill: false, fieldCard: false };
  C.line = (pts, closed = false, w) => C.strokes.push({ pts, closed, w, local: !radial });
  C.cardLine = (pts, closed = false, w) => C.strokes.push({ pts, closed, w, local: false });
  C.fill = (pts) => { if (pts.length >= 6) C.fills.push({ pts, local: !radial }); };
  (G[p.pattern] || G.straight)(C);
  // transform local -> card
  const tf = (pts) => { const o = new Array(pts.length); for (let i = 0; i < pts.length; i += 2) { o[i] = cxC + pts[i] * ca - pts[i + 1] * sa; o[i + 1] = cyC + pts[i] * sa + pts[i + 1] * ca; } return o; };
  const inBox = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { const x = pts[i], y = pts[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const m = pad; return !(x1 < -m || y1 < -m || x0 > W + m || y0 > H + m); };
  const flow = p.flow / 100, fs = Math.max(p.size, p.spacing * 4) * 3, fa = flow * Math.max(p.size, p.spacing * 3) * 0.7;
  const warp = (pts) => { if (!flow) return pts; const o = new Array(pts.length); for (let i = 0; i < pts.length; i += 2) { const x = pts[i], y = pts[i + 1]; o[i] = x + U.fbm(x / fs, y / fs, C.seed + 101, 3) * fa; o[i + 1] = y + U.fbm(x / fs + 50, y / fs, C.seed + 202, 3) * fa; } return o; };
  const step = U.clamp(Math.min(p.spacing, p.size) * 0.5, 0.12, 0.6);
  const strokes = [], fills = [];
  for (const s of C.strokes) { let pts = s.local ? tf(s.pts) : s.pts; if (!inBox(pts)) continue; if (flow || p.shading) pts = U.resample(pts, step, s.closed); pts = warp(pts); strokes.push({ pts, closed: s.closed, w: s.w || p.thickness }); }
  for (const f of C.fills) { let pts = f.local ? tf(f.pts) : f.pts; if (!inBox(pts)) continue; if (flow) pts = warp(U.resample(pts, step, true)); fills.push({ pts }); }
  // density: break strokes into organic dashes / drop fills
  let outStrokes = strokes;
  if (p.density < 100) {
    const dens = p.density / 100; outStrokes = []; const ds = Math.max(p.spacing, p.thickness * 4) * 2.5; let sid = 0;
    for (const s of strokes) { sid++; const pts = U.resample(s.pts, Math.max(0.08, ds / 6), s.closed); let cur = [];
      for (let i = 0; i < pts.length; i += 2) { const v = (U.noise(pts[i] / ds + sid * 7.1, pts[i + 1] / ds, C.seed + 303) + 1) / 2; if (v < dens * 1.05 - 0.02 + (dens > 0.95 ? 1 : 0)) cur.push(pts[i], pts[i + 1]); else { if (cur.length >= 4) outStrokes.push({ pts: cur, closed: false, w: s.w }); cur = []; } }
      if (cur.length >= 4) outStrokes.push({ pts: cur, closed: s.closed && cur.length === pts.length, w: s.w }); }
    for (let i = fills.length - 1; i >= 0; i--) if (U.hash(i, 3, C.seed) > dens) fills.splice(i, 1);
  }
  if (p.minLen > 0 && p.pattern !== 'rays') outStrokes = outStrokes.filter(s => s.closed || U.polyLen(s.pts) >= p.minLen);
  let field = null;
  if (C.field) { const f = C.field; field = C.fieldCard ? f : (x, y) => { const dx = x - cxC, dy = y - cyC; let lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca; if (flow) { lx += U.fbm(x / fs, y / fs, C.seed + 101, 3) * fa; ly += U.fbm(x / fs + 50, y / fs, C.seed + 202, 3) * fa; } return f(lx, ly); }; }
  return { strokes: outStrokes, fills, field, invertFill: C.invertFill };
};

/* Quick detail presets and UV printer starting detail */
P.quick = {
  fine: { spacing: 0.45, thickness: 0.08, size: 1.4, gap: 0.1 },
  balanced: { spacing: 0.7, thickness: 0.12, size: 2, gap: 0.15 },
  bold: { spacing: 1.2, thickness: 0.25, size: 3.2, gap: 0.25 }
};
P.printers = {
  custom: null,
  'eufy-e1': { label: 'eufyMake E1 · 1440 DPI', thickness: 0.12, spacing: 0.6, gap: 0.15, note: 'Starting point only: about 0.12 mm lines and 0.15 mm gaps. Confirm with a test print.' },
  'xtool-o1': { label: 'xTool O1 Omni · 720 × 1440 DPI', thickness: 0.16, spacing: 0.8, gap: 0.2, note: 'Starting point only: about 0.16 mm lines and 0.2 mm gaps (720 DPI axis is coarser). Confirm with a test print.' }
};

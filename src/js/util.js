/* ===== Utilities: math, noise, color, geometry, PNG DPI, ZIP ===== */
const U = {};
U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
U.lerp = (a, b, t) => a + (b - a) * t;
U.TAU = Math.PI * 2;
U.uid = () => Math.random().toString(36).slice(2, 10);

U.rng = function (seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
U.hash = function (i, j, s) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
U.noise = function (x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = U.hash(ix, iy, s), b = U.hash(ix + 1, iy, s), c = U.hash(ix, iy + 1, s), d = U.hash(ix + 1, iy + 1, s);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
};
U.fbm = function (x, y, s, oct = 4) {
  let v = 0, amp = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { v += amp * U.noise(x * f, y * f, s + o * 31); n += amp; amp *= 0.5; f *= 2.03; }
  return v / n;
};

/* ---- color ---- */
U.hexToRgb = (h) => { h = (h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
U.rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
U.rgbToHsl = function (r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
};
U.hslToRgb = function (h, s, l) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
};

/* ---- geometry ---- */
U.chaikin = function (pts, iters, closed) {
  let p = pts;
  for (let k = 0; k < iters; k++) {
    const out = []; const n = p.length / 2;
    if (!closed) out.push(p[0], p[1]);
    const lim = closed ? n : n - 1;
    for (let i = 0; i < lim; i++) {
      const j = (i + 1) % n;
      const x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[j * 2], y1 = p[j * 2 + 1];
      out.push(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1, 0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1);
    }
    if (!closed) out.push(p[p.length - 2], p[p.length - 1]);
    p = out;
  }
  return p;
};
U.centroid = function (pts) {
  let x = 0, y = 0; const n = pts.length / 2;
  for (let i = 0; i < pts.length; i += 2) { x += pts[i]; y += pts[i + 1]; }
  return [x / n, y / n];
};
U.scalePts = function (pts, cx, cy, s) {
  const o = new Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) { o[i] = cx + (pts[i] - cx) * s; o[i + 1] = cy + (pts[i + 1] - cy) * s; }
  return o;
};
/* keep half-plane a*x+b*y <= c ; poly is flat array */
U.clipHalf = function (poly, a, b, c) {
  const out = []; const n = poly.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = poly[i * 2], y0 = poly[i * 2 + 1], x1 = poly[j * 2], y1 = poly[j * 2 + 1];
    const d0 = a * x0 + b * y0 - c, d1 = a * x1 + b * y1 - c;
    if (d0 <= 0) out.push(x0, y0);
    if ((d0 <= 0) !== (d1 <= 0)) { const t = d0 / (d0 - d1); out.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); }
  }
  return out;
};
U.resample = function (pts, step, closed) {
  const n = pts.length / 2; if (n < 2) return pts.slice();
  const out = [pts[0], pts[1]];
  let carry = 0;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    const x0 = pts[i * 2], y0 = pts[i * 2 + 1], x1 = pts[j * 2], y1 = pts[j * 2 + 1];
    const L = Math.hypot(x1 - x0, y1 - y0); if (L === 0) continue;
    let d = step - carry;
    while (d <= L) { const t = d / L; out.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); d += step; }
    carry = L - (d - step);
  }
  const lx = closed ? pts[0] : pts[pts.length - 2], ly = closed ? pts[1] : pts[pts.length - 1];
  if (Math.hypot(out[out.length - 2] - lx, out[out.length - 1] - ly) > step * 0.2) out.push(lx, ly);
  return out;
};
U.polyLen = function (pts) { let L = 0; for (let i = 2; i < pts.length; i += 2) L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); return L; };
U.pointInPoly = function (x, y, p) {
  let ins = false; const n = p.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
/* offset an open/closed polyline by d along normals */
U.offsetLine = function (pts, d, closed) {
  const n = pts.length / 2, o = new Array(pts.length);
  for (let i = 0; i < n; i++) {
    const ip = closed ? (i - 1 + n) % n : Math.max(0, i - 1), inx = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
    let tx = pts[inx * 2] - pts[ip * 2], ty = pts[inx * 2 + 1] - pts[ip * 2 + 1];
    const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    o[i * 2] = pts[i * 2] - ty * d; o[i * 2 + 1] = pts[i * 2 + 1] + tx * d;
  }
  return o;
};

/* ---- downloads, PNG DPI, ZIP ---- */
let DLNS; // artifact-host downloads capability (null when not hosted)
U.downloadsReady = function () { if (DLNS !== undefined) return Promise.resolve(DLNS); if (!(window.claude && typeof window.claude.use === 'function')) { DLNS = null; return Promise.resolve(null); } return window.claude.use('downloads').then(ns => (DLNS = ns || null), () => (DLNS = null)); };
U.download = async function (blob, name) {
  const ns = await U.downloadsReady();
  if (ns) { try { await ns.save({ filename: name, data: blob }); return true; } catch (e) { if (e && e.code === 'declined') toast('Download cancelled.'); else if (e && e.code === 'rate_limited') toast('Another download is waiting for confirmation. Try again in a moment.', true); else toast('Download unavailable here: ' + ((e && (e.message || e.code)) || 'unknown error') + '. Open the HTML file directly in your browser to save files.', true); return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); return true;
};
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
U.crc32 = function (bytes, start = 0, end = bytes.length) { let c = 0xffffffff; for (let i = start; i < end; i++) c = CRC_T[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
U.pngSetDPI = function (bytes, dpi) {
  const ppm = Math.round(dpi / 0.0254);
  // strip existing pHYs, insert after IHDR (IHDR ends at 8+25=33)
  const chunk = new Uint8Array(21); const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
  dv.setUint32(17, U.crc32(chunk, 4, 17));
  const parts = [bytes.subarray(0, 33), chunk]; let p = 33;
  const bdv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  while (p < bytes.length) {
    const len = bdv.getUint32(p); const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    if (type !== 'pHYs') parts.push(bytes.subarray(p, p + 12 + len));
    p += 12 + len;
  }
  const total = parts.reduce((s, a) => s + a.length, 0); const out = new Uint8Array(total); let o = 0;
  for (const a of parts) { out.set(a, o); o += a.length; }
  return out;
};
U.canvasToPNG = function (canvas, dpi) {
  return new Promise((res, rej) => canvas.toBlob(async (b) => {
    if (!b) return rej(new Error('PNG encode failed (canvas too large for this browser?)'));
    const bytes = new Uint8Array(await b.arrayBuffer()); res(dpi ? U.pngSetDPI(bytes, dpi) : bytes);
  }, 'image/png'));
};
U.zip = function (files) {
  const enc = new TextEncoder(); const chunks = []; const central = []; let offset = 0;
  const now = new Date(); const dtime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const ddate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name); const data = f.data; const crc = U.crc32(data);
    const lh = new Uint8Array(30 + name.length); const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, dtime, true); lv.setUint16(12, ddate, true); lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); lh.set(name, 30);
    chunks.push(lh, data);
    const ch = new Uint8Array(46 + name.length); const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(12, dtime, true); cv.setUint16(14, ddate, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true); ch.set(name, 46); central.push(ch);
    offset += lh.length + data.length;
  }
  const csize = central.reduce((s, a) => s + a.length, 0);
  const end = new Uint8Array(22); const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, csize, true); ev.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], { type: 'application/zip' });
};
U.safeName = (s) => (s || 'layer').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, '_') || 'layer';
U.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
U.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
U.fmt = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString();

/* minimal PDF writer: pages = [{wPt, hPt, jpeg:Uint8Array, pxW, pxH}] -> Blob */
U.pdf = function (pages) {
  const enc = new TextEncoder(); const parts = []; let off = 0; const offs = [];
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); off += b.length; };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const n = pages.length; const obj = (id, body) => { offs[id] = off; push(`${id} 0 obj\n`); for (const b of [].concat(body)) push(b); push('\nendobj\n'); };
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  pages.forEach((p, i) => { const pid = 3 + i * 3, cid = pid + 1, iid = pid + 2; const w = p.wPt.toFixed(2), h = p.hPt.toFixed(2);
    obj(pid, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${iid} 0 R >> >> /Contents ${cid} 0 R >>`);
    const cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`; obj(cid, [`<< /Length ${cs.length} >>\nstream\n`, cs, '\nendstream']);
    obj(iid, [`<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, '\nendstream']); });
  const total = 3 + n * 3; const xref = off; let x = `xref\n0 ${total}\n0000000000 65535 f \n`; for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
};
U.canvasToJPEG = (c, q = 0.92) => new Promise((res, rej) => c.toBlob(async b => b ? res(new Uint8Array(await b.arrayBuffer())) : rej(new Error('JPEG encode failed')), 'image/jpeg', q));

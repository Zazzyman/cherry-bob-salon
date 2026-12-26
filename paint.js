'use strict';
/* Painting tools shared by everything: colors, soft shading, fabrics and layers.
   Head space: x = 0 is the middle, top of head about 40, chin 190.
   Body space is the same picture scaled up around the neck (see inBody in body.js). */

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* a small picture that is stamped many times: a finished image is much quicker to stamp than a canvas */
const stampCv = (w, h) => (typeof OffscreenCanvas === 'function' && OffscreenCanvas.prototype.transferToImageBitmap ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const stampOf = cv => (cv.transferToImageBitmap ? cv.transferToImageBitmap() : cv);
/* the i-th of a row of points that fill an area evenly without looking like a grid (k 0: across, 1: down) */
const spread = (i, k) => { const v = (i + 1) * (k ? 0.5698402909980532 : 0.7548776662466927) + 0.5; return v - Math.floor(v); };
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const bell = t => Math.exp(-t * t * 4);

/* ---------- colors ---------- */
const rgbMemo = new Map(), mixMemo = new Map();
const rgb = c => { let v = rgbMemo.get(c); if (!v) { const n = parseInt(c.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; if (rgbMemo.size > 6000) rgbMemo.clear(); rgbMemo.set(c, v); } return v; };
const mix = (a, b, t) => {
  const k = a + b + t; let v = mixMemo.get(k);
  if (v) return v;
  const A = rgb(a), B = rgb(b);
  v = '#' + A.map((q, i) => Math.round(lerp(q, B[i], t)).toString(16).padStart(2, '0')).join('');
  if (mixMemo.size > 6000) mixMemo.clear();
  mixMemo.set(k, v); return v;
};
const dark = (c, t) => mix(c, '#1d0b1c', t);
const light = (c, t) => mix(c, '#ffffff', t);
const lum = c => { const [r, g, b] = rgb(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a < 0.001 ? 0 : a})`; };
/* the cartoon look: flat bright color, crisp shadows and an ink line around everything */
const TOON = true;
const lineOf = c => (TOON ? (lum(c) < 0.13 ? light(c, 0.2) : dark(c, 0.62)) : lum(c) < 0.16 ? dark(c, 0.55) : dark(c, 0.42));
/* how thick the ink line is: a little thinner close up, so faces stay fine */
const inkW = () => clamp(1.55 / Math.pow(ZOOM, 0.6), 0.42, 1.9);

/* smooth curve through [y, x] keys */
function key(ks, y) {
  const n = ks.length;
  if (y <= ks[0][0]) return ks[0][1];
  if (y >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 1;
  while (y > ks[i][0]) i++;
  const tan = j => { const a = ks[Math.max(0, j - 1)], b = ks[Math.min(n - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [y0, p0] = ks[i - 1], [y1, p1] = ks[i], d = y1 - y0, t = (y - y0) / d, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * d * tan(i - 1) + (3 * t2 - 2 * t3) * p1 + (t3 - t2) * d * tan(i);
}

/* ---------- strokes, fills and airbrush ---------- */
let EDGE = 17;              /* how far edge shading reaches into a shape */
let ZOOM = 1;               /* pixels per unit, so soft edges stay smooth close up */
let LIT = false;            /* true while painting something the lamp will light afterwards: then most painted shading stays out */
let FINE = true;            /* false while drawing small pictures, so menus stay quick */
let MAT = { hi: 0.5, lo: 1 }; /* the fabric being painted right now */
const SHADE = '#22081a';
const P = d => (typeof d === 'string' ? new Path2D(d) : d);
/* fill a shape; with a line color it is also modelled: darker lower right, lit upper left */
/* what a material looks like in a cartoon: glossy ones get clean white bands beside the edge, the others a simple pattern */
function toonStuff(c, p, k) {
  const m = MAT, band = (a, u, f) => { const z = new Path2D(); z.addPath(p, new DOMMatrix([1, 0, 0, 1, a * k, a * k * 0.55])); z.addPath(p, new DOMMatrix([1, 0, 0, 1, (a + u) * k, (a + u) * k * 0.55])); c.fillStyle = f; c.fill(z, 'evenodd'); };
  if (m.tex) { c.fillStyle = texture(m.tex); c.fill(p); }
  if (m.rim) { c.fillStyle = 'rgba(30,6,40,.2)'; c.fill(p); band(0, 5, 'rgba(255,255,255,.17)'); }
  if (m.sheen) { if (m.sharp) band(4.5, 3.4, `rgba(255,255,255,${0.3 + 0.42 * m.sheen})`); else band(5, 8, 'rgba(255,255,255,.34)'); if (m.hi > 1.5) { band(11, 6, 'rgba(255,255,255,.5)'); band(21, 9, 'rgba(30,6,40,.2)'); band(33, 4, 'rgba(255,255,255,.45)'); } }
}
function paint(c, p, fill, line, w = 1.7) {
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (!line) return;
  if (TOON) { /* one crisp shadow along the lower right, then the ink line */
    if (fill && w >= 1.5) { const k = EDGE / 17, q = new Path2D(); q.rect(-3000, -3000, 6000, 6000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, -4.2 * k, -3.2 * k])); c.save(); c.clip(p); c.fillStyle = alpha('#3a0f4a', 0.17 * Math.min(1.2, MAT.lo)); c.fill(q, 'evenodd'); toonStuff(c, p, k); c.restore(); }
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = line; c.lineWidth = inkW() * clamp(w / 1.7, 0.4, 1.15); c.stroke(p); return;
  }
  if (fill && w >= 1.5) {
    c.save(); c.clip(p);
    const k = EDGE / 17;
    c.translate(-2.4 * k, -2.2 * k); softLine(c, p, SHADE, EDGE, (LIT ? 0.11 : 0.27) * MAT.lo);
    c.translate(4.6 * k, 4.8 * k); softLine(c, p, '#ffffff', 7 * k, (LIT ? 0.06 + 0.12 * (MAT.sheen || 0) : 0.3) * MAT.hi);
    c.restore();
  }
  c.strokeStyle = alpha(line, !LIT ? 0.62 : fill && w >= 1.5 ? 0.13 : 0.34); c.lineWidth = w * 0.52; c.stroke(p);
}
function stroke(c, d, color, w = 1.6) { c.strokeStyle = color; c.lineWidth = w; c.stroke(P(d)); }
function dot(c, x, y, r, fill, line, w = 1.2) {
  const p = new Path2D(); p.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); }
}
function oval(c, x, y, rx, ry, rot, fill, line, w = 1.2) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); }
}
function poly(pts, close = true) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; }
/* a line that fades out to both sides */
function softLine(c, d, color, w, a) {
  const p = P(d), n = FINE ? clamp(Math.ceil((w * ZOOM) / 4.5), 4, 15) : 3, q = alpha(color, (a * 1.12) / n);
  c.lineCap = c.lineJoin = 'round'; if (TOON) { c.strokeStyle = alpha(color, a * 0.62); c.lineWidth = w * 0.52; c.stroke(p); return; } c.strokeStyle = q;
  for (let i = 0; i < n; i++) { c.lineWidth = w * (1 - i / n); c.stroke(p); }
}
/* a soft round patch of color */
function glow(c, x, y, rx, ry, color, a, rot = 0) {
  if (rx <= 0 || ry <= 0) return;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  if (TOON) { g.addColorStop(0, alpha(color, a * 0.6)); g.addColorStop(0.6, alpha(color, a * 0.58)); g.addColorStop(0.68, alpha(color, 0)); c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore(); return; }
  g.addColorStop(0, alpha(color, a)); g.addColorStop(0.3, alpha(color, a * 0.76)); g.addColorStop(0.65, alpha(color, a * 0.25)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore();
}
/* any shape with a blurred edge (drawn far off the picture; only its shadow lands here) */
function soft(c, d, color, a, blur) {
  if (TOON) blur = Math.min(blur * 0.3, 0.6);
  const m = c.getTransform(), k = Math.hypot(m.a, m.b), off = 6000;
  c.save(); c.shadowColor = alpha(color, a); c.shadowBlur = blur * k * 2; c.shadowOffsetX = off; c.shadowOffsetY = 0;
  c.setTransform(m.a, m.b, m.c, m.d, m.e - off, m.f); c.fillStyle = '#000'; c.fill(P(d)); c.restore();
}
function grad(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, v]) => g.addColorStop(t, v)); return g; }
function halo(c, x, y, r, stops, r0 = 0) { const g = c.createRadialGradient(x, y, r0, x, y, r); stops.forEach(([t, v]) => g.addColorStop(t, v)); return g; }
/* little round things with real shine: pearls, studs, buttons */
function ball(c, x, y, r, col, shine = 0.85) {
  if (TOON) { dot(c, x, y, r, col, lineOf(col), Math.min(inkW() * 0.8, r * 0.4)); c.fillStyle = `rgba(255,255,255,${shine})`; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.34, r * 0.28, 0, TAU); c.fill(); return; }
  c.fillStyle = halo(c, x - r * 0.32, y - r * 0.36, r * 1.35, [[0, light(col, 0.55)], [0.42, col], [1, dark(col, 0.45)]]);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = `rgba(255,255,255,${shine})`; c.beginPath(); c.arc(x - r * 0.32, y - r * 0.38, r * 0.24, 0, TAU); c.fill();
}
/* metal wire and trim */
function metal(c, d, col, w) { if (TOON) { stroke(c, d, dark(col, 0.62), w + inkW() * 1.1); stroke(c, d, col, w); c.save(); c.translate(-w * 0.12, -w * 0.16); stroke(c, d, alpha('#ffffff', 0.8), w * 0.28); c.restore(); return; } stroke(c, d, dark(col, 0.5), w * 1.25); stroke(c, d, col, w); c.save(); c.translate(-w * 0.14, -w * 0.18); stroke(c, d, alpha(light(col, 0.75), 0.9), w * 0.34); c.restore(); }
/* cut stone with a few bright facets */
function gem(c, x, y, r, col) {
  c.fillStyle = grad(c, x - r, y - r, x + r, y + r, [[0, light(col, 0.75)], [0.45, col], [1, dark(col, 0.4)]]);
  const q = []; for (let i = 0; i < 8; i++) q.push([x + Math.cos((i + 0.5) * TAU / 8) * r, y + Math.sin((i + 0.5) * TAU / 8) * r]);
  c.fill(poly(q)); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(poly([q[4], q[5], [x - r * 0.1, y - r * 0.2]])); c.fillStyle = 'rgba(255,255,255,.32)'; c.fill(poly([q[6], q[7], [x + r * 0.2, y]]));
}

/* ribbon of changing width around a line of points */
function limb(pts, w, round) {
  const A = [], B = [], n = pts.length - 1, long = n > 7;
  /* on the inside of a sharp bend the edge would fold over itself: leave those points out */
  const put = (S, x, y, dx, dy, end) => { const q = S[S.length - 1]; if (long && q && (x - q[0]) * dx + (y - q[1]) * dy <= 0) { if (end) S[S.length - 1] = [x, y]; return; } S.push([x, y]); };
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = w(i / n);
    put(A, x - (dy / l) * r, y + (dx / l) * r, dx, dy, i === n); put(B, x + (dy / l) * r, y - (dx / l) * r, dx, dy, i === n);
  });
  const p = new Path2D();
  /* long limbs get a smooth edge, short ones straight pieces */
  const run = Q => { const m = Q.length - 1; if (!long || m < 3) { for (let i = 1; i <= m; i++) p.lineTo(Q[i][0], Q[i][1]); return; } for (let i = 1; i < m; i++) p.quadraticCurveTo(Q[i][0], Q[i][1], i === m - 1 ? Q[m][0] : (Q[i][0] + Q[i + 1][0]) / 2, i === m - 1 ? Q[m][1] : (Q[i][1] + Q[i + 1][1]) / 2); };
  p.moveTo(A[0][0], A[0][1]); run(A); B.reverse();
  if (round) { const e = B[0], a = A[A.length - 1], q = pts[n], z = pts[n - 1], l = Math.hypot(q[0] - z[0], q[1] - z[1]) || 1, r = w(1), ux = ((q[0] - z[0]) / l) * r * 1.3, uy = ((q[1] - z[1]) / l) * r * 1.3; p.bezierCurveTo(a[0] + ux, a[1] + uy, e[0] + ux, e[1] + uy, e[0], e[1]); }
  p.lineTo(B[0][0], B[0][1]); run(B);
  if (w(0) > 2) { const [x, y] = pts[0], z = B[B.length - 1], a = Math.atan2(z[1] - y, z[0] - x); p.arc(x, y, w(0), a, a + Math.PI, true); }
  p.closePath();
  return p;
}
function star(x, y, r) { const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, R = i % 2 ? r * 0.45 : r; q.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } return poly(q); }
function heart(x, y, r) { return P(`M${x},${y + r} C${x - r * 1.6},${y - r * 0.2} ${x - r * 0.8},${y - r * 1.2} ${x},${y - r * 0.35} C${x + r * 0.8},${y - r * 1.2} ${x + r * 1.6},${y - r * 0.2} ${x},${y + r}Z`); }
function flower(c, x, y, r, f, mid, n = 5, turn = 0) {
  for (let i = 0; i < n; i++) { const a = turn + (i * TAU) / n; oval(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, r * 0.42, a, f); c.strokeStyle = alpha(dark(f, 0.5), 0.35); c.lineWidth = r * 0.07; c.stroke(); }
  glow(c, x, y, r * 0.7, r * 0.7, dark(f, 0.6), 0.45); ball(c, x, y, r * 0.27, mid, 0.5);
}

/* ---------- layers: paint something on its own sheet, then lay it down with a soft shadow ---------- */
const sheets = new Map();
function sheet(w, h) {
  const k = w + 'x' + h; let q = sheets.get(k);
  if (!q) { if (sheets.size > 15) sheets.delete(sheets.keys().next().value); sheets.set(k, q = []); }
  const cv = q.pop() || Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  g.lineJoin = g.lineCap = 'round';
  return g;
}
function giveBack(g) { const q = sheets.get(g.canvas.width + 'x' + g.canvas.height); if (q && q.length < 7) q.push(g.canvas); }
/* only the shadow of a sheet, only on top of what is already painted. It is blurred on a much smaller
   sheet and stretched back, which looks the same and is many times quicker */
function castOn(c, cv, blur, dx, dy, a) {
  if (TOON) { blur = Math.min(blur * 0.08, 0.5); a *= 0.56; }
  const m = c.getTransform(), k = Math.hypot(m.a, m.b), B = blur * k * 2, f = B > 9 ? 4 : B > 3.5 ? 2 : 1, w = Math.ceil(cv.width / f), h = Math.ceil(cv.height / f);
  /* close up, what casts the shadow can stick out of the picture at the top and the left: carry its edge on for a bit, or a light strip stays there */
  const p = k > 1.8 ? Math.ceil((Math.max(dx, dy) * k + B) / f) : 0, W = w + p, H = h + p, g = sheet(W, H); let from = cv, t = null;
  if (p) { t = sheet(W, H); t.drawImage(cv, 0, 0, cv.width, 1, p, 0, cv.width / f, p); t.drawImage(cv, 0, 0, 1, cv.height, 0, p, p, cv.height / f); t.drawImage(cv, p, p, cv.width / f, cv.height / f); from = t.canvas; }
  g.save(); g.shadowColor = TOON ? `rgba(58,12,66,${a})` : `rgba(38,8,22,${a})`; g.shadowBlur = B / f; g.shadowOffsetX = W * 2; g.shadowOffsetY = 0; if (p) g.drawImage(from, -W * 2, 0, W, H); else g.drawImage(cv, -W * 2, 0, cv.width / f, cv.height / f); g.restore();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.drawImage(g.canvas, 0, 0, W, H, dx * k - p * f, dy * k - p * f, W * f, H * f); c.restore();
  giveBack(g); if (t) giveBack(t);
}
function group(c, draw, cast = 0, a = 0.5) {
  const g = sheet(c.canvas.width, c.canvas.height);
  g.setTransform(c.getTransform()); draw(g);
  if (cast) castOn(c, g.canvas, cast, cast * 0.3, cast * 0.75, a);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g.canvas, 0, 0); c.restore();
  giveBack(g);
}
const onTop = c => { c.globalCompositeOperation = 'source-atop'; };

/* ---------- prints ---------- */
const PATTERNS = [['solid', 'Plain'], ['stripe', 'Stripes'], ['dots', 'Dots'], ['check', 'Gingham'], ['daisy', 'Daisies'], ['leopard', 'Leopard'], ['stars', 'Stars'], ['sequin', 'Sequins'],
  ['pin', 'Pinstripe'], ['tartan', 'Tartan'], ['zebra', 'Zebra'], ['roses', 'Roses'], ['cherry', 'Cherries'], ['hearts', 'Hearts'], ['lace', 'Lace'], ['tiedye', 'Tie-dye'], ['camo', 'Camo'], ['glitter', 'Glitter']];
const fabCache = new Map();
function fabric(col, pat) {
  if (!pat || pat === 'solid') return col;
  const k = col + pat;
  if (fabCache.has(k)) return fabCache.get(k);
  const cv = document.createElement('canvas'), S = 6, T = 40;
  cv.width = cv.height = T * S;
  const c = cv.getContext('2d');
  c.scale(S, S); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = col; c.fillRect(0, 0, T, T);
  const pale = lum(col) > 0.62, alt = pale ? dark(col, 0.5) : light(col, 0.82);
  const wrap = (x, y, r, fn) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) if (x + dx > -r && x + dx < T + r && y + dy > -r && y + dy < T + r) { c.save(); c.translate(x + dx, y + dy); fn(); c.restore(); } };
  c.fillStyle = alt;
  if (pat === 'stripe') { for (const y of [0, 20]) c.fillRect(0, y, T, 8); }
  if (pat === 'dots') { for (const [x, y] of [[10, 10], [30, 30]]) dot(c, x, y, 4.4, alt); }
  if (pat === 'check') { c.globalAlpha = 0.5; for (const v of [0, 20]) { c.fillRect(v, 0, 10, T); c.fillRect(0, v, T, 10); } }
  if (pat === 'daisy') for (const [x, y] of [[11, 11], [31, 30]]) flower(c, x, y, 7.6, alt, pale ? '#ffd45e' : '#f0a92e', 8);
  if (pat === 'leopard') {
    const ink = lum(col) > 0.3 ? dark(col, 0.72) : light(col, 0.45), mid = lum(col) > 0.3 ? dark(col, 0.25) : light(col, 0.18);
    [[7, 8], [21, 4], [34, 13], [14, 21], [28, 25], [5, 33], [20, 35], [36, 36]].forEach(([x, y], i) => wrap(x, y, 5, () => {
      c.rotate(i * 1.7); oval(c, 0, 0, 3.6, 2.7, 0, mid); c.strokeStyle = ink; c.lineWidth = 1.9;
      for (const a of [0.2, 2.4, 4.5]) { c.beginPath(); c.ellipse(0, 0, 3.8, 3, 0, a, a + 1.25); c.stroke(); }
    }));
  }
  if (pat === 'stars') { for (const [x, y, r] of [[10, 11, 5.2], [30, 30, 5.2], [31, 9, 2.4], [10, 31, 2.4]]) c.fill(star(x, y, r)); }
  if (TOON && pat === 'sequin') { /* rows of round scales, a few of them shining */
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const px = (x + (y % 2) * 0.5 + 0.5) * 5, py = y * 5 + 1.6, v = rnd(((x + 8) % 8) * 13.7 + y * 31.3); c.fillStyle = v > 0.9 ? '#ffffff' : v > 0.74 ? light(col, 0.5) : v > 0.4 ? light(col, 0.16) : col; for (const o of [0, T]) { c.beginPath(); c.arc(px, py + o, 2.5, 0, Math.PI); c.fill(); } c.strokeStyle = alpha(dark(col, 0.5), 0.5); c.lineWidth = 0.45; c.beginPath(); c.arc(px, py, 2.5, 0, Math.PI); c.stroke(); }
  } else if (TOON && pat === 'glitter') { /* big and small twinkles */
    for (const [x, y, r] of [[8, 9, 4], [28, 6, 2.4], [20, 20, 3.2], [35, 24, 4], [6, 30, 2.6], [22, 35, 4.2]]) { c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? r * 0.26 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
    for (let i = 0; i < 26; i++) dot(c, 1 + rnd(i) * 38, 1 + rnd(i + 60) * 38, 0.4 + rnd(i + 20) * 0.6, i % 3 ? light(col, 0.55) : dark(col, 0.25));
  } else if (pat === 'sequin' || pat === 'glitter') {
    const n = pat === 'sequin' ? 16 : 26, st = T / n;
    if (pat === 'glitter') { c.fillStyle = dark(col, 0.18); c.fillRect(0, 0, T, T); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = rnd(x * 13.7 + y * 31.3), px = (x + 0.5 + (pat === 'sequin' ? (y % 2) * 0.5 : v - 0.5)) * st, py = (y + 0.5) * st;
      c.fillStyle = v > 0.93 ? '#ffffff' : v > 0.8 ? light(col, 0.68) : v > 0.5 ? light(col, 0.24) : v > 0.25 ? col : dark(col, 0.26);
      c.beginPath(); c.arc(px % T, py, st * (pat === 'sequin' ? 0.52 : 0.2 + v * 0.3), 0, TAU); c.fill();
    }
  }
  if (pat === 'pin') { c.fillStyle = alpha(alt, 0.75); for (const x of [4, 14, 24, 34]) c.fillRect(x, 0, 0.9, T); }
  if (pat === 'tartan') {
    const a = pale ? '#b3173a' : dark(col, 0.6), b = pale ? '#2c4a7c' : '#f3e6c8';
    c.globalAlpha = 0.45; c.fillStyle = a; c.fillRect(6, 0, 13, T); c.fillRect(0, 6, T, 13);
    c.globalAlpha = 0.8; c.fillStyle = b; c.fillRect(28.5, 0, 1.5, T); c.fillRect(0, 28.5, T, 1.5); c.globalAlpha = 0.55; c.fillStyle = '#e8b73f'; c.fillRect(12, 0, 1, T); c.fillRect(0, 12, T, 1);
  }
  if (pat === 'zebra') {
    const ink = lum(col) > 0.3 ? '#241a22' : light(col, 0.85); c.fillStyle = ink;
    for (let i = 0; i < 5; i++) { const y = i * 8 + 1; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= T; x += 2) c.lineTo(x, y + 2.6 * Math.sin((x / T) * TAU + i * 0.9)); for (let x = T; x >= 0; x -= 2) c.lineTo(x, y + 2.6 * Math.sin((x / T) * TAU + i * 0.9) + 1.2 + 2.9 * Math.abs(Math.sin((x / T) * Math.PI + i * 1.4))); c.fill(); }
  }
  if (pat === 'roses') for (const [x, y, r, f] of [[11, 12, 7, pale ? '#d23a5c' : '#ffb3c4'], [31, 31, 7, pale ? '#e98aa0' : '#fff0ea'], [30, 9, 3.6, pale ? '#d23a5c' : '#ff8fa8'], [9, 32, 3.6, pale ? '#e98aa0' : '#fff0ea']]) {
    for (const a of [0.7, 3.6]) oval(c, x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15, r * 0.55, r * 0.26, a, pale ? '#5c8f5a' : '#8fc48a');
    dot(c, x, y, r * 0.82, f); c.strokeStyle = alpha(dark(f, 0.45), 0.75); c.lineWidth = r * 0.1;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + Math.cos(i * 2.1) * r * 0.1, y + Math.sin(i * 2.1) * r * 0.1, r * (0.2 + i * 0.18), i * 1.9, i * 1.9 + 3.6); c.stroke(); }
  }
  if (pat === 'cherry') for (const [x, y] of [[11, 12], [31, 31]]) { stroke(c, `M${x - 4},${y + 3} Q${x - 1},${y - 4} ${x + 3},${y - 7} Q${x + 3},${y} ${x + 5},${y + 4}`, '#4f8a4a', 0.9); oval(c, x + 6, y - 7, 3.4, 1.7, 0.3, '#5fa257'); ball(c, x - 4, y + 5, 3.4, '#d11c3c'); ball(c, x + 5, y + 6, 3.4, '#d11c3c'); }
  if (pat === 'hearts') { c.fillStyle = pale ? '#e0486e' : alt; c.fill(heart(10, 11, 4.6)); c.fill(heart(30, 31, 4.6)); }
  if (pat === 'lace') {
    c.fillStyle = dark(col, 0.13); c.fillRect(0, 0, T, T); c.strokeStyle = alpha(light(col, 0.3), 0.45); c.lineWidth = 0.4;
    for (let i = 0; i <= T; i += 2.5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, T); c.moveTo(0, i); c.lineTo(T, i); c.stroke(); }
    for (const [x, y, r] of [[10, 10, 7], [30, 30, 7], [30, 10, 4], [10, 30, 4]]) { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; oval(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, r * 0.27, a, light(col, 0.22), light(col, 0.5), 0.5); } dot(c, x, y, r * 0.24, light(col, 0.5)); }
  }
  if (pat === 'tiedye') [['#ff7fb0', 8, 8], ['#ffd45e', 29, 7], ['#5cc9d6', 10, 30], ['#a98be3', 31, 29], ['#fffaf7', 20, 19]].forEach(([f, x, y]) => wrap(x, y, 17, () => glow(c, 0, 0, 17, 15, f, 0.85, x)));
  if (pat === 'camo') [[dark(col, 0.45), 8, 9, 9], [light(col, 0.35), 27, 6, 8], [dark(col, 0.24), 31, 26, 10], [dark(col, 0.45), 14, 29, 9], [light(col, 0.35), 4, 36, 6], [dark(col, 0.62), 22, 17, 6]].forEach(([f, x, y, r], i) => wrap(x, y, r * 1.4, () => { c.fillStyle = f; c.beginPath(); for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU, R = r * (0.7 + 0.42 * Math.sin(k * 2.4 + i * 2)); c.lineTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 0.75); } c.fill(); }));
  const pt = c.createPattern(cv, 'repeat');
  pt.setTransform(new DOMMatrix().scale(1 / S));
  if (fabCache.size > 160) fabCache.clear();
  fabCache.set(k, pt);
  return pt;
}

/* ---------- materials: how light plays on the cloth ---------- */
const MATS = {
  cotton: { n: 'Cotton', hi: 0.5, lo: 1 },
  satin: { n: 'Satin', hi: 1.35, lo: 1.15, sheen: 0.5 },
  velvet: { n: 'Velvet', hi: 0.15, lo: 1.45, rim: 0.32 },
  leather: { n: 'Leather', hi: 1.3, lo: 1.25, sheen: 0.32, sharp: 1 },
  metal: { n: 'Metallic', hi: 1.8, lo: 1.4, sheen: 0.72, sharp: 1 },
  denim: { n: 'Denim', hi: 0.2, lo: 1, tex: 'twill' },
  knit: { n: 'Knit', hi: 0.4, lo: 1, tex: 'rib' },
  tulle: { n: 'Tulle', hi: 0.8, lo: 0.7, see: 0.8 },
};
const texMemo = {};
function texture(name) {
  if (TOON ? ZOOM < 0.3 : ZOOM < 0.8) return 'rgba(0,0,0,0)';
  const far = ZOOM < 1.7, kind = name; name += far ? 'far' : '';
  if (texMemo[name]) return texMemo[name];
  const cv = document.createElement('canvas'), S = 6, T = kind === 'twill' ? 24 : 12; cv.width = cv.height = T * S;
  const c = cv.getContext('2d'); c.scale(S, S); c.lineCap = 'butt'; if (far) c.globalAlpha = TOON ? 0.75 : 0.3;
  if (TOON) { /* a few clear stitches or slanted threads */
    c.lineCap = c.lineJoin = 'round';
    if (kind === 'rib') for (let x = 0; x < T; x += 6) for (let y = -4; y < T + 4; y += 4) { c.lineWidth = 0.8; c.strokeStyle = 'rgba(50,10,60,.24)'; c.beginPath(); c.moveTo(x + 0.7, y); c.lineTo(x + 3, y + 2.6); c.lineTo(x + 5.3, y); c.stroke(); }
    else for (let i = 0; i < 26; i++) { const x = rnd(i) * T, y = rnd(i + 90) * T, l = 1.4 + rnd(i + 40) * 1.8; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(16,16,70,.14)'; c.lineWidth = 0.6; for (const o of [0, -T]) for (const q of [0, -T]) { c.beginPath(); c.moveTo(x + o, y + q + l); c.lineTo(x + o + l, y + q); c.stroke(); } }
    const pt = c.createPattern(cv, 'repeat'); pt.setTransform(new DOMMatrix().scale(1 / S)); return (texMemo[name] = pt);
  }
  /* denim: a fine slant, with paler and darker threads running down it */
  if (kind === 'twill') {
    for (let i = 0; i < 60; i++) { const x = rnd(i) * T, y = rnd(i + 90) * T, l = 3 + rnd(i + 40) * 12; c.fillStyle = i % 3 ? `rgba(255,255,255,${0.05 + 0.1 * rnd(i + 7)})` : 'rgba(8,10,40,.1)'; for (const o of [0, -T]) c.fillRect(x, y + o, 0.34, l); }
    for (let i = -T, k = 0; i < T; i += 0.8, k++) { c.strokeStyle = k % 2 ? 'rgba(255,255,255,.13)' : 'rgba(10,10,40,.12)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(i, T); c.lineTo(i + T, 0); c.stroke(); }
  }
  if (kind === 'rib') for (let x = 0; x < T; x += 3) for (let y = 0; y < T; y += 2) { c.lineWidth = 0.85; c.strokeStyle = 'rgba(30,8,24,.26)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.5, y + 1.7); c.lineTo(x + 3, y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x, y + 0.8); c.lineTo(x + 1.5, y + 2.5); c.stroke(); }
  const pt = c.createPattern(cv, 'repeat'); pt.setTransform(new DOMMatrix().scale(1 / S));
  return (texMemo[name] = pt);
}
const cloth = (p, m) => { const l = lineOf(p.c); return { f: fabric(p.c, p.p), l, c: p.c, m: MATS[p.m] || MATS[m] || MATS.cotton }; };

/* any path as a leaf shape: thin at both ends, full in the middle */
const leafMemo = new Map(), ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
function leaf(d, w) {
  const many = FINE && ZOOM > 1.9, k = d + '|' + w + (many ? '|m' : ''); let v = leafMemo.get(k);
  if (v) return v;
  v = [];
  for (const part of d.split(/(?=M)/)) {
    ruler.setAttribute('d', part); const L = ruler.getTotalLength(), n = 9; if (!L) continue;
    const pts = []; for (let i = 0; i <= n; i++) { const q = ruler.getPointAtLength((L * i) / n); pts.push([q.x, q.y]); }
    v.push(pts);
  }
  v = (many ? [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.28, 0.2, 0.1] : [1, 0.72, 0.46, 0.22]).map(z => { const p = new Path2D(); v.forEach(pts => p.addPath(limb(pts, t => Math.max(0.05, w * 0.5 * z * Math.pow(Math.sin(Math.PI * clamp(t * 0.96 + 0.02, 0, 1)), 0.8))))); return p; });
  if (leafMemo.size > 1500) leafMemo.clear();
  leafMemo.set(k, v); return v;
}
/* a fold in the cloth: a soft valley with a lit ridge beside it */
function crease(c, d, F, w = 6, a = 0.22) {
  if (TOON) { c.fillStyle = alpha('#3a0f4a', Math.min(0.24, a * 0.95) * Math.min(1.2, F.m.lo)); c.fill(leaf(d, w * 1.5)[0]); return; }
  const L = leaf(d, w * 2.1); a *= (LIT ? 1.2 : 2) / L.length; /* close up, more and fainter layers keep the fold smooth */
  c.fillStyle = alpha(SHADE, a * 0.36 * F.m.lo); L.forEach(p => c.fill(p));
  c.save(); c.translate(-w * 0.5, -w * 0.34); c.fillStyle = alpha('#ffffff', a * 0.27 * F.m.hi); L.forEach(p => c.fill(p)); c.restore();
}
/* a sewn line, with stitches when the picture is big enough to see them */
function seam(c, d, F, thread) {
  const p = P(d); if (TOON) { stroke(c, p, alpha(F.l, 0.85), inkW() * 0.62); return; }
  if (LIT) { softLine(c, p, SHADE, 2.6, 0.2); stroke(c, p, alpha(F.l, 0.5), 0.5); } else stroke(c, p, alpha(F.l, 0.6), 1);
  if (!FINE) return;
  c.save(); c.translate(1.7, 0.6); c.setLineDash([2.2, 1.7]); c.lineCap = 'butt'; stroke(c, p, thread || alpha(light(F.c, 0.6), LIT ? 0.42 : 0.6), LIT ? 0.42 : 0.6); c.restore();
}

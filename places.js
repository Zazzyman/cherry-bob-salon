'use strict';
/* The places as real 3D renders. Each picture in rooms/ was traced once, light ray by light ray, with true
   reflections and lens blur. While one is on its way its soft colors (soft.js) stand in for it, and if it
   cannot be loaded the painted place from rooms.js is used instead. LIFE adds what moves: snow, petals, lamps. */

const PHOTO = [-1700, -760, 3400, 1920], MIDDLE = [-903.125, -760, 1806.25, 1920]; /* what a picture covers, in the drawing's own units */
const PIC = {}; /* the pictures by place and size; off: use the painted places */
let onPlace = () => {}; /* the game is told when a picture arrives */

function picture(id, size) {
  const P = PIC[id] || (PIC[id] = {}); if (P[size]) return P[size];
  const im = new Image(), e = P[size] = { im, ok: false, bad: false, used: performance.now(), box: size === 'm' ? MIDDLE : PHOTO };
  e.ready = new Promise(done => {
    im.onload = async () => { try { await im.decode(); } catch {} e.ok = true; thin(id); onPlace(id); done(true); };
    im.onerror = () => { e.bad = true; onPlace(id); done(false); };
  });
  im.decoding = 'async'; im.src = `rooms/${id}-${size}.webp`; return e;
}
/* phones have little memory: keep only the few big pictures used last */
function thin(id) {
  const big = Object.entries(PIC).flatMap(([k, P]) => ['m', 'l'].filter(z => P && P[z] && P[z].ok && k !== id).map(z => [P[z].used, k, z])).sort((a, b) => b[0] - a[0]);
  for (const [, k, z] of big.slice(3)) delete PIC[k][z];
}
/* a very small picture of the place, always there */
const softMemo = {};
function softOf(id) {
  if (typeof SOFT === 'undefined' || !SOFT[id]) return null;
  if (!softMemo[id]) {
    const cv = document.createElement('canvas'), b = atob(SOFT[id]), w = cv.width = SOFT.w, h = cv.height = SOFT.h, c = cv.getContext('2d'), d = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = b.charCodeAt(i * 3 + k); d.data[i * 4 + 3] = 255; }
    c.putImageData(d, 0, 0); softMemo[id] = cv;
  }
  return softMemo[id];
}
/* past its edges a picture goes on as in a mirror */
function lay(c, im, [bx, by, bw, bh], x0, y0, x1, y1) {
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  for (const i of [-1, 1, 0]) for (const j of [-1, 1, 0]) {
    const X = bx + i * bw, Y = by + j * bh; if (X > x1 || X + bw < x0 || Y > y1 || Y + bh < y0) continue;
    c.save(); c.translate(X + (i ? bw : 0), Y + (j ? bh : 0)); c.scale(i ? -1 : 1, j ? -1 : 1); c.drawImage(im, -0.6, -0.6, bw + 1.2, bh + 1.2); c.restore();
  }
  c.restore();
}
const tintOf = (id, o) => (id === 'studio' && o && o.col ? mix(o.col, '#ffffff', 0.18) : null);
function placePainter(id, painted) {
  return (c, x0, y0, x1, y1, o = {}) => {
    if (PIC.off) { painted(c, x0, y0, x1, y1, o); return; }
    const T = c.getTransform(), k = Math.hypot(T.a, T.b), size = k < 0.36 ? 's' : Math.max(-x0, x1) < 912 ? 'm' : 'l', want = picture(id, size), P = PIC[id]; want.used = performance.now();
    let e = want.ok ? want : ['l', 'm', 's'].map(z => P[z]).find(q => q && q.ok);
    if (!want.ok && size !== 's') { const s = picture(id, 's'); if (!e && s.ok) e = s; }
    if (e) lay(c, e.im, e.box, x0, y0, x1, y1);
    else { const s = softOf(id); if (!s || want.bad) { painted(c, x0, y0, x1, y1, o); return; } lay(c, s, PHOTO, x0, y0, x1, y1); }
    const t = tintOf(id, o); if (t) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = t; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.restore(); }
  };
}
for (const [id, s] of Object.entries(SCENES)) s.draw = placePainter(id, s.draw);

/* ---------- what moves ---------- */
/* where a point of the 3D place lands in the drawing (x sideways, y up, z toward the camera) */
const spot3 = (x, y, z) => { const q = 3310 / (3310 - z); return [x * q, FLOOR - 490 - (y - 490) * q, q]; };
const sprites = {};
function sprite(kind, col) {
  const key = kind + col; if (sprites[key]) return sprites[key];
  const cv = document.createElement('canvas'), n = cv.width = cv.height = 64, c = cv.getContext('2d'); c.translate(32, 32);
  if (kind === 'glow') { c.fillStyle = halo(c, 0, 0, 32, [[0, alpha(col, 1)], [0.12, alpha(col, 0.72)], [0.35, alpha(col, 0.24)], [0.7, alpha(col, 0.05)], [1, alpha(col, 0)]]); c.fillRect(-32, -32, n, n); }
  if (kind === 'soft') { c.fillStyle = halo(c, 0, 0, 30, [[0, alpha(col, 0.95)], [0.45, alpha(col, 0.8)], [0.8, alpha(col, 0.25)], [1, alpha(col, 0)]]); c.fillRect(-32, -32, n, n); }
  if (kind === 'disc') { c.fillStyle = halo(c, 0, 0, 31, [[0, alpha(col, 0.5)], [0.8, alpha(col, 0.62)], [0.92, alpha(col, 0.9)], [1, alpha(col, 0)]]); c.fillRect(-32, -32, n, n); }
  if (kind === 'petal') { const p = P('M0,-26 C20,-22 24,4 6,26 C2,22 -2,22 -5,26 C-24,6 -20,-20 0,-26Z'); c.fillStyle = grad(c, -14, -24, 10, 26, [[0, light(col, 0.65)], [0.6, col], [1, dark(col, 0.28)]]); c.fill(p); softLine(c, 'M0,-20 C3,-4 2,10 0,20', '#ffffff', 5, 0.3); }
  if (kind === 'star') { for (const a of [0, Math.PI / 2]) { c.save(); c.rotate(a); c.scale(1, 0.045); c.fillStyle = halo(c, 0, 0, 32, [[0, alpha(col, 1)], [0.3, alpha(col, 0.5)], [1, alpha(col, 0)]]); c.fillRect(-32, -32, n, n); c.restore(); } c.fillStyle = halo(c, 0, 0, 14, [[0, alpha('#ffffff', 1)], [0.4, alpha(col, 0.5)], [1, alpha(col, 0)]]); c.fillRect(-32, -32, n, n); }
  return (sprites[key] = cv);
}
let inView = null; /* what the camera sees right now, so nothing outside is drawn */
const puff = (c, s, x, y, r, a, ry = r) => { if (a < 0.004 || (inView && (x + r < inView[0] || x - r > inView[2] || y + ry < inView[1] || y - ry > inView[3]))) return; c.globalAlpha = Math.min(1, a); c.drawImage(s, x - r, y - ry, 2 * r, 2 * ry); };
const wrap = (v, n) => ((v % n) + n) % n;
const lit = (c, fn) => { c.save(); c.globalCompositeOperation = 'lighter'; fn(); c.restore(); };
/* fine dust floating in the light */
function dust(c, t, n, col, a, seed = 0) {
  const s = sprite('soft', col);
  for (let i = 0; i < n; i++) { const d = rnd(i + seed + 3), x = -760 + wrap(rnd(i + seed) * 1520 + t * (4 + d * 9) + 22 * Math.sin(t * 0.3 + i), 1520), y = -200 + wrap(rnd(i + seed + 40) * 1160 - t * (5 + d * 6), 1160); puff(c, s, x, y, 1.3 + d * 2.8, a * (0.35 + 0.65 * Math.sin(t * (0.5 + d) + i * 2) ** 2)); }
}
/* petals coming down, turning over as they fall */
function petalsFall(c, t, n, cols, big, seed) {
  for (let i = 0; i < n; i++) {
    const d = rnd(i + seed), v = 34 + 40 * d, y = -260 + wrap(rnd(i + seed + 9) * 1420 + t * v, 1420), x = -900 + wrap(rnd(i + seed + 21) * 1800 + t * (16 + 20 * d) + 46 * Math.sin(t * 0.7 + i * 1.7), 1800), r = big * (0.6 + 0.7 * d), f = Math.cos(t * (0.9 + d) + i);
    if (inView && (x + r < inView[0] || x - r > inView[2] || y + r < inView[1] || y - r > inView[3])) continue;
    c.save(); c.translate(x, y); c.rotate(t * (0.4 + d) * (i % 2 ? 1 : -1) + i); c.scale(1, 0.25 + 0.75 * Math.abs(f)); c.globalAlpha = clamp((1090 - y) / 90, 0, 1) * 0.95; c.drawImage(sprite('petal', cols[i % cols.length]), -r, -r, 2 * r, 2 * r); c.restore();
  }
}
function flakes(c, t, n, r0, r1, v, a, seed, kind = 'soft') {
  const s = sprite(kind, '#ffffff');
  for (let i = 0; i < n; i++) { const d = rnd(i + seed), y = -330 + wrap(rnd(i + seed + 7) * 1500 + t * v * (0.7 + 0.6 * d), 1500), x = -950 + wrap(rnd(i + seed + 17) * 1900 + t * v * 0.22 + (14 + 20 * d) * Math.sin(t * (0.5 + d * 0.6) + i * 2.3), 1900), r = lerp(r0, r1, d); puff(c, s, x, y, r, a * (0.6 + 0.4 * d)); }
}
/* far away birds; in a close-up they are far out of focus, so they are left out */
function gull(c, x, y, k, f) {
  const a = inView ? clamp((inView[2] - inView[0] - 300) / 160, 0, 1) : 1; if (!a) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(k, k); const u = -5 - 7 * f, v = u * 1.25 + 2.4;
  c.fillStyle = 'rgba(70,40,60,.62)'; c.fill(P(`M-23,${u} C-15,${u * 1.5} -7,-5 0,-1.8 C7,-5 15,${u * 1.5} 23,${u} C14,${v} 6,-1.8 0,2.4 C-6,-1.8 -14,${v} -23,${u}Z`)); c.restore();
}
function flutter(c, t, i, cols) {
  const x = 420 * Math.sin(t * 0.21 + i * 2.1) + 130 * Math.sin(t * 0.7 + i), y = 420 + 170 * Math.sin(t * 0.33 + i * 1.3) + 26 * Math.sin(t * 2.1 + i), w = 0.2 + 0.8 * Math.abs(Math.sin(t * 7 + i)), k = 0.9 + 0.25 * Math.sin(i);
  c.save(); c.translate(x, y); c.rotate(0.35 * Math.cos(t * 0.7 + i)); c.scale(k, k);
  for (const s of [-1, 1]) { c.save(); c.scale(s * w, 1); for (const d of ['M0,0 C4,-20 22,-24 25,-11 C26,0 10,5 0,2Z', 'M0,1 C10,4 20,10 15,18 C8,23 1,12 0,3Z']) { const p = P(d); c.fillStyle = halo(c, 2, -2, 28, [[0, light(cols[0], 0.6)], [0.55, cols[0]], [1, cols[1]]]); c.fill(p); stroke(c, p, alpha(dark(cols[1], 0.5), 0.6), 0.9); } c.restore(); }
  stroke(c, 'M0,-6 L0,10', '#3a2430', 2); c.restore();
}
const ARCH = (() => { const o = [], R = 307, cy = 905, step = (Math.PI * R) / 13; for (let y = -16 + ((cy - step + 46) % step); y < cy - 1; y += step) if (y > -16) o.push([-R, y]); for (let i = 0; i <= 13; i++) { const a = Math.PI - (Math.PI * i) / 13; o.push([Math.cos(a) * R, cy + Math.sin(a) * R]); } const n = o.length - 14; for (let i = n - 1; i >= 0; i--) o.push([R, o[i][1]]); return o.map(([x, y]) => spot3(x, y, -536)); })();
const wire = (n, f) => Array.from({ length: n }, (_, i) => spot3(...f(i)));
const CITYL = [[-420, 1130], [260, 1420]].flatMap(([z, y]) => wire(39, i => { const x = -2470 + i * 130; return [x, y + 36 - 150 * Math.sin(wrap(x / 520, 1) * Math.PI), z]; }));
const SNOWL = [[-1700, 900, -120, 1330], [-120, 1330, 1700, 980]].flatMap(([ax, ay, bx, by]) => wire(17, i => { const t = (i + 1) / 18; return [lerp(ax, bx, t), lerp(ay, by, t) - 190 * Math.sin(t * Math.PI) - 16, -700]; }));
const twinkle = (c, list, t, col, r, a, speed = 1.6) => { const s = sprite('glow', col); list.forEach(([x, y, q], i) => puff(c, s, x, y, r * q, a * (0.35 + 0.65 * Math.sin(t * speed * (0.6 + 0.8 * rnd(i)) + i * 2.4) ** 2))); };
/* back is painted behind the person, front in front of them. t is time in seconds, k is 1, or less on slow phones */
const LIFE = {
  salon: {
    back(c, t, k) { lit(c, () => { const s = sprite('glow', '#ffc98a'); ARCH.forEach(([x, y], i) => puff(c, s, x, y, 54, 0.1 + 0.5 * Math.max(0, Math.sin(t * 2.4 - i * 0.42)) ** 3)); const g = sprite('star', '#fff0d0'); for (let i = 0; i < 9; i++) { const w = Math.sin(t * 1.1 + i * 2.2); if (w > 0.7) puff(c, g, -250 + rnd(i) * 500, -420 + rnd(i + 5) * 120, 34, (w - 0.7) * 2.6); } dust(c, t, 70 * k, '#ffe0b8', 0.5); }); },
    front(c, t, k) { lit(c, () => dust(c, t, 24 * k, '#ffe6c8', 0.42, 60)); },
  },
  studio: { back(c, t, k) { lit(c, () => dust(c, t, 44 * k, '#ffffff', 0.34)); } },
  runway: {
    back(c, t, k) {
      lit(c, () => {
        for (const [u, f, w] of [[-1, '#ff7ac0', 0.31], [1, '#8f9bff', 0.27]]) { const a = u * 0.42 + 0.2 * Math.sin(t * w * 2 + u), x = u * 380, y = -560; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 1; c.fillStyle = grad(c, 0, 0, 0, 1500, [[0, alpha(f, 0.045)], [0.5, alpha(f, 0.018)], [1, alpha(f, 0)]]); for (let j = 1; j <= 9; j++) { c.beginPath(); c.moveTo(-1.5 * j, 0); c.lineTo(1.5 * j, 0); c.lineTo(21 * j, 1500); c.lineTo(-21 * j, 1500); c.closePath(); c.fill(); } c.restore(); }
        /* cameras in the crowd */
        const s = sprite('star', '#f4ecff'), g = sprite('glow', '#e8dcff');
        for (let i = 0; i < 7; i++) { const q = t * 1.3 + i * 0.37, n = Math.floor(q), e = q - n; if (e > 0.16 || rnd(n * 7 + i) < 0.35) continue; const u = rnd(n * 3 + i) < 0.5 ? -1 : 1, d = rnd(n * 5 + i * 2), x = u * lerp(300, 860, d), y = lerp(560, 330, d) + 130 * rnd(n + i * 9), r = lerp(60, 130, d); puff(c, g, x, y, r * 1.3, 0.8 * (1 - e / 0.16)); puff(c, s, x, y, r, 1 - e / 0.16); }
        dust(c, t, 44 * k, '#ffd0f0', 0.4);
      });
    },
  },
  cafe: { back(c, t, k) { petalsFall(c, t, 24 * k, ['#f7a8bd', '#ffd2dc'], 7, 2); for (let i = 0; i < 3; i++) gull(c, -900 + wrap(t * 26 + i * 90 + 500, 2000), -340 + i * 34 + 12 * Math.sin(t * 0.6 + i), 0.6, Math.sin(t * 5 + i * 2)); }, front(c, t, k) { petalsFall(c, t, 5 * k, ['#f7a8bd', '#ffc2d0'], 12, 70); } },
  city: {
    back(c, t, k) {
      lit(c, () => { twinkle(c, CITYL, t, '#ffc88a', 44, 0.34, 1.1); const s = sprite('glow', '#ffe0b0'); for (let i = 0; i < 46 * k; i++) { const w = Math.sin(t * (0.3 + rnd(i) * 0.7) + i * 3); if (w > 0.4) puff(c, s, (rnd(i + 3) - 0.5) * 2600, -120 + rnd(i + 9) * 860, 13, (w - 0.4) * 0.8); }
        const x = -1200 + wrap(t * 30, 2800); if (Math.sin(t * 5) > 0) puff(c, sprite('glow', '#ff4a55'), x, -470, 12, 0.9); puff(c, sprite('glow', '#ffffff'), x + 8, -470, 6, 0.8); });
    },
    front(c, t, k) { lit(c, () => { for (let i = 0; i < 6 * k; i++) puff(c, sprite('disc', ['#ff9f5f', '#ff6f9f', '#ffd9a0'][i % 3]), -700 + wrap(rnd(i) * 1400 + t * (5 + 4 * rnd(i + 2)), 1400), 120 + rnd(i + 4) * 700, 34 + 30 * rnd(i + 6), 0.05 + 0.03 * Math.sin(t * 0.5 + i)); }); },
  },
  beach: {
    back(c, t, k) {
      lit(c, () => { const s = sprite('glow', '#ffe2a8'); for (let i = 0; i < 70 * k; i++) { const d = rnd(i), y = lerp(644, 840, d * d), x = (i % 3 ? -690 + (rnd(i + 5) - 0.5) * (220 + 900 * d) : (rnd(i + 5) - 0.5) * 2600), w = Math.sin(t * (1.2 + rnd(i + 2) * 1.6) + i * 2.7); if (w > 0.2) puff(c, s, x + 10 * Math.sin(t * 0.5 + i), y, lerp(9, 34, d), (w - 0.2) * 0.8, lerp(2, 5, d)); } });
      for (let i = 0; i < 4; i++) gull(c, -1000 + wrap(t * (20 + i * 4) + i * 330, 2200), -120 + i * 56 + 20 * Math.sin(t * 0.5 + i * 2), 0.8 + 0.2 * i, Math.sin(t * (3 + i * 0.4) + i) * (Math.sin(t * 0.4 + i) > -0.2 ? 1 : 0.1));
    },
    front(c, t, k) { lit(c, () => dust(c, t, 14 * k, '#ffe2b0', 0.4, 30)); },
  },
  garden: { back(c, t, k) { petalsFall(c, t, 30 * k, ['#ff9fb8', '#ffe0e6', '#ff7a9c'], 8, 4); flutter(c, t, 1, ['#ffb03f', '#c4501a']); flutter(c, t, 3, ['#6fb4ff', '#2f58b8']); lit(c, () => dust(c, t, 16 * k, '#fff2c0', 0.5)); }, front(c, t, k) { petalsFall(c, t, 5 * k, ['#ff9fb8', '#ffd0da'], 13, 90); flutter(c, t + 9, 6, ['#ff8fc0', '#b0347a']); } },
  party: {
    back(c, t, k) { lit(c, () => { discoSpots(c, t, 44 * k, 0.55, 0); const g = sprite('star', '#ffffff'); for (let i = 0; i < 10; i++) { const w = Math.sin(t * 2.6 + i * 1.9), b = [[-440, 385, 100], [588, 205, 70], [130, -110, 45], [955, 505, 50]][i % 4]; if (w > 0.55) puff(c, g, b[0] * 0.95 + (rnd(i) - 0.5) * b[2] * 1.5, b[1] - 60 + rnd(i + 4) * b[2], 46, (w - 0.55) * 2); } }); },
    front(c, t, k) { lit(c, () => discoSpots(c, t, 14 * k, 0.26, 70)); },
  },
  snow: { back(c, t, k) { lit(c, () => twinkle(c, SNOWL, t, '#ffcf8a', 40, 0.4, 1.3)); flakes(c, t, 260 * k, 1.4, 3.6, 46, 0.85, 3); flakes(c, t, 70 * k, 3.4, 6, 74, 0.9, 200); }, front(c, t, k) { flakes(c, t, 34 * k, 4, 8, 100, 0.92, 400); flakes(c, t, 9 * k, 20, 38, 140, 0.3, 600, 'disc'); } },
};
function discoSpots(c, t, n, a, seed) { const cols = ['#ff8fd0', '#8fd0ff', '#ffe08f', '#c79fff']; for (let i = 0; i < n; i++) { const p = rnd(i + seed) * TAU + t * (0.22 + 0.1 * (i % 3)), x = 1350 * Math.sin(p), e = Math.max(0, Math.cos(p)), y = -330 + rnd(i + seed + 7) * 1330; if (e < 0.05) continue; c.save(); c.translate(x, y); c.rotate(p + i); c.globalAlpha = a * Math.min(1, e * 1.6); c.drawImage(sprite('soft', cols[i % 4]), -20, -13, 40, 26); c.restore(); } }
const lifeOf = (id, layer, c, t, k = 1, box = null) => { const L_ = LIFE[id]; if (L_ && L_[layer]) { inView = box; c.save(); L_[layer](c, t, k); c.restore(); inView = null; } };

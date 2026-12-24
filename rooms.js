'use strict';
/* Places: the salon and the other spots a photo can be taken. The client stands at x = 0 on y = FLOOR.
   Each place is painted once into a picture; whatever is far away is painted out of focus. */

const WALL = FLOOR - 74; /* where wall and floor meet */

/* blur by shrinking and growing again: smooth, quick, and it works in every browser */
function blurred(cv, steps) {
  let a = cv; const made = [];
  const to = (w, h) => { const q = document.createElement('canvas'); q.width = Math.max(2, Math.round(w)); q.height = Math.max(2, Math.round(h)); const g = q.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, q.width, q.height); made.push(a = q); };
  for (let i = 1; i <= steps; i++) to(cv.width / 2 ** i, cv.height / 2 ** i);
  for (let i = steps - 1; i >= 0; i--) to(cv.width / 2 ** i, cv.height / 2 ** i);
  return a;
}
/* paint something out of focus; soft = blur size in the picture's own units */
function far(c, size, fn) {
  const cv = document.createElement('canvas'); cv.width = c.canvas.width; cv.height = c.canvas.height;
  const g = cv.getContext('2d'), T = c.getTransform(); g.setTransform(T); g.lineCap = g.lineJoin = 'round'; fn(g);
  const n = Math.round(Math.log2(Math.max(1, size * Math.hypot(T.a, T.b))));
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(n > 0 ? blurred(cv, n) : cv, 0, 0, cv.width, cv.height); c.restore();
}
const box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const vfade = (c, y0, y1, ...cols) => grad(c, 0, y0, 0, y1, cols.map((v, i) => [i / (cols.length - 1), v]));
const hfade = (c, x0, x1, ...cols) => grad(c, x0, 0, x1, 0, cols.map((v, i) => [i / (cols.length - 1), v]));
const BRASS = ['#6b4413', '#c9943a', '#fbe7ac', '#d9a441', '#7d5219'];
const bokeh = (c, n, seed, area, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = lerp(area[0], area[2], rnd(seed + i * 3)), y = lerp(area[1], area[3], rnd(seed + i * 3 + 1)), r = lerp(r0, r1, rnd(seed + i * 3 + 2)), f = cols[i % cols.length]; c.fillStyle = halo(c, x, y, r, [[0, alpha(f, a * 0.7)], [0.82, alpha(f, a)], [1, alpha(f, 0)]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } };
/* floor boards or tiles running away to a point */
function tiles(c, x0, x1, y1, top, eye, size, fill) {
  const Y = k => eye + (top - eye) / (1 - k * 0.1), X = (j, y) => (j * size * (y - eye)) / (top - eye);
  for (let k = 0; k < 9; k++) { const a = Y(k), z = Math.min(Y(k + 1), y1 + 40), n = Math.ceil(Math.max(-x0, x1) / size) + 1; if (a > y1 || z < a) break; for (let j = -n; j < n; j++) { const f = fill(j, k); if (!f) continue; c.fillStyle = f; c.beginPath(); c.moveTo(X(j, a), a); c.lineTo(X(j + 1, a) + 0.5, a); c.lineTo(X(j + 1, z) + 0.5, z + 0.5); c.lineTo(X(j, z), z + 0.5); c.fill(); } }
}
const vignette = (c, x0, y0, x1, y1, col = '#1a0410', a = 0.5) => { const cx = 0, cy = lerp(y0, y1, 0.45), r = Math.hypot(x1 - x0, y1 - y0) / 2; c.fillStyle = halo(c, cx, cy, r, [[0, alpha(col, 0)], [0.55, alpha(col, 0)], [1, alpha(col, a)]]); c.fillRect(x0, y0, x1 - x0, y1 - y0); };
function stand(c, top, side, rim) {
  const y = FLOOR + 4, rx = 236, ry = 35, h = 24;
  glow(c, 0, y + h + 10, 330, 46, '#12020a', 0.6);
  const s = new Path2D(); s.ellipse(0, y + h, rx, ry, 0, 0, Math.PI); s.lineTo(-rx, y); s.ellipse(0, y, rx, ry, 0, Math.PI, 0, true); s.closePath();
  c.fillStyle = hfade(c, -rx, rx, dark(side, 0.6), side, light(side, 0.24), side, dark(side, 0.65)); c.fill(s);
  const e = new Path2D(); e.ellipse(0, y, rx, ry, 0, 0, TAU); c.fillStyle = halo(c, -40, y - 10, rx, [[0, light(top, 0.55)], [0.6, top], [1, dark(top, 0.2)]]); c.save(); c.fill(e); c.restore();
  c.lineWidth = 3.4; c.strokeStyle = hfade(c, -rx, rx, ...rim); c.stroke(e); const b = new Path2D(); b.ellipse(0, y + h, rx, ry, 0, 0.02, Math.PI - 0.02); c.lineWidth = 2.6; c.stroke(b);
}

/* ---------- the salon ---------- */
const MIRROR = { r: 214, y: 150 };
const archway = (r, y = MIRROR.y, b = WALL + 10) => { const p = new Path2D(); p.moveTo(-r, b); p.lineTo(-r, y); p.arc(0, y, r, Math.PI, 0); p.lineTo(r, b); p.closePath(); return p; };
function salon(c, x0, y0, x1, y1) {
  const w = x1 - x0;
  far(c, 5, g => {
    box(g, x0, y0, w, WALL - y0, vfade(g, -200, WALL, '#4d0c22', '#7a1734', '#5f1129'));
    /* framed wall panels */
    for (const s of [-1, 1]) for (const [a, b] of [[300, 520], [560, 780], [820, 1040]]) for (const [t, z] of [[-240, 560], [610, WALL - 34]]) {
      const x = s > 0 ? a : -b, p = new Path2D(); p.rect(x, t, b - a, z - t); softLine(g, p, '#1f030d', 12, 0.5); stroke(g, p, '#a63a55', 3); g.save(); g.translate(3, 4); stroke(g, p, '#3a0716', 3); g.restore();
    }
    box(g, x0, 578, w, 9, vfade(g, 578, 587, '#a63a55', '#3a0716'));
    for (const s of [-1, 1]) { /* wall lamps */ const x = s * 322; glow(g, x, 90, 190, 230, '#ffb98a', 0.6); stroke(g, `M${x},150 V212`, '#c9943a', 7); oval(g, x, 214, 11, 6, 0, '#e8bf68'); g.fillStyle = halo(g, x - 8, 96, 46, [[0, '#fffdf4'], [0.5, '#ffe9bd'], [1, '#f7b56f']]); g.beginPath(); g.arc(x, 110, 40, 0, TAU); g.fill(); }
    /* polished marble floor */
    tiles(g, x0, x1, y1, WALL, 640, 92, (j, k) => ((j + k) & 1 ? '#8c3a4d' : '#f1d9d2'));
    const veins = new Path2D(); for (let i = 0; i < 70; i++) { const x = lerp(x0, x1, rnd(i)), y = lerp(WALL, y1, rnd(i + 90)); veins.moveTo(x, y); veins.quadraticCurveTo(x + 40 * (rnd(i + 5) - 0.5), y + 8, x + 90 * (rnd(i + 2) - 0.3), y + 14 * rnd(i + 8)); } stroke(g, veins, 'rgba(120,60,70,.22)', 1.6);
    box(g, x0, WALL, w, y1 - WALL, vfade(g, WALL, WALL + 190, 'rgba(40,4,18,.72)', 'rgba(40,4,18,.22)', 'rgba(40,4,18,.34)'));
    box(g, x0, WALL - 30, w, 30, vfade(g, WALL - 30, WALL, '#8f2742', '#3a0716')); box(g, x0, WALL - 32, w, 3, '#d9a441');
    dryerChair(g, -455); console_(g, 452);
  });
  /* the mirror: a bright, blurry room looking back at you */
  c.save(); c.translate(6, 8); softLine(c, archway(MIRROR.r + 14), '#12020a', 40, 0.6); c.restore();
  c.save(); c.clip(archway(MIRROR.r));
  far(c, 9, g => {
    box(g, -260, -120, 520, 1100, vfade(g, -80, WALL, '#fbe6dc', '#f2cfc6', '#dfa6a3', '#a9606c'));
    for (const [x, w0] of [[-190, 92], [96, 104]]) { box(g, x, 60, w0, 330, '#fffaf1'); stroke(g, `M${x + w0 / 2},60 V390 M${x},220 h${w0}`, '#eebfae', 7); } glow(g, -140, 200, 190, 260, '#fff6e4', 0.8); glow(g, 150, 200, 190, 260, '#fff6e4', 0.7);
    for (const [x, y, r] of [[-30, 20, 26], [20, -10, 20], [58, 34, 22]]) glow(g, x, y, r * 2.4, r * 2.4, '#ffd58a', 0.9);
    box(g, -230, 470, 460, 16, '#c98a84'); for (let i = 0; i < 12; i++) box(g, -215 + i * 38, 470 - 26 - rnd(i) * 34, 17, 26 + rnd(i) * 34, ['#c2435f', '#e8bf68', '#f7e7df', '#7fb3a4'][i % 4]);
    oval(g, -120, 650, 74, 120, 0, '#b34a63'); oval(g, 130, 640, 64, 110, 0, '#8c3a4d'); bokeh(g, 16, 4, [-210, -60, 210, 420], ['#ffe6b0', '#ffd0c0', '#ffffff'], 10, 26, 0.4);
  });
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fill(poly([[-214, 420], [70, -90], [150, -90], [-214, 560]])); c.fill(poly([[-214, 620], [214, -140], [214, -90], [-214, 670]])); softLine(c, archway(MIRROR.r), '#5a1022', 30, 0.4); c.restore();
  const brass = hfade(c, -MIRROR.r - 16, MIRROR.r + 16, ...BRASS, ...BRASS); c.lineJoin = 'miter';
  c.lineWidth = 26; c.strokeStyle = '#4a0a1c'; c.stroke(archway(MIRROR.r + 24)); for (const [r, l] of [[MIRROR.r + 4, 9], [MIRROR.r + 38, 6]]) { c.lineWidth = l; c.strokeStyle = brass; c.stroke(archway(r)); c.lineWidth = 1; c.strokeStyle = 'rgba(60,24,6,.6)'; c.stroke(archway(r - l / 2)); c.stroke(archway(r + l / 2)); }
  c.lineJoin = 'round'; const R = MIRROR.r + 22, spots = []; for (let y = MIRROR.y + Math.PI * R / 11; y < WALL - 24; y += Math.PI * R / 11) spots.push([-R, y], [R, y]); for (let i = 0; i <= 11; i++) { const a = Math.PI + (Math.PI * i) / 11; spots.push([Math.cos(a) * R, MIRROR.y + Math.sin(a) * R]); }
  for (const [x, y] of spots) { glow(c, x, y, 58, 58, '#ffc77d', 0.55); dot(c, x, y + 1, 13, '#8a5f1c'); c.fillStyle = halo(c, x - 3, y - 3, 13, [[0, '#ffffff'], [0.5, '#fff4d2'], [1, '#ffd083']]); c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); }
  /* light pooled on the floor, then the round stand */
  glow(c, 0, FLOOR + 30, 520, 90, '#ffd9b0', 0.34); stand(c, '#f3cfc8', '#8f1531', BRASS);
  vignette(c, x0, y0, x1, y1);
}
function dryerChair(c, x) {
  c.save(); c.translate(x, 40); glow(c, 0, 880, 190, 40, '#14020a', 0.8);
  stroke(c, 'M104,860 V230 Q104,170 60,168', '#9ba1b2', 12); stroke(c, 'M101,860 V230 Q101,174 60,172', '#f1f3f8', 3);
  const hood = P('M-86,330 C-100,190 -50,130 6,130 C62,130 108,190 96,330 Q4,362 -86,330Z'); c.fillStyle = halo(c, -30, 190, 190, [[0, '#ffffff'], [0.3, '#f2d3c9'], [0.7, '#c98a84'], [1, '#6e3340']]); c.fill(hood); stroke(c, 'M-86,330 Q4,362 96,330', '#d9a441', 8);
  const velvet = (d, a = '#1f7a68', b = '#0a3a33') => { const p = P(d); c.fillStyle = halo(c, -30, 520, 330, [[0, light(a, 0.2)], [0.5, a], [1, b]]); c.fill(p); softLine(c, p, '#041a17', 16, 0.5); };
  velvet('M-104,430 C-112,392 -60,376 0,376 C60,376 112,392 104,430 L96,690 L-96,690Z'); for (let i = -2; i <= 2; i++) softLine(c, `M${i * 36},396 V680`, '#041a17', 9, 0.6);
  velvet('M-124,664 Q0,640 124,664 L124,740 Q0,762 -124,740Z'); for (const s of [-1, 1]) velvet(`M${s * 96},560 Q${s * 146},548 ${s * 146},590 L${s * 142},744 L${s * 104},744Z`);
  box(c, -9, 750, 18, 96, hfade(c, -9, 9, ...BRASS)); oval(c, 0, 854, 88, 15, 0, '#d9a441'); oval(c, 0, 850, 84, 12, 0, '#f3d68b'); c.restore();
}
function console_(c, x) {
  c.save(); c.translate(x, 50); glow(c, 0, 868, 220, 40, '#14020a', 0.8);
  for (const s of [-1, 1]) box(c, s * 128 - 5, 600, 10, 264, hfade(c, s * 128 - 5, s * 128 + 5, ...BRASS)); box(c, -128, 790, 256, 8, '#d9a441');
  box(c, -146, 584, 292, 22, vfade(c, 584, 606, '#fffaf5', '#dcbdb6')); for (let i = 0; i < 4; i++) box(c, -90 + i * 4, 772 - i * 18, 150 - i * 8, 18, ['#fff4ee', '#f0a9b8', '#fff4ee', '#c2435f'][i]);
  for (const [bx, w, h, f, k] of [[-126, 34, 78, '#f0a9b8', '#d9a441'], [-82, 28, 104, '#1f7a68', '#f3d68b'], [-46, 38, 62, '#f7e2b2', '#8f1531'], [2, 26, 88, '#fff4ee', '#d9a441']]) { box(c, bx, 584 - h, w, h, hfade(c, bx, bx + w, dark(f, 0.4), light(f, 0.5), f, dark(f, 0.35))); box(c, bx + w / 2 - 6, 584 - h - 18, 12, 19, k); }
  /* peonies */ c.fillStyle = halo(c, 78, 530, 60, [[0, '#ffffff'], [0.5, '#e9d3d6'], [1, '#a88a92']]); c.fill(P('M48,470 Q60,500 52,540 Q50,584 84,584 Q118,584 116,540 Q108,500 120,470Z'));
  for (let i = 0; i < 16; i++) { const a = -Math.PI * rnd(i), r = 40 + 60 * rnd(i + 4); oval(c, 84 + Math.cos(a) * r, 440 + Math.sin(a) * r, 30, 11, a, i % 2 ? '#3f7a55' : '#285c3f'); }
  for (let i = 0; i < 11; i++) { const a = -0.2 - 2.75 * rnd(i + 7), r = 20 + 62 * rnd(i + 12), px = 84 + Math.cos(a) * r, py = 440 + Math.sin(a) * r, f = ['#ff9db3', '#ffd4d8', '#f0607f'][i % 3]; c.fillStyle = halo(c, px - 7, py - 7, 32, [[0, light(f, 0.6)], [0.55, f], [1, dark(f, 0.3)]]); c.beginPath(); c.arc(px, py, 25, 0, TAU); c.fill(); }
  c.restore();
}

/* ---------- other places ---------- */
function studio(c, x0, y0, x1, y1, o = {}) {
  const f = o.col || '#ffb7c9'; box(c, x0, y0, x1 - x0, y1 - y0, vfade(c, y0, FLOOR + 60, light(f, 0.16), f, dark(f, 0.06), f));
  glow(c, -60, 330, 560, 560, '#ffffff', 0.55); box(c, x0, WALL - 40, x1 - x0, y1 - WALL + 40, vfade(c, WALL - 40, y1, alpha(dark(f, 0.4), 0), alpha(dark(f, 0.4), 0.26), alpha(dark(f, 0.4), 0.1))); glow(c, 30, FLOOR + 8, 270, 34, dark(f, 0.8), 0.4); vignette(c, x0, y0, x1, y1, dark(f, 0.85), 0.26);
}
function runway(c, x0, y0, x1, y1) {
  far(c, 6, g => {
    box(g, x0, y0, x1 - x0, y1 - y0, vfade(g, y0, y1, '#0d0714', '#2a1030', '#1a0a1e'));
    box(g, -250, -260, 500, 1160, vfade(g, -260, 900, '#ff4f7f', '#ffb3a0', '#ffe9d2')); glow(g, 0, 300, 520, 700, '#ff6f91', 0.6);
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = s * (330 + i * 84 + (r % 2) * 40), y = 700 + r * 78, f = ['#2b1430', '#3a1b30', '#1d1026', '#47203a'][(i + r) % 4]; g.fillStyle = f; g.beginPath(); g.arc(x, y, 27, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y + 72, 46, 56, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; glow(g, s * (330 + rnd(i) * 440), 690 + rnd(i + 3) * 230, 60, 60, '#ffffff', 0.95); }
  });
  for (const [x, a] of [[-430, 0.34], [430, -0.34], [-190, 0.15], [190, -0.15]]) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, -420); c.rotate(-a); c.fillStyle = vfade(c, 0, 1500, 'rgba(255,214,190,.34)', 'rgba(255,190,190,0)'); c.fill(P('M-14,0 L14,0 L170,1500 L-170,1500Z')); c.restore(); }
  const r = P(`M-170,${WALL - 60} L170,${WALL - 60} L${520},${y1 + 10} L-520,${y1 + 10}Z`); c.fillStyle = vfade(c, WALL - 60, y1, '#f7d3cd', '#fff6f1', '#e9b9bd'); c.fill(r); for (const s of [-1, 1]) { const d = `M${s * 170},${WALL - 60} L${s * 520},${y1 + 10}`; softLine(c, d, '#ff7f9f', 40, 0.9); stroke(c, d, '#fff3ec', 7); }
  glow(c, 0, FLOOR + 6, 240, 30, '#5a1a30', 0.5); vignette(c, x0, y0, x1, y1, '#07020a', 0.6);
}
function city(c, x0, y0, x1, y1) {
  far(c, 7, g => {
    box(g, x0, y0, x1 - x0, y1 - y0, vfade(g, y0, WALL, '#0d1230', '#2a1f55', '#7a3a78', '#f08a72')); g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(330, -70, 44, 0, TAU); g.fill(); glow(g, 330, -70, 170, 170, '#ffe2b0', 0.5);
    for (const [q, f, hh] of [[0, '#3a2a63', 430], [1, '#231a45', 330]]) for (let x = x0 - 20, i = 0; x < x1; i++) { const w = 70 + rnd(i + q * 50) * 90, h = hh + rnd(i * 2 + q * 7) * 380; box(g, x, WALL - h, w, h, f); for (let y = WALL - h + 20; y < WALL - 30; y += 30) for (let u = x + 12; u < x + w - 14; u += 24) if (rnd(u * 1.3 + y * 2.1) > 0.46) box(g, u, y, 11, 15, rnd(u + y) > 0.5 ? '#ffd98a' : '#ffb27a'); x += w + 6; }
    box(g, x0, WALL, x1 - x0, y1 - WALL, vfade(g, WALL, y1, '#3a2148', '#1b1230')); for (let i = 0; i < 46; i++) { const x = lerp(x0, x1, rnd(i)), f = ['#ffb27a', '#ff6fa0', '#7fd6e8', '#ffd98a'][i % 4]; glow(g, x, WALL + 80, 14, 120, f, 0.75); }
    bokeh(g, 30, 9, [x0, 560, x1, WALL], ['#ffd98a', '#ff7f9f', '#8fe0ee', '#ffb27a'], 13, 34, 0.75);
  });
  c.font = '400 66px Shrikhand, Georgia, serif'; c.textAlign = 'center'; for (const [w, a] of [[26, 0.14], [14, 0.24], [6, 0.7]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,70,130,${a})`; c.strokeText('Cherry', -345, 300); c.strokeText('Bob', -315, 366); } c.fillStyle = '#fff0f5'; c.fillText('Cherry', -345, 300); c.fillText('Bob', -315, 366);
  glow(c, 0, FLOOR + 10, 280, 36, '#07030f', 0.75); glow(c, 0, FLOOR + 46, 420, 50, '#ff8fa8', 0.3); vignette(c, x0, y0, x1, y1, '#060312', 0.6);
}
function beach(c, x0, y0, x1, y1) {
  const sea = 600; far(c, 5, g => {
    box(g, x0, y0, x1 - x0, sea - y0, vfade(g, y0, sea, '#5b4a9c', '#c4629c', '#ff9478', '#ffd796')); g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(-150, sea - 50, 76, 0, TAU); g.fill(); glow(g, -150, sea - 50, 420, 330, '#ffe2a0', 0.8);
    for (let i = 0; i < 9; i++) { const x = lerp(x0, x1, rnd(i)), y = lerp(20, 420, rnd(i + 20)); for (let k = 0; k < 5; k++) glow(g, x + k * 46 - 90, y + 8 * rnd(k + i), 80, 15, k % 2 ? '#ffd0b8' : '#ff9fb0', 0.55); }
    box(g, x0, sea, x1 - x0, 210, vfade(g, sea, sea + 210, '#f59a86', '#a4628f', '#4f7fa6', '#8fc7cc')); const l = new Path2D(); for (let i = 0; i < 150; i++) { const y = sea + 4 + Math.pow(rnd(i), 1.6) * 190, w = (8 + rnd(i + 5) * 60) * (0.4 + (y - sea) / 190), x = i % 3 ? -150 + (rnd(i + 9) - 0.5) * (120 + (y - sea) * 1.6) : lerp(x0, x1, rnd(i + 9)); l.moveTo(x - w / 2, y); l.lineTo(x + w / 2, y); } stroke(g, l, 'rgba(255,244,214,.7)', 3);
    box(g, x0, sea + 196, x1 - x0, y1 - sea, vfade(g, sea + 196, y1, '#e2b088', '#f6d3a4', '#d9a577')); stroke(g, `M${x0},${sea + 200} Q-300,${sea + 226} 0,${sea + 204} T${x1},${sea + 212}`, '#fff8ee', 15);
    for (const [px, s, h] of [[520, 1, 760], [-600, -1, 690]]) { stroke(g, `M${px},${sea + 250} C${px - s * 20},${sea} ${px - s * 80},${sea - h * 0.4} ${px - s * 60},${sea + 170 - h}`, '#3a1c3a', 25); for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.36, x = px - s * 60, y = sea + 170 - h; g.fillStyle = i % 2 ? '#2d1836' : '#472348'; g.fill(P(`M${x},${y} Q${x + Math.cos(a) * 120},${y + Math.sin(a) * 120 - 40} ${x + Math.cos(a) * 220},${y + Math.sin(a) * 150 + 80} Q${x + Math.cos(a) * 100},${y + Math.sin(a) * 90} ${x},${y}Z`)); } }
  });
  const s = new Path2D(); for (let i = 0; i < 500; i++) { const x = lerp(x0, x1, rnd(i)), y = lerp(sea + 230, y1, rnd(i + 700)); s.moveTo(x, y); s.arc(x, y, 0.8 + rnd(i + 3), 0, TAU); } c.fillStyle = 'rgba(110,60,40,.28)'; c.fill(s);
  glow(c, 60, FLOOR + 6, 300, 26, '#5a2030', 0.55); c.fillStyle = hfade(c, x0, x1, 'rgba(255,190,120,.2)', 'rgba(255,140,120,0)', 'rgba(80,40,120,.2)'); c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function garden(c, x0, y0, x1, y1) {
  far(c, 8, g => {
    box(g, x0, y0, x1 - x0, WALL - y0, vfade(g, y0, 700, '#a8dcf0', '#def4ee', '#cfe8b8')); const hue = ['#4f8f4c', '#6fae55', '#3f7a48', '#8cc267', '#5c9d58'];
    for (let i = 0; i < 90; i++) { const x = lerp(x0, x1, rnd(i)), y = 340 + rnd(i + 200) * 560, r = 60 + rnd(i + 9) * 70; if (Math.abs(x) < 150 && y < 560) continue; g.fillStyle = halo(g, x - r * 0.3, y - r * 0.4, r * 1.2, [[0, light(hue[i % 5], 0.35)], [0.5, hue[i % 5]], [1, dark(hue[i % 5], 0.3)]]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    box(g, x0, WALL - 10, x1 - x0, y1 - WALL + 10, vfade(g, WALL - 10, y1, '#7fb95a', '#5a9a48')); g.fillStyle = vfade(g, WALL - 10, y1, '#ead9c0', '#d8bf9d'); g.fill(P(`M-120,${WALL - 10} L120,${WALL - 10} L460,${y1} L-460,${y1}Z`)); glow(g, -300, -60, 640, 560, '#fff7d0', 0.8);
  });
  /* rose arch */ const R = 272, cy = 170; stroke(c, `M${-R},${WALL + 30} V${cy} A${R},${R} 0 0 1 ${R},${cy} V${WALL + 30}`, '#6b4a35', 13); stroke(c, `M${-R - 3},${WALL + 30} V${cy} A${R + 3},${R + 3} 0 0 1 ${R - 3},${cy}`, '#a87c5a', 4);
  const at = t => { const L = WALL - cy, A = Math.PI * R, d = t * (2 * L + A); if (d < L) return [-R, WALL - d]; if (d < L + A) { const a = Math.PI + (d - L) / R; return [Math.cos(a) * R, cy + Math.sin(a) * R]; } return [R, cy + d - L - A]; };
  for (let i = 0; i < 260; i++) { const [x, y] = at(rnd(i)), a = rnd(i + 3) * TAU, d = rnd(i + 11) * 44, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; oval(c, px, py, 14, 6.4, a * 2, ['#4f8f4c', '#6fae55', '#3a7044'][i % 3]); }
  for (let i = 0; i < 74; i++) { const [x, y] = at((i + rnd(i)) / 74), a = rnd(i + 30) * TAU, d = rnd(i + 41) * 34, f = ['#ff8fb0', '#ffd6dc', '#fffaf4', '#e8486f'][i % 4], r = 11 + rnd(i) * 7, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; glow(c, px + 2, py + 5, r * 1.4, r * 1.2, '#1a3018', 0.4); flower(c, px, py, r, f, dark(f, 0.25), 7, i); flower(c, px, py, r * 0.56, light(f, 0.15), dark(f, 0.3), 5, i + 0.4); }
  glow(c, 20, FLOOR + 6, 270, 28, '#33301a', 0.5); c.fillStyle = halo(c, -300, 0, 1100, [[0, 'rgba(255,246,200,.4)'], [1, 'rgba(255,246,200,0)']]); c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function snow(c, x0, y0, x1, y1) {
  far(c, 6, g => {
    box(g, x0, y0, x1 - x0, WALL - y0 + 20, vfade(g, y0, WALL, '#141d46', '#3b4a8c', '#8f8fc4', '#f0c3c4'));
    const pine = (x, b, h, f) => { box(g, x - 9, b - 30, 18, 40, '#3a2430'); for (let i = 0; i < 5; i++) { const y = b - 20 - i * h * 0.17, w = h * (0.33 - i * 0.055); g.fillStyle = f; g.fill(P(`M${x},${y - h * 0.3} L${x + w},${y} Q${x},${y + 24} ${x - w},${y}Z`)); g.fillStyle = 'rgba(240,246,255,.85)'; g.fill(P(`M${x},${y - h * 0.3} L${x + w * 0.62},${y - h * 0.1} Q${x + w * 0.2},${y - h * 0.13} ${x},${y - h * 0.08} Q${x - w * 0.3},${y - h * 0.1} ${x - w * 0.62},${y - h * 0.09}Z`)); } };
    for (let i = 0; i < 13; i++) pine(lerp(x0, x1, (i + 0.5) / 13), WALL - 40, 330 + rnd(i) * 160, '#3a4f78'); for (const [x, h] of [[-520, 700], [-330, 560], [360, 610], [560, 760], [-760, 640], [780, 600]]) pine(x, WALL + 20, h, '#1f4a4c');
    box(g, x0, WALL - 24, x1 - x0, y1 - WALL + 24, vfade(g, WALL - 24, y1, '#cfd9f2', '#f7f9ff', '#c5cfec')); for (const [x, y] of [[-520, 500], [560, 470], [360, 560], [-330, 610]]) for (let i = 0; i < 9; i++) glow(g, x + (rnd(i + x) - 0.5) * 170, y + i * 34 - 120, 20, 20, ['#ffd98a', '#ff8f8f', '#9fe3c8'][i % 3], 1);
  });
  stroke(c, `M${x0},-40 Q-420,120 -210,-30 Q0,90 210,-30 Q420,120 ${x1},-40`, '#26204a', 3); for (let i = 0; i <= 26; i++) { const t = i / 26, x = lerp(-640, 640, t), y = Math.abs(x) < 210 ? -30 + 60 * (1 - (x / 210) ** 2) : 4 + 62 * Math.sin(((Math.abs(x) - 210) / 430) * Math.PI) - 20; glow(c, x, y + 8, 32, 32, '#ffcf7a', 0.75); dot(c, x, y + 8, 6.4, '#fff5d8'); }
  for (let i = 0; i < 190; i++) { const x = lerp(x0, x1, rnd(i)), y = lerp(y0, y1, rnd(i + 300)), r = 1.4 + rnd(i + 8) * 4.4; if (Math.abs(x) < 70 && y > 60 && y < 200) continue; glow(c, x, y, r * 1.7, r * 1.7, '#ffffff', 0.95); }
  glow(c, 0, FLOOR + 6, 280, 28, '#3b4a8c', 0.55); vignette(c, x0, y0, x1, y1, '#0a0f2c', 0.45);
}
function party(c, x0, y0, x1, y1) {
  far(c, 7, g => {
    box(g, x0, y0, x1 - x0, y1 - y0, vfade(g, y0, WALL, '#1a0838', '#4a1470', '#a3216f')); for (let i = 0; i < 15; i++) { const x = lerp(x0, x1, (i + 0.5) / 15); box(g, x - 26, y0, 52, WALL - y0, hfade(g, x - 26, x + 26, 'rgba(255,120,200,0)', 'rgba(255,150,210,.24)', 'rgba(255,120,200,0)')); }
    bokeh(g, 70, 21, [x0, y0, x1, WALL], ['#ff7fc8', '#7fd6ff', '#ffe08a', '#b794ff'], 8, 26, 0.7);
  });
  tiles(c, x0, x1, y1, WALL, 640, 92, (j, k) => ['#ff5fa8', '#5fc8ff', '#ffd45e', '#9a6bff', '#3fe0b8'][Math.floor(rnd(j * 7 + k * 13) * 5)]); tiles(c, x0, x1, y1, WALL, 640, 92, (j, k) => `rgba(20,4,40,${0.18 + 0.5 * rnd(j * 3 + k * 17)})`);
  c.fillStyle = vfade(c, WALL, WALL + 60, 'rgba(26,8,56,.85)', 'rgba(26,8,56,0)'); c.fillRect(x0, WALL, x1 - x0, 60);
  for (let i = 0; i < 12; i++) { const a = 0.25 + (i / 11) * 2.64; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(-250, 60); c.rotate(a - Math.PI / 2); c.fillStyle = vfade(c, 0, 1100, alpha(['#ff7fc8', '#7fd6ff', '#ffe08a'][i % 3], 0.34), alpha('#ffffff', 0)); c.fill(P('M-4,60 L4,60 L64,1100 L-64,1100Z')); c.restore(); }
  stroke(c, `M-250,${y0} V-20`, '#cfd2dc', 3); const bx = -250, by = 60, br = 82; c.save(); const p = new Path2D(); p.arc(bx, by, br, 0, TAU); c.fillStyle = halo(c, bx - 28, by - 30, br * 1.5, [[0, '#ffffff'], [0.35, '#c5cbe0'], [0.75, '#5e5a8c'], [1, '#221a46']]); c.fill(p); c.clip(p); for (let y = -7; y <= 7; y++) for (let x = -8; x <= 8; x++) { const lat = (y / 7.5) * 1.45, lo = (x / 8.5) * 1.5, px = bx + Math.sin(lo) * Math.cos(lat) * br, py = by + Math.sin(lat) * br, v = rnd(x * 5 + y * 11); if (v > 0.45) { c.fillStyle = alpha(['#ffffff', '#ffb3dc', '#a8e4ff', '#fff0b8'][Math.floor(v * 40) % 4], 0.3 + v * 0.6); const w = 10 * Math.cos(lo); c.fillRect(px - w / 2, py - 4.4, w * 0.86, 8.4); } } c.restore();
  glow(c, bx - 26, by - 30, 40, 40, '#ffffff', 0.9); glow(c, 0, FLOOR + 6, 260, 28, '#12022a', 0.7); vignette(c, x0, y0, x1, y1, '#0a0220', 0.5);
}
function cafe(c, x0, y0, x1, y1) {
  far(c, 7, g => {
    box(g, x0, y0, x1 - x0, y1 - y0, vfade(g, y0, WALL, '#bfe0ee', '#f4e9da', '#e8cdb4')); for (let i = 0, x = x0 - 40; x < x1; i++) { const w = 230 + rnd(i) * 80, f = ['#eadac3', '#e7c3b4', '#dfe0cf', '#f0dfc6'][i % 4]; if (Math.abs(x + w / 2) > 130) { box(g, x, -160 + rnd(i + 4) * 160, w, WALL + 200, hfade(g, x, x + w, light(f, 0.2), f, dark(f, 0.12))); for (let y = 90; y < 560; y += 170) for (const u of [0.2, 0.62]) { box(g, x + w * u, y, 46, 98, '#6f8ea0'); box(g, x + w * u - 15, y, 14, 98, '#8fb0a4'); box(g, x + w * u + 47, y, 14, 98, '#8fb0a4'); stroke(g, `M${x + w * u - 12},${y + 104} h72`, '#4a3a42', 6); } } x += w; }
    box(g, x0, WALL - 20, x1 - x0, y1 - WALL + 20, vfade(g, WALL - 20, y1, '#b9a497', '#d8c6b8', '#a89284')); for (const s of [-1, 1]) { const x = s * 440; g.fillStyle = '#c2243f'; g.fill(P(`M${x - 190},470 L${x + 190},470 L${x + 236},574 L${x - 236},574Z`)); for (let i = 0; i < 6; i += 2) { g.fillStyle = '#fff4ea'; g.fill(P(`M${x - 190 + i * 63},470 h63 L${x - 236 + (i + 1) * 79},574 h-79Z`)); } box(g, x - 176, 574, 352, WALL - 574, '#5d2433'); for (const u of [-150, -20, 100]) { box(g, x + u, 604, 72, 230, '#ffe3ab'); glow(g, x + u + 36, 700, 90, 150, '#ffd98a', 0.6); }
      oval(g, x - s * 90, 824, 78, 16, 0, '#fff4ea'); stroke(g, `M${x - s * 90},830 V${WALL + 60} M${x - s * 90 - 40},${WALL + 62} h80`, '#3a2430', 9); for (let i = 0; i < 8; i++) glow(g, x - s * 90 + (rnd(i) - 0.5) * 60, 788 - rnd(i + 3) * 36, 22, 22, ['#ff8fa8', '#5f9e62', '#ffd6dc'][i % 3], 1); }
  });
  const st = new Path2D(); for (let k = 0; k < 9; k++) { const y = WALL + 6 + k * k * 4.4, h = 8 + k * 7; for (let x = x0 - (k % 2) * 30; x < x1; x += 50 + k * 13) { st.moveTo(x, y + h); st.quadraticCurveTo(x + 24 + k * 6, y - 3, x + 49 + k * 13, y + h); } } stroke(c, st, 'rgba(90,60,60,.32)', 2);
  glow(c, 30, FLOOR + 6, 280, 28, '#3a2430', 0.5); glow(c, -340, -80, 700, 560, '#fff6dc', 0.5);
}

const SCENES = {
  salon: { n: 'The salon', draw: salon, gloss: 0.2, stand: 1 }, studio: { n: 'Photo studio', draw: studio, gloss: 0.1 }, runway: { n: 'Runway', draw: runway, gloss: 0.22 }, cafe: { n: 'Paris street', draw: cafe },
  city: { n: 'City lights', draw: city, gloss: 0.2 }, beach: { n: 'Beach sunset', draw: beach }, garden: { n: 'Rose garden', draw: garden }, party: { n: 'Disco', draw: party, gloss: 0.2 }, snow: { n: 'Snow day', draw: snow },
};

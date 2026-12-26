'use strict';
/* The wardrobe. Clothes are cut from each body's own measurements, so everything fits everyone. */

/* ---------- pattern cutting ---------- */
function sidePts(b, y1, g0, g1, cut) {
  const out = [], base = hw(b, 294);
  for (let y = 294; ; y = Math.min(y1, y + 6)) {
    const t = (y - 294) / (y1 - 294), g = lerp(g0, g1, t);
    let x = hw(b, y) + g;
    if (cut === 'box') x = Math.max(x, base + g - 1);
    if (cut === 'aline') x = Math.max(x, base + g0 + (y - 294) * 0.17);
    out.push([x, y]);
    if (y >= y1) break;
  }
  return out;
}
function bodice(b, o) {
  const p = new Path2D(), S = o.s, N = o.n, sl = x => slope(b, x) - 2;
  const side = sidePts(b, o.y1, o.g0 ?? 3, o.g1 ?? 3, o.cut);
  if (o.strapless) {
    const w = side[0][0], y = 284;
    p.moveTo(-w, y); p.quadraticCurveTo(-w + 5, 266, -28, 263); p.quadraticCurveTo(-9, 262, 0, o.straight ? 263 : 275); p.quadraticCurveTo(9, 262, 28, 263); p.quadraticCurveTo(w - 5, 266, w, y);
  } else {
    p.moveTo(-side[0][0], 294); p.quadraticCurveTo(-(S - 3), 275, -S, sl(S) + 1); /* over the round of the shoulder, not straight across it */
    for (let i = 7; i > 0; i--) { const x = lerp(N, S, i / 8); p.lineTo(-x, sl(x)); } p.lineTo(-N, sl(N)); neck(p, b, o); for (let i = 1; i < 8; i++) { const x = lerp(N, S, i / 8); p.lineTo(x, sl(x)); } p.lineTo(S, sl(S) + 1); p.quadraticCurveTo(S - 3, 275, side[0][0], 294);
  }
  side.forEach(([x, y]) => p.lineTo(x, y));
  const h = side[side.length - 1];
  p.quadraticCurveTo(0, h[1] + (o.hem ?? 9), -h[0], h[1]);
  for (let i = side.length - 1; i >= 0; i--) p.lineTo(-side[i][0], side[i][1]);
  p.closePath();
  return p;
}
function neck(p, b, o) {
  const N = o.n, y = slope(b, N) - 2, d = o.d;
  if (o.shape === 'v') { p.quadraticCurveTo(-N * 0.62, lerp(y, d, 0.48), 0, d); p.quadraticCurveTo(N * 0.62, lerp(y, d, 0.48), N, y); }
  else if (o.shape === 'sq') { p.lineTo(-N + 3, d); p.quadraticCurveTo(0, d + 4, N - 3, d); p.lineTo(N, y); }
  else p.bezierCurveTo(-N + 4, d, N - 4, d, N, y);
}
function neckLine(b, o) { const p = new Path2D(); p.moveTo(-o.n, slope(b, o.n) - 2); neck(p, b, o); return p; }
/* a stitched neck band */
function band(c, b, o, F, w = 5) { const n = neckLine(b, o); stroke(c, n, alpha(F.l, 0.7), w + 1); stroke(c, n, F.c, w); c.save(); c.translate(-0.6, -0.9); stroke(c, n, alpha('#ffffff', 0.25), w * 0.35); c.restore(); }
function straps(c, b, F, x = 30, w = 4) {
  for (const s of [-1, 1]) { const d = `M${s * x},267 Q${s * (x + 5)},246 ${s * (x + 5)},${slope(b, x + 5) - 1}`; softLine(c, d, SHADE, w + 5, 0.24); stroke(c, d, alpha(F.l, 0.8), w + 1); stroke(c, d, F.c, w); stroke(c, d, alpha('#ffffff', 0.35), w * 0.26); }
}
function sleeve(c, b, s, o, F) {
  const n = Math.max(3, Math.round(o.len * 30)), i0 = o.from ? Math.round(o.from * 30) : 0, pts = b.arms[s].slice(i0, n + 1);
  /* at the top the sleeve follows the slope of the shoulder instead of standing above it */
  const top = 257.5 - slope(b, b.sh - 13), w = t => { const v = wide(t), u = clamp(lerp(o.from || 0, o.len, t) / 0.14, 0, 1); return o.puff > 4 ? v : lerp(Math.min(v, top), v, u * (2 - u)); };
  const wide = t => key(b.armW, lerp(o.from || 0, o.len, t)) + lerp(o.w0 ?? 4, o.w1 ?? 4, t) + (o.puff || 0) * Math.sin(Math.PI * Math.min(1, t * 1.05)) + (o.bell ? o.bell * Math.max(0, t - 0.55) * 2.2 : 0);
  /* nothing of the sleeve may stand above the line of the shoulder */
  const flush = !(o.puff > 4) && !o.from; c.save();
  if (flush) { const e = new Path2D(), x0 = b.sh; e.moveTo(s * -240, 900); e.lineTo(s * -240, slope(b, 0)); for (let i = 0; i <= 12; i++) { const x = lerp(0, x0 - 4, i / 12); e.lineTo(s * x, slope(b, x) - 1.8); } const y0 = slope(b, x0 - 4) - 1.8; e.quadraticCurveTo(s * (x0 + 1), y0 + 2.4, s * (x0 + 8), y0 + 8.4); e.lineTo(s * (x0 + 40), y0 + 35); e.lineTo(s * (x0 + 40), -400); e.lineTo(s * (x0 + 500), -400); e.lineTo(s * (x0 + 500), 900); e.closePath(); c.clip(e); }
  const p = limb(pts, w); paint(c, p, F.f, F.l);
  c.save(); c.clip(p);
  if (F.m.tex) { c.fillStyle = texture(F.m.tex); c.fill(p); }
  const m = pts.length - 1, at = t => pts[Math.round(clamp(t, 0, 1) * m)], mid = poly(pts.map(([x, y]) => [x - 2.4, y]), false);
  softLine(c, mid, '#ffffff', 9, 0.2 * F.m.hi + (F.m.sheen || 0) * 0.3); if (F.m.sharp) softLine(c, mid, '#ffffff', 3, F.m.sheen * 0.9);
  if (o.len > 0.6 && !o.from) for (const [t, l] of [[0.44, 12], [0.5, 15], [0.56, 12], [0.3, 9], [0.8, 10], [0.88, 9]]) { if (b.raised && b.raised[s] && t > 0.25 && t < 0.6) continue; const [x, y] = at(t / o.len); crease(c, `M${x + s * l * 0.8},${y - 1} Q${x},${y + 5} ${x - s * l * 0.7},${y - 3}`, F, 4.6, 0.26); }
  if (o.puff > 4) { const [x, y] = at(0.02); for (let i = -3; i <= 3; i++) crease(c, `M${x + i * 3},${y - 10} q${i * 3},14 ${i * 4 + s * 3},30`, F, 4, 0.2); }
  c.restore();
  if (o.cuff) {
    const q = pts.slice(-Math.max(2, o.cuff)), k = limb(q, () => w(1) + 0.6); paint(c, k, o.cuffC || F.f, F.l, 1.6);
    if (o.rib && FINE) { c.save(); c.clip(k); c.fillStyle = texture('rib'); c.fill(k); c.restore(); }
  } else if (o.len < 0.94) { const q = pts.slice(-2), k = limb(q, () => w(1)); c.save(); c.clip(p); softLine(c, k, SHADE, 2, 0.2); c.restore(); }
  if (o.stripe) { c.save(); c.clip(p); for (const t of o.stripe) { const i = Math.round(t * m), q = pts.slice(Math.max(0, i - 1), i + 1); if (q.length > 1) { c.fillStyle = o.stripeC || '#fffaf7'; c.fill(limb(q, k => w(t) + 2)); } } c.restore(); }
  c.restore();
}
function skirt(b, o) {
  const y0 = o.y0 ?? 372, w = hw(b, y0) + (o.g ?? 3), H = o.H, y1 = o.y1, p = new Path2D(), h = b.hi + 5;
  p.moveTo(-w, y0);
  if (o.shape === 'pencil') {
    const q = []; for (let y = y0; y <= 500; y += 8) q.push([hw(b, y) + 3, y]);
    q.push([lerp(b.hi + 3, H, 0.6), lerp(500, y1, 0.6)], [H, y1]);
    q.forEach(([x, y]) => p.lineTo(-x, y)); p.quadraticCurveTo(0, y1 + 8, H, y1); q.reverse().forEach(([x, y]) => p.lineTo(x, y));
  } else {
    const c1 = o.shape === 'ball' ? [H * 0.74, y0 + 20] : [h, y0 + 42], c2 = o.shape === 'ball' ? [H * 0.99, lerp(y0, y1, 0.42)] : [Math.max(h, H * 0.84), lerp(y0, y1, 0.62)], dip = x => y1 + (o.dip ?? 14) * (1 - (x / H) ** 2);
    p.bezierCurveTo(-c1[0], c1[1], -c2[0], c2[1], -H, y1);
    if (o.zig) { const n = o.zig; for (let i = 0; i < n; i++) { const x0 = lerp(-H, H, i / n), x1 = lerp(-H, H, (i + 1) / n); p.lineTo((x0 + x1) / 2 + 2, dip((x0 + x1) / 2) + 6); p.lineTo(x1, dip(x1)); } }
    else if (o.scallop) { const n = o.scallop; for (let i = 0; i < n; i++) { const x0 = lerp(-H, H, i / n), x1 = lerp(-H, H, (i + 1) / n), z = 9 + 5 * rnd(i + n); p.bezierCurveTo(lerp(x0, x1, 0.2), dip(x0) + z, lerp(x0, x1, 0.8), dip(x1) + z, x1, dip(x1)); } }
    else p.quadraticCurveTo(0, y1 + (o.hem ?? 15), H, y1);
    p.bezierCurveTo(c2[0], c2[1], c1[0], c1[1], w, y0);
  }
  p.closePath();
  return p;
}
/* hanging folds: soft valleys that widen toward the hem */
function folds(c, b, F, o, n = 5, a = 0.26) {
  const y0 = o.y0 ?? 372, w = hw(b, y0), ball = o.shape === 'ball';
  c.save(); c.clip(skirt(b, o));
  for (let i = 1; i < n; i++) {
    const u = -1 + (2 * i) / n + (o.full ? 0 : (rnd(i + n) - 0.5) * 0.12), x1 = u * o.H * 0.98, y1 = o.y1 + 14 * (1 - u * u), top = y0 + (o.full ? 6 : 10 + 24 * rnd(i));
    const pts = []; for (let k = 0; k <= 14; k++) { const t = k / 14, y = lerp(top, y1 + 8, t); pts.push([u * lerp(w * 0.82, o.H * 0.98, ball ? Math.pow(t, 0.42) : Math.pow(t, 1.15)), y]); }
    const v = limb(pts, t => 0.6 + t * (o.H / n) * 0.46); softLine(c, poly(pts, false), SHADE, 5, a * 0.6 * F.m.lo); c.save(); c.clip(v); soft(c, v, SHADE, a * F.m.lo, 2.4); c.restore();
    c.save(); c.translate(-(o.H / n) * 0.66, 0); c.fillStyle = alpha('#ffffff', (a * 0.9 * F.m.hi + (F.m.sheen || 0) * 0.16) * 0.36); for (const z of [1, 0.74, 0.5, 0.26]) c.fill(limb(pts, t => 0.1 + (o.H / n) * 0.34 * z * Math.pow(t, 0.8))); c.restore();
  }
  softLine(c, `M${-w - 4},${y0 + 3} Q0,${y0 + 9} ${w + 4},${y0 + 3}`, SHADE, 9, 0.2);
  c.restore();
}
const hemLine = (c, b, F, o, up = 5) => { c.save(); c.clip(skirt(b, o)); c.translate(0, -up); seam(c, `M${-o.H},${o.y1} Q0,${o.y1 + (o.hem ?? 15)} ${o.H},${o.y1}`, F); c.restore(); };
function pants(b, o) {
  const L = [], R = [], y0 = o.y0 ?? 374, g = o.g ?? 3, an = o.an, y1 = o.y1, cEnd = Math.max(y1 > 700 ? 24 : key(b.legC, y1), an + 2);
  for (let y = y0; y < 460; y += 8) L.push([hw(b, y) + g, y]);
  for (let y = 460; ; y = Math.min(y1, y + 8)) {
    const t = clamp((y - 620) / (y1 - 620), 0, 1); let cx = key(b.legC, y), w = key(b.legW, y) + g;
    if (y1 > 640) { const kn = Math.max(16.6 * b.lm + g, o.kn || 0); if (y > 540) w = y < 620 ? lerp(key(b.legW, 540) + g, kn, (y - 540) / 80) : lerp(kn, an, t * t * (o.flare ? 1 : 0) + t * (o.flare ? 0 : 1)); if (y > 620) cx = lerp(key(b.legC, 620), cEnd, t); }
    else { const k = (y - 460) / (y1 - 460); w = lerp(w, an, k); }
    if (o.wave && y > 640) w += o.wave * Math.sin(y / 7) * t;
    let out = cx + w; if (y1 > 640 && (o.kn || 0) > 24) out = Math.max(out, lerp(hw(b, 460) + g, cEnd + an, (y - 460) / (y1 - 460))); if (y1 > 640 && y < 620) out = Math.max(out, y < 484 ? hw(b, y) + g : lerp(hw(b, 484) + g, key(b.legC, 620) + Math.max(16.6 * b.lm + g, o.kn || 0), Math.pow((y - 484) / 136, 1.25)));
    L.push([out, y]); if (y > 496) R.push([Math.max(0.5, cx - w), y]);
    if (y >= y1) break;
  }
  const m = a => a.map(([x, y]) => [-x, y]);
  return poly([...m(L), ...m(R).reverse(), [0, 497], ...R, ...L.slice().reverse()]);
}
function pantsForm(c, b, F, o) {
  const y1 = o.y1, p = pants(b, o); c.save(); c.clip(p);
  if (F.m.tex) { c.fillStyle = texture(F.m.tex); c.fill(p); }
  for (const s of [-1, 1]) {
    const ln = (dx, a = 440, z = y1) => { const q = []; for (let y = a; y <= z; y += 10) q.push([s * (y > 620 && y1 > 640 ? lerp(key(b.legC, 620), Math.max(24, o.an + 2), (y - 620) / (y1 - 620)) : key(b.legC, y)) + dx, y]); return poly(q, false); };
    softLine(c, ln(-6), '#ffffff', 15, 0.22 * F.m.hi + (F.m.sheen || 0) * 0.3); if (F.m.sharp) softLine(c, ln(-7), '#ffffff', 4, F.m.sheen * 0.8);
    softLine(c, ln(-s * 17, 500), SHADE, 18, 0.24 * F.m.lo); softLine(c, ln(s * 24, 440), SHADE, 14, 0.14 * F.m.lo);
    for (const [y, l] of [[468, 32], [478, 26], [490, 20]]) crease(c, `M${s * 3},${y + 8} Q${s * 14},${y + 1} ${s * l},${y - 5}`, F, 5, 0.1);
    if (y1 > 640) { const kx = s * key(b.legC, 625); for (const [y, l] of [[606, 13], [618, 16], [634, 14], [645, 10]]) crease(c, `M${kx - s * l},${y + 3} Q${kx},${y + 7} ${kx + s * l * 0.8},${y - 2}`, F, 4.6, o.kn > 24 ? 0.08 : 0.17); }
    if (y1 > 740) { const ax = s * Math.max(24, o.an + 2); for (const [y, l] of [[y1 - 26, 12], [y1 - 14, 15]]) crease(c, `M${ax - s * l},${y} Q${ax},${y + 7} ${ax + s * l},${y - 3}`, F, 4.4, 0.24); }
    if (!o.raw) { const e = Math.max(y1 > 700 ? 24 : key(b.legC, y1), o.an + 2); seam(c, `M${s * (e - o.an)},${y1 - 6} L${s * (e + o.an)},${y1 - 6}`, F); }
  }
  c.restore();
}
function fly(c, b, F, y0 = 374, thread) {
  const w = hw(b, y0) + 2, T = thread, out = TOON ? Math.min(w + 6, hw(b, y0 + 41) + 1) : w + 6; /* where the pocket line meets the side seam */
  seam(c, `M${-w},${y0 + 13} Q0,${y0 + 19} ${w},${y0 + 13}`, F, T); seam(c, `M0,${y0 + 18} L0,484`, F, T); seam(c, `M8,${y0 + 18} L8,442 Q8,454 0,459`, F, T);
  for (const s of [-1, 1]) { softLine(c, `M${s * out},${y0 + 42} Q${s * (w - 12)},${y0 + 41} ${s * (w - 16)},${y0 + 18}`, SHADE, 4, 0.34); seam(c, `M${s * out},${y0 + 40} Q${s * (w - 10)},${y0 + 38} ${s * (w - 14)},${y0 + 18}`, F, T); if (FINE) for (const x of [w * 0.62]) { c.fillStyle = F.c; c.fillRect(s * x - 2.4, y0 - 3, 4.8, 18); stroke(c, `M${s * x - 2.4},${y0 - 3} v18 M${s * x + 2.4},${y0 - 3} v18`, alpha(F.l, 0.6), 0.7); } }
  ball(c, 3.6, y0 + 8, 3, '#c9a24e');
}
function belt(c, b, y, col, g = 4, h = 9, buckle) {
  const w = hw(b, y) + g, p = P(`M${-w},${y - h / 2} Q0,${y + h / 2 + 1} ${w},${y - h / 2} L${w},${y + h / 2} Q0,${y + h * 1.5 + 1} ${-w},${y + h / 2}Z`);
  c.save(); c.translate(0, 2); softLine(c, p, SHADE, 5, 0.3); c.restore(); paint(c, p, col, lineOf(col), 1.6);
  if (buckle) { const q = P(`M-8,${y - h * 0.32} h16 v${h * 1.25} h-16Z`); metal(c, q, '#d9ad47', 2.6); stroke(c, `M-1,${y + h * 0.3} h9`, '#e9c668', 1.6); }
}
function shirtCollar(c, b, col) {
  const n = b.nk + 4;
  for (const s of [-1, 1]) { const p = P(`M${s * 0.5},245 L${s * n},216 Q${s * (n + 8)},222 ${s * (n + 9)},231 L${s * 15},260Z`); c.save(); c.translate(0.6, 2.4); softLine(c, p, SHADE, 4, 0.34); c.restore(); paint(c, p, col, lineOf(col), 1.6); }
}
const button = (c, x, y, col, r = 2.5) => { softLine(c, `M${x - 1},${y + 1.6} h2`, SHADE, r * 2, 0.4); ball(c, x, y, r, col, 0.4); if (FINE && r > 2) for (const [u, v] of [[-0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6]]) dot(c, x + u, y + v, 0.3, 'rgba(20,6,14,.6)'); };
function pocket(c, x, y, w, h, F, pt) { const p = P(`M${x},${y} h${w} v${h - (pt ? 5 : 0)} ${pt ? `l${-w / 2},5 l${-w / 2},-5` : `h${-w}`}Z`); c.save(); c.translate(0.5, 1.6); softLine(c, p, SHADE, 3.4, 0.24); c.restore(); paint(c, p, F.f, F.l, 1.6); seam(c, `M${x},${y + 4} h${w}`, F); }
function bow(c, x, y, r, col, tails = 0, F2) {
  const F = F2 || cloth({ c: col, p: 'solid' }, 'satin'), was = MAT; MAT = F.m; c.save(); c.translate(x, y); c.scale(r, r);
  for (const s of [-1, 1]) {
    if (tails) paint(c, P(`M0,0.1 C${s * 0.3},0.9 ${s * 0.5},${tails * 0.7} ${s * 0.95},${tails} L${s * 0.42},${tails + 0.14} C${s * 0.16},${tails * 0.7} 0,0.9 0,0.1Z`), F.f, null);
    const p = P(`M0,0 C${s * 0.5},-0.86 ${s * 1.6},-0.92 ${s * 1.55},-0.05 C${s * 1.6},0.78 ${s * 0.5},0.78 0,0Z`); c.fillStyle = F.f; c.fill(p); c.save(); c.clip(p); softLine(c, p, SHADE, 0.55, 0.36); softLine(c, `M${s * 0.1},0 Q${s * 0.7},-0.4 ${s * 1.1},-0.3 M${s * 0.1},0 Q${s * 0.6},0.3 ${s * 1},0.28`, SHADE, 0.18, 0.5); softLine(c, `M${s * 0.5},-0.52 Q${s},-0.76 ${s * 1.35},-0.4`, '#ffffff', 0.24, 0.4 * F.m.hi); c.restore(); stroke(c, p, alpha(F.l, 0.5), 0.05);
  }
  c.fillStyle = F.f; const k = P('M-0.22,-0.24 Q0,-0.32 0.22,-0.24 Q0.3,0 0.22,0.26 Q0,0.34 -0.22,0.26 Q-0.3,0 -0.22,-0.24Z'); c.fill(k); c.save(); c.clip(k); softLine(c, k, SHADE, 0.2, 0.4); softLine(c, 'M-0.08,-0.2 V0.2', '#ffffff', 0.12, 0.5); c.restore(); stroke(c, k, alpha(F.l, 0.6), 0.05);
  c.restore(); MAT = was;
}
function jacket(c, b, F, o) {
  const g = o.g ?? 8, S = b.sh + 4, side = sidePts(b, o.y1, g, o.g1 ?? g + 2, o.cut ?? 'box'), op = o.op ?? 20, n = b.nk + 5;
  for (const s of [-1, 1]) {
    const p = new Path2D(); p.moveTo(s * n, slope(b, n) - 5); p.quadraticCurveTo(s * lerp(n, S, 0.6), slope(b, lerp(n, S, 0.6)) - 6, s * S, slope(b, b.sh) - 3); p.quadraticCurveTo(s * (S - 2), 276, s * side[0][0], 294);
    side.forEach(([x, y]) => p.lineTo(s * x, y)); p.quadraticCurveTo(s * lerp(op, side[side.length - 1][0], 0.5), o.y1 + 9, s * op, o.y1 + 7); p.lineTo(s * op * 0.85, 330); p.quadraticCurveTo(s * op * 0.8, 280, s * n, slope(b, n) - 5); p.closePath();
    paint(c, p, F.f, F.l); c.save(); c.clip(p);
    crease(c, `M${s * (S - 8)},300 Q${s * (b.bu - 10)},312 ${s * (b.bu - 24)},306`, F, 6, 0.22); crease(c, `M${s * (b.bu + 6)},372 Q${s * (b.bu - 14)},384 ${s * (b.bu - 28)},380`, F, 6, 0.2); crease(c, `M${s * (b.bu + 4)},340 Q${s * (b.bu - 12)},346 ${s * (b.bu - 22)},342`, F, 5, 0.14);
    if (o.y1 > 520) for (const u of [0.45, 0.75]) crease(c, `M${s * lerp(op, b.hi, u)},420 Q${s * lerp(op, b.hi + 14, u)},560 ${s * lerp(op, side[side.length - 1][0], u)},${o.y1 + 6}`, F, 10, 0.2);
    softLine(c, `M${s * (n + 2)},${slope(b, n) - 2} L${s * S},${slope(b, b.sh)}`, '#ffffff', 6, 0.18 * F.m.hi); if (!o.noHem) seam(c, `M${s * op},${o.y1 - 1} Q${s * lerp(op, side[side.length - 1][0], 0.5)},${o.y1 + 2} ${s * (side[side.length - 1][0] + 3)},${o.y1 - 6}`, F); c.restore();
    if (o.lapel) {
      const lp = P(`M${s * (n - 1)},${slope(b, n) - 9} L${s * (n + 13)},${slope(b, n + 12) - 2} L${s * (n + 12)},262 L${s * (n + 22)},266 Q${s * (n + 12)},308 ${s * (op * 0.85 + 1)},${o.lapel} Q${s * op * 0.75},275 ${s * (n - 1)},${slope(b, n) - 9}Z`);
      c.save(); c.translate(s * 0.8, 2.6); softLine(c, lp, SHADE, 5, 0.3); c.restore(); paint(c, lp, o.lapC || F.f, F.l, 1.6);
      stroke(c, `M${s * (n + 12)},262 L${s * (n + 3)},264`, alpha(F.l, 0.8), 1);
    }
  }
}
/* rows of ruffles */
function ruffle(c, b, F, y, w, n, h, dip = 10) {
  const p = new Path2D(), d = x => y + dip * (1 - (x / w) ** 2); p.moveTo(-w * 0.84, d(w) - 7);
  for (let i = 0; i <= n; i++) { const x = lerp(-w, w, i / n); p.lineTo(x * 0.84, d(x) - 7); }
  for (let i = n; i > 0; i--) { const x0 = lerp(-w, w, i / n), x1 = lerp(-w, w, (i - 1) / n), z = h + 3 * rnd(i + y); p.bezierCurveTo(lerp(x0, x1, 0.1), d(x0) + z * 1.25, lerp(x0, x1, 0.9), d(x1) + z * 1.25, x1, d(x1) + z * 0.7); }
  p.closePath(); c.save(); c.translate(0, 3); softLine(c, p, SHADE, 6, 0.2); c.restore(); paint(c, p, F.f, F.l, 1.6); c.save(); c.clip(p); for (let i = 1; i < n; i++) { const x = lerp(-w, w, i / n); crease(c, `M${x * 0.84},${d(x) - 6} L${x},${d(x) + h}`, F, 4.4, 0.26); } c.restore();
}

/* ---------- wardrobe ---------- */
const GOLD = '#d9ad47', INK = '#29202b', MILK = '#fffaf7';
const WARDROBE = {
  full: {
    shift: { n: 'Mod mini', d: { c: '#cf2145', p: 'solid' }, sl: { len: 0.24, w0: 4, w1: 6 }, draw(c, b, F) {
      const o = { n: 24, d: 246, s: b.sh + 2, g0: 4, g1: 4, y1: 556, cut: 'aline', hem: 12 }, p = bodice(b, o), t = lum(F.c) > 0.75 ? INK : MILK; paint(c, p, F.f, F.l);
      c.save(); c.clip(p); c.fillStyle = t; c.fill(P('M-150,520 Q0,536 150,520 L150,536 Q0,552 -150,536Z')); for (const u of [-0.55, 0.05, 0.6]) crease(c, `M${u * 50},410 Q${u * 58},480 ${u * 76},566`, F, 9, 0.2); c.restore();
      for (const s of [-1, 1]) { const q = P(`M0,247 Q${s * 18},246 ${s * 24},${slope(b, 24) - 4} L${s * 37},${slope(b, 37) - 1} Q${s * 32},268 ${s * 9},266 Q${s * 1},262 0,247Z`); c.save(); c.translate(0, 2); softLine(c, q, SHADE, 4, 0.3); c.restore(); paint(c, q, t, lineOf(t)); }
      button(c, 0, 290, t, 3.4); button(c, 0, 310, t, 3.4);
    } },
    wrap: { n: 'Wrap dress', d: { c: '#1c7f5c', p: 'daisy' }, sl: { len: 0.46, w0: 4, w1: 8, bell: 9 }, draw(c, b, F) {
      const o = { y1: 628, H: b.hi + 34 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 6);
      crease(c, `M10,384 C44,460 30,560 ${b.hi},640`, F, 7, 0.4); c.save(); c.clip(skirt(b, o)); stroke(c, `M10,384 C44,460 30,560 ${b.hi},640`, alpha(F.l, 0.6), 1); c.restore();
      const q = { n: 27, d: 306, s: b.sh + 2, g0: 3, g1: 3, y1: 380, shape: 'v' }; paint(c, bodice(b, q), F.f, F.l);
      crease(c, `M0,304 Q${b.wa * 0.4},340 ${b.wa * 0.6},378`, F, 6, 0.34); for (const y of [330, 345, 360]) crease(c, `M${-b.wa + 2},${y + 16} Q-10,${y + 8} ${b.wa * 0.4},${y}`, F, 5, 0.18); belt(c, b, 379, F.c);
      paint(c, P(`M${-b.wa + 6},380 C${-b.wa - 16},392 ${-b.wa - 8},430 ${-b.wa + 2},446 L${-b.wa + 12},440 C${-b.wa + 6},420 ${-b.wa + 8},400 ${-b.wa + 14},386Z`), F.f, F.l, 1.6);
    } },
    sun: { n: 'Sundress', d: { c: '#ffd45e', p: 'check' }, draw(c, b, F) {
      const o = { y1: 604, H: b.hi + 48, scallop: 9 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 9); straps(c, b, F, 28, 7);
      paint(c, bodice(b, { strapless: 1, y1: 378, g0: 3, g1: 3 }), F.f, F.l); seam(c, 'M0,275 L0,382', F); for (const y of [294, 316, 338, 360]) button(c, 0, y, light(F.c, 0.6), 2.8);
    } },
    slip: { n: 'Satin slip', m: 'satin', d: { c: '#c0a7e8', p: 'solid' }, draw(c, b, F) {
      const o = { y1: 716, H: b.hi + 24, y0: 366 }; paint(c, skirt(b, o), F.f, null); folds(c, b, F, o, 6, 0.2); straps(c, b, F, 30, 2.2);
      paint(c, bodice(b, { strapless: 1, y1: 380, g0: 2, g1: 4 }), F.f, null); for (const s of [-1, 1]) { crease(c, `M${s * 14},276 Q${s * 18},292 ${s * 36},304`, F, 5, 0.26); crease(c, `M${s * 8},280 Q${s * 14},312 ${s * 40},330`, F, 6, 0.2); }
      const w = hw(b, 294) + 2; stroke(c, `M${-w},284 Q${-w + 5},266 -28,263 Q-9,262 0,275 Q9,262 28,263 Q${w - 5},266 ${w},284`, alpha(F.l, 0.6), 1); hemLine(c, b, F, o);
    } },
    ball: { n: 'Ball gown', m: 'satin', d: { c: '#ff8fb8', p: 'solid' }, draw(c, b, F) {
      for (const [y1, d, s, n] of [[782, 104, 11, 13], [640, 98, 9, 11], [500, 82, 7, 9]]) { const o = { y1, H: b.hi + d, shape: 'ball', scallop: s }, p = skirt(b, o); c.save(); c.translate(0, 5); softLine(c, p, SHADE, 9, 0.18); c.restore(); paint(c, p, F.f, F.l); folds(c, b, F, o, n, 0.22); }
      paint(c, bodice(b, { strapless: 1, y1: 382, g0: 3, g1: 2, hem: 16 }), F.f, F.l); for (const s of [-1, 1]) seam(c, `M${s * 18},270 L${s * 12},388`, F);
      const r = lum(F.c) > 0.5 ? dark(F.c, 0.25) : light(F.c, 0.4); belt(c, b, 378, r); bow(c, 0, 386, 19, r, 2.6);
    } },
    gown: { n: 'Red carpet', d: { c: '#29202b', p: 'sequin' }, draw(c, b, F) {
      const p = P(`M${-b.wa - 3},372 C${-b.hi - 8},420 ${-b.hi - 6},480 ${-b.hi + 2},560 C${-b.hi + 4},640 ${-b.hi - 20},720 ${-b.hi - 62},790 Q0,820 ${b.hi + 62},790 C${b.hi + 20},720 ${b.hi - 4},640 ${b.hi - 2},560 C${b.hi + 6},480 ${b.hi + 8},420 ${b.wa + 3},372Z`);
      paint(c, p, F.f, F.l); c.save(); c.clip(p); for (const u of [-0.8, -0.45, -0.1, 0.25, 0.6, 0.9]) crease(c, `M${u * b.hi * 0.7},590 Q${u * b.hi * 0.8},710 ${u * (b.hi + 58)},804`, F, 13, 0.34); c.restore();
      paint(c, bodice(b, { n: 40, d: 300, s: b.sh - 14, g0: 3, g1: 3, y1: 380, shape: 'v' }), F.f, F.l);
    } },
    jump: { n: 'Jumpsuit', d: { c: '#ec5a3a', p: 'solid' }, draw(c, b, F) {
      const o = { y1: 788, kn: 25 * b.lm, an: 42 * Math.sqrt(b.lm), flare: 1 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); for (const s of [-1, 1]) crease(c, `M${s * 26},420 L${s * 34},782`, F, 5, 0.22);
      paint(c, bodice(b, { n: 30, d: 302, s: b.sh - 12, g0: 3, g1: 3, y1: 380, shape: 'v' }), F.f, F.l); belt(c, b, 379, lum(F.c) > 0.55 ? INK : GOLD, 5, 11, 1);
    } },
    tux: { n: 'Suit', d: { c: '#263a6b', p: 'solid' }, sl: { len: 0.95, w0: 5, w1: 4 }, draw(c, b, F) {
      const o = { y1: 776, kn: 20 * b.lm, an: 17 * b.lm }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); for (const s of [-1, 1]) crease(c, `M${s * 28},480 L${s * 25},768`, F, 3.4, 0.4);
      paint(c, bodice(b, { n: 20, d: 236, s: b.sh, g0: 2, g1: 2, y1: 420 }), MILK, '#a99aa2'); seam(c, 'M0,250 L0,420', cloth({ c: '#e9dfe0' })); for (const y of [276, 300, 324]) button(c, 0, y, INK, 2); shirtCollar(c, b, MILK);
      jacket(c, b, F, { y1: 470, lapel: 340, op: 12, g: 5, g1: 8, cut: 'fit', lapC: lum(F.c) < 0.5 ? dark(F.c, 0.3) : F.f }); for (const s of [-1, 1]) seam(c, `M${s * (b.bu - 30)},424 h${s * 24}`, F);
      bow(c, 0, 250, 11, lum(F.c) < 0.25 ? '#cf2145' : INK); button(c, 9, 352, dark(F.c, 0.4), 3.2); paint(c, P(`M${b.bu - 27},300 l2,-9 l5,5 l5,-7 l4,10 l-1,4 l-14,2Z`), MILK, '#a99aa2', 1.4);
    } },
    dung: { n: 'Dungarees', m: 'denim', d: { c: '#5a7fb0', p: 'solid' }, sl: { len: 0.36, w0: 6, w1: 8 }, slc: { c: '#fffaf7', p: 'stripe' }, draw(c, b, F) {
      const T = cloth({ c: MILK, p: 'stripe' }), o = { n: 23, d: 247, s: b.sh + 3, g0: 4, g1: 5, y1: 400, cut: 'box' }, q = { y1: 752, kn: 25 * b.lm, an: 22 * b.lm, g: 6, raw: 1 }; paint(c, bodice(b, o), T.f, T.l); band(c, b, o, T, 3.4);
      paint(c, pants(b, q), F.f, F.l); pantsForm(c, b, F, q); fly(c, b, F, 380, '#e2a54c');
      for (const s of [-1, 1]) { const d = `M${s * 25},304 L${s * 34},${slope(b, 34) - 1}`; softLine(c, d, SHADE, 13, 0.24); stroke(c, d, F.l, 9.6); stroke(c, d, F.c, 8.6); seam(c, `M${s * 22},304 L${s * 31},${slope(b, 34)}`, F, '#e2a54c'); }
      const bib = P(`M-30,298 L30,298 L${b.wa + 5},386 Q0,396 ${-b.wa - 5},386Z`); paint(c, bib, F.f, F.l); c.save(); c.clip(bib); c.fillStyle = texture('twill'); c.fill(bib); c.restore(); pocket(c, -16, 322, 32, 30, F); seam(c, 'M-29,303 H29', F, '#e2a54c');
      for (const s of [-1, 1]) { ball(c, s * 25, 304, 4, '#e3b95a'); paint(c, P(`M${s * 2.5},740 L${s * 47 * Math.sqrt(b.lm)},740 L${s * 47 * Math.sqrt(b.lm)},755 Q${s * 24},758 ${s * 2.5},755Z`), light(F.c, 0.35), F.l, 1.6); }
    } },
    corset: { n: 'Corset mini', m: 'satin', d: { c: '#7e1d45', p: 'solid' }, draw(c, b, F) {
      const o = { y1: 528, H: b.hi + 34, scallop: 9 }; paint(c, skirt(b, { ...o, y1: 540, H: o.H + 3 }), light(F.c, 0.25), F.l); paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 10); corsetTop(c, b, F, 396);
    } },
    mermaid: { n: 'Mermaid gown', m: 'satin', d: { c: '#1c7f5c', p: 'solid' }, draw(c, b, F) {
      for (const [y, w, h] of [[752, b.hi + 74, 44], [712, b.hi + 48, 42], [672, b.hi + 20, 40]]) ruffle(c, b, F, y, w, 10, h, 12);
      const p = P(`M${-b.wa - 3},372 C${-b.hi - 6},420 ${-b.hi - 5},480 ${-b.hi + 4},560 C${-b.hi + 10},610 ${-b.hi + 6},650 ${-b.hi - 6},688 Q0,704 ${b.hi + 6},688 C${b.hi - 6},650 ${b.hi - 10},610 ${b.hi - 4},560 C${b.hi + 5},480 ${b.hi + 6},420 ${b.wa + 3},372Z`); paint(c, p, F.f, F.l); c.save(); c.clip(p); for (const [y, u] of [[440, 1], [480, -1], [530, 1], [580, -1], [630, 1]]) crease(c, `M${u * -b.hi},${y} Q0,${y + 26} ${u * b.hi},${y - 8}`, F, 9, 0.2); c.restore();
      paint(c, bodice(b, { strapless: 1, y1: 382, g0: 3, g1: 2, hem: 14 }), F.f, F.l); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) crease(c, `M0,${290 + i * 22} Q${s * 20},${284 + i * 22} ${s * b.bu},${274 + i * 24}`, F, 5, 0.22);
    } },
    tutu: { n: 'Ballerina', m: 'satin', d: { c: '#f6cfd0', p: 'solid' }, draw(c, b, F) {
      for (let k = 5; k >= 0; k--) { const f = k % 2 ? light(F.c, 0.3) : F.c, T = cloth({ c: f }, 'tulle'); ruffle(c, b, T, 428 + k * 13, b.hi + 62 + k * 11, 15, 32, 26); }
      const o = { y1: 432, H: b.hi + 46, scallop: 13 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 14, 0.2); straps(c, b, F, 28, 2.6); paint(c, bodice(b, { strapless: 1, y1: 380, g0: 2, g1: 2, hem: 22 }), F.f, F.l); for (const s of [-1, 1]) seam(c, `M${s * 20},268 Q${s * 13},330 ${s * 8},390`, F); bow(c, 0, 280, 7, light(F.c, 0.3));
    } },
    tennis: { n: 'Tennis dress', d: { c: '#fffaf7', p: 'solid' }, draw(c, b, F) {
      const o = { y1: 530, H: b.hi + 32, zig: 13, full: 1 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 13); const t = lum(F.c) > 0.6 ? '#1c7f5c' : MILK; c.save(); c.clip(skirt(b, o)); stroke(c, `M${-o.H},517 Q0,533 ${o.H},517`, t, 4); c.restore();
      paint(c, bodice(b, { n: 24, d: 262, s: b.sh - 11, g0: 3, g1: 3, y1: 386, shape: 'v' }), F.f, F.l); shirtCollar(c, b, F.c); seam(c, 'M0,262 V296', F); button(c, 0, 276, t, 2.2); button(c, 0, 289, t, 2.2); belt(c, b, 380, t, 3.4, 6);
    } },
    knitd: { n: 'Sweater dress', m: 'knit', d: { c: '#c49a6a', p: 'solid' }, sl: { len: 1, w0: 6, w1: 7, puff: 2, cuff: 4, rib: 1 }, draw(c, b, F) {
      const p = bodice(b, { n: 20, d: 234, s: b.sh + 3, g0: 7, g1: 5, y1: 556, hem: 10 }); paint(c, p, F.f, F.l); c.save(); c.clip(p); for (const [y, u] of [[400, 1], [430, -1], [470, 1]]) crease(c, `M${u * -b.hi},${y} Q0,${y + 14} ${u * b.hi},${y - 6}`, F, 7, 0.22); for (const x of [-24, 0, 24]) for (let y = 262; y < 540; y += 14) stroke(c, `M${x - 6},${y} q6,8 12,0 M${x - 6},${y + 7} q6,-8 12,0`, alpha(SHADE, 0.24), 2); c.restore();
      const w = hw(b, 550) + 5; paint(c, P(`M${-w - 1},544 Q0,556 ${w + 1},544 L${w - 1},564 Q0,576 ${-w + 1},564Z`), F.f, F.l); rollNeck(c, b, F);
    } },
    shirtd: { n: 'Shirt dress', d: { c: '#5a7fb0', p: 'pin' }, sl: { len: 0.6, w0: 6, w1: 7, cuff: 2 }, draw(c, b, F) {
      const o = { y1: 620, H: b.hi + 28 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 7); hemLine(c, b, F, o); paint(c, bodice(b, { n: 20, d: 236, s: b.sh + 2, g0: 5, g1: 4, y1: 382 }), F.f, F.l);
      seam(c, 'M-5,256 V626 M5,256 V626', F); for (let y = 274; y < 610; y += 32) if (Math.abs(y - 380) > 12) button(c, 0, y, light(F.c, 0.7)); for (const s of [-1, 1]) pocket(c, s * 32 - 11, 296, 22, 24, F, 1); shirtCollar(c, b, F.c); belt(c, b, 379, '#5b3a2c', 5, 10, 1);
    } },
    flapper: { n: 'Flapper', d: { c: '#d9ad47', p: 'sequin' }, draw(c, b, F) {
      const o = { n: 36, d: 286, s: b.sh - 13, g0: 4, g1: 3, y1: 556, cut: 'box', shape: 'v', hem: 8 }; const fr = (y, w, l) => { const D = new Path2D(), L = new Path2D(), n = FINE ? 84 : 34; for (let i = 0; i <= n; i++) { const x = lerp(-w, w, i / n), q = i % 3 ? D : L; q.moveTo(x, y + 8 * (1 - (x / w) ** 2)); q.quadraticCurveTo(x * 1.02, y + l * 0.5, x * 1.06 + (rnd(i) - 0.5) * 5, y + l + 6 * rnd(i + 3)); } stroke(c, D, dark(F.c, 0.22), 1.9); stroke(c, L, light(F.c, 0.35), 1.5); };
      fr(548, b.hi + 3, 54); paint(c, bodice(b, o), F.f, F.l); const w = b.hi + 3; fr(490, w, 54); fr(436, w, 50); belt(c, b, 434, light(F.c, 0.4), 3, 7);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) stroke(c, `M${s * (6 + i * 8)},${322 + i * 3} Q${s * (18 + i * 7)},${360} ${s * (6 + i * 9)},${420}`, alpha(light(F.c, 0.7), 0.7), 1.2);
    } },
    bride: { n: 'Wedding gown', m: 'satin', d: { c: '#fffaf7', p: 'solid' }, sl: { len: 0.96, w0: 1.4, w1: 1.4 }, slc: { c: '#f4ebe6', p: 'lace' }, draw(c, b, F) {
      const o = { y1: 788, H: b.hi + 116, scallop: 13 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 12, 0.2);
      const L = cloth({ c: mix(F.c, '#e9d8d0', 0.35), p: 'lace' }); c.save(); c.clip(skirt(b, o)); c.globalAlpha = 0.9; paint(c, P(`M-240,742 ${Array.from({ length: 14 }, (_, i) => `q17,-22 34,0`).join(' ')} V830 H-240Z`), L.f, L.l, 1.6); c.restore();
      const n = { n: 26, d: 268, s: b.sh + 1, g0: 2.4, g1: 2, y1: 382, hem: 24, shape: 'v' }; paint(c, bodice(b, n), L.f, L.l); belt(c, b, 380, F.c, 3, 8); for (let i = -4; i <= 4; i++) ball(c, i * 7, 386 - Math.abs(i) * 0.5, 2.1, '#f7ece6');
    } },
    romper: { n: 'Romper', d: { c: '#ec5a3a', p: 'roses' }, sl: { len: 0.27, w0: 5, w1: 15 }, draw(c, b, F) {
      const o = { y1: 540, an: b.hi * 0.5 + 9, g: 5 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); paint(c, bodice(b, { n: 28, d: 296, s: b.sh + 2, g0: 5, g1: 5, y1: 380, shape: 'v' }), F.f, F.l); crease(c, `M0,296 Q14,340 20,378`, F, 5, 0.3); belt(c, b, 379, F.c, 5, 8); bow(c, 0, 384, 8, F.c, 2.6, F);
    } },
    onesh: { n: 'One shoulder', m: 'satin', d: { c: '#3f74d9', p: 'solid' }, draw(c, b, F) {
      const o = { y1: 784, H: b.hi + 54 }; group(c, g => { paint(g, skirt(b, o), F.f, F.l); folds(g, b, F, o, 8, 0.24); g.globalCompositeOperation = 'destination-out'; g.fill(P(`M20,470 C34,560 26,680 14,830 L${b.hi + 24},830 C${b.hi + 10},690 60,560 20,470Z`)); }, 4);
      const w = hw(b, 294) + 3, p = P(`M${-w},294 C${-b.sh + 4},276 ${-b.sh},262 ${-b.sh + 3},246 Q${-b.sh + 16},232 ${-b.nk - 13},228 C${-b.nk},262 14,270 ${w},284 L${w - 1},320 L${b.wa + 3},374 L${b.wa + 4},388 Q0,396 ${-b.wa - 4},388 L${-b.wa - 3},374 L${-w + 1},320Z`); paint(c, p, F.f, F.l); c.save(); c.clip(p);
      for (let i = 0; i < 6; i++) crease(c, `M${-b.sh + 14 + i * 7},${238 + i * 3} C${-20 + i * 8},${290 + i * 6} ${10 + i * 5},${330 + i * 5} ${b.wa + 4},${352 + i * 8}`, F, 6, 0.15); c.restore(); const g = P(`M${-b.sh + 9},242 l12,-9 l7,9 l-12,9Z`); c.fillStyle = grad(c, -b.sh, 232, -b.sh + 26, 252, [[0, '#fff'], [0.5, '#bfe1f5'], [1, '#6f9cc0']]); c.fill(g); stroke(c, g, '#50708c', 0.8);
    } },
    pj: { n: 'Silk pajamas', m: 'satin', d: { c: '#f6cfd0', p: 'solid' }, sl: { len: 0.95, w0: 7, w1: 8 }, draw(c, b, F) {
      const o = { y1: 782, kn: 25 * b.lm, an: 27 * Math.sqrt(b.lm), g: 5 }, t = lum(F.c) > 0.6 ? '#7e1d45' : MILK; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); paint(c, bodice(b, { n: 24, d: 292, s: b.sh + 4, g0: 8, g1: 9, y1: 452, cut: 'box', shape: 'v', hem: 12 }), F.f, F.l);
      seam(c, 'M0,292 V456', F); for (const y of [312, 344, 376, 408, 438]) button(c, 0, y, t, 2.6); for (const s of [-1, 1]) { const l = P(`M${s * (b.nk + 3)},217 L${s * (b.nk + 20)},232 L${s * (b.nk + 15)},258 L${s * 1},294 Q${s * (b.nk - 2)},250 ${s * (b.nk + 3)},217Z`); paint(c, l, F.f, F.l, 1.6); stroke(c, `M${s * (b.nk + 20)},232 L${s * (b.nk + 15)},258 L${s * 1},294`, t, 1.4); } const px = b.bu - 32; pocket(c, px, 300, 22, 22, F); stroke(c, `M${px},304 h22`, t, 1.4);
    } },
  },
  top: {
    tee: { n: 'Tee', d: { c: '#fffaf7', p: 'solid' }, sl: { len: 0.36, w0: 6, w1: 9 }, draw(c, b, F) { const o = { n: 24, d: 248, s: b.sh + 3, g0: 5, g1: 6, y1: 436, cut: 'box' }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p); band(c, b, o, F, 4.4); } },
    tank: { n: 'Tank', d: { c: '#29202b', p: 'solid' }, tuck: 1, draw(c, b, F) { const o = { n: 30, d: 272, s: b.sh - 17, g0: 2, g1: 2, y1: 424 }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.6); band(c, b, o, F, 3); } },
    cami: { n: 'Cami', m: 'satin', d: { c: '#ff8fb8', p: 'solid' }, draw(c, b, F) { straps(c, b, F, 29, 2.4); const p = bodice(b, { strapless: 1, y1: 412, g0: 3, g1: 9, hem: 12 }); paint(c, p, F.f, F.l); drape(c, b, F, p); for (const s of [-1, 1]) crease(c, `M${s * 24},278 Q${s * 14},300 ${s * 30},340`, F, 6, 0.24); } },
    crop: { n: 'Crop tee', d: { c: '#a9d6a0', p: 'solid' }, sl: { len: 0.32, w0: 5, w1: 8 }, draw(c, b, F) { const o = { n: 25, d: 249, s: b.sh + 3, g0: 5, g1: 6, y1: 352, cut: 'box' }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.7); band(c, b, o, F, 4.4); } },
    turtle: { n: 'Turtleneck', m: 'knit', d: { c: '#c49a6a', p: 'solid' }, tuck: 1, sl: { len: 0.97, w0: 3, w1: 2.5 }, draw(c, b, F) { const p = bodice(b, { n: 20, d: 234, s: b.sh + 1, g0: 3, g1: 3, y1: 424 }); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.7); rollNeck(c, b, F); } },
    blouse: { n: 'Bow blouse', m: 'satin', d: { c: '#f6cfd0', p: 'solid' }, tuck: 1, sl: { len: 0.9, w0: 6, w1: 4, puff: 9, cuff: 3 }, draw(c, b, F) {
      const p = bodice(b, { n: 20, d: 236, s: b.sh + 3, g0: 5, g1: 4, y1: 420 }); paint(c, p, F.f, F.l); drape(c, b, F, p); seam(c, 'M0,262 L0,420', F); bow(c, 0, 244, 23, F.c, 3.3, F);
    } },
    shirt: { n: 'Button-up', d: { c: '#3bb8bd', p: 'solid' }, sl: { len: 0.95, w0: 6, w1: 6, cuff: 3 }, draw(c, b, F) {
      const p = bodice(b, { n: 20, d: 236, s: b.sh + 3, g0: 6, g1: 6, y1: 452, cut: 'box', hem: 22 }); paint(c, p, F.f, F.l); drape(c, b, F, p); seam(c, 'M-5,254 L-5,460 M5,254 L5,460', F); for (let y = 274; y < 450; y += 30) button(c, 0, y, light(F.c, 0.7)); pocket(c, b.bu - 32, 296, 22, 26, F, 1); shirtCollar(c, b, F.c);
    } },
    knit: { n: 'Big sweater', m: 'knit', d: { c: '#ec5a3a', p: 'stripe' }, sl: { len: 1, w0: 9, w1: 9, puff: 3, cuff: 4, rib: 1 }, draw(c, b, F) {
      const o = { n: 26, d: 246, s: b.sh + 6, g0: 11, g1: 12, y1: 436, cut: 'box' }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p); band(c, b, o, F, 8); const w = hw(b, 294) + 11, h = P(`M${-w - 1},426 Q0,440 ${w + 1},426 L${w - 1},446 Q0,460 ${-w + 1},446Z`); paint(c, h, F.c, F.l); if (FINE) { c.save(); c.clip(h); for (let x = -w; x < w; x += 5) softLine(c, `M${x},426 v34`, SHADE, 2, 0.3); c.restore(); }
    } },
    hoodie: { n: 'Hoodie', d: { c: '#c0a7e8', p: 'solid' }, sl: { len: 1, w0: 9, w1: 8, puff: 2, cuff: 4, rib: 1 }, draw(c, b, F) {
      const n = b.nk + 14, p = bodice(b, { n: 24, d: 250, s: b.sh + 5, g0: 10, g1: 9, y1: 438, cut: 'box' }); paint(c, p, F.f, F.l); drape(c, b, F, p);
      const k0 = b.nk + 0.5, h = P(`M${-k0},208 C${-k0 - 9},205 ${-n - 9},213 ${-n - 9},224 C${-n - 8},242 -22,258 -8,262 Q0,266 8,262 C22,258 ${n + 8},242 ${n + 9},224 C${n + 9},213 ${k0 + 9},205 ${k0},208 C${k0 + 1},226 13,243 0,249 C-13,243 ${-k0 - 1},226 ${-k0},208Z`); c.save(); c.translate(0, 3); softLine(c, h, SHADE, 7, 0.3); c.restore(); paint(c, h, F.f, F.l); for (const s of [-1, 1]) { ball(c, s * 9, 257, 2, '#cfd2dc'); stroke(c, `M${s * 9},258 Q${s * 13},276 ${s * 10},${s > 0 ? 290 : 298}`, alpha(F.l, 0.5), 3.4); stroke(c, `M${s * 9},258 Q${s * 13},276 ${s * 10},${s > 0 ? 290 : 298}`, MILK, 2.6); }
      const k = P('M-32,376 Q0,380 32,376 L42,424 Q0,430 -42,424Z'); c.save(); c.translate(0, 1); softLine(c, k, SHADE, 5, 0.26); c.restore(); paint(c, k, F.f, F.l); seam(c, 'M-30,380 L-39,420 M30,380 L39,420', F);
    } },
    corset: { n: 'Corset', m: 'satin', d: { c: '#29202b', p: 'solid' }, draw(c, b, F) { corsetTop(c, b, F, 404); } },
    halter: { n: 'Halter', d: { c: '#cf2145', p: 'dots' }, tuck: 1, draw(c, b, F) {
      const w = hw(b, 296) + 2.6, n = b.nk + 1, p = P(`M${-n},206 Q0,216 ${n},206 L${n + 3},216 C${n + 9},250 ${w - 9},270 ${w},296 L${hw(b, 330) + 3},330 L${b.wa + 3},374 L${hw(b, 424) + 3},424 Q0,434 ${-hw(b, 424) - 3},424 L${-b.wa - 3},374 L${-hw(b, 330) - 3},330 L${-w},296 C${-w + 9},270 ${-n - 9},250 ${-n - 3},216Z`); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.7); for (const u of [-0.6, -0.2, 0.2, 0.6]) crease(c, `M${u * n},216 Q${u * 26},250 ${u * 40},286`, F, 4, 0.24); belt(c, { ...b, side: [[0, n - 1], [900, n - 1]] }, 211, F.c, 1, 6);
    } },
    offsh: { n: 'Off shoulder', d: { c: '#fffaf7', p: 'solid' }, tuck: 1, sl: { len: 0.4, from: 0.1, w0: 5, w1: 5, puff: 11 }, draw(c, b, F) {
      const p = bodice(b, { strapless: 1, straight: 1, y1: 424, g0: 4, g1: 4 }); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.7); const w = b.sh + 5; ruffle(c, b, F, 262, w, 11, 24, 6);
    } },
    puff: { n: 'Puff sleeves', d: { c: '#c0a7e8', p: 'solid' }, tuck: 1, sl: { len: 0.34, w0: 7, w1: 3, puff: 14, cuff: 2 }, draw(c, b, F) { const o = { n: 34, d: 268, s: b.sh, g0: 3, g1: 3, y1: 424, shape: 'sq' }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.6); band(c, b, o, F, 2.6); for (const s of [-1, 1]) seam(c, `M${s * 26},276 Q${s * 20},320 ${s * 22},420`, F); } },
    polo: { n: 'Polo', d: { c: '#1c7f5c', p: 'solid' }, sl: { len: 0.36, w0: 5, w1: 7, cuff: 1 }, draw(c, b, F) { const p = bodice(b, { n: 20, d: 240, s: b.sh + 3, g0: 5, g1: 5, y1: 440, cut: 'box' }); paint(c, p, F.f, F.l); drape(c, b, F, p); seam(c, 'M-5,252 V304 H5 V252', F); button(c, 0, 270, MILK, 2.2); button(c, 0, 288, MILK, 2.2); shirtCollar(c, b, F.c); c.fillStyle = '#cf2145'; c.fill(heart(b.bu - 20, 298, 4)); } },
    tube: { n: 'Tube top', m: 'knit', d: { c: '#ffd45e', p: 'solid' }, draw(c, b, F) { const p = bodice(b, { strapless: 1, straight: 1, y1: 356, g0: 2, g1: 2, hem: 8 }); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.4); for (const s of [-1, 1]) crease(c, `M0,300 Q${s * 18},292 ${s * 40},286`, F, 5, 0.18); } },
    wrapt: { n: 'Wrap top', m: 'satin', d: { c: '#ec5a3a', p: 'solid' }, sl: { len: 0.62, w0: 5, w1: 8, bell: 14 }, draw(c, b, F) { const p = bodice(b, { n: 28, d: 304, s: b.sh + 2, g0: 3, g1: 3, y1: 392, shape: 'v' }); paint(c, p, F.f, F.l); c.save(); c.clip(p); crease(c, `M0,302 Q${b.wa * 0.4},340 ${b.wa},372`, F, 7, 0.4); for (const y of [320, 336, 352, 366]) crease(c, `M${-b.bu},${y - 14} Q0,${y + 4} ${b.wa},${y + 14}`, F, 5, 0.2); c.restore(); bow(c, b.wa - 6, 384, 9, F.c, 3.6, F); } },
    vest: { n: 'Waistcoat', d: { c: '#9a98a5', p: 'pin' }, draw(c, b, F) { const o = { n: 25, d: 306, s: b.sh - 12, g0: 3, g1: 4, y1: 404, shape: 'v', hem: 26 }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.5); seam(c, 'M0,308 V416', F); for (const y of [322, 344, 366, 388]) button(c, -4, y, dark(F.c, 0.55), 2.8); for (const s of [-1, 1]) { stroke(c, `M${s * 18},372 l${s * 18},-4`, F.l, 2); const l = P(`M${s * 25},${slope(b, 25) - 3} L${s * 38},${slope(b, 38)} Q${s * 30},284 ${s * 2},308 Q${s * 18},266 ${s * 25},${slope(b, 25) - 3}Z`); paint(c, l, F.f, F.l, 1.6); } } },
    jersey: { n: 'Team jersey', d: { c: '#263a6b', p: 'solid' }, sl: { len: 0.44, w0: 9, w1: 13, stripe: [0.8, 0.9] }, draw(c, b, F) { const o = { n: 25, d: 262, s: b.sh + 6, g0: 11, g1: 12, y1: 466, cut: 'box', shape: 'v' }, p = bodice(b, o), t = lum(F.c) > 0.6 ? '#cf2145' : MILK; paint(c, p, F.f, F.l); drape(c, b, F, p); band(c, b, o, cloth({ c: t }), 4.4); c.font = '400 66px Shrikhand, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = t; c.fillText('63', 0, 356); c.strokeStyle = alpha(F.l, 0.5); c.lineWidth = 1; c.strokeText('63', 0, 356); } },
    peplum: { n: 'Peplum', d: { c: '#3bb8bd', p: 'solid' }, draw(c, b, F) { ruffle(c, b, F, 382, b.hi + 11, 9, 44, 8); const o = { n: 38, d: 262, s: b.sh - 9, g0: 3, g1: 3, y1: 382 }, p = bodice(b, o); paint(c, p, F.f, F.l); drape(c, b, F, p, 0.5); belt(c, b, 380, dark(F.c, 0.2), 3, 6); } },
  },
  bottom: {
    jeans: { n: 'Jeans', m: 'denim', d: { c: '#5a7fb0', p: 'solid' }, draw(c, b, F) { const o = { y1: 768, kn: 21 * b.lm, an: 18 * b.lm }; paint(c, pants(b, o), F.f, F.l); fade(c, b, F, o); pantsForm(c, b, F, o); fly(c, b, F, 374, '#e2a54c'); } },
    flares: { n: 'Flares', d: { c: '#6a2a5f', p: 'solid' }, draw(c, b, F) { const o = { y1: 790, kn: 20 * b.lm, an: 44 * Math.sqrt(b.lm), flare: 1 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); fly(c, b, F); for (const s of [-1, 1]) for (const u of [-1, 0.2, 1.1]) crease(c, `M${s * 26 + u * 7},670 L${s * 44 + u * 26},788`, F, 8, 0.24); } },
    wide: { n: 'Wide legs', d: { c: '#c49a6a', p: 'solid' }, draw(c, b, F) { const o = { y0: 366, y1: 786, kn: 31 * b.lm, an: 37 * Math.sqrt(b.lm) }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); fly(c, b, F, 366); for (const s of [-1, 1]) { crease(c, `M${s * b.hi * 0.5},400 L${s * 38},782`, F, 5, 0.34); crease(c, `M${s * b.hi * 0.86},440 L${s * 62},782`, F, 9, 0.2); } } },
    shorts: { n: 'Shorts', m: 'denim', d: { c: '#fffaf7', p: 'solid' }, draw(c, b, F) { const o = { y1: 548, an: b.hi * 0.45 + 7 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); fly(c, b, F); } },
    mini: { n: 'Mini skirt', m: 'leather', d: { c: '#cf2145', p: 'solid' }, draw(c, b, F) { const o = { y1: 524, H: b.hi + 20 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 5, 0.16); seam(c, `M${-b.wa - 5},388 Q0,398 ${b.wa + 5},388`, F); hemLine(c, b, F, o); for (const s of [-1, 1]) for (const y of [408, 440, 472]) ball(c, s * 14, y, 3.4, '#e3b95a'); } },
    pleat: { n: 'Pleated skirt', d: { c: '#263a6b', p: 'check' }, draw(c, b, F) { const o = { y1: 566, H: b.hi + 38, zig: 13, full: 1 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 13, 0.34); belt(c, b, 376, F.c, 4, 12); } },
    pencil: { n: 'Pencil skirt', d: { c: '#29202b', p: 'solid' }, draw(c, b, F) { const o = { shape: 'pencil', y1: 628, H: b.hi - 8, y0: 366 }, p = skirt(b, o); paint(c, p, F.f, F.l); c.save(); c.clip(p); for (const [y, u] of [[452, 1], [470, -1], [500, 1]]) crease(c, `M${u * -b.hi},${y} Q0,${y + 14} ${u * b.hi * 0.6},${y - 4}`, F, 7, 0.24); for (const s of [-1, 1]) softLine(c, `M${s * b.hi * 0.45},440 L${s * b.hi * 0.42},620`, '#ffffff', 16, 0.18 * F.m.hi); softLine(c, 'M0,520 V632', SHADE, 13, 0.24); c.restore(); seam(c, `M14,632 L12,566 M${-b.wa - 3},382 Q0,392 ${b.wa + 3},382`, F); } },
    maxi: { n: 'Maxi skirt', d: { c: '#3bb8bd', p: 'daisy' }, draw(c, b, F) { const o = { y1: 756, H: b.hi + 62 }; paint(c, skirt(b, o), F.f, F.l); folds(c, b, F, o, 9); hemLine(c, b, F, o); belt(c, b, 376, F.c, 4, 11); } },
    cargo: { n: 'Cargo pants', d: { c: '#6d7550', p: 'solid' }, draw(c, b, F) { const o = { y1: 772, kn: 27 * b.lm, an: 21 * b.lm, g: 5, wave: 0.8 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); fly(c, b, F); for (const s of [-1, 1]) { c.save(); c.translate(s * (b.hi * 0.72 + 5), 560); pocket(c, -13, 0, 26, 42, F); const f = P('M-14,-3 h28 v13 l-14,4 l-14,-4Z'); paint(c, f, F.f, F.l, 1.6); ball(c, 0, 8, 2.2, '#8b8370'); c.restore(); } } },
    leggings: { n: 'Leather leggings', m: 'leather', d: { c: '#29202b', p: 'solid' }, draw(c, b, F) { const o = { y1: 766, kn: 17 * b.lm, an: 11 * b.lm, g: 1.6 }; c.save(); if (BOOTS) { c.beginPath(); c.rect(-300, 300, 600, BOOTS - 297); c.clip(); } paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); c.restore(); belt(c, b, 378, F.c, 2, 11); } },
    joggers: { n: 'Joggers', d: { c: '#9a98a5', p: 'solid' }, draw(c, b, F) { const o = { y1: 752, kn: 26 * b.lm, an: 17 * b.lm, g: 6 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, { ...o, raw: 1 }); belt(c, b, 377, F.c, 5, 13); for (const s of [-1, 1]) { stroke(c, `M${s * 4},384 q${s * 5},14 ${s * 3},30`, MILK, 2.4); const t = Math.max(24, 17 * b.lm + 2), k = P(`M${s * (t - 13)},746 h${s * 26} l${s * -2},20 h${s * -22}Z`); paint(c, k, F.f, F.l); c.save(); c.clip(k); c.fillStyle = texture('rib'); c.fill(k); c.restore(); softLine(c, `M${s * (b.hi + 2)},420 L${s * (b.hi * 0.62 + 21)},600`, SHADE, 4, 0.2); } } },
    bermuda: { n: 'Long shorts', d: { c: '#c49a6a', p: 'solid' }, draw(c, b, F) { const o = { y1: 612, an: b.hi * 0.36 + 17, y0: 368 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); fly(c, b, F, 368); for (const s of [-1, 1]) crease(c, `M${s * b.hi * 0.5},400 L${s * (b.hi * 0.36 + 9)},606`, F, 4, 0.36); } },
    tutu: { n: 'Tulle skirt', m: 'tulle', d: { c: '#ff8fb8', p: 'solid' }, draw(c, b, F) { for (const [y1, H, k] of [[604, b.hi + 74, 0.35], [590, b.hi + 68, 0], [560, b.hi + 60, 0.2]]) { const o = { y1, H, shape: 'ball', scallop: 13 }, T = cloth({ c: light(F.c, k) }, 'tulle'); c.globalAlpha = 0.72; paint(c, skirt(b, o), T.f, T.l); c.globalAlpha = 1; folds(c, b, T, o, 15, 0.18); } belt(c, b, 376, dark(F.c, 0.12), 4, 10); } },
    slit: { n: 'Slit skirt', m: 'satin', d: { c: '#1c7f5c', p: 'solid' }, draw(c, b, F) { const o = { y1: 742, H: b.hi + 22 }; group(c, g => { paint(g, skirt(b, o), F.f, F.l); folds(g, b, F, o, 6, 0.22); g.globalCompositeOperation = 'destination-out'; g.fill(P(`M22,478 C32,560 24,660 12,790 L${b.hi + 6},790 C${b.hi},680 54,560 22,478Z`)); }); belt(c, b, 376, F.c, 4, 9); } },
    tiered: { n: 'Tiered skirt', d: { c: '#fffaf7', p: 'roses' }, draw(c, b, F) { for (const [y1, d, n, k] of [[646, 50, 13, 14], [566, 32, 11, 11], [484, 17, 9, 8]]) { const o = { y1, H: b.hi + d, scallop: n }, p = skirt(b, o); c.save(); c.translate(0, 4); softLine(c, p, SHADE, 8, 0.2); c.restore(); paint(c, p, F.f, F.l); folds(c, b, F, o, k); } belt(c, b, 376, F.c, 4, 10); } },
    denims: { n: 'Denim skirt', m: 'denim', d: { c: '#5a7fb0', p: 'solid' }, draw(c, b, F) { const o = { y1: 540, H: b.hi + 7, hem: 9 }, p = skirt(b, o); paint(c, p, F.f, F.l); c.save(); c.clip(p); c.fillStyle = texture('twill'); c.fill(p); for (const s of [-1, 1]) glow(c, s * b.hi * 0.45, 478, 20, 44, '#ffffff', lum(F.c) < 0.25 ? 0.06 : 0.15); c.restore(); fly(c, b, F, 374, '#e2a54c'); seam(c, 'M0,484 V548', F, '#e2a54c'); if (FINE) { const q = new Path2D(); for (let i = 0; i < 60; i++) { const x = lerp(-o.H, o.H, i / 59); q.moveTo(x, 539 + 4.5 * (1 - (x / o.H) ** 2)); q.lineTo(x + (rnd(i) - 0.5) * 3, 546 + 4.5 * (1 - (x / o.H) ** 2) + rnd(i + 5) * 4); } stroke(c, q, light(F.c, 0.55), 0.9); } } },
    culotte: { n: 'Culottes', d: { c: '#ffd45e', p: 'solid' }, draw(c, b, F) { const o = { y0: 366, y1: 690, kn: 33 * b.lm, an: 40 * b.lm }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); for (const s of [-1, 1]) for (const u of [-0.5, 0.3, 1]) crease(c, `M${s * b.hi * (0.5 + u * 0.3)},410 L${s * (42 + u * 26)},688`, F, 9, 0.24); belt(c, b, 372, F.c, 4, 12); bow(c, 0, 380, 9, F.c, 2.6, F); } },
    bike: { n: 'Bike shorts', d: { c: '#29202b', p: 'solid' }, draw(c, b, F) { const o = { y1: 582, an: b.hi * 0.36 + 1, g: 1.4 }; paint(c, pants(b, o), F.f, F.l); pantsForm(c, b, F, o); belt(c, b, 376, F.c, 1.6, 12); } },
  },
  layer: {
    none: { n: 'No layer' },
    blazer: { n: 'Blazer', d: { c: '#ff8fb8', p: 'solid' }, sl: { len: 0.96, w0: 8, w1: 6 }, draw(c, b, F) { jacket(c, b, F, { y1: 482, lapel: 346, op: 20, g: 8, g1: 9 }); for (const s of [-1, 1]) { const f = P(`M${s * (b.bu - 16)},430 h${s * 26} v9 h${s * -26}Z`); softLine(c, f, SHADE, 4, 0.2); paint(c, f, F.f, F.l, 1.6); } button(c, -17, 360, dark(F.c, 0.5), 3.4); } },
    denim: { n: 'Denim jacket', m: 'denim', d: { c: '#5a7fb0', p: 'solid' }, sl: { len: 0.96, w0: 8, w1: 6, cuff: 3 }, draw(c, b, F) {
      jacket(c, b, F, { y1: 398, op: 18, g: 9, g1: 10 }); const T = '#e2a54c';
      for (const s of [-1, 1]) { seam(c, `M${s * 20},286 L${s * (b.bu + 8)},286 M${s * 28},310 L${s * 24},390 M${s * 48},310 L${s * 40},390`, F, T); for (const y of [262, 292, 322, 352, 382]) if (s > 0) ball(c, 22, y, 2.4, '#c98f4a'); const f = P(`M${s * 26},288 L${s * 48},288 L${s * 47},300 L${s * 37},307 L${s * 27},300Z`); softLine(c, f, SHADE, 4, 0.2); paint(c, f, F.f, F.l, 1.6); ball(c, s * 37, 300, 2.2, '#c98f4a'); const k = P(`M${s * (b.nk + 2)},216 L${s * (b.nk + 26)},234 L${s * (b.nk + 14)},262 L${s * 15},250Z`); softLine(c, k, SHADE, 5, 0.24); paint(c, k, F.f, F.l); }
    } },
    biker: { n: 'Biker jacket', m: 'leather', d: { c: '#29202b', p: 'solid' }, sl: { len: 0.96, w0: 7, w1: 5 }, draw(c, b, F) {
      jacket(c, b, F, { y1: 392, op: 17, g: 7, g1: 6 });
      for (const s of [-1, 1]) { const k = P(`M${s * (b.nk + 2)},216 L${s * (b.nk + 28)},238 L${s * (b.nk + 24)},284 L${s * 15},318Z`); c.save(); c.translate(0, 2); softLine(c, k, '#000', 6, 0.3); c.restore(); paint(c, k, F.f, F.l); metal(c, `M${s * 15.5},322 L${s * 17},396`, '#c9ccd6', 2.2); metal(c, `M${s * 34},352 L${s * (b.bu - 2)},334`, '#c9ccd6', 2); ball(c, s * (b.nk + 23), 245, 2.6, '#d5d8e2'); ball(c, s * (b.nk + 20), 276, 2.6, '#d5d8e2'); } belt(c, b, 391, F.c, 7, 9);
    } },
    coat: { n: 'Long coat', d: { c: '#c49a6a', p: 'solid' }, sl: { len: 0.98, w0: 10, w1: 8 }, draw(c, b, F) { jacket(c, b, F, { y1: 676, lapel: 340, op: 26, g: 10, g1: 26, cut: 'aline' }); for (const s of [-1, 1]) { seam(c, `M${s * (b.bu + 4)},440 l${s * 14},34`, F); softLine(c, `M${s * (b.bu + 4)},440 l${s * 14},34`, SHADE, 5, 0.3); button(c, s * 34, 380, dark(F.c, 0.5), 3.8); button(c, s * 35, 416, dark(F.c, 0.5), 3.8); } } },
    cardi: { n: 'Cardigan', m: 'knit', d: { c: '#a9d6a0', p: 'solid' }, sl: { len: 1, w0: 9, w1: 8, cuff: 4, rib: 1 }, draw(c, b, F) { jacket(c, b, F, { y1: 450, op: 24, g: 10, g1: 11 }); for (const s of [-1, 1]) { seam(c, `M${s * 27},300 L${s * 31},450`, F); for (const y of [340, 372, 404, 434]) button(c, s * 25, y, light(F.c, 0.55), 3); pocket(c, s > 0 ? 38 : -62, 404, 24, 28, F); } } },
    fur: { n: 'Faux fur', d: { c: '#ff8fb8', p: 'solid' }, arm(c, b, s, F) { const q = []; b.arms[s].forEach(([x, y], i) => { if (i < 29 && i % 1.5 < 1) q.push([x, y, 16.5 * Math.sqrt(b.lm)]); }); furry(c, q, F); }, draw(c, b, F) {
      const q = [], sd = sidePts(b, 440, 13, 16, 'box').map(([x, y]) => [y, x]); for (const s of [-1, 1]) for (let y = 236; y < 446; y += 11) { const e = y < 294 ? b.sh - 4 : key(sd, y) - 4; for (let x = y < 262 ? b.nk + 10 : 27; x <= e; x += 10) q.push([s * x + (rnd(x + y) - 0.5) * 5, Math.max(y, slope(b, x) + 4), 14]); } furry(c, q, F);
    } },
    bomber: { n: 'Bomber', m: 'satin', d: { c: '#1c7f5c', p: 'solid' }, sl: { len: 1, w0: 10, w1: 9, puff: 5, cuff: 4, rib: 1 }, draw(c, b, F) { ribbed(c, b, F, { y1: 410, op: 15, g: 11, g1: 11 }, dark(F.c, 0.3)); for (const s of [-1, 1]) metal(c, `M${s * 34},346 L${s * 42},378`, '#c9ccd6', 1.8); } },
    varsity: { n: 'Varsity', d: { c: '#cf2145', p: 'solid' }, slc: { c: '#fffaf7', p: 'solid' }, sl: { len: 1, w0: 9, w1: 8, puff: 3, cuff: 4, rib: 1 }, draw(c, b, F) { ribbed(c, b, F, { y1: 414, op: 15, g: 10, g1: 10 }, lum(F.c) > 0.6 ? '#263a6b' : MILK); for (const y of [276, 306, 336, 366, 396]) ball(c, 15, y, 2.6, '#f2ece4'); c.font = '400 34px Shrikhand, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = lum(F.c) > 0.6 ? '#263a6b' : MILK; c.fillText('C', b.bu - 18, 318); } },
    puffer: { n: 'Puffer', m: 'satin', d: { c: '#3f74d9', p: 'solid' }, arm(c, b, s, F) { const pts = b.arms[s].map(([x, y], i) => [x + s * 2 * Math.max(0, 1 - i / 5), y + 9 * Math.max(0, 1 - i / 5)]); for (let i = 0; i < 6; i++) paint(c, limb(pts.slice(i * 5, i * 5 + 6), t => key(b.armW, (i + t) / 6) + (i ? 7 : 4 + 3 * t) + 6 * Math.sin(Math.PI * t), true), F.f, F.l); }, draw(c, b, F) {
      for (let i = 4; i >= 0; i--) { const y0 = 246 + i * 36, y1 = y0 + 42; for (const s of [-1, 1]) { const w = y => (y < 290 ? b.sh + 3 : Math.max(hw(b, y), b.bu) + 14), p = P(`M${s * 13},${y0} L${s * (w(y0) - 5)},${y0} C${s * (w(y0) + 8)},${y0 + 6} ${s * (w(y1) + 8)},${y1 - 6} ${s * (w(y1) - 4)},${y1} Q${s * 40},${y1 + 7} ${s * 13},${y1 + 2}Z`); paint(c, p, F.f, F.l); c.save(); c.clip(p); softLine(c, `M${s * 16},${y0 + 14} Q${s * 40},${y0 + 10} ${s * w(y0)},${y0 + 14}`, '#ffffff', 11, 0.42); for (const u of [24, 38, 52]) crease(c, `M${s * u},${y0} l${s * 2},9`, F, 3.4, 0.3); c.restore(); } }
      for (const s of [-1, 1]) { const e = b.sh + 5, t = []; for (let i = 0; i <= 8; i++) { const x = lerp(b.nk - 2, b.sh, i / 8); t.push(`${s * x},${slope(b, x) - 5}`); } const p = P(`M${s * 13},240 L${t.join(' L')} C${s * (e + 7)},${slope(b, b.sh) - 1} ${s * (e + 12)},262 ${s * (e - 1)},270 Q${s * 40},277 ${s * 13},270Z`); paint(c, p, F.f, F.l); c.save(); c.clip(p); softLine(c, `M${s * 26},244 Q${s * 44},238 ${s * b.sh},250`, '#ffffff', 10, 0.4); for (const u of [24, 38, 52]) crease(c, `M${s * u},272 l${s * 1},-8`, F, 3.4, 0.3); c.restore(); } /* the padded shoulders */
      for (const s of [-1, 1]) paint(c, P(`M${s * 12},246 L${s * (b.nk + 2)},196 Q${s * (b.nk + 20)},202 ${s * (b.nk + 22)},232 L${s * 34},252Z`), F.f, F.l); metal(c, 'M12,246 L13,428', '#c9ccd6', 1.8);
    } },
    trench: { n: 'Trench coat', d: { c: '#d8b98c', p: 'solid' }, sl: { len: 0.98, w0: 9, w1: 8, cuff: 2 }, draw(c, b, F) {
      jacket(c, b, F, { y1: 646, lapel: 330, op: 10, g: 7, g1: 24, cut: 'aline' }); for (const s of [-1, 1]) { const f = P(`M${s * (b.nk + 14)},236 L${s * (b.sh + 2)},252 L${s * (b.bu + 4)},296 Q${s * 40},312 ${s * 32},288Z`); if (s < 0) { softLine(c, f, SHADE, 5, 0.22); paint(c, f, F.f, F.l, 1.6); } for (const y of [342, 408, 446]) button(c, s * 22, y, '#5b3a2c', 3.6); stroke(c, `M${s * (b.sh - 16)},236 L${s * (b.sh + 1)},247`, F.l, 6); stroke(c, `M${s * (b.sh - 16)},236 L${s * (b.sh + 1)},247`, F.c, 4.8); } belt(c, b, 379, F.c, 9, 11, 1);
    } },
    robe: { n: 'Silk robe', m: 'satin', d: { c: '#6a2a5f', p: 'roses' }, sl: { len: 0.78, w0: 9, w1: 17, bell: 14 }, draw(c, b, F) { jacket(c, b, F, { y1: 590, op: 12, g: 7, g1: 16, cut: 'aline' }); const t = lum(F.c) > 0.6 ? '#7e1d45' : light(F.c, 0.55); for (const s of [-1, 1]) { const l = P(`M${s * (b.nk + 3)},214 L${s * (b.nk + 14)},220 Q${s * 30},300 ${s * 22},592 L${s * 11},596 L${s * 9},330 Q${s * 10},270 ${s * (b.nk + 3)},214Z`); softLine(c, l, SHADE, 4, 0.2); paint(c, l, t, lineOf(t), 1.6); } belt(c, b, 379, t, 8, 10); bow(c, -12, 384, 9, t, 6); } },
    cape: { n: 'Cape', m: 'velvet', over: 1, d: { c: '#7c1029', p: 'solid' }, draw(c, b, F) {
      for (const s of [-1, 1]) { const p = P(`M${s * 9},232 L${s * (b.nk + 6)},218 C${s * (b.sh + 14)},228 ${s * (b.sh + 44)},340 ${s * (b.sh + 62)},566 Q${s * (b.sh + 6)},592 ${s * 34},572 C${s * 42},440 ${s * 30},300 ${s * 9},232Z`); paint(c, p, F.f, F.l); c.save(); c.clip(p); for (const u of [0.24, 0.48, 0.74]) crease(c, `M${s * lerp(b.nk + 6, b.sh, u)},236 C${s * lerp(34, b.sh + 34, u)},340 ${s * lerp(40, b.sh + 52, u)},460 ${s * lerp(36, b.sh + 62, u)},586`, F, 14, 0.4); c.restore(); }
      for (const s of [-1, 1]) paint(c, P(`M${s * 4},238 L${s * (b.nk + 2)},204 Q${s * (b.nk + 18)},212 ${s * (b.nk + 22)},238 L${s * 16},250Z`), F.f, F.l); metal(c, 'M-11,240 Q0,252 11,240', GOLD, 2); ball(c, -11, 239, 4.6, GOLD); ball(c, 11, 239, 4.6, GOLD);
    } },
    bolero: { n: 'Bolero', m: 'knit', d: { c: '#fffaf7', p: 'solid' }, sl: { len: 0.6, w0: 6, w1: 8, bell: 6 }, draw(c, b, F) { jacket(c, b, F, { y1: 326, op: 30, g: 6, g1: 4, noHem: 1 }); bow(c, 0, 268, 9, F.c, 2.4, F); } },
    gilet: { n: 'Gilet', m: 'satin', d: { c: '#ec5a3a', p: 'solid' }, draw(c, b, F) { jacket(c, b, F, { y1: 426, op: 15, g: 9, g1: 10 }); for (const s of [-1, 1]) { for (const y of [272, 304, 336, 368, 400]) crease(c, `M${s * 15},${y} Q${s * 40},${y + 5} ${s * (b.bu + 10)},${y - 2}`, F, 7, 0.4); paint(c, P(`M${s * 13},246 L${s * (b.nk + 2)},200 Q${s * (b.nk + 16)},204 ${s * (b.nk + 18)},230 L${s * 30},250Z`), F.f, F.l); } metal(c, 'M15,250 L15,430', '#c9ccd6', 1.8); } },
    rain: { n: 'Raincoat', m: 'leather', d: { c: '#ffd45e', p: 'solid' }, sl: { len: 0.98, w0: 11, w1: 11 }, draw(c, b, F) { jacket(c, b, F, { y1: 560, op: 9, g: 11, g1: 22, cut: 'aline' }); for (const y of [290, 340, 390, 440]) { stroke(c, `M-15,${y} h30`, '#6b5a3c', 3); for (const s of [-1, 1]) ball(c, s * 15, y, 3.2, '#efe3cf'); } for (const s of [-1, 1]) { pocket(c, s > 0 ? 28 : -58, 446, 30, 34, F); paint(c, P(`M${s * 8},244 L${s * (b.nk + 2)},206 C${s * (b.nk + 26)},214 ${s * (b.nk + 26)},244 ${s * 12},262Z`), F.f, F.l); } } },
  },
};
function rollNeck(c, b, F) { const n = b.nk + 3, p = P(`M${-n},200 Q0,212 ${n},200 Q${n + 4},216 ${n + 3},232 Q0,248 ${-n - 3},232 Q${-n - 4},216 ${-n},200Z`); c.save(); c.translate(0, 2.4); softLine(c, p, SHADE, 6, 0.3); c.restore(); paint(c, p, F.f, F.l); c.save(); c.clip(p); c.fillStyle = texture('rib'); c.fill(p); crease(c, `M${-n - 4},218 Q0,232 ${n + 4},218`, F, 5, 0.4); c.restore(); }
function corsetTop(c, b, F, y1) {
  const p = bodice(b, { strapless: 1, y1, g0: 2, g1: 2, hem: 26 }); paint(c, p, F.f, F.l); c.save(); c.clip(p);
  for (const s of [-1, 1]) for (const [a, z] of [[14, 10], [28, 20], [42, 31]]) { crease(c, `M${s * a * b.bu / 46},262 Q${s * z * b.wa / 34},350 ${s * z * b.hi / 46},${y1 + 20}`, F, 4, 0.3); seam(c, `M${s * a * b.bu / 46},262 Q${s * z * b.wa / 34},350 ${s * z * b.hi / 46},${y1 + 20}`, F); }
  c.restore(); for (let y = 290; y < y1; y += 17) metal(c, `M-4,${y} h8`, GOLD, 2.4); const w = hw(b, 294) + 2, t = light(F.c, 0.35);
  if (FINE) { const q = new Path2D(); for (let i = 0; i <= 22; i++) { const u = -1 + i / 11, x = u * (w - 3), y = 263.5 + (Math.abs(u) > 0.62 ? ((Math.abs(u) - 0.62) / 0.38) ** 1.6 * 19 : 0) + (Math.abs(u) < 0.3 ? (1 - Math.abs(u) / 0.3) * 10 : 0); q.moveTo(x + 2.6, y); q.arc(x, y, 2.6, 0, TAU); } c.fillStyle = t; c.fill(q); stroke(c, q, alpha(F.l, 0.4), 0.5); }
}
/* loose cloth: pulls from the underarm and gathers at the waist */
function drape(c, b, F, p, k = 1) {
  c.save(); c.clip(p); for (const s of [-1, 1]) { crease(c, `M${s * (b.bu + 4)},300 Q${s * (b.bu - 14)},306 ${s * (b.bu - 28)},298`, F, 5, 0.22 * k); crease(c, `M${s * (b.bu + 6)},354 Q${s * (b.wa - 8)},370 ${s * (b.wa - 24)},364`, F, 6, 0.22 * k); crease(c, `M${s * (b.bu + 6)},384 Q${s * (b.wa - 2)},398 ${s * (b.wa - 22)},396`, F, 6, 0.24 * k); crease(c, `M${s * (b.wa - 2)},416 Q${s * (b.wa - 12)},404 ${s * (b.wa - 10)},388`, F, 5, 0.16 * k); } c.restore();
}
function fade(c, b, F, o) { const a = lum(F.c) < 0.25 ? 0.08 : 0.24; c.save(); c.clip(pants(b, o)); for (const s of [-1, 1]) { glow(c, s * b.hi * 0.46, 540, 15, 70, '#ffffff', a); glow(c, s * 27, 624, 12, 22, '#ffffff', a * 0.6); for (let i = 0; i < 4; i++) softLine(c, `M${s * 12},${466 + i * 9} Q${s * 26},${460 + i * 9} ${s * 40},${452 + i * 10}`, '#ffffff', 3, a * 0.16); } c.restore(); }
function ribbed(c, b, F, o, trim) {
  jacket(c, b, F, { ...o, noHem: 1 }); const w = Math.max(hw(b, o.y1), b.bu) + o.g1; for (const s of [-1, 1]) { const h = P(`M${s * o.op},${o.y1 + 1} Q${s * w * 0.6},${o.y1 + 4} ${s * (w + 1)},${o.y1 - 4} L${s * (w - 5)},${o.y1 + 15} Q${s * w * 0.6},${o.y1 + 22} ${s * o.op},${o.y1 + 20}Z`), k = P(`M${s * 13},250 Q${s * (b.nk - 1)},236 ${s * (b.nk + 1)},210 L${s * (b.nk + 13)},218 Q${s * (b.nk + 10)},244 ${s * 17},264Z`); for (const q of [h, k]) { paint(c, q, trim, lineOf(trim)); if (FINE) { c.save(); c.clip(q); c.fillStyle = texture('rib'); c.fill(q); c.restore(); } } }
  metal(c, `M${o.op * 0.86},262 L${o.op},${o.y1 + 18}`, '#c9ccd6', 2);
}
function furry(c, pts, F) {
  const cols = [dark(F.c, 0.34), dark(F.c, 0.12), F.c, light(F.c, 0.3)], q = cols.map(() => new Path2D()), n = FINE ? 34 : 13;
  c.fillStyle = dark(F.c, 0.2); pts.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r * 0.92, 0, TAU); c.fill(); });
  pts.forEach(([x, y, r], k) => { for (let i = 0; i < n; i++) { const v = k * 37 + i * 11, a = rnd(v) * TAU, d = Math.sqrt(rnd(v + 1)) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, z = 1.2 + (rnd(v + 2) - 0.5) * 1.5 + Math.cos(a) * -0.5, l = 6 + rnd(v + 3) * 5, p = q[i % 4]; p.moveTo(px, py); p.quadraticCurveTo(px + Math.cos(z) * l * 0.6, py + Math.sin(z) * l * 0.5, px + Math.cos(z + 0.4) * l, py + Math.sin(z + 0.4) * l); } });
  q.forEach((p, i) => stroke(c, p, alpha(cols[i], 0.85), [1.7, 1.5, 1.4, 1][i]));
}

/* light and shadow of the body underneath, laid over whatever is worn */
function form(c, b, F, kind) {
  if (TOON) { /* only a hint of the body: one soft line under the chest */
    if (kind !== 'bottom' && b.bust) for (const s of [-1, 1]) { const x = s * b.bu * 0.46; crease(c, `M${x - 15},304 Q${x},312 ${x + 15},303`, F, 2.6, 0.17); }
    if (F.m.see) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = grad(c, 0, 505, 0, 560, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.26)']]); c.fillRect(-260, 505, 520, 330); c.restore(); } return;
  }
  const m = LIT ? { ...F.m, hi: F.m.hi * 0.5 } : F.m, w = b.sh + 24; /* the lamp brings its own highlights */
  if (m.tex) { c.fillStyle = texture(m.tex); c.fillRect(-240, 190, 480, 640); }
  c.fillStyle = grad(c, -w, 0, w, 0, [[0, alpha('#ffffff', 0.13 * m.hi)], [0.36, alpha('#ffffff', 0.05 * m.hi)], [0.56, alpha(SHADE, 0)], [1, alpha(SHADE, 0.24 * m.lo)]]); c.fillRect(-260, 190, 520, 640);
  if (kind !== 'bottom') {
    for (const s of [-1, 1]) {
      const q = []; for (let y = 288; y <= 440; y += 8) q.push([s * (hw(b, y) + 2), y]); softLine(c, poly(q, false), SHADE, 22, 0.17 * m.lo);
      if (b.bust) { const x = s * b.bu * 0.46; glow(c, x + 2, 306, 25, 11, SHADE, (LIT ? 0.12 : 0.34) * b.bust * m.lo, s * -0.12); glow(c, x - 3, 280, 19, 16, '#ffffff', (0.17 * m.hi + (m.sheen || 0) * 0.3) * b.bust); }
      else { softLine(c, `M${s * 8},308 Q${s * 28},316 ${s * 46},300`, SHADE, 13, 0.08 * m.lo); glow(c, s * 26 - 4, 282, 26, 16, '#ffffff', 0.13 * m.hi); }
    }
    if (b.bust) glow(c, 0, 290, 9, 22, SHADE, 0.07 * b.bust * m.lo);
    if (m.sheen) { const d = `M${-b.bu * 0.42},318 C${-b.wa * 0.56},346 ${-b.wa * 0.5},376 ${-b.hi * 0.5},430`; softLine(c, d, '#ffffff', 15, m.sheen * 0.42); if (m.sharp) softLine(c, d, '#ffffff', 4, m.sheen * 0.6); }
  }
  if (m.rim) { glow(c, 0, 380, 60, 220, '#120410', 0.16); }
  if (m.see) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = grad(c, 0, 505, 0, 560, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.26)']]); c.fillRect(-260, 505, 520, 330); c.restore(); }
}
function wear(c, b, kind, p) {
  const g = WARDROBE[kind][p.id], F = cloth(p, g.m); if (!g.draw) return;
  MAT = F.m; group(c, q => { g.draw(q, b, F); onTop(q); form(q, b, F, kind); }, 6, 0.45); MAT = MATS.cotton;
}
let BOOTS = 0; /* where tall boots start: tight leggings tuck into them */
function drawClothes(c, look, b) { BOOTS = SHOES[look.shoes.id].shaft || 0;
  const O = look.outfit;
  if (O.full) { wear(c, b, 'full', O.full); return; }
  if (WARDROBE.top[O.top.id].tuck) { wear(c, b, 'top', O.top); wear(c, b, 'bottom', O.bottom); } else { wear(c, b, 'bottom', O.bottom); wear(c, b, 'top', O.top); }
}

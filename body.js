'use strict';
/* The person: body, skin, hands, face and makeup. */

/* ---------- bodies ---------- */
const PIVOT = 215, NECK = 203, BS = 1.3;           /* bodies are drawn 1.3 times the head's scale, from the neck down */
const FLOOR = NECK + (806 - PIVOT) * BS;
const inBody = (c, fn) => { c.save(); c.translate(0, NECK); c.scale(BS, BS); c.translate(0, -PIVOT); fn(c); c.restore(); };
const bodyY = y => NECK + (y - PIVOT) * BS;

const BODIES = {
  a: { sh: 65, bu: 48, wa: 34, hi: 55, lm: 0.94, nk: 15.5, bust: 0.9 },
  b: { sh: 72, bu: 60, wa: 49, hi: 71, lm: 1.14, nk: 17.5, bust: 1.15 },
  c: { sh: 84, bu: 62, wa: 51, hi: 54, lm: 1.2, nk: 22, bust: 0 },
  d: { sh: 71, bu: 50, wa: 41, hi: 50, lm: 1, nk: 17.5, bust: 0.35 },
};
for (const b of Object.values(BODIES)) {
  b.side = [[250, b.sh - 6], [292, b.bu + 1], [318, b.bu - 1], [366, b.wa], [386, b.wa + 1.6], [410, lerp(b.wa, b.hi, 0.42)], [438, lerp(b.wa, b.hi, 0.8)], [464, lerp(b.wa, b.hi, 0.97)], [484, b.hi], [500, b.hi - 0.4]];
  b.legC = [[460, b.hi * 0.5], [620, b.hi * 0.36 + 6], [772, 24]];
  b.legW = [[460, b.hi * 0.5], [540, b.hi * 0.41], [606, 16.5 * b.lm], [630, 15.4 * b.lm], [668, 17.4 * b.lm], [728, 11.5 * b.lm], [764, 8.4 * Math.sqrt(b.lm)], [780, 8.8 * Math.sqrt(b.lm)]];
  b.armW = [[0, 13.6 * b.lm], [0.1, 14.3 * b.lm], [0.22, 12.4 * b.lm], [0.42, 10 * b.lm], [0.5, 9.3 * b.lm], [0.6, 10 * b.lm], [0.72, 9 * b.lm], [0.9, 6.5 * b.lm], [1, 6 * b.lm]];
  b.arms = { '-1': arm([[-(b.sh - 13), 256], [-(b.sh + 3), 286], [-(b.sh + 15), 346], [-(b.sh + 24), 436]]), 1: arm([[b.sh - 13, 256], [b.sh + 8, 286], [b.sh + 35, 340], [b.wa + 15, 391]]) };
}
const bodyMemo = new Map();
/* some clients differ a little from their body type */
function bodyOf(cl) {
  if (cl.bust == null) return BODIES[cl.body];
  if (!bodyMemo.has(cl)) bodyMemo.set(cl, { ...BODIES[cl.body], bust: cl.bust });
  return bodyMemo.get(cl);
}
const hw = (b, y) => key(b.side, y);
const slope = (b, x) => { const t = clamp((Math.abs(x) - b.nk) / (b.sh - b.nk), 0, 1); return 225 + 13 * Math.pow(t, 0.8) + 9 * Math.pow(t, 6); };

function arm(pts) {
  for (let k = 0; k < 4; k++) {
    const q = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      q.push([lerp(a[0], b[0], 0.2), lerp(a[1], b[1], 0.2)], [lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)]);
    }
    q.push(pts[pts.length - 1]);
    pts = q;
  }
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = [];
  for (let k = 0; k <= 30; k++) {
    const d = (L[L.length - 1] * k) / 30;
    let i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    out.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]);
  }
  return out;
}
function legPath(b, s, y0, y1, grow = () => 0) {
  const o = [], i = [];
  for (let y = y0; ; y = Math.min(y1, y + 6)) {
    const cx = key(b.legC, y), w = key(b.legW, y) + grow(y);
    o.push([s * (cx + w), y]); i.push([s * Math.max(0.5, cx - w), y]);
    if (y >= y1) break;
  }
  return poly(o.concat(i.reverse()));
}

/* ---------- skin ---------- */
const skinMemo = new Map();
function tones(base) {
  if (!skinMemo.has(base)) {
    const L = lum(base), pale = L > 0.58;
    skinMemo.set(base, { base, pale, sh: mix(base, pale ? '#8a3524' : '#1b0605', pale ? 0.58 : 0.64), hi: mix(base, pale ? '#fff4e6' : '#ffdcb8', pale ? 0.72 : 0.42), flush: mix(base, '#d93b3f', pale ? 0.42 : 0.3), deep: mix(base, '#2a0a0c', 0.78) });
  }
  return skinMemo.get(base);
}
const skinOf = cl => tones(cl.skin);
/* fill skin, round it off at the edges, and light it from the upper left */
function flesh(c, p, K, w = 14, line = 0.75) {
  c.fillStyle = K.base; c.fill(p); c.save(); c.clip(p);
  c.translate(-1.6, -1); softLine(c, p, K.sh, w, 0.5); c.translate(3.6, 2.4); softLine(c, p, K.hi, w * 0.5, 0.42);
  c.restore(); if (line) stroke(c, p, alpha(K.sh, line), 0.7);
}

/* ---------- hands and nails ---------- */
const NAILS = { none: { n: 'Bare' }, short: { n: 'Short' }, round: { n: 'Almond' }, square: { n: 'Square' }, coffin: { n: 'Coffin' }, stiletto: { n: 'Stiletto' } };
const NAILART = { plain: { n: 'Plain' }, french: { n: 'French tip' }, glitter: { n: 'Glitter' }, chrome: { n: 'Chrome' }, ombre: { n: 'Ombré' }, dots: { n: 'Dots' }, hearts: { n: 'Hearts' } };
function nail(c, x, y, a, w, K, N, i) {
  c.save(); c.translate(x, y); c.rotate(a);
  const on = N && N.s !== 'none', L = on ? { short: 1.6, round: 5.2, square: 4.2, coffin: 7.4, stiletto: 8.6 }[N.s] : 0.5, q = w * 0.7;
  const tip = !on || N.s === 'short' ? `Q${L + 1.6},${-q} ${L + 1.6},0 Q${L + 1.6},${q}` : { round: `Q${L * 0.7},${-q} ${L + 1.4},0 Q${L * 0.7},${q}`, square: `L${L + 0.8},${-q} L${L + 0.8},${q} L`, coffin: `L${L + 1},${-q * 0.62} L${L + 1},${q * 0.62} L`, stiletto: `Q${L * 0.45},${-q * 0.9} ${L + 1.6},0 Q${L * 0.45},${q * 0.9}` }[N.s];
  const p = P(`M-3.6,0 Q-3.8,${-q} -1.4,${-q} L0,${-q} ${tip} 0,${q} L-1.4,${q} Q-3.8,${q} -3.6,0Z`), col = on ? N.c : mix(K.base, '#ffd9d2', 0.5);
  c.fillStyle = col; c.fill(p);
  if (on) {
    c.save(); c.clip(p);
    if (N.a === 'french') { c.fillStyle = mix(K.base, '#ffd9d2', 0.6); c.fill(p); c.fillStyle = N.c; c.beginPath(); c.arc(-3.2, 0, L * 0.55 + 2.6, 0, TAU); c.rect(20, -9, -40, 18); c.fill('evenodd'); }
    if (N.a === 'ombre') { c.fillStyle = grad(c, -3, 0, L, 0, [[0, light(N.c, 0.75)], [1, N.c]]); c.fill(p); }
    if (N.a === 'chrome') { c.fillStyle = grad(c, 0, -q, 0, q, [[0, dark(N.c, 0.3)], [0.3, light(N.c, 0.85)], [0.55, N.c], [0.8, light(N.c, 0.5)], [1, dark(N.c, 0.4)]]); c.fill(p); }
    if (N.a === 'glitter') for (let k = 0; k < 16; k++) dot(c, -3 + rnd(k + i * 9) * (L + 4), (rnd(k * 3 + i) - 0.5) * 2 * q, 0.24 + rnd(k) * 0.3, k % 2 ? '#fff' : light(N.c, 0.6));
    if (N.a === 'dots') for (const [u, v] of [[-1.6, 0], [L * 0.3, -q * 0.45], [L * 0.5, q * 0.4]]) dot(c, u, v, 0.42, lum(N.c) > 0.6 ? '#c1122f' : '#fffaf7');
    if (N.a === 'hearts') { c.fillStyle = lum(N.c) > 0.6 ? '#c1122f' : '#fffaf7'; c.translate(L * 0.2, 0); c.rotate(-Math.PI / 2); c.fill(heart(0, 0, 1.1)); }
    c.restore(); softLine(c, `M-2.4,${-q * 0.4} L${L * 0.7},${-q * 0.35}`, '#ffffff', 0.9, 0.85);
  }
  stroke(c, p, alpha(on ? dark(col, 0.5) : K.sh, 0.5), 0.35); c.restore();
}
function hand(c, cl, look, b, s) {
  const X = look.extras.wrist, glove = X && WRISTS[X.id] && WRISTS[X.id].glove, K = glove ? { ...tones(X.c), sh: dark(X.c, 0.6), hi: light(X.c, 0.6) } : skinOf(cl);
  const e = b.arms[s][30], z = b.arms[s][26], a = Math.atan2(e[1] - z[1], e[0] - z[0]), k = 0.96 * Math.sqrt(b.lm), N = glove ? null : look.nails, kind = (b.hands && b.hands[s]) || (s > 0 ? 'rest' : 'down'), hip = kind === 'rest', up = b.raised && b.raised[s];
  /* a raised hand shows its palm, so the thumb is on the other side */
  c.save(); c.translate(e[0], e[1]); c.rotate(a); const g_ = up ? k * 1.12 : k; c.scale(g_, (s > 0 ? -g_ : g_) * (up ? -1 : 1));
  const finger = (x, y, an, len, w, curl, i) => {
    const q = [[x, y]]; let t = an;
    for (const f of [0.22, 0.24, 0.2, 0.18, 0.16]) { const [u, v] = q[q.length - 1]; q.push([u + Math.cos(t) * len * f, v + Math.sin(t) * len * f]); t += curl; }
    const p = limb(q, v => w * (1 - 0.24 * v), true), tip = () => { const [u, v] = q[q.length - 1]; nail(c, u + Math.cos(t) * w * 0.35, v + Math.sin(t) * w * 0.35, t - curl, w * 0.86, K, N, i); };
    if (up && !glove && N && N.s !== 'none') tip(); flesh(c, p, K, w * 1.6);
    if (FINE) for (const j of [2, 4]) { const [u, v] = q[j]; softLine(c, `M${u - 0.4},${v - w * 0.5} q1,${w * 0.5} 0,${w}`, K.sh, 1.2, 0.4); }
    if (!glove && !up) tip();
  };
  /* a finger folded in on the palm */
  const fold = (y, x0, x1, w) => { const p = limb([[x0, y], [lerp(x0, x1, 0.5), y + 0.3], [x1, y + 0.8]], () => w, true); softLine(c, p, K.sh, 2.4, 0.4); flesh(c, p, K, w * 1.5); };
  if (kind === 'down') finger(5, -6.4, -0.52, 25, 3.5, 0.15, 0); if (kind === 'open') finger(5, -6.4, -0.98, 24, 3.6, 0.1, 0); if (kind === 'thumb') finger(10, -5, -1.02, 23, 4, -0.07, 0);
  const T = kind === 'open' ? [[20.5, 7.4, 0.36, 19, 2.6], [22.5, 3.2, 0.13, 24.5, 3], [23, -1.6, -0.05, 26.5, 3.2], [21.5, -6.2, -0.25, 24, 3.1]] : kind === 'peace' ? [[23, -1, 0.2, 27, 3.2], [21.5, -6.2, -0.19, 25, 3.1]] : kind === 'thumb' ? [] : hip ? [[20.5, 7.2, -0.18, 18, 2.7], [22.5, 3, -0.3, 23, 3.1], [23, -1.6, -0.4, 25, 3.3], [21.5, -6.2, -0.52, 23, 3.3]] : [[20.5, 7, 0.1, 19, 2.6], [22.5, 2.9, 0.05, 24, 3], [23, -1.7, 0, 26, 3.2], [21.5, -6.2, -0.03, 23, 3.1]];
  T.forEach(([x, y, an, len, w], i) => finger(x, y, an, len, w, kind === 'open' || kind === 'peace' ? (i - 1.5) * -0.012 : hip ? -0.03 : 0.045, kind === 'peace' ? i + 3 : i + 1));
  const hb = Math.min(7, (key(b.armW, 1) + (glove ? 0.8 : 0)) / g_), palm = P(`M-6,${-hb} C2,${-hb - 0.8} 9,-10.4 19,-10.2 C25,-9.8 27,-6 27,-2 C27.4,4 26,8.4 21,9.8 C13,10.8 4,${hb + 1} -6,${hb}Z`);
  /* the palm melts into the fingers and the wrist: only its two long sides have an edge */
  c.fillStyle = grad(c, 21, 0, 27.5, 0, [[0, K.base], [1, alpha(K.base, 0)]]); c.fill(palm);
  const lo = `M-8,${hb} L-6,${hb} C4,${hb + 1} 13,10.8 21,9.8`, rim = `M-8,${-hb} L-6,${-hb} C2,${-hb - 0.8} 9,-10.4 19,-10.2 C21,-10.1 23,-9.4 24,-8.4`;
  c.save(); c.clip(palm); softLine(c, lo, K.sh, 8, 0.5); softLine(c, rim, K.sh, 4, 0.22); softLine(c, 'M-6,-3 C4,-4 12,-5.4 21,-5', K.hi, 5, 0.42); for (const y of [-4, 0.6, 5]) softLine(c, `M9,${y * 0.62} Q16,${y * 0.9} 23,${y}`, K.sh, 1.5, 0.14); c.restore();
  stroke(c, lo, alpha(K.sh, 0.6), 0.6); stroke(c, rim, alpha(K.sh, 0.5), 0.6);
  glow(c, 8, 0, 14, 7, K.hi, 0.25);
  if (up && kind !== 'thumb') { glow(c, 9, -4.4, 6.5, 4.2, K.hi, 0.35); softLine(c, 'M7,-8 C12,-4 13,1 10,6', K.sh, 1.5, 0.3); softLine(c, 'M13,-6 C18,-3 21,1 22,6', K.sh, 1.2, 0.22); softLine(c, 'M12,2 C16,2 20,-1 23,-5', K.sh, 1.1, 0.2); }
  if (kind === 'peace') { fold(7.2, 25, 14.5, 3); fold(2.6, 26.5, 14, 3.3); const p = limb([[6, -7], [11, -3.4], [16.5, 0.6], [20.5, 4]], v => 3.7 * (1 - 0.2 * v), true); softLine(c, p, K.sh, 3, 0.45); flesh(c, p, K, 5.6); }
  if (kind === 'thumb') { [[-5.6, 3.5], [-0.6, 3.5], [4.2, 3.3], [8.4, 2.9]].forEach(([y, w]) => fold(y, 26.5, 12.5, w)); }
  if (FINE && !up) for (const [x, y] of [[23, -6.2], [25, -1.8], [24.4, 2.8], [22, 6.8]]) { glow(c, x, y, 3.4, 2.6, K.sh, 0.28); glow(c, x - 1.6, y - 0.6, 2, 1.6, K.hi, 0.4); }
  /* the wrist runs into the hand */
  c.globalCompositeOperation = 'destination-in'; c.fillStyle = grad(c, -5, 0, 5, 0, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); c.fillRect(-60, -80, 160, 160);
  c.restore();
}

/* ---------- arms, torso, legs ---------- */
function sleevesOf(look) {
  const O = look.outfit, out = [], coat = O.layer && WARDROBE.layer[O.layer.id], snug = coat && (coat.arm || (coat.sl && coat.sl.len > 0.8));
  /* sleeves under a jacket lie flat, so they do not stick out around it */
  const put = (k, p) => { let g = WARDROBE[k][p.id]; if (snug && k !== 'layer' && g.sl) g = { ...g, sl: { ...g.sl, w0: Math.min(g.sl.w0 ?? 4, 1.6), w1: Math.min(g.sl.w1 ?? 4, 1.6), puff: 0, bell: 0 } }; if (g.sl || g.arm) out.push([g, cloth(g.slc || p, g.m), p]); };
  if (O.full) put('full', O.full); else put('top', O.top);
  if (O.layer && WARDROBE.layer[O.layer.id].draw) put('layer', O.layer);
  return out;
}
function drawArm(c, cl, look, b, s) {
  const K = skinOf(cl), pts = b.arms[s], X = look.extras.wrist, W = X && WRISTS[X.id];
  group(c, g => {
    /* the arm goes on a little under the palm, so no end of it shows at the wrist */
    const e = pts[30], z = pts[27], d = Math.hypot(e[0] - z[0], e[1] - z[1]), on = k => [e[0] + (e[0] - z[0]) / d * k, e[1] + (e[1] - z[1]) / d * k], p = limb([...pts, on(6), on(12)], t => key(b.armW, Math.min(1, t * 32 / 30))); flesh(g, p, K, 15, 0.3); onTop(g);
    softLine(g, poly(pts.map(([x, y]) => [x - 2, y]), false), K.hi, 8, 0.4);
    const [ex, ey] = pts[15]; glow(g, ex + s * 4, ey, 8, 7, K.sh, s > 0 ? 0.3 : 0.16); glow(g, pts[3][0] + s * 1, pts[3][1] - 2, 9, 15, K.hi, 0.26); if (cl.bust === 0 || b.bust === 0) glow(g, pts[7][0] + s * 5, pts[7][1], 6, 17, K.sh, 0.22);
  });
  if (W && W.glove) { const F = cloth(X, 'satin'); MAT = F.m; const q = pts.slice(Math.round(30 * W.glove)); group(c, g => { paint(g, limb(q, t => key(b.armW, lerp(W.glove, 1, t)) + 0.8), F.f, F.l); }, 2); }
  sleevesOf(look).forEach(([g, F]) => { MAT = F.m; group(c, q => { if (g.arm) g.arm(q, b, s, F); else sleeve(q, b, s, g.sl, F); }, 5, 0.45); });
  MAT = MATS.cotton;
}
/* keep only what is past the elbow, with a soft start */
function fromElbow(c, pts) {
  const g = sheet(c.canvas.width, c.canvas.height); g.setTransform(c.getTransform()); g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 64;
  for (let i = 0; i < 9; i++) { g.beginPath(); pts.slice(15 + i).forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); const e = pts[30], z = pts[27]; g.lineTo(e[0] + (e[0] - z[0]) * 3, e[1] + (e[1] - z[1]) * 3); g.stroke(); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(g.canvas, 0, 0); c.restore(); giveBack(g);
}
/* forearms and hands go down again on top of the clothes, so a hand really rests on the hip */
function drawForearms(c, cl, look, b) {
  const over = look.outfit.layer && WARDROBE.layer[look.outfit.layer.id].over, X = look.extras.wrist, W = X && WRISTS[X.id];
  for (const s of [-1, 1]) {
    if (b.hands && b.hands[s] === 'hide') continue;
    if (b.raised && b.raised[s]) { group(c, q => { drawArm(q, cl, look, b, s); fromElbow(q, b.arms[s]); }, 6, 0.4); }
    else if (!over) { group(c, q => { q.save(); drawArm(q, cl, look, b, s); q.globalCompositeOperation = 'destination-in'; q.fillStyle = grad(q, 0, 338, 0, 366, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); q.fillRect(-3000, -3000, 6000, 6000); q.restore(); }, 6, 0.4); }
    if (over && s > 0) continue;
    group(c, q => hand(q, cl, look, b, s), 4, 0.42);
    if (W && W.draw) { const e = b.arms[s][29], z = b.arms[s][25]; c.save(); c.translate(e[0], e[1]); c.rotate(Math.atan2(e[1] - z[1], e[0] - z[0])); c.scale(1, s > 0 ? -1 : 1); W.draw(c, cloth(X), 6.6 * b.lm, s); c.restore(); }
  }
}
/* the top of the arm runs into the chest without a seam */
function joint(c, b, s, K) {
  const g = sheet(c.canvas.width, c.canvas.height), x = s * (b.sh + 1), y = 254, r = 33 * b.lm; g.setTransform(c.getTransform());
  flesh(g, limb(b.arms[s].slice(0, 11), t => key(b.armW, t / 3)), K, 15, 0); g.globalCompositeOperation = 'destination-in';
  g.fillStyle = halo(g, x, y, r, [[0, '#000'], [0.45, '#000'], [1, 'rgba(0,0,0,0)']]); g.fillRect(-400, 100, 800, 500);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g.canvas, 0, 0); c.restore(); giveBack(g);
}
function drawTorso(c, cl, b, look) {
  const K = skinOf(cl), n = b.nk, p = new Path2D(), side = [];
  for (let y = 292; y <= 500; y += 6) side.push([hw(b, y), y]);
  const top = []; for (let i = 0; i <= 8; i++) { const x = lerp(n + 12, b.sh - 1, i / 8); top.push([x, slope(b, x) + 2 + (i / 8) ** 6 * 5]); }
  p.moveTo(-n, 172); p.lineTo(-n, 204); p.bezierCurveTo(-n, 218, -n - 3, 226, -n - 12, top[0][1]); top.forEach(([x, y]) => p.lineTo(-x, y));
  side.forEach(([x, y]) => p.lineTo(-x, y)); side.reverse().forEach(([x, y]) => p.lineTo(x, y));
  top.reverse().forEach(([x, y]) => p.lineTo(x, y)); p.bezierCurveTo(n + 3, 226, n, 218, n, 204); p.lineTo(n, 172); p.closePath();
  group(c, g => {
    flesh(g, p, K, 18, 0.22);
    if (!sleevesOf(look).length) for (const s of [-1, 1]) joint(g, b, s, K);
    onTop(g);
    /* shadow of the chin on the neck, neck muscles, collar bones */
    glow(g, 2, 199, n * 2, 25, K.sh, 0.95); glow(g, 3, 196, n * 1.5, 18, K.deep, 0.4);
    softLine(g, `M${n - 3},196 Q${n - 6},224 5,242`, K.sh, 7, 0.2); softLine(g, `M${-n + 3},196 Q${-n + 6},224 -5,242`, K.sh, 7, 0.14); softLine(g, `M${-n + 7},204 Q${-n + 9},224 -9,238`, K.hi, 6, 0.12);
    for (const s of [-1, 1]) { softLine(g, `M${s * (n + 30)},240 C${s * (n + 16)},237 ${s * 16},241 ${s * 6},247`, K.sh, 7, 0.26); softLine(g, `M${s * (n + 30)},236.5 C${s * (n + 16)},233.5 ${s * 17},237 ${s * 7},243`, K.hi, 5.6, 0.26); glow(g, s * (b.sh - 12), 243, 15, 11, K.hi, s < 0 ? 0.3 : 0.2); }
    glow(g, 0, 246, 6, 5, K.sh, 0.4); glow(g, -14, 262, 24, 14, K.hi, 0.25);
    softLine(g, 'M0,334 V396', K.sh, 5, 0.16); glow(g, 0, 404, 2.2, 3.2, K.deep, 0.6); for (const s of [-1, 1]) softLine(g, `M${s * (b.wa - 5)},366 Q${s * (b.wa * 0.5)},420 ${s * 12},470`, K.sh, 8, 0.12);
  });
}
/* foot at 0,0 = ankle, toe to +x, seen a little from the front */
const FOOT = 'M-9,-7 L-11.5,17 C-14,29 -8,34 0,34 L40,34.5 C51,34.5 51,27 43,23 C30,17 14,11 9.4,-7Z';
const FOOTUP = 'M-9,-7 L-13,12 C-14,22 -8,26 0,30 C12,40 22,55 34,55 L50,55.5 C56,53 52,46 44,43 C30,36 14,18 9.4,-7Z';
const FOOTMID = 'M-9,-7 L-13,10 C-14,18.5 -8,22 0,25.2 C12,33.6 22,46.2 34,46.2 L50,46.6 C56,44.5 52,38.6 44,36 C30,30 14,15 9.4,-7Z';
const ankle = (c, s, fn) => { c.save(); c.translate(s * 24, 772); c.scale(s, 1); c.transform(0.88, 0.115, 0, 1, 0, 0); fn(c); c.restore(); };
const SOCKS = {
  none: { n: 'Bare legs' }, ankle: { n: 'Ankle socks', y: 738 }, knee: { n: 'Knee socks', y: 636 }, tights: { n: 'Tights', y: 455, sheer: 0.86 },
  thigh: { n: 'Thigh highs', y: 556, sheer: 0.9 }, fishnet: { n: 'Fishnets', y: 455, net: 1 }, frilly: { n: 'Frilly socks', y: 734, frill: 1 }, sport: { n: 'Sport socks', y: 690, bands: 1 }, warmers: { n: 'Leg warmers', y: 652, warm: 1 },
};
function drawLegs(c, cl, look, b) {
  const K = skinOf(cl), sk = SOCKS[look.socks.id], sh = SHOES[look.shoes.id], F = cloth(look.shoes, sh.m || 'leather'), S = cloth({ c: look.socks.c, p: 'solid' }, sk.warm ? 'knit' : 'cotton'), foot = sh.foot && P(sh.foot);
  group(c, g => {
    for (const s of [-1, 1]) {
      flesh(g, legPath(b, s, 455, 782), K, 19); if (foot) ankle(g, s, q => { flesh(q, foot, K, 9); if (sh.foot !== FOOTMID) toes(q, sh.foot === FOOTUP, K, look.nails); });
    }
    onTop(g);
    for (const s of [-1, 1]) {
      const X = y => s * key(b.legC, y), ln = (y0, y1, dx) => { const q = []; for (let y = y0; y <= y1; y += 8) q.push([X(y) + dx, y]); return poly(q, false); };
      softLine(g, ln(470, 600, -5), K.hi, 13, 0.36); softLine(g, ln(646, 756, -3), K.hi, 5, 0.5); softLine(g, ln(640, 700, s * 9), K.sh, 9, 0.2);
      glow(g, X(618) - 2, 614, 11, 11, K.hi, 0.32); glow(g, X(632), 633, 14, 7, K.sh, 0.26); glow(g, X(604), 599, 14, 5, K.sh, 0.16);
      softLine(g, `M${X(462) - s * 24},470 L${X(560) - s * 15},580`, K.sh, 13, 0.32);
    }
  });
  if (sk.y) group(c, g => {
    MAT = S.m;
    for (const s of [-1, 1]) {
      if (sk.net) {
        g.save(); const p = legPath(b, s, sk.y, 780); g.beginPath(); g.clip(p); g.strokeStyle = look.socks.c; g.lineWidth = 0.9;
        for (let y = 430; y < 830; y += 9) { g.beginPath(); g.moveTo(s * 24 - 60, y); g.lineTo(s * 24 + 60, y + 78); g.moveTo(s * 24 + 60, y); g.lineTo(s * 24 - 60, y + 78); g.stroke(); }
        g.restore(); if (foot) ankle(g, s, q => { q.save(); q.clip(foot); q.strokeStyle = look.socks.c; q.lineWidth = 0.9; for (let x = -40; x < 70; x += 8) { q.beginPath(); q.moveTo(x, -10); q.lineTo(x + 46, 60); q.moveTo(x + 46, -10); q.lineTo(x, 60); q.stroke(); } q.restore(); });
        softLine(g, p, look.socks.c, 5, 0.6); continue;
      }
      if (sk.warm) { const q = legPath(b, s, sk.y, 776, y => 5 + 2.2 * Math.sin(y / 5.4)); paint(g, q, S.f, S.l); g.save(); g.clip(q); g.fillStyle = texture('rib'); g.fill(q); for (let y = sk.y + 14; y < 770; y += 15) crease(g, `M${s * 24 - 30},${y + 3} Q${s * 26},${y + 8} ${s * 24 + 34},${y - 2}`, S, 7, 0.26); g.restore(); continue; }
      g.globalAlpha = sk.sheer || 1;
      paint(g, legPath(b, s, sk.y, 780, () => 0.9), S.f, S.l); if (foot) ankle(g, s, q => paint(q, foot, S.f, S.l));
      g.globalAlpha = 1;
      if (!sk.sheer || sk.y > 500) { paint(g, legPath(b, s, sk.y - 4, sk.y + 9, () => 2), S.f, S.l, 1.6); if (FINE) for (let k = -4; k <= 4; k++) stroke(g, `M${s * key(b.legC, sk.y) + k * key(b.legW, sk.y) * 0.24},${sk.y - 3} v11`, alpha(SHADE, 0.16), 0.8); }
      if (sk.bands) for (const y of [698, 707]) { g.save(); g.clip(legPath(b, s, sk.y, 780, () => 1)); stroke(g, `M${s * 24 - 30},${y} H${s * 24 + 30}`, lum(look.socks.c) > 0.6 ? '#cf2145' : '#fffaf7', 3.4); g.restore(); }
      if (sk.frill) for (let k = 0; k < 7; k++) { const x = s * 24 + (k - 3) * 4.4; paint(g, P(`M${x - 4},731 h8 l2,10 q-6,5 -12,0Z`), S.f, S.l, 1.5); }
    }
    MAT = MATS.cotton;
  }, 2.5, 0.35);
  /* shoes */
  MAT = F.m; EDGE = 10;
  for (const s of [-1, 1]) group(c, g => {
    if (sh.under) ankle(g, s, q => sh.under(q, F));
    if (sh.shaft) { if (sh.boot) ankle(g, s, q => paint(q, P(bootFoot(sh.boot)), F.f, F.l)); const up = legPath(b, s, sh.shaft, 779, y => (sh.wide ? sh.wide(y) : 3.6)); paint(g, up, F.f, F.l); ankle(g, s, q => { q.fillStyle = F.f; q.fill(P('M-10.5,-6 L-11,14 L16,14 L10.5,-6Z')); }); }
    ankle(g, s, q => sh.draw(q, F, s));
    if (sh.leg) sh.leg(g, F, b, s);
    onTop(g); const m = F.m.hi;
    ankle(g, s, q => { const up = sh.foot === FOOTUP; glow(q, up ? 40 : 34, up ? 46 : 24, 11, 4.6, '#ffffff', 0.34 * m, 0.4); glow(q, -9, 14, 5, 12, '#ffffff', 0.2 * m); });
    if (sh.shaft) { const q = []; for (let y = sh.shaft + 10; y < 768; y += 8) q.push([s * key(b.legC, y) - 5, y]); if (q.length > 2) softLine(g, poly(q, false), '#ffffff', 7, 0.26 * m); }
  }, 3, 0.45);
  MAT = MATS.cotton; EDGE = 17;
}
function toes(c, up, K, N) {
  const T = up ? [[50, 51.4, 3.4], [45.4, 52.6, 2.8], [41.6, 53.4, 2.5], [38, 54, 2.2]] : [[47, 29.6, 3.6], [42.4, 31.2, 2.9], [38.4, 32.2, 2.6], [34.8, 33, 2.2]];
  T.reverse().forEach(([x, y, r]) => { const p = new Path2D(); p.ellipse(x, y, r * 1.25, r, 0.2, 0, TAU); c.fillStyle = K.base; c.fill(p); stroke(c, p, alpha(K.sh, 0.7), 0.7); oval(c, x + r * 0.4, y - r * 0.15, r * 0.55, r * 0.5, 0.2, N && N.s !== 'none' ? N.c : mix(K.base, '#ffe3dc', 0.5)); });
}

/* ---------- makeup choices ---------- */
const LINER = { none: { n: 'None' }, thin: { n: 'Soft line' }, wing: { n: 'Winged' }, mod: { n: 'Mod crease' }, double: { n: 'Double wing' }, cat: { n: 'Big cat eye' }, smudge: { n: 'Smudged' }, lower: { n: 'All around' }, float: { n: 'Floating' }, graphic: { n: 'Graphic' } };
const LASH = { none: { n: 'Bare' }, natural: { n: 'Natural' }, full: { n: 'Full' }, doll: { n: 'Doll' }, wispy: { n: 'Wispy' }, cat: { n: 'Cat flick' }, mega: { n: 'Mega' } };
const SHADOW = { soft: { n: 'Soft wash' }, smoky: { n: 'Smoky' }, bold: { n: 'Bold block' }, glitter: { n: 'Glitter' }, cut: { n: 'Cut crease' }, halo: { n: 'Halo' }, sunset: { n: 'Sunset' }, under: { n: 'All around' }, foil: { n: 'Foil' } };
const BLUSH = { apple: { n: 'Rosy cheeks' }, swept: { n: 'Swept up' }, sun: { n: 'Sun-kissed' }, drape: { n: 'Draped' }, under: { n: 'Under eyes' }, doll: { n: 'Doll dots' } };
const FACE = { none: { n: 'Nothing' }, freckles: { n: 'Freckles' }, spot: { n: 'Beauty mark' }, gems: { n: 'Face gems' }, hearts: { n: 'Hearts' }, stars: { n: 'Stars' }, daisy: { n: 'Daisies' }, pearls: { n: 'Pearl eyes' }, glitter: { n: 'Glitter tears' }, leaf: { n: 'Gold leaf' }, fly: { n: 'Butterfly' }, bolt: { n: 'Rock bolt' }, snow: { n: 'Snowflakes' }, rainbow: { n: 'Rainbow' } };
const BEARD = { none: { n: 'Clean shaven' }, stubble: { n: 'Stubble' }, tache: { n: 'Mustache' }, goatee: { n: 'Goatee' }, full: { n: 'Full beard' }, handle: { n: 'Handlebar' }, vandyke: { n: 'Van Dyke' }, strap: { n: 'Chin strap' }, chops: { n: 'Mutton chops' }, long: { n: 'Long beard' }, soul: { n: 'Soul patch' } };
const BROWS = { natural: { n: 'Natural' }, arch: { n: 'High arch' }, bold: { n: 'Bold' }, thin: { n: 'Pencil thin' }, straight: { n: 'Straight' }, feather: { n: 'Feathered' }, slit: { n: 'Brow slit' } };
const GLOW = { none: { n: 'Bare skin' }, dewy: { n: 'Dewy' }, glass: { n: 'Glass skin' }, bronze: { n: 'Bronzed' }, sculpt: { n: 'Sculpted' }, gold: { n: 'Gold glow' } };
const LIPFIN = { gloss: { n: 'Glossy' }, satin: { n: 'Satin' }, matte: { n: 'Matte' }, shimmer: { n: 'Shimmer' }, ombre: { n: 'Ombré' }, lined: { n: 'Lined' } };

const EX = 20.6, EY = 130;
const headShape = cl => P(cl.jaw === 'sq'
  ? 'M0,48 C-31,48 -47.5,70 -47.5,104 C-47.5,126 -46.5,144 -43,157 C-39,171 -23,191.5 0,191.5 C23,191.5 39,171 43,157 C46.5,144 47.5,126 47.5,104 C47.5,70 31,48 0,48Z'
  : 'M0,48 C-31,48 -47,70 -47,104 C-47,123 -45.5,138 -41.5,150 C-36,166 -17,190.5 0,190.5 C17,190.5 36,166 41.5,150 C45.5,138 47,123 47,104 C47,70 31,48 0,48Z');
const BEARDS = {
  full: 'M-47.5,122 C-49,164 -37,190 -20,198 C-8,203 8,203 20,198 C37,190 49,164 47.5,122 C44,144 36,155 23,158.6 C14,157.4 8,158 0,161.2 C-8,158 -14,157.4 -23,158.6 C-36,155 -44,144 -47.5,122Z',
  long: 'M-47.5,122 C-50,170 -38,212 -18,236 C-8,246 8,246 18,236 C38,212 50,170 47.5,122 C44,144 36,155 23,158.6 C14,157.4 8,158 0,161.2 C-8,158 -14,157.4 -23,158.6 C-36,155 -44,144 -47.5,122Z',
  goatee: 'M-20,169 C-22,157 -10,157.4 0,160.6 C10,157.4 22,157 20,169 C22,186 14,200 0,200 C-14,200 -22,186 -20,169Z',
  tache: 'M0,161 C6,156.6 16,157.6 23,167 C16,168 8,168 0,165.4 C-8,168 -16,168 -23,167 C-16,157.6 -6,156.6 0,161Z',
  handle: 'M0,161 C7,156 17,158 23,165 C27,169 32,168 33,161 C37,168 32,175 25,173 C16,171 8,169 0,165.4 C-8,169 -16,171 -25,173 C-32,175 -37,168 -33,161 C-32,168 -27,169 -23,165 C-17,158 -7,156 0,161Z',
  vandyke: 'M0,161 C6,156.6 16,157.6 23,167 C16,168 8,168 0,165.4 C-8,168 -16,168 -23,167 C-16,157.6 -6,156.6 0,161Z M-10,180.5 C-4,178.6 4,178.6 10,180.5 C11,192 6,207 0,212 C-6,207 -11,192 -10,180.5Z',
  strap: 'M-47.5,120 C-49,162 -38,186 -20,194.5 C-8,200 8,200 20,194.5 C38,186 49,162 47.5,120 L42.5,122 C43,154 33,176 17,183.5 C7,187.5 -7,187.5 -17,183.5 C-33,176 -43,154 -42.5,122Z',
  chops: 'M-47.5,118 C-49,152 -43,172 -30,181 C-24,176 -21,166 -21,160 C-32,158 -41,146 -42.5,120Z M47.5,118 C49,152 43,172 30,181 C24,176 21,166 21,160 C32,158 41,146 42.5,120Z',
  soul: 'M-4,179.4 C-2,178.6 2,178.6 4,179.4 C4.4,184 2,189 0,190.4 C-2,189 -4.4,184 -4,179.4Z',
};
function drawBeard(c, cl, look, head) {
  if (!look.beard || look.beard === 'none') return;
  const bc = look.beardC || cl.brow, K = skinOf(cl), stub = look.beard === 'stubble', p = P(BEARDS[stub ? 'full' : look.beard]);
  if (stub) { /* a soft shadow with fine short hairs in it */
    c.save(); c.clip(head); soft(c, p, mix(bc, K.sh, 0.35), 0.4, 3.4); const D = new Path2D(), E = new Path2D(), m = FINE ? 2600 : 260;
    for (let i = 0; i < m; i++) {
      const x = (rnd(i) - 0.5) * 98, y = 120 + rnd(i + 3700) * 74, u = Math.abs(x), top_ = u > 23 ? 158 - (u - 23) * 1.25 : u < 21 && y < 164 ? 155.5 : 170;
      if (y < top_ + rnd(i + 91) * 7 || (u < 19 && y > 163 && y < 180) || (u < 3 && y < 162)) continue;
      const a = Math.PI / 2 - x * 0.014 + (rnd(i + 5) - 0.5) * 0.9, l = 0.8 + rnd(i + 17) * 0.7, q = i % 3 ? D : E; q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    stroke(c, D, alpha(dark(bc, 0.35), 0.42), 0.42); stroke(c, E, alpha(bc, 0.5), 0.42); c.restore(); return;
  }
  soft(c, p, bc, 0.85, 1.6); c.save(); c.clip(p);
  const n = FINE ? 620 : 160, ink = [dark(bc, 0.35), bc, light(bc, 0.25)], q = [new Path2D(), new Path2D(), new Path2D()];
  for (let i = 0; i < n; i++) { const x = (rnd(i) - 0.5) * 100, y = 118 + rnd(i + 700) * (look.beard === 'long' ? 128 : 92), l = 4 + rnd(i + 31) * 5, a = Math.PI / 2 - x * 0.012 + (rnd(i + 5) - 0.5) * 0.8; if (Math.abs(x) < 17 && y > 164 && y < 179) continue; const t = q[i % 3]; t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); }
  q.forEach((t, i) => stroke(c, t, alpha(ink[i], 0.62), 0.9)); c.restore();
  if (FINE) { c.save(); onTop(c); glow(c, -8, 186, 22, 9, light(bc, 0.5), 0.14); c.restore(); }
}

/* ---------- the head: everything that does not move ---------- */
function drawHead(c, cl, look) {
  const K = skinOf(cl), m = look.makeup, f = cl.f || {}, head = headShape(cl), man = cl.jaw === 'sq', pale = K.pale;
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1); const e = P('M45,122 C49,115 57,117 56.5,128 C56,139 52,148 47,149 C44,149 44,140 44,134Z'); flesh(c, e, K, 6);
    softLine(c, 'M48,122 C53,119 54.5,127 53,134 C52,140 50,143 47.5,144', K.sh, 2.6, 0.7); softLine(c, 'M47.5,130 q3,3 0.6,8', K.sh, 3, 0.55); c.restore();
  }
  c.fillStyle = K.base; c.fill(head);
  c.save(); c.clip(head);
  c.fillStyle = halo(c, -9, 116, 92, [[0, alpha(K.hi, 0.4)], [0.36, alpha(K.hi, 0)], [0.56, alpha(K.sh, 0)], [1, alpha(K.sh, 0.72)]]); c.fillRect(-70, 30, 140, 180);
  softLine(c, head, K.sh, 24, 0.3);
  glow(c, -5, 82, 28, 17, K.hi, 0.36);
  for (const s of [-1, 1]) {
    glow(c, s * 36, 162, 13, 19, K.sh, s < 0 ? 0.24 : 0.34, s * 0.5); glow(c, s * 27, 151, 19, 14, K.flush, 0.3);
    glow(c, s * (EX - 1), EY - 8, 17, 9, K.sh, 0.32); glow(c, s * 9, EY - 6, 6, 12, K.sh, 0.32); glow(c, s * 31, 143, 12, 5, K.hi, 0.42, s * -0.5); glow(c, s * 26, EY - 13, 11, 3.6, K.hi, 0.4);
    glow(c, s * EX, EY + 10, 13, 4.4, K.sh, 0.16);
  }
  /* nose */
  const nw = f.nose || (man ? 1.12 : 1);
  softLine(c, `M${7.4 * nw},118 C${5 * nw},130 ${5 * nw},141 ${8.6 * nw},151`, K.sh, 6, 0.3); softLine(c, `M${-7 * nw},118 C${-5 * nw},130 ${-5 * nw},141 ${-8.4 * nw},151`, K.sh, 5, 0.15);
  softLine(c, 'M-0.6,117 L-0.4,146', K.hi, 4.4, 0.5); glow(c, -0.8, 151, 4.8, 4, K.hi, 0.75); glow(c, 0, 153, 8 * nw, 6, K.flush, 0.24);
  glow(c, 1, 160.4, 9 * nw, 3.8, K.sh, 0.62);
  for (const s of [-1, 1]) {
    softLine(c, `M${s * 7 * nw},150 C${s * 10.6 * nw},151 ${s * 10.6 * nw},157.4 ${s * 6.6 * nw},158`, K.sh, 2.4, 0.62);
    const n = new Path2D(); n.ellipse(s * 4 * nw, 157.6, 2.6 * nw, 1.15, s * -0.28, 0, TAU); c.fillStyle = alpha(K.deep, 0.72); c.fill(n);
    softLine(c, `M${s * 2},160.6 L${s * 2.6},164.4`, K.sh, 1.8, 0.22);
  }
  softLine(c, 'M-4.4,158.6 Q0,160.8 4.4,158.6', K.sh, 1.6, 0.5);
  /* chin and the shadow under the mouth */
  glow(c, 0, 181.4, 10, 2.8, K.sh, 0.44); glow(c, -1, 186, 9, 3.4, K.hi, 0.34);
  if (cl.age) {
    for (const s of [-1, 1]) { softLine(c, `M${s * 10.6},156 C${s * 16},160 ${s * 19},167 ${s * 19.6},174`, K.sh, 2.2, 0.42); for (const [a, b] of [[-2, 3], [2, 1], [5, -1.4]]) softLine(c, `M${s * 34},${EY + a} l${s * 6.4},${-b}`, K.sh, 1.2, 0.34); softLine(c, `M${s * 12},${EY + 9} Q${s * 20},${EY + 14} ${s * 29},${EY + 8.6}`, K.sh, 1.6, 0.34); }
    for (const y of [86, 93]) softLine(c, `M-22,${y + 1} Q0,${y - 3} 22,${y + 1}`, K.sh, 1.6, 0.2);
  }
  /* skin finish */
  const g = m.glow || 'none', shine = (a, col) => { for (const s of [-1, 1]) { glow(c, s * 32, 142, 13, 4.6, col, a, s * -0.55); glow(c, s * 25, EY - 14, 9, 2.6, col, a * 0.7); } softLine(c, 'M-0.8,122 L-0.4,147', col, 3, a * 0.8); glow(c, -0.8, 151, 3.4, 2.8, col, a); glow(c, 0, 163.6, 3.4, 1.4, col, a * 0.8); };
  if (g === 'dewy') shine(0.5, '#fff6ec');
  if (g === 'glass') { shine(0.85, '#ffffff'); glow(c, -10, 80, 22, 10, '#ffffff', 0.4); glow(c, 0, 186, 7, 2.6, '#ffffff', 0.4); }
  if (g === 'gold') shine(0.8, '#ffdf8f');
  if (g === 'bronze') { for (const s of [-1, 1]) { glow(c, s * 35, 153, 20, 10, '#a4521f', 0.5, s * -0.55); glow(c, s * 32, 78, 17, 16, '#a4521f', 0.42); } glow(c, 0, 150, 13, 5, '#a4521f', 0.24); shine(0.34, '#ffe2ae'); }
  if (g === 'sculpt') { for (const s of [-1, 1]) { softLine(c, `M${s * 45},146 L${s * 24},161`, K.deep, 8, 0.34); softLine(c, `M${s * 6.4},122 L${s * 6.8},147`, K.deep, 3, 0.26); softLine(c, `M${s * 40},162 Q${s * 30},182 ${s * 12},189`, K.deep, 7, 0.24); } shine(0.55, '#fff3e2'); }
  /* blush */
  if (m.blush.c) {
    const bc = mix(m.blush.c, K.sh, K.pale ? 0.12 : 0.3), B = (x, y, rx, ry, rot, a) => glow(c, x, y, rx, ry, bc, a * 0.9, rot), k = m.blush.s;
    for (const s of [-1, 1]) {
      if (k === 'apple') B(s * 27, 151, 19, 14, 0, 0.62);
      if (k === 'swept') { B(s * 32, 147, 24, 10, s * -0.62, 0.7); }
      if (k === 'sun') B(s * 24, 148, 20, 9, 0, 0.55);
      if (k === 'drape') { B(s * 34, 143, 24, 11, s * -0.8, 0.72); B(s * 39, 122, 12, 15, 0, 0.55); }
      if (k === 'under') B(s * 23, 143, 18, 7.6, s * 0.1, 0.62);
      if (k === 'doll') soft(c, (() => { const p = new Path2D(); p.arc(s * 27, 153, 8, 0, TAU); return p; })(), m.blush.c, 0.6, 1.6);
    }
    if (k === 'sun') { B(0, 146, 17, 6, 0, 0.5); }
  }
  if (m.face === 'freckles') for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; dot(c, s * (3 + rnd(i) * 33), 141 + rnd(i + 40) * 15, 0.5 + rnd(i + 9) * 0.75, alpha(mix(cl.skin, '#7a3a18', 0.62), 0.3 + rnd(i + 3) * 0.4)); }
  c.restore();
  stroke(c, head, alpha(K.sh, 0.5), 0.8);
  drawBeard(c, cl, look, head);
  for (const s of [-1, 1]) { c.save(); c.translate(s * EX, EY); c.scale(s, 1); eyeshadow(c, m, K); const mv = (MOODS[look.mood] || {}).brow; if (mv) c.translate(0, mv[s < 0 ? 0 : 1]); brow(c, cl, m, man, s); c.restore(); }
  sparkle(c, m.face);
}
function eyeshadow(c, m, K) {
  if (!m.shadow.c) return;
  const col = m.shadow.c, two = m.shadow.c2 || light(col, 0.55), k = m.shadow.s;
  const lid = 'M-12.5,2 C-10,-10 4,-14.6 15.6,-5.6 L11.8,-1.6 C4,-8.6 -7,-7 -12.5,2Z', big = 'M-14,2 C-13,-14 6,-19 20.6,-8.6 C18,-3 14,-1 11.8,-1.6 C4,-8.6 -7,-7 -14,2Z';
  const spark = (p, n, col2) => { c.save(); c.clip(P(p)); for (let i = 0; i < n; i++) dot(c, -15 + rnd(i) * 37, -17 + rnd(i + 50) * 20, 0.24 + rnd(i + 8) * 0.52, i % 3 ? '#ffffff' : light(col2, 0.55)); c.restore(); };
  if (k === 'soft') { soft(c, big, col, 0.55, 2.4); soft(c, lid, col, 0.4, 1.4); }
  if (k === 'smoky') { soft(c, big, dark(col, 0.3), 0.75, 2.6); soft(c, lid, dark(col, 0.5), 0.6, 1.2); soft(c, 'M-10,4 C-4,8.6 6,7.4 14,-1 C12,7 2,11 -10,4Z', dark(col, 0.35), 0.55, 1.4); }
  if (k === 'bold') { soft(c, 'M-14.5,1 C-14,-18 10,-22 25,-13 L12.4,-2 C4,-8.8 -7,-7 -14.5,1Z', col, 0.95, 0.6); }
  if (k === 'glitter') { soft(c, big, col, 0.7, 1.8); spark(big, FINE ? 90 : 30, col); }
  if (k === 'cut') { soft(c, big, dark(col, 0.25), 0.8, 1.8); soft(c, 'M-12.4,1.4 C-9,-9.4 3,-12 12.6,-4.4 L11.8,-1.6 C4,-8.4 -7,-7 -12.4,1.4Z', two, 1, 0.35); stroke(c, 'M-12,-0.6 C-8,-10.2 4,-12.6 14.4,-4.8', alpha(dark(col, 0.45), 0.8), 0.7); }
  if (k === 'halo') { soft(c, big, col, 0.8, 2); glow(c, 0, -8.6, 7, 4, two, 0.95); spark('M-6,-6 C-4,-12 5,-12 7,-6Z', 16, two); }
  if (k === 'sunset') { c.save(); c.clip(P('M-18,6 V-24 H28 V-2 L11.8,-1.6 C4,-8.6 -7,-7 -12.5,2Z')); soft(c, big, col, 0.9, 2); glow(c, -8, -4, 12, 9, two, 0.9); glow(c, 15, -8, 11, 8, dark(col, 0.25), 0.7); c.restore(); }
  if (k === 'under') { soft(c, big, col, 0.7, 2); soft(c, lid, col, 0.5, 1); soft(c, 'M-12,3 C-5,8.4 6,7.4 15,-2 C14,8 2,12.4 -12,3Z', two, 0.85, 1.2); }
  if (k === 'foil') { soft(c, big, col, 0.85, 1); c.save(); c.clip(P(lid)); softLine(c, 'M-9,-5 C-3,-10.6 5,-10.6 11,-5.4', '#ffffff', 4, 0.85); c.restore(); spark(lid, 22, col); }
}
function brow(c, cl, m, man, s) {
  const B = m.brow || { s: 'natural' }, col = B.c || cl.brow, k = B.s;
  const T = { natural: 2.2, arch: 2, bold: 3.3, thin: 0.95, straight: 2.4, feather: 2.7, slit: 2.5 }[k] * (man ? 1.22 : 1), up = { arch: 3.4, straight: -3.2, thin: 1.6 }[k] || 0, lo = man ? 1.6 : 0;
  const Q = [[-12.4, -13.4 + lo], [-4, -18.4 + lo - up * 0.5], [6.4, -20.8 + lo - up * 1.2], [17.4, -13.4 + lo - (k === 'straight' ? 1.6 : 0)]], at = t => { const u = 1 - t; return [0, 1].map(j => u * u * u * Q[0][j] + 3 * u * u * t * Q[1][j] + 3 * u * t * t * Q[2][j] + t * t * t * Q[3][j]); };
  const w = t => T * (t < 0.1 ? 0.55 + t * 4 : t < 0.55 ? 0.95 + (0.55 - t) * 0.1 : 0.95 - (t - 0.55) * 1.85), pts = []; for (let i = 0; i <= 14; i++) pts.push(at(i / 14));
  const cut = k === 'slit' && s > 0;
  if (cut) { c.save(); const h = new Path2D(); h.rect(-30, -40, 80, 60); h.addPath(poly([[9.6, -30], [11.2, -30], [12, -8], [10.4, -8]])); c.clip(h, 'evenodd'); }
  soft(c, limb(pts, w), col, k === 'feather' ? 0.45 : k === 'thin' ? 0.9 : 0.62, 0.55);
  const n = FINE ? (k === 'thin' ? 24 : 58) : 14, h = new Path2D(), h2 = new Path2D();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y] = at(t), r = w(t), v = (rnd(i * 5 + 2) - 0.35) * r * 1.3, a = lerp(-1.35, 0.42, Math.pow(t, 0.7)) - (k === 'feather' ? 0.45 * (1 - t) : 0), l = (k === 'feather' ? 5.2 : 3.6) * (T > 1 ? 1 : 0.5); const q = i % 3 ? h : h2; q.moveTo(x, y + v); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + v + Math.sin(a) * l * 0.6, x + Math.cos(a + 0.35) * l, y + v + Math.sin(a + 0.35) * l * 0.8); }
  stroke(c, h, alpha(dark(col, 0.25), 0.75), 0.55); stroke(c, h2, alpha(light(col, 0.15), 0.6), 0.5);
  if (cut) c.restore();
}
function sparkle(c, k) {
  if (k === 'spot') { ball(c, 17.6, 163.4, 1.15, '#3a1a18', 0.2); }
  if (k === 'gems') for (const s of [-1, 1]) [[31, 143, 2.2, '#ff9fd0'], [25.4, 145.4, 1.7, '#a7e2ff'], [36, 139, 1.7, '#a7e2ff'], [21, 146, 1.2, '#ffffff'], [39.6, 134.4, 1.2, '#ffffff']].forEach(([x, y, r, f]) => { glow(c, s * x + 0.5, y + 1, r * 1.8, r * 1.6, SHADE, 0.35); gem(c, s * x, y, r, f); });
  if (k === 'pearls') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i / 8, x = lerp(-10, 17, t), y = -10.6 - 4.4 * Math.sin(t * 2.6) + t * 4, r = 0.9 + 0.55 * Math.sin(t * Math.PI); glow(c, s * (EX + x) + 0.3, EY + y + 0.7, r * 1.9, r * 1.6, SHADE, 0.3); ball(c, s * (EX + x), EY + y, r, '#f7ece6'); }
  if (k === 'glitter') for (const s of [-1, 1]) for (let i = 0; i < 70; i++) { const t = Math.pow(rnd(i + 3), 1.4), x = EX + (rnd(i) - 0.5) * (20 - t * 12), y = EY + 6.4 + t * 27; dot(c, s * x, y, 0.3 + rnd(i + 90) * 0.66, ['#ffffff', '#ffe4f1', '#f7a8d0', '#cfe8ff'][i % 4]); }
  if (k === 'leaf') for (const [x, y, r, a] of [[-33, 141, 4, 0.4], [-28, 146, 2.8, 1], [-38, 135, 2.4, 2], [31, 146, 3.4, 0.9], [36, 139, 2.6, 2.2], [26, 149, 1.7, 0.1], [-23, 149, 1.6, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); const p = poly([[-r, -r * 0.3], [-r * 0.2, -r], [r, -r * 0.5], [r * 0.6, r * 0.6], [-r * 0.4, r * 0.8]]); c.fillStyle = grad(c, -r, -r, r, r, [[0, '#fff2bd'], [0.4, '#e2ad3b'], [0.6, '#fbe39a'], [1, '#a8741d']]); c.fill(p); c.restore(); }
  if (k === 'hearts') for (const s of [-1, 1]) { soft(c, heart(s * 30, 150.6, 5.2), SHADE, 0.3, 1); const h = heart(s * 30, 150, 5.2); c.fillStyle = grad(c, 0, 145, 0, 155, [[0, '#ff6f95'], [1, '#d41b4b']]); c.fill(h); softLine(c, `M${s * 30 - 3},147.6 q0.6,-1.4 2,-1.2`, '#ffffff', 1.4, 0.9); }
  if (k === 'stars') for (const [x, y, r] of [[-31, 147, 4.6], [-23, 151.6, 2.8], [31, 147, 4.6], [23, 151.6, 2.8], [38, 140, 2], [-38, 140, 2]]) { soft(c, star(x + 0.4, y + 0.8, r), SHADE, 0.3, 0.8); c.fillStyle = grad(c, x - r, y - r, x + r, y + r, [[0, '#fff0b8'], [0.5, '#f3bf3c'], [1, '#b57a14']]); c.fill(star(x, y, r)); }
  if (k === 'daisy') for (const s of [-1, 1]) flower(c, s * 31, 149, 5.4, '#fffaf4', '#f6b62c', 8);
  if (k === 'fly') for (const s of [-1, 1]) { c.save(); c.translate(s * 33, 141); c.scale(s, 1); c.rotate(-0.35); for (const [d, f] of [['M0,0 C3,-10 14,-12 15,-5 C15,1 6,3 0,0Z', '#5aa7f0'], ['M0,0 C6,2 12,6 9,10 C5,12 1,6 0,0Z', '#8f7bf0'], ['M0,0 C-2,-8 -9,-10 -10,-5 C-10,0 -4,2 0,0Z', '#5aa7f0'], ['M0,0 C-4,2 -8,5 -6,8 C-3,9 0,5 0,0Z', '#8f7bf0']]) { c.fillStyle = halo(c, 0, 0, 16, [[0, light(f, 0.75)], [0.6, f], [1, dark(f, 0.7)]]); c.fill(P(d)); stroke(c, d, alpha('#1a1440', 0.85), 0.7); } stroke(c, 'M0,-3 L0.6,5', '#1a1440', 1.3); c.restore(); }
  if (k === 'bolt') { const p = P('M12,84 L36,96 L27,112 L39,118 L26,158 L25,136 L14,130 L23,112 L8,106Z'); c.fillStyle = grad(c, 8, 84, 39, 158, [[0, '#ff5a4a'], [1, '#c4123c']]); c.globalAlpha = 0.9; c.fill(p); c.globalAlpha = 1; stroke(c, p, '#2f55c8', 1.8); softLine(c, 'M14,88 L32,97 L24,111', '#ffffff', 2, 0.5); }
  if (k === 'snow') for (const [x, y, r] of [[-31, 146, 5], [32, 146, 5], [-22, 152, 2.6], [39, 137, 2.6], [-39, 138, 2.4], [24, 153, 2.2]]) { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, u = Math.cos(a), v = Math.sin(a); stroke(c, `M${x},${y} L${x + u * r},${y + v * r} M${x + u * r * 0.6 - v * r * 0.24},${y + v * r * 0.6 + u * r * 0.24} L${x + u * r * 0.42},${y + v * r * 0.42} L${x + u * r * 0.6 + v * r * 0.24},${y + v * r * 0.6 - u * r * 0.24}`, '#ffffff', r * 0.17); } glow(c, x, y, r * 1.4, r * 1.4, '#bfe6ff', 0.4); }
  if (k === 'rainbow') ['#ef4d5a', '#f7933c', '#f9d648', '#58b868', '#3f86dd', '#8a5fd0'].forEach((f, i) => { c.globalAlpha = 0.86; for (const s of [-1, 1]) stroke(c, `M${s * 42},${137 + i * 2.3} Q${s * 30},${141 + i * 2.5} ${s * 17},${143 + i * 2.2}`, f, 2.3); c.globalAlpha = 1; });
}

/* ---------- eyes and mouth: drawn fresh every frame so they can move ---------- */
const cub = (a, b, d, e, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e[1]]; };
const LASHES = {
  none: { n: 9, len: 2, w: 0.5, low: 0 }, natural: { n: 24, len: 4.2, w: 0.5, low: 10 }, full: { n: 26, len: 5.6, w: 0.66, low: 12 }, doll: { n: 13, len: 6.6, w: 0.95, low: 8, lowLen: 3.8, mid: 1 },
  wispy: { n: 16, len: 7, w: 0.75, low: 6, wisp: 1 }, cat: { n: 16, len: 8.6, w: 0.9, low: 4, cat: 1 }, mega: { n: 24, len: 8.4, w: 1.15, low: 11, lowLen: 3.6 },
};
function drawEye(c, cl, look, s, o) {
  const m = look.makeup, K = skinOf(cl), lid = o.lid || 0, col = m.eyeC || cl.eye, ink = m.linerC || '#1b0e16', man = cl.jaw === 'sq', f = (cl.f && cl.f.eye) || 1;
  c.save(); c.translate(s * EX, EY); c.scale(s * f, f);
  const U = [[-11.6, 1.8], [-7.6, -6.6], [2.6, -8.6], [11.9, -2]], C = [[-11.6, 2], [-6, 5.8], [5, 5.2], [11.9, -0.4]], V = U.map((p, i) => [lerp(p[0], C[i][0], lid), lerp(p[1], C[i][1], lid)]);
  const crv = q => `C${q[1]} ${q[2]} ${q[3]}`, eye = P(`M${U[0]} ${crv(U)} C8.4,4.8 -3,7 -11.6,1.8Z`);
  c.fillStyle = grad(c, 0, -8, 0, 6, [[0, '#8f807f'], [0.42, '#e6dcd7'], [0.75, '#f1e9e4'], [1, '#d9c9c3']]); c.fill(eye);
  c.save(); c.clip(eye);
  glow(c, -11, 2, 3.6, 2.6, '#d8756c', 0.8); glow(c, 12, -1, 4, 4, '#c99a92', 0.5);
  const gx = 0.4 + s * clamp(o.gx || 0, -1, 1) * 2.4, gy = -1.9 + clamp(o.gy || 0, -1, 1) * 1.5, R = 5.75;
    glow(c, -12, 0, 6, 8, '#6a4a48', 0.34); glow(c, 13, -2, 6, 8, '#6a4a48', 0.34);
  c.fillStyle = halo(c, gx, gy + 1, R, [[0, light(col, 0.3)], [0.4, col], [0.74, dark(col, 0.2)], [0.9, dark(col, 0.6)], [1, alpha(dark(col, 0.72), 0.35)]]); c.beginPath(); c.arc(gx, gy, R, 0, TAU); c.fill();
  if (FINE) { const l = new Path2D(), d = new Path2D(); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + rnd(i) * 0.12, r0 = 2.7 + rnd(i + 7) * 0.7, r1 = 4 + rnd(i + 3) * 1.6, q = i % 2 ? l : d; q.moveTo(gx + Math.cos(a) * r0, gy + Math.sin(a) * r0); q.lineTo(gx + Math.cos(a) * r1, gy + Math.sin(a) * r1); } stroke(c, l, alpha(light(col, 0.62), 0.5), 0.34); stroke(c, d, alpha(dark(col, 0.5), 0.45), 0.34); }
  glow(c, gx, gy + 3, 4.6, 2.8, light(col, 0.55), 0.5);
  dot(c, gx, gy, 2.55, '#0d0709');
  softLine(c, `M-13,1 ${crv(U)}`, '#2a1218', 8, 0.66);
  oval(c, gx - s * 1.9, gy - 1.9, 1.15, 1.5, 0.12, 'rgba(255,255,255,.94)'); oval(c, gx + s * 2, gy + 2.1, 1.3, 0.55, s * -0.6, 'rgba(255,255,255,.34)');
  if (lid > 0.01) { const lidP = P(`M-14,3 L-14,-14 L14,-14 L14,-2 L${V[3]} C${V[2]} ${V[1]} ${V[0]}Z`), sc = m.shadow.c; c.fillStyle = sc ? mix(K.base, m.shadow.s === 'smoky' ? dark(sc, 0.4) : m.shadow.s === 'cut' ? m.shadow.c2 || light(sc, 0.55) : sc, m.shadow.s === 'soft' ? 0.6 : 0.88) : mix(K.base, K.sh, 0.16); c.fill(lidP); softLine(c, `M${V[0]} ${crv(V)}`, K.sh, 4, 0.4); }
  c.restore();
  /* wet lower rim */
  softLine(c, 'M-10.4,2.9 C-3,7.2 8,4.9 11.6,-1.2', mix(K.base, '#e88a86', 0.4), 1.3, 0.85); softLine(c, 'M-9.6,4 C-3,8.2 8,6 12,0.2', K.sh, 1.8, 0.36);
  /* crease */
  if (m.shadow.s !== 'cut' || !m.shadow.c) softLine(c, 'M-11.6,-1.6 C-8,-10.6 4,-12.8 14.6,-5', K.deep, man ? 1.5 : 1.8, 0.5 * (1 - lid * 0.7));
  /* lash line and liner */
  const st = m.liner, T = { none: 0.9, thin: 1.5, wing: 2.1, mod: 1.6, double: 1.9, cat: 2.7, smudge: 1.7, lower: 1.7, float: 0.9, graphic: 2 }[st] || 0.9, base = st === 'none' || st === 'float' ? mix('#1b0e16', K.sh, man ? 0.55 : 0.25) : ink;
  const top = [], bot = []; for (let i = 0; i <= 12; i++) { const t = i / 12, [x, y] = cub(...V, t); bot.push([x, y + 0.35]); top.push([x, y - T * (0.24 + 0.85 * t) * (t > 0.97 ? 0.7 : 1)]); }
  c.fillStyle = base; c.fill(poly(bot.concat(top.reverse())));
  const down = lid * 2, wing = (d, a = 1) => { c.fillStyle = alpha(ink, a); c.fill(P(d)); };
  if (st === 'wing' || st === 'double') wing(`M4,${-7.8 + down} C9,-6.4 13,-5.6 21,-9.8 C17.6,-3.4 14.6,-1 11.4,-1Z`);
  if (st === 'cat') { wing(`M1,${-8.6 + down} C8,-8 14,-7.4 26,-14 C21,-4 16,0 11,-0.6Z`); wing('M-11.4,2.4 L-15.6,4.6 L-10.4,3.6Z'); }
  if (st === 'double') stroke(c, 'M7,4.8 C12,3.4 17,0 21.6,-4.2', ink, 1.3);
  if (st === 'mod') stroke(c, 'M-10.6,-4.6 C-6,-13.4 6,-15 16,-6.6', ink, 1.3);
  if (st === 'float') stroke(c, 'M-9,-8 C-4,-14.6 7,-15.6 19,-8.4', ink, 1.5);
  if (st === 'graphic') { stroke(c, 'M6,-7.4 L23,-11 L12,-0.6', ink, 1.5); stroke(c, 'M-8,-9 C-3,-14 6,-15 15,-10.4', ink, 1.2); }
  if (st === 'smudge') { soft(c, poly(bot.concat(top)), ink, 0.7, 1.5); softLine(c, 'M-9,4.4 C-3,7.6 8,5.8 13,-1', ink, 3.4, 0.7); }
  if (st === 'lower') { stroke(c, 'M-10.6,3.3 C-3,7.7 8,5.4 12,-1', ink, 1.3); wing('M8,3.4 C12,1 15,-2.6 18,-5.6 C15,-1.6 13,2 9,4.4Z'); }
  /* lashes: thin tapered hairs */
  const L = LASHES[m.lash] || LASHES.natural, q = new Path2D(), hairs = (x, y, a, len, w, bend) => { const ux = Math.cos(a), uy = Math.sin(a), px = -uy * w * 0.5, py = ux * w * 0.5, tx = x + Math.cos(a + bend) * len, ty = y + Math.sin(a + bend) * len, mx = x + ux * len * 0.55, my = y + uy * len * 0.55; q.moveTo(x - px, y - py); q.quadraticCurveTo(mx - px * 0.6, my - py * 0.6, tx, ty); q.quadraticCurveTo(mx + px * 0.6, my + py * 0.6, x + px, y + py); };
  for (let i = 0; i < L.n; i++) {
    const t = 0.08 + 0.92 * (i / (L.n - 1)), [x, y] = cub(...V, t), a = lerp(lerp(-1.95, -0.32, t), lerp(2.1, 0.55, t), lid);
    let len = L.len * (0.52 + 0.62 * t); if (L.mid) len = L.len * (0.66 + 0.5 * Math.sin(t * Math.PI)); if (L.cat) len = L.len * (0.22 + 0.9 * t * t); if (L.wisp) len *= i % 3 === 1 ? 1.12 : 0.62;
    hairs(x, y - T * 0.4 * (1 - lid), a, len * (1 - 0.15 * lid), L.w, lid > 0.5 ? -0.3 : -0.32 * t);
  }
  for (let i = 0; i < L.low; i++) { const t = (i + 0.6) / L.low, [x, y] = cub([-9, 3.6], [-3, 7.2], [7, 5.6], [11.8, -0.4], t); hairs(x, y, lerp(1.9, 0.5, t), (L.lowLen || 1.8) * (0.7 + 0.3 * Math.sin(i * 2.4)), L.w * 0.42, -0.2); }
  c.fillStyle = m.lash === 'none' ? alpha(mix('#1b0e16', K.sh, 0.4), 0.7) : '#140a10'; c.fill(q);
  c.restore();
}
function drawMouth(c, cl, look, sm, E = {}) {
  const K = skinOf(cl), m = look.makeup, bare = !m.lip, lc = m.lip || mix(K.base, '#c83a30', K.pale ? 0.46 : 0.38), f = (cl.f && cl.f.lip) || 1, X = (14.6 + 3.4 * sm) * lerp(1, f, 0.5) * (E.w || 1), Y = 167.6 - 0.8 * sm + (E.y || 0), u = f * (E.h || 1), fin = bare ? 'satin' : m.fin || (m.gloss ? 'gloss' : 'matte');
  const y0 = 170.2, top = y0 - 5.2 * u + sm * 0.9, open = E.open || 5.2 * sm, slim = Math.min(1, X / 14);
  const mid = `C${X * 0.55},${y0 + 0.9 + open * 0.1} 5,${y0 - 0.2} 0,${y0 + 0.9 + open * 0.12} C-5,${y0 - 0.2} ${-X * 0.55},${y0 + 0.9 + open * 0.1} ${-X},${Y}`;
  const up = P(`M${-X},${Y} C${-X * 0.62},${y0 - 2.6 * u} ${-7 * slim},${top} ${-4 * slim},${top} C${-2.4 * slim},${top + 0.1} ${-1.2 * slim},${top + 1.7} 0,${top + 1.7} C${1.2 * slim},${top + 1.7} ${2.4 * slim},${top + 0.1} ${4 * slim},${top} C${7 * slim},${top} ${X * 0.62},${y0 - 2.6 * u} ${X},${Y} ${mid}Z`);
  const lowTop = `C${-X * 0.5},${y0 + 1.1 + open * 1.25} ${X * 0.5},${y0 + 1.1 + open * 1.25} ${X},${Y}`, low = P(`M${-X},${Y} ${lowTop} C${X * 0.62},${y0 + 9.4 * u + open * 1.05} ${-X * 0.62},${y0 + 9.4 * u + open * 1.05} ${-X},${Y}Z`);
  if (open > 0.1) {
    c.save(); const gap = P(`M${-X},${Y} ${lowTop} ${mid}Z`); c.fillStyle = '#4a1420'; c.fill(gap); c.clip(gap);
    c.fillStyle = grad(c, 0, y0, 0, y0 + 5, [[0, '#e9ddd6'], [0.4, '#fdfaf6'], [1, '#efe6df']]); c.beginPath(); c.ellipse(0, y0 + 0.4, X * 0.84, E.open ? open * (E.w ? 0.2 : 0.44) : open * 0.95 + 0.4, 0, 0, TAU); c.fill(); if (E.open) oval(c, 0, y0 + open * 1.02, X * 0.6, open * 0.34, 0, '#c4545c');
    for (const x of [0, 3.1, -3.1, 6, -6, 8.6, -8.6]) stroke(c, `M${x},${y0} v${E.open ? open * 0.4 : 6}`, 'rgba(120,80,80,.16)', 0.4); c.restore();
    for (const s of [-1, 1]) softLine(c, `M${s * 10.4},156 C${s * 16},159 ${s * 20},163 ${s * 21},169`, K.sh, 2.6, 0.3 * sm);
  }
  const A = bare ? 0.82 : 0.97; soft(c, up, lc, A * 0.5, 0.7); soft(c, low, lc, A * 0.5, 0.7);
  c.fillStyle = grad(c, 0, top, 0, y0 + 1, [[0, alpha(dark(lc, 0.04), A)], [1, alpha(dark(lc, 0.3), A)]]); c.fill(up);
  c.fillStyle = grad(c, 0, y0 + open, 0, y0 + 7.4 + open, [[0, alpha(dark(lc, 0.18), A)], [0.45, alpha(light(lc, 0.05), A)], [1, alpha(dark(lc, 0.2), A)]]); c.fill(low);
  if (fin === 'ombre') { c.save(); c.clip(low); glow(c, 0, y0 + 3.6 + open, 8, 4.4, light(lc, 0.55), 0.85); c.restore(); c.save(); c.clip(up); glow(c, 0, y0 - 1.6, 6, 3, light(lc, 0.4), 0.7); c.restore(); }
  if (FINE) { const l = new Path2D(); for (let i = -7; i <= 7; i++) { const x = (i / 7.6) * X; l.moveTo(x * 0.92, y0 + 1.6 + open); l.quadraticCurveTo(x, y0 + 4 + open, x * 0.98, y0 + 6.6 * u * (1 - (i / 9) ** 2) + open); l.moveTo(x * 0.96, y0 - 0.6); l.lineTo(x * 0.84, y0 - 3.2 * u * (1 - (i / 9) ** 2)); } c.save(); const both = new Path2D(); both.addPath(up); both.addPath(low); c.clip(both); stroke(c, l, alpha(dark(lc, 0.5), fin === 'gloss' ? 0.12 : 0.22), 0.34); c.restore(); }
  const sheen = { gloss: 0.8, satin: bare ? 0.26 : 0.42, matte: 0.12, shimmer: 0.5, ombre: 0.5, lined: 0.4 }[fin];
  c.save(); c.clip(low); softLine(c, `M-6.6,${y0 + 4.2 + open} Q0,${y0 + 5.8 + open} 5.4,${y0 + 4.2 + open}`, '#ffffff', 3, sheen * 0.8); c.restore();
  if (fin === 'gloss') { softLine(c, `M-6,${y0 + 3.8 + open} Q-3,${y0 + 4.8 + open} -0.4,${y0 + 4.8 + open}`, '#ffffff', 1.4, 1); softLine(c, `M2.6,${y0 + 4.8 + open} l2,-0.3`, '#ffffff', 1.1, 0.9); softLine(c, `M-4.6,${top + 1.3} L-3,${top + 1.1} M2.8,${top + 1.1} L4.4,${top + 1.3}`, '#ffffff', 1, 0.75); }
  if (fin === 'shimmer') { c.save(); c.clip(low); for (let i = 0; i < 26; i++) dot(c, (rnd(i) - 0.5) * 2 * X, y0 + open + rnd(i + 20) * 8, 0.16 + rnd(i + 4) * 0.3, i % 2 ? '#ffffff' : light(lc, 0.6)); c.restore(); }
  if (fin === 'lined') { stroke(c, up, dark(lc, 0.42), 0.9); stroke(c, low, dark(lc, 0.42), 0.9); }
  if (open < 2.1) softLine(c, `M${-X - 0.8},${Y - 0.2} C${-X * 0.55},${y0 + 0.9} -5,${y0 - 0.2} 0,${y0 + 0.9} C5,${y0 - 0.2} ${X * 0.55},${y0 + 0.9} ${X + 0.8},${Y - 0.2}`, dark(lc, 0.66), 1.3, 0.8);
  for (const s of [-1, 1]) glow(c, s * (X + 0.8), Y - 0.4, 3, 2.6, K.deep, 0.26);
}
function drawFeatures(c, cl, look, o) {
  const m = MOODS[look.mood], free = !m || m.sm == null; drawMouth(c, cl, look, free ? o.smile || 0 : m.sm, free ? {} : m.mouth);
  for (const s of [-1, 1]) drawEye(c, cl, look, s, free ? o : { ...o, lid: Math.max(o.lid || 0, m.lid ? m.lid[s < 0 ? 0 : 1] : 0), gx: (o.gx || 0) * (m.gx ? 0.3 : 1) + (m.gx || 0), gy: (o.gy || 0) + (m.gy || 0) });
}

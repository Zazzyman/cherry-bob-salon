'use strict';
/* Eyes, lashes, brows, lips and beards. Eyes and lips are painted fresh every frame, so they can move. */

/* how the place lights a color that is painted after the lamp has done its work (see toner in light.js) */
const PLAIN = Object.assign(c => c, { side: -1 }), TONES = new WeakMap(); let TONE = PLAIN;
const cub = (a, b, d, e, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e[1]]; };
/* one tapered hair from root to tip */
const hairTo = (q, x, y, a, len, w, bend) => { const ux = Math.cos(a), uy = Math.sin(a), px = -uy * w * 0.5, py = ux * w * 0.5, tx = x + Math.cos(a + bend) * len, ty = y + Math.sin(a + bend) * len, mx = x + ux * len * 0.52, my = y + uy * len * 0.52; q.moveTo(x - px, y - py); q.quadraticCurveTo(mx - px * 0.7, my - py * 0.7, tx, ty); q.quadraticCurveTo(mx + px * 0.7, my + py * 0.7, x + px, y + py); q.closePath(); };

/* ---------- eyes ---------- */
const EYESIZE = TOON ? 1.16 : 0.87, EYETALL = TOON ? 1.72 : 0.87; /* how wide and how tall eyes are drawn */
/* the colored ring, made once for each color: hundreds of fine threads, a lighter frill around the pupil and a dark rim */
const irisMemo = new Map(), IR = 120;
function irisOf(col) {
  let cv = irisMemo.get(col); if (cv) return cv; if (irisMemo.size > 40) irisMemo.clear();
  cv = stampCv(256, 256); const g = cv.getContext('2d'), [cr, , cb] = rgb(col), brown = cr > cb + 14, bright = (c, t) => mix(c, brown ? '#eeb06a' : '#eef4f6', t), warm = mix(bright(col, 0.3), '#c98f4e', brown ? 0.4 : 0.3); g.translate(128, 128); g.lineCap = 'round';
  const disc = r => { g.beginPath(); g.arc(0, 0, r, 0, TAU); }, at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  g.fillStyle = halo(g, 0, 0, IR, [[0, dark(col, 0.5)], [0.36, dark(col, 0.3)], [0.47, mix(col, warm, 0.65)], [0.66, bright(col, 0.14)], [0.82, dark(col, 0.2)], [0.91, dark(col, 0.48)], [0.95, alpha(dark(col, 0.62), 0.75)], [1, alpha(dark(col, 0.66), 0)]]); disc(IR); g.fill();
  g.save(); disc(IR * 0.95); g.clip();
  for (let i = 0; i < 420; i++) { const a = rnd(i) * TAU, r0 = lerp(0.38, 0.6, rnd(i + 500)) * IR, r1 = lerp(0.66, 0.97, rnd(i + 900)) * IR, w = (rnd(i + 77) - 0.5) * 0.12, up = i % 5 < 3, [x0, y0] = at(a, r0), [x1, y1] = at(a + w, (r0 + r1) / 2), [x2, y2] = at(a + w * 0.4, r1); g.strokeStyle = alpha(up ? bright(mix(col, warm, rnd(i + 5) * 0.5), 0.2 + 0.42 * rnd(i + 3)) : dark(col, 0.55), 0.1 + 0.26 * rnd(i + 11)); g.lineWidth = 0.7 + 1.8 * rnd(i + 21); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); }
  for (let i = 0; i < 100; i++) { const a = (i / 100) * TAU + rnd(i) * 0.05, [x0, y0] = at(a, IR * 0.42), [x1, y1] = at(a + 0.03, IR * (0.5 + 0.08 * rnd(i + 8))); g.strokeStyle = alpha(light(warm, 0.35), 0.3); g.lineWidth = 1.8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  for (let i = 0; i < 15; i++) { const a = rnd(i + 70) * TAU, [x, y] = at(a, IR * (0.58 + 0.16 * rnd(i + 30))); glow(g, x, y, 11, 5, dark(col, 0.6), 0.32, a); }
  g.restore(); g.fillStyle = halo(g, 0, 0, IR * 0.47, [[0, '#070405'], [0.84, '#0a0506'], [1, 'rgba(12,6,8,0)']]); disc(IR * 0.47); g.fill();
  cv = stampOf(cv); irisMemo.set(col, cv); return cv;
}
/* n hairs, len long, w thick, low: hairs on the lower lid, tuft: how many hairs lean together */
const LASHES = {
  none: { n: 26, len: 1.9, w: 0.22, low: 0, tuft: 1 }, natural: { n: 84, len: 3.7, w: 0.17, low: 30, tuft: 4 }, full: { n: 96, len: 5.3, w: 0.24, low: 34, tuft: 4 }, doll: { n: 45, len: 6.3, w: 0.34, low: 18, lowLen: 3.4, mid: 1, tuft: 5, lean: 0.8 },
  wispy: { n: 48, len: 6.6, w: 0.28, low: 12, wisp: 1, tuft: 4 }, cat: { n: 50, len: 8, w: 0.33, low: 10, cat: 1, tuft: 3 }, mega: { n: 96, len: 7.8, w: 0.36, low: 24, lowLen: 3.2, tuft: 4 },
};
/* the lashes for one lid position, remembered while the eye stays open */
const lashMemo = new Map();
function lashes(kind, V, T, lid, near_) {
  const id = kind + T + near_; if (lid < 0.004 && lashMemo.has(id)) return lashMemo.get(id);
  const L = LASHES[kind] || LASHES.natural, q = new Path2D(), n = near_ ? L.n : Math.round(L.n * 0.5), fat = near_ ? 1 : 1.7, long_ = t => { let v = L.len * (0.5 + 0.62 * Math.pow(t, 0.8)); if (L.mid) v = L.len * (0.62 + 0.5 * Math.sin(t * Math.PI)); if (L.cat) v = L.len * (0.2 + 0.92 * t * t); return v; };
  for (let i = 0; i < n; i++) {
    const t0 = i / (n - 1), t = clamp(0.05 + 0.95 * t0 + (rnd(i) - 0.5) * 0.02, 0, 1), [x, y] = cub(...V, t), g = Math.floor(i / L.tuft), mid = clamp((g + 0.5) * L.tuft / n, 0, 1), open = lerp(-1.95, -0.42, Math.pow(t, 1.1)), a = lerp(open, lerp(2.05, 0.6, t), lid) + (mid - t0) * (L.lean || 0.5) * 5 + (rnd(i * 7 + 5) - 0.5) * 0.24;
    let len = long_(t) * (0.7 + 0.42 * rnd(i * 3 + 1)); if (L.wisp) len *= g % 2 ? 1.16 : 0.62; if (L.mid) len *= i % L.tuft === 2 ? 1.12 : 0.9;
    hairTo(q, x, y - T * 0.35 * (1 - lid), a + (lid > 0.5 ? 0.12 : 0.3 * (0.3 + t)), len * (1 - 0.15 * lid), L.w * fat, lid > 0.5 ? -0.34 : -0.62 * (0.3 + t));
  }
  const lowN = near_ ? L.low : Math.round(L.low * 0.5); for (let i = 0; i < lowN; i++) { const t = clamp((i + 0.5 + (rnd(i + 40) - 0.5) * 0.7) / lowN, 0, 1), [x, y] = cub([-8.4, 4.1], [-3, 7], [7, 5.8], [11.8, -0.3], t); hairTo(q, x, y, lerp(1.95, 0.5, t) + (rnd(i + 9) - 0.5) * 0.3, (L.lowLen || 1.9) * (0.6 + 0.55 * rnd(i + 60)), L.w * 0.62 * fat, -0.3); }
  if (lid < 0.004) lashMemo.set(id, q); return q;
}
const EYETOP = [[-11.6, 1.9], [-7.6, -6], [2.4, -8.1], [11.9, -1.8]], EYELOW = [[-11.6, 1.9], [-6, 5.9], [5, 5.3], [11.9, -0.5]];
/* the shapes of eyeliner */
function linerOn(c, st, ink, lid, bot, top) {
  const down = lid * 2, wing = (d, a = 1) => { c.fillStyle = alpha(ink, a); c.fill(P(d)); };
  if (st === 'wing' || st === 'double') wing(`M4,${-7.4 + down} C9,-6 13,-5.4 21,-9.8 C17.6,-3.4 14.6,-1 11.4,-0.9Z`);
  if (st === 'cat') { wing(`M1,${-8.2 + down} C8,-7.6 14,-7.2 26,-14 C21,-4 16,0 11,-0.6Z`); wing('M-11.4,2.4 L-15.6,4.6 L-10.4,3.6Z'); }
  if (st === 'double') stroke(c, 'M7,4.8 C12,3.4 17,0 21.6,-4.2', ink, 1.3);
  if (st === 'mod') stroke(c, 'M-10.6,-4.6 C-6,-13.4 6,-15 16,-6.6', ink, 1.3);
  if (st === 'float') stroke(c, 'M-9,-8 C-4,-14.6 7,-15.6 19,-8.4', ink, 1.5);
  if (st === 'graphic') { stroke(c, 'M6,-7.4 L23,-11 L12,-0.6', ink, 1.5); stroke(c, 'M-8,-9 C-3,-14 6,-15 15,-10.4', ink, 1.2); }
  if (st === 'smudge') { soft(c, poly(bot.concat(top)), ink, 0.7, 1.5); softLine(c, 'M-9,4.4 C-3,7.6 8,5.8 13,-1', ink, 3.4, 0.7); }
  if (st === 'lower') { stroke(c, 'M-10.6,3.3 C-3,7.7 8,5.4 12,-1', ink, 1.3); wing('M8,3.4 C12,1 15,-2.6 18,-5.6 C15,-1.6 13,2 9,4.4Z'); }
}
/* the cartoon eye: big, tall and shiny, with a bold lash line. Drawn in the same units as the other one, then stretched */
const SPIKES = { none: [], natural: [[0.8, 4.2], [0.93, 5]], full: [[0.58, 3.6], [0.72, 4.6], [0.85, 5.4], [0.97, 5.6]], doll: [[0.3, 3.6], [0.48, 4.4], [0.66, 5], [0.82, 5.4], [0.96, 5.2]], wispy: [[0.44, 3.4], [0.62, 6], [0.76, 4], [0.88, 7], [0.98, 4.8]], cat: [[0.74, 4], [0.86, 6.4], [0.98, 9.4]], mega: [[0.2, 4], [0.36, 5], [0.52, 5.8], [0.66, 6.6], [0.8, 7.2], [0.9, 7.6], [0.99, 7.4]] };
function toonEye(c, cl, look, s, o) {
  const m = look.makeup, K0 = skinOf(cl), skin = TONE(K0.base), lid = o.lid || 0, col = m.eyeC || cl.eye, ink = m.linerC || '#24101f', man = cl.jaw === 'sq', f = (cl.f && cl.f.eye) || 1, sc = m.shadow.c, fold = TONE(mix(K0.base, K0.pale ? '#7a2f2c' : '#1a0508', 0.62));
  c.save(); c.translate(s * EX, EY); c.scale(s * f * EYESIZE * (man ? 0.86 : 1), f * EYETALL * (man ? 0.8 : 1));
  const U = [[-11, 2.4], [-9.4, -8.2], [4, -9.8], [12, -1.8]], C = [[-11, 2.4], [-7, 7.4], [7, 7], [12, -1.8]], V = U.map((p, i) => [lerp(p[0], C[i][0], lid), lerp(p[1], C[i][1], lid)]), crv = q => `C${q[1]} ${q[2]} ${q[3]}`, eye = P(`M${U[0]} ${crv(U)} C${C[2]} ${C[1]} ${C[0]}Z`);
  c.fillStyle = '#fffdfb'; c.fill(eye); c.save(); c.clip(eye);
  const lx = s * TONE.side, gx = 0.7 + s * clamp(o.gx || 0, -1, 1) * 2.6, gy = -0.7 + clamp(o.gy || 0, -1, 1) * 1.2, rx = 5.7, ry = 5.5, ring = dark(col, 0.66), disc = (x, y, a, b, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  disc(gx, gy, rx + 0.5, ry + 0.4, ring); disc(gx, gy, rx - 0.4, ry - 0.3, dark(col, 0.16));
  c.save(); c.beginPath(); c.ellipse(gx, gy, rx - 0.4, ry - 0.3, 0, 0, TAU); c.clip(); disc(gx, gy + 3.4, rx * 0.95, ry * 0.72, light(mix(col, rgb(col)[0] > rgb(col)[2] + 14 ? '#ffb04a' : '#8fe6ff', 0.3), 0.26)); c.restore();
  disc(gx, gy + 0.2, 2.7, 2.7, '#170a14'); c.save(); softLine(c, `M-14,0.4 ${crv(U)} L15,-3`, '#6a4f94', 6.6, 0.42); c.restore();
  disc(gx + lx * 2.1, gy - 2.3, 2, 1.7, '#ffffff'); disc(gx - lx * 2.2, gy + 2.3, 0.95, 0.8, '#ffffff');
  if (lid > 0.01) { const lp = P(`M-15,3 L-15,-16 L15,-16 L15,-2 L${V[3]} C${V[2]} ${V[1]} ${V[0]}Z`), k = m.shadow.s; c.fillStyle = sc ? mix(skin, TONE(k === 'smoky' ? dark(sc, 0.4) : k === 'cut' ? m.shadow.c2 || light(sc, 0.55) : sc), k === 'soft' ? 0.6 : 0.9) : mix(skin, fold, 0.12); c.fill(lp); }
  c.restore();
  if (k_(m) !== 'cut') stroke(c, man ? 'M-8,-8.4 C-3,-11 5,-11.2 11.4,-7' : 'M-8.4,-9.2 C-3,-12.8 6,-12.8 13,-7.4', alpha(fold, 0.8 * (1 - lid * 0.6)), 0.75);
  stroke(c, 'M-2,6.1 C3,6.6 8.4,5 11.6,-0.6', alpha(ink, man ? 0.45 : 0.75), 0.7);
  const st = m.liner, T = { none: 1.15, thin: 1.5, wing: 1.9, mod: 1.6, double: 1.8, cat: 2.3, smudge: 1.7, lower: 1.7, float: 1.1, graphic: 1.8 }[st] || 1.15, W = man ? T * 0.72 : T, base = st === 'none' || st === 'float' ? '#24101f' : ink;
  const top = [], bot = []; for (let i = 0; i <= 14; i++) { const t = i / 14, [x, y] = cub(...V, t); bot.push([x, y + 0.3]); top.push([x + (t > 0.9 ? (t - 0.9) * 9 : 0), y - W * (0.35 + 0.95 * t)]); }
  c.fillStyle = base; c.fill(poly(bot.concat(top.reverse()))); linerOn(c, st, ink, lid, bot, top);
  if (!man || m.lash !== 'natural') { const q = new Path2D(); for (const [t, l] of SPIKES[m.lash] || SPIKES.natural) { const [x, y] = cub(...V, t); hairTo(q, x, y - W * 0.5 * (1 - lid), lerp(lerp(-1.9, -0.36, Math.pow(t, 1.4)), 0.5, lid), l, 1.7, lid > 0.5 ? -0.3 : -0.42); } if (m.lash === 'doll' || m.lash === 'mega') for (const t of [0.5, 0.68, 0.85]) { const [x, y] = cub(...C, t); hairTo(q, x, y, lerp(1.7, 0.7, t), 2.8, 0.9, -0.2); } c.fillStyle = '#24101f'; c.fill(q); }
  c.restore();
}
function drawEye(c, cl, look, s, o) {
  if (TOON) { toonEye(c, cl, look, s, o); return; }
  const m = look.makeup, K0 = skinOf(cl), K = { base: TONE(K0.base), sh: TONE(K0.sh, 0.45), deep: TONE(K0.deep, 0.35), hi: TONE(K0.hi) }, lid = o.lid || 0, col = m.eyeC || cl.eye, ink = m.linerC || '#1b0e16', man = cl.jaw === 'sq', f = ((cl.f && cl.f.eye) || 1) * EYESIZE, near_ = FINE && ZOOM > 2.4, sc = m.shadow.c;
  c.save(); c.translate(s * EX, EY); c.scale(s * f, f);
  const U = EYETOP, C = EYELOW, V = U.map((p, i) => [lerp(p[0], C[i][0], lid), lerp(p[1], C[i][1], lid)]), crv = q => `C${q[1]} ${q[2]} ${q[3]}`, eye = P(`M${U[0]} ${crv(U)} C${[11.9, -0.5]} ${C[2]} ${C[1]} ${C[0]}Z`);
  /* the ball: round, a little pink toward the corners */
  c.fillStyle = halo(c, 0.6, -0.4, 13.6, [[0, '#e6dcd6'], [0.45, '#dccec7'], [0.75, '#bfa59e'], [1, '#8a6a66']]); c.fill(eye);
  c.save(); c.clip(eye);
  if (near_ && ZOOM > 4) { const q = new Path2D(); for (let i = 0; i < 9; i++) { const l = i % 2 ? 1 : -1, y = (rnd(i) - 0.4) * 5, x = l * 11; q.moveTo(x, y * 0.6); q.quadraticCurveTo(x - l * 2, y + rnd(i + 4) - 0.5, x - l * (3 + 2.4 * rnd(i + 2)), y * 1.1 + (rnd(i + 6) - 0.5) * 2); } stroke(c, q, 'rgba(190,72,66,.2)', 0.13); }
  const lx = s * TONE.side, gx = 0.3 + s * clamp(o.gx || 0, -1, 1) * 2.4, gy = -1.35 + clamp(o.gy || 0, -1, 1) * 1.4, R = 5.45;
  glow(c, gx, gy, R * 1.3, R * 1.3, '#6b4a48', 0.3);
  c.drawImage(irisOf(col), gx - R * 128 / IR, gy - R * 128 / IR, R * 256 / IR, R * 256 / IR);
  glow(c, gx - lx * 1.6, gy + 2.7, 3.6, 2.5, mix(col, rgb(col)[0] > rgb(col)[2] + 14 ? '#ffb866' : '#f2f8fa', 0.6), 0.42); /* light gathers on the side away from the lamp */
  /* the lid and its lashes keep the light off the top of the ball */
  softLine(c, `M-13.6,1.6 ${crv(U)} L14,-3`, '#1f0d12', 9.5, 0.62); softLine(c, `M-13,2 ${crv(U)}`, '#1a0a10', 3.4, 0.5);
  /* the window in the eye */
  const hx = gx + lx * 1.75, hy = gy - 1.75, win = P(`M${hx - 0.85},${hy - 0.95} Q${hx},${hy - 1.25} ${hx + 0.8},${hy - 1} Q${hx + 1},${hy} ${hx + 0.72},${hy + 0.9} Q${hx},${hy + 1.1} ${hx - 0.8},${hy + 0.85} Q${hx - 1},${hy} ${hx - 0.85},${hy - 0.95}Z`);
  soft(c, win, '#ffffff', 0.92, 0.32); glow(c, hx, hy, 2.6, 2.4, '#ffffff', 0.16);
  oval(c, gx - lx * 2.1, gy + 1.9, 0.62, 0.42, 0, 'rgba(255,255,255,.5)'); glow(c, gx, gy - 2.4, 4, 1.7, '#dfe8f4', 0.2);
  /* the pink corner */
  glow(c, -11, 2, 3.2, 2.2, '#b9665f', 0.7); glow(c, 12, -0.8, 3.4, 3.2, '#b9837c', 0.55); if (near_) { oval(c, -10.3, 1.75, 0.95, 0.72, 0.3, 'rgba(205,132,122,.8)'); oval(c, -10.2, 1.5, 0.26, 0.15, 0.3, 'rgba(255,255,255,.6)'); }
  if (lid > 0.01) { /* the lid coming down */
    const lidP = P(`M-14,3 L-14,-14 L14,-14 L14,-2 L${V[3]} C${V[2]} ${V[1]} ${V[0]}Z`), k = m.shadow.s, f1 = sc ? mix(K.base, TONE(k === 'smoky' ? dark(sc, 0.4) : k === 'cut' ? m.shadow.c2 || light(sc, 0.55) : sc), k === 'soft' ? 0.6 : 0.88) : mix(TONE(K0.base, s === TONE.side ? 0.66 : 0.5), K.sh, 0.1);
    c.fillStyle = f1; c.fill(lidP); c.save(); c.clip(lidP); glow(c, 1, lerp(-6, 0, lid), 9, 4.2, light(f1, 0.4), 0.4 * lid); softLine(c, `M${V[0]} ${crv(V)}`, K.sh, 4, 0.36); c.restore();
  }
  c.restore();
  /* wet rim of the lower lid */
  if (lid < 0.9) { softLine(c, 'M-10.5,3.15 C-4,7.1 6.6,5.7 11.5,-0.5', mix(K.base, '#dd8f88', 0.45), 1.5, 0.9); if (near_) softLine(c, 'M-7,4.5 C-3,6.2 3,6 7,4', '#ffffff', 0.5, 0.42); }
  softLine(c, 'M-9.8,4.2 C-3,8.2 8,6.4 12,0.4', K.sh, 2.2, 0.34);
  /* the fold above the lid */
  if (k_(m) !== 'cut') { const a = 1 - lid * 0.7; softLine(c, 'M-11.4,-2.4 C-8,-11.6 4,-13.8 15,-5.8', K.sh, 5, 0.26 * a); softLine(c, 'M-11.2,-1.8 C-8,-10.4 4,-12.5 14.4,-5', mix(K.sh, K.deep, man ? 0.3 : 0.55), 1.7, 0.5 * a); if (!sc) { softLine(c, 'M-6,-8 C-3,-10.4 4,-10.8 9,-7.6', K.hi, 1.8, 0.16 * a); softLine(c, `M${V[0]} ${crv(V)}`, K.deep, 3.4, 0.42 * a); } }
  /* lash line and liner */
  const st = m.liner, T = { none: 0.9, thin: 1.4, wing: 2.1, mod: 1.6, double: 1.9, cat: 2.7, smudge: 1.7, lower: 1.7, float: 0.9, graphic: 2 }[st] || 0.9, base = st === 'none' || st === 'float' ? mix('#1b0e16', K.sh, man ? 0.5 : 0.18) : ink;
  const top = [], bot = []; for (let i = 0; i <= 12; i++) { const t = i / 12, [x, y] = cub(...V, t); bot.push([x, y + 0.35]); top.push([x, y - T * (0.24 + 0.85 * t) * (t > 0.97 ? 0.7 : 1)]); }
  c.fillStyle = base; c.fill(poly(bot.concat(top.reverse())));
  linerOn(c, st, ink, lid, bot, top);
  /* lashes: they leave the lid outward, curl up, and lean together in little tufts */
  const q = lashes(m.lash, V, T, lid, near_);
  c.fillStyle = m.lash === 'none' ? alpha(mix('#1b0e16', K.sh, 0.4), 0.75) : '#120a0e'; c.fill(q);
  c.restore();
}
const k_ = m => (m.shadow.c ? m.shadow.s : '');

/* ---------- brows: single hairs, standing up at the inner end, sweeping out and meeting along the arch ---------- */
function brow(c, cl, m, man, s) {
  const B = m.brow || { s: 'natural' }, col = B.c || cl.brow, k = B.s;
  const T = { natural: 2.2, arch: 2, bold: 3.3, thin: 0.95, straight: 2.4, feather: 2.7, slit: 2.5 }[k] * (man ? 1.22 : 1), up = { arch: 3.4, straight: -3.2, thin: 1.6 }[k] || 0, lo = man ? 2.6 : 1.3;
  const Q = [[-12.4, -13.4 + lo], [-4, -18.4 + lo - up * 0.5], [6.4, -20.8 + lo - up * 1.2], [17.4, -13.4 + lo - (k === 'straight' ? 1.6 : 0)]], at = t => cub(...Q, t);
  const w = t => T * (t < 0.12 ? 0.5 + t * 3.6 : t < 0.55 ? 0.95 + (0.55 - t) * 0.1 : 0.95 - (t - 0.55) * 1.85), pts = []; for (let i = 0; i <= 14; i++) pts.push(at(i / 14));
  const cut = k === 'slit' && s > 0;
  if (cut) { c.save(); const h = new Path2D(); h.rect(-30, -40, 80, 60); h.addPath(poly([[9.6, -30], [11.2, -30], [12, -8], [10.4, -8]])); c.clip(h, 'evenodd'); }
  if (TOON) { const f = lum(cl.skin) < 0.3 && lum(col) < 0.2 ? dark(col, 0.5) : col; c.fillStyle = f; c.fill(limb(pts, t => w(t) * (k === 'thin' ? 0.9 : 0.78) * (t < 0.1 ? 1.5 : 1), true)); if (k === 'feather') { const q = new Path2D(); for (let i = 0; i < 7; i++) { const [x, y] = at(0.03 + i * 0.075); hairTo(q, x, y + 1, -1.15 + i * 0.1, 5.6, 1.3, 0.3); } c.fill(q); } if (cut) c.restore(); return; }
  const fine = FINE && ZOOM > 1.6; soft(c, limb(pts, t => w(t) * 0.9), col, fine ? (k === 'feather' ? 0.36 : k === 'thin' ? 0.66 : 0.52) : k === 'feather' ? 0.45 : k === 'thin' ? 0.9 : 0.66, 0.8);
  const n = fine ? (k === 'thin' ? 90 : k === 'bold' ? 380 : 320) : 16, h = [new Path2D(), new Path2D(), new Path2D()], thick = fine ? (ZOOM > 2.4 ? 0.15 : 0.3) : 0.8;
  for (let i = 0; i < n; i++) {
    const t = Math.pow((i + rnd(i + 33)) / n, 0.94), [x, y] = at(t), [x2, y2] = at(Math.min(1, t + 0.03)), [x1, y1] = at(Math.max(0, t - 0.03)), along = Math.atan2(y2 - y1, x2 - x1), r = w(t), v = (rnd(i * 5 + 2) - 0.5) * 2, up_ = Math.max(0, 1 - t / 0.42);
    const dir = along - 0.2 * (1 - t) - (k === 'feather' ? 1.05 : 0.86) * up_ ** 1.3 - v * 0.17 * (1 - up_) - v * 0.2 * up_ + (rnd(i + 88) - 0.5) * 0.3, l = (k === 'feather' ? 4.9 : lerp(3, 4.4, Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.5))) * (T > 1 ? 1 : 0.6) * (0.65 + 0.6 * rnd(i + 61)) * (1 - 0.34 * t);
    hairTo(h[i % 3], x - Math.cos(dir) * l * 0.4, y + v * r * 0.8 - Math.sin(dir) * l * 0.4, dir, l, thick * (0.75 + 0.6 * rnd(i + 12)), 0.2 + 0.3 * up_);
  }
  c.fillStyle = alpha(dark(col, 0.3), 0.62); c.fill(h[0]); c.fillStyle = alpha(col, 0.7); c.fill(h[1]); c.fillStyle = alpha(light(col, 0.12), 0.4); c.fill(h[2]);
  if (cut) c.restore();
}

/* ---------- beards ---------- */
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
  if (TOON) {
    if (stub) { c.save(); c.clip(head); c.fillStyle = alpha(mix(bc, '#3a2a4a', 0.45), 0.2); c.fill(P('M-54,136 C-46,152 -40,166 -27,167 C-18,168 -13,160 0,162.6 C13,160 18,168 27,167 C40,166 46,152 54,136 V206 H-54Z')); c.restore(); return; }
    c.fillStyle = bc; c.fill(p); c.save(); c.clip(p); const q = new Path2D(), long = look.beard === 'long' ? 226 : 190; for (const x of [-34, -23, -12, 0, 12, 23, 34]) { q.moveTo(x, 164 + Math.abs(x) * 0.1); q.quadraticCurveTo(x * 1.02 + 3, 176, x * 0.72, long - Math.abs(x) * 0.7); } stroke(c, q, alpha(hairInk(bc), 0.55), inkW() * 0.8); c.restore(); stroke(c, p, lum(bc) < 0.16 ? '#170a14' : dark(bc, 0.62), inkW()); return;
  }
  if (stub) { /* a soft shadow with fine short hairs in it */
    c.save(); c.clip(head); soft(c, p, mix(bc, K.sh, 0.4), 0.46, 3.6); const D = new Path2D(), E = new Path2D(), m = FINE ? 5200 : 260, thin = ZOOM > 2.4 ? 0.2 : 0.3;
    for (let i = 0; i < m; i++) {
      const x = (spread(i, 0) - 0.5 + (rnd(i) - 0.5) * 0.02) * 98, y = 120 + (spread(i, 1) + (rnd(i + 50) - 0.5) * 0.02) * 74, u = Math.abs(x), top_ = u > 23 ? 158 - (u - 23) * 1.25 : u < 21 && y < 164 ? 155.5 : 170;
      if (y < top_ + rnd(i + 91) * 7 || (u < 19 && y > 163 && y < 180) || (u < 3 && y < 162)) continue;
      const a = Math.PI / 2 - x * 0.014 + (rnd(i + 5) - 0.5) * 0.9, l = 0.7 + rnd(i + 17) * 0.7, q = rnd(i + 77) < 0.67 ? D : E; q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    stroke(c, D, alpha(dark(bc, 0.35), 0.34), thin); stroke(c, E, alpha(bc, 0.4), thin); c.restore(); return;
  }
  soft(c, p, dark(bc, 0.3), 0.96, 1.8); c.save(); const wide = new Path2D(); wide.rect(-60, 100, 120, 160); /* hairs may leave the shape a little, so it has no cut edge, but never cover the lips */
  const mouth = new Path2D(); mouth.addPath(wide); mouth.ellipse(0, 172, 17.5, 6.6, 0, 0, TAU); c.clip(mouth, 'evenodd');
  const n = FINE ? (ZOOM > 2.4 ? 7200 : 3000) : 170, ink = [dark(bc, 0.5), bc, dark(bc, 0.2), light(bc, 0.22)], q = ink.map(() => new Path2D()), long_ = look.beard === 'long';
  for (let i = 0; i < n; i++) {
    const x = (spread(i, 0) - 0.5) * 98, y = 117 + spread(i, 1) * (long_ ? 126 : 92); if (!beardIn(look.beard, p, x, y)) continue;
    const lock = Math.sin(x * 0.42 + 2.2 * Math.sin(y * 0.09)) * 0.34, l = (long_ && y > 176 ? 8 : 3.4) * (0.7 + 0.8 * rnd(i + 31)), side = Math.abs(x) > 24, a = Math.PI / 2 - x * (side ? 0.013 : 0.016) + lock + (rnd(i + 5) - 0.5) * 0.7;
    hairTo(q[rnd(i + 63) < 0.13 ? 3 : Math.floor(rnd(i + 77) * 3)], x, y, a, l, !FINE ? 1.3 : ZOOM > 2.4 ? 0.3 : 0.5, lock > 0 ? 0.35 : -0.35);
  }
  q.forEach((t, i) => { c.fillStyle = alpha(ink[i], [0.8, 0.85, 0.85, 0.5][i]); c.fill(t); }); c.restore();
}
/* is this point inside the beard? asked once for each shape, then remembered as a little grid */
const beardMap = new Map();
function beardIn(id, p, x, y) {
  let m = beardMap.get(id); if (!m) { const cv = document.createElement('canvas'); cv.width = 120; cv.height = 150; const g = cv.getContext('2d', { willReadFrequently: true }); g.translate(60, -100); g.fill(p); m = g.getImageData(0, 0, 120, 150).data; beardMap.set(id, m); }
  const u = Math.round(x + 60), v = Math.round(y - 100); return u >= 0 && u < 120 && v >= 0 && v < 150 && m[(v * 120 + u) * 4 + 3] > 120;
}

/* ---------- mouth ---------- */
function drawMouth(c, cl, look, sm, E = {}) {
  if (TOON) { toonMouth(c, cl, look, sm, E); return; }
  const K0 = skinOf(cl), K = { base: TONE(K0.base), sh: TONE(K0.sh, 0.45), deep: TONE(K0.deep, 0.35), hi: TONE(K0.hi) }, m = look.makeup, bare = !m.lip, plain = bare && cl.jaw === 'sq', lc = TONE(m.lip || mix(K0.base, '#b5423e', (K0.pale ? 0.38 : 0.33) * (plain ? 0.62 : 1)), 0.62), f = ((cl.f && cl.f.lip) || 1) * (plain ? 0.86 : 1), X = (14.4 + 3.5 * sm) * lerp(1, f, 0.5) * (E.w || 1), u = f * (E.h || 1), fin = bare ? 'satin' : m.fin || (m.gloss ? 'gloss' : 'matte'), near_ = FINE && ZOOM > 2.4;
  const Y = (E.w ? 167.6 : 168.9 - 2.2 * sm) + (E.y || 0), y0 = 170.2, top = y0 - 5.3 * u + sm * 0.9, open = E.open || 5.2 * sm, slim = Math.min(1, X / 14);
  const mid = `C${X * 0.58},${y0 + 0.5 + open * 0.1} ${4.8 * slim},${y0 - 0.6} 0,${y0 + 0.8 + open * 0.12} C${-4.8 * slim},${y0 - 0.6} ${-X * 0.58},${y0 + 0.5 + open * 0.1} ${-X},${Y}`;
  const up = P(`M${-X},${Y} C${-X * 0.64},${y0 - 2.7 * u} ${-7.4 * slim},${top + 0.1} ${-3.9 * slim},${top} C${-2.4 * slim},${top + 0.05} ${-1.3 * slim},${top + 1.5} 0,${top + 1.5} C${1.3 * slim},${top + 1.5} ${2.4 * slim},${top + 0.05} ${3.9 * slim},${top} C${7.4 * slim},${top + 0.1} ${X * 0.64},${y0 - 2.7 * u} ${X},${Y} ${mid}Z`);
  const lowTop = `C${-X * 0.5},${y0 + 1.1 + open * 1.25} ${X * 0.5},${y0 + 1.1 + open * 1.25} ${X},${Y}`, low = P(`M${-X},${Y} ${lowTop} C${X * 0.66},${y0 + 9.2 * u + open * 1.05} ${-X * 0.66},${y0 + 9.2 * u + open * 1.05} ${-X},${Y}Z`), yo = y0 + open;
  if (open > 0.1) { /* teeth, one by one, and the dark behind them */
    c.save(); const gap = P(`M${-X},${Y} ${lowTop} ${mid}Z`); c.fillStyle = '#2c0b12'; c.fill(gap); c.clip(gap);
    if (E.open) { oval(c, 0, y0 + open * 1.06, X * 0.62, open * 0.36, 0, '#a8424c'); glow(c, 0, y0 + open * 0.98, X * 0.4, open * 0.2, '#e58a8c', 0.6); }
    const H = E.open ? open * (E.w ? 0.24 : 0.5) : 5.4, arc_ = x => (Y - y0) * 0.55 * (x / X) ** 2; let x = 0;
    if (!E.w) { const g = []; for (let i = -12; i <= 12; i++) g.push([i * 1.2, y0 - 1.4 + arc_(i * 1.2) + H * (0.93 - Math.abs(i) * 0.016)]); c.fillStyle = grad(c, -15, 0, 15, 0, [[0, '#5a322e'], [0.3, '#b39c8c'], [0.5, '#c4ae9e'], [0.7, '#b39c8c'], [1, '#5a322e']]); c.fill(P(`M-14.4,${y0 - 6} L${g.map(q => q.join()).join(' L')} L14.4,${y0 - 6}Z`)); } /* so the gaps between teeth are not black */
    if (!E.w) [3.25, 2.55, 2.6, 2.3, 2.1, 1.8].forEach((w, i) => { const h = H * [1, 0.9, 0.98, 0.86, 0.8, 0.74][i], x1 = x + w; for (const s of [-1, 1]) { const y1 = y0 - 1.4 + arc_(x), q = P(`M${s * (x + 0.1)},${y1} L${s * (x + 0.05)},${y1 + h * 0.98} Q${s * (x + 0.08)},${y1 + h + 1} ${s * (x + w * 0.2)},${y1 + h + 1.04} L${s * (x1 - w * 0.28)},${y1 + h + 1} Q${s * (x1 - 0.06)},${y1 + h + 0.92} ${s * (x1 - 0.04)},${y1 + h * 0.88} L${s * (x1 - 0.06)},${y1}Z`); c.fillStyle = grad(c, 0, y1, 0, y1 + h + 1, [[0, mix('#cdb7a6', '#6a4038', i * 0.1)], [0.4, mix('#f4ece3', '#8a5a50', i * 0.1)], [1, mix('#fbf6ef', '#9a6a60', i * 0.1)]]); c.fill(q); } x = x1; });
    softLine(c, `M${X},${Y} ${mid}`, '#1c060c', 3.4, 0.6); c.restore();
    for (const s of [-1, 1]) softLine(c, `M${s * 11},156.6 C${s * 16.4},159.4 ${s * 20.4},163.4 ${s * 21.4},169.4`, K.sh, 3.4, 0.24 * sm);
  }
  /* color: soft at the edge, where lips turn into skin */
  const A = plain ? 0.62 : bare ? 0.72 : 0.95, edge = bare ? 1.15 : m.fin === 'lined' ? 0.25 : 0.55, both = new Path2D(); both.addPath(up); both.addPath(low);
  soft(c, up, dark(lc, 0.12), A, edge); soft(c, low, lc, A, edge);
  c.save(); c.clip(both);
  c.save(); c.clip(up); c.fillStyle = grad(c, 0, top, 0, y0 + 1.2, [[0, alpha(light(lc, 0.06), 0.5)], [0.45, alpha(dark(lc, 0.12), 0.5)], [1, alpha(dark(lc, 0.5), 0.85)]]); c.fillRect(-30, top - 2, 60, 14); glow(c, 0, y0 - 1.6, 3, 2.6, light(lc, 0.2), 0.3); c.restore();
  c.save(); c.clip(low); softLine(c, `M${-X},${Y} ${lowTop}`, dark(lc, 0.55), 3.6, 0.62); softLine(c, `M${-X},${Y} C${-X * 0.66},${y0 + 9.2 * u + open * 1.05} ${X * 0.66},${y0 + 9.2 * u + open * 1.05} ${X},${Y}`, dark(lc, 0.45), 3.4, 0.4); for (const s of [-1, 1]) glow(c, s * 3.8 * slim, yo + 3.9 * u, 6, 2.8, light(lc, 0.3), 0.42); c.restore();
  if (fin === 'ombre') { glow(c, 0, yo + 3.6, 8, 4.4, light(lc, 0.55), 0.85); glow(c, 0, y0 - 1.6, 6, 3, light(lc, 0.4), 0.7); }
  /* the little folds that run across the lips */
  if (near_) { const d = new Path2D(), l = new Path2D(), k = fin === 'gloss' ? 0.55 : 1; for (let i = 0; i < 34; i++) { const t = (i + rnd(i) * 1.7) / 34 * 2 - 1, x = t * X * 0.94, sag = 1 - t * t, q = i % 2 ? d : l, a0 = yo + 1 + 0.6 * rnd(i + 7), a1 = yo + 1.4 + 5.6 * u * sag * (0.6 + 0.4 * rnd(i + 4)); q.moveTo(x * 0.93, a0); q.quadraticCurveTo(x * 1.02, (a0 + a1) / 2, x * (0.97 + 0.03 * rnd(i + 3)), a1); q.moveTo(x * 0.98, y0 - 0.5); q.quadraticCurveTo(x * 0.97, y0 - 1.6, x * 0.88, y0 - 0.8 - 3 * u * sag * (0.5 + 0.5 * rnd(i + 8))); } stroke(c, d, alpha(dark(lc, 0.5), 0.15 * k), 0.3); stroke(c, l, alpha(light(lc, 0.5), 0.13 * k), 0.26); }
  /* shine, broken up by those folds */
  const sheen = { gloss: 0.72, satin: plain ? 0.14 : bare ? 0.26 : 0.42, matte: 0.08, shimmer: 0.5, ombre: 0.45, lined: 0.36 }[fin], sx = TONE.side * 1.6 * slim;
  softLine(c, `M${-6.4 * slim + sx},${yo + 3.7 * u} Q${sx},${yo + 5 * u} ${5.6 * slim + sx},${yo + 3.7 * u}`, '#ffffff', 2.8 * u, sheen * 0.62);
  if (near_ && fin !== 'gloss') { const h = new Path2D(); for (let i = 0; i < 26; i++) { const t = i / 25 * 2 - 1, x = sx + t * 7 * slim, y = yo + (4.4 - 0.9 * t * t) * u, l = (0.5 + 0.9 * rnd(i + 14)) * (1 - t * t * 0.7); h.moveTo(x, y - l); h.lineTo(x + t * 0.1, y + l * 0.8); } stroke(c, h, `rgba(255,255,255,${sheen * 0.8})`, 0.24); }
  if (fin === 'gloss') { const g = (x, y, w, h_, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(255,255,255,.88)'; c.fill(P(`M${-w},0 Q${-w * 0.4},${-h_} ${w * 0.4},${-h_ * 0.7} Q${w},${-h_ * 0.2} ${w},0 Q${w * 0.3},${h_ * 0.7} ${-w * 0.5},${h_ * 0.6} Q${-w},${h_ * 0.4} ${-w},0Z`)); c.restore(); }; g(sx - 2.6 * slim, yo + 3.6 * u, 2.7 * slim, 0.72, 0.12); g(sx + 3.6 * slim, yo + 3.6 * u, 1.3 * slim, 0.46, -0.16); softLine(c, `M${-4.7 * slim},${top + 1.4} L${-3 * slim},${top + 1.1} M${2.8 * slim},${top + 1.1} L${4.5 * slim},${top + 1.4}`, '#ffffff', 0.9, 0.7); }
  if (fin === 'shimmer') for (let i = 0; i < 46; i++) dot(c, (rnd(i) - 0.5) * 2 * X, top + rnd(i + 20) * (14 + open), 0.12 + rnd(i + 4) * 0.24, i % 2 ? '#ffffff' : light(lc, 0.6));
  c.restore();
  if (fin === 'lined') { stroke(c, up, dark(lc, 0.42), 0.9); stroke(c, low, dark(lc, 0.42), 0.9); }
  /* a thin light ridge above the upper lip, and the line where the lips meet */
  if (near_) for (const s of [-1, 1]) softLine(c, `M${s * 1.2 * slim},${top + 0.8} C${s * 2.4 * slim},${top - 0.7} ${s * 4.2 * slim},${top - 0.8} ${s * 8.6 * slim},${top + 1}`, K.hi, 1.8, 0.13);
  if (open < 2.1) { const line = `M${X + 0.5},${Y - 0.1} ${mid.replace(/,([\d.]+)$/, `,${Y - 0.1}`)}`; softLine(c, line, dark(lc, 0.5), 2.6, 0.4); softLine(c, line, dark(lc, 0.8), 0.95, 0.85); }
  for (const s of [-1, 1]) glow(c, s * (X + 0.6), Y, 2.8, 2.4, K.deep, 0.34);
}
/* the cartoon mouth: two flat shapes, one line and a glint, and always the start of a smile */
function toonMouth(c, cl, look, sm, E) {
  const K0 = skinOf(cl), m = look.makeup, man = cl.jaw === 'sq', plain = !m.lip && man, f = ((cl.f && cl.f.lip) || 1) * (plain ? 0.62 : 0.94), lc = TONE(m.lip || mix(K0.base, K0.pale ? '#e0525c' : '#b8434c', plain ? 0.2 : 0.55)), line = m.lip ? dark(lc, 0.62) : TONE(mix(K0.base, '#4a0f1c', 0.78)), fin = m.lip ? m.fin || (m.gloss ? 'gloss' : 'matte') : 'none';
  const w = lerp(0.35, 1, sm), X = (11.6 + 5.4 * sm) * lerp(1, f, 0.4) * (E.w || 1), u = f * (E.h || 1), y0 = 170.4, open = E.open || 7.4 * Math.max(0, sm - 0.22) / 0.78, Y = (E.w ? 168.4 : 169.2 - 4.4 * w) + (E.y || 0), top = y0 - 4.6 * u + sm * 1.2, k = Math.min(1, X / 13);
  const mid = `C${X * 0.6},${y0 + 1.4} ${4 * k},${y0 + 0.9} 0,${y0 + 1.1} C${-4 * k},${y0 + 0.9} ${-X * 0.6},${y0 + 1.4} ${-X},${Y}`, under = `C${-X * 0.62},${y0 + 1.4 + open * 1.4} ${X * 0.62},${y0 + 1.4 + open * 1.4} ${X},${Y}`;
  const up = P(`M${-X},${Y} C${-X * 0.6},${y0 - 2.2 * u} ${-6 * k},${top} ${-3.4 * k},${top} Q${-1.2 * k},${top} 0,${top + 1.7} Q${1.2 * k},${top} ${3.4 * k},${top} C${6 * k},${top} ${X * 0.6},${y0 - 2.2 * u} ${X},${Y} ${mid}Z`), low = P(`M${-X},${Y} ${under} C${X * 0.62},${y0 + 8.6 * u + open * 1.3} ${-X * 0.62},${y0 + 8.6 * u + open * 1.3} ${-X},${Y}Z`);
  if (open > 0.3) {
    const gap = P(`M${-X},${Y} ${under} ${mid}Z`); c.save(); c.fillStyle = '#5a1024'; c.fill(gap); c.clip(gap);
    c.fillStyle = '#e8606e'; c.beginPath(); c.ellipse(0, y0 + open * 1.25, X * 0.5, open * 0.42, 0, 0, TAU); c.fill(); if (!E.w) { c.fillStyle = '#fffdfa'; c.fill(P(`M-30,${Y - 9} H30 V${y0 + 1} Q0,${y0 + 1.5 + open * 0.62} -30,${y0 + 1}Z`)); } c.restore();
  }
  if (!plain) { c.fillStyle = dark(lc, 0.14); c.fill(up); c.fillStyle = lc; c.fill(low); } else if (open <= 0.3) softLine(c, `M${-X * 0.36},${y0 + 5.6} Q0,${y0 + 7} ${X * 0.36},${y0 + 5.6}`, line, 1.7, 0.6);
  if (fin === 'ombre') { c.save(); c.clip(low); c.fillStyle = light(lc, 0.4); c.beginPath(); c.ellipse(0, y0 + open + 3.6, X * 0.5, 2.6, 0, 0, TAU); c.fill(); c.restore(); }
  if (fin === 'lined') { stroke(c, up, line, 1.1); stroke(c, low, line, 1.1); }
  if (open > 0.3) { stroke(c, `M${-X},${Y} ${under} ${mid}Z`, line, 0.9); } else stroke(c, `M${X + 0.8},${Y - 0.6} ${mid} l-0.8,-0.6`, line, plain ? 1.5 : 1.15);
  const g = { gloss: 0.95, satin: 0.5, shimmer: 0.7, lined: 0.45, ombre: 0.5, none: plain ? 0 : 0.4 }[fin] || 0; if (g) { const sx = TONE.side * 2.4 * k, yy = y0 + 3.9 * u + open * 1.05; c.fillStyle = `rgba(255,255,255,${g})`; c.beginPath(); c.ellipse(sx, yy, 2.7 * k, 0.95 * u, TONE.side * -0.12, 0, TAU); c.fill(); if (fin === 'gloss') dot(c, sx + 4 * k * -TONE.side, yy + 0.1, 0.8, 'rgba(255,255,255,.9)'); }
  if (fin === 'shimmer') { c.save(); const b = new Path2D(); b.addPath(up); b.addPath(low); c.clip(b); for (let i = 0; i < 14; i++) dot(c, (rnd(i) - 0.5) * 2 * X, top + rnd(i + 20) * (12 + open), 0.4 + rnd(i + 4) * 0.4, '#ffffff'); c.restore(); }
}
function drawFeatures(c, cl, look, o) {
  const m = MOODS[look.mood], free = !m || m.sm == null, way = TONE.way, at = (x, y, f) => { c.save(); if (way) { const M = bendAt(x, y, way); c.transform(M.a, M.b, M.c, M.d, M.e, M.f); } f(); c.restore(); };
  at(0, 170, () => drawMouth(c, cl, look, free ? o.smile || 0 : m.sm, free ? {} : m.mouth));
  /* the head is turned, the eyes still look at us */
  const back = way ? -way.turn * 0.032 : 0; if (back) o = { ...o, gx: clamp((o.gx || 0) + back, -1, 1) };
  for (const s of [-1, 1]) at(s * EX, EY, () => drawEye(c, cl, look, s, free ? o : { ...o, lid: Math.max(o.lid || 0, m.lid ? m.lid[s < 0 ? 0 : 1] : 0), gx: (o.gx || 0) * (m.gx ? 0.3 : 1) + (m.gx || 0), gy: (o.gy || 0) + (m.gy || 0) }));
}

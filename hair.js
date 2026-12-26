'use strict';
/* Hair. Every lock has its own saved length (hair.len), so scissors can cut any of them.
   Never change how many locks an existing style or fringe makes: saved looks count on it. */

const HAIR = {
  long: { n: 'Long', flow: 'down', tex: 'str', end: 392, cap: 'part' },
  waves: { n: 'Waves', flow: 'down', tex: 'wave', end: 352, cap: 'part', vol: 5, wide: 1.12 },
  curls: { n: 'Ringlets', flow: 'down', tex: 'curl', end: 300, cap: 'part', vol: 9, wide: 1.2 },
  bob: { n: 'Bob', flow: 'down', tex: 'str', end: 196, cap: 'part', tip: 'under', blunt: 1, vol: 4, wide: 1.08 },
  flip: { n: 'Sixties flip', flow: 'down', tex: 'str', end: 232, cap: 'part', tip: 'flip', vol: 16, part: 14 },
  beehive: { n: 'Beehive', flow: 'down', tex: 'str', end: 206, cap: 'part', tip: 'flip', vol: 58, part: 16 },
  pony: { n: 'High pony', flow: 'pony', tex: 'wave', end: 330, cap: 'slick' },
  pigs: { n: 'Pigtails', flow: 'pig', tex: 'wave', end: 268, cap: 'part' },
  plaits: { n: 'Plaits', flow: 'pig', tex: 'plait', end: 316, cap: 'part' },
  locs: { n: 'Locs', flow: 'down', tex: 'loc', end: 318, cap: 'part', vol: 3, wide: 1.1 },
  knot: { n: 'Top knot', flow: 'none', cap: 'slick', bun: [[0, 26, 27]] },
  buns: { n: 'Space buns', flow: 'none', cap: 'part', bun: [[-43, 44, 23], [43, 44, 23]] },
  afro: { n: 'Afro', flow: 'rad', a0: 140, a1: 400, r: 104, cap: 'coil' },
  puff: { n: 'Rounded curls', flow: 'rad', a0: 158, a1: 382, r: 78, cap: 'coil' },
  mohawk: { n: 'Mohawk', flow: 'rad', a0: 244, a1: 296, r: 116, cap: 'buzz', spike: 1 },
  pixie: { n: 'Pixie', flow: 'down', tex: 'str', end: 142, cap: 'part', part: 22, vol: 3, fringe: 'side', wide: 0.96 },
  quiff: { n: 'Quiff', flow: 'none', cap: 'quiff' },
  buzz: { n: 'Buzz cut', flow: 'none', cap: 'buzz' },
  mermaid: { n: 'Mermaid', flow: 'down', tex: 'wave', end: 470, cap: 'part', vol: 9, wide: 1.26 },
  halfup: { n: 'Half-up bun', flow: 'down', tex: 'wave', end: 330, cap: 'slick', wide: 1.08, bun: [[0, 32, 17]] },
  sidepony: { n: 'Side pony', flow: 'side', tex: 'wave', end: 330, cap: 'part', part: -22 },
  bubble: { n: 'Bubble pony', flow: 'pony', tex: 'bubble', end: 350, cap: 'slick' },
  boxb: { n: 'Box braids', flow: 'down', tex: 'braid', end: 400, cap: 'part', vol: 4, wide: 1.1 },
  crownb: { n: 'Crown braid', flow: 'none', cap: 'part', crown: 1, bun: [[0, 184, 31]] },
  chignon: { n: 'Low bun', flow: 'none', cap: 'part', part: 14, bun: [[0, 186, 36]] },
  curlybob: { n: 'Curly bob', flow: 'down', tex: 'curl', end: 208, cap: 'part', vol: 13, wide: 1.32 },
  finger: { n: 'Finger waves', flow: 'down', tex: 'wave', end: 190, cap: 'part', part: 20, tip: 'under', blunt: 1, vol: 3, wide: 1.02, ridge: 1 },
  slick: { n: 'Slicked back', flow: 'none', cap: 'slick' },
  curltop: { n: 'Curly top', flow: 'none', cap: 'curltop' },
};
const FRINGE = {
  none: { n: 'No bangs' }, full: { n: 'Full bangs' }, curtain: { n: 'Curtain' }, side: { n: 'Side sweep' }, wispy: { n: 'Wispy' },
  micro: { n: 'Micro' }, heavy: { n: 'Heavy blunt' }, choppy: { n: 'Choppy' }, arch: { n: 'Arched' }, other: { n: 'Swept right' }, peek: { n: 'Peekaboo' }, longside: { n: 'Long sweep' }, spiky: { n: 'Spiky' },
};
const SIDES = { none: { n: 'No shave' }, left: { n: 'Left side' }, right: { n: 'Right side' }, both: { n: 'Both sides' } };
const SHAVEART = { none: { n: 'Plain' }, lines: { n: 'Two lines' }, zig: { n: 'Zigzag' }, star: { n: 'Star' }, heart: { n: 'Heart' }, wave: { n: 'Waves' } };
const LONGEST = 560;
const straightBangs = f => f === 'full' || f === 'wispy' || f === 'micro' || f === 'heavy' || f === 'choppy' || f === 'arch' || f === 'spiky';
const colCache = new Map();
/* every strand: which layer it sits in (b = behind, f = front, g = bangs) and the line it hangs along */
function strands(h) {
  const k = h.style + '/' + h.fringe;
  if (colCache.has(k)) return colCache.get(k);
  const S = HAIR[h.style], out = [], W = S.wide || 1, max = LONGEST;
  if (S.flow === 'down') {
    for (let i = 0; i < 22; i++) { const u = -1 + (2 * i) / 21; out.push({ l: 'b', u, y0: 72, max, min: 112, k: [[72, u * 42], [130, u * 53], [200, u * 59 * W], [300, u * 62 * W], [440, u * 62 * W]] }); }
    for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const v = j / 8; out.push({ l: 'f', u: s * (0.78 + v * 0.22), y0: 66, max, min: 112, k: [[66, s * (26 + v * 12)], [88, s * (39 + v * 13)], [112, s * (46 + v * 12)], [150, s * (48 + v * 16 * W)], [200, s * (45 + v * 26 * W)], [270, s * (35 + v * 38 * W)], [440, s * (30 + v * 42 * W)]] }); }
  }
  if (S.flow === 'pony') for (let i = 0; i < 16; i++) { const u = -1 + (2 * i) / 15; out.push({ l: 'b', u: u * 0.5 + 0.5, y0: 34, max, min: 80, k: [[34, 12 + u * 8], [46, 44 + u * 9], [80, 70 + u * 12], [140, 80 + u * 17], [250, 78 + u * 20], [440, 66 + u * 12]] }); }
  if (S.flow === 'pig') for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const v = j / 8; out.push({ l: 'f', side: s, u: s * (0.8 + v * 0.2), y0: 120, max, min: 142, k: [[120, s * (52 + v * 5)], [146, s * (62 + v * 14)], [190, s * (66 + v * 24)], [280, s * (58 + v * 26)], [440, s * (54 + v * 14)]] }); }
  if (S.flow === 'side') for (let j = 0; j < 16; j++) { const v = j / 15; out.push({ l: 'f', side: 1, u: 0.8 + v * 0.2, y0: 128, max, min: 150, k: [[128, 50 + v * 6], [152, 52 + v * 24], [200, 44 + v * 46], [290, 34 + v * 50], [440, 34 + v * 34]] }); }
  const f = S.cap === 'buzz' || S.cap === 'quiff' || S.cap === 'curltop' ? 'none' : h.fringe;
  if (f === 'full' || f === 'wispy') for (let i = 0; i < 17; i++) { if (f === 'wispy' && i % 3 === 1) continue; const u = -1 + (2 * i) / 16; out.push({ l: 'g', u, y0: 54 + u * u * 14, max: 156, min: 80, end: 112 + u * u * 9 + rnd(i) * 3, k: [[54, u * 16], [84, u * 36], [112, u * 43], [156, u * 46]] }); }
  else if (straightBangs(f)) for (let i = 0; i < 21; i++) {
    const u = -1 + i / 10, end = { micro: 92 + u * u * 10 + rnd(i) * 2, heavy: 119 + u * u * 5, choppy: 98 + rnd(i * 3) * 24 + u * u * 6, arch: 111 + u * u * 27 + rnd(i) * 3, spiky: (i % 3 ? 96 : 116) + u * u * 6 }[f];
    out.push({ l: 'g', u, y0: 54 + u * u * 14, max: 160, min: 78, end, k: [[54, u * 17], [84, u * 37], [112, u * 44], [160, u * 48]] });
  }
  if (f === 'curtain') for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const v = j / 7; out.push({ l: 'g', u: s * (0.3 + v * 0.6), y0: 60, max: 178, min: 80, end: 122 + v * 26, k: [[60, s * 1], [76, s * (9 + v * 12)], [96, s * (24 + v * 15)], [122, s * (37 + v * 10)], [150, s * (45 + v * 7)], [178, s * (47 + v * 8)]] }); }
  if (f === 'side') for (let i = 0; i < 15; i++) { const v = i / 14; out.push({ l: 'g', u: -v, y0: 58, max: 160, min: 80, end: 94 + v * 32, k: [[58, 28 - v * 4], [74, 20 - v * 24], [94, 2 - v * 39], [118, -20 - v * 25], [160, -38 - v * 12]] }); }
  if (f === 'other') for (let i = 0; i < 15; i++) { const v = i / 14; out.push({ l: 'g', u: v, y0: 58, max: 164, min: 80, end: 96 + v * 34, k: [[58, -28 + v * 4], [74, -20 + v * 24], [94, -2 + v * 39], [118, 20 + v * 25], [164, 38 + v * 12]] }); }
  if (f === 'peek') for (let i = 0; i < 19; i++) { const v = i / 18; out.push({ l: 'g', u: -v, y0: 57, max: 236, min: 80, end: 150 + v * 40, k: [[57, 27 - v * 4], [74, 16 - v * 24], [96, -4 - v * 36], [130, -12 - v * 39], [170, -20 - v * 33], [236, -30 - v * 24]] }); }
  if (f === 'longside') for (let i = 0; i < 17; i++) { const v = i / 16; out.push({ l: 'g', u: -v, y0: 57, max: 220, min: 80, end: 122 + v * 56, k: [[57, 27 - v * 4], [74, 17 - v * 25], [96, -6 - v * 37], [122, -30 - v * 20], [160, -44 - v * 10], [220, -48 - v * 8]] }); }
  /* smooth hair gathers into locks: each hair knows its lock (c) and the line down the middle of it (m) */
  if (S.flow === 'down' && (S.tex === 'str' || S.tex === 'wave') && !S.blunt) for (const [l, n] of [['b', 4], ['f', 3]]) {
    const own = out.filter(s => s.l === l); own.forEach((s, i) => { const at = l === 'f' ? Math.floor((i % 9) / n) * n + (i < 9 ? 0 : 9) : Math.floor(i / n) * n; s.c = at / n + (l === 'b' ? 9 : 0); s.m = own[Math.min(own.length - 1, at + 1)].k; s.edge = i === at; });
  }
  colCache.set(k, out);
  return out;
}
const defLen = (h, col, i) => (col.end ? col.end : (() => { const S = HAIR[h.style], j = S.blunt ? 2 : 14; return S.end + (rnd(i + 3) - 0.5) * j + (col.l === 'b' && S.end > 220 ? 10 : 0) - (col.l === 'f' && S.end > 260 ? 26 * (1 - Math.abs(col.u)) * 3 : 0); })());
const RADN = 40;
function newHair(style, prev) {
  const S = HAIR[style], h = { style, fringe: S.fringe || (S.flow === 'rad' ? 'none' : prev && prev.fringe) || 'none', color: prev ? prev.color : '#3a231d', tips: prev ? prev.tips : null, dye: {}, len: [], rad: [], side: (prev && prev.side) || 'none', art: (prev && prev.art) || 'none' };
  fillHair(h);
  return h;
}
function fillHair(h) { const S = HAIR[h.style]; h.len = strands(h).map((s, i) => Math.round(defLen(h, s, i))); h.rad = S.flow === 'rad' ? Array.from({ length: RADN }, (_, i) => Math.round(S.r + (rnd(i) - 0.5) * 7 - (S.spike ? Math.abs(i / (RADN - 1) - 0.5) * 30 : 0))) : []; }
function setFringe(h, f) { const keep = strands(h).map((s, i) => [s.l, h.len[i]]).filter(([l]) => l !== 'g').map(x => x[1]); h.fringe = f; h.len = strands(h).map((s, i) => (s.l === 'g' ? Math.round(s.end) : keep[i])); }

/* ---------- salon haircuts: each one decides a length for every lock ---------- */
const CUTS = {
  blunt: { n: 'Blunt', f: (B) => B }, layers: { n: 'Long layers', f: (B, s, v, i) => (s.l === 'b' ? B - rnd(i) * 26 : B - 74 * (1 - v)) },
  frame: { n: 'Face framing', f: (B, s, v) => (s.l === 'b' ? B : lerp(172, B, v)) }, ucut: { n: 'U-cut', f: (B, s) => B - 46 * s.u * s.u }, vcut: { n: 'V-cut', f: (B, s) => B + 26 - 104 * Math.abs(s.u) },
  aline: { n: 'Angled', f: (B, s, v) => (s.l === 'b' ? B - 24 - 26 * (1 - Math.abs(s.u)) : B + 16 - v * 14) }, asym: { n: 'One side long', f: (B, s) => B + s.u * 62 },
  shag: { n: 'Shag', f: (B, s, v, i) => (s.l === 'b' ? B - rnd(i) * 58 : lerp(150, B - 24, v) - rnd(i + 4) * 22) }, wolf: { n: 'Wolf cut', f: (B, s, v, i) => (s.l === 'b' ? (Math.abs(s.u) < 0.62 ? B + 22 - rnd(i) * 30 : 206 - rnd(i) * 26) : 146 + v * 40 + rnd(i) * 16) },
  mullet: { n: 'Mullet', f: (B, s, v, i) => (s.l === 'b' ? B + 6 - rnd(i) * 20 : 134 + v * 14 + rnd(i) * 7) }, hime: { n: 'Princess cut', f: (B, s) => (s.l === 'b' ? B : 184) }, choppy: { n: 'Choppy', f: (B, s, v, i) => B - rnd(i * 3) * 48 }, feather: { n: 'Feathered', f: (B, s, v, i) => (s.l === 'b' ? B - 20 * rnd(i) : 160 + (B - 160) * v * v) },
};
const SHAPES = {
  round: { n: 'Round', f: B => B }, flat: { n: 'Flat top', f: (B, a) => (Math.sin(a) < -0.35 ? Math.min(B * 1.3, (B * 0.86) / -Math.sin(a)) : B * 0.72) }, taper: { n: 'Tapered', f: (B, a) => lerp(64, B * 1.08, clamp((0.25 - Math.sin(a)) / 1.1, 0, 1)) },
  heart: { n: 'Heart', f: (B, a) => B * (0.72 + 0.36 * Math.abs(Math.cos(a)) * (Math.sin(a) < 0 ? 1.15 : 0.4) + (Math.sin(a) < -0.96 ? -0.05 : 0)) }, slant: { n: 'Slanted', f: (B, a) => (Math.sin(a) < -0.2 ? B * (0.92 - 0.3 * Math.cos(a) * -Math.sin(a)) : B * 0.72) }, wide: { n: 'Side puffs', f: (B, a) => B * (0.66 + 0.5 * Math.abs(Math.cos(a))) },
};
function salonCut(h, id) {
  const S = HAIR[h.style], all = strands(h);
  if (S.flow === 'rad') { const B = Math.max(84, h.rad.reduce((a, b) => a + b, 0) / h.rad.length); if (SHAPES[id]) h.rad = h.rad.map((_, i) => Math.round(clamp(SHAPES[id].f(B, radA(S, i)), 60, 134) + (rnd(i) - 0.5) * 3)); return; }
  const now = all.map((s, i) => (s.l === 'g' ? 0 : h.len[i])).filter(Boolean), short = { blunt: 0, aline: 196, asym: 214, choppy: 190 }[id], B = Math.max(short == null ? 268 : short, now.reduce((a, b) => a + b, 0) / (now.length || 1));
  h.len = all.map((s, i) => (s.l === 'g' ? h.len[i] : Math.round(clamp(CUTS[id].f(B, s, s.l === 'f' ? clamp((Math.abs(s.u) - 0.78) / 0.22, 0, 1) : 0, i), s.min, s.max))));
}
const gone = (h, s) => { const d = h.side || 'none'; if (d === 'none' || s.l === 'g' || s.side) return false; const at = s.u > 0 ? 'right' : 'left'; return (d === 'both' || d === at) && (s.l === 'f' || Math.abs(s.u) > 0.6); };
const canShave = h => { const S = HAIR[h.style]; return S.flow === 'down' || (S.flow === 'none' && (S.cap === 'part' || S.cap === 'slick')); };

/* ---------- shape of a lock ---------- */
function strandX(S, col, y, end) {
  let x = key(col.k, y);
  if (col.l === 'g') return x;
  const ramp = clamp((y - 118) / 60, 0, 1), s = Math.sign(col.u) || 1;
  if (S.tex === 'wave') x += (S.ridge ? 3.4 : 6.5) * ramp * Math.sin(y / (S.ridge ? 9 : 18) + col.u * 1.4);
  if (S.tex === 'curl') x += 5 * ramp * Math.sin(y / 9 + col.u * 14);
  if (col.m && end > 215) {
    const r = clamp((y - 146) / 130, 0, 1), z = clamp((y - end + 120) / 120, 0, 1), wave = S.tex === 'wave';
    x += (key(col.m, y) - key(col.k, y)) * z * z * (wave ? 0.6 : 0.74); /* the lock closes toward its tip */
    x += r * ((wave ? 3 : 5) * Math.sin(y / 47 + col.c * 2.4) + 1.3 * Math.sin(y / 27 + col.u * 37));
  }
  const q = clamp((y - (end - 40)) / 40, 0, 1);
  if (S.tip === 'flip') x += s * 22 * q * q;
  if (S.tip === 'under') x -= s * 13 * q * q;
  return x;
}
function strandPts(S, col, from, end) { const a = []; for (let y = from; ; y = Math.min(end, y + 6)) { a.push([strandX(S, col, y, end), y]); if (y >= end) break; } return a; }
const hairInk = c => (TOON ? (lum(c) < 0.13 ? light(c, 0.24) : dark(c, 0.55)) : dark(c, lum(c) < 0.25 ? 0.8 : 0.66));
const hairLine = c => (lum(c) < 0.18 ? light(c, 0.2) : dark(c, 0.42));
const shineA = c => { const l = lum(c); return l < 0.2 ? 0.2 : l < 0.5 ? 0.3 : 0.5; };
function strandColor(h, i) { const c = h.dye[i] || h.color, v = rnd(i * 7 + 2); if (TOON) return c; return v > 0.5 ? light(c, (v - 0.5) * 0.12) : dark(c, (0.5 - v) * 0.26); }
function strandFill(c, h, i, y0, end, deep = 0) {
  const base = dark(strandColor(h, i), deep);
  if (!h.tips) return base;
  return grad(c, 0, Math.max(y0, end - 95), 0, end - 8, [[0, base], [1, dark(h.tips, deep)]]);
}
/* smooth hair: a body of color, then many fine hairs, then light catching the bends */
function tress(c, h, S, list, deep) {
  if (TOON) { /* every lock is one flat shape with a pointed end; a line shows where one lies over the next */
    const bang = list[0][0].l === 'g', w0 = bang ? 5.2 : 6.4, tp = S.blunt || (h.fringe === 'heavy' && bang) ? 9 : bang ? 20 : 52, Q = [];
    for (const [s, i, e] of list) { const pts = strandPts(S, s, s.y0, e); if (pts.length < 2) continue; const len = e - s.y0, p = limb(pts, t => w0 * Math.pow(clamp(((1 - t) * len + 1.5) / tp, 0.05, 1), 0.75) * (bang ? 0.7 + 0.3 * Math.min(1, t * 3) : 1)); c.fillStyle = strandFill(c, h, i, s.y0, e, deep); c.fill(p); Q.push([pts, i, s]); }
    const T = new Path2D(); Q.forEach(([pts, i, s], n) => { if (n % 2 && !bang) return; const m = pts.length - 1, a = Math.floor(m * (bang ? 0.3 : 0.1 + 0.25 * rnd(i + 3))), b = Math.ceil(m * (0.72 + 0.26 * rnd(i + 8))); for (let k = a; k <= b; k++) { const x = pts[k][0] - w0 * 0.62, y = pts[k][1]; k > a ? T.lineTo(x, y) : T.moveTo(x, y); } });
    c.save(); onTop(c); stroke(c, T, alpha(hairInk(h.color), deep ? 0.45 : 0.72), inkW() * 0.68); c.restore(); return;
  }
  const near_ = FINE && ZOOM > 2.6, thin = near_ ? 0.6 : 1, n = near_ ? 19 : FINE ? 9 : 3, bang = list[0][0].l === 'g', w0 = bang ? 4.6 : S.flow === 'pig' || S.flow === 'side' ? 5.4 : 6, D = new Path2D(), L = new Path2D(), B = new Path2D(), G = [new Path2D(), new Path2D()], tp = S.blunt || h.fringe === 'heavy' && bang ? 8 : list[0][0].m ? 62 : 34;
  for (const [s, i, e] of list) {
    const pts = strandPts(S, s, s.y0, e), m = pts.length - 1; if (m < 1) continue;
    const nor = pts.map((_, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(m, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const len = e - s.y0, wid = t => w0 * Math.pow(clamp(((1 - t) * len + 2) / tp, 0.1, 1), 0.7) * (bang ? 0.7 + 0.3 * Math.min(1, t * 3) : 1);
    c.fillStyle = strandFill(c, h, i, s.y0, e, deep); c.fill(limb(pts, wid));
    const own = h.dye[i] || h.tips ? new Path2D() : null, lim = s.edge || Math.abs(s.u) > 0.86 ? 0.94 : 1.2; /* the outermost locks keep their hairs inside, or they read as an outline */
    for (let j = 0; j < n; j++) {
      const r = rnd(i * 17 + j * 5), off = clamp(((j / (n - 1)) * 2 - 1) * 1.22 + (r - 0.5) * 0.4, -lim, lim), stop = m - Math.round((S.blunt ? 0.6 : 3.6) * r * r * (len > 60 ? 1 : 0.4)), p = j % 3 === 0 ? L : j % 3 === 1 ? D : own || B;
      let open = [false, false], was = -1, px = 0, py = 0;
      for (let k = 0; k <= stop; k++) {
        const t = k / m, o = off * wid(t) * (S.blunt ? 1 : 1 + 0.25 * t), x = pts[k][0] + nor[k][0] * o, y = pts[k][1] + nor[k][1] * o;
        k ? p.lineTo(x, y) : p.moveTo(x, y);
        if (j % 2 === 0) {
          const yy = pts[k][1], r2 = rnd(i * 5 + j * 13 + 2), lit = bang ? 1 - Math.abs(t - 0.46 - (r2 - 0.5) * 0.12) / 0.26 : S.tex === 'wave' ? (yy > 112 ? clamp((yy - 112) / 46, 0, 1) * 1.6 - 1.6 + Math.sin(yy / (S.ridge ? 9 : 18) + s.u * 1.4 + 1.2 + (r2 - 0.5) * 1.1) : -1) : Math.max(1 - Math.abs(yy - 166 - (r2 - 0.5) * 34) / 40, s.m ? 0.8 - Math.abs(yy - 292 - (r2 - 0.5) * 46 - (s.c % 3) * 9) / 52 : -1);
          for (const g of [0, 1]) { if (lit > (g ? 0.62 : 0.16) + r * 0.22) { if (!open[g]) { const z = was < lit ? clamp(((g ? 0.62 : 0.16) + r * 0.22 - was) / (lit - was), 0, 1) : 1; k ? G[g].moveTo(lerp(px, x, z), lerp(py, y, z)) : G[g].moveTo(x, y); } G[g].lineTo(x, y); open[g] = true; } else { if (open[g]) { const z = clamp((was - (g ? 0.62 : 0.16) - r * 0.22) / (was - lit || 1), 0, 1); G[g].lineTo(lerp(px, x, z), lerp(py, y, z)); } open[g] = false; } }
          was = lit; px = x; py = y;
        }
      }
    }
    if (own) stroke(c, own, alpha('#fff4e8', 0.12), 0.7 * thin);
  }
  const a = shineA(h.color);
  if (list[0][0].m) { /* shade between the locks, and a soft light down the middle of each */
    const E = new Path2D(), M = new Path2D(); list.forEach(([s, , e], q) => { if (e < 190) return; const p = s.edge && q ? E : !s.edge && list[q - 1] && list[q - 1][0].edge ? M : null; if (p) strandPts(S, s, Math.max(s.y0, 128), e - 6).forEach(([x, y], k) => (k ? p.lineTo(x - 3, y) : p.moveTo(x - 3, y))); });
    c.save(); onTop(c); for (const [w, t] of [[9, 0.1], [5.5, 0.16], [2.6, 0.26]]) stroke(c, E, alpha(hairInk(h.color), t), w); for (const [w, t] of [[8, 0.05], [4, 0.07]]) stroke(c, M, alpha(light(h.color, 0.7), t + a * 0.08), w); c.restore();
  }
  stroke(c, B, alpha(h.color, 0.8), 0.9 * thin); stroke(c, D, alpha(hairInk(h.color), 0.42), 0.75 * thin); stroke(c, L, alpha('#fff0de', a * 0.55), 0.6 * thin);
  const lit = mix(light(h.color, 0.62), '#ffd2a6', 0.3); c.save(); onTop(c); const lamp = LIT ? 0.4 : 1; stroke(c, G[0], alpha(lit, lamp * a * (deep ? 0.34 : 0.62)), 1.1 * thin); stroke(c, G[1], alpha(lit, lamp * a * (deep ? 0.4 : 0.95)), 0.8 * thin); c.restore();
}
/* tight spirals: each turn is a ribbon sweeping across the front, with the far side dark behind it */
function ringlet(c, h, S, list, deep) {
  const R = 7.6, turn = 5.6 * TAU;
  for (const [s, i, e] of list) {
    const base = dark(strandColor(h, i), deep), mid = [], n = FINE ? 7 : 4, edge = alpha(hairInk(h.color), 0.75);
    for (let y = s.y0; y < e - 2; y += 5) mid.push([strandX(S, s, y, e), y]); if (mid.length < 2) continue;
    c.fillStyle = dark(base, 0.42); c.fill(limb(mid, t => 6.4 * clamp((1 - t) * 6 + 0.3, 0, 1)));
    const A = new Path2D(), T = new Path2D(), D = new Path2D(), L = new Path2D();
    for (let y0 = s.y0 + (rnd(i) - 1) * turn; y0 < e; y0 += turn / 3) {
      const at = (t, o) => { const a = lerp(-1.65, 1.65, t), y = y0 + (t - 0.5) * 17 + o, z = clamp((e - y) / 26 + 0.25, 0.2, 1); return [strandX(S, s, clamp(y, s.y0, e), e) + R * Math.sin(a) * z, Math.min(y + 2.4 * Math.cos(a), e + 3)]; };
      if (y0 + 8 < s.y0) continue;
      const pts = []; for (let k = 0; k <= n; k++) pts.push(at(k / n, 0));
      (h.tips && y0 > e - 62 ? T : A).addPath(limb(pts, t => 0.7 + 5 * Math.pow(Math.sin(Math.PI * clamp(t * 0.92 + 0.04, 0, 1)), 0.7)));
      if (TOON) { const [x0, a0] = at(0.04, 1), [x1, a1] = at(0.5, 5.4), [x2, a2] = at(0.96, 1); D.moveTo(x0, a0); D.quadraticCurveTo(2 * x1 - (x0 + x2) / 2, 2 * a1 - (a0 + a2) / 2, x2, a2); } else if (FINE) for (const o of [-3.4, -1.6, 1.4, 3.2, 4.8]) { const q = o === -1.6 || o === 1.4 ? L : D, [x0, a0] = at(0.08, o * 0.3), [x1, a1] = at(0.5, o), [x2, a2] = at(0.94, o * 0.3); q.moveTo(x0, a0); q.quadraticCurveTo(2 * x1 - (x0 + x2) / 2, 2 * a1 - (a0 + a2) / 2, x2, a2); }
    }
    c.fillStyle = base; c.fill(A); if (h.tips) { c.fillStyle = dark(mix(base, h.tips, 0.88), deep * 0.4); c.fill(T); }
    stroke(c, D, TOON ? edge : alpha(hairInk(h.color), 0.42), TOON ? inkW() * 0.7 : 0.7); if (!TOON) stroke(c, L, alpha(mix(light(h.color, 0.6), '#ffd2a6', 0.3), shineA(h.color) * (deep ? 0.3 : 0.75)), 0.8);
  }
}
/* plaited rope along any line of points */
/* one link of a braid, drawn at size 1 and stretched to fit, with its shading remembered for each color */
const LINK = P('M-.9,0 C-.6,-.62 .6,-.6 1,0 C.6,.62 -.6,.6 -.9,0Z'), PLY = P('M-.7,-.192 Q0,-.48 .8,-.16 M-.7,-.072 Q0,-.18 .8,-.06 M-.7,.06 Q0,.15 .8,.05 M-.7,.18 Q0,.45 .8,.15');
const linkMemo = new Map();
function linkInk(c, f) {
  let v = linkMemo.get(f); if (v) return v; if (linkMemo.size > 400) linkMemo.clear();
  v = TOON ? { g: f, e: hairInk(f), p: alpha(hairInk(f), 0.5) } : { g: grad(c, 0, -0.6, 0, 0.6, [[0, dark(f, 0.12)], [0.35, light(f, 0.16)], [1, dark(f, 0.5)]]), e: alpha(dark(f, 0.75), 0.6), p: alpha(dark(f, 0.6), 0.4) };
  linkMemo.set(f, v); return v;
}
function link(c, x, y, a, s, z, f, fine) {
  const I = linkInk(c, f);
  c.save(); c.translate(x, y); c.rotate(a); c.translate(0, s * z * 0.34); c.rotate(s * -0.62); c.scale(z, z);
  c.fillStyle = I.g; c.fill(LINK); stroke(c, LINK, I.e, (TOON ? Math.min(inkW() * 0.9, z * 0.16) : 0.6) / z); if (fine && !TOON) stroke(c, PLY, I.p, 0.5 / z);
  c.restore();
}
/* thin braids have thousands of links, so they are laid down in ready-made runs of four */
const runMemo = new Map();
function runOf(f, w) {
  const k = ZOOM > 4.5 ? 6 : Math.max(1, Math.ceil(ZOOM)), id = f + '|' + w + '|' + k; let v = runMemo.get(id); if (v) return v;
  if (runMemo.size > 240) runMemo.clear();
  const cv = document.createElement('canvas'), L = w * 4.4, H = w * 3; cv.width = Math.ceil(L * k); cv.height = Math.ceil(H * k);
  const g = cv.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 4; i++) link(g, w * 1.2 + i * w * 0.62, H / 2, 0, i % 2 ? 1 : -1, w, f, w > 5);
  runMemo.set(id, v = { cv, w: cv.width / k, h: cv.height / k }); return v;
}
function braidAlong(c, pts, w, col, tip) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  let i = 1; const T = L[L.length - 1], step = w * 0.62, at = d => { while (i < L.length - 1 && L[i] < d) i++; const t = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), a = pts[i - 1], b = pts[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const size = d => lerp(1, 0.72, d / Math.max(T, 200)), ink = d => tip ? mix(col, tip, Math.round(clamp((d - T + 95) / 80, 0, 1) * 12) / 12) : col;
  let d = 0, k = 0;
  if (w < 8) for (; d + step * 4 < T; ) { const [x, y, a] = at(d), z = size(d), r = runOf(ink(d), w); c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); c.drawImage(r.cv, -w * 1.2, -w * 1.5, r.w, r.h); c.restore(); d += step * 4 * z; }
  for (; d < T; d += step, k++) { const [x, y, a] = at(d); link(c, x, y, a, k % 2 ? 1 : -1, w * size(d), ink(d), FINE && w > 5); }
}
const pearlTie = (c, x, y, r) => { oval(c, x, y, r, r * 0.6, 0, '#a5173a'); oval(c, x - r * 0.2, y - r * 0.15, r * 0.6, r * 0.24, 0, 'rgba(255,255,255,.35)'); };

/* while cutting, only the locks near the scissors are painted again: SLICE is that range of x */
let SLICE = null;
const spanMemo = new WeakMap();
function near(s) { if (!SLICE) return true; let v = spanMemo.get(s); if (!v) { const xs = s.k.map(p => p[1]); v = [Math.min(...xs) - 26, Math.max(...xs) + 26]; spanMemo.set(s, v); } return v[1] > SLICE[0] - 14 && v[0] < SLICE[1] + 14; }
function drawStrands(c, h, layer) {
  const S = HAIR[h.style], list = strands(h).map((s, i) => [s, i, h.len[i]]).filter(([s, , e]) => s.l === layer && e > s.y0 + 6 && !gone(h, s) && (near(s) || HAIR[h.style].tex === 'plait' || HAIR[h.style].tex === 'bubble')), deep = layer === 'b' && S.flow === 'down' ? 0.24 : 0;
  if (!list.length) return;
  if (layer !== 'g') {
    if (S.tex === 'plait') { for (const s of [-1, 1]) { const q = list.filter(([z]) => z.side === s); if (!q.length) continue; const [z, i] = q[4] || q[0], e = Math.max(...q.map(v => v[2])), T = { ...S, tex: 'str' }, stop = Math.max(z.y0 + 16, e - 20); const end = strandX(T, z, stop, e); tress(c, h, { ...T, flow: 'x' }, q.slice(3, 6).map(([a, b]) => [{ ...a, y0: stop - 4 }, b, e + 2]), 0); braidAlong(c, strandPts(T, z, z.y0, stop), 14, h.dye[i] || h.color, h.tips); pearlTie(c, end, stop, 7); } return; }
    if (S.tex === 'braid') { list.forEach(([s, i, e]) => { if (i % 2 && layer === 'b') return; braidAlong(c, strandPts(S, s, s.y0, e), 5.4, dark(strandColor(h, i), deep), h.tips && dark(h.tips, deep)); if (i % 7 === 0 && e > 170) for (const y of [e - 14, e - 60]) if (y > 150) { const x = strandX(S, s, y, e); c.fillStyle = grad(c, x - 4, 0, x + 4, 0, [[0, '#8a6420'], [0.35, '#fbe6a4'], [1, '#a8741d']]); c.fillRect(x - 4, y - 3, 8, 6); } }); return; }
    if (S.tex === 'curl') { ringlet(c, h, S, layer === 'b' ? list.filter((_, i) => i % 2 === 0) : list.filter((_, i) => i % 3 !== 1), deep); return; }
    if (S.tex === 'loc') {
      list.forEach(([s, i, e]) => {
        if (i % 2) return; const pts = strandPts(S, s, s.y0, e), p = limb(pts, t => 5.2 - 0.9 * Math.sin(t * 40 + i) * 0.3, true), f = strandColor(h, i);
        c.fillStyle = strandFill(c, h, i, s.y0, e, deep); c.fill(p); if (TOON) { const q = new Path2D(); for (let y = s.y0 + 8; y < e; y += 9) { const x = strandX(S, s, y, e); q.moveTo(x - 4.4, y - 1.6); q.quadraticCurveTo(x, y + 1.6, x + 1.6, y + 0.8); } stroke(c, q, alpha(hairInk(f), 0.7), inkW() * 0.6); stroke(c, p, hairInk(f), inkW() * 0.8); } else { c.save(); c.clip(p); c.translate(-1.4, 0); softLine(c, p, '#12040c', 6, 0.75); c.translate(0.4, 0); softLine(c, poly(pts, false), light(f, 0.5), 3, 0.5);
        const q = new Path2D(); for (let y = s.y0 + 6; y < e; y += 4.4) { const x = strandX(S, s, y, e); q.moveTo(x - 5, y - 1.6); q.quadraticCurveTo(x, y + 1.8, x + 6.4, y + 0.6); } stroke(c, q, alpha(hairInk(f), 0.42), 0.9); c.restore(); }
        if (i % 6 === 0 && e > 170) { const y = e - 18, x = strandX(S, s, y, e); c.fillStyle = grad(c, x - 6, 0, x + 6, 0, [[0, '#8a6420'], [0.35, '#fbe6a4'], [1, '#a8741d']]); c.fillRect(x - 5.8, y - 4, 11.6, 8); }
      }); return;
    }
    if (S.tex === 'bubble') {
      const e = Math.max(...list.map(q => q[2])), mid = list[8] || list[0], X = y => key(mid[0].k, y); let y = 44; c.fillStyle = dark(h.color, 0.12); c.fill(limb([[9, 38], [18, 34], [30, 36], [44, 47]], t => 6 + 2 * t));
      tress(c, h, { ...S, tex: 'str' }, list.slice(4, 12).map(([a, b]) => [{ ...a, y0: Math.max(60, e - 40) }, b, e]), 0);
      for (let k = 0; y < e - 26; k++) { const r = 21 - k * 1.1, ny = Math.min(e - 12, y + r * 2), cy = (y + ny) / 2, x = X(cy), col = h.tips ? mix(h.dye[k] || h.color, h.tips, clamp((cy - e + 120) / 90, 0, 1)) : h.dye[k] || h.color; c.save(); c.translate(x, cy); c.rotate(Math.atan2(X(ny) - X(y), ny - y) * -1); hairBall(c, 0, 0, r * 0.92, (ny - y) / 2 + 2, col, 1); c.restore(); pearlTie(c, X(ny), ny, 6.4); y = ny; }
      return;
    }
  }
  c.save();
  if (layer !== 'g' && FINE && !TOON) { /* single hairs lift off the outside and find their way back, so the outline stays soft */
    const q = new Path2D(), near_ = ZOOM > 2.4; list.forEach(([s, i, e]) => { if (Math.abs(s.u) < (layer === 'f' ? 0.93 : 0.8)) return; const d = Math.sign(s.u), m = near_ ? 15 : 6; for (let z = 0; z < m; z++) { const k = i * 13 + z * 3, y = lerp(s.y0 + 26, e - 8, rnd(k)), x = strandX(S, s, y, e), x1 = strandX(S, s, y + 8, e); hairTo(q, x + d * 4.6, y, Math.atan2(8, x1 - x) - d * (0.04 + 0.2 * rnd(k + 1) ** 2), 9 + 22 * rnd(k + 2), near_ ? 0.2 : 0.42, d * (0.05 + 0.2 * rnd(k + 5))); } });
    c.fillStyle = alpha(h.color, 0.5); c.fill(q);
  }
  tress(c, h, S, list, deep); c.restore();
}
/* a rounded mass of smooth hair: buns and bubbles */
function hairBall(c, x, y, rx, ry, col, down) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (TOON) { const q = new Path2D(), k = hairInk(col); c.fillStyle = col; c.fill(p); c.save(); c.clip(p); if (down) for (const u of [-0.55, 0, 0.55]) { q.moveTo(x + u * rx * 0.4, y - ry); q.quadraticCurveTo(x + u * rx * 1.9, y, x + u * rx * 0.4, y + ry); } else for (const [a, r] of [[0.4, 0.42], [2.5, 0.66], [4.6, 0.8]]) { q.moveTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); q.quadraticCurveTo(x + Math.cos(a + 0.9) * rx * r * 1.3, y + Math.sin(a + 0.9) * ry * r * 1.3, x + Math.cos(a + 1.8) * rx * r, y + Math.sin(a + 1.8) * ry * r); } stroke(c, q, alpha(k, 0.75), inkW() * 0.75); c.fillStyle = alpha('#3a0f4a', 0.2); const z = new Path2D(); z.rect(x - 200, y - 200, 400, 400); z.ellipse(x - rx * 0.22, y - ry * 0.2, rx, ry, 0, 0, TAU); c.fill(z, 'evenodd'); c.restore(); oval(c, x - rx * 0.36, y - ry * 0.46, rx * 0.26, ry * 0.13, -0.5, alpha('#ffffff', 0.55)); stroke(c, p, k, inkW()); return; }
  c.fillStyle = halo(c, x - rx * 0.3, y - ry * 0.36, Math.max(rx, ry) * 1.4, [[0, light(col, 0.2)], [0.45, col], [1, dark(col, 0.55)]]); c.fill(p); c.save(); c.clip(p);
  const n = FINE ? 26 : 8, D = new Path2D(), L = new Path2D();
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, q = i % 2 ? D : L; if (down) { q.moveTo(x + u * rx * 0.3, y - ry); q.quadraticCurveTo(x + u * rx * 1.7, y, x + u * rx * 0.3, y + ry); } else { const a = i * 0.9, r = lerp(0.12, 1, i / n); q.moveTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); q.bezierCurveTo(x + Math.cos(a + 0.8) * rx * r * 1.12, y + Math.sin(a + 0.8) * ry * r * 1.12, x + Math.cos(a + 1.7) * rx * r * 1.1, y + Math.sin(a + 1.7) * ry * r * 1.1, x + Math.cos(a + 2.5) * rx * r * 0.94, y + Math.sin(a + 2.5) * ry * r * 0.94); } }
  stroke(c, D, alpha(hairInk(col), 0.4), 0.8); stroke(c, L, alpha(light(col, 0.6), shineA(col)), 0.7); softLine(c, p, hairInk(col), rx * 0.4, 0.4); glow(c, x - rx * 0.32, y - ry * 0.42, rx * 0.5, ry * 0.3, light(col, 0.7), shineA(col) * 1.1, -0.4); c.restore();
}
function drawBuns(c, h) {
  const S = HAIR[h.style];
  (S.bun || []).forEach(([x, y, r], k) => { const col = h.dye[2000 + k] || (h.tips ? mix(h.color, h.tips, 0.5) : h.color); hairBall(c, x, y, r, r * 0.94, col); if (FINE && !TOON) { const q = new Path2D(); for (let i = 0; i < 14; i++) { const a = rnd(i + k * 5) * TAU; q.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.86); q.quadraticCurveTo(x + Math.cos(a + 0.2) * r * 1.12, y + Math.sin(a + 0.2) * r * 1.08, x + Math.cos(a + 0.5) * r * 1.1, y + Math.sin(a + 0.5) * r * 1.06); } stroke(c, q, alpha(col, 0.7), 0.6); } });
}
const radA = (S, i) => (lerp(S.a0, S.a1, i / (RADN - 1)) * Math.PI) / 180;
const RC = [0, 116];
/* one springy coil: a few hairs wound together, dark at the back and catching light at the front. Made once per color */
const coilMemo = new Map(), coilRes = () => (ZOOM > 6 ? 8 : ZOOM > 3.4 ? 5 : ZOOM > 2.2 ? 3 : ZOOM > 1 ? 2 : 1);
function coilOf(col, v) {
  const k = coilRes(), id = col + v + '|' + k; let cv = coilMemo.get(id); if (cv) return cv; if (coilMemo.size > 260) coilMemo.clear();
  cv = stampCv(20 * k, 10 * k); const g = cv.getContext('2d'); g.scale(k, k); g.translate(10, 5); g.lineCap = 'round';
  const R = 2 + rnd(v + 3) * 1.3, turns = 3.2 + rnd(v + 8) * 1.7, half = 6 + rnd(v + 2) * 2.4, B = new Path2D(), F = new Path2D(), F2 = new Path2D(), H = new Path2D(), N = 74, hot = 0.45 + 0.5 * rnd(v + 90);
  for (let j = 0; j < 6; j++) { let was = null; const ph = (j - 2.5) * 0.2, rr = R * (0.84 + 0.3 * rnd(v * 7 + j)); for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * TAU + ph, e = Math.sin(Math.PI * Math.min(1, 0.16 + t * 1.02)) ** 0.5, x = lerp(-half, half, t) + 0.9 * Math.cos(a + 0.6), y = rr * e * Math.sin(a) + 0.7 * Math.sin(t * 3 + v), z = Math.cos(a), q = z < -0.1 ? B : j % 2 ? F : F2; if (was) { q.moveTo(was[0], was[1]); q.lineTo(x, y); if (z > hot && j > 0 && j < 5) { H.moveTo(was[0], was[1]); H.lineTo(x, y); } } was = [x, y]; } }
  stroke(g, B, dark(col, 0.6), 0.55); stroke(g, F, dark(col, 0.34), 0.62); stroke(g, F2, col, 0.5); stroke(g, H, alpha(mix(light(col, 0.5), '#ffd2a6', 0.25), 0.12 + shineA(col) * 0.62), 0.32);
  cv = stampOf(cv); coilMemo.set(id, cv); return cv;
}
/* a tuft of such coils, all growing roughly the same way (to the right here), so an afro is a few hundred stamps and not thousands */
const tuftMemo = new Map();
function tuftOf(col, v) {
  const k = coilRes(), id = col + v + '|' + k; let cv = tuftMemo.get(id); if (cv) return cv; if (tuftMemo.size > 420) tuftMemo.clear();
  cv = stampCv(40 * k, 40 * k); const g = cv.getContext('2d'); g.scale(k, k); g.translate(20, 20);
  for (let j = 0; j < 4; j++) { const q = v * 41 + j * 13, a = rnd(q) * TAU, d = Math.sqrt(rnd(q + 1)) * 10, z = 0.7 + 0.44 * rnd(q + 2); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate((rnd(q + 4) - 0.5) * 2.2); g.scale(z, z); g.drawImage(coilOf(col, (v + j) % 6), -10, -5, 20, 10); g.restore(); }
  cv = stampOf(cv); tuftMemo.set(id, cv); return cv;
}
/* afros and curly tops: a dark inside, then layer over layer of coils, each layer a little lighter */
/* shades that are nearly the same share one set of stamps */
const about = f => '#' + rgb(f).map(v => Math.min(255, Math.round(v / 14) * 14).toString(16).padStart(2, '0')).join('');
function coils(c, puffs, h) {
  if (TOON) { /* a cloud of round curls, with a little swirl in some of them */
    const D = new Map(), q = new Path2D(), k = hairInk(h.color); puffs.forEach(([x, y, r, f]) => { const g = about(f); if (!D.has(g)) D.set(g, new Path2D()); const p = D.get(g); p.moveTo(x + r * 1.04, y); p.arc(x, y, r * 1.04, 0, TAU); }); D.forEach((p, f) => { c.fillStyle = f; c.fill(p); });
    puffs.forEach(([x, y, r], i) => { if (rnd(i * 3 + 1) > 0.42) return; const a = rnd(i + 5) * TAU, z = r * (0.5 + 0.3 * rnd(i + 9)); q.moveTo(x + Math.cos(a) * z, y + Math.sin(a) * z); q.arc(x, y, z, a, a + 3.4); q.quadraticCurveTo(x + Math.cos(a + 4) * z * 0.6, y + Math.sin(a + 4) * z * 0.6, x, y); }); c.save(); onTop(c); stroke(c, q, alpha(k, 0.6), inkW() * 0.72); c.restore(); return;
  }
  puffs = puffs.map(([x, y, r, f]) => [x, y, r, about(f)]);
  const dye = new Map(); puffs.forEach(([x, y, r, f]) => { if (!dye.has(f)) dye.set(f, new Path2D()); const p = dye.get(f); p.moveTo(x + r * 0.86, y); p.arc(x, y, r * 0.86, 0, TAU); });
  dye.forEach((p, f) => { c.fillStyle = dark(f, 0.42); c.fill(p); }); c.save();
  for (let pass = 0; pass < 3; pass++) puffs.forEach(([x, y, r, f], k) => {
    const col = pass === 0 ? dark(f, 0.36) : pass === 1 ? dark(f, 0.1) : f, a = Math.atan2(y - 122, x) + (rnd(k + pass * 9) - 0.5) * 0.5, z = r / 10, w = Math.cos(a) * z, q = Math.sin(a) * z;
    c.save(); c.transform(w, q, -q, w, x, y); c.drawImage(tuftOf(col, (k * 3 + pass) % 5), -20, -20, 40, 40); c.restore();
  });
  c.restore();
}
function drawRadial(c, h, front) {
  const S = HAIR[h.style], puffs = [];
  if (S.spike) {
    if (!front) return;
    const pts = h.rad.map((r, i) => { const a = radA(S, i), R = i % 4 === 2 ? r : r - 12; return [Math.cos(a) * R * 0.9, RC[1] + Math.sin(a) * R]; }), p = new Path2D(); p.moveTo(-23, 82); pts.forEach(([x, y]) => p.lineTo(x, y)); p.lineTo(23, 82); p.quadraticCurveTo(0, 90, -23, 82); p.closePath();
    c.fillStyle = grad(c, 0, 84, 0, 4, [[0, dark(h.color, 0.4)], [0.4, h.color], [1, h.tips || light(h.color, 0.14)]]); c.fill(p); c.save(); c.clip(p); const D = new Path2D(), L = new Path2D(), n = TOON ? 17 : FINE ? 110 : 34;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), j = Math.min(38, Math.floor(t * 39)), [x, y] = pts[j], q = i % 2 ? D : L; q.moveTo(lerp(-20, 20, t), 84); q.quadraticCurveTo(lerp(-22, 22, t), lerp(84, y, 0.5), x + (rnd(i) - 0.5) * 3, y + 4 * rnd(i + 2)); }
    stroke(c, D, TOON ? alpha(hairInk(h.color), 0.75) : alpha('#12040c', 0.4), TOON ? inkW() * 0.7 : 0.9); if (!TOON) stroke(c, L, alpha(light(h.color, 0.6), shineA(h.color)), 0.8); pts.forEach(([x, y], i) => { const q = h.dye[1000 + i]; if (q) softLine(c, `M${lerp(-20, 20, i / 39)},82 L${x},${y}`, q, 5, 1); }); c.restore(); return;
  }
  h.rad.forEach((r, i) => {
    const a = radA(S, i); if (front ? Math.sin(a) >= 0.16 : Math.sin(a) < -0.24) return; /* front and back overlap at the ears, and the front fades out there */
    for (let d = 50; ; d = Math.min(r - 9, d + 9)) { const x = RC[0] + Math.cos(a) * d, y = RC[1] + Math.sin(a) * d * 1.04, base = strandColor(h, 1000 + i), f = h.tips && d > r - 28 ? mix(base, h.tips, clamp((d - r + 32) / 20, 0, 1)) : base; puffs.push([x + (rnd(i + d) - 0.5) * 3, y + (rnd(i * 2 + d) - 0.5) * 3, d < 58 ? 9.5 : 10.6, front ? f : dark(f, 0.1)]); if (d >= r - 9) break; }
  });
  coils(c, puffs, h); if (TOON) return; c.save(); onTop(c); const R = Math.max(...h.rad);
  c.fillStyle = halo(c, -R * 0.36, 116 - R * 0.62, R * 1.9, [[0, alpha(light(h.color, 0.6), shineA(h.color) * 0.7)], [0.34, alpha(h.color, 0)], [0.5, alpha('#0c0308', 0)], [1, alpha('#0c0308', 0.62)]]); c.fillRect(-160, -60, 320, 360);
  glow(c, 0, 122, 62, 64, '#0c0308', 0.42); c.restore();
}

/* ---------- the top of the head ---------- */
function stubble(c, p, cl, col, k = 0.62) {
  if (TOON) { c.fillStyle = mix(cl.skin, col, Math.min(1, k + 0.12)); c.fill(p); const q = new Path2D(); c.save(); c.clip(p); for (let i = 0; i < 46; i++) { const x = (spread(i, 0) - 0.5) * 100, y = 46 + spread(i, 1) * 80, a = Math.atan2(y - 112, x); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); } stroke(c, q, alpha(hairInk(col), 0.4), inkW() * 0.6); c.restore(); stroke(c, p, alpha(hairInk(col), 0.8), inkW() * 0.8); return; }
  c.save(); c.clip(p); c.fillStyle = mix(cl.skin, col, k); c.fill(p); const n = FINE ? 5200 : 160, D = new Path2D(), L = new Path2D(), w = !FINE ? 0.6 : ZOOM > 2.4 ? 0.24 : 0.4;
  for (let i = 0; i < n; i++) { const x = (spread(i, 0) - 0.5) * 108, y = 40 + spread(i, 1) * 94, a = Math.atan2(y - 112, x) + (rnd(i) - 0.5) * 0.9, l = 1.3 + rnd(i + 7), q = i % 3 ? D : L; q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l + 0.4); }
  stroke(c, D, alpha(dark(col, 0.4), 0.62), w); stroke(c, L, alpha(light(col, 0.3), 0.4), w); softLine(c, p, '#12040c', 12, 0.26); glow(c, -16, 66, 22, 12, light(col, 0.7), shineA(col) * 0.7, -0.3); c.restore();
}
/* half-and-half color: the same cap again in the second color, on one side of the part */
function drawCap(c, h, cl) {
  capOf(c, h, cl); if (!h.split) return;
  c.save(); c.beginPath(); c.rect(0, -200, 400, 900); c.clip(); capOf(c, { ...h, color: h.split }, cl); c.restore();
}
/* the hairline is no edge: single short hairs start on the forehead, thinner and thinner, and lie down into the rest */
function hairline(c, slick, part, col) {
  const near_ = ZOOM > 2.4, n = near_ ? 260 : 110, Q = [new Path2D(), new Path2D(), new Path2D()], w = near_ ? 0.26 : 0.5;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const t = (i + rnd(i)) / n, k = i * 2 + (s > 0 ? 1 : 0), E = slick ? u => [s * u * 47, 79 + Math.pow(u, 2.4) * 37] : u => cub([part, 71], [part + s * 26, 77], [s * 46, 95], [s * 47, 114], u), [x, y] = E(t), [x1, y1] = E(Math.min(1, t + 0.02)), [x0, y0] = E(Math.max(0, t - 0.02)), l = Math.hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / l, ty = (y1 - y0) / l, nx = -ty * s, ny = tx * s;
    const off = 3.8 * rnd(k + 300) ** 2.2 * (1 - 0.6 * t) - 0.9, a = slick ? Math.atan2(-ny, -nx) + (rnd(k + 9) - 0.5) * 0.5 - s * 0.25 : Math.atan2(ty * 0.86 - ny * 0.5, tx * 0.86 - nx * 0.5) + (rnd(k + 9) - 0.5) * 0.44;
    hairTo(Q[k % 3], x + nx * off, y + ny * off, a, 3.6 + 5 * rnd(k + 70), w * (0.7 + 0.6 * rnd(k + 21)), s * (slick ? -0.2 : 0.34) * (0.4 + rnd(k + 5)));
  }
  [dark(col, 0.25), col, light(col, 0.12)].forEach((f, i) => { c.fillStyle = alpha(f, 0.72); c.fill(Q[i]); });
}
function crownOn(c, h, col) {
  const pts = []; for (let i = 0; i <= 40; i++) { const an = Math.PI * (1.02 + 0.96 * (i / 40)); pts.push([Math.cos(an) * 51, 104 + Math.sin(an) * 53]); } braidAlong(c, pts, 13, h.dye[2000] || col, null);
}
function capOf(c, h, cl) {
  const S = HAIR[h.style], col = h.color, v = S.vol || 0, a = shineA(col);
  const skull = P('M-48.6,128 C-54,78 -34,46 0,46 C34,46 54,78 48.6,128 L44.6,124 C46,104 42,93 32,87 C20,81.5 -20,81.5 -32,87 C-42,93 -46,104 -44.6,124Z');
  if (S.cap === 'buzz' || S.cap === 'quiff' || S.cap === 'curltop') {
    group(c, g => { /* the hairline thins out instead of stopping */
      stubble(g, skull, cl, col, S.cap === 'buzz' ? 0.74 : 0.56); if (!FINE || TOON) return;
      g.globalCompositeOperation = 'destination-out'; softLine(g, 'M44.6,126 C46,104 42,93 32,87 C20,81.5 -20,81.5 -32,87 C-42,93 -46,104 -44.6,126', '#000', 7, 0.95);
    });
    if (S.cap === 'quiff') {
      const q = P('M-44,92 C-54,66 -46,30 -8,22 C28,14 60,32 51,66 C48,80 44,88 38,92 C30,80 12,76 -10,82 C-24,86 -36,90 -44,92Z');
      c.fillStyle = grad(c, 0, 92, 0, 20, [[0, dark(col, 0.4)], [0.4, col], [1, h.tips || light(col, 0.1)]]); c.fill(q); c.save(); c.clip(q); const Q = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], n = TOON ? 15 : FINE ? 330 : 20, wq = TOON ? inkW() * 0.8 : !FINE ? 0.8 : ZOOM > 2.4 ? 0.36 : 0.6;
      for (let i = 0; i < n; i++) { const t = (i + rnd(i)) / n, lock = Math.floor(t * 13), z = rnd(lock + 40) - 0.5, x = lerp(-42, 38, t), y = 91 - 12 * Math.sin(t * Math.PI), p = Q[i % 4], u = rnd(i + 3) - 0.5, ax = x + 2 + u * 5, ay = 26 + 10 * t + z * 5 + u * 4, bx = x + 34 + z * 6, by = lerp(20, 60, t) + u * 6 + z * 5, w = 0.42 * (1 - 0.6 * t); p.moveTo(x, y); p.bezierCurveTo(x - 16 + z * 5, y - 34 + z * 6, ax, ay, bx, by); if (bx < 52) p.bezierCurveTo(bx + (bx - ax) * w, by + (by - ay) * w, lerp(48, 58, t), lerp(26, 60, t) + u * 5, 57, lerp(58, 84, t) + u * 8); }
      for (let i = 0, m = n * 0.42; i < m; i++) { const v_ = (i + rnd(i + 70)) / m, u = rnd(i + 73) - 0.5, p = Q[(i * 3) % 4], o = u * 3; p.moveTo(lerp(37, 47, v_), 91); p.bezierCurveTo(lerp(21, 46, v_) + o, lerp(57, 84, v_), lerp(39, 50, v_) + o, lerp(37, 76, v_) + o, lerp(70, 55, v_), lerp(60, 84, v_) + o); } /* the side, combed back under the wave */
      if (TOON) { for (const z of Q) stroke(c, z, alpha(hairInk(col), 0.75), wq); softLine(c, 'M-34,56 C-26,38 -4,30 18,32', light(col, 0.75), 7, 0.55); c.restore(); stroke(c, q, hairInk(col), inkW()); return; }
      stroke(c, Q[0], alpha(hairInk(col), 0.5), wq); stroke(c, Q[1], alpha(dark(col, 0.3), 0.7), wq); stroke(c, Q[2], alpha(light(col, 0.24), 0.6), wq); stroke(c, Q[3], alpha(light(col, 0.62), a * 0.8), wq * 0.8); glow(c, -8, 38, 34, 10, light(col, 0.75), a * 0.7, -0.24); softLine(c, 'M-44,92 C-36,90 -24,86 -10,82 C12,76 30,80 38,92', '#12040c', 12, 0.5); c.restore();
    }
    if (S.cap === 'curltop') { const pf = []; for (let i = 0; i < 74; i++) { const t = rnd(i) * Math.PI, r = Math.sqrt(rnd(i + 60)); pf.push([Math.cos(t) * 42 * r, 80 - Math.sin(t) * 46 * r, 7.4 + rnd(i + 9) * 3, h.tips && Math.sin(t) * r > 0.6 ? mix(strandColor(h, i), h.tips, 0.8) : strandColor(h, i)]); } for (let i = 0; i < 9; i++) pf.push([-34 + i * 8.5, 84 + 3 * Math.sin(i * 2), 7, strandColor(h, i)]); coils(c, pf, h); if (TOON) return; c.save(); onTop(c); glow(c, -14, 44, 34, 16, light(col, 0.6), a * 0.5); glow(c, 0, 92, 56, 14, '#0c0308', 0.4); c.restore(); }
    return;
  }
  const slick = S.cap === 'slick' || S.cap === 'coil', fr = h.fringe, part = fr === 'side' || fr === 'peek' || fr === 'longside' ? 26 : fr === 'other' ? -26 : S.part || 0;
  const top = (slick ? 43 : 37) - v, sx = slick ? 52 : 57 + Math.min(v, 10) * 0.4;
  const outer = `M${-sx + 1},130 C${-sx - 7},${72 - v * 0.6} ${-34 - v * 0.12},${top} 0,${top} C${34 + v * 0.12},${top} ${sx + 7},${72 - v * 0.6} ${sx - 1},130 `;
  const inner = slick ? 'Q48,126 47,114 C46,92 28,79 0,79 C-28,79 -46,92 -47,114 Q-48,126 ' : `Q49,127 47,114 C46,95 ${part + 26},77 ${part},71 C${part - 26},77 -46,95 -47,114 Q-49,127 `;
  const p = P(outer + inner + `${-sx + 1},130Z`);
  if (S.cap === 'coil') { const pf = []; for (let i = 0; i < 30; i++) { const an = Math.PI * (1.0 + i / 29), k = 46 + rnd(i) * 6; pf.push([Math.cos(an) * k, 118 + Math.sin(an) * k * 0.92, 6 + rnd(i + 4) * 2, strandColor(h, 1000 + Math.round(i * 1.3))]); } for (let i = 0; i < 22; i++) { const an = Math.PI * (1.04 + 0.92 * (i / 21)); pf.push([Math.cos(an) * 46, 118 + Math.sin(an) * 40, 4.6, strandColor(h, 1000 + i)]); } c.fillStyle = col; c.fill(p); coils(c, pf, h); return; }
  if (FINE && !TOON) soft(c, p, dark(col, 0.1), 0.5, 1.9);
  c.fillStyle = TOON ? col : grad(c, 0, top, 0, 132, [[0, light(col, 0.05)], [0.55, col], [1, dark(col, 0.16)]]); c.fill(p);
  c.save(); c.clip(p); const D = new Path2D(), L = new Path2D(), G = new Path2D(), G2 = new Path2D(), near_ = FINE && ZOOM > 2.6, thin = near_ ? 0.62 : 1, n = TOON ? 7 : near_ ? 116 : FINE ? 62 : 14;
  const run = (q, A, i) => { const w = i % 2 ? D : L; w.moveTo(q[0][0], q[0][1]); w.bezierCurveTo(...q[1], ...q[2], ...q[3]); const mid = (A[0] + A[1]) / 2 + (rnd(i) - 0.5) * 0.12, half = (A[1] - A[0]) / 2; for (const [g, z] of [[G, 1.15 - rnd(i + 5) * 0.5], [G2, 0.62 - rnd(i + 9) * 0.4]]) for (let k = 0; k <= 7; k++) { const [x, y] = cub(...q, mid + half * z * (k / 3.5 - 1)); k ? g.lineTo(x, y) : g.moveTo(x, y); } };
  if (slick) for (let i = 0; i < n * 1.6; i++) { const u = -1 + (2 * i) / (n * 1.6 - 1); run([[u * 48, 79 + Math.pow(Math.abs(u), 2.4) * 44], [u * 48, 62 + u * u * 26], [u * 30, 48 + u * u * 8], [u * 6, top - 2]], [0.24, 0.56], i); }
  else {
    const line = (s, t) => { const x0 = part + s, ex = s * lerp(47, sx + 1, t); return [[x0, lerp(73, top + 1, t)], [lerp(x0, ex, 0.45), lerp(78, top - 3, t)], [ex * 0.985, lerp(88, 64 - v * 0.6, t)], [ex, 134]]; };
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) run(line(s, clamp(i / (n - 1) + (rnd(i) - 0.5) * 0.03, 0, 1)), [0.3, 0.55], i);
    strands(h).forEach((q, i) => { if (q.l === 'f' && h.dye[i] && !q.side) { const b = line(Math.sign(q.u), clamp((Math.abs(q.u) - 0.78) / 0.22, 0, 1)); softLine(c, `M${b[0]} C${b[1]} ${b[2]} ${b[3]}`, strandColor(h, i), 7, 1); } });
  }
  if (TOON) { stroke(c, D, alpha(hairInk(col), 0.6), inkW() * 0.65); stroke(c, L, alpha(hairInk(col), 0.6), inkW() * 0.65); if (!slick) stroke(c, `M${part},72 C${part + 1},${lerp(72, top, 0.4)} ${part - 1},${lerp(72, top, 0.66)} ${part - 2},${top + 5 + v * 0.6}`, hairInk(col), inkW() * 0.9); if (S.ridge) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 62 + i * 15; stroke(c, `M${part + s * 6},${y - 8} C${part + s * 20},${y - 12} ${s * 34},${y + 8} ${s * 60},${y}`, alpha(hairInk(col), 0.8), inkW()); } c.restore(); stroke(c, inner.startsWith('Q48') ? 'M47,114 C46,92 28,79 0,79 C-28,79 -46,92 -47,114' : `M47,114 C46,95 ${part + 26},77 ${part},71 C${part - 26},77 -46,95 -47,114`, hairInk(col), inkW() * 0.9); if (S.crown) crownOn(c, h, col); return; }
  stroke(c, D, alpha(hairInk(col), 0.32), 0.85 * thin); stroke(c, L, alpha('#fff0de', a * 0.5), 0.6 * thin); const lamp = LIT ? 0.4 : 1; stroke(c, G, alpha(mix(light(col, 0.62), '#ffd2a6', 0.3), lamp * a * 0.42), thin); stroke(c, G2, alpha(mix(light(col, 0.7), '#ffd2a6', 0.25), lamp * a * 0.72), 0.8 * thin);
  softLine(c, P(outer), hairInk(col), 14, 0.3);
  if (!slick) { softLine(c, `M${part},73 C${part + 1},${lerp(73, top, 0.4)} ${part - 1},${lerp(73, top, 0.7)} ${part - 2},${top + 2}`, hairInk(col), 7, 0.42); stroke(c, `M${part},72 C${part + 1},${lerp(72, top, 0.4)} ${part - 1},${lerp(72, top, 0.66)} ${part - 2},${top + 9 + v * 0.7}`, alpha(mix(cl.skin, col, 0.5), 0.6), 0.6); }
  if (v > 40) for (const y of [0, 17, 34]) softLine(c, `M-54,${top + 40 + y} Q0,${top + 8 + y} 54,${top + 34 + y}`, hairInk(col), 13, 0.26);
  if (S.ridge) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 62 + i * 15; softLine(c, `M${part + s * 6},${y - 8} C${part + s * 20},${y - 12} ${s * 34},${y + 8} ${s * 60},${y}`, hairInk(col), 9, 0.5); softLine(c, `M${part + s * 6},${y - 3} C${part + s * 20},${y - 7} ${s * 34},${y + 13} ${s * 60},${y + 5}`, light(col, 0.4), 7, a * 0.34); }
  c.restore();
  if (FINE) hairline(c, slick, part, col);
  if (S.crown) crownOn(c, h, col);
}
/* shaved sides, with a pattern if you like */
function drawShave(c, h, cl) {
  const d = h.side || 'none', K = skinOf(cl); if (d === 'none' || !canShave(h)) return;
  for (const s of [-1, 1]) {
    if (d !== 'both' && d !== (s > 0 ? 'right' : 'left')) continue;
    c.save(); c.scale(s, 1); const p = P('M14,50 C34,52 48,76 48.4,106 L47.6,130 L43.6,127 C44,110 39,95 27,87 L16,82Z'); stubble(c, p, cl, h.color, 0.5); c.clip(p);
    const w = (q, l = 1.8) => { stroke(c, q, mix(cl.skin, K.hi, 0.3), l); c.save(); c.translate(0.5, 0.6); stroke(c, q, alpha(K.sh, 0.35), 0.5); c.restore(); };
    if (h.art === 'lines') { w('M26,80 C36,84 43,96 49,97'); w('M27,86 C36,91 42,103 49,104'); } if (h.art === 'zig') w('M26,78 L33,88 L36,80 L41,96 L44,88 L49,104', 1.9); if (h.art === 'wave') for (const y of [80, 88, 96]) w(`M25,${y} q5,-6 10,1 t12,6`, 1.6);
    if (h.art === 'star') { c.fillStyle = K.base; c.fill(star(39.6, 92, 5)); } if (h.art === 'heart') { c.fillStyle = K.base; c.fill(heart(39.4, 92, 4.4)); }
    c.restore();
  }
}
/* a small copy of just the hair, so the lamp knows what is hair and what is a hat, a bow or glasses */
let HAIRY = null;
const SILKY = { curl: 0.3, plait: 0, braid: 0, loc: 0, bubble: 0.75, coil: 0 }, silky = h => { const S = HAIR[h.style]; return S.flow === 'rad' || S.cap === 'curltop' || S.cap === 'coil' || S.cap === 'buzz' ? 0 : SILKY[S.tex] ?? 1; };
function snapHair(g, more) {
  if (!HAIRY) return; const c = HAIRY, W = c.canvas.width, H = c.canvas.height, k = W / g.canvas.width, T = g.getTransform(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (SLICE) { c.beginPath(); c.rect((SLICE[0] * T.a + T.e) * k, 0, (SLICE[1] - SLICE[0]) * T.a * k, H); c.clip(); }
  if (!more) c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'medium'; c.drawImage(g.canvas, 0, 0, W, H); c.restore();
}
function snapHole(g, x, y, r) {
  if (!HAIRY) return; const c = HAIRY, k = c.canvas.width / g.canvas.width; c.save(); c.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]).multiply(g.getTransform())); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
}
/* nobody's hair lies perfectly: a few loose ones stand off the sides, fall toward the face and lift from the crown */
function strays(c, h, S) {
  const Q = [new Path2D(), new Path2D()], w = ZOOM > 2.4 ? 0.2 : 0.34;
  strands(h).forEach((s, i) => {
    const e = h.len[i], v = (Math.abs(s.u) - 0.78) / 0.22, out = v > 0.7; if (s.l !== 'f' || gone(h, s) || (!out && v > 0.2) || e < s.y0 + 44) return;
    const pts = strandPts(S, s, s.y0 + (out ? 6 : 30), e), m = pts.length - 1, side = Math.sign(s.u) * (out ? 1 : -1);
    for (let j = 0; j < (out ? 6 : 3); j++) {
      const a = Math.floor(m * 0.72 * rnd(i * 13 + j)), b = Math.min(m, a + 5 + Math.round(m * 0.5 * rnd(i * 31 + j * 7))), far = side * (out ? 5 + 6 * rnd(i * 3 + j * 11) : 5 + 3.5 * rnd(i * 5 + j)), p = Q[j % 2];
      for (let k = a; k <= b; k++) { const t = (k - a) / Math.max(1, b - a), o = far * Math.sin(t * 2.5) + Math.sin(t * 9 + j) * 0.6; k > a ? p.lineTo(pts[k][0] + o, pts[k][1]) : p.moveTo(pts[k][0] + o, pts[k][1]); }
    }
  });
  if (!gone(h, { l: 'f', u: 0, y0: 66 })) { const v = S.vol || 0, top = 37 - v, sx = 57 + Math.min(v, 10) * 0.4; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, t0 = 0.18 + 0.6 * rnd(i + 4), len = 0.14 + 0.24 * rnd(i + 8), up = 0.8 + 2.6 * rnd(i + 12), p = Q[(i >> 1) % 2]; for (let k = 0; k <= 8; k++) { const t = Math.min(1, t0 + len * k / 8), [x, y] = cub([s * (sx - 1), 130], [s * (sx + 7), 72 - v * 0.6], [s * (34 + v * 0.12), top], [0, top], t), l = Math.hypot(x, y - 112) || 1, o = up * Math.sin((k / 8) * 2.6) - 0.4; k ? p.lineTo(x + x / l * o, y + (y - 112) / l * o) : p.moveTo(x, y); } } }
  stroke(c, Q[0], alpha(h.color, 0.6), w); stroke(c, Q[1], alpha(mix(light(h.color, 0.4), '#ffd2a6', 0.2), 0.5), w);
}
function drawHairFront(c, h, cl) {
  const S = HAIR[h.style], shave = h.side && h.side !== 'none' && canShave(h);
  if (shave) drawShave(c, h, cl);
  if (S.cap === 'buzz' && !S.spike) { drawCap(c, h, cl); return; }
  group(c, g => {
    if (S.flow === 'down') drawStrands(g, h, 'f');
    const melt = q => { if (S.flow !== 'down') return; q.globalCompositeOperation = 'destination-out'; q.fillStyle = grad(q, 0, 92, 0, 132, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); q.fillRect(-140, 92, 280, 60); };
    if (S.spike || S.cap === 'quiff' || S.cap === 'curltop' || S.cap === 'coil') drawCap(g, h, cl); else if (!shave) group(g, q => { drawCap(q, h, cl); melt(q); });
    else {
      group(g, q => {
        drawCap(q, h, cl); q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000';
        for (const s of [-1, 1]) if (h.side === 'both' || h.side === (s > 0 ? 'right' : 'left')) q.fill(P(`M${s * 24},10 C${s * 31},48 ${s * 28},76 ${s * 25},92 L${s * 25},150 L${s * 120},150 L${s * 120},10Z`));
      });
      for (const s of [-1, 1]) if (h.side === 'both' || h.side === (s > 0 ? 'right' : 'left')) { const v = S.vol || 0, k = [[s * 4, 41 - v * 0.8], [s * 18, 42 - v * 0.6], [s * 28, 52 - v * 0.3], [s * 31, 68], [s * 28, 88]]; tress(g, h, { tex: 'x', flow: 'x' }, [[{ l: 'f', u: s, y0: 40, k: k.map(([x, y], i) => [40 + i * 12, x]) }, 0, 90]], 0); }
    }
    if (S.flow === 'rad') { if (S.spike) drawRadial(g, h, true); else group(g, q => { drawRadial(q, h, true); q.globalCompositeOperation = 'destination-out'; q.fillStyle = grad(q, 0, 98, 0, 128, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); q.fillRect(-300, 98, 600, 80); }); }
    if (S.flow === 'pig') for (const s of [-1, 1]) pearlTie(g, s * 57, 122, 7.4);
    if (S.flow === 'pony') pearlTie(g, 9, 40, 11);
    if (S.flow !== 'down') drawStrands(g, h, 'f');
    if (S.flow === 'side') pearlTie(g, 54, 130, 8.4);
    if (LIT && FINE && !TOON && S.flow === 'down' && silky(h) > 0.5) strays(g, h, S);
    snapHair(g); if (S.flow === 'pig') for (const s of [-1, 1]) snapHole(g, s * 57, 122, 9); if (S.flow === 'pony') snapHole(g, 9, 40, 13); if (S.flow === 'side') snapHole(g, 54, 130, 10);
  }, 5, 0.4);
  if (h.fringe !== 'none') group(c, g => {
    drawStrands(g, h, 'g'); if (!straightBangs(h.fringe)) { snapHair(g, true); return; }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = grad(g, 0, 54, 0, 76, [[0, '#000'], [0.25, 'rgba(0,0,0,.86)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(-90, 20, 180, 56); snapHair(g, true); /* bangs grow out of the top instead of starting at a line */
  }, 3, 0.35);
}
function drawHairBack(c, h) {
  const S = HAIR[h.style];
  if (S.flow === 'rad') drawRadial(c, h, false);
  else group(c, g => { drawStrands(g, h, 'b'); if (S.flow === 'down') { onTop(g); g.fillStyle = TOON ? alpha('#2a0f3a', 0.2) : grad(g, 0, 96, 0, 330, [[0, alpha('#12040c', 0.55)], [0.5, alpha('#12040c', 0.3)], [1, alpha('#12040c', 0)]]); g.fillRect(-60, 60, 120, 300); } snapHair(g); });
  group(c, g => { drawBuns(g, h); snapHair(g, true); });
}

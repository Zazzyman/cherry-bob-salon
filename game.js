'use strict';
/* The game: camera, scissors, menus, undo and the lookbook. Colors and clients are in data.js,
   the drawing is in paint.js, body.js, hair.js, clothes.js, extras.js and rooms.js. */

const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tall = matchMedia('(max-aspect-ratio: 1/1)');
const SAVE_KEY = 'cherry-bob-salon-1';
const ICON = {
  hair: 'M4 4h16v5H4zM6 9v10M9 9v10M12 9v10M15 9v10M18 9v10', cut: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.200 15.900M14.500 14.500 20 20M8.200 8.200 12 12',
  makeup: 'M8 21h8v-8H8zM9.500 13V8l5-4.500V13M8 17h8', outfit: 'M9 3v3l1.800 3.600L6 20h12l-4.800-10.400L15 6V3M9 6c2 2 4 2 6 0', shoes: 'M3 5.500c2.400 6 6.500 6.600 10.500 8.500 3 1.400 7.500 1.200 7.500 4.500h-8.500L6 11.500v7H4.200z', extras: 'M6 4h12l4 5.500L12 20.500 2 9.500zM2 9.500h20M9 4 7.500 9.500 12 20.500l4.500-11L15 4',
  undo: 'M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3', wand: 'M4 20 14.500 9.500M12.500 7.500l4 4M18 2.500v5M15.500 5h5M20 13v3.500M18.200 14.700h3.600M7 4v3.500M5.200 5.700h3.600', book: 'M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM16 9.500l5 5M21 9.500l-5 5', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
};
const icon = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); s.append(p); return s; };

function startLook(cl) {
  const g = (k, [id, c]) => ({ id, c, p: WARDROBE[k][id].d.p === 'stripe' ? 'stripe' : 'solid' });
  return upgrade({
    hair: newHair(cl.hair[0], { color: cl.hair[1], tips: null, fringe: 'none' }),
    makeup: { lip: null, gloss: true, shadow: { c: null, s: 'soft' }, liner: 'none', lash: cl.lash || 'natural', blush: { c: null, s: 'apple' }, face: cl.face || 'none' },
    beard: cl.beard || 'none',
    outfit: { full: null, top: g('top', cl.top), bottom: g('bottom', cl.bottom), layer: { id: 'none' } },
    shoes: { id: 'sneaker', c: '#fffaf7', p: 'solid' }, socks: { id: 'ankle', c: '#fffaf7' },
    extras: { hat: { id: 'none' }, glasses: { id: 'none' }, ear: { id: 'none' }, neck: { id: 'none' } }, scene: 'salon', pose: cl.pose || 'classic', mood: 'calm',
  });
}

/* ---------- state ---------- */
let G = null, undo = [], playing = false;
let tab = 'hair', sub = { hair: 'style', cut: 'snip', makeup: 'lips', outfit: 'theme', shoes: 'shoes', extras: 'pose' };
let tool = 'scissors', dyeC = '#ff5fa0', smile = 0, smileTo = 0;
const fresh = () => ({ i: 0, visit: 1, look: startLook(CLIENTS[0]), book: [], sound: true });
function okLook(l) {
  try {
    const o = l.outfit;
    return !!(HAIR[l.hair.style] && FRINGE[l.hair.fringe] && SHOES[l.shoes.id] && SOCKS[l.socks.id] && WARDROBE.layer[o.layer.id]
      && (o.full ? WARDROBE.full[o.full.id] : WARDROBE.top[o.top.id] && WARDROBE.bottom[o.bottom.id])
      && l.hair.len.length === strands(l.hair).length && upgrade(l));
  } catch { return false; }
}
function load(d) {
  let s = d && d.look ? d : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch {}
  if (!s) return fresh();
  const g = { i: s.i, visit: s.visit || 1, look: s.look, sound: s.sound !== false, book: (Array.isArray(s.book) ? s.book : []).filter(b => b && CLIENTS[b.i] && okLook(b.look)) };
  if (!CLIENTS[g.i] || !okLook(g.look)) return Object.assign(fresh(), { book: g.book, visit: g.visit + 1, sound: g.sound });
  if (!SCENES[g.look.scene]) g.look.scene = 'salon';
  return g;
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 150); }
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch {} }
addEventListener('pagehide', () => { if (G) saveNow(); });
const client = () => CLIENTS[G.i];
function remember() { undo.push(JSON.stringify(G.look)); if (undo.length > 80) undo.shift(); $('undo').disabled = false; }
function change(fn, sound) { remember(); react(); fn(G.look); touched(); tone(sound || 'tap'); }
function touched() { figDirty = 2; save(); syncMenu(); if (room && room.scene !== sceneOf(G.look)) paintRoom(); if (aimed !== JSON.stringify(viewBox())) aim(); }

/* ---------- sound ---------- */
let ac;
function tone(kind) {
  if (!G.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime;
    const noise = (at, len, f, v, q = 1.4, up = 0) => {
      const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (up ? Math.sin(k * Math.PI) : (1 - k) ** 2); }
      const s = ac.createBufferSource(), e = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = b; e.type = 'bandpass'; e.frequency.setValueAtTime(f, at); if (up) e.frequency.linearRampToValueAtTime(f * up, at + len); e.Q.value = q; g.gain.value = v;
      s.connect(e).connect(g).connect(ac.destination); s.start(at);
    };
    const note = (at, f, len, v, type = 'triangle') => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len);
    };
    if (kind === 'snip') { noise(t, 0.05, 5200, 0.35); noise(t + 0.07, 0.06, 3600, 0.4); }
    if (kind === 'buzz') { note(t, 118, 0.16, 0.05, 'sawtooth'); note(t, 121, 0.16, 0.04, 'sawtooth'); }
    if (kind === 'tap') { note(t, 880, 0.09, 0.035, 'sine'); note(t, 1320, 0.06, 0.015, 'sine'); }
    if (kind === 'cloth') noise(t, 0.22, 1500, 0.14, 0.7, 1.9);
    if (kind === 'swish') { noise(t, 0.44, 620, 0.17, 0.5, 2.4); noise(t + 0.6, 0.55, 1300, 0.12, 0.5, 0.5); }
    if (kind === 'spray') noise(t, 0.24, 6400, 0.07, 0.6, 1.1);
    if (kind === 'wow') [659, 784, 988, 1319].forEach((f, i) => note(t + i * 0.05, f, 0.3, 0.04, 'sine'));
    if (kind === 'done') { noise(t, 0.09, 2400, 0.4); [523, 659, 784, 1047, 1319].forEach((f, i) => note(t + 0.12 + i * 0.09, f, 0.5, 0.06)); }
  } catch {}
}

/* ---------- camera and stage ---------- */
const view = $('view'), vc = view.getContext('2d'), stage = $('stage');
const roomCv = document.createElement('canvas'), L = {};
for (const k of ['back', 'body', 'head', 'front', 'body0', 'head0', 'backR', 'frontR']) L[k] = document.createElement('canvas').getContext('2d');
let W = 0, H = 0, D = 1, cam = null, goal = null, from = null, camT = 1, forced = null, aimed = '';
let room = null, figDirty = 2, sheetView = null, dirty = true;
/* the views below were measured for small heads. Cartoon heads are bigger, so a view of the face grows with it and a taller one gets more room on top */
const HEADK = HEADUP / 0.915, BIG = TOON && LIGHT.can(); /* without the lamp nobody is reshaped, so heads stay small */
function roomFor(v) {
  const [x, y, w, h] = v; if (!BIG || y >= 190) return v;
  if (y + h <= 270) return [x * HEADK, 208 + +SINK + (y - 208) * HEADK, w * HEADK, h * HEADK];
  const top = 208 + +SINK + (y - 208) * 1.36, wide = Math.max(1, Math.min(1.22, (y + h - top) / h)); return [x * wide, top, w * wide, y + h - top];
}
/* the same for the small pictures in the menus: middle x, middle y, height */
function cropFor([x, y, s]) { const [a, b, w, h] = roomFor([x - s / 2, y - s / 2, s, s]), z = Math.max(w, h); return [a + w / 2, b + h / 2, z]; }
const FULL = roomFor([-215, -58, 430, 1085]);
const sceneOf = l => (SCENES[l.scene] ? l.scene : 'salon');
/* while nails or bracelets are being picked, the hands go back to where they are easy to see */
const handsStill = () => !forced && playing && ((tab === 'makeup' && sub.makeup === 'nails') || (tab === 'extras' && sub.extras === 'wrist'));
/* for makeup the face relaxes, so both eyes are open, and glasses come off while the eyes and cheeks are done */
const lookNow = (l = G.look) => {
  if (handsStill() && l.pose && l.pose !== 'classic') l = { ...l, pose: 'classic' };
  if (forced || !playing || tab !== 'makeup') return l;
  if (l.mood && l.mood !== 'calm') l = { ...l, mood: 'calm' };
  if (sub.makeup !== 'lips' && sub.makeup !== 'nails' && l.extras.glasses && l.extras.glasses.id !== 'none') l = { ...l, extras: { ...l.extras, glasses: { id: 'none' } } };
  return l;
};
const handAt = s => { const [x, y] = bodyOf(client()).arms[s][30]; return LIGHT.on(sceneOf(G.look)) ? bendTo(x * BS, bodyY(y), stanceOf(client(), G.look), 0) : [x * BS, bodyY(y)]; };
/* how high the hair or the hat reaches, so the camera can come closer when there is nothing tall */
function crownY(l) {
  const S = HAIR[l.hair.style], hat = l.extras.hat && l.extras.hat.id !== 'none'; if (hat || !BIG) return -60;
  return Math.min(S.cap === 'quiff' || S.cap === 'curltop' ? 18 : 37 - (S.vol || 0), S.flow === 'rad' ? 104 - Math.max(...l.hair.rad) * 1.04 : 99, ...(S.bun || []).map(([, y, r]) => y - r), S.flow === 'pony' || S.tex === 'bubble' ? 24 : 99);
}
/* what the camera looks at for each menu, in the drawing's own units */
function viewBox() {
  if (forced || !playing) return FULL;
  const s = sub[tab], up = liftOf(G.look), b = {
    hair: [-165, -44, 330, 500], cut: s === 'beard' || s === 'bangs' ? [-88, 16, 176, 200] : s === 'shave' ? [-110, 0, 220, 230] : [-165, -44, 330, 500], makeup: BIG ? [-70, 62, 140, 140] : [-78, 40, 156, 168],
    outfit: s === 'top' || s === 'layer' ? [-200, -50, 400, 690] : s === 'bottom' ? [-210, 330, 420, 690] : FULL, shoes: s === 'socks' ? [-190, 540, 380, 480] : [-170, 772, 340, 246],
    extras: { hat: [-135, -78, 270, 330], glasses: [-78, 40, 156, 168], ear: [-84, 40, 168, 200], neck: [-120, 60, 240, 290], wrist: [-200, 330, 350, 280], bag: [-250, 300, 440, 460], back: [-330, -60, 660, 860], scene: FULL, pose: [-215, -58, 430, 760], mood: [-96, 28, 192, 200] }[s],
  }[tab];
  if (tab === 'makeup' && s === 'nails') { const [x, y] = handAt(1); return [x - 72, y - up - 36, 120, 110]; }
  if (b === FULL || b[1] > 500) return b; const y0 = b[1] < 0 ? Math.max(b[1], Math.min(24, crownY(G.look) - 12)) : b[1], r = roomFor([b[0], y0, b[2], b[1] + b[3] - y0]); return [r[0], r[1] - up, r[2], r[3]];
}
/* room for the buttons that sit on top of the picture */
function edges() {
  if (!playing) return tall.matches ? { l: 0, r: 0, t: H * 0.29, b: 138 } : { l: W * 0.42, r: 20, t: 24, b: 24 };
  return tall.matches ? { l: 0, r: 0, t: 62, b: 10 } : { l: 0, r: 0, t: H > 560 ? 22 : 8, b: H > 560 ? (W < 860 ? 84 : 22) : 8 };
}
function fit([x, y, w, h]) {
  const e = edges(), s = Math.min((W - e.l - e.r) / w, (H - e.t - e.b) / h);
  return { x: x + w / 2 - (e.l - e.r) / 2 / s, y: y + h / 2 - (e.t - e.b) / 2 / s, s };
}
function resize() {
  const r = stage.getBoundingClientRect();
  if (!r.width || !r.height) return;
  W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.4e6 / (W * H)));
  const w = Math.round(W * D), h = Math.round(H * D);
  for (const cv of [view, ...Object.values(L).map(g => g.canvas)]) if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  aimed = JSON.stringify(viewBox()); goal = fit(viewBox()); cam = { ...goal }; camT = 1; sheetView = null; figDirty = 2; dirty = true;
  paintRoom();
}
/* the place is painted once, big enough for every camera view, then reused as a picture */
function paintRoom() {
  let x = 0, y0 = 0, y1 = 0;
  for (const v of [FULL, [-330, -60, 660, 860], [-170, 772, 340, 246], [-210, 330, 420, 690], [-135, -110, 270, 330], [-165, -70, 330, 500]]) { const f = fit(v === FULL ? v : roomFor(v)); x = Math.max(x, Math.abs(f.x) + W / 2 / f.s); y0 = Math.min(y0, f.y - H / 2 / f.s); y1 = Math.max(y1, f.y + H / 2 / f.s); }
  x += 34; y0 -= 16; y1 += 12;
  const s = Math.min(fit(FULL).s * D * 1.5, 2400 / (2 * x), 2400 / (y1 - y0)), id = sceneOf(G.look), c = roomCv.getContext('2d');
  roomCv.width = Math.ceil(2 * x * s); roomCv.height = Math.ceil((y1 - y0) * s);
  c.setTransform(s, 0, 0, s, x * s, -y0 * s); c.lineCap = c.lineJoin = 'round'; ZOOM = s;
  SCENES[id].draw(c, -x, y0, x, y1, { col: client().bg });
  c.setTransform(s, 0, 0, s, x * s, -y0 * s); footing(c);
  room = { x: -x, y: y0, w: roomCv.width / s, h: roomCv.height / s, scene: id, who: G.i }; dirty = true;
}
/* the shadow a person leaves on the floor */
function footing(c) { glow(c, 0, FLOOR + 6, 150, 20, '#1a040c', 0.42); for (const s of [-1, 1]) glow(c, s * 40, FLOOR + 3, 50, 9, '#120208', 0.6); }
const seen = v => [v.x - W / 2 / v.s, v.y - H / 2 / v.s, v.x + W / 2 / v.s, v.y + H / 2 / v.s];
function both(a, b) {
  const p = seen(a), q = seen(b), x0 = Math.min(p[0], q[0]), y0 = Math.min(p[1], q[1]), x1 = Math.max(p[2], q[2]), y1 = Math.max(p[3], q[3]);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min(W / (x1 - x0), H / (y1 - y0)) };
}
/* the person is painted a little past the edges of the screen, so nothing shows when they sway */
const roomy = v => ({ x: v.x, y: v.y, s: v.s * 0.965 });
const same = (a, b) => a && b && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.s - b.s) < 1e-4;
function aim() {
  if (!W) return;
  aimed = JSON.stringify(viewBox()); from = { ...cam }; goal = fit(viewBox()); camT = calm.matches || same(from, goal) ? 1 : 0;
  if (camT === 1) { cam = { ...goal }; figDirty = 2; }
  dirty = true;
}
const lens_ = v => new DOMMatrix([v.s * D, 0, 0, v.s * D, (W / 2 - v.x * v.s) * D, (H / 2 - v.y * v.s) * D]);
function point(e) {
  const r = view.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
  let x = (sx - W / 2) / cam.s + cam.x, y = (sy - H / 2) / cam.s + cam.y + liftOf(G.look); if (LIGHT.on(sceneOf(G.look))) [x, y] = unbend(x, y, stanceOf(client(), G.look), 2); /* the spot as it was painted, before the head turned */
  return { sx, sy, x, y };
}

let spent = 5, pace = 1;
let bits = [], ptr = null, eyesTo = null, down = false, snipA = 0.35, last = 0, clock = 0, still = 0;
const face_ = { lid: 0, gx: 0, gy: 0, blinkAt: 2, blinkT: -1, lookAt: 0, wx: 0, wy: 0 };
function frame(now) { requestAnimationFrame(frame); step(now); }
function step(now) {
  if (!W || !G) return;
  const hidden = document.querySelector('dialog[open]') && !bits.length && camT === 1 && !figDirty && !dirty;
  const idle = camT === 1 && !bits.length && !figDirty && !dirty && !down;
  if (hidden || (idle && (calm.matches || now - last < 31))) return;
  const dt = clamp((now - last) / 1000, 0.001, 0.09);
  last = now; clock += dt;
  if (camT < 1) {
    camT = Math.min(1, camT + dt / 0.62);
    const t = camT < 0.5 ? 4 * camT ** 3 : 1 - (-2 * camT + 2) ** 3 / 2;
    cam = camT === 1 ? { ...goal } : { x: lerp(from.x, goal.x, t), y: lerp(from.y, goal.y, t), s: from.s * Math.pow(goal.s / from.s, t) };
  }
  if (bits.length) {
    bits.forEach(b => { b.vy += (b.flat ? 420 : 900) * dt; b.vx *= b.flat ? 0.97 : 0.985; if (b.flat) b.vy = Math.min(b.vy, 210); b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.t += dt; });
    bits = bits.filter(b => b.t < (b.flat ? 3 : 1.5));
  }
  /* painting the person is the slow part, so it only happens after a change or when the camera settles */
  const want = roomy(camT < 1 ? both(from, goal) : goal), painted = figDirty || !same(sheetView, want);
  if (figDirty || !same(sheetView, want)) {
    const hairOnly = figDirty === 1 && same(sheetView, want);
    FINE = true; const p = seen(want); SLICE = hairOnly && down && cutX ? cutX : null; const at = sceneOf(G.look); LIGHT.env(at, tintOf(at, { col: client().bg })); paintSheets(L, client(), lookNow(), lens_(want), [p[1], p[3]], hairOnly, at); SLICE = cutX = null; sheetView = want; figDirty = 0;
  }
  /* small signs of life; the client holds still for the scissors */
  still = clamp(still + (toolOn() ? 1 : -1) * dt * 5, 0, 1);
  const f = face_, live = calm.matches ? 0 : 1 - still;
  if (clock > f.blinkAt) { f.blinkT = 0; f.blinkAt = clock + 2.4 + Math.random() * 3.6; }
  if (f.blinkT >= 0) { f.blinkT += dt / 0.19; f.lid = calm.matches ? 0 : Math.sin(Math.min(1, f.blinkT) * Math.PI); if (f.blinkT >= 1) { f.blinkT = -1; f.lid = 0; } }
  if (clock > f.lookAt) { f.lookAt = clock + 1.6 + Math.random() * 3; f.wx = Math.random() < 0.55 ? 0 : (Math.random() - 0.5) * 1.3; f.wy = Math.random() < 0.6 ? 0 : (Math.random() - 0.5) * 0.8; }
  const tx = eyesTo ? clamp((eyesTo.x - 0) / 130, -1, 1) : f.wx, ty = eyesTo ? clamp((eyesTo.y - 130) / 160, -1, 1) : f.wy, q = 1 - Math.pow(0.0008, dt);
  f.gx += ((calm.matches ? 0 : tx) - f.gx) * q; f.gy += ((calm.matches ? 0 : ty) - f.gy) * q; smile += (Math.max(smileTo, clock < SHOW.glad ? 0.62 : 0) - smile) * (calm.matches ? 1 : 1 - Math.pow(0.004, dt));
  const pose = { lean: Math.sin(clock * 0.8) * 0.0045 * live, rise: Math.sin(clock * 1.7) * 0.0013 * live + hopNow(dt), tilt: (Math.sin(clock * 0.55) * 0.8 + smile * 1.2) * live, sway: (Math.sin(clock * 0.9) * 0.006 + Math.sin(clock * 2.3) * 0.0022) * live };
  /* now and then the weight goes from one hip to the other; not worth doing when only the face shows */
  if (live && cam.y + H / 2 / cam.s > 260) { pose.hip = 6 * Math.tanh(2.4 * Math.sin(clock * 0.36 + 0.5)) * live; pose.air = 0.0045 * Math.sin(clock * 1.7) * live; pose.tilt += pose.hip * 0.09; }
  const C = lens_(cam), S = lens_(sheetView);
  /* the place sits further back than the person, so it slides a little less; at the floor both stay together */
  const drift = calm.matches ? 0 : 0.007 * Math.sin(clock * 0.21) - 0.009 * f.gx, B = C.translate(0, FLOOR).multiply(new DOMMatrix([1, 0, drift, 1, 0, 0])).translate(0, -FLOOR);
  vc.setTransform(B); vc.imageSmoothingQuality = 'high'; vc.drawImage(roomCv, room.x, room.y, room.w, room.h); if (!calm.matches) lifeOf(room.scene, 'back', vc, clock, pace, seen(cam));
  if (SCENES[room.scene].gloss && cam.y + H / 2 / cam.s > FLOOR) mirrorFloor(C, S, SCENES[room.scene]);
  vc.save(); layDown(vc, L, client(), lookNow(), S, { lid: f.lid, gx: f.gx, gy: f.gy, smile }, pose, C); vc.restore();
  if (!calm.matches) { vc.setTransform(C); lifeOf(room.scene, 'front', vc, clock, pace * (1 - still * 0.7), seen(cam)); }
  if (bits.length) drawBits(C);
  if (ptr && toolOn()) drawTool();
  dirty = magic(vc, dt);
  /* slow phones get fewer flakes and petals */
  if (!painted) { spent += (performance.now() - now - spent) * 0.05; pace = clamp(pace + (spent > 13 ? -0.02 : spent < 7 ? 0.01 : 0), 0.3, 1); }
}
/* a faint reflection on polished floors */
function mirrorFloor(C, S, sc) {
  const M = C.translate(0, 2 * FLOOR + 6).scale(1, -1).multiply(S.inverse());
  for (let i = 0; i < 4; i++) {
    vc.save(); vc.setTransform(C); if (sc.stand) { vc.beginPath(); vc.ellipse(0, FLOOR + 4, 232, 33, 0, 0, TAU); vc.clip(); }
    vc.beginPath(); vc.rect(-400, FLOOR + 3 + i * 13, 800, 13); vc.clip(); vc.globalAlpha = sc.gloss * (1 - i / 4); vc.setTransform(M); vc.drawImage(L.body.canvas, 0, 0); vc.restore();
  }
}
function drawBits(C) {
  for (const b of bits) {
    vc.save(); vc.setTransform(C); vc.lineCap = vc.lineJoin = 'round'; vc.translate(b.x, b.y); vc.rotate(b.r);
    if (b.flat) { const k = Math.cos(b.t * b.spin + b.r); vc.globalAlpha = clamp((3 - b.t) * 2, 0, 1); vc.scale(1, k); vc.fillStyle = k > 0 ? b.c : light(b.c, 0.45); vc.fill(b.shape); }
    else { vc.globalAlpha = clamp((1.5 - b.t) * 3, 0, 1); if (b.shape) { vc.fillStyle = b.c; vc.fill(b.shape); stroke(vc, b.shape, b.line, 0.9); } else { vc.lineWidth = b.w; vc.strokeStyle = b.c; vc.stroke(poly(b.p, false)); } }
    vc.restore();
  }
}
const toolOn = () => playing && !forced && ((tab === 'cut' && sub.cut === 'snip' && flow() !== 'none') || (tab === 'hair' && sub.hair === 'streaks'));
function drawTool() {
  const c = vc; c.save(); c.setTransform(D, 0, 0, D, ptr.sx * D, ptr.sy * D); c.lineJoin = c.lineCap = 'round'; c.shadowColor = 'rgba(30,4,14,.45)'; c.shadowBlur = 7 * D; c.shadowOffsetY = 4 * D; c.shadowOffsetX = 2 * D;
  const steel = grad(c, 0, -8, 0, 8, [[0, '#ffffff'], [0.45, '#b9bfcc'], [0.55, '#8b92a3'], [1, '#e8ebf2']]), brass = grad(c, 0, -12, 0, 12, [[0, '#fbe7ac'], [0.5, '#c9943a'], [1, '#7d5219']]);
  if (tab === 'hair') {
    dot(c, 0, 0, 12, alpha(dyeC, 0.4), '#fff6ee', 2); c.rotate(-0.6); c.fillStyle = dyeC; c.fill(P('M-6,2 L6,2 L5,20 L-5,20Z'));
    c.fillStyle = grad(c, -8, 0, 8, 0, [[0, '#7d5219'], [0.4, '#fbe7ac'], [1, '#8a5f1c']]); c.fill(P('M-7,18 h14 v13 h-14Z')); c.fillStyle = grad(c, -6, 0, 6, 0, [[0, '#4a0a1c'], [0.4, '#c23a58'], [1, '#3a0716']]); c.fill(P('M-6,31 h12 l1,40 q-7,8 -14,0Z'));
  } else if (tool === 'grow') { dot(c, 0, 0, 18, 'rgba(255,240,214,.45)', '#fff6ee', 2.4); c.shadowColor = 'transparent'; stroke(c, 'M0,-8 V9 M-6,3 L0,10 L6,3', '#5a0f26', 3.2); } else if (tool === 'clippers') {
    c.rotate(0.5); c.fillStyle = steel; c.fill(P('M-6,-13 h9 v26 h-9Z')); c.shadowColor = 'transparent'; for (let i = -12; i <= 11; i += 3) stroke(c, `M-11,${i} H-4`, '#dfe3ea', 1.5); c.fillStyle = grad(c, 0, -14, 0, 14, [[0, '#d0526f'], [0.4, '#8f1531'], [1, '#3a0716']]); c.fill(P('M3,-14 h52 q14,0 14,14 q0,14 -14,14 h-52Z')); c.fillStyle = brass; c.fill(P('M20,-3 h20 v6 h-20Z'));
  } else {
    c.rotate(0.5);
    for (const s of [-1, 1]) {
      c.save(); c.translate(16, 0); c.rotate(s * snipA); c.fillStyle = steel; c.fill(P(`M-46,${s} Q-20,${s * -5} 2,${s * -4} L8,${s * 4} Q-20,${s * 4} -46,${s}Z`));
      if (tool === 'thin') for (let i = -38; i < -6; i += 4) stroke(c, `M${i},${s * 3.4} v${s * -4.500}`, '#6b7183', 1.3);
      stroke(c, `M4,0 L20,${s * 5}`, brass, 6); c.beginPath(); c.ellipse(31, s * 10, 12, 9.500, s * 0.3, 0, TAU); c.strokeStyle = brass; c.lineWidth = 4.600; c.stroke(); c.restore();
    }
    c.shadowColor = 'transparent'; dot(c, 16, 0, 3, '#fbe7ac', '#7d5219', 1.2);
  }
  c.restore();
}

/* ---------- cutting, growing and streaks ---------- */
const flow = () => HAIR[G.look.hair.style].flow;
function dropLock(i, y, end) {
  const h = G.look.hair, S = HAIR[h.style], s = strands(h)[i];
  if (end - y < 5 || bits.length > 160 || gone(h, s) || (s.l === 'b' && S.flow === 'down' && Math.abs(s.u) < 0.5)) return;
  const pts = strandPts(S, s, y, end), mx = pts[pts.length >> 1][0], my = (y + end) / 2, bend = (Math.random() - 0.5) * Math.min(46, (end - y) * 0.4), w = S.tex === 'curl' || S.tex === 'plait' ? 6 : 4.2;
  const col = h.dye[i] || (h.tips && end - y < 60 ? h.tips : strandColor(h, i)), n = pts.length - 1;
  bits.push({
    shape: limb(pts.map(([a, b], k) => [a - mx + bend * Math.sin((k / n) * Math.PI), b - my]), t => w * Math.pow(Math.max(0.05, 4 * t * (1 - t)), 0.4)),
    c: col, line: dark(col, 0.4), x: mx, y: my - liftOf(G.look), vx: (Math.random() - 0.5) * 70, vy: -20 + Math.random() * 60, r: 0, vr: (Math.random() - 0.5) * 2.4, t: 0,
  });
}
function setLen(i, y) {
  const h = G.look.hair, s = strands(h)[i];
  y = Math.round(clamp(y, s.min, s.max));
  if (y < h.len[i]) dropLock(i, y, h.len[i]);
  h.len[i] = y;
}
/* which strands are under this spot (hair hidden behind the face or shaved off does not count) */
function onHair(x, y, more = 0) {
  const h = G.look.hair, S = HAIR[h.style], face = Math.abs(x) < 45 && y < 188, hit = [];
  strands(h).forEach((s, i) => {
    if ((s.l === 'b' && face && S.flow === 'down') || gone(h, s)) return;
    const e = h.len[i];
    if (y < s.y0 || y > e) return;
    const w = (S.tex === 'plait' && s.l === 'f' ? 14 : S.tex === 'curl' ? 8 : 6) + more;
    if (Math.abs(strandX(S, s, y, e) - x) < w) hit.push(i);
  });
  return hit;
}
function radHit(x, y) {
  const S = HAIR[G.look.hair.style], dy = y - RC[1];
  let a = (Math.atan2(dy, x) * 180) / Math.PI;
  while (a < S.a0) a += 360;
  return a > S.a1 ? null : { d: Math.hypot(x, dy), k: ((a - S.a0) / (S.a1 - S.a0)) * (RADN - 1) };
}
let strokeSaved = false, lastSnip = 0, cutX = null; /* cutX: how far sideways the hair has changed since it was last painted */
function once() { if (!strokeSaved) { remember(); strokeSaved = true; } }
function brushDye(h, S, x, y) {
  let did = false;
  const put = k => { if (h.dye[k] !== dyeC) { once(); h.dye[k] = dyeC; did = true; } };
  onHair(x, y).forEach(put);
  if (S.flow === 'rad') { const r = radHit(x, y); if (r && r.d > 40) { const k = Math.round(r.k); if (r.d < h.rad[k] + 8) put(1000 + k); } }
  (S.bun || []).forEach(([u, v, r], k) => { if (Math.hypot(x - u, y - v) < r) put(2000 + k); });
  return did;
}
function trimRound(h, S, x, y, to) {
  let did = false; const r = S.flow === 'rad' && radHit(x, y);
  if (r) for (let k = Math.max(0, Math.floor(r.k - 0.6)); k <= Math.min(RADN - 1, Math.ceil(r.k + 0.6)); k++) {
    const was = h.rad[k], d = to == null ? r.d : to;
    if (was - d < 3 || was <= 62 || r.d > was + 4) continue;
    once(); did = true; h.rad[k] = Math.round(Math.max(60, d)); const a = radA(S, k);
    if (bits.length < 160) bits.push({ p: [[-3, 0], [3, 1]], c: h.dye[1000 + k] || h.tips || h.color, w: 13, x: Math.cos(a) * (was - 6), y: RC[1] + Math.sin(a) * (was - 6) - liftOf(G.look), vx: (Math.random() - 0.5) * 120, vy: -60, r: 0, vr: 4, t: 0 });
  }
  return did;
}
function brushCut(h, S, x, y) {
  let did = false;
  onHair(x, y).forEach(i => {
    const all = strands(h), s = all[i];
    if (h.len[i] - y < 3 || h.len[i] <= s.min) return;
    if (tool === 'thin' && rnd(i * 3.1 + Math.floor(y / 14)) < 0.55) return;
    once(); did = true;
    if (S.tex === 'plait' && s.side) all.forEach((z, j) => { if (z.side === s.side) setLen(j, Math.min(h.len[j], y)); });
    else setLen(i, y + (tool === 'thin' ? rnd(i * 5 + y) * 26 : S.blunt ? 0 : (rnd(i + 5) - 0.5) * 3));
  });
  return trimRound(h, S, x, y) || did;
}
function brushClip(h, S, x, y) {
  let did = false; const all = strands(h);
  onHair(x, y, 7).forEach(i => { if (h.len[i] <= all[i].min + 1) return; once(); did = true; setLen(i, all[i].min); });
  return trimRound(h, S, x, y, 62) || did;
}
function brushGrow(h, S, x, y) {
  let did = false;
  const bangs = Math.abs(x) < 44 && y < 150;
  strands(h).forEach((s, i) => {
    if ((s.l === 'g') !== bangs || gone(h, s)) return;
    const e = h.len[i], at = clamp(y, s.y0, e);
    if (e < s.max && Math.abs(strandX(S, s, at, e) - x) < 13) { once(); h.len[i] = Math.round(Math.min(s.max, e + 2)); did = true; }
  });
  const r = S.flow === 'rad' && radHit(x, y);
  if (r) for (let k = Math.max(0, Math.round(r.k) - 2); k <= Math.min(RADN - 1, Math.round(r.k) + 2); k++) if (h.rad[k] < 132) { once(); h.rad[k] += 1; did = true; }
  return did;
}
const ACT = { scissors: brushCut, thin: brushCut, clippers: brushClip, grow: brushGrow };
function work(ax, ay, bx, by) {
  const h = G.look.hair, S = HAIR[h.style], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3)), dye = tab === 'hair', act = dye ? brushDye : ACT[tool];
  let did = false;
  for (let q = 0; q <= n; q++) did = act(h, S, lerp(ax, bx, q / n), lerp(ay, by, q / n)) || did;
  if (!did) return;
  const e = HAIR[h.style].flow === 'rad' || HAIR[h.style].tex === 'plait' || HAIR[h.style].tex === 'bubble' ? 400 : 46, x0 = Math.min(ax, bx) - e, x1 = Math.max(ax, bx) + e;
  if (!figDirty) cutX = [x0, x1]; else if (cutX) cutX = [Math.min(cutX[0], x0), Math.max(cutX[1], x1)];
  figDirty = Math.max(figDirty, 1); save();
  if (tool !== 'grow' && performance.now() - lastSnip > (dye ? 230 : 130)) { lastSnip = performance.now(); tone(dye ? 'spray' : tool === 'clippers' ? 'buzz' : 'snip'); }
}
view.addEventListener('pointerdown', e => {
  if (!toolOn() || camT < 1) return;
  e.preventDefault(); try { view.setPointerCapture(e.pointerId); } catch {}
  down = true; strokeSaved = false; ptr = point(e); work(ptr.x, ptr.y, ptr.x, ptr.y); dirty = true;
});
view.addEventListener('pointermove', e => {
  if (!G || !cam) return;
  const q = point(e); eyesTo = e.pointerType === 'mouse' || down ? q : null;
  if (!toolOn()) { ptr = null; return; }
  if (down && ptr) { work(ptr.x, ptr.y, q.x, q.y); snipA = 0.1 + 0.32 * Math.abs(Math.sin((q.sx + q.sy) / 16)); } else snipA = 0.35;
  ptr = q; dirty = true;
});
function release(e) { if (down) { figDirty = Math.max(figDirty, 1); cutX = null; syncMenu(); } down = false; if (e.pointerType !== 'mouse') ptr = eyesTo = null; dirty = true; }
view.addEventListener('pointerup', release);
view.addEventListener('pointercancel', release);
view.addEventListener('pointerleave', () => { eyesTo = null; if (!down) { ptr = null; dirty = true; } });

/* one-tap color jobs; kept with the hair so a new style gets them too */
const BLENDS = {
  high: { n: 'Highlights', f: (u, l, i) => rnd(i * 5 + 1) > 0.6 }, frame: { n: 'Face frame', f: (u, l) => l === 'f' && Math.abs(u) < 0.87 }, peek: { n: 'Peekaboo', f: (u, l) => l === 'b' },
  split: { n: 'Half and half', f: u => u > 0 }, rainbow: { n: 'Rainbow', f: () => true },
};
const RAINBOW = ['#e8395a', '#f58a3c', '#f7d13e', '#4fb86a', '#3f8fe0', '#7a4fd0', '#e0509a'];
function blend(h) {
  h.dye = {}; h.split = null; const b = h.blend; if (!b || !BLENDS[b.k]) return h;
  const put = (key, u, l, i) => { if (BLENDS[b.k].f(u, l, i)) h.dye[key] = b.k === 'rainbow' ? RAINBOW[Math.min(6, Math.floor(((u + 1) / 2) * 7))] : b.c; }, S = HAIR[h.style];
  strands(h).forEach((s, i) => put(i, clamp(s.u ?? 0, -1, 1), s.l, i));
  h.rad.forEach((_, i) => put(1000 + i, Math.cos(radA(S, i)), i % 3 ? 'b' : 'f', i));
  (S.bun || []).forEach(([x], i) => put(2000 + i, x / 60, 'b', i));
  if (b.k === 'split') h.split = b.c;
  return h;
}
function restyle(l, id) { const was = l.hair; l.hair = newHair(id, was); if (was.blend) { l.hair.blend = was.blend; blend(l.hair); } }

/* ---------- menu parts ---------- */
let syncs = [], thumbs = [], thumbRun = 0;
const box_ = $('options');
const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
function btn(cls, txt, fn) { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; }
function heading(t) { const h = el('h2', 'label', t); box_.append(h); return h; }
function note(t) { const p = el('p', 'note', t); box_.append(p); return p; }
const showing = (show, ...els) => { if (show) syncs.push(() => { const h = !show(); els.forEach(e => { e.hidden = h; }); }); };
function backing(c, w, h = w, deep) { const g = c.createRadialGradient(w / 2, w * 0.34, 0, w / 2, w * 0.4, w * 0.8); (deep ? ['#b2607a', '#8a3152', '#55152f'] : ['#fff7f0', '#f4d9d2', '#dba9a8']).forEach((v, i) => g.addColorStop(i ? 0.2 + i * 0.4 : 0, v)); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = g; c.fillRect(0, 0, w, h); }
/* a grid of choices, each shown on the client who is in the chair */
function options(list, get, set, crop, o = {}) {
  const g = el('div', o.scene ? 'grid places' : 'grid'), px = 176, py = o.scene ? 246 : 176; if (o.title) showing(o.show, heading(o.title)); box_.append(g); showing(o.show, g);
  for (const [id, d] of Object.entries(list)) {
    const b = btn('opt', null, () => change(l => set(l, id, d), o.sound)), cv = el('canvas');
    cv.width = px; cv.height = py; cv.setAttribute('aria-hidden', 'true');
    b.append(cv, el('span', '', d.n)); g.append(b);
    if (get) syncs.push(() => b.setAttribute('aria-pressed', String(get(G.look) === id)));
    thumbs.push({ el: b, sig: '', make: () => { const l = clone(G.look); if (!get || get(l) !== id) set(l, id, d); if (o.prep) o.prep(l); return lookNow(l); }, paint: l => {
      const c = cv.getContext('2d', { willReadFrequently: false }), [x, y, s] = typeof crop === 'function' ? crop() : cropFor(crop), k = py / s, m = s * px / py / 2; backing(c, px, py, sub[tab] === 'back');
      if (o.scene) { c.setTransform(k, 0, 0, k, px / 2 - x * k, py / 2 - y * k); ZOOM = k; SCENES[sceneOf(l)].draw(c, x - m, y - s / 2, x + m, y + s / 2, { col: client().bg }); }
      c.setTransform(k, 0, 0, k, px / 2 - x * k, py / 2 - y * k); drawPerson(c, client(), l, {}, o.scene ? sceneOf(l) : 'studio');
    }, scene: o.scene && (l => sceneOf(l)) });
  }
}
/* rows of colors. kind sets what they look like: hair, stick, pan, polish, cloth or lens */
function swatches(title, list, get, set, o = {}) {
  const h = heading(title), r = el('div', 'dots ' + (o.kind || 'cloth')); box_.append(r); showing(o.show, h, r);
  const add = (n, v) => {
    const b = btn(v ? 'dot' : 'dot bare', null, () => set(v));
    b.title = n; b.setAttribute('aria-label', n); if (v) b.style.setProperty('--c', v);
    r.append(b); syncs.push(() => b.setAttribute('aria-pressed', String((get() || null) === v)));
  };
  if (o.none) add(o.none, null);
  list.forEach(([n, v]) => add(n, v));
  /* any other color */
  const any = el('label', 'dot any'), inp = el('input'), known = new Set(list.map(x => x[1])); inp.type = 'color'; inp.setAttribute('aria-label', title + ': any color'); any.title = 'Any color'; any.append(inp); r.append(any);
  let held = false; inp.oninput = () => { const keep = undo.length; set(inp.value); if (held && undo.length > keep) { undo.pop(); } held = true; }; inp.onchange = () => { held = false; };
  syncs.push(() => { const v = get(); any.classList.toggle('on', !!v && !known.has(v)); if (v && !known.has(v)) any.style.setProperty('--c', v); if (v && document.activeElement !== inp) inp.value = v; });
}
function patterns(get, set, show) {
  const h = heading('Pattern'), r = el('div', 'dots'); box_.append(r); showing(show, h, r);
  for (const [id, n] of PATTERNS) {
    const b = btn('pat', null, () => set(id)), cv = el('canvas'); let was = '';
    b.title = n; b.setAttribute('aria-label', n); cv.width = cv.height = 96; b.append(cv); r.append(b);
    syncs.push(() => {
      const p = get(); if (!p || !p.c) return;
      b.setAttribute('aria-pressed', String((p.p || 'solid') === id));
      if (was === p.c) return; was = p.c;
      const c = cv.getContext('2d'); c.setTransform(2.2, 0, 0, 2.2, 0, 0); c.fillStyle = fabric(p.c, id); c.fillRect(0, 0, 96, 96); c.fillStyle = grad(c, 0, 0, 44, 44, [[0, 'rgba(255,255,255,.28)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(40,6,20,.22)']]); c.fillRect(0, 0, 96, 96);
    });
  }
}
function buttons(list, show) {
  const r = el('div', 'row'); box_.append(r); showing(show, r);
  list.forEach(([n, fn, on]) => { const b = btn('chip', n, fn); r.append(b); if (on) syncs.push(() => b.setAttribute('aria-pressed', String(on()))); });
  return r;
}
const choices = (title, list, get, set, show) => { const h = heading(title); showing(show, h); buttons(Object.entries(list).map(([id, d]) => [d.n, () => change(l => set(l, id)), () => get(G.look) === id]), show); };

/* ---------- what each menu holds ---------- */
const rail = k => () => {
  const now = l => (k === 'full' ? l.outfit.full : k === 'layer' || !l.outfit.full ? l.outfit[k] : null);
  const cur = () => now(G.look), on = () => !!(cur() && cur().c), put = (f, v) => change(l => { now(l)[f] = v; }, 'cloth');
  options(WARDROBE[k], l => (now(l) ? now(l).id : null), (l, id, d) => {
    l.outfit[k] = d.d ? { id, c: d.d.c, p: d.d.p } : { id };
    if (k === 'top' || k === 'bottom') l.outfit.full = null;
  }, { full: [0, 560, 860], top: [0, 338, 350], bottom: [0, 690, 610], layer: [0, 450, 640] }[k], { sound: 'cloth' });
  swatches('Color', FABC, () => (cur() || {}).c, v => put('c', v), { show: on });
  patterns(cur, v => put('p', v), on);
  const def = () => { const c = cur(); return c && WARDROBE[k][c.id] && WARDROBE[k][c.id].m || 'cotton'; };
  choices('Fabric', MATS, () => (cur() && cur().m) || def(), (l, id) => { now(l).m = id; }, on);
};
const extra = k => () => {
  const hand = () => { const [x, y] = handAt(-1); return [x, y - liftOf(G.look) + 6, 150]; }, bag = () => { const [x, y] = handAt(-1); return [x + 20, y - liftOf(G.look) + 90, 420]; };
  options(EXTRAS[k], l => l.extras[k].id, (l, id, d) => { l.extras[k] = d.d ? { id, c: d.d, p: d.p || 'solid' } : { id }; }, { hat: [0, 66, 260], glasses: [0, 134, 124], ear: [0, 158, 158], neck: [0, 244, 176], wrist: hand, bag, back: [0, 400, 760] }[k]);
  const on = () => G.look.extras[k].id !== 'none', put = (f, v) => change(l => { l.extras[k][f] = v; });
  swatches('Color', FABC, () => G.look.extras[k].c, v => put('c', v), { show: on });
  if (k === 'hat' || k === 'bag') patterns(() => G.look.extras[k], v => put('p', v), on);
};
function wearTheme(l, id, t) {
  const it = a => ({ id: a[0], c: a[1], p: a[2] || 'solid', ...(a[3] ? { m: a[3] } : {}) }), o = l.outfit;
  o.full = t.full ? it(t.full) : null; if (t.top) o.top = it(t.top); if (t.bottom) o.bottom = it(t.bottom); o.layer = t.layer ? it(t.layer) : { id: 'none' };
  l.shoes = it(t.shoes); l.socks = t.socks ? { id: t.socks[0], c: t.socks[1] } : { id: 'none', c: l.socks.c || '#fffaf7' };
  for (const k of Object.keys(EXTRAS)) l.extras[k] = t.x[k] ? it(t.x[k]) : { id: 'none' };
  l.scene = t.scene; l.theme = id; const [p, m] = THEMEPOSE[id] || []; l.pose = p || 'classic'; l.mood = m || 'calm';
}
const THEMEPOSE = { carpet: ['hips', 'soft'], sixties: ['peace', 'smile'], disco: ['cheer', 'smile'], wedding: ['easy', 'soft'], princess: ['clasp', 'dream'], fairy: ['tada', 'soft'], punk: ['hips', 'side'], stage: ['classic', 'side'], boss: ['classic', 'soft'], paris: ['easy', 'side'], beach: ['wave', 'smile'], court: ['thumb', 'smile'], street: ['peace', 'side'], ranch: ['hips', 'wink'], snow: ['cheer', 'laugh'], santa: ['wave', 'laugh'], birthday: ['wave', 'laugh'], spooky: ['tada', 'side'], sleep: ['back', 'dream'], flapper: ['tada', 'kiss'] };
const LENGTHS = [['Ear', 140], ['Jaw', 168], ['Chin', 192], ['Shoulder', 244], ['Chest', 318], ['Waist', 424], ['Hips', 545]];
const PUFFS = [['Close', 64], ['Short', 74], ['Medium', 86], ['Big', 104], ['Huge', 128]];
function toLength(y) {
  change(l => {
    const h = l.hair, S = HAIR[h.style];
    if (S.flow === 'rad') h.rad = h.rad.map((_, i) => Math.round(y + (rnd(i) - 0.5) * 6));
    else strands(h).forEach((s, i) => { if (s.l !== 'g') setLen(i, y + (S.blunt ? 0 : (rnd(i + 9) - 0.5) * 9)); });
  }, 'snip');
}
function evenUp() {
  const h = G.look.hair, v = flow() === 'rad' ? h.rad : h.len.filter((_, i) => strands(h)[i].l !== 'g');
  toLength(v.reduce((a, b) => a + b, 0) / v.length);
}
function letDown(why) { note(why); buttons([['Let it down', () => { change(l => restyle(l, 'long'), 'snip'); menu(); }]]); }
const TOOLS = { scissors: ['Scissors', 'Drag across the hair to cut it. Bangs count too.'], thin: ['Texture shears', 'Drag across for soft, choppy ends. They only take some of the strands.'], clippers: ['Clippers', 'Rub over the hair to take it right down short.'], grow: ['Grow it', 'Rub over the hair to grow it longer.'] };
function snipMenu() {
  if (flow() === 'none') return letDown('This style is too short or tied up to snip. Let it down first.');
  buttons(Object.entries(TOOLS).map(([id, [n]]) => [n, () => { tool = id; syncMenu(); }, () => tool === id]));
  const p = note(''); syncs.push(() => { p.textContent = TOOLS[tool][1]; });
  const rad = flow() === 'rad';
  heading(rad ? 'One-tap size' : 'One-tap length');
  buttons((rad ? PUFFS : LENGTHS).map(([n, y]) => [n, () => toLength(y)]));
  heading('Fix it');
  buttons([['Even up the ends', evenUp], ['Grow it all back', () => change(l => fillHair(l.hair))]]);
}
function cutsMenu() {
  const S = HAIR[G.look.hair.style];
  if (S.flow === 'none' || S.spike) return letDown('Salon cuts need hair that hangs loose. Let it down first.');
  options(S.flow === 'rad' ? SHAPES : CUTS, null, (l, id) => salonCut(l.hair, id), S.flow === 'rad' ? [0, 110, 290] : [0, 210, 430], { sound: 'snip' });
}
/* shoe and sock pictures leave long skirts and trousers out, so the shoes can be seen */
const bareLegs = l => { l.outfit = { full: null, top: { id: 'tee', c: '#fffaf7', p: 'solid' }, bottom: { id: 'bike', c: '#29202b', p: 'solid' }, layer: { id: 'none' } }; };
const EYE = [23, 128, 74], CHEEK = [0, 146, 130], M = () => G.look.makeup;
const nailCrop = () => { const [x, y] = handAt(1); return [x - 14, y - liftOf(G.look) + 18, 78]; };
const MENU = {
  hair: { n: 'Hair', g: {
    style: ['Style', () => options(HAIR, l => l.hair.style, restyle, [0, 156, 340])],
    color: ['Color', () => { swatches('All over', HAIRC, () => G.look.hair.color, v => change(l => { l.hair.color = v; }, 'spray'), { kind: 'hair' }); swatches('Dip-dyed ends', HAIRC, () => G.look.hair.tips, v => change(l => { l.hair.tips = v; }, 'spray'), { none: 'No dip-dye', kind: 'hair' }); }],
    streaks: ['Streaks', () => {
      note('Pick a color, then brush it through the hair, or tap a color job.');
      swatches('Brush color', HAIRC, () => dyeC, v => { dyeC = v; syncMenu(); }, { kind: 'hair' });
      heading('Color jobs'); buttons([...Object.entries(BLENDS).map(([k, b]) => [b.n, () => change(l => { l.hair.blend = { k, c: dyeC }; blend(l.hair); }, 'spray'), () => !!G.look.hair.blend && G.look.hair.blend.k === k]), ['Wash it all out', () => change(l => { l.hair.blend = null; blend(l.hair); }, 'spray')]]);
    }],
  } },
  cut: { n: 'Cut', g: {
    snip: ['Snip', snipMenu],
    cuts: ['Salon cuts', cutsMenu],
    bangs: ['Bangs', () => {
      if (['buzz', 'quiff', 'curltop'].includes(HAIR[G.look.hair.style].cap)) return letDown('Bangs need a longer style. Let it down first.');
      options(FRINGE, l => l.hair.fringe, (l, id) => { setFringe(l.hair, id); if (l.hair.blend) blend(l.hair); }, [0, 112, 170], { sound: 'snip' });
    }],
    shave: ['Undercut', () => {
      if (!canShave(G.look.hair)) return letDown('An undercut needs hair that hangs loose or is slicked back. Let it down first.');
      options(SIDES, l => l.hair.side, (l, id) => { l.hair.side = id; }, [0, 116, 190], { sound: 'buzz' });
      options(SHAVEART, l => l.hair.art, (l, id) => { l.hair.art = id; }, () => [G.look.hair.side === 'left' ? -34 : 34, 112, 96], { title: 'Shaved design', show: () => G.look.hair.side !== 'none', sound: 'buzz' });
    }],
    beard: ['Beard', () => { options(BEARD, l => l.beard, (l, id) => { l.beard = id; }, [0, 160, 132], { sound: 'buzz' }); swatches('Beard color', HAIRC, () => G.look.beardC, v => change(l => { l.beardC = v; }), { none: 'Natural', kind: 'hair', show: () => G.look.beard !== 'none' }); }],
  } },
  makeup: { n: 'Makeup', g: {
    lips: ['Lips', () => {
      swatches('Lipstick', LIPC, () => M().lip, v => change(l => { l.makeup.lip = v; }), { none: 'Bare lips', kind: 'stick' });
      choices('Finish', LIPFIN, l => l.makeup.fin, (l, id) => { l.makeup.fin = id; l.makeup.gloss = id === 'gloss'; if (!l.makeup.lip) l.makeup.lip = '#d4637a'; });
    }],
    shadow: ['Eyeshadow', () => {
      options(SHADOW, l => (l.makeup.shadow.c ? l.makeup.shadow.s : null), (l, id) => { l.makeup.shadow = { ...l.makeup.shadow, s: id, c: l.makeup.shadow.c || '#a98be3' }; }, EYE);
      swatches('Shade', EYEC, () => M().shadow.c, v => change(l => { l.makeup.shadow.c = v; }), { none: 'No eyeshadow', kind: 'pan' });
      swatches('Second shade', EYEC, () => M().shadow.c2, v => change(l => { l.makeup.shadow.c2 = v; }), { none: 'Match the first', kind: 'pan', show: () => !!M().shadow.c });
    }],
    liner: ['Liner', () => { options(LINER, l => l.makeup.liner, (l, id) => { l.makeup.liner = id; }, EYE); swatches('Liner color', INKC, () => M().linerC, v => change(l => { l.makeup.linerC = v; }), { none: 'Black', kind: 'pan', show: () => M().liner !== 'none' }); }],
    lash: ['Lashes', () => options(LASH, l => l.makeup.lash, (l, id) => { l.makeup.lash = id; }, EYE)],
    brow: ['Brows', () => { options(BROWS, l => l.makeup.brow.s, (l, id) => { l.makeup.brow = { ...l.makeup.brow, s: id }; }, [23, 118, 74]); swatches('Brow color', HAIRC, () => M().brow.c, v => change(l => { l.makeup.brow = { ...l.makeup.brow, c: v }; }), { none: 'Natural', kind: 'hair' }); }],
    blush: ['Blush', () => {
      options(BLUSH, l => (l.makeup.blush.c ? l.makeup.blush.s : null), (l, id) => { l.makeup.blush = { s: id, c: l.makeup.blush.c || '#f0647f' }; }, CHEEK);
      swatches('Shade', CHEEKC, () => M().blush.c, v => change(l => { l.makeup.blush.c = v; }), { none: 'No blush', kind: 'pan' });
    }],
    glow: ['Glow', () => options(GLOW, l => l.makeup.glow, (l, id) => { l.makeup.glow = id; }, CHEEK)],
    face: ['Sparkle', () => options(FACE, l => l.makeup.face, (l, id) => { l.makeup.face = id; }, CHEEK)],
    lens: ['Contacts', () => swatches('Eye color', LENSC, () => M().eyeC, v => change(l => { l.makeup.eyeC = v; }), { none: 'Their own eyes', kind: 'lens' })],
    nails: ['Nails', () => {
      options(NAILS, l => l.nails.s, (l, id) => { l.nails.s = id; }, nailCrop);
      const on = () => G.look.nails.s !== 'none';
      swatches('Polish', POLISH, () => G.look.nails.c, v => change(l => { l.nails.c = v; if (l.nails.s === 'none') l.nails.s = 'round'; }), { kind: 'polish' });
      choices('Nail art', NAILART, l => l.nails.a, (l, id) => { l.nails.a = id; }, on);
    }],
  } },
  outfit: { n: 'Outfit', g: { theme: ['Themes', () => options(THEMES, l => l.theme, wearTheme, [0, 470, 1080], { scene: 1, sound: 'wow' })], full: ['Whole looks', rail('full')], top: ['Tops', rail('top')], bottom: ['Bottoms', rail('bottom')], layer: ['Jackets', rail('layer')] } },
  shoes: { n: 'Shoes', g: {
    shoes: ['Shoes', () => {
      options(SHOES, l => l.shoes.id, (l, id, d) => { l.shoes = { id, c: d.d, p: 'solid' }; }, [0, 878, 270], { sound: 'cloth', prep: bareLegs });
      swatches('Color', FABC, () => G.look.shoes.c, v => change(l => { l.shoes.c = v; }));
      patterns(() => G.look.shoes, v => change(l => { l.shoes.p = v; }));
    }],
    socks: ['Socks', () => {
      options(SOCKS, l => l.socks.id, (l, id) => { l.socks.id = id; l.socks.c = l.socks.c || '#fffaf7'; }, [0, 770, 440], { sound: 'cloth', prep: bareLegs });
      swatches('Color', FABC, () => G.look.socks.c, v => change(l => { l.socks.c = v; }), { show: () => G.look.socks.id !== 'none' });
    }],
  } },
  extras: { n: 'Extras', g: {
    pose: ['Poses', () => options(POSES, l => l.pose || 'classic', (l, id) => { l.pose = id; }, [0, 262, 590])],
    mood: ['Expressions', () => options(MOODS, l => l.mood || 'calm', (l, id) => { l.mood = id; }, [0, 124, 176])],
    hat: ['Hats & bows', extra('hat')], glasses: ['Glasses', extra('glasses')], ear: ['Earrings', extra('ear')], neck: ['Necklaces', extra('neck')], wrist: ['Wrists & gloves', extra('wrist')], bag: ['Bags & props', extra('bag')], back: ['Wings', extra('back')], scene: ['Places', () => options(SCENES, sceneOf, (l, id) => { l.scene = id; }, [0, 470, 1080], { scene: 1, sound: 'wow' })] } },
};
function strip(bar, cls, entries, cur, go) {
  bar.replaceChildren(...entries.map(([id, n, ic]) => {
    const b = btn(cls, null, () => { go(id); ptr = null; if (G.look.pose || G.look.mood || has(G.look.extras, 'glasses')) figDirty = 2; menu(); if (aimed !== JSON.stringify(viewBox())) aim(); const p = bar.querySelector('[aria-pressed=true]'); p.focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    if (ic) b.append(icon(ic)); b.append(el('span', '', n)); b.setAttribute('aria-pressed', String(id === cur)); return b;
  }));
}
function menu() {
  const at = $('subs').dataset.tab === tab ? $('subs').scrollLeft : 0;
  strip($('tabs'), 'tab', Object.entries(MENU).map(([id, m]) => [id, m.n, id]), tab, id => { tab = id; });
  strip($('subs'), 'chip', Object.entries(MENU[tab].g).map(([id, [n]]) => [id, n]), sub[tab], id => { sub[tab] = id; });
  $('subs').dataset.tab = tab; $('subs').scrollLeft = at;
  syncs = []; thumbs = []; box_.replaceChildren(); box_.scrollTop = 0;
  MENU[tab].g[sub[tab]][1]();
  box_.classList.toggle('lone', box_.children.length === 1 && box_.firstChild.className === 'grid');
  view.classList.toggle('tooling', toolOn());
  dirty = true; syncMenu();
}
function syncMenu() { syncs.forEach(f => f()); drawThumbs(); }
/* menu pictures are painted a few at a time, only the ones in sight, and only when they would look different */
function drawThumbs() {
  const run = ++thumbRun, q = thumbs.slice(), a = box_.getBoundingClientRect();
  const step = () => {
    if (run !== thumbRun) return;
    if (camT < 1 || down) { requestAnimationFrame(step); return; }
    const t = performance.now();
    while (q.length && performance.now() - t < 9) {
      const n = q.shift(), r = n.el.getBoundingClientRect();
      if (!r.width || r.bottom < a.top - 90 || r.top > a.bottom + 160 || r.right < a.left - 90 || r.left > a.right + 160) continue;
      const l = n.make(), sig = JSON.stringify(l) + G.i; if (sig === n.sig) continue;
      n.sig = sig; n.paint(l);
    }
    if (q.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
let scrollT; box_.addEventListener('scroll', () => { clearTimeout(scrollT); scrollT = setTimeout(drawThumbs, 60); }, true);

/* ---------- the visit ---------- */
function portrait(cv, i, look, px = 112) { cv.width = cv.height = px; const c = cv.getContext('2d'), [, y, z] = cropFor([0, 124, 190]), k = px / z; backing(c, px); c.setTransform(k, 0, 0, k, px / 2, px / 2 - y * k + liftOf(look) * k); drawPerson(c, CLIENTS[i], look, { smile: 0.4 }, 'studio'); }
function card() {
  const c = client(); $('name').textContent = c.name; $('say').textContent = c.say; view.setAttribute('aria-label', c.name + ' standing in the salon');
  portrait($('face'), G.i, startLook(c));
}
function visit(i, look) {
  G.i = i; G.visit++; G.look = look || startLook(CLIENTS[i]); if (!SCENES[G.look.scene]) G.look.scene = 'salon';
  undo = []; $('undo').disabled = true; smileTo = 0; forced = null; bits = []; tab = 'hair'; sub.hair = 'style'; figDirty = 2;
  card(); menu(); if (room.scene !== sceneOf(G.look) || room.who !== i) paintRoom(); aim(); save(); tone('wow');
}
const next = () => curtain(() => visit((G.i + 1) % CLIENTS.length));
function people() {
  $('people').replaceChildren(...CLIENTS.map((c, i) => {
    const cv = el('canvas'), b = btn('person', null, () => { $('peopleBox').close(); if (i !== G.i) curtain(() => visit(i)); });
    b.setAttribute('aria-pressed', String(i === G.i)); b.append(cv, el('span', '', c.name)); setTimeout(() => portrait(cv, i, startLook(c), 160), 30 + i * 24); return b;
  }));
  $('peopleBox').showModal();
}
function surprise() {
  if (SHOW.shut) return;
  const maybe = (p, a, b) => (Math.random() < p ? a() : b), col = a => pick(a)[1], any = o => pick(Object.keys(o)), pal = [col(FABC), col(FABC), col(FABC)];
  const it = (k, c, p) => { const id = pick(Object.keys(WARDROBE[k]).filter(x => x !== 'none')); return { id, c, p: maybe(p, () => pick(PATTERNS)[0], 'solid'), ...maybe(0.25, () => ({ m: pick(['satin', 'velvet', 'leather', 'metal', 'knit']) }), {}) }; };
  change(l => {
    const st = any(HAIR), whole = Math.random() < 0.55, S = HAIR[st];
    l.hair = newHair(st, { color: col(HAIRC), tips: maybe(0.25, () => col(HAIRC), null), fringe: 'none' });
    if (S.cap === 'part' && !S.fringe) setFringe(l.hair, maybe(0.55, () => any(FRINGE), 'none'));
    if (S.flow === 'down' && Math.random() < 0.35) salonCut(l.hair, any(CUTS));
    if (canShave(l.hair) && Math.random() < 0.12) { l.hair.side = pick(['left', 'right', 'both']); l.hair.art = any(SHAVEART); }
    if (Math.random() < 0.22) { l.hair.blend = { k: any(BLENDS), c: col(HAIRC) }; blend(l.hair); }
    const fin = any(LIPFIN);
    l.makeup = {
      lip: maybe(0.88, () => col(LIPC), null), gloss: fin === 'gloss', fin, shadow: { c: maybe(0.78, () => col(EYEC), null), c2: maybe(0.35, () => col(EYEC), null), s: any(SHADOW) }, liner: any(LINER), linerC: maybe(0.25, () => col(INKC), null),
      lash: pick(['natural', 'full', 'doll', 'wispy', 'cat', 'mega']), brow: { s: maybe(0.4, () => any(BROWS), 'natural'), c: null }, blush: { c: maybe(0.7, () => col(CHEEKC), null), s: any(BLUSH) }, glow: maybe(0.5, () => any(GLOW), 'none'), eyeC: maybe(0.15, () => col(LENSC), null), face: maybe(0.28, () => any(FACE), 'none'),
    };
    l.nails = { s: maybe(0.7, () => any(NAILS), 'none'), c: col(POLISH), a: any(NAILART) };
    l.outfit = { full: whole ? it('full', pal[0], 0.35) : null, top: it('top', pal[0], 0.4), bottom: it('bottom', pal[1], 0.2), layer: maybe(whole ? 0.1 : 0.32, () => it('layer', pal[2], 0.15), { id: 'none' }) };
    l.shoes = { id: any(SHOES), c: pick(pal), p: 'solid' }; l.socks = { id: maybe(0.55, () => any(SOCKS), 'none'), c: col(FABC) }; l.theme = null; l.pose = any(POSES); l.mood = maybe(0.7, () => any(MOODS), 'calm');
    for (const k of Object.keys(EXTRAS)) {
      const id = maybe({ hat: 0.32, wrist: 0.3, bag: 0.25, back: 0.05 }[k] || 0.42, () => any(EXTRAS[k]), 'none'), d = EXTRAS[k][id];
      l.extras[k] = d.d ? { id, c: Math.random() < 0.6 ? d.d : pick(pal), p: d.p || 'solid' } : { id };
    }
  }, 'wow');
  if (tab === 'cut') menu();
}

/* ---------- magazine covers and the lookbook ---------- */
function lines(c, text, w) { const out = ['']; for (const t of text.split(' ')) { const tryIt = (out[out.length - 1] + ' ' + t).trim(); if (c.measureText(tryIt).width > w && out[out.length - 1]) out.push(t); else out[out.length - 1] = tryIt; } return out; }
const DISPLAY = 'Shrikhand, "Cooper Black", Georgia, serif', TEXT = '"Albert Sans", "Segoe UI", sans-serif';
const covers = new Map(); /* covers on the page, painted again when their place arrives */
/* w and h are the size on the page; k is how many real pixels each of those gets */
function cover(cv, entry, w, h, k = Math.min(2, devicePixelRatio || 1)) {
  const c = cv.getContext('2d'), cl = CLIENTS[entry.i], l = entry.look, close = entry.crop === 'close', u = (w * k) / 300, X = close ? 22 : 26;
  cv.width = Math.round(w * k); cv.height = Math.round(h * k); if (cv.isConnected || !cv.style.width) { cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const up = liftOf(l), top_ = close ? (BIG ? -230 : -118) - up : BIG ? -262 : -160, s = cv.height / ((close ? 600 : 1014) - (close ? up : 0) - top_), ox = cv.width / 2 + (close ? 14 : X) * u, oy = -top_ * s, sc = SCENES[l.scene];
  c.setTransform(s, 0, 0, s, ox, oy); c.lineCap = c.lineJoin = 'round'; ZOOM = s;
  (sc || SCENES.studio).draw(c, -ox / s, top_, (cv.width - ox) / s, top_ + cv.height / s, { col: cl.bg });
  c.setTransform(s, 0, 0, s, ox, oy); footing(c); lifeOf(l.scene, 'back', c, 7 + entry.i * 3.7); for (const q of covers.keys()) if (!q.isConnected) covers.delete(q); covers.set(cv, [entry, w, h, k]);
  /* masthead behind the head */
  const deep = !sc || l.scene === 'studio' || ['cafe', 'garden', 'beach'].includes(l.scene); c.setTransform(u, 0, 0, u, 0, 0); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `400 57px ${DISPLAY}`; c.fillStyle = deep ? '#a5173a' : '#fff4ea'; c.shadowColor = deep ? 'rgba(255,255,255,.35)' : 'rgba(30,2,14,.5)'; c.shadowBlur = 8 * u; c.fillText('Cherry Bob', 150, 56, 284); c.shadowBlur = 0; c.shadowColor = 'transparent';
  c.setTransform(s, 0, 0, s, ox, oy); drawPerson(c, cl, l, { smile: 0.75, hip: 5 }, sceneOf(l)); if (!close) { c.setTransform(s, 0, 0, s, ox, oy); lifeOf(l.scene, 'front', c, 7 + entry.i * 3.7, 0.5); }
  /* cover lines */
  const H0 = cv.height / u; c.setTransform(u, 0, 0, u, 0, 0); c.fillStyle = grad(c, 0, H0 * 0.55, 0, H0, [[0, 'rgba(36,2,16,0)'], [1, 'rgba(36,2,16,.62)']]); c.fillRect(0, H0 * 0.55, 300, H0 * 0.45); if (!close) { c.save(); c.translate(0, 172); c.scale(1, 1.05); c.fillStyle = halo(c, 0, 0, 132, [[0, 'rgba(36,2,16,.5)'], [0.5, 'rgba(36,2,16,.3)'], [1, 'rgba(36,2,16,0)']]); c.fillRect(0, -140, 140, 280); c.restore(); }
  c.textAlign = 'left'; c.shadowColor = 'rgba(30,2,14,.6)'; c.shadowBlur = 5 * u; c.fillStyle = '#fff4ea';
  const o = l.outfit, wearing = o.full ? WARDROBE.full[o.full.id].n : WARDROBE.top[o.top.id].n, items = [HAIR[l.hair.style].n, wearing, SHOES[l.shoes.id].n]; c.font = `700 11.500px ${TEXT}`; const yay = lines(c, cl.yay, close ? 200 : 104); let y = H0 - 18 - (yay.length - 1) * 14;
  yay.forEach((t, i) => c.fillText(t, 14, y + i * 14)); y -= 19; c.font = `400 31px ${DISPLAY}`; c.fillStyle = '#ffdf97'; c.fillText(cl.name, 13, y, 200);
  if (!close) { let q = 118; for (const t of items) { c.font = `400 16px ${DISPLAY}`; c.fillStyle = '#fff4ea'; for (const p of lines(c, t, 88)) { c.fillText(p, 14, q, 92); q += 18; } c.fillStyle = '#ffdf97'; c.fillRect(14, q - 9, 20, 1.500); q += 12; } }
  c.shadowBlur = 0; c.shadowColor = 'transparent'; /* bar code */ c.fillStyle = '#fffaf5'; c.fillRect(249, H0 - 40, 39, 28); c.fillStyle = '#24060f'; for (let i = 0, x = 252; x < 284; i++) { const b = 0.7 + rnd(i + entry.i) * 1.500; c.fillRect(x, H0 - 37, b, 22); x += b + 0.9 + rnd(i + 40) * 1.2; }
}
const crops = (box, e, draw) => { box.replaceChildren(...[['full', 'Full length'], ['close', 'Close-up']].map(([id, n]) => { const b = btn('chip', n, () => { if (id === 'close') e.crop = 'close'; else delete e.crop; save(); draw(); crops(box, e, draw); }); b.setAttribute('aria-pressed', String((e.crop || 'full') === id)); return b; })); };
const bigCover = () => { const h = Math.min(400, innerHeight * 0.5); return [Math.round(h * 0.75), Math.round(h)]; };
let shown = null;
function finish() {
  if (SHOW.shut) return;
  $('done').disabled = true; tone('done');
  smileTo = 1; forced = 'full'; ptr = null; aim(); saveNow();
  const id = 'v' + G.visit, k = G.book.findIndex(b => b.id === id), entry = { id, i: G.i, look: clone(G.look), ...(k >= 0 && G.book[k].crop ? { crop: G.book[k].crop } : {}) };
  if (k >= 0) G.book[k] = entry; else G.book.unshift(entry);
  G.book = G.book.slice(0, 200); count(); save();
  if (!calm.matches) {
    const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    for (let i = 0; i < 90; i++) bits.push({ flat: 1, shape: i % 4 === 0 ? heart(0, 0, 8) : i % 4 === 1 ? star(0, 0, 9) : P('M-6,-4 h12 v8 h-12Z'), c: pick(['#cf2145', '#ff8fb8', '#f3d68b', '#d9a441', '#fff4ea', '#1f7a68']), x: (Math.random() - 0.5) * 460, y: 120 + Math.random() * 200, vx: (Math.random() - 0.5) * 520, vy: -380 - Math.random() * 300, r: Math.random() * 6, vr: (Math.random() - 0.5) * 5, spin: 5 + Math.random() * 9, t: Math.random() * 0.3 });
  }
  setTimeout(() => {
    const draw = () => cover($('shot'), entry, ...bigCover()); shown = entry; draw(); crops($('shotCrop'), entry, draw);
    $('done').disabled = false; $('doneBox').showModal();
  }, calm.matches ? 0 : 1500);
}
$('doneBox').addEventListener('close', () => {
  const go = $('doneBox').returnValue; $('doneBox').returnValue = '';
  if (go === 'next') next(); else { smileTo = 0; forced = null; aim(); }
});
const count = () => { $('count').textContent = G.book.length; $('count').hidden = !G.book.length; };
let bookRun = 0;
function openBook() {
  const g = $('looks'), one = $('one'), run = ++bookRun, todo = [];
  one.hidden = true; g.hidden = false; $('empty').hidden = G.book.length > 0; $('bookTitle').textContent = 'Your lookbook';
  g.replaceChildren(...G.book.map(e => {
    const cv = el('canvas'), name = CLIENTS[e.i].name, b = btn('mag', null, () => {
      const draw = () => cover($('oneShot'), e, ...bigCover()); shown = e; g.hidden = true; one.hidden = false; draw(); crops($('oneCrop'), e, draw); $('bookBox').scrollTop = 0;
      $('again').onclick = () => { $('bookBox').close(); const l = clone(e.look); if (!playing) { play(); visit(e.i, l); } else curtain(() => visit(e.i, l)); };
      $('toss').onclick = () => { G.book = G.book.filter(x => x !== e); count(); save(); openBook(); };
    });
    b.setAttribute('aria-label', name + '’s cover'); cv.width = 120; cv.height = 160; b.append(cv); todo.push(() => cover(cv, e, 120, 160)); return b;
  }));
  if (!$('bookBox').open) $('bookBox').showModal();
  const step = () => { if (run !== bookRun || !$('bookBox').open) return; const t = performance.now(); while (todo.length && performance.now() - t < 14) todo.shift()(); if (todo.length) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
$('book').onclick = $('book2').onclick = $('back').onclick = openBook;
$('closeBook').onclick = () => $('bookBox').close(); $('closePeople').onclick = () => $('peopleBox').close(); $('closeHome').onclick = () => $('homeBox').close();
$('who').onclick = people; $('next').onclick = next; $('surprise').onclick = surprise; $('done').onclick = finish;
$('undo').onclick = () => {
  if (!undo.length) return;
  react(); G.look = JSON.parse(undo.pop()); $('undo').disabled = !undo.length; touched(); tone('tap');
  if (tab === 'cut') menu();
};
const soundText = () => { $('sound').replaceChildren(icon(G.sound ? 'sound' : 'mute')); $('sound').setAttribute('aria-label', G.sound ? 'Turn sound off' : 'Turn sound on'); $('sound').title = G.sound ? 'Sound on' : 'Sound off'; };
$('sound').onclick = () => { G.sound = !G.sound; soundText(); save(); tone('tap'); };
$('tuck').onclick = () => { const on = document.body.classList.toggle('tucked'); $('tuck').setAttribute('aria-expanded', String(!on)); $('tuck').setAttribute('aria-label', on ? 'Show the styling menu' : 'Hide the styling menu'); $('tuck').replaceChildren(icon(on ? 'up' : 'down')); };
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && playing && !document.querySelector('dialog[open]')) { e.preventDefault(); $('undo').click(); } });

/* ---------- on its own website: save pictures and put the game on a phone's home screen ---------- */
const own = (() => { try { return self === top; } catch { return false; } })(), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let installer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
$('home').hidden = !own || installed;
$('home').onclick = async () => { if (installer) { installer.prompt(); installer = null; } else $('homeBox').showModal(); };
for (const id of ['keep', 'keep2']) {
  $(id).hidden = !own;
  $(id).onclick = async () => {
    const cv = document.createElement('canvas'), e = shown; cover(cv, e, 600, 800, 2); covers.delete(cv);
    const wait = PIC[sceneOf(e.look)] && PIC[sceneOf(e.look)].m; if (wait && !wait.ok) { await wait.ready; cover(cv, e, 600, 800, 2); covers.delete(cv); }
    /* opened straight from a folder, browsers do not let a page save its pictures: use the painted place then */
    try { cv.getContext('2d').getImageData(0, 0, 1, 1); } catch { cv.width = 1; const c2 = document.createElement('canvas'); PIC.off = true; cover(c2, e, 600, 800, 2); PIC.off = false; covers.delete(c2); send(c2, e); return; }
    send(cv, e);
  };
}
function send(cv, e) {
  cv.toBlob(async b => {
    const name = 'cherry-bob-' + CLIENTS[e.i].name.toLowerCase() + '.png', file = new File([b], name, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
    const a = el('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
}

/* a place has arrived: paint it into the stage, the menus and any covers in sight */
onPlace = id => {
  if (!G) return; if (room && room.scene === id) paintRoom();
  let menus = false; for (const n of thumbs) if (n.scene && n.scene(n.make()) === id) { n.sig = ''; menus = true; } if (menus && playing) drawThumbs();
  for (const [cv, a] of covers) if (!cv.isConnected) covers.delete(cv); else if (sceneOf(a[0].look) === id) requestAnimationFrame(() => { if (cv.isConnected) cover(cv, ...a); });
};

/* ---------- start ---------- */
function play() { if (playing) return; playing = true; document.body.classList.remove('intro'); smileTo = 0; menu(); resize(); }
$('play').onclick = () => { play(); tone('wow'); };
function start(d) {
  G = load(d); count(); soundText();
  for (const [id, k] of [['book', 'book'], ['undo', 'undo'], ['surprise', 'wand'], ['next', 'next'], ['tuck', 'down']]) $(id).prepend(icon(k));
  if (d && d.on) { playing = true; document.body.classList.remove('intro'); } else smileTo = 0.5;
  resize(); card(); if (playing) menu();
  let first = true; new ResizeObserver(() => { if (first) { first = false; return; } resize(); step(performance.now()); }).observe(stage);
  if (document.fonts) document.fonts.ready.then(() => { if (G.look.scene === 'city') paintRoom(); });
  requestAnimationFrame(frame);
  setTimeout(() => { for (const id of Object.keys(SCENES)) picture(id, 's'); }, 2500); /* the small pictures of every place, so menus are ready */
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (G ? { ...G, on: playing } : {}));
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

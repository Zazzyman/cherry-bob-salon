'use strict';
/* The show around a change: a line of light sweeps the new look in, the client reacts,
   and the curtains close and open again between clients. All of it is off when a device asks for less motion. */
const SHOW = { cv: document.createElement('canvas'), t: 1, side: false, bits: [], hop: 9, glad: 0, due: 0, shut: false };
/* keep a picture of the stage as it was, to sweep away */
function reveal(side) {
  if (!W || camT < 1 || document.hidden || (SHOW.t < 0.7 && SHOW.side === side)) return;
  const s = SHOW.cv; if (s.width !== view.width || s.height !== view.height) { s.width = view.width; s.height = view.height; }
  const c = s.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(view, 0, 0); SHOW.t = 0; SHOW.side = side; SHOW.scene = sceneOf(G.look); dirty = true;
}
function react() {
  if (calm.matches || !playing || forced || !cam) return;
  if (!(tab === 'extras' && sub.extras === 'mood')) reveal(tab === 'extras' && sub.extras === 'scene');
  if (tab !== 'makeup') SHOW.glad = clock + 1.5;
  if (cam.s < fit(FULL).s * 1.7) SHOW.hop = 0;
  const f = face_, g = tab === 'outfit' ? [0, 0.95] : tab === 'shoes' ? [0.1, 1] : tab === 'extras' ? { hat: [0, -1], bag: [-0.7, 0.9], wrist: [-0.6, 0.9], neck: [0, 0.9], scene: [0.9, -0.1] }[sub.extras] : tab === 'hair' ? [0.5, -0.5] : null;
  if (g) { f.wx = g[0]; f.wy = g[1]; f.lookAt = clock + 0.85; }
}
/* a small bounce on the toes */
function hopNow(dt) { if (SHOW.hop > 1.2) return 0; SHOW.hop += dt; return Math.exp(-5 * SHOW.hop) * Math.sin(15 * SHOW.hop) * 0.013; }
function glint(c, x, y, r, a, f) {
  c.globalAlpha = a; c.fillStyle = f; c.beginPath(); const q = r * 0.16;
  c.moveTo(x, y - r); c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r); c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r); c.fill();
}
/* drawn last, over the finished picture; true while there is still something moving */
function magic(c, dt) {
  const s = SHOW, w = view.width, h = view.height; if (s.t >= 1 && !s.bits.length) return false;
  if (camT < 1) s.t = 1;
  const x0 = (W / 2 - cam.x * cam.s) * D, all = s.scene !== sceneOf(G.look), rx = s.side ? 26 * D : all ? w * 0.72 : Math.min(w * 0.62, 215 * cam.s * D), ry = s.side ? h * 0.62 : 20 * D;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (s.t < 1) {
    s.t = Math.min(1, s.t + dt / 0.62); const u = s.t, e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, at = s.side ? e * (w + 60 * D) - 30 * D : e * (h + 50 * D) - 25 * D;
    if (u < 1) {
      c.save(); c.beginPath(); if (s.side) c.rect(at, 0, w - at, h); else c.rect(0, at, w, h - at); c.clip(); c.drawImage(s.cv, 0, 0); c.restore();
      const cx = s.side ? at : x0, cy = s.side ? h / 2 : at, fade = Math.min(1, u * 7, (1 - u) * 5); c.globalCompositeOperation = 'lighter';
      for (const [kx, ky, a, col] of [[1, 1, 0.5, '255,196,120'], [0.86, 0.36, 0.75, '255,232,190'], [s.side ? 0.12 : 0.8, s.side ? 0.9 : 0.09, 1, '255,255,255']]) {
        c.save(); c.translate(cx, cy); c.scale(rx * kx, ry * ky); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a * fade})`); g.addColorStop(0.5, `rgba(${col},${a * fade * 0.42})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
      }
      s.due += dt * 95 * pace; while (s.due > 1) { s.due--; const r = (Math.random() + Math.random() - 1) * 0.86; s.bits.push({ x: s.side ? at : x0 + r * rx, y: s.side ? h / 2 + r * ry * 1.3 : at, vx: (Math.random() - 0.5) * 50 * D, vy: (Math.random() * 70 - 20) * D, r: (2.2 + Math.random() ** 2 * 7) * D, t: 0, life: 0.45 + Math.random() * 0.6, f: ['#ffffff', '#ffe7ad', '#ffc6da'][Math.floor(Math.random() * 3)] }); }
    }
  }
  c.globalCompositeOperation = 'lighter';
  for (const b of s.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * D * dt; const k = b.t / b.life; if (k < 1) glint(c, b.x, b.y, b.r * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.12)), 0.95 * (1 - k * k), b.f); }
  s.bits = s.bits.filter(b => b.t < b.life); c.restore(); return true;
}
/* close the curtains, change the scene behind them, open them again */
function curtain(fn) {
  if (SHOW.shut || $('done').disabled) return;
  const d = $('drape'); if (calm.matches || !playing || document.hidden) { fn(); return; }
  SHOW.shut = true; d.classList.add('shut'); tone('swish');
  setTimeout(() => { SHOW.t = 1; SHOW.bits = []; try { fn(); } finally { setTimeout(() => { d.classList.remove('shut'); SHOW.shut = false; }, 130); } }, 470);
}

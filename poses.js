'use strict';
/* How a client stands and what their face does. Looks saved before this have neither,
   and keep the pose and the face they always had. */

/* arms go shoulder, upper arm, elbow, wrist. L is the arm on the left of the picture, R the other one,
   both written as if on the right: q is the body, x grows away from it */
const HANG = q => [[q.sh - 13, 256], [q.sh + 3, 286], [q.sh + 15, 346], [q.sh + 24, 436]], ONHIP = q => [[q.sh - 13, 256], [q.sh + 9, 287], [q.sh + 38, 338], [q.wa + 21, 387]];
const POSES = {
  classic: { n: 'Classic' },
  easy: { n: 'Easy', L: [HANG, 'down'], R: [HANG, 'down'] },
  hips: { n: 'Hands on hips', L: [ONHIP, 'rest'], R: [ONHIP, 'rest'] },
  wave: { n: 'Wave', L: [HANG, 'down'], R: [q => [[q.sh - 13, 256], [q.sh + 4, 288], [q.sh + 24, 330], [q.sh + 42, 326], [q.sh + 58, 236]], 'open', 1] },
  peace: { n: 'Peace', L: [ONHIP, 'rest'], R: [q => [[q.sh - 13, 256], [q.sh + 4, 290], [q.sh + 18, 334], [q.sh + 34, 332], [q.sh + 40, 240]], 'peace', 1] },
  cheer: { n: 'Hooray', L: [q => [[q.sh - 13, 256], [q.sh + 8, 280], [q.sh + 34, 306], [q.sh + 48, 300], [q.sh + 62, 210]], 'open', 1], R: [q => [[q.sh - 13, 256], [q.sh + 8, 280], [q.sh + 34, 306], [q.sh + 48, 300], [q.sh + 62, 210]], 'open', 1] },
  tada: { n: 'Ta-da', L: [q => [[q.sh - 13, 256], [q.sh + 6, 288], [q.sh + 26, 332], [q.sh + 44, 336], [q.sh + 104, 302]], 'open', 1], R: [q => [[q.sh - 13, 256], [q.sh + 6, 288], [q.sh + 26, 332], [q.sh + 44, 336], [q.sh + 104, 302]], 'open', 1] },
  thumb: { n: 'Thumbs up', L: [HANG, 'down'], R: [q => [[q.sh - 13, 256], [q.sh + 3, 290], [q.sh + 11, 338], [q.sh + 24, 352], [q.sh + 72, 316]], 'thumb', 1] },
  clasp: { n: 'Hands together', L: [q => [[q.sh - 13, 256], [q.sh + 5, 288], [q.sh + 12, 350], [23, 424]], 'rest'], R: [q => [[q.sh - 13, 256], [q.sh + 5, 288], [q.sh + 12, 350], [23, 424]], 'rest'] },
  back: { n: 'Hands behind', L: [q => [[q.sh - 13, 256], [q.sh + 6, 288], [q.sh + 15, 346], [q.wa - 8, 414]], 'hide'], R: [q => [[q.sh - 13, 256], [q.sh + 6, 288], [q.sh + 15, 346], [q.wa - 8, 414]], 'hide'] },
};
/* sm: smile, lid: how far each eye is closed (left and right of the picture), gx gy: where they look, brow: how far each brow moves (up is minus), mouth: its shape */
const MOODS = {
  calm: { n: 'Natural' },
  soft: { n: 'Soft smile', sm: 0.3 },
  smile: { n: 'Big smile', sm: 0.85 },
  laugh: { n: 'Laughing', sm: 1, lid: [0.42, 0.42], brow: [-1.4, -1.4], mouth: { open: 8.4, h: 0.94 } },
  wink: { n: 'Wink', sm: 0.7, lid: [0, 1], brow: [-1.6, 1] },
  kiss: { n: 'Kiss', sm: 0, lid: [0.16, 0.16], brow: [-1, -1], mouth: { w: 0.6, h: 1.34, y: 1.8 } },
  wow: { n: 'Wow', sm: 0, brow: [-4, -4], mouth: { w: 0.56, h: 0.9, y: 5.2, open: 8.6 } },
  side: { n: 'Side eye', sm: 0.12, lid: [0.2, 0.2], gx: 0.95, gy: 0.1, brow: [0.8, -3.4] },
  dream: { n: 'Eyes closed', sm: 0.3, lid: [1, 1] },
};
const poseMemo = new Map();
/* a client's body with the arms where this look wants them. Something carried keeps that arm down, and a cape covers both */
function posed(cl, look) {
  const b = bodyOf(cl), O = look.outfit, P0 = POSES[look.pose];
  if (!P0 || !P0.R || (O.layer && WARDROBE.layer[O.layer.id] && WARDROBE.layer[O.layer.id].over)) return b;
  const bag = has(look.extras, 'bag'), key_ = cl.name + look.pose + (bag ? 1 : 0); if (poseMemo.has(key_)) return poseMemo.get(key_);
  const L = bag ? [HANG, 'down'] : P0.L, R = P0.R, q = { ...b, hands: { '-1': L[1], 1: R[1] }, raised: { '-1': L[2], 1: R[2] }, arms: { '-1': arm(L[0](b).map(([x, y]) => [-x, y])), 1: arm(R[0](b)) } };
  poseMemo.set(key_, q); return q;
}

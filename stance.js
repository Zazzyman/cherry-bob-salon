'use strict';
/* How a person stands. Everything is painted from straight ahead, and then the whole picture is moved the way
   a real body would be: the head turns and leans a little, one hip carries the weight, the shoulders tip
   the other way and the free leg rests. Hair, makeup and clothes come along, because it is all one movement.
   bendGL (for the lamp) and unbend (for the scissors, the eyes and the mouth) must say the same thing. */
const HEADUP = TOON ? 1.42 : 0.915, SINK = TOON ? '15.' : '0.'; /* cartoon people have big heads, set a little lower */
const WOB = TOON ? '0.' : '1.', HAIREND = TOON ? 330 : 238, NOSEY = TOON ? '.2' : '.42', BROWY = TOON ? '0.' : '5.', LIPY = TOON ? '0.' : '.24'; /* a cartoon face is even and simple */
const bendGL = `
uniform vec4 uV, uY, uF; uniform vec3 uX; /* uX: width of the jaw, size of the eyes, length of the chin. uV: turn of the head, lean, size of the head, seed. uY: hip, turn of the chest, tip, free leg. uF: 0 body 1 head 2 front 3 back, man */
float s2(float v){ return v*v; }
vec2 unbend(vec2 p, out vec2 turn){
  float X=p.x, Y=p.y, dir=uY.x<0.?-1.:1.; vec2 d=vec2(0);
  float hip=Y<218.||Y>935.?0.:Y<540.?s2(sin(1.5708*(Y-218.)/322.)):(935.-Y)/395.;
  d.x+=uY.x*hip; d.y+=uY.z*X*(.75*exp(-s2((Y-262.)/52.))*smoothstep(214.,244.,Y)-exp(-s2((Y-505.)/115.)));
  float fr=smoothstep(-16.,22.,-dir*X)*smoothstep(560.,700.,Y)*uY.w; d.x-=dir*fr*(6.*exp(-s2((Y-735.)/120.))+4.*smoothstep(780.,900.,Y)); d.y-=6.*fr*smoothstep(640.,930.,Y);
  float ch=smoothstep(205.,242.,Y)*(1.-smoothstep(470.,610.,Y)); d.x+=uY.y*max(0.,1.-s2(X/82.))*ch; p-=d;
  float m=1.-smoothstep(188.,uF.x>1.5?${HAIREND}.:238.,p.y); if(uF.x<.5) m*=1.-smoothstep(38.,74.,abs(p.x));
  vec2 v=p-vec2(0,208.+${SINK}); float c=cos(uV.y), s=sin(uV.y); p=mix(p,vec2(0,208)+vec2(c*v.x+s*v.y,c*v.y-s*v.x)/uV.z,m);
  float A=uV.x*(uF.x>2.5?-.35:1.), mm=1.-smoothstep(192.,240.,p.y), t=max(0.,1.-s2(p.x/62.));
  p.x-=mm*A*(t*sqrt(t)+${NOSEY}*exp(-s2((p.x-A)/8.5)-s2((p.y-149.)/12.)));
  p.y-=${BROWY}*(1.-smoothstep(68.,112.,p.y))-2.8*exp(-s2((p.y-152.)/15.))+uX.z*smoothstep(158.,188.,p.y)*(1.-smoothstep(194.,230.,p.y));
  /* a jaw with a corner to it, and eyes the size they really are */
  p.x*=1.-mm*uX.x*exp(-s2((p.y-169.)/13.)); vec2 ec=vec2(p.x<0.?-20.6:20.6,130.5), ed=p-ec; p+=ed*mm*uX.y*exp(-s2(ed.x/18.)-s2(ed.y/13.))*(1.-exp(-s2(p.x/8.)));
  p.y+=(p.y-170.)*mm*${LIPY}*exp(-s2(p.x/21.)-s2((p.y-170.)/10.));
  float k=${WOB}*mm*max(0.,1.-s2(p.x/60.)); p+=k*vec2(.75*sin(p.y*.043+uV.w)+.3*sin(p.y*.11+uV.w*2.3),.9*sin(p.x*.05+uV.w*1.7)+.35*sin(p.x*.12+uV.w*3.1));
  turn=vec2(clamp(A/46.,-.6,.6)*mm+uY.y/60.*ch, uV.y*m); return p;
}`;
function unbend(x, y, W, kind) {
  const s2 = v => v * v, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, X = x, Y = y, dir = W.hip < 0 ? -1 : 1, hip = Y < 218 || Y > 935 ? 0 : Y < 540 ? s2(Math.sin(1.5708 * (Y - 218) / 322)) : (935 - Y) / 395;
  let dx = W.hip * hip, dy = W.tip * X * (0.75 * Math.exp(-s2((Y - 262) / 52)) * ss(214, 244, Y) - Math.exp(-s2((Y - 505) / 115)));
  const fr = ss(-16, 22, -dir * X) * ss(560, 700, Y) * W.free, ch = ss(205, 242, Y) * (1 - ss(470, 610, Y));
  dx -= dir * fr * (6 * Math.exp(-s2((Y - 735) / 120)) + 4 * ss(780, 900, Y)); dy -= 6 * fr * ss(640, 930, Y); dx += W.chest * Math.max(0, 1 - s2(X / 82)) * ch; x -= dx; y -= dy;
  let m = 1 - ss(188, kind > 1 ? HAIREND : 238, y); if (kind === 0) m *= 1 - ss(38, 74, Math.abs(x));
  const v = y - 208 - +SINK, c = Math.cos(W.lean), s = Math.sin(W.lean), hx = (c * x + s * v) / W.head, hy = 208 + (c * v - s * x) / W.head; x = lerp(x, hx, m); y = lerp(y, hy, m);
  const A = W.turn * (kind === 3 ? -0.35 : 1), mm = 1 - ss(192, 240, y), t = Math.max(0, 1 - s2(x / 62));
  x -= mm * A * (t * Math.sqrt(t) + +NOSEY * Math.exp(-s2((x - A) / 8.5) - s2((y - 149) / 12)));
  y -= +BROWY * (1 - ss(68, 112, y)) - 2.8 * Math.exp(-s2((y - 152) / 15)) + W.chin * ss(158, 188, y) * (1 - ss(194, 230, y));
  x *= 1 - mm * W.jaw * Math.exp(-s2((y - 169) / 13)); const ex = x - (x < 0 ? -20.6 : 20.6), ey = y - 130.5, ek = mm * W.eye * Math.exp(-s2(ex / 18) - s2(ey / 13)) * (1 - Math.exp(-s2(x / 8))); x += ex * ek; y += ey * ek;
  y += (y - 170) * mm * +LIPY * Math.exp(-s2(x / 21) - s2((y - 170) / 10));
  const k = +WOB * mm * Math.max(0, 1 - s2(x / 60)); return [x + k * (0.75 * Math.sin(y * 0.043 + W.seed) + 0.3 * Math.sin(y * 0.11 + W.seed * 2.3)), y + k * (0.9 * Math.sin(x * 0.05 + W.seed * 1.7) + 0.35 * Math.sin(x * 0.12 + W.seed * 3.1))];
}
/* the other way round: where a painted spot ends up */
function bendTo(x, y, W, kind = 1) { let a = x, b = y; for (let i = 0; i < 9; i++) { const [u, v] = unbend(a, b, W, kind); a += x - u; b += y - v; } return [a, b]; }
/* the same movement for something small drawn around (x, y): shift, stretch and lean */
function bendAt(x, y, W, kind = 1) {
  const e = 6, p = bendTo(x, y, W, kind), r = bendTo(x + e, y, W, kind), l = bendTo(x - e, y, W, kind), d = bendTo(x, y + e, W, kind), u = bendTo(x, y - e, W, kind);
  const a = (r[0] - l[0]) / 2 / e, b = (r[1] - l[1]) / 2 / e, c = (d[0] - u[0]) / 2 / e, q = (d[1] - u[1]) / 2 / e; return new DOMMatrix([a, b, c, q, p[0] - a * x - c * y, p[1] - b * x - q * y]);
}
/* everyone has their own way of standing: which way they turn, how far, and how uneven their face is */
function stanceOf(cl, look) {
  let n = 0; for (const q of cl.name || 'a') n = (n * 31 + q.charCodeAt(0)) % 9973; const dir = n % 2 ? 1 : -1, r = i => rnd(n + i * 17);
  if (TOON) return { turn: dir * (5.5 + 2 * r(1)), lean: -dir * (0.035 + 0.035 * r(2)), head: HEADUP, seed: 1, hip: dir * (12 + 3 * r(4)), chest: dir * (5 + 2 * r(5)), tip: dir * (0.066 + 0.014 * r(6)), free: 1.2, jaw: cl.jaw === 'sq' ? 0.01 : -0.05, eye: 0, chin: cl.jaw === 'sq' ? -4 : -8 };
  return { turn: dir * (8 + 2.6 * r(1)), lean: -dir * (0.028 + 0.03 * r(2)), head: HEADUP, seed: 1 + r(3) * 5, hip: dir * (10.5 + 3 * r(4)), chest: dir * (5 + 2 * r(5)), tip: dir * (0.058 + 0.014 * r(6)), free: 1.1, jaw: (cl.jaw === 'sq' ? 0.045 : 0.04) + 0.03 * r(7), eye: 0.11 + 0.08 * r(8), chin: 5.2 + 2.6 * r(9) };
}

'use strict';
/* Light. The painted person gets real volume here: every sheet is rounded off from its own outline,
   then lit by a studio lamp, by the colors of the place behind it, and by a bright edge from the back.
   Without WebGL2 the person simply stays as painted. */
const LIGHT = (() => {
  const VS = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1); }`;
  const FS = `#version 300 es
precision highp float; uniform sampler2D uT, uE, uC; uniform vec2 uS; uniform vec4 uM, uBox, uW; uniform vec3 uKey, uGain; uniform vec4 uA; uniform vec2 uK; uniform vec4 uB; out vec4 O;
/* the outline, softly blurred: w is how wide, in the drawing's own units */
float al(vec2 p, float l){ vec2 t=exp2(l)/uS; float s=0.,w=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float g=exp(-.55*float(x*x+y*y)); s+=g*textureLod(uT,p+vec2(x,y)*t*.8,l).a; w+=g; } return s/w; }
vec2 slope(vec2 p, float units){ float l=max(0.,log2(units*uM.x)); vec2 d=exp2(l)/uS; return vec2(al(p+vec2(d.x,0),l)-al(p-vec2(d.x,0),l), al(p+vec2(0,d.y),l)-al(p-vec2(0,d.y),l)); }
float lm(vec2 p, float l){ vec4 q=textureLod(uT,p,l); return dot(q.rgb,vec3(.3,.59,.11))/max(q.a,.02); }
vec3 env(vec2 g, float l){ vec2 u=(g-uBox.xy)/uBox.zw; vec3 s=vec3(0); float t=exp2(l)/128.; for(int i=0;i<4;i++) s+=textureLod(uE,u+vec2(i&1,i>>1)*t-t*.5,l).rgb; return s*.25; }
/* the shape of a face: a rounded head with brow, eye sockets, nose, cheeks, lips and chin (x sideways, y down) */
float B(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
float face(vec2 p){ p.x=abs(p.x); vec2 q=(p-vec2(0,112))/vec2(56.,92.); float h=62.*sqrt(max(.02,1.-dot(q,q)*.86));
  h+=5.*B(p,vec2(17,109),vec2(17,7))-6.5*B(p,vec2(20.6,128),vec2(13,9))+2.2*B(p,vec2(20.6,131),vec2(10,6));
  float nz=smoothstep(108.,151.,p.y)*(1.-smoothstep(152.,161.,p.y)); h+=nz*10.5*exp(-pow(p.x/(4.2+nz*2.6),2.))+3.2*B(p,vec2(7.4,153),vec2(3.4,4));
  h+=5.*B(p,vec2(28,148),vec2(15,13))-2.6*B(p,vec2(18,163),vec2(7,10))+2.6*B(p,vec2(0,166.5),vec2(11,3.4))+3.4*B(p,vec2(0,175),vec2(10,4.2))-2.8*B(p,vec2(0,180.5),vec2(10,2.6))+4.2*B(p,vec2(0,187),vec2(11,6)); return h; }
/* the shape of a body under its clothes: chest, stomach and, when the legs show, two round legs */
float B2(vec2 p, vec2 c, vec2 r){ return B(p,c,r)+B(p,vec2(-c.x,c.y),r); }
float form(vec2 p){ float x=abs(p.x), h=uB.x*13.*B2(p,vec2(uB.y*.47,287),vec2(uB.y*.4,21))+(1.-min(1.,uB.x))*4.4*B2(p,vec2(uB.y*.45,282),vec2(26,24));
  h+=3.6*B(p,vec2(0,412),vec2(27,34))+2.*B2(p,vec2(uB.y*.5,345),vec2(18,26));
  if(uB.z>.5){ float t=smoothstep(485.,535.,p.y), k=(p.y-460.)/312., cx=mix(uB.w*.5,24.,clamp(k,0.,1.)), w=mix(uB.w*.46,11.,clamp(k,0.,1.)); h+=t*w*.95*exp(-pow((x-cx)/w,2.))+2.4*B(vec2(x,p.y),vec2(cx,618),vec2(11,14)); }
  return h; }
float ns(vec2 p);
/* soft folds in cloth: pulled sideways across the chest and stomach, hanging straight down in a skirt */
float folds(vec2 p){ float s=p.x<0.?-1.:1., k=smoothstep(372.,440.,p.y)*(1.-uB.z), low=smoothstep(520.,640.,p.y)*uB.z; vec2 w=vec2(ns(p*.021+7.),ns(p*.021+31.))*22.;
  vec2 a=vec2(p.x*.86+p.y*.5*sin(p.x*.02),p.y-p.x*p.x*.0016)+w; float h=ns(a*vec2(.018,.07))*5.2+ns(a*vec2(.034,.12)+19.)*2.2; float v=ns(vec2(p.x*.085*(1.-.32*k)+w.x*.012,p.y*.0055))*8.5; float leg=ns(vec2(p.x*.05,p.y*.045)+w*.05)*5.; return mix(mix(h*.8,leg,low),v,k); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 uv=vec2(gl_FragCoord.x,uS.y-gl_FragCoord.y)/uS; vec4 c=textureLod(uT,uv,0.); if(c.a<.004){ O=vec4(0); return; }
  vec2 g=(uv*uS-uM.yz)/uM.x, a=slope(uv,uW.x), b=slope(uv,uW.y), d=slope(uv,uW.z);
  float e=max(1.,uM.x*.9), l0=log2(e); vec2 px=e/uS, f=vec2(lm(uv+vec2(px.x,0),l0)-lm(uv-vec2(px.x,0),l0), lm(uv+vec2(0,px.y),l0)-lm(uv-vec2(0,px.y),l0));
  vec2 n=-(a*.7+b*1.15+d*1.25)*uA.x-f*uA.w;
  if(uK.x>.5&&uK.x<1.5){ vec2 p=g+vec2(0,uK.y); float z=.8, w=smoothstep(200.,190.,p.y)*smoothstep(56.,46.,abs(p.x)); vec2 s=vec2(face(p+vec2(z,0))-face(p-vec2(z,0)),face(p+vec2(0,z))-face(p-vec2(0,z)))/(2.*z); n=mix(n,-s*.62-a*.35-f*uA.w,w); }
  if(uK.x<.5){ vec2 p=vec2(g.x,g.y+uK.y-203.)/1.3+vec2(0,215); float z=1.2; n-=vec2(form(p+vec2(z,0))-form(p-vec2(z,0)),form(p+vec2(0,z))-form(p-vec2(0,z)))/(2.*z)*.8;
    float cl=texture(uC,uv).a; if(cl>.01) n-=cl*vec2(folds(p+vec2(z,0))-folds(p-vec2(z,0)),folds(p+vec2(0,z))-folds(p-vec2(0,z)))/(2.*z)*.55; }
  vec3 N=normalize(vec3(n,1.));
  float side=1.-N.z, lit=dot(N,uKey)-uKey.z; vec3 col=c.rgb/c.a;
  vec3 far=env(g+N.xy*260.,3.), near=env(g+N.xy*130.,2.), hue=far/max(.12,dot(far,vec3(.3,.59,.11)));
  /* the lamp in front */
  float sh=1.+uA.y*(lit>0.?lit*.8:lit*1.05); col*=sh<1.?pow(vec3(max(sh,.05)),uK.x<1.5?vec3(.66,1.06,1.18):vec3(.92,1.,1.02)):vec3(1.+(sh-1.)*(1.-.75*dot(col,vec3(.33))));
  /* color bouncing back from the place, strongest where the body turns away */
  col*=mix(vec3(1.),mix(vec3(1.),hue,.44)*(.82+.36*dot(far,vec3(.33))),smoothstep(.02,.6,side)*.9); col*=uGain;
  /* a little shine, and the fine grain of skin and cloth */
  vec3 hv=normalize(uKey+vec3(0,0,1)); float sp=pow(max(dot(N,hv),0.),uK.x>1.5?22.:34.); col+=(uK.x>.5&&uK.x<1.5?.11:.05)*sp*vec3(1.,.96,.9);
  float gr=ns(g*uM.x*.9)*.5+ns(g*2.6)*.5-.5; col*=1.+gr*(uK.x>.5&&uK.x<1.5?.055:.045)*clamp(uM.x*.8,0.,1.);
  /* edge light from behind */
  float r=smoothstep(.2,.85,side); vec3 rim=near*near*1.25*r*uA.z*(.35+.65*col+.25); col=1.-(1.-clamp(col,0.,1.))*(1.-clamp(rim,0.,.92));
  O=vec4(col*c.a,c.a);
}`;
  let gl = null, prog, tex, etex, ctex, U = {}, dead = false, box = null, envKey = '';
  const make = () => {
    if (dead) return null; if (gl && !gl.isContextLost()) return gl;
    try {
      const cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!gl) { dead = true; return null; }
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); dead = true; return null; }
      gl.useProgram(prog); for (const k of ['uT', 'uE', 'uS', 'uM', 'uBox', 'uW', 'uKey', 'uGain', 'uA', 'uK', 'uB', 'uC']) U[k] = gl.getUniformLocation(prog, k);
      const t = () => { const q = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return q; };
      tex = t(); etex = t(); ctex = t(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(U.uT, 0); gl.uniform1i(U.uE, 1); gl.uniform1i(U.uC, 2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); envKey = ''; return gl;
    } catch { dead = true; return null; }
  };
  /* key: where the lamp stands (x, y down, z toward us); vol, lamp, rim, bump: how strong each part is */
  const SET = {
    salon: { key: [-0.5, -0.55, 0.75], vol: 1, lamp: 0.62, rim: 0.7, gain: [1.06, 1.03, 1.01] }, studio: { key: [-0.62, -0.5, 0.7], vol: 1, lamp: 0.6, rim: 0.4 }, runway: { key: [-0.25, -0.75, 0.7], vol: 1, lamp: 0.62, rim: 0.95, gain: [1.06, 1.01, 1.06] },
    cafe: { key: [-0.55, -0.6, 0.7], vol: 1, lamp: 0.62, rim: 0.5, gain: [1.04, 1, 0.95] }, city: { key: [0.45, -0.55, 0.75], vol: 1, lamp: 0.66, rim: 0.95, gain: [1.08, 1.02, 1.05] }, beach: { key: [0.4, -0.45, 0.8], vol: 1, lamp: 0.55, rim: 0.9, gain: [1.04, 0.96, 0.9] },
    garden: { key: [-0.6, -0.7, 0.6], vol: 1, lamp: 0.62, rim: 0.5, gain: [1.03, 1.01, 0.95] }, party: { key: [-0.3, -0.6, 0.8], vol: 1, lamp: 0.66, rim: 1, gain: [1.1, 1, 1.1] }, snow: { key: [-0.45, -0.55, 0.75], vol: 1, lamp: 0.55, rim: 0.7, gain: [1.09, 1.07, 1.11] },
  };
  const envCv = document.createElement('canvas'); envCv.width = envCv.height = 128;
  return {
    SET,
    /* the colors of the place around the person; tint is for the studio, which takes on the client's color */
    env(id, tint) {
      const key = id + (tint || ''); if (key === envKey && box) return; const src = softOf(id); if (!src) { box = null; return; } box = [-520, -120, 1040, 1160];
      const c = envCv.getContext('2d'), k = SOFT.w / PHOTO[2], q = SOFT.h / PHOTO[3]; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'high'; c.drawImage(src, (box[0] - PHOTO[0]) * k, (box[1] - PHOTO[1]) * q, box[2] * k, box[3] * q, 0, 0, 128, 128);
      if (tint) { c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillRect(0, 0, 128, 128); }
      if (!make()) return; envKey = key; box = [-520, -120, 1040, 1160]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, etex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, envCv); gl.generateMipmap(gl.TEXTURE_2D);
    },
    /* light one sheet: from is what was painted, to is where the lit copy goes. T is the view it was painted for.
       band: only this range of x has changed, so only that strip is lit again (this keeps cutting quick) */
    sheet(from, to, T, scene, kind, lift = 0, body = [0, 50, 0, 55], cloth, band) {
      const w = from.width, h = from.height, copy = () => { if (from !== to.canvas) { to.setTransform(1, 0, 0, 1, 0, 0); to.globalCompositeOperation = 'copy'; to.drawImage(from, 0, 0); to.globalCompositeOperation = 'source-over'; } };
      if (!scene || !box || !make()) return copy(); const s = SET[scene] || SET.salon, k = Math.hypot(T.a, T.b), W = { body: [4, 13, 34], head: [5, 14, 30], back: [3, 11, 36], front: [2.4, 9, 30] }[kind];
      /* the work canvas only ever grows; small pictures use its bottom left corner */
      if (gl.canvas.width < w || gl.canvas.height < h) { const a = Math.max(gl.canvas.width, w), b = Math.max(gl.canvas.height, h); gl.canvas.width = a; gl.canvas.height = b; } const top = gl.canvas.height - h, X = band ? [Math.max(0, Math.floor(T.a * band[0] + T.e)), Math.min(w, Math.ceil(T.a * band[1] + T.e))] : [0, w]; if (X[1] <= X[0]) return;
      gl.viewport(0, 0, w, h); gl.useProgram(prog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, etex);
      const q = Math.hypot(...s.key), hair = kind === 'back' || kind === 'front'; gl.uniform2f(U.uS, w, h); gl.uniform4f(U.uM, k, T.e, T.f, 0); gl.uniform4f(U.uBox, ...box); gl.uniform4f(U.uW, ...W, 0); gl.uniform3f(U.uKey, ...s.key.map(v => v / q)); gl.uniform3f(U.uGain, ...(s.gain || [1, 1, 1]));
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ctex); if (cloth) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cloth); else if (kind === 'body') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform4f(U.uB, ...body); gl.uniform2f(U.uK, hair ? 2 : kind === 'head' ? 1 : 0, lift);
      gl.uniform4f(U.uA, s.vol * (kind === 'head' ? 0.75 : 1.15), s.lamp * (kind === 'head' ? 0.86 : 1), s.rim * (hair ? 0.5 : 1), hair ? 0.5 : kind === 'head' ? 0.15 : 0.36); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(X[0], 0, X[1] - X[0], h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      to.save(); to.setTransform(1, 0, 0, 1, 0, 0); to.globalAlpha = 1; to.beginPath(); to.rect(X[0], 0, X[1] - X[0], h); to.clip(); to.globalCompositeOperation = 'copy'; to.drawImage(gl.canvas, X[0], top, X[1] - X[0], h, X[0], 0, X[1] - X[0], h); to.restore();
    },
  };
})();

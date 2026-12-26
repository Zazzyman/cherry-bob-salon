'use strict';
/* Light. The painted person gets real volume here: every sheet is rounded off from its own outline,
   then lit by a studio lamp, by the colors of the place behind it, and by a bright edge from the back.
   Without WebGL2 the person simply stays as painted. */
const LIGHT = (() => {
  const VS = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1); }`;
  const FS = `#version 300 es
precision highp float; uniform sampler2D uT, uE, uC, uG; uniform vec2 uS; uniform vec4 uM, uBox, uW; uniform vec3 uKey, uGain; uniform vec4 uA; uniform vec2 uK; uniform vec4 uB, uSkin, uP, uO; out vec4 O;
${bendGL}
/* the outline, softly blurred: w is how wide, in the drawing's own units */
float al(vec2 p, float l){ vec2 t=exp2(l)/uS; float s=0.,w=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float g=exp(-.55*float(x*x+y*y)); s+=g*textureLod(uT,p+vec2(x,y)*t*.8,l).a; w+=g; } return s/w; }
vec2 slope(vec2 p, float units){ float l=max(0.,log2(units*uM.x)); vec2 d=exp2(l)/uS; return vec2(al(p+vec2(d.x,0),l)-al(p-vec2(d.x,0),l), al(p+vec2(0,d.y),l)-al(p-vec2(0,d.y),l)); }
float lm(vec2 p, float l){ vec4 q=textureLod(uT,p,l); return dot(q.rgb,vec3(.3,.59,.11))/max(q.a,.02); }
vec3 env(vec2 g, float l){ vec2 u=(g-uBox.xy)/uBox.zw; vec3 s=vec3(0); float t=exp2(l)/128.; for(int i=0;i<4;i++) s+=textureLod(uE,u+vec2(i&1,i>>1)*t-t*.5,l).rgb; return s*.25; }
float B(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
/* the shape of a body under its clothes: chest, stomach and, when the legs show, two round legs */
float B2(vec2 p, vec2 c, vec2 r){ return B(p,c,r)+B(p,vec2(-c.x,c.y),r); }
float bar(vec2 p, vec2 a, vec2 b, float w){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); vec2 q=p-a-d*t; return exp(-dot(q,q)/(w*w)); }
float form(vec2 p){ float x=abs(p.x), h=uB.x*8.6*B2(p,vec2(uB.y*.47,288),vec2(uB.y*.46,27))+(1.-min(1.,uB.x))*4.4*B2(p,vec2(uB.y*.45,282),vec2(26,24));
  h+=3.6*B(p,vec2(0,412),vec2(27,34))+2.*B2(p,vec2(uB.y*.5,345),vec2(18,26));
  if(uB.z>.5){ float t=smoothstep(485.,535.,p.y), k=(p.y-460.)/312., cx=mix(uB.w*.5,24.,clamp(k,0.,1.)), w=mix(uB.w*.46,11.,clamp(k,0.,1.)); h+=t*w*.95*exp(-pow((x-cx)/w,2.))+2.4*B(vec2(x,p.y),vec2(cx,618),vec2(11,14)); }
  return h; }
/* neck and shoulders without clothes: the two long neck muscles, the hollow between them, collar bones */
float bones(vec2 p){ vec2 q=vec2(abs(p.x),p.y); float n=uP.x;
  return 2.6*bar(q,vec2(n-3.,196),vec2(4.5,243),3.6)-1.6*B(q,vec2(0,243),vec2(5.,6.))+2.5*bar(q,vec2(7.,246),vec2(n+31.,238.5),2.6)-1.7*bar(q,vec2(n+2.,235.),vec2(n+24.,231.),4.5)-1.5*bar(q,vec2(12.,253),vec2(n+30.,247.),4.)-1.2*bar(q,vec2(0,256),vec2(0,292),3.4); }
float ns(vec2 p);
/* creases in cloth. Each is a valley with a rounded ridge beside it, deepest near the place that pulls */
float crease(vec2 p, vec2 a, vec2 b, float w){ vec2 d=b-a; float L=length(d); d/=L; vec2 q=p-a; float t=dot(q,d)/L, s=q.x*d.y-q.y*d.x; float e=smoothstep(-.06,.16,t)*smoothstep(1.06,.3,t); return e*(exp(-pow((s-w*1.5)/(w*1.5),2.))*.9-exp(-pow(s/w,2.))); }
/* long soft pulls in the cloth, running down and toward the middle, here and there */
float pull(vec2 p, float lean, float along, float across, float seed, float from){ p.y-=from; float t=lean*p.x/(abs(p.x)+64.); vec2 d=normalize(vec2(-t,1.)), u=vec2(dot(p,vec2(d.y,-d.x))*across,dot(p,d)*along)+seed; float r=1.-abs(2.*ns(u)-1.); return r*r*r*smoothstep(.32,.7,ns(p*vec2(.021,.017)+seed*1.7+40.)); }
float folds(vec2 p){ float sd=p.x<0.?-1.:1., x=abs(p.x), k=smoothstep(372.,440.,p.y)*(1.-uB.z), low=smoothstep(476.,520.,p.y)*uB.z, up=1.-smoothstep(430.,470.,p.y); vec2 w=vec2(ns(p*.021+7.),ns(p*.021+31.))*22.;
  vec2 z=vec2(x,p.y)+vec2(ns(p*.045+3.+sd*9.)-.5,ns(p*.045+50.+sd*7.)-.5)*13.; float b=uB.y, h=0.;
  if(up>.01){ h+=2.6*crease(z,vec2(b*1.02,283.+sd*2.),vec2(b*.42,300.),2.6)+2.*crease(z,vec2(b*1.02,296.-sd*3.),vec2(b*.56,330.),3.)+1.3*crease(z,vec2(b*.98,318.),vec2(b*.7,362.),3.2);
    h+=1.9*crease(z,vec2(b*.95,374.+sd*4.),vec2(b*.2,386.),2.8)+1.6*crease(z,vec2(b*.95,392.-sd*3.),vec2(b*.34,380.),3.)+1.2*crease(z,vec2(b*.3,404.+sd*5.),vec2(b*.9,412.),3.4)+1.1*crease(z,vec2(b*.36,316.),vec2(b*.26,392.),4.6);
    h+=(ns(vec2(p.x*.05+p.y*.03,p.y*.06)+w*.03)-.5)*2.6; h+=1.5*pull(p,.6,.013,.05,3.,290.)*smoothstep(266.,330.,p.y)+.8*pull(p,-.5,.018,.066,27.,350.); h*=up; }
  if(low>.01){ float q=clamp((p.y-460.)/312.,0.,1.), cx=mix(uB.w*.5,24.,q), r=mix(uB.w*.46,11.,q); vec2 l=vec2(x-cx,p.y)+vec2(0.,ns(p*.05+80.+sd*5.)-.5)*12.; float g=1.8*crease(l,vec2(-r*1.05,486.),vec2(r*.75,470.+sd*3.),2.4)+1.5*crease(l,vec2(-r*1.05,500.),vec2(r*.5,492.),2.6)+1.7*crease(l,vec2(r*1.1,604.+sd*4.),vec2(-r*.5,616.),2.2)+1.6*crease(l,vec2(-r*1.1,624.),vec2(r*.6,614.-sd*3.),2.2)+1.2*crease(l,vec2(r*1.1,640.),vec2(-r*.3,634.),2.4)+1.7*crease(l,vec2(-r*1.2,742.),vec2(r*.9,750.+sd*2.),2.)+1.6*crease(l,vec2(r*1.2,756.),vec2(-r*.8,763.),2.)+1.1*crease(l,vec2(r*1.2,726.),vec2(-r*.5,734.),2.4);
    g+=(ns(vec2(p.x*.09,p.y*.028)+w*.05)-.5)*3.; g+=1.7*pull(p,.4,.02,.06,44.,620.)*(.3+.7*exp(-pow((p.y-622.)/50.,2.))+.8*exp(-pow((p.y-498.)/30.,2.))+.9*smoothstep(690.,750.,p.y)); h+=low*g; }
  float v=ns(vec2(p.x*.085*(1.-.32*k)+w.x*.012,p.y*.0055))*8.5+ns(vec2(p.x*.19+w.x*.01,p.y*.008)+11.)*2.6; return mix(h*1.15,v,k); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
/* skin close up: little pits, with the finest creases running between them */
float pores(vec2 p){ vec2 i=floor(p); float m=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); float r=hash(c+3.7); vec2 d=p-c-vec2(hash(c),hash(c+17.3)); m=max(m,(1.-smoothstep(.1,.5+.25*r,length(d*vec2(1.,1.15))))*(.35+.65*r)); } return -m*.85+(ns(p*vec2(1.3,.62)+vec2(p.y*.5,0))+ns(p*vec2(.6,1.4)-vec2(p.x*.5,9.)))*.42; }
/* hair: which way the strands run here (found from the drawing itself), then many finer ones along it */
vec3 comb(vec2 uv){ float l=log2(max(1.7,uM.x*.32)); vec2 t=exp2(l)/uS; float a=0.,b=0.,e=1e-6; for(int i=0;i<15;i++){ float r=sqrt((float(i)+.4)/15.)*7., w=float(i)*2.39996; vec2 p=uv+vec2(cos(w),sin(w))*r*t; vec2 g=vec2(lm(p+vec2(t.x,0),l)-lm(p-vec2(t.x,0),l),lm(p+vec2(0,t.y),l)-lm(p-vec2(0,t.y),l)); a+=g.x*g.x-g.y*g.y; b+=2.*g.x*g.y; e+=dot(g,g); }
  float th=.5*atan(b,a+1e-7); return vec3(-sin(th),cos(th),sqrt(a*a+b*b)/e); } /* and how sure that is */
vec3 lin(vec3 c){ return c*(c*(c*.305306+.682171)+.012523); }
vec3 srgb(vec3 c){ c=max(c,0.); return max(1.055*pow(c,vec3(.416667))-.055,0.); }
void main(){
  /* where this spot was before the body turned: that is what gets looked up and shaded */
  vec2 go=(vec2(gl_FragCoord.x,uO.y-gl_FragCoord.y)+uO.zw-uM.yz)/uM.x, turn, g=unbend(go+vec2(0,uK.y),turn)-vec2(0,uK.y), uv=(g*uM.x+uM.yz)/uS;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){ O=vec4(0); return; } vec4 c=textureLod(uT,uv,0.); bool strandy=uK.x>1.5&&uF.z>0.; if(c.a<.004&&(!strandy||al(uv,max(0.,log2(uM.x*.9)))<.02)){ O=vec4(0); return; }
  bool head=uK.x>.5&&uK.x<1.5, body=uK.x<.5; float hair=0., fine=0., deepIn=1., sure=1.; vec2 run=vec2(0,1);
  if(strandy){ vec4 h=textureLod(uC,uv,0.), m=textureLod(uT,uv,1.6); float ha=max(h.a,smoothstep(.02,.4,h.a)); hair=smoothstep(.3,.8,ha)*(1.-smoothstep(.2,.42,length(h.rgb/max(h.a,.02)-m.rgb/max(m.a,.02))))*uF.z;
    if(c.a<.004&&hair<.02){ O=vec4(0); return; }
    if(hair>.02){ vec3 cb=comb(uv); run=cb.xy; sure=smoothstep(0.,.6,cb.z); vec2 st=run*clamp(uM.x*.42,1.,3.4)/uS; vec4 s=c*1.2; float w=1.2; for(int i=1;i<=7;i++){ float q=1.-float(i)/9.; s+=(textureLod(uT,uv+st*float(i),0.)+textureLod(uT,uv-st*float(i),0.))*q; w+=2.*q; } s/=w;
      float cell=1./clamp(uM.x*.2,1.15,2.1); vec2 P=g*uM.x*cell+31., z=run*1.15; for(int i=-10;i<=10;i++) fine+=ns(P+z*float(i))*(1.-abs(float(i))/11.); fine=clamp((fine/11.-.5)*4.6,-1.,1.);
      /* the edge of a head of hair is not a line: single hairs stand off it, with light in between */
      float soft=al(uv,max(0.,log2(uM.x*.9))), edge=1.-smoothstep(.75,.98,soft); deepIn=smoothstep(.55,1.,soft); float am=smoothstep(.26,.7,soft+fine*.26); vec4 lay=mix(c,s,hair*.8); vec3 tint=(lay.a>.05?lay.rgb/lay.a:m.rgb/max(m.a,.02)); am=max(am,lay.a*(1.-smoothstep(.38,.62,soft))); c=vec4(mix(tint,m.rgb/max(m.a,.02),edge*.7),1.)*mix(lay.a,am,edge*hair*smoothstep(1.,2.,uM.x)); if(c.a<.004){ O=vec4(0); return; } } }
  vec2 a=slope(uv,uW.x), b=slope(uv,uW.y), d=slope(uv,uW.z);
  float e=max(1.,uM.x*.9), l0=log2(e); vec2 px=e/uS, f=vec2(lm(uv+vec2(px.x,0),l0)-lm(uv-vec2(px.x,0),l0), lm(uv+vec2(0,px.y),l0)-lm(uv-vec2(0,px.y),l0));
  vec3 col=c.rgb/c.a; float cl=0., crev=0., skin=0., open=1., reach=1.; vec2 q=g;
  vec2 n=-(a*.7+b*1.15+d*1.25)*uA.x-f*uA.w, rimN=n;
  if(head){ q=g+vec2(0,uK.y); float w=smoothstep(204.,194.,q.y)*smoothstep(57.,47.,abs(q.x)); vec4 G=texture(uG,(q-vec2(-60.,36.))/vec2(120.,168.)); if(uP.w>.5) G.xy=(G.xy-.5)*6.;
    vec3 k=normalize(col+.02)-normalize(uSkin.rgb+.02); skin=smoothstep(.3,.62,dot(col,vec3(.3,.59,.11))/max(.05,uSkin.w))*(1.-smoothstep(uP.z>.5?.1:.22,uP.z>.5?.17:.36,length(k))); w*=max(skin,smoothstep(182.,150.,q.y)); n=mix(n,-G.xy*.6-a*.3-f*uA.w*(1.-skin*.6),w); reach=mix(1.,G.z,w); open=mix(1.,G.w,w); }
  if(body){ q=vec2(g.x,g.y+uK.y-203.)/1.3+vec2(0,215); float z=1.2; vec2 fo=vec2(form(q+vec2(z,0))-form(q-vec2(z,0)),form(q+vec2(0,z))-form(q-vec2(0,z)))/(2.*z); n-=fo*.8;
    cl=texture(uC,uv).a; vec3 k=normalize(col+.02)-normalize(uSkin.rgb+.02); skin=(1.-smoothstep(.1,.5,cl))*(1.-smoothstep(.16,.3,length(k)))*(1.-smoothstep(uP.y-3.,uP.y+3.,q.y));
    if(skin>.01&&q.y<300.) n-=skin*vec2(bones(q+vec2(z,0))-bones(q-vec2(z,0)),bones(q+vec2(0,z))-bones(q-vec2(0,z)))/(2.*z)*.62;
    if(cl>.01){ vec2 fd=vec2(folds(q+vec2(z,0))-folds(q-vec2(z,0)),folds(q+vec2(0,z))-folds(q-vec2(0,z)))/(2.*z); n-=cl*fd*.72; crev=clamp(folds(q)*.02,-.13,.04)*cl;
      /* a print lies on the cloth, so it bends where the cloth does */
      vec2 u=uv+(clamp(fd,-.6,.6)*1.7+fo*2.2)*1.3*uM.x/uS; vec4 c2=textureLod(uT,u,0.); if(c2.a>.98&&texture(uC,u).a>.9) col=mix(col,c2.rgb/c2.a,smoothstep(.6,.95,cl)); } }
  if(hair>.02){ vec2 k=(q+vec2(0,uK.y)-vec2(0,118.))/vec2(60.,76.); float r=dot(k,k); n+=hair*.75*k*(1.-smoothstep(.5,1.15,r)); }
  float close=smoothstep(2.2,6.5,uM.x)*skin, oily=0.;
  if(close>.01){ float s=head?1.75:1.35, z=.16; oily=head?1.*B(q,vec2(0,148),vec2(11,12))+.55*B(q,vec2(0,82),vec2(30,18))+.5*B2(q,vec2(24,146),vec2(16,11))+.4*B(q,vec2(0,187),vec2(12,6)):0.; vec2 u=q*s; float h=pores(u);
    n+=vec2(pores(u+vec2(z,0))-h,pores(u+vec2(0,z))-h)/z*-.052*close*(.55+.75*oily); }
  vec3 N=normalize(vec3(n,1.)); { float r=turn.y, y=turn.x; N.xy=vec2(cos(r)*N.x-sin(r)*N.y,sin(r)*N.x+cos(r)*N.y); N=vec3(cos(y)*N.x+sin(y)*N.z,N.y,cos(y)*N.z-sin(y)*N.x); } float side=1.-N.z;
  vec3 far=env(go+N.xy*260.,3.), near=env(go+N.xy*130.,2.), hue=far/max(.12,dot(far,vec3(.3,.59,.11)));
  /* cloth, hair and things: the lamp in front, then the color bouncing back from the place */
  float lit=dot(N,uKey)-uKey.z, sh=1.+uA.y*(1.+.22*cl)*(lit>0.?lit*.8:lit*1.05); vec3 flat_=col;
  col*=sh<1.?pow(vec3(max(sh,.05)),vec3(.9,1.,1.03)):vec3(1.+(sh-1.)*(1.-.75*dot(col,vec3(.33))));
  col*=mix(vec3(1.),mix(vec3(1.),hue,.44-.26*hair-.24*cl)*(.82+.36*dot(far,vec3(.33))),smoothstep(.02+.1*cl,.6+.25*cl,side)*(body?.6:.9)); col*=uGain*(1.+crev);
  vec3 hv=normalize(uKey+vec3(0,0,1)); col+=(body?.026:.05)*pow(max(dot(N,hv),0.),uK.x>1.5?22.:34.)*vec3(1.,.96,.9);
  /* light runs along hair: a clear shine near the lamp and a softer one, in the color of the hair, a little lower */
  if(hair>.02){ float pale=dot(col,vec3(.3,.59,.11)); col*=1.+fine*hair*mix(.12,.34,clamp(uM.x*.2,0.,1.))*(1.-.45*pale); vec3 T=vec3(run,0.); { float r=turn.y; T.xy=vec2(cos(r)*T.x-sin(r)*T.y,sin(r)*T.x+cos(r)*T.y); } T.z=-dot(T.xy,N.xy)/max(N.z,.25); T=normalize(T); if(T.y<0.) T=-T; float up=smoothstep(.04,.5,abs(T.y)), j=fine*.09*clamp(uM.x*.45-.3,.1,1.), sh1, face=clamp(dot(N,uKey)*1.1+.25,0.,1.);
    float d1=dot(normalize(T+N*(j-.07)*up),hv), d2=dot(normalize(T+N*(j*1.5+.13)*up),hv); float near_=clamp(uM.x*.5-.7,0.,1.); sh1=pow(max(0.,1.-d1*d1),mix(9.,90.,near_))*mix(.4,1.,near_); float sh2=pow(max(0.,1.-d2*d2),mix(5.,22.,near_))*mix(.7,1.,near_), spark=.62+.55*fine; face*=deepIn*sure*(1.-.62*pale); spark=mix(.75,spark,clamp(uM.x*.5-.6,0.,1.));
    col+=hair*face*uGain*(sh1*max(0.,spark)*vec3(.24,.22,.2)*(.55+dot(col,vec3(.33)))+sh2*(.75+.4*fine)*(col*.95+vec3(.035,.026,.02))*.5); col*=1.-hair*.16*(1.-face); }
  /* threads: a faint slubby weave from a little way off, the crossing itself close by */
  if(cl>.3) col*=1.+cl*.06*smoothstep(.8,2.,uM.x)*(ns(q*vec2(1.1,8.5))+ns(q*vec2(8.5,1.1)+9.)-1.);
  if(cl>.3){ float t=smoothstep(3.4,6.,uM.x)*cl; if(t>0.) col*=1.+t*.05*(sin(q.x*8.4+1.6*ns(q*.8))*sin(q.y*8.4)+.7*(ns(q*vec2(1.1,5.))-.5)); }
  col*=1.+(ns(g*uM.x*.9)*.5+ns(g*2.6)*.5-.5)*.045*clamp(uM.x*.8,0.,1.);
  /* skin: light goes a little way in and comes out redder, so shadows have warm soft edges; a thin film of oil shines on top */
  if(skin>.004){ vec3 s=lin(clamp(flat_,0.,1.)); float v=ns(q*.16+5.)*.6+ns(q*.42)*.4-.5, v2=ns(q*.9+40.)-.5, v3=ns(q*2.3+9.)-.5, fairness=.45+.55*smoothstep(.05,.45,uSkin.w); s*=vec3(1.+.13*v+.04*v3,1.-.15*v-.07*v2-.05*v3,1.-.13*v-.08*v2-.05*v3);
    /* no face is one color: more blood in the nose, cheeks and chin, a paler, yellower forehead, thin cool skin under the eyes */
    if(head){ float red=(.9*B(q,vec2(0,151),vec2(10,8))+.75*B2(q,vec2(27,147),vec2(14,10))+.55*B(q,vec2(0,186),vec2(13,7))+.4*B2(q,vec2(49,134),vec2(6,14)))*(.8+.9*v+.6*v2), gold=B(q,vec2(0,88),vec2(38,22)), cool=B2(q,vec2(19,140.5),vec2(10.5,4.6))+.5*B2(q,vec2(9.5,131),vec2(4.5,6))+.95*B2(q,vec2(21,124.6),vec2(12.5,4.4)); s*=mix(vec3(1.),vec3(1.04,.9,.88),clamp(red,0.,1.)*fairness); s*=mix(vec3(1.),vec3(1.03,.985,.94),gold); s*=mix(vec3(1.),vec3(.86,.82,.88),clamp(cool,0.,1.)*.8); }
    float nl=dot(N,uKey); vec3 wr=vec3(.44,.27,.2), dif=clamp((nl+wr)/(1.+wr),0.,1.); dif*=mix(vec3(1.),dif,.4); vec3 sd=pow(vec3(clamp(reach,0.,1.)),vec3(.5,1.,1.25)), ao=pow(vec3(clamp(open,0.,1.)),vec3(.8,1.3,1.5));
    vec3 lamp=uGain*uGain, bounce=mix(vec3(dot(far,vec3(.33))),far,.36); bounce=.17+.5*lin(bounce)+.2*bounce; vec3 o=s*(lamp*dif*sd*1.3+bounce*ao*.42);
    /* the shine breaks up over the pores instead of lying on the skin like a film */
    float grit=clamp(.35+1.3*ns(q*3.1+3.)*(.45+.9*ns(q*7.3)),0.,1.6), nh=max(dot(N,hv),0.), fr=.03+.5*pow(1.-max(dot(hv,vec3(0,0,1)),0.),5.), sp=(pow(nh,14.)*.5+pow(nh,60.)*(1.+1.7*oily)*mix(1.,grit,smoothstep(1.4,4.,uM.x)))*(.5+.65*oily)*reach*open;
    o+=lamp*sp*(fr+.026)*(.5+.5*smoothstep(.02,.4,uSkin.w))*1.1; col=mix(col,srgb(min(o,.7+.3*(1.-exp(-max(o-.7,0.)/.3)))),skin); }
  /* edge light from behind */
  if(head) side=1.-normalize(vec3(rimN,1.)).z; float r=smoothstep(.2,.85,side); vec3 rim=near*near*1.25*r*uA.z*(.35+.65*col+.25)*(1.-.6*cl); if(uK.x>1.5) rim*=smoothstep(1.,1.3,length((g+vec2(0,uK.y)-vec2(0,122))/vec2(52,72)))*(1.-.72*hair); col=1.-(1.-clamp(col,0.,1.))*(1.-clamp(rim,0.,.92));
  O=vec4(col*c.a,c.a);
}`;
  /* the cartoon lamp: one crisp shadow, one bright band on hair, and an ink line around the outside */
  const FT = FS.slice(0, FS.indexOf('void main(){')) + `void main(){
  vec2 go=(vec2(gl_FragCoord.x,uO.y-gl_FragCoord.y)+uO.zw-uM.yz)/uM.x, turn, g=unbend(go+vec2(0,uK.y),turn)-vec2(0,uK.y), uv=(g*uM.x+uM.yz)/uS;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){ O=vec4(0); return; } vec4 c=textureLod(uT,uv,0.), near_=c; float m=c.a;
  if(m<.996) for(int i=0;i<14;i++){ float t=float(i)*.4488; vec4 s=textureLod(uT,uv+vec2(cos(t),sin(t))*uW.w/uS,0.); if(s.a>m){ m=s.a; near_=s; } }
  if(m<.004){ O=vec4(0); return; }
  bool head=uK.x>.5&&uK.x<1.5, body=uK.x<.5; vec3 col=c.a>.004?c.rgb/c.a:near_.rgb/near_.a; vec2 q=g+vec2(0,uK.y);
  vec2 a=slope(uv,uW.x), b=slope(uv,uW.y), d=slope(uv,uW.z), n=-(a*.35+b*1.1+d*1.5)*uA.x; float cl=0., hair=0., soft_=0.;
  if(body){ vec2 r=vec2(g.x,g.y+uK.y-203.)/1.3+vec2(0,215); float z=1.2; n-=vec2(form(r+vec2(z,0))-form(r-vec2(z,0)),form(r+vec2(0,z))-form(r-vec2(0,z)))/(2.*z)*.55; cl=texture(uC,uv).a;
    if(cl>.01) n-=cl*vec2(folds(r+vec2(z,0))-folds(r-vec2(z,0)),folds(r+vec2(0,z))-folds(r-vec2(0,z)))/(2.*z)*.24; }
  if(head) n=n*.55+clamp((q-vec2(0,126.))/vec2(74.,96.),-1.,1.)*.62;
  if(uK.x>1.5&&uF.z>0.){ vec4 h=textureLod(uC,uv,0.); hair=smoothstep(.4,.7,h.a)*(1.-smoothstep(.2,.42,length(h.rgb/max(h.a,.02)-col))); }
  vec3 N=normalize(vec3(n,1.)); float lit=dot(N,uKey)-uKey.z, w=max(fwidth(lit)*.8,.004), sh=1.-smoothstep(-w,w,lit+(head?.3:.2));
  if(head){ vec2 e=(q-vec2(0,122.)-normalize(uKey.xy)*vec2(9.,5.))/vec2(50.,71.+45.*uF.y); float r=length(e), f=max(fwidth(r)*.8,.003); sh=smoothstep(1.-f,1.+f,r); } /* on a face the shadow is a slim crescent on the far cheek */
  vec3 far=env(go+N.xy*200.,3.), tint=mix(vec3(1.),far/max(.12,dot(far,vec3(.3,.59,.11))),.12); float L=dot(col,vec3(.3,.59,.11));
  col=mix(vec3(L),col,1.12); vec3 deep=head||(body&&cl<.4)?mix(vec3(.80,.60,.60),vec3(.90,.72,.70),smoothstep(.2,.7,L)):vec3(.74,.66,.80);
  if(!head&&!(body&&cl<.4)) col=mix(col,max(vec3(0.),mix(vec3(L),col,1.22)),sh); /* a shadow on cloth or hair keeps its color */
  col*=mix(vec3(1.),deep,sh)*tint*mix(vec3(1.),uGain,.55);
  if(!head){ float up=smoothstep(-w,w,lit-(body?.2:.17)); col+=up*(1.-col)*(body?.10*cl:.10); }
  /* the shiny band that runs around cartoon hair */
  if(hair>.02&&uF.x<2.5){ vec2 k=(q-vec2(0,118.))/vec2(58.,80.); float r=length(k), t=atan(k.x,-k.y)*sign(-uKey.x+.001), near1=1.-smoothstep(.0,.62,abs(t+.42)), near2=1.-smoothstep(.0,.2,abs(t-.62)), wide=.062*sqrt(max(near1,near2*.6)), v=r-.775+.02*sin(t*13.), f=max(fwidth(r)*.9,.003);
    float band=(1.-smoothstep(wide-f,wide+f,abs(v)))*step(.006,wide); col=mix(col,min(vec3(1.),mix(col*mix(2.3,1.4,L)+.07,vec3(1.,.95,.87),.1+.34*L)),band*hair*(1.-sh)*.85); }
  col=clamp(col,0.,1.); float edge=clamp(m-c.a,0.,1.); vec3 ink=near_.rgb/max(near_.a,.02)*.2+vec3(.055,.012,.05);
  O=vec4(col*c.a+ink*edge,c.a+edge);
}`;
  /* The sculpted face. It is worked out once for each face and lamp, into a small picture that holds
     which way the surface leans (r, g), how much lamp reaches it past the nose and brow (b) and how open it lies (a). */
  const FBOX = [-60, 36, 120, 168], FW = 420, FH = 588;
  const FG = `#version 300 es
precision highp float; uniform vec4 uF; uniform vec3 uKey; uniform vec2 uR; uniform float uPack; out vec4 O;
float B(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
float seg(vec2 p, vec2 a, vec2 b, float w){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); vec2 q=p-a-d*t; return exp(-dot(q,q)/(w*w))*(1.-.5*t); }
/* the same bump on both sides, smooth in the middle */
float S(vec2 p, vec2 c, vec2 r){ return B(p,c,r)+B(p,vec2(-c.x,c.y),r); }
float H(vec2 p){ float man=uF.z, nw=uF.x, lp=uF.y; vec2 m=vec2(abs(p.x),p.y);
  vec2 q=abs(p-vec2(0,110))/vec2(53.+man*2.,90.); float h=58.*sqrt(max(.015,1.-pow(q.x,2.3)-pow(q.y,2.5)));
  h+=1.5*S(p,vec2(15,80),vec2(20,16))-1.8*S(p,vec2(43,106),vec2(8,15));
  /* brow bone, eye sockets, the round of the eye under its lids */
  h+=(2.8+man*1.6)*S(p,vec2(18,112.5),vec2(15,5.6))-6.*S(p,vec2(20,125),vec2(13.,8.2))-2.6*S(p,vec2(10.4,127),vec2(4.6,7.))+4.8*S(p,vec2(20.6,130.6),vec2(11.,7.4))-1.1*S(p,vec2(17,141.5),vec2(9.,3.2))-1.*B(p,vec2(0,113),vec2(6.,7.));
  /* nose: a bridge that widens into a rounded tip, with a wing on each side */
  float up=smoothstep(116.,150.,p.y), lo=1.-smoothstep(152.6,160.6,p.y), w=mix(5.4,7.4,up)*mix(1.,nw,.7);
  h+=lo*(3.*smoothstep(107.,125.,p.y)+8.4*pow(up,1.25))*exp(-pow(p.x/w,2.)*.8-pow(p.x/(w*1.6),4.)*.6);
  h+=3.4*lo*B(p,vec2(0,150.2),vec2(7.2*nw,6.4))+5.*(1.-smoothstep(155.6,160.4,p.y))*S(p,vec2(8.3*nw,153.8),vec2(3.6,4.1))-1.2*S(p,vec2(12.*nw,153.4),vec2(1.9,4.6))-.8*S(p,vec2(5.6*nw,149.2),vec2(1.7,3.2));
  /* cheeks */
  h+=5.*S(p,vec2(28,146),vec2(15,11))+2.9*S(p,vec2(37,139),vec2(10,5.6))-(3.+man)*S(p,vec2(34,161),vec2(10,9))+1.9*S(p,vec2(33,177),vec2(9,6));
  h-=(.7+1.3*uF.w)*seg(m,vec2(11.6*nw,156.),vec2(20.,170.),2.6-.7*uF.w);
  /* the lines a long life leaves: forehead, corners of the eyes, under the eyes, between the brows, corners of the mouth */
  if(uF.w>.5){ float k=0., z=sin(p.x*.21)*.7+sin(p.x*.47+1.)*.35; for(float i=0.;i<4.;i++){ float y0=78.+i*6.4-3.*cos(p.x*.052)+z*(.6+.3*i); k+=(.5-.07*i)*exp(-pow((p.y-y0)/.8,2.))*exp(-pow(p.x/(25.-2.*i),4.)); }
    for(float i=0.;i<4.;i++){ float a=-.62+i*.36; vec2 o=vec2(34.6,129.+i*1.7-3.); k+=.62*seg(m,o,o+vec2(cos(a),sin(a))*(7.4-i*.7),.72); }
    k+=.55*exp(-pow((p.y-139.6-.028*pow(abs(m.x-20.),2.)*-1.)/.8,2.))*B(m,vec2(20,139),vec2(11,6))+.5*exp(-pow((p.y-143.4+.03*pow(abs(m.x-21.),2.))/.9,2.))*B(m,vec2(21,142),vec2(12,7))+.3*seg(m,vec2(3.4,109.),vec2(4.2,117.),.8)+.4*seg(m,vec2(18.4,172.),vec2(20.6,181.),1.3);
    h-=k*.9; }
  /* mouth, chin and jaw */
  h+=3.6*B(p,vec2(0,169),vec2(17,11.5))-.85*B(p,vec2(0,162.4),vec2(1.7,3.2))+.5*S(p,vec2(2.9,162.4),vec2(1.3,3.2))+1.3*lp*S(p,vec2(4.4,167.6),vec2(7.,2.1))-1.2*B(p,vec2(0,170.4),vec2(12,1.1))+2.*lp*S(p,vec2(3.6,174.6),vec2(7.4,3.))-1.4*S(p,vec2(17.2,169.8),vec2(3.4,4.2));
  h+=-3.*B(p,vec2(0,181.),vec2(11,2.8))+4.4*B(p,vec2(0,187.),vec2(11.+man*6.,6.2))+man*2.4*S(p,vec2(36,168),vec2(8,12));
  return h; }
void main(){ vec2 p=vec2(-60.,36.)+vec2(gl_FragCoord.x/uR.x,gl_FragCoord.y/uR.y)*vec2(120.,168.); float h=H(p), z=.55;
  vec2 s=vec2(H(p+vec2(z,0))-H(p-vec2(z,0)),H(p+vec2(0,z))-H(p-vec2(0,z)))/(2.*z);
  /* walk toward the lamp: whatever stands higher than the ray keeps light away. Near things make a sharp shadow, far ones a soft one */
  float dark=0.; vec3 L=vec3(uKey.xy,uKey.z*1.3); for(int i=1;i<=15;i++){ float t=float(i)*1.55; dark=max(dark,(H(p+L.xy*t)-h-L.z*t-.1)/(1.+t*.3)); }
  float open=0.; for(int a=0;a<6;a++){ float an=float(a)*1.0472+.3; vec2 d=vec2(cos(an),sin(an)); float m=0.; for(int k=1;k<=3;k++){ float r=float(k)*float(k)*1.15; m=max(m,(H(p+d*r)-h)/r-.12); } open+=m/(1.+m); }
  vec4 o=vec4(s,1.-.86*smoothstep(-.1,2.6,dark),clamp(1.-open/6.*1.35,0.,1.)); O=uPack>.5?vec4(clamp(o.xy/6.+.5,0.,1.),o.zw):o; }`;
  let gl = null, prog, fprog, fbuf, half = false, UF = {}, faces = new Map(), tex, etex, ctex, U = {}, dead = false, box = null, envKey = '';
  const make = () => {
    if (dead) return null; if (gl && !gl.isContextLost()) return gl;
    try {
      const cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!gl) { dead = true; return null; }
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, TOON ? FT : FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); dead = true; return null; }
      gl.useProgram(prog); for (const k of ['uT', 'uE', 'uS', 'uM', 'uBox', 'uW', 'uKey', 'uGain', 'uA', 'uK', 'uB', 'uC', 'uG', 'uSkin', 'uP', 'uO', 'uV', 'uY', 'uF', 'uX']) U[k] = gl.getUniformLocation(prog, k);
      const t = () => { const q = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return q; };
      tex = t(); etex = t(); ctex = t(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(U.uT, 0); gl.uniform1i(U.uE, 1); gl.uniform1i(U.uC, 2); gl.uniform1i(U.uG, 3); fprog = gl.createProgram(); gl.attachShader(fprog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(fprog, sh(gl.FRAGMENT_SHADER, TOON ? '#version 300 es\nprecision highp float; out vec4 O; void main(){ O=vec4(0); }' : FG)); gl.linkProgram(fprog); if (!gl.getProgramParameter(fprog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(fprog)); dead = true; return null; } for (const k of ['uF', 'uKey', 'uR', 'uPack']) UF[k] = gl.getUniformLocation(fprog, k); half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); fbuf = gl.createFramebuffer(); faces.clear(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); envKey = ''; return gl;
    } catch { dead = true; return null; }
  };
  /* the sculpted face for this person under this lamp (left in texture slot 3) */
  const sculpt = (who, L) => {
    const F = [who.nose, who.lip, who.man, who.age], id = F.join() + '|' + L.map(v => v.toFixed(3)).join(); let t = faces.get(id); gl.activeTexture(gl.TEXTURE3);
    if (t) { gl.bindTexture(gl.TEXTURE_2D, t); return; }
    if (faces.size > 23) { const [k, old] = faces.entries().next().value; gl.deleteTexture(old); faces.delete(k); }
    t = gl.createTexture(); faces.set(id, t); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const put = () => { half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, FW, FH, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbuf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; };
    if (!put() && half) { half = false; put(); }
    gl.useProgram(fprog); gl.viewport(0, 0, FW, FH); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.uniform4f(UF.uF, ...F); gl.uniform3f(UF.uKey, ...L); gl.uniform2f(UF.uR, FW, FH); gl.uniform1f(UF.uPack, half ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const KINDS = ['body', 'head', 'front', 'back'], STRAIGHT = { turn: 0, lean: 0, head: 1, seed: 0, hip: 0, chest: 0, tip: 0, free: 0, jaw: 0, eye: 0, chin: 0 };
  const NOBODY = { nose: 1, lip: 1, man: 0, age: 0, skin: [0, 0, 0], nk: 16, end: 0 };
  /* key: where the lamp stands (x, y down, z toward us); vol, lamp, rim, bump: how strong each part is */
  const SET = {
    salon: { key: [-0.5, -0.55, 0.75], vol: 1, lamp: 0.62, rim: 0.7, gain: [1.06, 1.03, 1.01] }, studio: { key: [-0.62, -0.5, 0.7], vol: 1, lamp: 0.6, rim: 0.4 }, runway: { key: [-0.25, -0.75, 0.7], vol: 1, lamp: 0.62, rim: 0.95, gain: [1.06, 1.01, 1.06] },
    cafe: { key: [-0.55, -0.6, 0.7], vol: 1, lamp: 0.62, rim: 0.5, gain: [1.04, 1, 0.95] }, city: { key: [0.45, -0.55, 0.75], vol: 1, lamp: 0.66, rim: 0.95, gain: [1.08, 1.02, 1.05] }, beach: { key: [0.4, -0.45, 0.8], vol: 1, lamp: 0.55, rim: 0.9, gain: [1.04, 0.96, 0.9] },
    garden: { key: [-0.6, -0.7, 0.6], vol: 1, lamp: 0.62, rim: 0.5, gain: [1.03, 1.01, 0.95] }, party: { key: [-0.3, -0.6, 0.8], vol: 1, lamp: 0.66, rim: 1, gain: [1.1, 1, 1.1] }, snow: { key: [-0.45, -0.55, 0.75], vol: 1, lamp: 0.55, rim: 0.7, gain: [1.09, 1.07, 1.11] },
  };
  const envCv = document.createElement('canvas'); envCv.width = envCv.height = 128;
  const envSmall = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); let meanHue = [0.6, 0.5, 0.5], lastScene = 'salon';
  const lin = c => c * (c * (c * 0.305306 + 0.682171) + 0.012523), srgb = c => Math.max(0, 1.055 * Math.pow(Math.max(c, 0), 0.416667) - 0.055);
  return {
    SET,
    /* true when this place really gets lit, so the painter can leave the shading to the lamp */
    /* one color as skin facing the lamp here would look (n: how much it faces it) */
    toner() {
      if (TOON) { const g = (SET[lastScene] || SET.salon).gain || [1, 1, 1], memo = new Map(), M = meanHue, gray = Math.max(0.12, 0.3 * M[0] + 0.59 * M[1] + 0.11 * M[2]), t = c => { let v = memo.get(c); if (v) return v; const q = rgb(c), L = 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]; v = '#' + q.map((x, i) => Math.round(clamp(lerp(L, x, 1.12) * lerp(1, g[i], 0.55) * lerp(1, M[i] / gray, 0.12), 0, 255)).toString(16).padStart(2, '0')).join(''); if (memo.size > 200) memo.clear(); memo.set(c, v); return v; }; t.side = (SET[lastScene] || SET.salon).key[0] < 0 ? -1 : 1; return t; }
      const g = (SET[lastScene] || SET.salon).gain || [1, 1, 1], M = meanHue, gray = (M[0] + M[1] + M[2]) / 3, wr = [0.42, 0.28, 0.22], memo = new Map();
      const t = (c, n = 0.72) => { const k = c + n; let v = memo.get(k); if (v) return v; v = '#' + rgb(c).map((q, i) => { let d = clamp((n + wr[i]) / (1 + wr[i]), 0, 1); d *= lerp(1, d, 0.35); const b = lerp(gray, M[i], 0.32); let o = lin(q / 255) * (g[i] * g[i] * d * 1.24 + (0.2 + 0.5 * lin(b) + 0.22 * b) * 0.44); if (o > 0.72) o = 0.72 + 0.28 * (1 - Math.exp(-(o - 0.72) / 0.28)); return Math.round(clamp(srgb(o), 0, 1) * 255).toString(16).padStart(2, '0'); }).join(''); if (memo.size > 200) memo.clear(); memo.set(k, v); return v; }; t.side = (SET[lastScene] || SET.salon).key[0] < 0 ? -1 : 1; return t;
    },
    on: scene => !!(scene && box && make()), can: () => !!make(),
    /* the colors of the place around the person; tint is for the studio, which takes on the client's color */
    env(id, tint) {
      const key = id + (tint || ''); if (key === envKey && box) return; const src = softOf(id); if (!src) { box = null; return; } box = [-520, -120, 1040, 1160];
      const c = envCv.getContext('2d'), k = SOFT.w / PHOTO[2], q = SOFT.h / PHOTO[3]; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'high'; c.drawImage(src, (box[0] - PHOTO[0]) * k, (box[1] - PHOTO[1]) * q, box[2] * k, box[3] * q, 0, 0, 128, 128);
      if (tint) { c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillRect(0, 0, 128, 128); }
      const m = envSmall.getContext('2d', { willReadFrequently: true }); m.drawImage(envCv, 0, 0, 1, 1); meanHue = [...m.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); lastScene = id;
      if (!make()) return; envKey = key; box = [-520, -120, 1040, 1160]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, etex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, envCv); gl.generateMipmap(gl.TEXTURE_2D);
    },
    /* light one sheet: from is what was painted, to is where the lit copy goes. T is the view it was painted for.
       band: only this range of x has changed, so only that strip is lit again (this keeps cutting quick) */
    sheet(from, to, T, scene, kind, lift = 0, body = [0, 50, 0, 55], cloth, band, who = NOBODY, way = STRAIGHT, pad = [0, 0], sleek = 0) {
      const w = to.canvas.width, h = to.canvas.height, copy = () => { if (from !== to.canvas) { to.setTransform(1, 0, 0, 1, 0, 0); to.globalCompositeOperation = 'copy'; to.drawImage(from, 0, 0); to.globalCompositeOperation = 'source-over'; } };
      if (!scene || !box || !make()) return copy(); const s = SET[scene] || SET.salon, k = Math.hypot(T.a, T.b), W = { body: [4, 13, 34], head: [5, 14, 30], back: [3, 11, 36], front: [2.4, 9, 30] }[kind];
      if (kind === 'head' && !TOON) { /* the lamp as the turned head sees it */
        const [x, y, z] = s.key.map(v => v / Math.hypot(...s.key)), a = Math.asin(clamp(way.turn / 46, -0.6, 0.6)), u = Math.cos(a) * x - Math.sin(a) * z, r = way.lean; sculpt(who, [Math.cos(r) * u + Math.sin(r) * y, Math.cos(r) * y - Math.sin(r) * u, Math.cos(a) * z + Math.sin(a) * x]); }
      /* the work canvas only ever grows; small pictures use its bottom left corner */
      if (gl.canvas.width < w || gl.canvas.height < h) { const a = Math.max(gl.canvas.width, w), b = Math.max(gl.canvas.height, h); gl.canvas.width = a; gl.canvas.height = b; } const top = gl.canvas.height - h, X = band ? [Math.max(0, Math.floor(T.a * band[0] + T.e)), Math.min(w, Math.ceil(T.a * band[1] + T.e))] : [0, w]; if (X[1] <= X[0]) return;
      gl.viewport(0, 0, w, h); gl.useProgram(prog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, etex);
      const q = Math.hypot(...s.key), hair = kind === 'back' || kind === 'front'; gl.uniform2f(U.uS, from.width, from.height); gl.uniform4f(U.uO, w, h, ...pad); gl.uniform4f(U.uV, way.turn, way.lean, way.head, way.seed); gl.uniform4f(U.uY, way.hip, way.chest, way.tip, way.free); gl.uniform3f(U.uX, way.jaw, way.eye, way.chin); gl.uniform4f(U.uF, KINDS.indexOf(kind), who.man, sleek, 0); gl.uniform4f(U.uSkin, ...who.skin, 0.3 * who.skin[0] + 0.59 * who.skin[1] + 0.11 * who.skin[2]); gl.uniform4f(U.uP, who.nk, who.end, who.beard || 0, half ? 0 : 1); gl.uniform4f(U.uM, k, T.e + pad[0], T.f + pad[1], 0); gl.uniform4f(U.uBox, ...box); gl.uniform4f(U.uW, ...W, TOON ? Math.max(1.1, inkW() * k * 1.1) : 0); gl.uniform3f(U.uKey, ...s.key.map(v => v / q)); gl.uniform3f(U.uGain, ...(s.gain || [1, 1, 1]));
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ctex); if (cloth) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cloth); else if (kind === 'body') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform4f(U.uB, ...body); gl.uniform2f(U.uK, hair ? 2 : kind === 'head' ? 1 : 0, lift);
      gl.uniform4f(U.uA, s.vol * (kind === 'head' ? 0.75 : 1.15), s.lamp * (kind === 'head' ? 0.86 : 1), s.rim * (hair ? 0.5 : 1), hair ? 0.5 : kind === 'head' ? 0.15 : 0.36); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(X[0], 0, X[1] - X[0], h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      to.save(); to.setTransform(1, 0, 0, 1, 0, 0); to.globalAlpha = 1; to.beginPath(); to.rect(X[0], 0, X[1] - X[0], h); to.clip(); to.globalCompositeOperation = 'copy'; to.drawImage(gl.canvas, X[0], top, X[1] - X[0], h, X[0], 0, X[1] - X[0], h); to.restore();
    },
  };
})();

// 선수 그리기: 피부(속빛 번짐·모공·땀), 유니폼(편물·주름·박음질), 신발, 눈, 속눈썹, 이, 그림자
import { T } from './gfx.js'; import { COMMON, LIGHT, ENV } from './glsl.js'; import { CharMesh, SKIN_GLSL } from './charmesh.js'; import { clamp, lerp, sat } from '../core/math.js'; import { Hair, HAIR } from './hair.js'; import { Cloth } from '../sim/cloth.js'; import { readPack } from '../core/pack.js';
const VSH = `out vec3 vP,vN,vQ; out vec2 vUv; out float vAO;`;
const CLIP = `if(uFlip<0.&&vP.y<.0) discard;`;
// 뼈로 움직이는 정점
export const VSK = `#define VS
${COMMON}${LIGHT}${SKIN_GLSL} ${VSH} in float hd,ao; out float vHd,vBA; void main(){ vHd=hd; vBA=ao; vec3 p=mix(uLo,uHi,position); vec4 a,b,c; skinRows(a,b,c); vec4 h=vec4(p,1.); vP=vec3(dot(a,h),dot(b,h),dot(c,h)); vN=normalize(vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal))); vUv=vec2(uv.x,1.-uv.y); vQ=p; vAO=capOcc(vP+vN*.012,vN); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
// 이미 월드에 있는 정점(옷)
const VWO = `#define VS
${COMMON}${LIGHT} ${VSH} uniform float uZb; in float cov; void main(){ vP=position; vN=normalize(normal+vec3(0.,1e-5,0.)); vUv=vec2(uv.x,1.-uv.y); vQ=position; vAO=capOcc(vP+vN*.012,vN); vec4 vw=viewMatrix*vec4(vP,1.); gl_Position=projectionMatrix*vw; float zb=vw.z+mix(min(uZb,-vw.z*.02),-.030,cov); if(vw.z<-.05) gl_Position.z=(projectionMatrix[2][2]*zb+projectionMatrix[3][2])/(-zb)*gl_Position.w; }`;
const VMO = `#define VS
${COMMON}${LIGHT} ${VSH} void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; vQ=position; vAO=capOcc(vP+vN*.012,vN); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const HEAD = `precision highp float; ${COMMON}${LIGHT}${ENV} uniform float uFlip,uTime; in vec3 vP,vN,vQ; in vec2 vUv; in float vAO; out vec4 o; vec3 gD,gS; `;
// 재질마다 shade()를 정의하면 모든 빛에 대해 부른다
export const LOOP = `
void lights(vec3 P,vec3 Ng){ gD=vec3(0.); gS=vec3(0.);
#ifdef GYM
 for(int i=0;i<8;i++){ vec3 l=uLamp[i].xyz-P; float d2=dot(l,l); vec3 ld=l*inversesqrt(d2); float v=1.; 
#ifndef REFL
  if(i<4&&uLampW[i]>.002&&dot(ld,Ng)>-.35) v=mix(1.,lampVis(i,P,Ng,1.),uLampW[i]);
#endif
  shade(ld,uLampCol*(uLamp[i].w*max(ld.y,0.)/d2),v,.171*inversesqrt(d2)); }
#endif
 float gb=gobo(P); if(gb>.002){ float v=gb;
#ifndef REFL
  v*=sunShadow(P,Ng,1.3);
#endif
  if(v>.002) shade(uSunDir,uSunCol*PI,v,.0047); } }`;
const SKINF = HEAD + `in float vHd,vBA; float ba; uniform vec4 uHC; uniform vec4 uGr; uniform sampler2D tA,tN,tM; uniform float uNk,uM,uSweat,uHead,uDet; uniform vec3 uTone; vec3 N,Nr,V; float r1,r2,ct,cr,cav;
void shade(vec3 L,vec3 E,float v,float sz){ vec3 nl=vec3(dot(Nr,L),dot(normalize(mix(Nr,N,.55)),L),dot(N,L)); v*=sat(abs(nl.z)+2.*ba*ba-1.); 
#ifdef PARK
 vec3 w=vec3(.15,.065,.040); vec3 d=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.); vec3 sv=vec3(pow(v,.90),pow(v,.97),v);
#else
 vec3 w=vec3(.34,.14,.075); vec3 d=clamp((nl+w)/((1.+w)*(1.+w)),0.,1.); vec3 sv=vec3(pow(v,.66),pow(v,.93),v);
#endif
  gD+=E/PI*d*sv; float NoL=sat(nl.z); if(NoL>0.){ vec3 H=normalize(L+V); float NoH=sat(dot(N,H)),NoV=sat(dot(N,V))+1e-4,VoH=sat(dot(V,H)); float a=r1*r1+sz*.5,b=r2*r2+sz*.5; float s=.80*D_GGX(a*a,NoH)*V_Smith(a,NoV,NoL)+.20*D_GGX(b*b,NoH)*V_Smith(b,NoV,NoL); float F=F_S(.028,VoH); float sp=s*F*cav; 
 if(ct>0.){ float c=cr*cr+sz*.5; sp+=ct*D_GGX(c*c,NoH)*V_Smith(c,NoV,NoL)*F_S(.022,VoH); } gS+=E*sp*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); vec3 Ng=normalize(vN); if(!gl_FrontFacing) Ng=-Ng; vec3 al=texture(tA,vUv).rgb; vec3 rel=al/max(uTone,vec3(.002)); al=mix(vec3(lum(al)),al,uGr.w)*uGr.rgb; al=mix(al,uHC.rgb*1.5,smoothstep(.05,.75,vHd+.25*(vnoise(vUv*330.)-.5))*uHC.a); vec4 q=texture(tN,vUv); vec2 t=vec2(1.-q.r*2.,q.g*2.-1.)*uNk; cav=mix(1.,smoothstep(.12,.62,q.b),uHead); float mc=.6;
#ifndef REFL
 vec2 mu=vUv*uM/.018; vec4 m=texture(tM,mu); vec4 m2=texture(tM,mu*.37+.31); t+=(vec2(1.-m.r*2.,m.g*2.-1.)+.6*vec2(1.-m2.r*2.,m2.g*2.-1.))*uDet; mc=m.b; cav*=mix(.70,1.12,mc);
#endif
 N=perturb(Ng,vP,vUv,t); Nr=normalize(mix(N,Ng,.72)); float lip=uHead*smoothstep(1.10,1.34,(rel.r/max(rel.g,.01)))*smoothstep(.25,.5,rel.r); r1=mix(.50,.40,uHead)+.05*(1.-mc); r2=.29; r1=mix(r1,.34,lip);
 // 땀: 체력이 떨어질수록 번들거림이 넓어지고 방울이 맺힌다
 ct=0.; cr=.2; if(uSweat>.01){ float f=fbm(vQ.xy*9.+vQ.zy*4.)*.6+.4*vnoise(vQ.xy*38.+vQ.z*20.); float w=smoothstep(.72-.55*uSweat,.95-.30*uSweat,f+.12*uHead); ct=w*.85; cr=mix(.30,.17,w); r1=mix(r1,.36,w*.7); al*=1.-.10*w;
#ifndef REFL
  vec2 g=vUv*uM*260.,c=floor(g),k=hash22(c); vec2 dd=fract(g)-.5-(k-.5)*.6; float rr=.10+.16*k.x; float on=step(1.-.50*uSweat*w,hash12(c+3.7)); float dl=length(dd)/rr; if(dl<1.&&on>0.){ N=perturb(N,vP,vUv,dd/rr*.55); ct=1.5; cr=.12; }
#endif
 }
 // 멀리서 입술·땀의 반짝임이 점처럼 튀지 않게: 한 화소 안에서 법선이 많이 바뀌면 그만큼 거칠게 본다
 vec3 nx=dFdx(N),ny=dFdy(N); float sk=min(.5*(dot(nx,nx)+dot(ny,ny)),.16); r1=pow(r1*r1*r1*r1+sk,.25); r2=pow(r2*r2*r2*r2+sk,.25); cr=pow(cr*cr*cr*cr+sk,.25);
 ba=sat(vBA*1.03); lights(vP,Ng); vec3 mb=max(vec3(ba),((ba*(2.0404*al-.3324)+(-4.7951*al+.6417))*ba+(2.7552*al+.6903))*ba); float ao=vAO*ba; vec3 E=shE(normalize(mix(N,Ng,.4)))*pow(vec3(vAO),vec3(.80,.95,1.))*pow(mb,vec3(1.05,1.18,1.22)); float NoV=sat(dot(N,V))+1e-4; vec3 R=reflect(-V,N); float so=sat(pow(NoV+ao,2.)-1.+ao)*cav; vec2 ab=envBRDF(r1,NoV); vec3 env=envSpec(boxR(vP,R),r1)*(.028*ab.x+ab.y*.8)*so; if(ct>0.){ env+=envSpec(boxR(vP,R),cr)*F_S(.022,NoV)*ct*so; }
 vec3 c=al*(gD+E)+gS+env; o=vec4(enc(c),vP.y); }`;
const CLOF = HEAD + `uniform sampler2D tU,tK,tW0,tW1,tW2,tW3; uniform vec4 uWr; uniform vec3 uC0,uC1,uC2; uniform float uDet,uSh; vec3 N,V,al; float rg,shn;
void shade(vec3 L,vec3 E,float v,float sz){ float x=dot(N,L); float d=sat((x+.12)/1.2544); gD+=E/PI*(d*v+sat(-x)*.10*v); float NoL=sat(x); if(NoL>0.){ vec3 H=normalize(L+V); float NoH=sat(dot(N,H)),NoV=sat(dot(N,V))+1e-4; float a=rg*rg+sz*.5; float s=D_GGX(a*a,NoH)*V_Smith(a,NoV,NoL)*F_S(.045,sat(dot(V,H))); float iv=1./.38,sn=sqrt(max(1.-NoH*NoH,0.)); float ch=(2.+iv)*pow(sn,iv)/(2.*PI)/(4.*(NoL+NoV-NoL*NoV)+.02); gS+=E*(s*.8+ch*shn*(.03+.12*sqrt(al)))*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); vec3 Ng=normalize(vN); if(dot(Ng,V)<-.02&&!gl_FrontFacing) Ng=-Ng; else if(!gl_FrontFacing&&dot(Ng,V)<0.) Ng=-Ng; vec3 m=texture(tU,vUv).rgb; al=uC0*max(1.-m.r-m.g,0.)+uC1*m.r+uC2*m.g; vec2 t=vec2(0.); float ao=1.,h=m.b,tw=smoothstep(.565,.60,h);
 vec3 w=texture(tW0,vUv).rgb*uWr.x+texture(tW1,vUv).rgb*uWr.y+texture(tW2,vUv).rgb*uWr.z+texture(tW3,vUv).rgb*uWr.w; al*=mix(vec3(1.),vec3(.74),sat(lum(al)*1.3)); t+=(w.rg*2.-1.)*2.1; ao*=clamp(1.+(w.b-.5)*3.4,.35,1.10);
#ifndef REFL
 float e=1./2048.; float hx=texture(tU,vUv+vec2(e,0.)).b-texture(tU,vUv-vec2(e,0.)).b,hy=texture(tU,vUv+vec2(0.,e)).b-texture(tU,vUv-vec2(0.,e)).b; t-=vec2(hx,hy)*1.5*uDet; vec4 k=texture(tK,vUv*1.8/.024*(uSh>.5?1.25:1.)); float kd=mix(1.,.12,tw)*uDet; t+=vec2(1.-k.r*2.,k.g*2.-1.)*kd*.8; al*=mix(1.,.62+.42*k.b,kd); ao*=mix(1.,.8+.2*k.b,kd); al*=1.+(h-.5)*.35;
#endif
 rg=mix(.62,.42,tw); shn=mix(1.,.3,tw); N=perturb(Ng,vP,vUv,t); if(!gl_FrontFacing) al*=.72; lights(vP,Ng); float a2=vAO*ao; vec3 E=shE(N)*a2+shE(-N)*.06; float NoV=sat(dot(N,V))+1e-4; vec2 ab=envBRDF(rg,NoV); vec3 env=envSpec(boxR(vP,reflect(-V,N)),rg)*(.045*ab.x+ab.y)*a2*.7; vec3 rim=shE(V*-.2+N)*pow(1.-NoV,4.)*.10*shn*a2; gD*=mix(1.,ao,.55); vec3 c=al*(gD+E)+gS+env+rim*(.4+.6*al); o=vec4(enc(c),vP.y); }`;
const SHOF = HEAD + `uniform sampler2D tU,tN; uniform vec3 uC0,uC1,uC2,uC3; uniform float uDet; vec3 N,V; float rg;
void shade(vec3 L,vec3 E,float v,float sz){ float x=dot(N,L); gD+=E/PI*sat(x)*v; float NoL=sat(x); if(NoL>0.){ vec3 H=normalize(L+V); float NoH=sat(dot(N,H)),NoV=sat(dot(N,V))+1e-4,a=rg*rg+sz*.5; gS+=E*D_GGX(a*a,NoH)*V_Smith(a,NoV,NoL)*F_S(.045,sat(dot(V,H)))*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); vec3 Ng=normalize(vN); if(!gl_FrontFacing) Ng=-Ng; vec3 m=texture(tU,vUv).rgb; vec4 q=texture(tN,vUv); vec2 im=vec2(vUv.x,1.-vUv.y); float sock=step(im.x,.185)*step(.236,im.y)*step(im.y,.757); vec3 al=(uC0*max(1.-m.r-m.g,0.)+uC1*m.r+uC2*m.g); al=mix(al,uC3,sock)*pow(m.b*1.06,1.5); vec2 t=vec2(1.-q.r*2.,q.g*2.-1.)*1.5; rg=mix(.62,.36,sat(m.r+m.g)); rg=mix(rg,.85,sock);
#ifndef REFL
 if(sock<.5&&im.y>.78){ vec2 g=vUv*vec2(340.,340.); float kn=sin(g.x)*sin(g.y); t+=vec2(cos(g.x)*sin(g.y),sin(g.x)*cos(g.y))*.10*(1.-sat(m.r+m.g)*.8)*uDet; }
#endif
 N=perturb(Ng,vP,vUv,t); lights(vP,Ng); vec3 E=shE(N)*vAO*(.55+.45*smoothstep(0.,.10,vP.y)); float NoV=sat(dot(N,V))+1e-4; vec2 ab=envBRDF(rg,NoV); vec3 env=envSpec(boxR(vP,reflect(-V,N)),rg)*(.045*ab.x+ab.y)*vAO*.8; o=vec4(enc(al*(gD+E)+gS+env),vP.y); }`;
// 눈: 각막에서 굴절된 홍채, 흰자의 핏줄, 눈물막 반사
const EYEF = HEAD + `uniform vec3 uIris; uniform mat3 uEyeR; uniform float uPup,uLid; vec3 N,V,Nc; float rg;
void shade(vec3 L,vec3 E,float v,float sz){ vec3 w=vec3(.30,.18,.14); vec3 d=clamp((dot(N,L)+w)/((1.+w)*(1.+w)),0.,1.); gD+=E/PI*d*v; float NoL=sat(dot(Nc,L)); if(NoL>0.){ vec3 H=normalize(L+V); float NoH=sat(dot(Nc,H)),NoV=sat(dot(Nc,V))+1e-4,a=.012+sz*.5; gS+=E*min(D_GGX(a*a,NoH)*V_Smith(a,NoV,NoL),90.)*F_S(.025,sat(dot(V,H)))*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); N=normalize(vN); vec3 q=normalize(vQ),vl=normalize(transpose(uEyeR)*V); float ci=q.z,ri=.52; vec2 p=q.xy; 
 // 홍채 평면(각막 뒤 2.4mm)까지 굴절시켜 본다
 vec3 rd=refract(-vl,normalize(mix(q,vec3(0,0,1),.25)),.75); float hz=q.z-.80; vec2 pi=p+rd.xy/max(-rd.z,.2)*max(hz,0.)*.9; float r=length(pi)/ri; float ang=atan(pi.y,pi.x); float fib=vnoise(vec2(ang*16.,r*3.))*.6+vnoise(vec2(ang*42.,r*7.+4.))*.4; float pr=mix(.30,.46,uPup); vec3 ir=uIris*mix(.45,1.75,smoothstep(.25,.95,fib))*mix(1.35,.75,smoothstep(pr,1.,r)); ir=mix(ir,uIris*vec3(1.5,1.15,.7),smoothstep(pr+.22,pr+.02,r)*.5); ir*=smoothstep(1.02,.82,r)*.9+.1; ir*=smoothstep(pr-.02,pr+.05,r); 
 float rs=length(p); float ve=fbm(p*9.+3.); float vein=smoothstep(.028,.0,abs(ve-.5))*smoothstep(.55,.95,rs)*.35; vec3 sc=mix(vec3(.46,.41,.38),vec3(.44,.25,.21),smoothstep(.70,1.,rs)*.55+vein); float lim=smoothstep(ri+.045,ri-.035,rs)*step(0.,q.z); vec3 al=mix(sc,ir,lim); float cn=lim; Nc=normalize(uEyeR*normalize(mix(q,vec3(p*1.22,q.z),cn))); 
 float lid=smoothstep(1.02,.30,abs(q.y-.02)*1.55+.18*abs(q.x)); float ao=mix(.22,1.,lid)*mix(.50,1.,smoothstep(.62,.0,q.y-.02)); lights(vP,N); vec3 E=shE(N); vec3 R=reflect(-V,Nc); vec3 env=envSpec(boxR(vP,R),.04)*F_S(.028,sat(dot(Nc,V)))*1.2; vec3 c=al*(gD*ao+E*ao*.85)+(gS+env)*mix(.35,1.,lid); o=vec4(enc(c),vP.y); }`;
const LASF = `precision highp float; ${COMMON} uniform sampler2D tU; uniform float uFlip; uniform vec3 uC0; in vec3 vP,vN,vQ; in vec2 vUv; in float vAO; out vec4 o; void main(){ ${CLIP} float a=texture(tU,vUv).r; if(a<.04) discard; o=vec4(enc(uC0),1.)*sat(a*.62); }`;
const MOUF = HEAD + `uniform sampler2D tU; uniform float uOpen,uTong; vec3 N,V;
void shade(vec3 L,vec3 E,float v,float sz){ float x=dot(N,L); gD+=E/PI*sat((x+.3)/1.69)*v; float NoL=sat(x); if(NoL>0.){ vec3 H=normalize(L+V); gS+=E*D_GGX(.006,sat(dot(N,H)))*.25*F_S(.04,sat(dot(V,H)))*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); N=normalize(vN); vec3 al=mix(texture(tU,vUv).rgb,vec3(.42,.13,.11),uTong); lights(vP,N); float k=.16+.5*uOpen; o=vec4(enc((al*(gD+shE(N))+gS*.5)*k),vP.y); }`;
// 그림자: 등에서의 거리(w)를 빨강에 기록
const SHF = `precision highp float; in float vW; out vec4 o; void main(){ o=vec4(vW); }`;
export const SHV = { sk: `${SKIN_GLSL} out float vW; void main(){ vec3 p=mix(uLo,uHi,position); vec4 a,b,c; skinRows(a,b,c); vec4 h=vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(dot(a,h),dot(b,h),dot(c,h),1.); vW=gl_Position.w>1.0001||gl_Position.w<.9999?gl_Position.w:gl_Position.z*.5+.5; }`, wo: `out float vW; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); vW=gl_Position.w>1.0001||gl_Position.w<.9999?gl_Position.w:gl_Position.z*.5+.5; }`, mo: `out float vW; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); vW=gl_Position.w>1.0001||gl_Position.w<.9999?gl_Position.w:gl_Position.z*.5+.5; }` };
const col = h => new T.Vector3().setFromColor(new T.Color(h)); const lin = h => { const c = new T.Color(); c.setStyle(h, T.SRGBColorSpace); return new T.Vector3(c.r, c.g, c.b); };
const GRADE = { shooter: [.83, .79, .75, 1.02], dribbler: [.82, .90, .96, .70], dunker: [.98, 1.05, 1.12, .62], blocker: [.88, .92, .94, .82] };
const TONE = { shooter: [.647, .384, .273], dribbler: [.462, .199, .086], dunker: [.127, .0354, .0123], blocker: [.535, .292, .209] }, IRIS = { shooter: [.060, .030, .014], dribbler: [.085, .040, .016], dunker: [.040, .018, .009], blocker: [.105, .165, .205] };
export class CharTex {      // 모든 선수가 함께 쓰는 텍스처
  static async load(g, base) { const c = base + 'ctex/', [micro, pebble, knit, w0, w1, w2, w3, bn, lash, teeth, shoe, shoeN, strand] = await Promise.all(['micro', 'pebble', 'knit', 'wr_stand', 'wr_crouch', 'wr_reach', 'wr_drive', 'body_n', 'lash', 'teeth', 'shoe', 'shoe_n', 'strand'].map(n => g.tex(`${c}${n}.webp`, n === 'teeth'))); return { base, micro, pebble, knit, w: [w0, w1, w2, w3], bn, lash, teeth, shoe, shoeN, strand }; }
  static async who(g, base, id) { const c = `${base}ctex/${id}_`; const [hair, h, b, hn, u] = await Promise.all([fetch(`${base}char/${id}_hair.png`).then(r => r.arrayBuffer()).then(readPack), g.tex(c + 'h.webp', true, true), g.tex(c + 'b.webp', true), g.tex(c + 'hn.webp', false, true), g.tex(c + 'u.webp', false, true)]); return { hair, h, b, hn, u }; }
}
export class PlayerView {
  constructor(g, st, p, pk, ct, wt, o = {}) {
    this.g = g; this.st = st; this.p = p; this.cm = new CharMesh(pk, p.rig || p.an.rig, g.q !== 'low'); this.rig = this.cm.rig; this.slot = o.slot || 0; const id = this.id = pk.meta.who, cm = this.cm; this.objs = []; const S = this.S = { uSH: { value: Array.from({ length: 9 }, () => new T.Vector3()) }, uBones: { value: cm.boneTex }, uSweat: { value: 0 } }; this.sh = new Float32Array(27); this.C = o.col || p.ch?.col || ['#ffffff', '#1d2b52', '#e0602a'];
    const [c0, c1, c2] = this.C.map(lin), tone = new T.Vector3(...TONE[id]), det = g.q === 'low' ? 0 : 1, rng = q => ({ uLo: { value: new T.Vector3(...cm.parts[q].userData.lo) }, uHi: { value: new T.Vector3(...cm.parts[q].userData.hi) } });
    const mk = (geo, vs, fs, uni, opt = {}, sh = null, ord = 0) => { const { move, noRefl, ...mo } = opt, m = g.mat(vs, fs, { ...S, ...uni }, mo), r = noRefl ? null : g.mat(vs, fs, { ...S, ...uni }, { ...mo, defines: { ...(mo.defines || {}), REFL: 1 } }); const me = new T.Mesh(geo, m); g.add(me, { main: m, refl: r, shadow: sh ? g.mat(sh, SHF, { ...S, ...uni }, { side: T.DoubleSide }) : null }, { order: ord, move }); this.objs.push(me); return me; }; this.mk = mk;
    const own = this.own = { uSkip: { value: this.slot * 14 + 3 } };
    // 낮은 해가 바로 드는 공원에서는 밝은 피부가 하얗게 뜨지 않게 조금 누른다
    const gr = new T.Vector4(...GRADE[id].map((v, i) => v * lerp(1, st.def.skin?.[i] ?? 1, sat(TONE[id][0] * 2.2))));
    const sk = (q, tA, tN, hd) => mk(cm.parts[q], VSK, SKINF, { ...rng(q), tA: { value: tA }, tN: { value: tN }, tM: { value: ct.micro }, uNk: { value: hd ? 1.15 : .75 }, uM: { value: hd ? .55 : 2.3 }, uHead: { value: hd }, uDet: { value: det * .55 }, uTone: { value: tone }, uGr: { value: gr }, uHC: { value: new T.Vector4(...HAIR[id].c, hd ? HAIR[id].dark : 0) }, ...(hd ? own : {}) }, {}, SHV.sk, -3);
    sk('body', wt.b, ct.bn, 0); this.head = sk('head', wt.h, wt.hn, 1); const sc = o.shoe || (lum(c0) > .4 ? ['#f4f3f0', this.C[1], this.C[2]] : ['#f1f0ec', this.C[0], this.C[2]]); mk(cm.parts.shoe, VSK, SHOF, { ...rng('shoe'), tU: { value: ct.shoe }, tN: { value: ct.shoeN }, uC0: { value: lin(sc[0]) }, uC1: { value: lin(sc[1]) }, uC2: { value: lin(sc[2]) }, uC3: { value: lin(o.sock || '#eceae4') }, uDet: { value: det } }, {}, SHV.sk, -3);
    this.wr = {}; for (const k of 'js') { this.wr[k] = { value: new T.Vector4(1, 0, 0, 0) }; mk(cm.cloth[k].g, VWO, CLOF, { uZb: { value: k === 'j' ? .014 : .009 }, tU: { value: wt.u }, tK: { value: ct.knit }, tW0: { value: ct.w[0] }, tW1: { value: ct.w[1] }, tW2: { value: ct.w[2] }, tW3: { value: ct.w[3] }, uWr: this.wr[k], uC0: { value: c0 }, uC1: { value: c1 }, uC2: { value: c2 }, uDet: { value: det }, uSh: { value: k === 's' ? 1 : 0 } }, { side: T.DoubleSide }, SHV.wo, -4); }
    const n0 = this.objs.length;
    // 눈알
    const eg = eyeGeo(); this.eyes = pk.meta.eye.c.map((c, i) => { const R = { value: new T.Matrix3() }, e = mk(eg, VMO, EYEF, { uIris: { value: new T.Vector3(...IRIS[id]) }, uEyeR: R, uPup: { value: .4 }, uLid: { value: 0 }, ...own }, { move: true }, null, -2); e.matrixAutoUpdate = false; return { e, c: new T.Vector3(...c), R }; }); this.eyeR = pk.meta.eye.r * .985; this.gaze = new T.Vector3(0, 1.6, 10); this.look = true; this.gq = new T.Quaternion();
    const jaw = { value: 0 }; this.jaw = jaw; for (const q of ['teeth', 'tongue']) mk(cm.parts[q], VSK, MOUF, { ...rng(q), tU: { value: ct.teeth }, uOpen: jaw, uTong: { value: q === 'tongue' ? 1 : 0 }, ...own }, { noRefl: true, side: T.DoubleSide }, null, -2);
    mk(cm.parts.lash, VSK, LASF, { ...rng('lash'), tU: { value: ct.lash }, uC0: { value: new T.Vector3(.004, .003, .003) } }, { noRefl: true, side: T.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, null, 12); this.hair = o.noHair ? null : new Hair(this, ct, wt); this.headObjs = [this.head, ...this.objs.slice(n0)]; this.blinkT = 1 + Math.random() * 3; this.blink = 0; this.age = 0; this.cloth = o.noCloth ? null : new Cloth(this, g.q);
  }
  dispose(keep) { this.noHead(false); for (const o of this.objs) { this.g.remove(o); o.geometry.dispose(); if (!keep) for (const m of Object.values(o.userData.m)) if (m) m.dispose(); } this.cm.boneTex.dispose(); }
  // 1인칭: 내 머리는 본 화면에서만 빼고 그림자와 반사에는 남긴다
  noHead(b) { if (this._nh === b) return; this._nh = b; for (const o of this.headObjs) { const m = o.userData.m; if (b) { m._main = m.main; m.main = null; } else if (m._main) { m.main = m._main; m._main = null; } } const B = this.cm.parts.body; B.setDrawRange(0, b ? B.userData.nBody : Infinity); }
  show(v) { for (const o of this.objs) o.userData.off = !v; }
  bone(n) { return this.rig.ix[n]; }
  update(dt) {
    const g = this.g, st = this.st, cm = this.cm, rig = this.rig; this.age += dt; cm.updateBones(); if (this.cloth) this.cloth.step(dt); else for (const k of 'js') { const c = cm.clothTargets(k); cm.clothWrite(k, c.X); } this.face(dt); cm.updateFace(); this.light(); if (this.hair) this.hair.update(dt);
  }
  // 주변광 + 멀리 있는 천장등을 구면조화에 담는다
  light() { const h = this.rig.bp(this.rig.ix.spine02, this._c || (this._c = [0, 0, 0])), s = this.sh; this.st.shAt(h[0], h[1], h[2], s); const F = this.st.def.fill || 1; for (let k = 0; k < 27; k++) s[k] *= F; const R = this.st.rank; if (R) for (let i = 8; i < R.length; i++) { const l = R[i].l, x = l[0] - h[0], y = l[1] - h[1], z = l[2] - h[2], d2 = x * x + y * y + z * z, d = Math.sqrt(d2), e = 51.4 * y / d / d2 / Math.PI; addDir(s, x / d, y / d, z / d, e, e * .93, e * .84); } const v = this.S.uSH.value; for (let k = 0; k < 9; k++) v[k].set(s[k * 3], s[k * 3 + 1], s[k * 3 + 2]); }
  face(dt) {
    const w = this.cm.w, p = this.p, ex = this.expr || {}; this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.4 + Math.random() * 4; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 7); const b = this.blink > .5 ? (1 - this.blink) * 2 : this.blink * 2; w.blink = clamp(.13 + (ex.blink || 0) + b * .9, 0, 1); for (const k of ['jaw', 'smile', 'browDown', 'browUp', 'sneer', 'stretch', 'frown', 'press', 'squint', 'wide', 'puff']) w[k] += ((ex[k] || 0) - w[k]) * (1 - Math.exp(-dt * 9)); this.jaw.value = w.jaw;
    // 눈: 바라보는 곳
    const i = this.rig.ix.head, S = this.rig.skin, o = i * 12, m = this._m || (this._m = new T.Matrix4()), hr = this._hr || (this._hr = new T.Matrix4()); m.set(S[o], S[o + 1], S[o + 2], S[o + 3], S[o + 4], S[o + 5], S[o + 6], S[o + 7], S[o + 8], S[o + 9], S[o + 10], S[o + 11], 0, 0, 0, 1); hr.extractRotation(m); const hi = this._hi || (this._hi = new T.Matrix4()); hi.copy(hr).transpose(); const c = this._v || (this._v = new T.Vector3()), t = this._t || (this._t = new T.Vector3()), q = this._q || (this._q = new T.Quaternion()), f = this._f || (this._f = new T.Vector3());
    c.copy(this.eyes[0].c).add(this.eyes[1].c).multiplyScalar(.5).applyMatrix4(m); t.copy(this.gaze).sub(c).applyMatrix4(hi).normalize(); let yaw = Math.atan2(t.x, Math.max(t.z, .05)), pit = Math.asin(clamp(t.y, -1, 1)); yaw = clamp(yaw, -.55, .55); pit = clamp(pit, -.42, .36); f.set(-pit, yaw, 0); this.ey = this.ey || new T.Vector3(); this.ey.lerp(f, 1 - Math.exp(-dt * 22)); q.setFromEuler(new T.Euler(this.ey.x, this.ey.y, 0, 'YXZ'));
    for (const e of this.eyes) { const M = e.e.matrix; M.makeRotationFromQuaternion(q); M.premultiply(hr); c.copy(e.c).applyMatrix4(m); e.R.value.setFromMatrix4(M); M.scale(t.set(this.eyeR, this.eyeR, this.eyeR)); M.setPosition(c); e.e.matrixWorldNeedsUpdate = true; }
  }
}
const lum = v => v.x * .2126 + v.y * .7152 + v.z * .0722;
export function addDir(s, x, y, z, r, g, b) { const k = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; for (let i = 0; i < 9; i++) { const a = (i ? i < 4 ? 2.0944 : .7854 : 3.14159) * k[i]; s[i * 3] += a * r; s[i * 3 + 1] += a * g; s[i * 3 + 2] += a * b; } }
let EG = null; function eyeGeo() { if (EG) return EG; const g = EG = new T.SphereGeometry(1, 40, 28); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = Math.hypot(p.getX(i), p.getY(i)); if (z > 0 && r < .56) { const k = 1 + .075 * (1 - (r / .56) ** 2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z * k); } } return g; }
export { VWO, VMO, SHF, HEAD as FHEAD, CLIP, lin };

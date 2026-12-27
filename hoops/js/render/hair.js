// 머리카락: 두피에서 층층이 띄운 껍질(짧은 머리·수염)과 리본 다발(긴 윗머리)
import { T } from './gfx.js'; import { COMMON, LIGHT, ENV } from './glsl.js'; import { SKIN_GLSL } from './charmesh.js';
const OUT = `out vec3 vP,vN,vT; out vec2 vUv; out float vAO,vH,vD,vS;`, IN = `in vec3 vP,vN,vT; in vec2 vUv; in float vAO,vH,vD,vS;`;
const VSH = `#define VS\n${COMMON}${LIGHT}${SKIN_GLSL} in float hl,hd,hb; in vec4 hf; uniform float uN; ${OUT}\n#ifdef BAND\nuniform vec4 uBd; out float vBd;\n#endif\nvoid main(){ float h=(float(gl_InstanceID)+.6)/uN; vec3 p=mix(uLo,uHi,position); float len=hl*.03;\n#ifdef BAND\n vBd=dot(p-vec3(0.,uBd.x,0.),normalize(vec3(0.,1.,-uBd.y)))/uBd.z; len*=smoothstep(.85,1.75,abs(vBd))*.85+.15;\n#endif\n vec3 f=hf.xyz; p+=normal*(len*h*(1.-.45*dot(f,f)*h)+.0004)+f*len*h*h*1.15; vec4 a,b,c; skinRows(a,b,c); vec4 q=vec4(p,1.); vP=vec3(dot(a,q),dot(b,q),dot(c,q)); vec3 t=normal+f*h*2.3; vN=normalize(vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal))); vT=normalize(vec3(dot(a.xyz,t),dot(b.xyz,t),dot(c.xyz,t))); vUv=vec2(uv.x,1.-uv.y); vH=h; vD=hd; vS=hb; vAO=capOcc(vP+vN*.012,vN); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const VRB = `#define VS\n${COMMON}${LIGHT} uniform highp sampler2D uBones; uniform vec3 uLo,uHi,uSway; uniform int uHB; in vec4 tg; in float rs,rh; ${OUT} void main(){ vec3 p=mix(uLo,uHi,position)+uSway*uv.y*uv.y; int k=uHB*3; vec4 a=texelFetch(uBones,ivec2(k,0),0),b=texelFetch(uBones,ivec2(k+1,0),0),c=texelFetch(uBones,ivec2(k+2,0),0); vec4 q=vec4(p,1.); vP=vec3(dot(a,q),dot(b,q),dot(c,q)); vN=normalize(vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal))); vT=normalize(vec3(dot(a.xyz,tg.xyz),dot(b.xyz,tg.xyz),dot(c.xyz,tg.xyz))); vUv=uv; vH=rh; vD=1.; vS=rs*1.5; vAO=capOcc(vP+vN*.012,vN); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const HEAD = `precision highp float; ${COMMON}${LIGHT}${ENV} uniform float uFlip,uTime; uniform vec3 uC; ${IN} out vec4 o; vec3 gD,gS,Tn,N,V,al; float sh;
void shade(vec3 L,vec3 E,float v,float sz){ float tl=dot(Tn,L),nl=dot(N,L); float d=sqrt(max(1.-tl*tl,0.))*sat(nl*.55+.45); d*=d*.75+.25; vec3 H=normalize(L+V); float th=dot(Tn,H),s1=dot(normalize(Tn+N*.10),H),s2=dot(normalize(Tn-N*.14),H); float w=sat(nl*2.+.4); float a=pow(max(1.-s1*s1,0.),70.)*.050,b=pow(max(1.-s2*s2,0.),18.); gD+=E/PI*d*v; gS+=E*(a+b*al*.55)*w*v*.32*sh; }`;
import { LOOP } from './players.js';
const END = `float ao=vAO*mix(.30,1.,vH); lights(vP,normalize(vN)); vec3 E=shE(normalize(N+vec3(0,.3,0))); float rim=pow(1.-sat(dot(N,V)),3.); vec3 c=al*(gD*mix(.45,1.,vH)*2.2+E*ao*1.8)+gS*mix(.3,1.,vH)+envSpec(boxR(vP,reflect(-V,N)),.55)*(.010+.030*rim)*ao*sh;`;
const FSHF = () => HEAD + LOOP + `uniform float uCurl,uFq; uniform vec2 uJit;
#ifdef BAND
in float vBd;
#endif
void main(){ if(uFlip<0.&&vP.y<0.) discard;
#ifdef BAND
 if(abs(vBd)<.99) discard;
#endif
 V=normalize(cameraPosition-vP); vec2 g=vUv*uFq*mix(1.,1.35,vS),ce=floor(g); vec2 k=hash22(ce+1.3); float cl=vnoise(g*.23)*.65+vnoise(g*.09+9.)*.35; float ht=mix(.50,1.06,hash12(ce+7.7))*mix(.40,1.,sat(vD*1.6-.1))*mix(1.,.62+.62*cl,uCurl*(1.-vS)); float cu=uCurl*(1.-vS); vec2 o2=(k-.5)*.55+cu*vec2(cos(vH*8.+k.x*6.28),sin(vH*8.+k.y*6.28))*.30; float d=length(fract(g)-.5-o2); float r=mix(.44,.12,sat(vH/ht)); r*=step(vH,ht); float fw=max(length(dFdx(g)),length(dFdy(g))); float ex=step(hash12(ce+3.1),vD*1.25); float a=sat((r-d)/max(fw*.8,.10)+.5)*ex; float av=sat(vD*1.15)*pow(1.-vH*.97,.8+vH*1.6)*sat(1.15-.25*vH-pow(1.-abs(dot(normalize(vN),V)),4.)*vH*1.3); a=mix(a,av,smoothstep(.55,1.5,fw)); 
#ifdef A2C
 if(a<.06) discard;
#else
 if(a<.35+.3*ign(gl_FragCoord.xy)) discard;
#endif
 al=uC*mix(.70,1.40,k.x)*(1.+.25*vS)*mix(1.,.55+.95*cl,uCurl); sh=mix(1.,.45,uCurl); N=normalize(vN+vec3(k-.5,k.x-k.y)*.35); Tn=normalize(vT+vec3(k.x-.5,k.y-.5,.5-k.x)*mix(.35,1.1,cu)); ${END} o=vec4(enc(c),1.);
#ifdef A2C
 o.a=a;
#endif
#ifdef REFL
 o.a=vP.y;
#endif
}`;
const FRB = () => HEAD + LOOP + `uniform sampler2D tU; void main(){ if(uFlip<0.&&vP.y<0.) discard; V=normalize(cameraPosition-vP); vec4 s=texture(tU,vec2(vUv.x,1.-vUv.y)); float lod=textureQueryLodX(vUv); float a=s.r*mix(1.,1.5,sat(lod*.4)); a=sat((a-.42)/max(fwidth(a),.22)+.5);
#ifdef A2C
 if(a<.05) discard;
#else
 if(a<.3+.4*ign(gl_FragCoord.xy)) discard;
#endif
 al=uC*(.6+.7*s.g)*vS; sh=.8+.5*s.g; N=normalize(vN); if(dot(N,V)<-.25) N=normalize(N+V*.5); Tn=normalize(vT); ${END} o=vec4(enc(c),1.);
#ifdef A2C
 o.a=a;
#endif
#ifdef REFL
 o.a=vP.y;
#endif
}`.replace('float lod=textureQueryLodX(vUv);', 'vec2 dx=dFdx(vUv*vec2(512.,256.)),dy=dFdy(vUv*vec2(512.,256.)); float lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.));');
const SVS = `${SKIN_GLSL} in float hl,hd; in vec4 hf; out float vW,vD; void main(){ vec3 p=mix(uLo,uHi,position); float len=hl*.03; p+=normal*len*.72+hf.xyz*len*.4; vec4 a,b,c; skinRows(a,b,c); vec4 h=vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(dot(a,h),dot(b,h),dot(c,h),1.); vW=gl_Position.w>1.0001||gl_Position.w<.9999?gl_Position.w:gl_Position.z*.5+.5; vD=hd; }`, SFS = `precision highp float; in float vW,vD; out vec4 o; void main(){ if(vD<.4) discard; o=vec4(vW); }`;
export const HAIR = { shooter: { c: [.017, .0125, .0098], n: [5, 8, 12], curl: 0, fq: 470, dark: .92 }, dribbler: { c: [.024, .0165, .012], n: [5, 9, 14], curl: .9, fq: 400, dark: .55 }, dunker: { c: [.019, .0145, .012], n: [6, 11, 18], curl: 1, fq: 360, dark: .35 }, blocker: { c: [.046, .029, .019], n: [3, 5, 7], curl: .1, fq: 560, dark: .74 } };
export class Hair {
  constructor(v, ct, wt) {
    const pk = wt.hair, g = v.g, a = pk.a, H = HAIR[v.id], hg = v.cm.parts.head, q = ['low', 'mid', 'high'].indexOf(g.q); this.v = v; const nl = H.n[Math.max(q, 0)], A = g.Q.msaa > 0; const at = (k, n) => new T.BufferAttribute(a[k], n, true); hg.setAttribute('hd', at('d', 1));
    const ge = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'uv', 'si', 'sw']) ge.setAttribute(k, hg.attributes[k]); ge.setAttribute('hl', at('l', 1)); ge.setAttribute('hd', hg.attributes.hd); ge.setAttribute('hf', at('f', 4)); ge.setAttribute('hb', at('b', 1)); ge.setIndex(new T.BufferAttribute(a.i, 1)); ge.instanceCount = nl;
    const bd = v.gear && v.gear.head, BD = bd ? { BAND: 1 } : {}, S = v.S, U = { ...S, ...v.own, ...(bd || {}), uLo: { value: new T.Vector3(0, 0, 0) }, uHi: { value: new T.Vector3(1, 1, 1) }, uC: { value: new T.Vector3(...H.c) }, uN: { value: nl }, uCurl: { value: H.curl }, uFq: { value: H.fq } }; const mk = (geo, vs, fs, sh, o = {}) => { const m = g.mat(vs, fs, U, { defines: A ? { A2C: 1, ...BD } : BD, side: T.DoubleSide, ...o }); m.alphaToCoverage = A; const me = new T.Mesh(geo, m); g.add(me, { main: m, refl: g.mat(vs, fs, U, { defines: { REFL: 1, ...BD }, side: T.DoubleSide, ...o }), shadow: sh }, { order: -2 }); v.objs.push(me); return me; };
    mk(ge, VSH, FSHF(), null, { side: T.FrontSide ?? 0 }); const sg = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'si', 'sw', 'hl', 'hd', 'hf']) sg.setAttribute(k, ge.attributes[k]); sg.setIndex(ge.index); const sm = new T.Mesh(sg, g.mat(SVS, SFS, U, { side: T.DoubleSide })); g.add(sm, { main: null, refl: null, shadow: sm.material }, {}); v.objs.push(sm);
    if (a['r.p']) { const r = new T.BufferGeometry(), i = pk.info['r.p']; r.setAttribute('position', at('r.p', 3)); r.setAttribute('normal', at('r.n', 4)); r.setAttribute('uv', at('r.uv', 2)); r.setAttribute('tg', at('r.t', 4)); r.setAttribute('rs', at('r.s', 1)); r.setAttribute('rh', at('r.h', 1)); r.setIndex(new T.BufferAttribute(a['r.i'], 1)); this.sway = { value: new T.Vector3() }; Object.assign(U, { uSway: this.sway, tU: { value: ct.strand }, uHB: { value: v.rig.ix.head } }); const u2 = { uLo: { value: new T.Vector3(...i.lo) }, uHi: { value: new T.Vector3(...i.hi) } }, m = g.mat(VRB, FRB(), { ...U, ...u2 }, { defines: A ? { A2C: 1 } : {}, side: T.DoubleSide }); m.alphaToCoverage = A; const me = new T.Mesh(r, m); g.add(me, { main: m, refl: g.mat(VRB, FRB(), { ...U, ...u2 }, { defines: { REFL: 1 }, side: T.DoubleSide }), shadow: g.mat(`uniform highp sampler2D uBones; uniform vec3 uLo,uHi; uniform int uHB; out float vW,vD; void main(){ vec3 p=mix(uLo,uHi,position); int k=uHB*3; vec4 a=texelFetch(uBones,ivec2(k,0),0),b=texelFetch(uBones,ivec2(k+1,0),0),c=texelFetch(uBones,ivec2(k+2,0),0),q=vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(dot(a,q),dot(b,q),dot(c,q),1.); vW=gl_Position.w>1.0001||gl_Position.w<.9999?gl_Position.w:gl_Position.z*.5+.5; vD=1.; }`, SFS, { ...U, ...u2 }, { side: T.DoubleSide }) }, { order: -2 }); v.objs.push(me); this.hp = null; this.hv = [0, 0, 0]; this.sw = [0, 0, 0]; this.sv = [0, 0, 0]; }
  }
  // 머리의 가속에 따라 윗머리가 뒤늦게 따라온다
  update(dt) {
    if (!this.sway || dt <= 0) return; const r = this.v.rig, i = r.ix.head, p = r.bp(i), S = r.skin, o = i * 12; if (!this.hp) { this.hp = p; return; } for (let c = 0; c < 3; c++) { const nv = (p[c] - this.hp[c]) / dt, ac = Math.max(-40, Math.min(40, (nv - this.hv[c]) / dt)); this.hv[c] = nv; this.sv[c] += (-ac * .55 - this.sw[c] * 520 - this.sv[c] * 17) * dt; this.sw[c] = Math.max(-.02, Math.min(.02, this.sw[c] + this.sv[c] * dt)); } this.hp = p; const w = this.sw; this.sway.value.set(S[o] * w[0] + S[o + 4] * w[1] + S[o + 8] * w[2], S[o + 1] * w[0] + S[o + 5] * w[1] + S[o + 9] * w[2], S[o + 2] * w[0] + S[o + 6] * w[1] + S[o + 10] * w[2]);
  }
}

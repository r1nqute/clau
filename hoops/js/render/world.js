// 경기 장면: 선수 둘, 공, 그물을 맵 위에 올리고 매 프레임 조명·그림자 초점을 맞춘다
import { T } from './gfx.js'; import { PlayerView, CharTex, VMO, FHEAD, CLIP, LOOP, SHF, SHV } from './players.js'; import { Net } from './net.js'; import { readPack } from '../core/pack.js'; import { COMMON, LIGHT } from './glsl.js'; import { clamp, lerp } from '../core/math.js';
const BR = .1195, tmp = new T.Vector3();
const BALF = FHEAD + `uniform sampler2D tP,tL;
#ifdef RACK
 flat in mat3 vRot;
 #define uRot vRot
#else
 uniform mat3 uRot;
#endif
 uniform vec3 uCol; uniform float uDet,uWear; vec3 N,V; float rg;
void shade(vec3 L,vec3 E,float v,float sz){ float x=dot(N,L); gD+=E/PI*sat((x+.05)/1.1025)*v; float NoL=sat(x); if(NoL>0.){ vec3 H=normalize(L+V); float NoH=sat(dot(N,H)),NoV=sat(dot(N,V))+1e-4,a=rg*rg+sz*.5; gS+=E*D_GGX(a*a,NoH)*V_Smith(a,NoV,NoL)*F_S(.045,sat(dot(V,H)))*NoL*v; } }
${LOOP}
void main(){ ${CLIP} V=normalize(cameraPosition-vP); vec3 n=normalize(vQ),Ng=normalize(vN); vec3 a=abs(n); float s1=a.x,s2=a.y; float f=a.x-(.40+.75*n.y*n.y); vec3 gf=vec3(1.,-1.5*a.y,0.); gf-=n*dot(gf,vec3(a.x,a.y,a.z)); float s3=abs(f)/max(length(gf),.3); float sm=min(min(s1,s2),s3); float w=.0245,fw=length(fwidth(n))*.6; float seam=1.-smoothstep(w-fw*.5,w+fw+.004,sm); float lip=smoothstep(w+.022,w+.002,sm)*(1.-seam);
 // 돌기: 세 방향 투영을 섞는다
 vec3 bw=pow(a,vec3(6.)); bw/=bw.x+bw.y+bw.z; float k=.1195/.060; vec4 px=texture(tP,n.zy*k+.13),py=texture(tP,n.xz*k+.57),pz=texture(tP,n.xy*k); vec3 sl=vec3(0.); sl+=bw.x*vec3(0.,1.-2.*px.g,1.-2.*px.r)*vec3(0.,-1.,1.); sl+=bw.y*vec3(1.-2.*py.r,0.,-(1.-2.*py.g)); sl+=bw.z*vec3(1.-2.*pz.r,-(1.-2.*pz.g),0.); float hb=bw.x*px.b+bw.y*py.b+bw.z*pz.b;
 float sd=1.-seam; vec3 no=n+sl*.75*uDet*sd; if(seam>.0||lip>.0){ vec3 gd=s1<=min(s2,s3)?vec3(sign(n.x),0,0):s2<=s3?vec3(0,sign(n.y),0):gf*sign(n)*sign(f); gd=normalize(gd-n*dot(gd,n)); no-=gd*lip*.55; no-=gd*seam*.35*smoothstep(0.,w,sm); }
 N=normalize(uRot*normalize(no)); vec3 al=uCol*mix(.80,1.10,hb)*(.92+.16*fbm(n.xy*5.+n.z*3.)); al=mix(al,al*vec3(.72,.66,.62),uWear*smoothstep(.45,.75,fbm(n.zx*3.+n.y*2.))); float tx=0.; if(a.z>.5){ vec2 u=vec2(n.x*sign(n.z),n.y); vec2 t=(u-vec2(.02,.17))/vec2(.62,.31); vec2 t2=(u-vec2(-.36,-.40))/vec2(.40,.20)+.0; if(all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))) tx=texture(tL,vec2(t.x,t.y)).r; } al=mix(al,vec3(.035,.028,.024),tx*.88*(.8+.2*hb)); al=mix(al,vec3(.018,.016,.016),seam); rg=mix(.50,.40,hb); rg=mix(rg,.55,seam); float ao=mix(1.,.72+.28*hb,uDet)*(1.-seam*.4)*(1.-lip*.18);
 lights(vP,Ng); vec3 E=shE(N)*vAO*ao; float NoV=sat(dot(N,V))+1e-4; vec2 ab=envBRDF(rg,NoV); vec3 env=envSpec(boxR(vP,reflect(-V,N)),rg)*(.045*ab.x+ab.y)*ao*vAO; o=vec4(enc(al*(gD*ao+E)+gS*ao+env),vP.y); }`;
// 거치대에 놓인 공: 인스턴스마다 자리와 돌아간 각이 다르다
const RKV = `#define VS
${COMMON}${LIGHT} out vec3 vP,vN,vQ; out vec2 vUv; out float vAO; flat out mat3 vRot; in vec3 ic; in vec4 iq; void main(){ vec4 q=iq; mat3 R=mat3(1.-2.*(q.y*q.y+q.z*q.z),2.*(q.x*q.y+q.z*q.w),2.*(q.x*q.z-q.y*q.w),2.*(q.x*q.y-q.z*q.w),1.-2.*(q.x*q.x+q.z*q.z),2.*(q.y*q.z+q.x*q.w),2.*(q.x*q.z+q.y*q.w),2.*(q.y*q.z-q.x*q.w),1.-2.*(q.x*q.x+q.y*q.y)); vN=R*position; vP=ic+vN*.1195; vQ=position; vUv=uv; vRot=R; vAO=mix(.42,1.,smoothstep(-1.,.55,vN.y)); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export class World {
  constructor(g, st, base) { this.g = g; this.st = st; this.base = base; this.packs = {}; this.wt = {}; this.V = []; this.focus = [0, 1, 6]; }
  async init(prog = () => { }) { this.ct = await CharTex.load(this.g, this.base); this.ballL = await this.g.tex(`${this.base}ctex/ball.webp`, false, true); this.mkRack(); this.net = new Net(this.g, this.st, { far: this.st.def.far !== false, chain: this.st.def.chain }); this.mkBall(); prog(1); }
  async char(id) { const [p, w] = await Promise.all([this.packs[id] || fetch(`${this.base}char/${id}.png`).then(r => r.arrayBuffer()).then(readPack), this.wt[id] || CharTex.who(this.g, this.base, id)]); this.packs[id] = p; this.wt[id] = w; return p.meta; }
  mkBall() { const g = this.g, U = { uSH: { value: Array.from({ length: 9 }, () => new T.Vector3()) }, tP: { value: this.ct.pebble }, tL: { value: this.ballL }, uRot: { value: new T.Matrix3() }, uCol: { value: new T.Vector3(...(this.st.def.ball || [.52, .185, .055])) }, uDet: { value: g.q === 'low' ? .5 : 1 }, uWear: { value: this.st.def.wear ?? .35 } }, ge = new T.SphereGeometry(1, g.q === 'low' ? 32 : 56, g.q === 'low' ? 20 : 36), m = g.mat(VMO, BALF, U); this.ballU = U; this.ball = new T.Mesh(ge, m); g.add(this.ball, { main: m, refl: g.mat(VMO, BALF, U, { defines: { REFL: 1 } }), shadow: g.mat(SHV.mo, SHF, {}, { side: T.DoubleSide }) }, { order: -1, move: true }); this.ball.scale.setScalar(BR); this.bsh = new Float32Array(27); }
  mkRack() {
    const L = this.st.M.meta.balls; if (!L || !L.length) return; const g = this.g, b = new T.SphereGeometry(1, g.q === 'low' ? 20 : 32, g.q === 'low' ? 13 : 20), e = new T.InstancedBufferGeometry(); e.setIndex(b.index); for (const k of ['position', 'uv']) e.setAttribute(k, b.attributes[k]); const c = [], q = [], h = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; L.forEach((p, i) => { c.push(p[0], p[1], p[2]); const Q = new T.Quaternion().setFromEuler(new T.Euler(h(i) * 6.28, h(i + 40) * 6.28, h(i + 80) * 6.28)); q.push(Q.x, Q.y, Q.z, Q.w); }); e.setAttribute('ic', new T.InstancedBufferAttribute(new Float32Array(c), 3)); e.setAttribute('iq', new T.InstancedBufferAttribute(new Float32Array(q), 4)); e.instanceCount = L.length;
    const U = this.rackU = { uSH: { value: Array.from({ length: 9 }, () => new T.Vector3()) }, tP: { value: this.ct.pebble }, tL: { value: this.ballL }, uCol: { value: new T.Vector3(...(this.st.def.ball || [.52, .185, .055])).multiplyScalar(.9) }, uDet: { value: g.q === 'low' ? 0 : .6 }, uWear: { value: .8 } }, D = { RACK: 1 }; this.rackP = L[Math.floor(L.length / 2)]; g.add(new T.Mesh(e, g.mat(RKV, BALF, U, { defines: D })), { main: g.mat(RKV, BALF, U, { defines: D }), refl: g.mat(RKV, BALF, U, { defines: { ...D, REFL: 1 } }) }, { order: 0 });
  }
  // 어느 자리의 주변광(먼 천장등 포함)을 재질에 넣는다
  lightAt(p, U) { const b = this.bsh, s = this.st.shAt(p[0], p[1], p[2], b), R = this.st.rank; if (R) for (let i = 8; i < R.length; i++) { const l = R[i].l, x = l[0] - p[0], y = l[1] - p[1], z = l[2] - p[2], d2 = x * x + y * y + z * z, d = Math.sqrt(d2), k = 51.4 * y / d / d2 / Math.PI; ADD(s, x / d, y / d, z / d, k, k * .93, k * .84); } U.uSH.value.forEach((v, k) => v.set(s[k * 3], s[k * 3 + 1], s[k * 3 + 2])); }
  // 새 선수를 만든 뒤에 옛 것을 치운다. 처음 만든 재질은 남겨 두어 셰이더를 다시 번역하지 않는다
  bind(match, cols = []) { const old = this.V; this.m = match; this.V = match.P.map((p, i) => new PlayerView(this.g, this.st, p, this.packs[p.ch.id], this.ct, this.wt[p.ch.id], { slot: i, col: cols[i] })); old.forEach(v => v.dispose(v.keep)); if (!this.kept) { this.kept = true; this.V.forEach(v => { v.keep = true; }); } }
  setBall(p, q, sq = 0) { const b = this.ball; b.position.set(...p); if (q) b.quaternion.set(...q); b.updateMatrix(); b.updateMatrixWorld(true); this.ballU.uRot.value.setFromMatrix4(b.matrixWorld); const e = this.ballU.uRot.value.elements; for (let i = 0; i < 9; i++) e[i] /= BR; this.lightAt(p, this.ballU); }
  // 몸통·팔다리를 캡슐로: 바닥과 서로에게 드리우는 부드러운 그늘
  caps() {
    const U = this.g.U, A = U.uCapA.value, B = U.uCapB.value; for (let i = 0; i < 2; i++) { const v = this.V[i]; if (!v || v.hidden) { U.uCast.value[i].set(0, -99, 0, 0); continue; } const r = v.rig, I = r.ix, P = n => r.bp(I[n]), k = v.p.ch ? v.p.ch.h / 200 : 1; let j = i * 14; const put = (a, b, R) => { A[j].set(a[0], a[1], a[2], R * k); B[j].set(b[0], b[1], b[2], 0); j++; }, mid = (a, b, t = .5) => a.map((x, c) => x + (b[c] - x) * t); const hl = P('upperleg01.L'), hr = P('upperleg01.R'), pc = mid(hl, hr), s3 = P('spine03'), s1 = P('spine01'), sl = P('upperarm01.L'), sr = P('upperarm01.R'), nk = P('neck03'), hd = P('head'); put(pc, s3, .135); put(s3, s1, .145); put(sl, sr, .070); put(hd, hd.map((x, c) => x + (x - nk[c]) * 2.2 + (c === 1 ? .03 : 0)), .098);
      for (const q of 'LR') { const h = P('upperleg01.' + q), n = P('lowerleg01.' + q), f = P('foot.' + q), t = P('toe1-1.' + q), a = P('upperarm01.' + q), e = P('lowerarm01.' + q), w = P('wrist.' + q); put(h, n, .078); put(n, f, .050); put([f[0] + (f[0] - t[0]) * .30, f[1] - .036 * k, f[2] + (f[2] - t[2]) * .30], [t[0] + (t[0] - f[0]) * .42, t[1] - .002, t[2] + (t[2] - f[2]) * .42], .046); put(a, e, .046); put(e, w, .036); } U.uCast.value[i].set(pc[0], pc[1], pc[2], 3.6); }
  }
  // src가 있으면(다시 보기) 경기 대신 기록된 공과 위치를 쓴다
  update(dt) {
    const m = this.m; if (!m) return; const S = this.src, b = S ? S.ball : m.ball, pos = S ? S.pos : m.P, bd = i => Math.hypot(b.p[0] - pos[i].x, b.p[2] - pos[i].z);
    this.V.forEach((v, i) => { if (!v.look) return; const o = this.V[1 - i], G = this.gazeAt; if (G) v.gaze.lerp(tmp.set(...G), 1 - Math.exp(-dt * 8)); else if ((S || !v.p.has) && o && !o.hidden && bd(i) > 1.2) v.gaze.lerp(tmp.set(b.p[0], b.p[1], b.p[2]), 1 - Math.exp(-dt * 10)); else if (o) { const h = o.rig.bp(o.rig.ix.head); v.gaze.lerp(tmp.set(h[0], h[1], h[2]), 1 - Math.exp(-dt * 6)); } }); this.caps();
    for (const v of this.V) if (!v.hidden) { if (v.cloth) { v.cloth.ball = b.p; v.cloth.wind = this.st.wind || v.cloth.wind; } v.update(dt); }
    this.setBall(b.p, b.q); if (this.rackU) this.lightAt(this.rackP, this.rackU); this.net.step(dt, b.p, -b.rimA); this.st.S.uDrop.value.x = -b.rimA; if (this.st.S.uClkM.value >= 0) this.st.time(); const a = pos[0], c = pos[1], f = this.focus, x = (a.x + c.x) / 2, z = (a.z + c.z) / 2; f[0] = x; f[1] = 1.15; f[2] = z; const r = clamp(Math.hypot(a.x - c.x, a.z - c.z) / 2 + 1.75, 2.3, 4.6); this.st.lampsFor(f, r); this.st.sunFor([f[0], 1.6, f[2]], Math.max(r + .6, 4)); if (this.st.tick) this.st.tick(dt, S ? null : m, this);
  }
}
import { addDir as ADD } from './players.js';

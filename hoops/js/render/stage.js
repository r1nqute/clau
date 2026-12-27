// 맵: 정적 형상(라이트맵/정점 조명), 코트 바닥, 유리 백보드, 천장등, 창문, 빛줄기, 전광판
import { T } from './gfx.js'; import { COMMON, LIGHT, ENV } from './glsl.js'; import { readPack } from '../core/pack.js'; import { clamp, lerp, sat } from '../core/math.js'; import { GYM } from './gymdef.js';
const v3 = a => new T.Vector3(...a);
const SVS = `in vec3 p; in vec4 nm; in vec2 uv0; 
#ifdef LM
in vec2 uv1; out vec2 vUv2;
#else
in vec4 c0; out vec4 vC;
#endif
uniform vec3 uLo,uHi,uDrop; uniform vec4 uUvR; out vec3 vP,vN; out vec2 vUv; flat out int vM;
void main(){ vec3 w=mix(uLo,uHi,p); vec3 n=nm.xyz;
#ifdef RIM
 float a=uDrop.x*smoothstep(1.2,1.6,w.z); w.y-=a*(w.z-1.2)/.4; w.z-=a*.1;
#endif
 vP=w; vN=n; vUv=mix(uUvR.xy,uUvR.zw,uv0); vM=int(nm.w*127.+.5);
#ifdef LM
 vUv2=uv1;
#else
 vC=c0;
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
// 정적 재질: 텍스처 배열 + 재질표
const SFS = `precision highp float; precision highp sampler2DArray; ${COMMON}${LIGHT}${ENV}
uniform sampler2DArray uTA,uTN; uniform sampler2D uMat; uniform float uTime,uFlip; in vec3 vP,vN; in vec2 vUv; flat in int vM; out vec4 o;
#ifdef LM
uniform sampler2D uLM; uniform vec3 uLMx; in vec2 vUv2;
#else
in vec4 vC;
#endif
#ifdef PARK
#define OCK 6.
#define DIRK .6
#ifdef LM
uniform sampler2D uLS;
#endif
#else
#define OCK 1.6
#define DIRK 1.05
uniform sampler2D uBan; uniform int uBanM,uClkM,uPadM; uniform ivec3 uWalM; uniform vec3 uClk;
// 콘크리트 블록 벽(40x20cm)에 두껍게 칠한 페인트: 오목한 줄눈, 블록마다 조금씩 다른 면, 공 자국
void cmu(vec3 Ng,inout vec3 N,inout vec3 al,inout float ro,inout float jo){ bool sx=abs(Ng.x)>.5; float u=sx?vP.z:vP.x; vec2 q=vec2(u/.4,vP.y/.2); q.x+=.5*mod(floor(q.y),2.); vec2 c=floor(q),f=fract(q); vec2 d=min(f,1.-f)*vec2(.4,.2); float fw=max(length(vec2(dFdx(u),dFdy(u))),length(vec2(dFdx(vP.y),dFdy(vP.y)))); const float J=.0058; float aa=max(fw*.75,.0009),k=min(1.,J*1.6/aa); vec2 m=(1.-smoothstep(vec2(J-aa),vec2(J+aa),d))*k; float jm=max(m.x,m.y); vec2 sl=(1.-smoothstep(J*.4,J*1.9,abs(d-J*.75)))*(1.-smoothstep(.0025,.011,fw)); vec2 t=sl*vec2(f.x<.5?-1.:1.,f.y<.5?-1.:1.)*.62; float id=hash12(c+3.1),i2=hash12(c.yx+11.7); t+=(vec2(id,i2)-.5)*.022; float pz=vnoise(vec2(u,vP.y)*310.)*.6+vnoise(vec2(u,vP.y)*140.)*.4,pn=1.-smoothstep(.0012,.006,fw); t+=(vec2(vnoise(vec2(u,vP.y)*230.+5.),vnoise(vec2(u,vP.y)*230.+71.))-.5)*.16*pn; vec3 T1=sx?vec3(0,0,1):vec3(1,0,0); N=normalize(N+T1*t.x+vec3(0,1,0)*t.y); al*=.965+.07*id; al*=1.-.07*smoothstep(.62,.9,pz)*pn; al*=1.-.30*jm; jo=1.-.34*jm; ro=clamp(ro+(i2-.5)*.07+jm*.12,.05,1.);
 // 아래쪽 벽에는 공과 신발이 스친 자국
 float y=vP.y; if(y<2.3){ float s1=smoothstep(.70,.90,vnoise(vec2(u*1.9,y*4.6)+3.))*smoothstep(.35,.7,vnoise(vec2(u*37.,y*31.))),s2=smoothstep(.80,.92,vnoise(vec2(u*5.+y*7.,y*2.2-u)*vec2(1.,6.))); al*=1.-(.17*s1+.12*s2)*smoothstep(2.0,.2,y); ro+=.06*s1; } }
// 벽시계: 글자판 그림 위에 시침·분침·초침
vec3 clk(vec2 q,vec3 al){ if(dot(q,q)>.99) discard; float aa=length(fwidth(q))*.6+.002; for(int i=0;i<3;i++){ float a=uClk[i],L=i==0?.50:i==1?.76:.82,w=i==0?.045:i==1?.030:.010; vec2 d=vec2(sin(a),cos(a)); float t=dot(q,d),c=abs(q.x*d.y-q.y*d.x),e=max(c-w*(1.-.35*sat(t/L)),max(t-L,-.16-t)); al=mix(al,i==2?vec3(.42,.03,.02):vec3(.015),1.-smoothstep(-aa,aa,e)); } return mix(al,vec3(.02),1.-smoothstep(.05-aa,.05+aa,length(q))); }
#endif
void main(){ if(uFlip<0.&&vP.y<.002) discard; vec4 m0=texelFetch(uMat,ivec2(0,vM),0),m1=texelFetch(uMat,ivec2(1,vM),0),m2=texelFetch(uMat,ivec2(2,vM),0); vec3 V=normalize(cameraPosition-vP),N=normalize(vN); vec2 uv=vUv*m1.x; vec3 al=m0.rgb; float ro=m1.y,ml=m1.w;
 if(m0.w>=0.){ vec3 t=texture(uTA,vec3(uv,m0.w)).rgb; float l=lum(t)/max(m2.w,.004); al*=mix(vec3(1.),m2.y>.5?t/max(m2.w,.004):vec3(l),m2.y>.5?1.:min(m2.z*2.,1.)); vec3 q=texture(uTN,vec3(uv,m0.w)).rgb; ro=mix(m1.y,m1.z,q.b); N=perturb(N,vP,uv,(q.rg*2.-1.)*m2.x); }
#if defined(GYM) && !defined(LM) && !defined(RIM)
 { vec4 bn=texture(uBan,vM==uPadM?vec2((vP.z<14.?vP.x:-vP.x)/7.2+.5,(2.+clamp(1.-(vP.y-.56)/1.03,.004,.996))/3.):vM==uClkM?vec2((6.+vUv.x)/7.,(1.-vUv.y)/3.):vec2(vUv.x*6./7.,(1.-vUv.y)*2./3.)); if(vM==uPadM){ if(abs(vN.z)>.35){ al=mix(al,vec3(.74,.71,.63)*(.82+.25*vnoise(vP.xy*60.)),bn.r*.95); al=mix(al,vec3(.72,.20,.045),bn.b*(1.-bn.r)); } } else if(vM==uBanM) al=mix(bn.rgb,bn.rgb*al/vec3(.42,.06,.055),.25)*.92; else if(vM==uClkM) al=clk(vUv*2.-1.,bn.rgb); }
#endif
 float jo=1.;
#if defined(GYM) && defined(LM)
 if(vM==uWalM.x||vM==uWalM.y||vM==uWalM.z) cmu(normalize(vN),N,al,ro,jo);
#endif
 // 때와 얼룩: 아래쪽과 모서리로 갈수록 짙다
 float g=fbm(vP.xz*.7+vP.y*.9+3.)*.5+fbm(vP.zy*2.3)*.5; al*=mix(1.,.80+.34*g,.55*(1.-ml)); ro=clamp(ro+(g-.5)*.14,.05,1.);
#ifdef LM
 vec3 E=texture(uLM,vUv2).rgb; E=E*E*E*uLMx;
#else
 vec3 E=vC.rgb;
#endif
 // 빛은 위에서 온다: 위를 보는 결은 밝고 아래를 보는 결은 어둡다
 E*=clamp(1.+(N.y-normalize(vN).y)*DIRK,.35,1.7)*jo;
 vec3 sun=vec3(0.); float nl=sat(dot(N,uSunDir)); 
#ifdef PARK
#ifdef LM
 float S0=texture(uLS,vUv2).r;
#else
 float S0=vC.a;
#endif
 if(S0>.003) sun=uSunCol*S0*clamp(nl/max(dot(normalize(vN),uSunDir),.16),0.,2.2)*sunShadow(vP,normalize(vN),1.2);
#else
 if(nl>0.&&uSunCol.r>0.){ float s=gobo(vP); if(s>.002) sun=uSunCol*nl*s*sunShadow(vP,N,1.2); }
#endif
 float NoV=sat(dot(N,V))+1e-4; vec3 f0=mix(vec3(.04),al,ml); vec3 R=reflect(-V,N); vec2 ab=envBRDF(ro,NoV); float occ=sat(lum(E)*OCK+.08); vec3 sp=envSpec(boxR(vP,R),ro)*(f0*ab.x+ab.y)*occ; if(ro<.5) sp+=roomSpec(vP,R,ro*ro)*(f0*ab.x+ab.y)*occ*.6;

#ifdef PARK
 if(lum(sun)>.002){ vec3 H=normalize(uSunDir+V); float a2=max(ro*ro,.02); sp+=sun*PI*D_GGX(a2*a2,sat(dot(N,H)))*V_Smith(a2,NoV,nl+.02)*F_Schlick(f0,sat(dot(V,H))); }
#endif
 vec3 c=al*(1.-ml)*(E+sun)+sp; o=vec4(enc(c),vP.y); }`;
// 코트 바닥: 단풍나무 쪽마루 + 도장 + 광택 코팅
const FFS = `#define CAPK 2.4
precision highp float; precision highp sampler2DArray; ${COMMON}${LIGHT}${ENV}
uniform sampler2DArray uTA,uTN; uniform sampler2D uLM,uR0,uR1,uR2,uR3,uLogo; uniform vec3 uLMx; uniform float uTime,uFocal,uFlip,uWet; uniform vec2 uRes; uniform vec3 uKey,uBorder,uLine; uniform vec2 uLay; in vec3 vP,vN; in vec2 vUv,vUv2; flat in int vM; out vec4 o;
float ln(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}
vec3 refl(vec2 u,float lod){ lod=clamp(lod,0.,3.); vec3 a,b; if(lod<1.){a=texture(uR0,u).rgb;b=texture(uR1,u).rgb;} else if(lod<2.){a=texture(uR1,u).rgb;b=texture(uR2,u).rgb;} else {a=texture(uR2,u).rgb;b=texture(uR3,u).rgb;} return mix(a,b,fract(min(lod,2.999))); }
void main(){ if(uFlip<0.) discard; vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 p=vP.xz; vec2 fw=vec2(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y)))); float aa=max(max(fw.x,fw.y)*.75,.0012);
 // 쪽마루
 float w=.0572,ix=floor(p.x/w),fx=fract(p.x/w)*w; float zo=p.y+hash11(ix*1.7+3.)*9.; float L=.75+.5*hash11(ix+9.); float iz=floor(zo/L),fz=fract(zo/L)*L; float id=hash12(vec2(ix,iz)),id2=hash12(vec2(iz+7.,ix-3.));
 vec2 guv=vec2(zo*.62+id*7.3,p.x*2.1+id2*5.1); vec3 gr=texture(uTA,vec3(guv,uLay.x)).rgb; float gl=lum(gr)/.66; vec3 al=vec3(.455,.262,.118)*mix(.74,1.22,id)*mix(vec3(1.),vec3(1.10,.96,.84),id2)*pow(gl,2.1); float streak=vnoise(vec2(p.x*210.+id*40.,zo*2.2)); al*=.90+.17*streak; if(id2>.93) al*=mix(.72,1.,vnoise(vec2(p.x*60.,zo*5.)));
 float dg=min(min(fx,w-fx),min(fz,L-fz)); float gapw=.00055; float gap=(1.-smoothstep(gapw,gapw+max(aa*1.0,.0007),dg))*min(1.,.0013/max(aa,.0008)); 
 // 도장
 float zz=min(p.y,28.-p.y),ax=abs(p.x); float paint=0.; vec3 pc=al; float wear=smoothstep(.35,.75,fbm(p*5.)+.25*vnoise(p*40.)); float tex=.90+.16*streak;
 float key=(1.-smoothstep(2.45-aa,2.45+aa,ax))*(1.-smoothstep(5.8-aa,5.8+aa,zz))*step(0.,zz); vec2 cn=vec2(p.x,p.y-14.); float cr=length(cn); float cc=1.-smoothstep(1.8-aa,1.8+aa,cr); float bd=max(smoothstep(7.525-aa,7.525+aa,ax),1.-smoothstep(-.025-aa,-.025+aa,zz)); bd*=1.-max(smoothstep(8.75-aa,8.75+aa,ax),1.-smoothstep(-1.25-aa,-1.25+aa,zz));
 float zone=max(max(key,cc),bd); pc=mix(uKey,uBorder,bd)*tex; pc=mix(pc,al*.8,.10*wear); al=mix(al,pc,zone*.96); paint=zone;
 vec2 lu=(cn+1.55)/3.1; if(cr<1.75){ vec4 lg=texture(uLogo,vec2(lu.x,lu.y)); al=mix(al,lg.rgb*lg.rgb*tex,lg.a); }
 float lw=.025; float ln1=0.; ln1=max(ln1,ln(ax-7.5,lw,aa)*step(-.03,zz)); ln1=max(ln1,ln(zz,lw,aa)*step(ax,7.525)); ln1=max(ln1,ln(p.y-14.,lw,aa)*step(ax,7.525)); ln1=max(ln1,ln(ax-2.45,lw,aa)*step(zz,5.825)*step(0.,zz)); ln1=max(ln1,ln(zz-5.8,lw,aa)*step(ax,2.475)); vec2 fc=vec2(p.x,zz-5.8); float fr=length(fc); ln1=max(ln1,ln(fr-1.8,lw,aa)*(fc.y>0.?1.:step(.5,fract(atan(fc.x,fc.y)*4.6))));
 vec2 rc=vec2(p.x,zz-1.575); float rr=length(rc); ln1=max(ln1,ln(rr-6.75,lw,aa)*step(ax,6.6)*step(2.99,zz)); ln1=max(ln1,ln(ax-6.6,lw,aa)*step(zz,2.99)*step(0.,zz)); ln1=max(ln1,ln(rr-1.25,lw,aa)*step(1.2,zz)); ln1=max(ln1,ln(cr-1.8,lw,aa)); for(int i=0;i<4;i++){ float hz=i==0?1.75:i==1?2.95:i==2?3.85:4.7; float hw=i==1?.2:.025; ln1=max(ln1,(1.-smoothstep(hw-aa,hw+aa,abs(zz-hz)))*(1.-smoothstep(.05-aa,.05+aa,abs(ax-2.54)))); }
 float chip=smoothstep(.62,.80,fbm(p*9.+3.)*.7+.3*vnoise(p*70.)); al=mix(al,uLine*tex,ln1*(1.-chip*.55)); al*=mix(1.,.34,gap);
 // 발자국·먼지·긁힘은 거칠기로 나타난다
 float d1=fbm(p*1.3),d2=vnoise(p*vec2(11.,3.)),sc=smoothstep(.80,.93,vnoise(vec2(dot(p,vec2(.8,.6))*3.,dot(p,vec2(-.6,.8))*44.)))*smoothstep(.5,.7,vnoise(p*.9+7.)); float ro=.046+.054*smoothstep(.38,.78,d1)+.025*d2+.10*sc+.035*streak*(1.-paint)+gap*.3; al*=1.-.10*smoothstep(.5,.8,d1)-.05*sc;
 vec2 tilt=(vec2(id,id2)-.5)*.0052*(1.-paint*.3)+(vec2(vnoise(p*3.1),vnoise(p*3.1+9.))-.5)*.0058+vec2((fx/w-.5)*.0035,0.); vec3 N=normalize(vec3(tilt.x,1.,tilt.y)); vec3 G=vec3(0,1,0);
 // 빛
 vec3 E=texture(uLM,vUv2).rgb; E=E*E*E*uLMx; vec3 E0=E+1e-4; vec3 sp=vec3(0.); float a=ro*ro,NoV=sat(dot(N,V))+1e-4; float bo=bodyOcc(vP),occ=capOcc(vP,G)*bo;
 for(int i=0;i<4;i++){ if(uLampW[i]<=.002) continue; vec3 l=uLamp[i].xyz-vP; float d2=dot(l,l); vec3 ld=l/sqrt(d2); float e=ld.y*ld.y*uLamp[i].w/(PI*d2); float v=1.; vec4 cq; float near=0.; for(int g=0;g<2;g++){ vec3 h=uCast[g].xyz-vP; float t=clamp(dot(h,ld),0.,3.6); near=max(near,step(length(h-ld*t),1.55)); } if(near>0.) v=lampVis(i,vP,G,1.); E-=uLampCol*e*(1.-v)*uLampW[i]*1.45; }
 float sr=sat(lum(max(E,vec3(0.)))/lum(E0)); E=E0*pow(sr,1.35)*mix(1.,occ,.9); float ft=footOcc(vP); E*=ft; float gb=gobo(vP); vec3 sun=vec3(0.); float sv=0.; if(gb>.002){ sv=sunShadow(vP,G,1.6)*gb; sun=uSunCol*uSunDir.y*sv*mix(1.,ft,.6); }
 // 천장등의 하이라이트(코팅 위)
#ifdef GYM
 float al2=a*a; for(int k=0;k<7;k++){ for(int i=0;i<4;i++){ vec3 lp=vec3(i==0?-7.:i==1?-2.4:i==2?2.4:7.,7.46,2.+4.*float(k)); vec3 l=lp-vP; float d2=dot(l,l),id=inversesqrt(d2); vec3 ld=l*id,H=normalize(ld+V); float NoH=sat(dot(N,H)),NoL=sat(dot(N,ld)); float aw=a+.171*.5*id; float f=al2/(aw*aw); float D=D_GGX(aw*aw,NoH)*f*(aw*aw)/al2*(al2/(aw*aw)); sp+=uLampCol*(560.*.0919*ld.y*d2*0.+51.4*ld.y)*D*V_Smith(a,NoV,NoL)*F_S(.045,sat(dot(V,H)))*NoL/d2; } }
 if(sv>0.){ vec3 H=normalize(uSunDir+V); sp+=uSunCol*PI*sv*D_GGX(a*a+2e-4,sat(dot(N,H)))*V_Smith(a,NoV,uSunDir.y)*F_S(.045,sat(dot(V,H)))*uSunDir.y; }
#endif
 // 비친 상: 높이 있는 것일수록 흐리다
 vec3 R=reflect(-V,N); vec2 su=gl_FragCoord.xy/uRes; vec4 r1=texture(uR1,su); float h=clamp(r1.a,.0,9.); float t2=h/max(V.y,.03); t2=min(t2,40.); float px=uFocal*(a*.55+.0015)*t2/(dist+t2); float lod=log2(max(px*.62,.25)); vec2 off=(R.xz-reflect(-V,G).xz); float persp=uFocal/dist; vec2 dv=vec2(dot(off,vec2(viewMatrix[0][0],viewMatrix[2][0])),dot(off,vec2(viewMatrix[0][2],viewMatrix[2][2])))*min(t2,3.)*persp/uRes*vec2(1.,-.9); vec2 u2=su+dv; float st=px*1.6/uRes.y; vec3 rf=refl(u2,lod)*.34+refl(u2+vec2(0.,st),lod)*.23+refl(u2-vec2(0.,st),lod)*.23+refl(u2+vec2(0.,st*2.1),lod+.4)*.10+refl(u2-vec2(0.,st*2.1),lod+.4)*.10;
 float Fr=F_S(.092,NoV)*2.8; Fr/=1.+Fr*.88; Fr*=mix(1.,.55,sat(ro*1.6)); vec3 c=al*(E+sun)*(1.-Fr)+rf*Fr*mix(1.,ft,.5)+sp*mix(.35,1.,sr*ft); o=vec4(enc(c),0.); }`;
// 유리 백보드
const GFS = `precision highp float; ${COMMON}${LIGHT}${ENV} uniform sampler2D uLM; uniform float uBack,uLed,uTime; in vec3 vP,vN; in vec2 vUv; flat in int vM; out vec4 o;
float ln(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) discard; vec2 q=vec2(vP.x,vP.y); float aa=max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))))*.8+.0006; vec2 b=vec2(abs(q.x),q.y); float mk=0.; float e=min(.9-b.x,min(b.y-2.9,3.95-b.y)); mk=max(mk,1.-smoothstep(.05-aa,.05+aa,e)); vec2 s=vec2(b.x,b.y-3.05); float ox=.295,oy=.45,tk=.05; float box=max(b.x-ox,abs(s.y-oy*.5)-oy*.5); mk=max(mk,1.-smoothstep(-aa,aa,abs(box+tk*.5)-tk*.5));
 float sm=fbm(q*7.)*.6+fbm(q*31.+4.)*.4,dust=smoothstep(.45,.8,sm); float ro=.045+.05*dust; vec3 N2=normalize(N+vec3((vnoise(q*2.)-.5)*.004,(vnoise(q*2.+5.)-.5)*.004,0.)); vec3 R=reflect(-V,N2); float NoV=sat(dot(N,V))+1e-4,Fr=F_S(.043,NoV)*1.75; vec3 sp=envSpec(boxR(vP,R),ro)*Fr+roomSpec(vP,R,ro*ro)*Fr; vec3 E=shE(N)+uSunCol*gobo(vP)*sat(dot(N,uSunDir)); vec3 wh=vec3(.86,.87,.88); vec3 tr=(shE(N)*.5+shE(-N)*.7); vec3 d=vec3(0.); float al=0.; float mw=mk*(uBack>.5?.9:.97); d+=wh*(E+tr*.25)*mw; al=mw; float dv=dust*.035+.012; d+=(E+tr)*dv*(1.-mw); al=al+(1.-al)*(dv+Fr*.4); vec3 gT=vec3(.80,.93,.90); float edge=1.-smoothstep(0.,.012,e); d+=gT*(E+tr)*edge*.35; float ld=exp(-max(e,0.)*26.)*uLed; vec3 c=d+sp+vec3(9.,.5,.25)*ld; al=sat(al+ld*.4); o=vec4(enc(c),al); }`;
// 스스로 빛나는 것: 천장등, 창문, 비상구, 전광판
const EFS = `precision highp float; ${COMMON} uniform int uKind; uniform sampler2D uScr; uniform float uTime,uNoLamp; uniform vec3 uSunDir; in vec3 vP,vN; in vec2 vUv; flat in int vM; out vec4 o;
void main(){ vec3 c=vec3(0.),V=normalize(cameraPosition-vP); if(uKind==0){ float r=length(vUv-.5)*2.; float cell=1.; vec2 g=(vUv-.5)*15.; vec2 f=fract(g)-.5; float led=smoothstep(.42,.10,length(f)); float d=sat(-dot(V,vec3(0,1,0))*-1.*-1.); d=sat(-V.y); c=vec3(1.,.93,.84)*560.*mix(.55,1.5,led)*smoothstep(1.02,.94,r)*(1.-uNoLamp); if(uNoLamp>.5) c=vec3(1.2); }
 else if(uKind==1){ vec2 u=vec2(fract(vUv.x),vUv.y); vec3 sky=mix(vec3(1.15,1.18,1.20),vec3(.62,.86,1.22),smoothstep(-.1,1.,u.y+(-V.y)*.8)); float tr=fbm(vec2(vP.z*.55+(-V.z)*2.5,vP.y*.8-V.y*3.)); float tree=smoothstep(.42,.62,tr+(.55-u.y)*.75); sky=mix(sky,vec3(.30,.40,.22)*1.1,tree*.62); vec3 Rv=-V; float s=max(dot(Rv,uSunDir),0.); c=sky*5.*(1.-uNoLamp*.0)+vec3(1.,.93,.82)*(pow(s,900.)*2600.+pow(s,60.)*14.+pow(s,8.)*3.); float g=fbm(vP.zy*3.); c*=.90+.14*g; }
 else if(uKind==2){ vec2 u=vUv; vec3 t=texture(uScr,u).rgb; vec2 px=u*vec2(256.,128.); vec2 f=fract(px)-.5; float fw=length(fwidth(px)); float dot_=mix(smoothstep(.48,.28,length(f))*1.9,.95,smoothstep(.35,1.1,fw)); c=t*t*7.5*dot_+vec3(.010,.011,.013); }
 else if(uKind==3){ vec2 u=vUv; float a=step(abs(u.y-.5),.42)*step(abs(u.x-.5),.46); vec2 q=(u-vec2(.36,.5))*vec2(2.,1.); float m=smoothstep(.10,.07,length(q-vec2(.10,.26))); m=max(m,smoothstep(.07,.04,abs(dot(q,vec2(.95,-.3))-.05))*step(abs(q.y),.2)); m=max(m,smoothstep(.05,.02,abs(q.x+q.y*.6+.12))*step(-.36,q.y)*step(q.y,-.08)); m=max(m,smoothstep(.05,.02,abs(q.x-q.y*.55-.32))*step(-.36,q.y)*step(q.y,-.08)); float dr=step(.62,u.x)*step(u.x,.86)*step(abs(u.y-.5),.34); c=mix(vec3(.02,.55,.20),vec3(.85,1.,.88),max(m*step(u.x,.62),dr))*2.4*a; }
 o=vec4(enc(c),vP.y); }`;
export class Stage {
  constructor(g) { this.g = g; this.meshes = {}; }
  geo(pk, nm, light) { const a = pk.a, g = new T.BufferGeometry(), i = pk.info[nm + '.p'], u = pk.info[nm + '.uv'], at = (n, k, z) => new T.BufferAttribute(a[n], k, z); g.setAttribute('position', at(nm + '.p', 3, true)); g.setAttribute('p', at(nm + '.p', 3, true)); g.setAttribute('nm', at(nm + '.n', 4, true)); g.setAttribute('uv0', at(nm + '.uv', 2, true)); if (a[nm + '.uv2']) g.setAttribute('uv1', at(nm + '.uv2', 2, true)); if (a[nm + '.c']) { const f = pk.f32(nm + '.c'), A = this.def.amb; if (A) for (let k = 0; k < f.length; k += 4) { f[k] *= A[0]; f[k + 1] *= A[1]; f[k + 2] *= A[2]; } g.setAttribute('c0', new T.BufferAttribute(f, f.length / (a[nm + '.p'].length / 3), false)); } g.setIndex(at(nm + '.i', 1)); g.userData.r = { uLo: { value: v3(i.lo) }, uHi: { value: v3(i.hi) }, uUvR: { value: new T.Vector4(u.lo[0], u.lo[1], u.hi[0], u.hi[1]) } }; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4); return g; }
  async load(def, base, prog = () => { }) {
    const g = this.g, U = g.U; this.def = def; g.defs = { [def.def]: 1 }; const names = def.tex, [buf, lm, ta, tn] = await Promise.all([fetch(`${base}maps/${def.id}.png`).then(r => r.arrayBuffer()), g.tex(`${base}maps/${def.id}_lm.webp`, false, true), g.array(names.map(n => def.noA && def.noA[n] ? null : `${base}tex/${n}_a.webp`), true), g.array(names.map(n => `${base}tex/${n}_n.webp`), false)]); const pk = this.pk = await readPack(buf), M = this.M = pk.meta; prog(1);
    // 재질표
    const n = M.mats.length, d = new Float32Array(n * 3 * 4); M.mats.forEach((k, i) => { const m = def.mats[k] || {}; const c = m.c || [.5, .5, .5]; d.set([...c, m.t ? names.indexOf(m.t) : -1, m.s || 1, m.r ? m.r[0] : .6, m.r ? m.r[1] ?? m.r[0] : .8, m.m || 0, m.n ?? 1, m.full ? 1 : 0, m.v ?? .35, m.t ? def.lum[m.t] || .2 : .2], i * 12); }); const mt = new T.DataTexture(d, 3, n, T.RGBAFormat, T.FloatType); mt.needsUpdate = true;
    await Promise.all(['Num', 'Head'].map(f => document.fonts.load('40px ' + f, '가A0').catch(() => 0))); const ban = def.banner ? await g.tex(def.banner(), true) : null;
    const S = { uBan: { value: ban }, uBanM: { value: M.mats.indexOf('banner') }, uClkM: { value: M.mats.indexOf('clock') }, uPadM: { value: def.banner ? M.mats.indexOf('wallpad') : -1 }, uWalM: { value: ['walllo', 'wallhi', 'stripe'].map(n => M.mats.indexOf(n)) }, uClk: { value: new T.Vector3() }, uTA: { value: ta }, uTN: { value: tn }, uMat: { value: mt }, uLM: { value: lm }, uLMx: { value: new T.Vector3(...(def.amb || [1, 1, 1])).multiplyScalar(M.meta.lmMax || 1) }, uDrop: { value: new T.Vector3() } }; this.S = S; U.uSunDir.value.set(...M.meta.sun).normalize(); U.uSunCol.value.set(...def.sun);
    const mk = (nm, fs, uni, defs = {}, o = {}) => { const ge = this.geo(pk, nm); return [ge, g.mat(SVS, fs, { ...S, ...ge.userData.r, ...uni }, { defines: defs, side: T.DoubleSide, ...o })]; };
    const put = (nm, fs, uni, defs, o, opt = {}) => { if (!pk.a[nm + '.p']) return null; const [ge, m] = mk(nm, fs, uni, defs, o); const me = new T.Mesh(ge, m); this.meshes[nm] = me; g.add(me, { main: m, shadow: null, refl: opt.refl === false ? null : m, env: opt.env === false ? null : m }, opt); return me; };
    put('lm', SFS, {}, { LM: 1 }, {}, { order: 2 }); put('vc', SFS, {}, {}, {}, { order: 2 }); put('rim', SFS, {}, { RIM: 1 }, {}, { order: 1 });
    if (def.floor === 'gym') { const lg = await g.tex(def.logo(), false, true); put('floor', FFS, { uLogo: { value: lg }, uWet: { value: 0 }, uKey: { value: v3(def.key) }, uBorder: { value: v3(def.border) }, uLine: { value: v3(def.line) }, uLay: { value: new T.Vector2(names.indexOf('white_maple_veneer'), 0) } }, { LM: 1 }, {}, { order: 5, refl: false, env: false }); const m = put('floor', SFS, {}, { LM: 1 }, {}, { refl: false }); if (m) { m.userData.m = { main: null, shadow: null, refl: null, env: m.material }; } }
    this.scr = document.createElement('canvas'); this.scr.width = 512; this.scr.height = 256; this.scrT = new T.CanvasTexture(this.scr); this.scrT.minFilter = T.LinearFilter; this.scrT.generateMipmaps = false; this.nl = { value: 0 }; const em = (nm, k) => { const [ge, m] = mk(nm, EFS, { uKind: { value: k }, uScr: { value: this.scrT }, uNoLamp: k === 0 ? this.nl : { value: 0 } }); const me = new T.Mesh(ge, m); g.add(me, { main: m, refl: k === 0 ? null : m, env: k === 0 || k === 1 ? null : m }, { order: 3 }); return me; }; if (pk.a['lamp.p']) { this.lampMesh = em('lamp', 0); em('winglass', 1); em('score', 2); em('exitsign', 3); }
    this.probe = { c: pk.f32('probe'), ...M.probe }; if (def.amb) for (let k = 0; k < this.probe.c.length; k++) this.probe.c[k] *= def.amb[k % 3];
    // 유리 백보드가 받는 둘레 빛(양쪽 골대 자리에서 잰다)
    const gsh = [1, 27].map(z => { const o = this.shAt(0, 3.4, z, new Float32Array(27)); return { value: Array.from({ length: 9 }, (_, k) => new T.Vector3(o[k * 3], o[k * 3 + 1], o[k * 3 + 2])) }; });
    this.led = { value: 0 }; for (const [nm, b] of [['boardback', 1], ['board', 0], ['far_boardback', 1], ['far_board', 0]]) put(nm, GFS, { uSH: gsh[nm.startsWith('far') ? 1 : 0], uBack: { value: b }, uLed: nm.startsWith('far') ? { value: 0 } : this.led }, {}, { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, { order: 20 + b, env: false });
    this.planar = def.floor === 'gym' || def.planar; this.SVS = SVS; this.SFS = SFS; if (def.setup) await def.setup(this, g, pk, base); this.makeVolume(); this.makeFlare(); U.uEnvLo.value.set(...def.room[0]); U.uEnvHi.value.set(...def.room[1]); g.captureEnv(new T.Vector3(...def.envAt), g.scene, 256); Object.assign(g.post, def.post || {}); this.drawScore({ a: 'HOME', b: 'AWAY', s: [0, 0], c: 14 });
  }
  // 벽시계는 실제 시각을 가리킨다
  time() { const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; this.S.uClk.value.set(h / 12 * 2 * Math.PI, m / 60 * 2 * Math.PI, s / 60 * 2 * Math.PI); }
  // 탐침 보간: 위치의 주변광(구면조화)
  shAt(x, y, z, o) { const P = this.probe, f = [x, y, z].map((v, i) => clamp((v - P.lo[i]) / (P.hi[i] - P.lo[i]) * (P.n[i] - 1), 0, P.n[i] - 1.001)), i0 = f.map(Math.floor), t = f.map((v, i) => v - i0[i]); o.fill(0); for (let k = 0; k < 8; k++) { const ix = i0[0] + (k & 1), iy = i0[1] + (k >> 1 & 1), iz = i0[2] + (k >> 2), w = (k & 1 ? t[0] : 1 - t[0]) * (k >> 1 & 1 ? t[1] : 1 - t[1]) * (k >> 2 ? t[2] : 1 - t[2]); if (w < 1e-4) continue; const b = ((iz * P.n[1] + iy) * P.n[0] + ix) * 27; for (let j = 0; j < 27; j++) o[j] += P.c[b + j] * w; } return o; }
  makeVolume() { const g = this.g, U = g.U; this.volume = null; const vb = this.def.vol || { lo: [-12, 0, -4], hi: [-1.4, 7.95, 31] }; this.volume = g.full(`precision highp float; in vec2 vUv; out vec4 o; ${COMMON}${LIGHT} uniform sampler2D td; uniform mat4 uIP,uIV; uniform vec3 uCam; uniform float uTime,uDen;
      void main(){ float z=texture(td,vUv).r; vec4 q=uIP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 vp=q.xyz/q.w; vec3 w=(uIV*vec4(vp,1.)).xyz; vec3 rd=w-uCam; float L=length(rd); rd/=L; vec3 lo=vec3(${vb.lo.map(v => v.toFixed(2))}),hi=vec3(${vb.hi.map(v => v.toFixed(2))}); vec3 a=(lo-uCam)/rd,b=(hi-uCam)/rd; vec3 mn=min(a,b),mx=max(a,b); float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,L)); vec3 s=vec3(0.);
#ifdef PARK
 gLod=1.6;
#endif
 if(t1>t0){ float n=float(VSTEP),dt=(t1-t0)/n,j=ign(gl_FragCoord.xy); float c=dot(rd,uSunDir); float ph=mix(.30,1.,pow(c*.5+.5,3.))+.9*pow(max(c,0.),12.); for(int i=0;i<VSTEP;i++){ vec3 p=uCam+rd*(t0+dt*(float(i)+j)); float gb=gobo(p); if(gb>.01){ float du=.65+.7*vnoise(p.xz*1.1+p.y*.8+uTime*.05); vec4 sc=uSunM*vec4(p,1.); vec3 u=sc.xyz/sc.w*.5+.5; float v=1.; if(all(greaterThan(u,vec3(.002)))&&all(lessThan(u,vec3(.998)))) v=texture(uSunS,vec3(u.xy,u.z-.001)); s+=gb*v*du*dt; } } s*=uSunCol*ph*uDen; } o=vec4(s,1.); }`, { ...U, td: { value: null }, uIP: { value: g.cam.projectionMatrixInverse }, uIV: { value: g.cam.matrixWorld }, uCam: { value: g.cam.position }, uDen: { value: this.def.volD || .010 } }, { defines: { ...g.defs, VSTEP: Math.max(8, g.Q.vol) } }); }
  // 렌즈 번짐: 등마다 별빛 모양을 얹고, 가려지면 사라진다
  makeFlare() { const g = this.g, L = this.def.flares(this.M.meta), n = L.length, ge = new T.InstancedBufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); ge.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), b = new Float32Array(n * 4); L.forEach((l, i) => { a.set([...l.p, l.s], i * 4); b.set([...l.c, l.k || 0], i * 4); }); ge.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); ge.setAttribute('aC', new T.InstancedBufferAttribute(b, 4)); ge.instanceCount = n;
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, uniforms: { td: { value: null }, k: { value: 1 }, uRes: g.U.uRes }, vertexShader: `in vec4 aP,aC; uniform sampler2D td; uniform vec2 uRes; out vec2 q; out vec3 c; out float kd; void main(){ bool inf=aC.w>.5; vec3 wp=inf?cameraPosition+aP.xyz*43.:aP.xyz; vec4 s=projectionMatrix*viewMatrix*vec4(wp,1.); vec3 n=s.xyz/s.w; float vis=0.; float asp=uRes.x/uRes.y; if(s.w>0.&&abs(n.x)<1.12&&abs(n.y)<1.12){ for(int i=0;i<9;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*(inf?.006:.10*projectionMatrix[1][1]/s.w*.8); vec2 u=(n.xy+o*vec2(1./asp,1.))*.5+.5; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) continue; float d=textureLod(td,u,0.).r; vis+=step(n.z*.5+.5-(inf?-1.:.0004)*0.-(inf?0.:.0003),d+(inf?.00002:0.)); } vis/=9.; } float dist=inf?1.:length(wp-cameraPosition); vec3 dir=normalize(cameraPosition-wp); float fc=inf?1.:pow(clamp(-(-dir.y),0.,1.),.0)*clamp(-dir.y*1.8+.12,0.,1.); float sz=inf?.55:aP.w*clamp(7./dist,.25,1.6); c=aC.rgb*vis*fc*(inf?1.:clamp(6./dist,.35,1.8)); q=position.xy; kd=aC.w; float lum=max(c.r,max(c.g,c.b)); vec2 ce=n.xy; if(aC.w>1.5){ ce=n.xy*-aP.w; sz=aC.w-1.5; c=aC.rgb*vis*smoothstep(1.15,.35,length(n.xy)); } gl_Position=lum<1e-4?vec4(2.,2.,2.,1.):vec4(ce+position.xy*sz*vec2(1./asp,1.),0.,1.); }`,
      fragmentShader: `precision highp float; in vec2 q; in vec3 c; in float kd; out vec4 o; uniform float k; void main(){ float r=length(q); if(r>1.) discard; if(kd>1.5){ float a=atan(q.y,q.x); float h=r/(cos(mod(a+.2,1.0472)-.5236)*1.1); float e=smoothstep(.93,.86,h); o=vec4(c*k*e*(.35+.65*h*h)*vec3(1.,1.,1.),1.); return; } float f=pow(1.-r,3.); float a=atan(q.y,q.x); float core=.0022/(r*r+.0016)*f; float st=0.; for(int i=0;i<3;i++){ float an=float(i)*1.0472+.26; vec2 d=vec2(cos(an),sin(an)); float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)); st+=exp(-abs(y)*150.)*exp(-abs(x)*4.6); } float an=exp(-abs(q.y)*170.)*exp(-abs(q.x)*2.4); float ring=exp(-pow((r-.62)*26.,2.))*.05; vec3 hz=vec3(.5+.5*cos(r*22.+vec3(0.,2.1,4.2)))*ring; o=vec4(c*k*(core*.55+st*f*.16+an*f*.10*vec3(.75,.9,1.2)+f*f*.030+hz*f*.35),1.); }` });
    this.flare = new T.Mesh(ge, m); this.flare.frustumCulled = false; this.flareScene = new T.Scene(); this.flareScene.add(this.flare);
  }
  // 가까운 천장등을 골라 그림자 카메라를 맞춘다
  lampsFor(c, r) {
    const all = this.M.meta.lamps; if (!all) { this.lamps = null; return; } const E = all.map(l => { const d = [l[0] - c[0], l[1] - 1, l[2] - c[2]], d2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; return { l, e: 51.4 * d[1] * d[1] / d2 / (Math.PI * d2) }; }).sort((a, b) => b.e - a.e); const n = Math.min(4, this.g.Q.lamps), cut = E[n].e, U = this.g.U; this.lamps = this.lamps || Array.from({ length: 4 }, () => ({ cam: new T.PerspectiveCamera(40, 1, .5, 14), w: 0 })); this.rank = E;
    for (let i = 0; i < 4; i++) { const L = this.lamps[i]; if (i >= n) { L.w = 0; U.uLampW.value.setComponent(i, 0); continue; } const e = E[i]; L.w = clamp((e.e - cut) / (e.e * .22), 0, 1); const cam = L.cam, d = Math.hypot(e.l[0] - c[0], e.l[1] - c[1], e.l[2] - c[2]); cam.position.set(...e.l); cam.up.set(0, 0, 1); cam.lookAt(c[0], c[1], c[2]); cam.fov = 2 * Math.atan(r / d) * 57.3; cam.near = Math.max(.5, d - r - 2.2); cam.far = d + r + 1.5; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); U.uLampM.value[i].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uLampW.value.setComponent(i, L.w); }
    for (let i = 0; i < 8; i++) { const e = E[i]; U.uLamp.value[i].set(...e.l, 51.4); } U.uLampTx.value.y = .5 / Math.tan(this.lamps[0].cam.fov / 114.6) * .5; U.uLampN.value = 8;
  }
  sunFor(c, r) { const cam = this.sunCam || (this.sunCam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60)), d = this.g.U.uSunDir.value; cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.position.set(c[0] + d.x * 20, c[1] + d.y * 20, c[2] + d.z * 20); cam.up.set(0, 1, 0); cam.lookAt(...c); cam.near = 2; cam.far = 40; this.g.U.uSunTx.value.y = .00465 / (2 * r); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); this.g.U.uSunM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }
  drawScore(s) { const c = this.scr.getContext('2d'); if (this.def.drawScore) this.def.drawScore(c, s); this.scrT.needsUpdate = true; }
}

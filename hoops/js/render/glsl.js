// 공용 GLSL 조각: 잡음, BRDF, 조명(천장등·창문 햇빛·구면조화), 그림자
export const COMMON = `
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float D_GGX(float a2,float NoH){float f=(NoH*a2-NoH)*NoH+1.;return a2/(PI*f*f+1e-7);}
float V_Smith(float a,float NoV,float NoL){return .5/(mix(2.*NoL*NoV,NoL+NoV,a)+1e-5);}
vec3 F_Schlick(vec3 f0,float c){float x=1.-c,x2=x*x;return f0+(1.-f0)*x2*x2*x;}
float F_S(float f0,float c){float x=1.-c,x2=x*x;return f0+(1.-f0)*x2*x2*x;}
vec2 envBRDF(float r,float NoV){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),q=r*c0+c1;float a4=min(q.x*q.x,exp2(-9.28*NoV))*q.x+q.y;return vec2(-1.04,1.04)*a4+q.zw;}
// HDR를 멀티샘플 안에서 부드럽게 섞기 위한 가역 압축
uniform float uRaw; vec3 enc(vec3 c){c=clamp(c,0.,6e4);return uRaw>.5?c:c/(1.+max(c.r,max(c.g,c.b)));}

#ifndef VS
vec3 perturb(vec3 N,vec3 P,vec2 uv,vec2 t){vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 p2=cross(dp2,N),p1=cross(N,dp1),T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(N+(T*t.x+B*t.y)*m);}
#endif
`;
export const LIGHT = `
uniform vec3 uSunDir,uSunCol; uniform vec3 uSH[9]; uniform vec4 uLamp[8]; uniform vec4 uLampW; uniform vec3 uLampCol; uniform float uLampN; uniform float uGym;
uniform mat4 uLampM[4]; uniform highp sampler2DShadow uLampS; uniform highp sampler2D uLampD; uniform vec2 uLampTx;
uniform mat4 uSunM; uniform highp sampler2DShadow uSunS; uniform vec2 uSunTx; uniform vec4 uCast[2];
#ifdef PARK
uniform highp sampler2D uSunD; uniform sampler2D uMask; uniform vec4 uMaskR; float gLod=0.;
#endif
vec3 shE(vec3 n){return max(uSH[0]*.282095+uSH[1]*(.488603*n.y)+uSH[2]*(.488603*n.z)+uSH[3]*(.488603*n.x)+uSH[4]*(1.092548*n.x*n.y)+uSH[5]*(1.092548*n.y*n.z)+uSH[6]*(.315392*(3.*n.z*n.z-1.))+uSH[7]*(1.092548*n.x*n.z)+uSH[8]*(.546274*(n.x*n.x-n.y*n.y)),vec3(0.));}
float box1(float x,float a,float b,float w){return sat((x-a)/w+.5)-sat((x-b)/w+.5);}
const vec2 VG[12]=vec2[12](vec2(.204,0.),vec2(-.261,.239),vec2(.039,-.455),vec2(.334,.427),vec2(-.601,-.109),vec2(.554,-.373),vec2(-.189,.712),vec2(-.359,-.711),vec2(.806,.232),vec2(-.853,.313),vec2(.386,-.878),vec2(.351,.937));
#ifndef NTAP
#define NTAP 12
#endif
// 창문을 지나온 햇빛의 양(해의 시직경만큼 번진다)
float gobo(vec3 p){
#ifdef GYM
 float t=(-12.-p.x)/uSunDir.x; if(t<0.) return 0.; vec3 q=p+uSunDir*t; float w=max(t*.0093,.004); vec2 sh=uSunDir.yz/-uSunDir.x*.34; float y=box1(q.y,5.,7.9-sh.x,w); if(y<=0.) return 0.; float k=floor((q.z-.8)/3.3); k=clamp(k,0.,8.); float z=q.z-.8-k*3.3; if(q.z<.5||q.z>.8+9.*3.3) return 0.;
 float zb=box1(z,max(0.,-sh.y),2.6+min(0.,-sh.y),w); if(zb<=0.) return 0.; float zq=z+sh.y,yq=q.y+sh.x; float bz=0.; for(int i=1;i<4;i++) bz+=box1(zq,.65*float(i)-.03,.65*float(i)+.03,w); float by=0.; for(int i=1;i<3;i++) by+=box1(yq-5.,.9667*float(i)-.03,.9667*float(i)+.03,w); return y*zb*(1.-sat(bz))*(1.-sat(by));
#elif defined(PARK)
 // 해를 등진 쪽으로 바닥까지 내려가, 미리 구운 그늘 지도(나무·기둥·골대)를 읽는다
 vec2 u=(p.xz-uSunDir.xz*(p.y/uSunDir.y)-uMaskR.xy)/uMaskR.zw; vec2 e=min(u,1.-u); if(min(e.x,e.y)<=0.) return 1.; return mix(1.,textureLod(uMask,u,gLod).r,sat(min(e.x,e.y)*40.));
#else
 return 1.;
#endif
}
#ifdef PARK
// 해 그림자: 가린 물체까지의 거리로 번짐을 정한다(발밑은 또렷, 머리 그림자는 흐릿)
float sunShadow(vec3 p,vec3 n,float soft){ vec4 s=uSunM*vec4(p+n*.010,1.); vec3 u=s.xyz*.5+.5; if(any(lessThan(u,vec3(.002)))||any(greaterThan(u.xy,vec2(.998)))||u.z>.999) return 1.; float z=0.,c=0.; for(int i=0;i<8;i++){ float d=textureLod(uSunD,u.xy+VG[i]*uSunTx.y*7.5,0.).r; if(d<u.z-.0007){ z+=d; c+=1.; } } if(c<.5) return 1.; float pen=clamp((u.z-z/c)*38.*uSunTx.y,uSunTx.x*.9,uSunTx.y*9.)*soft,v=0.; for(int i=0;i<NTAP;i++) v+=texture(uSunS,vec3(u.xy+VG[i]*pen,u.z-.0006)); return v/float(NTAP); }
#else
float sunShadow(vec3 p,vec3 n,float soft){
 vec3 q=p+n*.012; vec4 s=uSunM*vec4(q,1.); vec3 u=s.xyz/s.w*.5+.5; float v=1.; if(all(greaterThan(u,vec3(.002)))&&all(lessThan(u,vec3(.998)))){ v=0.; float r=uSunTx.x*soft; for(int i=0;i<8;i++) v+=texture(uSunS,vec3(u.xy+VG[i]*r,u.z-.0006)); v*=.125; }
 return v; }
#endif
// 천장등 i의 가림(0~1). 등의 크기와 가린 물체까지의 거리로 번짐을 정한다
float lampVis(int i,vec3 p,vec3 n,float mul){
 vec4 s=uLampM[i]*vec4(p+n*.014,1.); if(s.w<=0.) return 1.; vec3 u=s.xyz/s.w; if(any(greaterThan(abs(u.xy),vec2(.985)))) return 1.; u=u*.5+.5; vec2 o=vec2(float(i&1),float(i>>1))*.5; vec2 b=u.xy*.5+o; float dR=s.w,z=0.,c=0.,sr=.18*uLampTx.y/dR; vec2 lo=o+uLampTx.x*1.5,hi=o+.5-uLampTx.x*1.5;
 for(int k=0;k<6;k++){ float d=texture(uLampD,clamp(b+VG[k*2+1]*sr,lo,hi)).r; if(d<dR-.03){ z+=d; c+=1.; } } if(c<.5) return 1.; z/=c; float pen=max(.171*(dR-z)/z*uLampTx.y/dR*mul,uLampTx.x*1.1),v=0.; for(int k=0;k<NTAP;k++) v+=texture(uLampS,vec3(clamp(b+VG[k]*pen,lo,hi),u.z-.00012)); return v/float(NTAP); }
// 선수 몸통에 가려진 정도를 넓게: 발밑 접촉 그림자
uniform vec4 uCapA[28]; uniform vec4 uCapB[28]; uniform float uCapN; uniform int uSkip;
#ifndef CAPK
#define CAPK 1.
#endif
// 나머지 천장등들이 몸에 가려 생기는 넓은 그늘
float bodyOcc(vec3 p){ float o=1.; for(int g=0;g<2;g++){ vec3 c=uCast[g].xyz-p; float d2=dot(c.xz,c.xz),h=max(c.y,.3); o*=1.-.34*exp(-d2/(.16+.10*h*h))-.10*exp(-d2/1.1); } return o; }
// 신발이 바닥에 닿은 자리의 짙은 그늘
float footOcc(vec3 p){ float o=1.; for(int g=0;g<2;g++){ vec3 c=uCast[g].xyz-p; if(dot(c.xz,c.xz)>uCast[g].w) continue; for(int q=0;q<2;q++){ int i=g*14+(q==0?6:11); vec3 a=uCapA[i].xyz,ba=uCapB[i].xyz-a,pa=p-a; float h=sat(dot(pa,ba)/dot(ba,ba)); float l=length(a+ba*h-p)-uCapA[i].w*.92; o*=1.-.80*exp(-max(l,0.)*30.)-.16*exp(-max(l,0.)*9.); } } return o; }
float capOcc(vec3 p,vec3 n){ float o=1.; for(int g=0;g<2;g++){ vec3 c=uCast[g].xyz-p; if(dot(c.xz,c.xz)>uCast[g].w) continue; for(int i=g*14;i<g*14+14;i++){ if(i==uSkip) continue; vec3 a=uCapA[i].xyz,ba=uCapB[i].xyz-a,pa=p-a; float h=sat(dot(pa,ba)/dot(ba,ba)); vec3 d=a+ba*h-p; float l2=dot(d,d),l=sqrt(l2),r=uCapA[i].w; float k=sat(dot(n,d)/l*.55+.45)*r*r*CAPK/(l2+r*r*.15); o*=1.-min(k,.95)*.72; } } return o; }
`;
export const ENV = `
uniform samplerCube uEnv; uniform float uEnvK; uniform vec3 uEnvC,uEnvLo,uEnvHi;
vec3 envSpec(vec3 r,float rough){return textureLod(uEnv,r,rough*5.).rgb*uEnvK;}
vec3 boxR(vec3 p,vec3 r){vec3 a=(uEnvHi-p)/r,b=(uEnvLo-p)/r,m=max(a,b);float t=min(m.x,min(m.y,m.z));return p+r*max(t,0.)-uEnvC;}
#ifdef GYM
// 매끈한 표면에 비친 천장등과 창문(위치가 정확하다)
vec3 roomSpec(vec3 p,vec3 r,float a){ vec3 o=vec3(0.); if(r.y>.02){ float t=(7.46-p.y)/r.y; vec3 q=p+r*t; if(abs(q.x)<8.2&&q.z>1.&&q.z<27.5){ float lx=abs(abs(q.x)-2.4)<abs(abs(q.x)-7.)?2.4:7.; vec2 d=vec2(abs(q.x)-lx,mod(q.z-2.+2.,4.)-2.); float w=.012+a*t*1.6,R=.171; float k=R*R/(R*R+w*w); o+=uLampCol*560.*r.y*k*(1.-smoothstep(R-w*.7,R+w*1.3,length(d)))*(1./(1.+pow(length(d)/(R+w*3.),4.))); } }
 if(r.x<-.02){ float t=(-12.-p.x)/r.x; vec3 q=p+r*t; float w=.01+a*t*1.4; float y=box1(q.y,5.,7.9,w); float z=q.z-.8,k=clamp(floor(z/3.3),0.,8.); z-=k*3.3; o+=vec3(.80,.92,1.10)*5.*y*box1(z,0.,2.6,w); } return o; }
#else
vec3 roomSpec(vec3 p,vec3 r,float a){return vec3(0.);}
#endif
`;

#!/usr/bin/env python3
"""(numpy, pillow, scipy 필요) 뽑은 그림을 게임용으로 굽는다: 바탕을 지우고, 도트 1칸 = 화면 1픽셀이 되게 줄이고, 색 수를 줄여 한 장(아틀라스)에 모은다.
bake.py <뽑은 그림 폴더> <게임 폴더>"""
import sys,os,json,glob
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage
from multiprocessing import Pool
R,OUT=(sys.argv+['',''])[1:3]; A=OUT+'/assets'
PICK=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pick.json')))
def src(n):
    n=PICK.get(n+'_from',n)
    k=PICK.get(n,0); p=f'{R}/{n}_{k}.webp'
    if os.path.exists(p): return p
    f=sorted(glob.glob(f'{R}/{n}_[0-9].webp')); return f[0] if f else None
def label(m): return ndimage.label(m)
def cut(im,tol=30,small=512,hole=.93):
    """바깥에서 이어진 흰 바탕만 지운다. 반쪽 크기에서 칠해 빠르게."""
    im=im.convert('RGB');k=max(1,round(max(im.size)/small));s=im.resize((im.width//k,im.height//k),Image.BOX);a=np.asarray(s).astype(int)
    bg=np.median(np.concatenate([a[:3].reshape(-1,3),a[-3:].reshape(-1,3)]),0);d=np.abs(a-bg).max(2)<tol
    L,n=label(d);edge=set(L[0])|(set() if hole==.5 and im.height<900 else set(L[-1]))|set(L[:,0])|set(L[:,-1]);edge.discard(0)
    out=np.isin(L,list(edge))
    # 안쪽에 갇힌 넓은 순백 구멍도 지운다 (팔과 몸 사이 등)
    pure=np.abs(a-bg).max(2)<9
    for i in range(1,n+1):
        if i in edge: continue
        q=L==i;c=q.sum()
        if hole==.5 and np.argwhere(q)[:,0].mean()>L.shape[0]*.72 and .25<np.argwhere(q)[:,1].mean()/L.shape[1]<.8: continue  # 얼굴 그림의 흰 옷은 남긴다
        if (60 if hole>.8 else 25)<c<6000 and pure[q].mean()>hole or 6000<=c<30000 and pure[q].mean()>.95: out|=q
    m=Image.fromarray((~out*255).astype('uint8')).resize(im.size,Image.NEAREST);r=im.convert('RGBA');r.putalpha(m);return r
def shrink(im,h=None,w=None,cols=48):
    """줄이고, 투명도는 켜짐/꺼짐만, 색은 cols개로"""
    b=im.getbbox();im=im.crop(b);k=(h/im.height) if h else w/im.width;s=(max(1,round(im.width*k)),max(1,round(im.height*k)))
    a=np.asarray(im).astype(float);al=a[...,3:]/255;pm=Image.fromarray(np.concatenate([a[...,:3]*al,a[...,3:]],2).astype('uint8'),'RGBA')
    q=np.asarray(pm.resize(s,Image.BOX if k<.5 else Image.LANCZOS)).astype(float);al=q[...,3];rgb=np.where(al[...,None]>0,q[...,:3]*255/np.maximum(al[...,None],1),0).clip(0,255).astype('uint8')
    g=Image.fromarray(rgb,'RGB').filter(ImageFilter.UnsharpMask(.8,70,2)).quantize(cols,dither=0).convert('RGB');m=(al>128)
    r=np.dstack([np.asarray(g),(m*255).astype('uint8')]);r[~m]=0
    # 바탕색이 번진 가장자리는 어둡게 눌러 윤곽을 살린다
    e=m&~(np.pad(m,1)[2:,1:-1]&np.pad(m,1)[:-2,1:-1]&np.pad(m,1)[1:-1,2:]&np.pad(m,1)[1:-1,:-2]);lum=r[...,:3].mean(2);z=e&(lum>120);r[z,:3]=(r[z,:3]*.42).astype('uint8')
    im=Image.fromarray(r,'RGBA');return im.crop(im.getbbox())
def parts(im,minarea=.0016,join=5):
    """떨어져 있는 물건을 하나씩 나눈다 (왼쪽 위부터)"""
    k=max(1,round(max(im.size)/256));a=np.asarray(im.resize((im.width//k,im.height//k),Image.BOX))[...,3]>90
    f=np.asarray(Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.MaxFilter(join)))>0;L,n=label(f);r=[]
    for i in range(1,n+1):
        ys,xs=np.nonzero((L==i)&a)
        if len(ys)<minarea*a.size: continue
        q=Image.fromarray(((L==i)*255).astype('uint8')).resize((a.shape[1]*k,a.shape[0]*k),Image.NEAREST);z=Image.new('L',im.size,0);z.paste(q,(0,0))
        c=im.copy();al=np.minimum(np.asarray(c)[...,3],np.asarray(z));c.putalpha(Image.fromarray(al));bx=(xs.min()*k,ys.min()*k,(xs.max()+1)*k,(ys.max()+1)*k);r.append((bx,c.crop(bx)))
    if not r: return []
    hh=np.median([b[3]-b[1] for b,_ in r]);r.sort(key=lambda t:(round((t[0][1]+t[0][3])/2/(hh*1.15)),t[0][0]));return r
SPR={}  # 이름 -> (그림, 기준x)
def teal(im):
    a=np.asarray(im.convert('RGBA')).astype(int);r,g,b,al=[a[...,i] for i in range(4)];m=(al>0)&(g>r+18)&(b>r+14)&(abs(g-b)<50);m[int(im.height*.55):]=0;x=np.nonzero(m)[1];return float(np.median(x)) if len(x)>12 else im.width/2
def hair(im,low=.45,h0=140,h1=245):
    """머리를 찾아 게임이 알아보는 청록으로 맞춘다 (남색·붉은색으로 나온 것도). 머리 꼭대기 색에서 시작해 비슷한 색으로 이어진 곳까지만"""
    a=np.asarray(im.convert('RGBA')).astype(float);h,w=a.shape[:2];rgb=a[...,:3];M=rgb.max(2);m=rgb.min(2);d=np.maximum(M-m,1);r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    H=np.where(M==r,((g-b)/d)%6,np.where(M==g,(b-r)/d+2,(r-g)/d+4))*60;S_=(M-m)/np.maximum(M,1);on=a[...,3]>127
    seed=on&(np.arange(h)[:,None]<h*.3)&(S_>.22)&(M>38)&(((H>h0)&(H<h1))|(((H<14)|(H>350))&(S_>.55)))
    if seed.sum()<30: return im
    P=rgb[seed];P=np.unique((P//8).astype(int),axis=0)*8+4
    near=np.zeros((h,w),bool);yy=on&(np.arange(h)[:,None]<h*low);Q=rgb[yy];ok=np.zeros(len(Q),bool)
    for i in range(0,len(P),64): ok|=(np.abs(Q[:,None]-P[None,i:i+64]).sum(2).min(1)<20)
    near[yy]=ok;near|=yy&(S_>.12)&(M>120)&(H>max(150,h0))&(H<min(225,h1));L,n=label(near);keep=set(np.unique(L[seed]))-{0};k=np.isin(L,list(keep))
    v=M/255;lo,hi=np.percentile(v[k],[4,97]);u=((v-lo)/max(hi-lo,.05)).clip(0,1);u=.2+u*.6;t=np.dstack([14+u*62,20+u*172,26+u*165]);q=a.copy();q[k,:3]=t[k];return Image.fromarray(q.clip(0,255).astype('uint8'),'RGBA')
LOW={'d':.72,'e':.6,'f':.72,'g':.72,'h':.72,'j':.62}
def heroparts(p,n):
    r=[]
    for _,c in parts(cut(Image.open(p),hole=.6 if 'archer' in n else .5 if n[-1]=='f' else .8 if n[-1] in 'degh' else .93),.004,PICK.get(n+'_join',3)): r+=[c] if n in PICK.get('nosplit',[]) else split(c)
    return r
def split(c):
    """여럿이 붙어 나온 그림은 머리 수를 세어 한 명씩 가른다"""
    a=np.asarray(c).astype(int);R_,g,b,al=[a[...,i] for i in range(4)];t=(al>0)&(((g>R_+18)&(b>R_+14)&(abs(g-b)<50))|((R_>g*1.55)&(R_>b*1.35)&(R_>60))|((b>R_*1.45)&(b>g*1.12)&(b>90)))
    t=ndimage.binary_opening(t,iterations=2);L,n=label(t);sz=ndimage.sum(t,L,range(1,n+1)) if n else [];K=[i+1 for i,s in enumerate(sz) if s>max(sz)*.45]
    if len(K)<2: return [c]
    # 외투의 푸른색은 머리가 아니다: 바로 위에 다른 머리가 있으면 버린다
    M=ndimage.center_of_mass(t,L,K);wd=[np.ptp(np.nonzero(L==k)[1]) for k in K];top=min(range(len(K)),key=lambda i:M[i][0]);h0=wd[top]
    K=[k for i,k in enumerate(K) if not any(j!=i and 0<M[i][0]-M[j][0]<h0*1.9 and abs(M[i][1]-M[j][1])<h0*.9 for j in range(len(K)))]
    if len(K)<2: return [c]
    C=ndimage.center_of_mass(t,L,K);C=[q for i,q in enumerate(C) if all(abs(q[0]-p[0])+abs(q[1]-p[1])>90 for p in C[:i])]
    if len(C)<2: return [c]
    hw=np.median([np.ptp(np.nonzero(L==k)[1]) for k in K]);yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];D=np.argmin([(xx-x)**2+((yy-y-hw*.55)*.75)**2 for y,x in C],0);o=[]
    for i in sorted(range(len(C)),key=lambda i:(round(C[i][0]/200),C[i][1])):
        m=(D==i)&(al>0);l,k=label(m);s=ndimage.sum(m,l,range(1,k+1));m=l==(int(np.argmax(s))+1);q=a.copy();q[~m]=0;o.append(Image.fromarray(q.astype('uint8'),'RGBA').crop(Image.fromarray((m*255).astype('uint8')).getbbox()))
    return o
def hero(n):
    p=src(n)
    if not p: return
    P=heroparts(p,n)
    order=PICK.get(n+'_order')or list(range(6))
    if not P: return
    base=PICK.get(n+'_h') or P[min(order[0],len(P)-1)].getbbox()[3]
    for i,o in enumerate(order):
        q=P[min(o,len(P)-1)];q=q.crop(q.getbbox());im=shrink(hair(q,PICK.get(n+'_low') or LOW.get(n[-1],.42) if n not in('h_novice','h_knight') else .42,PICK.get(n+'_hmin',140),PICK.get(n+'_hmax',245)) if n[-1] in 'bcdefghij' and n not in('h_archer',) or n in PICK.get('hair',[]) else q,h=max(8,round(70*q.height/base)));SPR[f'{n}_{i}']=(im,teal(im))
def swap(n,o):
    # 같은 직업의 몸에 다른 그림의 얼굴을 옮긴다. 목도리가 이음매를 가린다
    h,i,hx,hy=o['head'];hero(h);hero(o['body']);a=np.asarray(SPR[f'{h}_{i}'][0].convert('RGBA')).copy();r,g,b=[a[...,k].astype(int) for k in range(3)]
    a[hy+2:]=0;yy=np.arange(a.shape[0])[:,None];white=(yy>=hy-3)&(np.minimum(np.minimum(r,g),b)>150)&(np.maximum(np.maximum(r,g),b)-np.minimum(np.minimum(r,g),b)<40);a[white|((yy>=hy-1)&~((g>r+14)&(b>r+10)))]=0
    L,k=label(a[...,3]>0);z=ndimage.sum(a[...,3]>0,L,range(1,k+1));a[L!=int(np.argmax(z))+1]=0;H=Image.fromarray(a);r={}
    for j,(q,x,y) in enumerate(o['at']):
        im=SPR[f"{o['body']}_{q}"][0].convert('RGBA');m=np.asarray(im).copy();R,G,B=[m[...,c].astype(int) for c in range(3)];Y=np.arange(m.shape[0])[:,None]
        X=np.arange(m.shape[1])[None];m[((Y<y-2)&~((X>x+9)&(np.minimum(np.minimum(R,G),B)>105)))|((Y<y+9)&(G>R+22)&(B>R+18)&(abs(G-B)<40)&(G>60))]=0;L,k=label(m[...,3]>0,);z=ndimage.sum(m[...,3]>0,L,range(1,k+1));m[np.isin(L,[t+1 for t,v in enumerate(z) if v<14])]=0;P=20;c=Image.new('RGBA',(im.width+2*P,im.height+P));c.alpha_composite(Image.fromarray(m),(P,P));c.alpha_composite(H,(P+x-hx,P+y-hy));b=c.getbbox();c=c.crop(b);r[f'{n}_{j}']=(c,teal(c))
    return r
def hero1(n):
    o=PICK.get('swap',{}).get(n)
    if o: SPR.clear();return swap(n,o)
    a=PICK.get('alt',{}).get(n);m=a or n;SPR.clear();hero(m);return {k.replace(m+'_',n+'_'):v for k,v in SPR.items()}
def scene(p,W,crop=None,erase=None,paint=None):
    im=Image.open(p).convert('RGB')
    if erase:  # 엉뚱한 푸른 무늬를 둘레 색으로 메운다
        a=np.asarray(im).copy();h,w=a.shape[:2];x0,y0,x1,y1=erase;yy,xx=np.mgrid[0:h,0:w];q=a.astype(int);m=(xx>x0*w)&(xx<x1*w)&(yy>y0*h)&(yy<y1*h)&(q[...,2]>105)&(q[...,2]>q[...,0]+12);m=ndimage.binary_dilation(m,iterations=5)
        i=ndimage.distance_transform_edt(m,return_distances=False,return_indices=True);im=Image.fromarray(a[i[0],i[1]])
        if paint:  # 메우다 잘린 정수리를 머리색 다각형으로 되살린다
            from PIL import ImageDraw
            c,*q=paint;Q=[(x*w,y*h) for x,y in zip(q[::2],q[1::2])];D=ImageDraw.Draw(im);D.polygon(Q,fill=tuple(c));D.line(Q[:-1],fill=(8,24,32),width=4)
    if crop: x,y,k=crop;im=im.crop((int(x*im.width),int(y*im.height),int((x+k)*im.width),int((y+k)*im.height)))
    im=im.resize(W,Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,80,2));return im.quantize(160,dither=0).convert('RGB')
def area(q,w,h,xx,yy):
    if len(q)==4: return (xx>q[0]*w)&(xx<q[2]*w)&(yy>q[1]*h)&(yy<q[3]*h)
    from PIL import ImageDraw
    m=Image.new('L',(w,h));ImageDraw.Draw(m).polygon([(x*w,y*h) for x,y in zip(q[::2],q[1::2])],fill=1);return np.asarray(m)>0
def hairmask(im,o,k):
    """이야기 그림에서 주인공 머리 자리. o=[[x0,y0,x1,y1] 또는 다각형 [x,y,x,y,…](비율)…] 안의 청록 덩어리. k=색 아래, 색 위, 밝기 위, 채도 아래"""
    h0,h1,v1,s0=(k+[.2])[:4];a=np.asarray(im).astype(float);h,w=a.shape[:2];M=a.max(2);d=np.maximum(M-a.min(2),1);r,g,b=a[...,0],a[...,1],a[...,2]
    H=np.where(M==r,((g-b)/d)%6,np.where(M==g,(b-r)/d+2,(r-g)/d+4))*60;yy,xx=np.mgrid[0:h,0:w];box=np.any([area(q,w,h,xx,yy) for q in o],0)
    m=box&(H>h0)&(H<h1)&(d/np.maximum(M,1)>s0)&(M<v1*255)&(M>18);L,n=label(m)
    if not n: return None
    s=ndimage.sum(m,L,range(1,n+1));q=np.isin(L,[i+1 for i,t in enumerate(s) if t>25]);q=ndimage.binary_closing(q,iterations=2)&box&(d/np.maximum(M,1)>min(.45,s0*.6))&(M>14)
    return q,float(np.percentile(M[q],97)/255)
def cgs():
    # 이름 끝의 z는 이번에 고른 그림. cg_endz → cg_end, cg_endcz → cg_endc
    C=PICK.get('cg',{});T={}
    for p in sorted({f[:-7] for f in glob.glob(R+'/cg_*_?.webp') if f[-8]!='x'}):
        n=os.path.basename(p)
        if n[-1]!='z': T.setdefault(n,n)
    for n,o in C.items():
        if o.get('from'): T[n]=o['from']
    out={}
    for n,q in T.items():
        o=C.get(n,{});im=scene(f"{R}/{q}_{o['pick']}.webp" if 'pick' in o else src(q),(1366,781),o.get('crop'),o.get('erase'),o.get('paint'));im.save(f'{A}/cg/{n}.webp',quality=80,method=6)
        if C.get(n,{}).get('hair'):
            m=hairmask(im,o['hair'],o.get('k',[165,212,.6]))
            if m: Image.fromarray((m[0]*255).astype('uint8')).save(f'{A}/cg/{n}_m.webp',lossless=True,method=6);out[n]=round(m[1],2)
    open(OUT+'/js/cgs.js','w').write("'use strict';\n// tools/bake.py가 만든다: 머리색을 바꿀 수 있는 이야기 그림과 머리의 가장 밝은 값\nconst CGS = "+json.dumps(out)+';\n')
def main():
    J=[]
    for c in['novice','knight','archer','mage','drum','priest']:
        J+=[f'h_{c}{k}' for k in['',*'bcdefghij']]
    with Pool() as po:
        for r in po.map(hero1,J,chunksize=2): SPR.update(r)
    # 머리 장식: 전신용과 얼굴용 두 크기
    for k,w in {'cat':.95,'ribbon':.7,'crown':.62,'flower':1.02,'witch':1.35,'straw':1.45,'goggle':1,'halo':.95,'horn':.95,'bell':.5}.items():
        if src('ac_'+k):
            im=cut(Image.open(src('ac_'+k)))
            im=im.crop(im.getbbox());top={'cat':.27,'horn':.36,'flower':.5,'ribbon':.5,'goggle':.5}.get(k)
            if top: im=im.crop((0,0,im.width,int(im.height*top)))
            if k=='cat':
                a=np.asarray(im).copy();a[a[...,2]>a[...,0]*1.3+12]=0;im=Image.fromarray(a)
            if k=='horn':  # 사이에 낀 붉은 공은 지운다
                a=np.asarray(im).copy();a[(a[...,0]>a[...,2]*1.25)]=0;im=Image.fromarray(a)
            if k=='halo':  # 고리는 직접 그린다
                from PIL import ImageDraw
                im=Image.new('RGBA',(400,130));d=ImageDraw.Draw(im);d.ellipse((4,4,396,126),fill=(200,130,20,255));d.ellipse((12,10,388,112),fill=(255,214,80,255));d.ellipse((30,18,370,96),fill=(255,246,190,255));d.ellipse((56,34,344,92),fill=(0,0,0,0))
            SPR['ac_'+k]=(shrink(im,w=round(34*w),cols=24),None);SPR[f'ac_{k}_b']=(shrink(im,w=round(PICK.get('head',170)*w),cols=48),None)
    H=json.load(open(OUT+'/tools/sizes.json'))
    for n,h in H['one'].items():
        p=src(n)
        if p:
            im=cut(Image.open(p));ps=parts(im,.0008,9);im=max(ps,key=lambda t:t[1].getbbox() and np.count_nonzero(np.asarray(t[1])[...,3]))[1] if ps and n not in PICK.get('whole',[]) else im
            im=shrink(im,h=h,cols=64 if h>120 else 40)
            if n in PICK.get('flip',[]): im=im.transpose(Image.FLIP_LEFT_RIGHT)
            SPR[n]=(im,None)
    for n,names in H['sheet'].items():
        if n[0]=='p':  # 소품은 하나씩 뽑은 것을 먼저 쓴다
            for nm,h in names:
                if src(nm):
                    ps=parts(cut(Image.open(src(nm))),.002,9)
                    if ps: SPR[nm]=(shrink(max(ps,key=lambda t:np.count_nonzero(np.asarray(t[1])[...,3]))[1],h=h),None)
        p=src(n)
        if not p: continue
        P=parts(cut(Image.open(p)),.0016,PICK.get(n+'_join',3));mp=PICK.get(n+'_map')
        for i,(nm,h) in enumerate(names):
            j=mp[i] if mp else (None if n[0]=='p' else i)
            if j is not None and j<len(P) and nm not in SPR: SPR[nm]=(shrink(P[j][1],h=h),None)
    for n in H['icons']:
        p=src(n)
        if not p: continue
        P=parts(cut(Image.open(p)),.004,3);mp=PICK.get(n+'_map') or range(min(9,len(P)))
        for i,j in enumerate(mp):
            if j<len(P):
                q=P[j][1];q=q.crop(q.getbbox());k=36/max(q.size);SPR[f'{n}_{i}']=(shrink(q,h=max(6,q.height*k),cols=24),None)
    for i in range(1,7):
        p=src(f'tl{i}x') or src(f'tl{i}')
        if p and PICK.get(f'tl{i}_use'): p=f"{R}/{PICK[f'tl{i}_use']}.webp"
        if p:
            im=max(parts(cut(Image.open(p)),.002,3),key=lambda t:t[1].width)[1];b=im.getbbox();im=im.crop(b);c=PICK.get(f'tl{i}_crop')
            c=c or [0,0,1,1];im=shrink(im,h=round(62/(c[3]-c[1])),cols=40)
            SPR[f'tl{i}']=(im.crop((int(im.width*c[0]),int(im.height*c[1]),int(im.width*c[2]),int(im.height*c[1])+62)),None)
    for p in sorted(q for q in glob.glob(R+'/fx_*_0.webp') if not q.endswith('x_0.webp')):
        n=os.path.basename(p)[:-7];im=Image.open(src(n)).convert('RGB')
        if np.asarray(im)[:8].mean()>150: im=cut(im);z=Image.new('RGBA',im.size,(0,0,0,255));z.alpha_composite(im);im=z.convert('RGB')
        im=im.resize((256,256),Image.BOX);a=np.asarray(im).astype(float);g=np.median(np.concatenate([a[:4].reshape(-1,3),a[-4:].reshape(-1,3)]),0);a=(a-g-12).clip(0)*255/(243-g.max())
        yy,xx=np.mgrid[0:256,0:256];e=np.minimum.reduce([xx,yy,255-xx,255-yy])/16.0;a*=e.clip(0,1)[...,None];a=a[:,::-1] if n in PICK.get('flip',[]) else a;SPR[n]=(Image.fromarray(a.clip(0,255).astype('uint8')).quantize(64,dither=0).convert('RGB').convert('RGBA'),None)
    for n,(q,h) in {'i_shard':('fx_ice',30),'i_shell':('m_clam',28)}.items():
        if n not in SPR and src(q): SPR[n]=(shrink(cut(Image.open(src(q))),h=h,cols=24),None)
    pack()
    for d,w in(('bg',None),('cg',None),('port',None)): os.makedirs(f'{A}/{d}',exist_ok=True)
    for p in sorted({f[:-7] for f in glob.glob(R+'/bg*_?.webp')}):
        n=os.path.basename(p);scene(src(n),(1560,892)).save(f'{A}/bg/{n}.webp',quality=80,method=6)
    cgs()
    if os.path.exists(f'{A}/cg/cg_land.webp'): Image.open(f'{A}/cg/cg_land.webp').resize((1560,892),Image.LANCZOS).save(f'{A}/bg/bg6_r.webp',quality=80)
    for p in sorted({f[:-7] for f in glob.glob(R+'/p_*_?.webp') if f[-8]!='x'}):
        n=os.path.basename(p);im=Image.open(src(n));c=PICK.get(n+'_crop') or 1;im=im.crop((0,0,im.width,int(im.height*c)));shrink(cut(im,hole=.5 if n[:6]=='p_hero' else .93),h=350,cols=96).save(f'{A}/port/{n}.webp',lossless=True)
def pack():
    items=sorted(SPR.items(),key=lambda t:-t[1][0].height);sheets=[];S=2048;at={};cur=None
    for n,(im,ax) in items:
        w,h=im.size
        if cur and cur['x']+w+2>S: cur['x']=0;cur['y']+=cur['rh']+2;cur['rh']=0
        if not cur or cur['y']+h+2>S: cur=dict(im=Image.new('RGBA',(S,S)),x=0,y=0,rh=0);sheets.append(cur)
        cur['im'].paste(im,(cur['x'],cur['y']));at[n]=[len(sheets)-1,cur['x'],cur['y'],w,h]+([round(ax,1)] if ax is not None else []);cur['x']+=w+2;cur['rh']=max(cur['rh'],h)
    for i,s in enumerate(sheets): s['im'].crop((0,0,S,s['y']+s['rh']+2)).save(f'{A}/sheet{i}.webp',lossless=True,method=6)
    open(OUT+'/js/atlas.js','w').write('// tools/bake.py가 만든다. [장, x, y, 너비, 높이, 기준x]\nconst SHEETS='+json.dumps([f'sheet{i}.webp' for i in range(len(sheets))])+';\nconst ATLAS={\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in sorted(at.items()))+'\n};\n');print(len(at),'sprites',len(sheets),'sheets')
if __name__=='__main__': main()

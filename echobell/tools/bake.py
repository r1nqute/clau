#!/usr/bin/env python3
"""(numpy, pillow, scipy 필요) 뽑은 그림을 게임용으로 굽는다: 바탕을 지우고, 도트 1칸 = 화면 1픽셀이 되게 줄이고, 색 수를 줄여 한 장(아틀라스)에 모은다.
bake.py <뽑은 그림 폴더> <게임 폴더>"""
import sys,os,json,glob
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage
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
    L,n=label(d);edge=set(L[0])|set(L[-1])|set(L[:,0])|set(L[:,-1]);edge.discard(0)
    out=np.isin(L,list(edge))
    # 안쪽에 갇힌 넓은 순백 구멍도 지운다 (팔과 몸 사이 등)
    pure=np.abs(a-bg).max(2)<9
    for i in range(1,n+1):
        if i in edge: continue
        q=L==i;c=q.sum()
        if 60<c<6000 and pure[q].mean()>hole or 6000<=c<30000 and pure[q].mean()>.95: out|=q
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
def hair(im):
    """잘못 나온 붉은 머리를 주인공의 청록으로 물들인다 (밝기는 그대로)"""
    a=np.asarray(im.convert('RGBA')).astype(float);r,g,b=a[...,0],a[...,1],a[...,2];m=(r>g*1.55)&(r>b*1.35)&(r>45);m[int(im.height*.5):]=0
    v=r/255;t=np.dstack([20+v*60,38+v*150,46+v*140]);a[...,:3]=np.where(m[...,None],t*np.minimum(1,.35+v)[...,None],a[...,:3]);return Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA')
def heroparts(p,n):
    r=[]
    for _,c in parts(cut(Image.open(p),hole=.6 if 'archer' in n else .93),.004,PICK.get(n+'_join',3)): r+=split(c)
    return r
def split(c):
    """여럿이 붙어 나온 그림은 머리 수를 세어 한 명씩 가른다"""
    a=np.asarray(c).astype(int);R_,g,b,al=[a[...,i] for i in range(4)];t=(al>0)&(((g>R_+18)&(b>R_+14)&(abs(g-b)<50))|((R_>g*1.55)&(R_>b*1.35)&(R_>60)))
    t=ndimage.binary_opening(t,iterations=2);L,n=label(t);sz=ndimage.sum(t,L,range(1,n+1)) if n else [];K=[i+1 for i,s in enumerate(sz) if s>max(sz)*.45]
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
        q=P[min(o,len(P)-1)];q=q.crop(q.getbbox());im=shrink(hair(q) if n in PICK.get('hair',[]) else q,h=max(8,round(70*q.height/base)));SPR[f'{n}_{i}']=(im,teal(im))
def main():
    for c in['novice','knight','archer','mage','drum','priest']:
        for k in['',*'bcdefghij']: hero(f'h_{c}{k}')
    # 머리 장식: 전신용과 얼굴용 두 크기
    for k,w in {'cat':.95,'ribbon':.7,'crown':.62,'flower':1.02,'witch':1.35,'straw':1.45,'goggle':1,'halo':.95,'horn':.95,'bell':.5}.items():
        if src('ac_'+k):
            im=cut(Image.open(src('ac_'+k)));SPR['ac_'+k]=(shrink(im,w=round(34*w),cols=24),None);SPR[f'ac_{k}_b']=(shrink(im,w=round(PICK.get('head',170)*w),cols=48),None)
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
    for p in sorted({f[:-7] for f in glob.glob(R+'/bg*_?.webp')+glob.glob(R+'/cg_*_?.webp')}):
        n=os.path.basename(p);im=Image.open(src(n)).convert('RGB');W=(1560,892) if n[0]=='b' else (1366,781)
        im=im.resize(W,Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,80,2));q=im.quantize(160,dither=0).convert('RGB');q.save(f"{A}/{'bg' if n[0]=='b' else 'cg'}/{n}.webp",quality=80,method=6)
    if os.path.exists(f'{A}/cg/cg_land.webp'): Image.open(f'{A}/cg/cg_land.webp').resize((1560,892),Image.LANCZOS).save(f'{A}/bg/bg6_r.webp',quality=80)
    for p in sorted({f[:-7] for f in glob.glob(R+'/p_*_?.webp') if f[-8]!='x'}):
        n=os.path.basename(p);im=Image.open(src(n));c=PICK.get(n+'_crop') or 1;im=im.crop((0,0,im.width,int(im.height*c)));shrink(cut(im),h=350,cols=96).save(f'{A}/port/{n}.webp',lossless=True)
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

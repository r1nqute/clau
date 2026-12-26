"""BVH 읽기와 순운동학 (numpy)."""
import numpy as np, re
class BVH: pass
def load(path):
    t=open(path).read().split('MOTION')
    toks=t[0].split(); i=0; names=[];parents=[];offs=[];chans=[];stack=[];ends=[]
    cur=-1
    while i<len(toks):
        k=toks[i]
        if k in('ROOT','JOINT'):
            names.append(toks[i+1]); parents.append(cur); offs.append(None); chans.append([]); cur=len(names)-1; ends.append(None); i+=2
        elif k=='End': # End Site { OFFSET x y z }
            j=i+4; ends[cur]=[float(x) for x in toks[j:j+3]]; i=j+4
        elif k=='{': stack.append(cur); i+=1
        elif k=='}': cur=parents[cur] if cur>=0 else -1; i+=1
        elif k=='OFFSET': offs[cur]=[float(x) for x in toks[i+1:i+4]]; i+=4
        elif k=='CHANNELS': n=int(toks[i+1]); chans[cur]=toks[i+2:i+2+n]; i+=2+n
        else: i+=1
    m=t[1].split('\n'); L=[x for x in m if x.strip()]
    nf=int(L[0].split(':')[1]); ft=float(L[1].split(':')[1])
    data=np.fromstring(' '.join(L[2:2+nf]),sep=' ').reshape(nf,-1)
    b=BVH(); b.names=names;b.parents=parents;b.offs=np.array(offs);b.chans=chans;b.ends=ends;b.ft=ft;b.data=data;b.nf=nf
    return b
def rot(ax,a):
    c,s=np.cos(a),np.sin(a); o=np.ones_like(c); z=np.zeros_like(c)
    M={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax]
    return np.moveaxis(np.array(M),-1,0)
def fk(b,step=1,scale=0.05644):  # cgspeed BVH 단위 -> m 대략값
    D=b.data[::step]; n=len(D); J=len(b.names); GR=np.zeros((n,J,3,3)); GP=np.zeros((n,J,3)); LR=np.zeros((n,J,3,3)); k=0
    for j in range(J):
        R=np.tile(np.eye(3),(n,1,1)); P=np.tile(b.offs[j],(n,1)).astype(float)
        for c in b.chans[j]:
            v=D[:,k]; k+=1
            if c.endswith('position'): 
                P[:,'XYZ'.index(c[0])]=v if b.parents[j]<0 else P[:,'XYZ'.index(c[0])]+0
            else: R=R@rot(c[0],np.radians(v))
        LR[:,j]=R
        p=b.parents[j]
        if p<0: GR[:,j]=R; GP[:,j]=P
        else: GR[:,j]=GR[:,p]@R; GP[:,j]=GP[:,p]+np.einsum('nij,j->ni',GR[:,p],b.offs[j])
    return LR,GR,GP*scale

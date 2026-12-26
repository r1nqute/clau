"""모션 클립 훑어보기: 길이, 속도, 손 높이, 튀기는 손. motion_scan.py <이름...>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import skel as K, retarget as R
SP = '/tmp/claude-0/s/574339563654/scratchpad'
# 정규화 뼈대(다리 길이 1 기준, 188cm 선수의 비율)
OFF = dict(hips=(0, 0, 0), spineA=(0, .085, -.01), spineB=(0, .12, 0), chest=(0, .13, 0), neck=(0, .27, -.02), head=(0, .13, .02), clavL=(.02, .20, 0), armL=(.185, .02, -.01), foreL=(.335, 0, 0), handL=(.295, 0, 0), clavR=(-.02, .20, 0), armR=(-.185, .02, -.01), foreR=(-.335, 0, 0), handR=(-.295, 0, 0),
           thighL=(.095, 0, 0), shinL=(0, -.5, 0), footL=(0, -.5, 0), toeL=(0, -.075, .155), thighR=(-.095, 0, 0), shinR=(0, -.5, 0), footR=(0, -.5, 0), toeR=(0, -.075, .155))
OFFA = np.array([OFF[j] for j in K.JOINTS])
def fk(L, root):
    n = len(L); GQ = np.zeros((n, 22, 4)); GP = np.zeros((n, 22, 3)); GQ[:, 0] = L[:, 0]; GP[:, 0] = root
    for i in range(1, 22): p = K.JPAR[i]; GQ[:, i] = K.qmul(GQ[:, p], L[:, i]); GP[:, i] = GP[:, p]+K.qrot(GQ[:, p], np.broadcast_to(OFFA[i], (n, 3)))
    return GQ, GP
def smooth(x, s):
    from scipy.ndimage import gaussian_filter1d
    return gaussian_filter1d(x, s, axis=0, mode='nearest')
def facing(GQ):
    f = K.qrot(GQ[:, 0], np.broadcast_to([0, 0, 1.], (len(GQ), 3)))*.6+K.qrot(GQ[:, 3], np.broadcast_to([0, 0, 1.], (len(GQ), 3)))*.4; f[:, 1] = 0; f = smooth(f, 2.5); return f/np.linalg.norm(f, axis=1, keepdims=True)
def clip(name, step=4):
    d = R.load(f'{SP}/src/cmu/{name}.bvh', step); GQ, GP = fk(d['L'], d['root']); return d, GQ, GP
if __name__ == '__main__':
    for nm in sys.argv[1:]:
        d, GQ, GP = clip(nm); fps = d['fps']; h = smooth(d['root'], 2); v = np.gradient(h, axis=0)*fps*.95; sp = np.hypot(v[:, 0], v[:, 2]); f = facing(GQ); fw = v[:, 0]*f[:, 0]+v[:, 2]*f[:, 2]; hl = GP[:, 9, 1]*.95; hr = GP[:, 13, 1]*.95; yaw = np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
        print(nm, f'{len(GP)/fps:.1f}s 속도 {np.percentile(sp, 50):.1f}/{sp.max():.1f} 전진 {np.percentile(fw, 5):.1f}..{np.percentile(fw, 95):.1f} 회전 {np.degrees(yaw[-1]-yaw[0]):.0f} 골반 {h[:, 1].min()*.95:.2f}..{h[:, 1].max()*.95:.2f} 왼손 {np.percentile(hl, 5):.2f}~{np.percentile(hl, 95):.2f} 오른손 {np.percentile(hr, 5):.2f}~{np.percentile(hr, 95):.2f}')

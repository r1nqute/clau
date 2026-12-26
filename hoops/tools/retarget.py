"""CMU BVH -> 표준 관절 회전."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import skel as K
MAP = {'hips': ['Hips'], 'spineA': ['LowerBack'], 'spineB': ['Spine'], 'chest': ['Spine1'], 'neck': ['Neck', 'Neck1'], 'head': ['Head'],
       'clavL': ['LeftShoulder'], 'armL': ['LeftArm'], 'foreL': ['LeftForeArm'], 'handL': ['LeftHand'], 'clavR': ['RightShoulder'], 'armR': ['RightArm'], 'foreR': ['RightForeArm'], 'handR': ['RightHand'],
       'thighL': ['LHipJoint', 'LeftUpLeg'], 'shinL': ['LeftLeg'], 'footL': ['LeftFoot'], 'toeL': ['LeftToeBase'], 'thighR': ['RHipJoint', 'RightUpLeg'], 'shinR': ['RightLeg'], 'footR': ['RightFoot'], 'toeR': ['RightToeBase']}
def _dirfix(a, b):
    a = a/np.linalg.norm(a); b = b/np.linalg.norm(b); v = np.cross(a, b); c = a@b; k = np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+k+k@k/(1+c)
def load(path, step=4):
    """-> dict(L=(n,22,4) 로컬 회전, root=(n,3) 엉덩이 중점 위치(다리 길이=1로 나눔), fps)"""
    import bvh
    b = bvh.load(path); LR, GR, GP = bvh.fk(b, step); GR = GR[1:]; GP = GP[1:]; N = {n: i for i, n in enumerate(b.names)}
    # 원본 뼈의 기준 방향이 표준(정확한 T자)과 조금 다르므로 관절마다 보정
    off = {n: b.offs[N[n]] for n in b.names}; fix = {}
    for k, sg in (('Left', 1), ('Right', -1)):
        s = k[0]
        fix['thigh'+s] = _dirfix(np.array([0, -1., 0]), off[k+'Leg']); fix['shin'+s] = _dirfix(np.array([0, -1., 0]), off[k+'Foot'])
        fix['arm'+s] = _dirfix(np.array([1.*sg, 0, 0]), off[k+'ForeArm']); fix['fore'+s] = _dirfix(np.array([1.*sg, 0, 0]), off[k+'Hand'])
        f = off[k+'ToeBase']; y = np.arctan2(f[0], f[2]); fix['foot'+s] = fix['toe'+s] = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    n = len(GR); G = np.zeros((n, 22, 4))
    for i, j in enumerate(K.JOINTS):
        R = GR[:, N[MAP[j][-1]]]
        if j in fix: R = R @ fix[j]
        G[:, i] = K.qfrommat(R)
    L = G.copy()
    for i in range(22):
        if K.JPAR[i] >= 0: L[:, i] = K.qmul(K.qinv(G[:, K.JPAR[i]]), G[:, i])
    for i in range(22):  # 부호 연속
        for t in range(1, n):
            if (L[t, i]*L[t-1, i]).sum() < 0: L[t, i] *= -1
    hip = (GP[:, N['LeftUpLeg']] + GP[:, N['RightUpLeg']])/2
    leg = (np.linalg.norm(off['LeftLeg'])+np.linalg.norm(off['LeftFoot']))*0.05644
    # 발목 최저점으로 바닥 높이 추정
    foot = np.minimum(GP[:, N['LeftToeBase'], 1], GP[:, N['RightToeBase'], 1]); g = np.percentile(foot, 5)
    root = hip.copy(); root[:, 1] -= g
    return dict(L=L, root=root/leg, leg=leg, fps=1/(b.ft*step), toe=(GP[:, N['LeftToeBase']], GP[:, N['RightToeBase']]), ground=g)

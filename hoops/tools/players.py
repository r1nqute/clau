"""선수 네 명의 체형. 얼굴 세부는 face.py에서 사진에 맞춰 다시 변형한다."""
import human as H
def _m(**k): return H.macro(**k)
ATH = {'torso/torso-vshape-incr': .35, 'arms/l-upperarm-shoulder-muscle-incr': .35, 'neck/neck-scale-horiz-incr': .15,
       'hands/l-hand-fingers-length-incr': .35, 'stomach/stomach-tone-incr': .5, 'buttocks/buttocks-volume-incr': .15}
PLAYERS = {
 # 슈터: 191cm, 마르고 어깨가 넓다
 'shooter': dict(height=1.91, t={**_m(muscle=.66, weight=.40, height=.80, prop=.78, race=(0, 1, 0)), **ATH,
    'arms/l-lowerarm-scale-vert-incr': .25, 'hands/l-hand-scale-incr': .25, 'head/head-scale-vert-decr': .05}),
 # 드리블러: 184cm, 낮은 무게중심과 굵은 하체
 'dribbler': dict(height=1.84, t={**_m(muscle=.78, weight=.42, height=.66, prop=.80, race=(.72, 0, .28)), **ATH,
    'legs/l-lowerleg-muscle-incr': .45, 'legs/l-upperleg-muscle-incr': .35, 'hands/l-hand-scale-incr': .30}),
 # 덩커: 201cm, 폭발적인 윙
 'dunker': dict(height=2.01, t={**_m(muscle=.92, weight=.46, height=.86, prop=.85, race=(1, 0, 0)), **ATH,
    'arms/l-upperarm-muscle-incr': .35, 'arms/l-lowerarm-scale-vert-incr': .35, 'legs/l-lowerleg-muscle-incr': .40, 'hands/l-hand-scale-incr': .45,
    'torso/torso-muscle-pectoral-incr': .30, 'torso/torso-muscle-dorsi-incr': .30}),
 # 블로커: 213cm, 두껍고 긴 팔
 'blocker': dict(height=2.13, t={**_m(muscle=.80, weight=.56, height=.94, prop=.62, race=(0, 0, 1)), **ATH,
    'arms/l-lowerarm-scale-vert-incr': .55, 'arms/l-upperarm-scale-vert-incr': .25, 'hands/l-hand-scale-incr': .55, 'legs/l-lowerleg-scale-vert-incr': .15}),
}

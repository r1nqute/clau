#!/usr/bin/env python3
"""AI Horde(여럿이 그래픽 카드를 나눠 쓰는 그림 서버)에 그림을 부탁하고, 끝나는 대로 받는다. 익명 열쇠를 쓴다.

쓰는 법: python3 horde.py <작업표.tsv> <받을폴더> [동시에 부탁할 수] [그림마다 몇 장]

작업표 한 줄: 열쇠 <탭> 모양 <탭> 프롬프트 [<탭> 이 그림만의 장수] [<탭> 이 그림만 빼고 싶은 것]
  모양: p 세로, s 가로, w 넓은 가로, t 아주 긴 세로, q 정사각
  프롬프트 안의 {이름} 은 작업표와 같은 폴더의 cast.tsv 에 적은 생김새로 바뀐다.
작업표를 고치면 다음 바퀴부터 반영된다. 줄을 지우면 아직 못 받은 부탁도 거둬들인다. <받을폴더>/<열쇠>__<장>.webp 가 이미 있으면 건너뛴다.
작업표 여러 개를 쉼표로 이어 적을 수 있다. 파일 이름이 STOP 인 파일이 받을폴더에 생기면 멈춘다."""
import json, os, re, subprocess, sys, time

JOBS, OUT = sys.argv[1].split(','), sys.argv[2]
MAXC = int(sys.argv[3]) if len(sys.argv) > 3 else 8
TAKES = int(sys.argv[4]) if len(sys.argv) > 4 else 2
os.makedirs(OUT, exist_ok=True)
API = 'https://aihorde.net/api/v2/generate/'
HEAD = ['-H', 'Client-Agent: illust-batch:1.0:none']
SIZE = {'p': (832, 1216), 's': (1216, 832), 'w': (1344, 768), 't': (704, 1408), 'q': (1024, 1024)}
MODEL = 'Anima-Turbo-v1.1'
STYLE = 'masterpiece, best quality, score_7, safe, anime key visual, clean lineart, cel shading, cinematic lighting, '
NEG = ('worst quality, low quality, bad anatomy, bad hands, extra fingers, missing fingers, extra arms, text, speech bubble, watermark, '
       'signature, logo, nsfw, revealing clothes, photorealistic, 3d')


def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def curl(args, sec=60): return subprocess.run(['curl', '-sS', '-m', str(sec)] + args, capture_output=True, text=True).stdout
def path(k, i): return os.path.join(OUT, f'{k}__{i}.webp')


def cast():
    c = {}
    for j in JOBS:
        f = os.path.join(os.path.dirname(os.path.abspath(j)), 'cast.tsv')
        if os.path.exists(f):
            for ln in open(f, encoding='utf8'):
                if ln.strip() and not ln.startswith('#'):
                    k, v = ln.rstrip('\n').split('\t')[:2]; c[k] = v
    return c


def load():
    c, want = cast(), []
    for f in JOBS:
        for ln in open(f, encoding='utf8'):
            if not ln.strip() or ln.startswith('#'): continue
            p = ln.rstrip('\n').split('\t')
            n = int(p[3]) if len(p) > 3 and p[3].strip() else TAKES
            neg = p[4] if len(p) > 4 else ''
            text = re.sub(r'\{(\w+)\}', lambda m: c.get(m[1], m[0]), p[2])
            if re.search(r'\{\w+\}', text): log('모르는 이름', p[0], text[:80]); continue
            want += [((p[0], i), p[1], text, neg) for i in range(1, n + 1)]
    return sorted(want, key=lambda w: w[0][1])          # 모든 그림의 첫 장부터


def ask(kind, prompt, neg):
    w, h = SIZE[kind]
    style = STYLE + ('one single continuous scene, ' if kind in 'tpq' else '')      # 위를 비운 그림은 여러 칸으로 쪼개지기 쉽다
    body = {'prompt': style + prompt + ' ### ' + NEG + (', ' + neg if neg else ''), 'models': [MODEL], 'nsfw': False, 'censor_nsfw': True, 'r2': True,
            'trusted_workers': False, 'slow_workers': True,
            'params': {'sampler_name': 'k_euler_a', 'cfg_scale': 1, 'steps': 12, 'width': w, 'height': h, 'n': 1, 'karras': False}}
    r = curl(['-X', 'POST', API + 'async', '-H', 'Content-Type: application/json', '-H', 'apikey: 0000000000'] + HEAD + ['--data', json.dumps(body)])
    try: return json.loads(r)['id']
    except Exception: log('거절', r[:200]); return None


# 부탁해 둔 번호를 적어 두어, 껐다 켜도 순서를 잃지 않는다
MEMO = os.path.join(OUT, '.run.json')
try: run = {tuple(k): v for k, v in json.load(open(MEMO))}
except Exception: run = {}
bad, told = {}, 0
def memo(): json.dump([[list(k), v] for k, v in run.items()], open(MEMO, 'w'))
while True:
    if os.path.exists(os.path.join(OUT, 'STOP')): log('멈춤'); break
    want = load(); keep = {w[0] for w in want}
    for key in [k for k in run if k not in keep]:          # 이제 필요 없는 부탁은 취소해서, 남의 차례를 막지 않는다
        curl(['-X', 'DELETE', API + 'status/' + run[key][0]] + HEAD); log('취소', *key); del run[key]; memo(); time.sleep(.5)
    todo = [w for w in want if not os.path.exists(path(*w[0])) and w[0] not in run and bad.get(w[0], 0) < 6]
    if not todo and not run: log('끝'); break
    for key, kind, prompt, neg in todo[:max(0, MAXC - len(run))]:
        i = ask(kind, prompt, neg)
        if not i: time.sleep(8); break
        run[key] = [i, time.time()]; memo(); time.sleep(1.2)
    spots = []
    for key in list(run):
        try: d = json.loads(curl([API + 'check/' + run[key][0]] + HEAD))
        except Exception: continue
        if d.get('done'):
            try:
                g = json.loads(curl([API + 'status/' + run[key][0]] + HEAD))['generations'][0]
                if g.get('censored'): raise RuntimeError('가려짐')
                tmp = path(*key) + '.part'
                curl(['-o', tmp, g['img']], 120)
                if os.path.getsize(tmp) < 8000: os.remove(tmp); raise RuntimeError('너무 작음')
                os.replace(tmp, path(*key))
                log('받음', *key, f'{time.time() - run[key][1]:.0f}초')
            except Exception as e: bad[key] = bad.get(key, 0) + 1; log('실패', *key, e)
            del run[key]
        elif d.get('faulted') or 'message' in d or time.time() - run[key][1] > 7200:
            bad[key] = bad.get(key, 0) + 1; log('다시', *key, str(d)[:120]); del run[key]
        else: spots.append(d.get('queue_position') or 0)
        time.sleep(0.7)
    memo()
    if spots and time.time() - told > 120: told = time.time(); log('기다림', len(spots), '건, 앞에 남은 순서', min(spots), '~', max(spots))
    time.sleep(5)

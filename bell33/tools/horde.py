#!/usr/bin/env python3
# AI Horde(여럿이 그래픽 카드를 나눠 쓰는 그림 서버)에 그림을 부탁하고, 끝나는 대로 받는다. 익명 열쇠를 쓴다.
# 사용: python3 horde.py jobs.tsv 받을폴더 [동시에 부탁할 수] [그림마다 몇 장]
# jobs.tsv 한 줄: 열쇠 <탭> 모양(p 세로 인물, s 가로 장면, t 아주 긴 세로, q 정사각) <탭> 프롬프트 [<탭> 이 그림만의 장수]
import json, os, subprocess, sys, time
JOBS, OUT = sys.argv[1], sys.argv[2]
MAXC = int(sys.argv[3]) if len(sys.argv) > 3 else 8
TAKES = int(sys.argv[4]) if len(sys.argv) > 4 else 2
os.makedirs(OUT, exist_ok=True)
API = 'https://aihorde.net/api/v2/generate/'
HEAD = ['-H', 'Client-Agent: illust-batch:1.0:none']
SIZE = {'p': (832, 1216), 's': (1216, 832), 't': (704, 1408), 'q': (1024, 1024)}
MODEL = 'Anima-Turbo-v1.1'
STYLE = 'masterpiece, best quality, score_7, safe, anime key visual, clean lineart, cinematic lighting, '
NEG = 'worst quality, low quality, bad anatomy, bad hands, extra fingers, text, watermark, signature, logo, nsfw, revealing clothes, photorealistic, 3d'

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def curl(args, sec=60): return subprocess.run(['curl', '-sS', '-m', str(sec)] + args, capture_output=True, text=True).stdout
def path(k, i): return os.path.join(OUT, f'{k}__{i}.webp')
def load():
    want = []
    for ln in open(JOBS, encoding='utf8'):
        if not ln.strip() or ln.startswith('#'): continue
        p = ln.rstrip('\n').split('\t')
        n = int(p[3]) if len(p) > 3 and p[3].strip() else TAKES
        want += [((p[0], i), p[1], p[2]) for i in range(1, n + 1)]
    return sorted(want, key=lambda w: w[0][1])          # 모든 그림의 첫 장부터
def ask(kind, prompt):
    w, h = SIZE[kind]
    body = {'prompt': STYLE + prompt + ' ### ' + NEG, 'models': [MODEL], 'nsfw': False, 'censor_nsfw': True, 'r2': True,
            'trusted_workers': False, 'slow_workers': True,
            'params': {'sampler_name': 'k_euler_a', 'cfg_scale': 1, 'steps': 12, 'width': w, 'height': h, 'n': 1, 'karras': False}}
    r = curl(['-X', 'POST', API + 'async', '-H', 'Content-Type: application/json', '-H', 'apikey: 0000000000'] + HEAD + ['--data', json.dumps(body)])
    try: return json.loads(r)['id']
    except Exception: log('거절', r[:200]); return None

run, bad = {}, {}
while True:
    todo = [w for w in load() if not os.path.exists(path(*w[0])) and w[0] not in run and bad.get(w[0], 0) < 6]
    if not todo and not run: log('끝'); break
    for key, kind, prompt in todo[:max(0, MAXC - len(run))]:
        i = ask(kind, prompt)
        if not i: time.sleep(8); break
        run[key] = [i, time.time()]; time.sleep(1.2)
    for key in list(run):
        try: d = json.loads(curl([API + 'check/' + run[key][0]] + HEAD))
        except Exception: continue
        if d.get('done'):
            try:
                g = json.loads(curl([API + 'status/' + run[key][0]] + HEAD))['generations'][0]
                if g.get('censored'): raise RuntimeError('가려짐')
                curl(['-o', path(*key), g['img']], 120)
                if os.path.getsize(path(*key)) < 8000: os.remove(path(*key)); raise RuntimeError('너무 작음')
                log('받음', *key, f'{time.time() - run[key][1]:.0f}초')
            except Exception as e: bad[key] = bad.get(key, 0) + 1; log('실패', *key, e)
            del run[key]
        elif d.get('faulted') or 'message' in d or time.time() - run[key][1] > 1500:
            bad[key] = bad.get(key, 0) + 1; log('다시', *key, str(d)[:120]); del run[key]
        time.sleep(0.7)
    time.sleep(6)

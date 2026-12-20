# AI Horde 익명 큐로 그림을 여러 장 동시에 요청하고, 끝나는 대로 받는다.
# 사용: python3 horde.py jobs.tsv outdir [동시 요청 수]
# jobs.tsv: key \t kind(p=세로 인물, s=가로 장면, q=정사각) \t prompt(태그) \t negative(생략 가능) \t 모델(쉼표로, 생략 가능)
import subprocess, sys, os, time, json
jobs_f, out = sys.argv[1], sys.argv[2]
MAXC = int(sys.argv[3]) if len(sys.argv) > 3 else 6
os.makedirs(out, exist_ok=True)
state_f = os.path.join(out, '_state.json')
state = json.load(open(state_f)) if os.path.exists(state_f) else {}
H = ['-H', 'Client-Agent: awakened-game:1.0:none']
SIZE = {'p': (832, 1024), 's': (1024, 768), 'q': (896, 896)}
NEG = 'lowres, worst quality, bad anatomy, bad hands, extra fingers, text, watermark, signature, logo, username, blurry, jpeg artifacts, nsfw, nude, cleavage, revealing clothes, open shirt, midriff, bare thighs, gore'
ANIME_ONLY = {"Animagine XL", "Hassaku XL", "Nova Anime XL", "Nova Flat XL"}  # 이 모델들만 쓰는 그림은 clip skip 2로 그린다
ANI = ["AlbedoBase XL (SDXL)", "AlbedoBase XL 3.1", "Animagine XL", "Nova Anime XL", "Hassaku XL", "Nova Flat XL"]  # 일러스트리어스·애니 계열. 노출 쪽으로 치우쳐 검열에 자주 걸리는 모델은 뺐다. 검열만 하는 일꾼은 blacklist.json으로 뺀다
MODELS = [ANI, ANI, ANI]
BL_F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blacklist.json')
CEN, OKW = {}, {}
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def blacklist(wid):
    try: bl = json.load(open(BL_F))
    except Exception: bl = []
    if wid and wid not in bl: bl.append(wid); json.dump(bl, open(BL_F, 'w')); log('blacklisted', wid)
def curl(args, timeout=40):
    r = subprocess.run(['curl', '-sS', '-m', str(timeout)] + args, capture_output=True, text=True)
    return r.stdout
def load():
    L = []
    for ln in open(jobs_f, encoding='utf8'):
        if not ln.strip() or ln.startswith('#'): continue
        parts = ln.rstrip('\n').split('\t')
        k, kind, p = parts[0], parts[1], parts[2]
        neg = parts[3] if len(parts) > 3 and parts[3] else ''
        mods = [m.strip() for m in parts[4].split(',') if m.strip()] if len(parts) > 4 else []  # 이 그림만 쓸 모델
        L.append((k, kind, p, neg, mods))
    return L
def done(k): return os.path.exists(os.path.join(out, k + '.webp'))
def submit(k, kind, p, neg, mods, tries):
    w, h = SIZE.get(kind, SIZE['s'])
    body = {"prompt": f"{p}, masterpiece, best quality, very aesthetic, absurdres ### {NEG}{', ' + neg if neg else ''}",
            "params": {"sampler_name": "k_euler_a", "cfg_scale": 6, "width": w, "height": h, "steps": 26, "n": 1, "karras": True, **({"clip_skip": 2} if mods and all(m in ANIME_ONLY for m in mods) else {})},
            "nsfw": False, "censor_nsfw": True, "models": mods or MODELS[min(tries, len(MODELS) - 1)], "r2": True, "trusted_workers": False, "slow_workers": True}
    try: bl = json.load(open(BL_F))
    except Exception: bl = []
    if bl and not mods: body["workers"] = bl[-5:]; body["worker_blacklist"] = True  # Horde는 일꾼 목록을 5개까지만 받는다: 최근에 막은 5개. 모델을 정한 그림은 그 모델을 가진 일꾼이 적어서 막지 않는다
    r = curl(['-X', 'POST', 'https://aihorde.net/api/v2/generate/async', '-H', 'Content-Type: application/json', '-H', 'apikey: 0000000000'] + H + ['--data', json.dumps(body)])
    try: d = json.loads(r)
    except Exception: log('submit-bad', k, r[:200]); return None
    if 'id' in d: return d['id']
    log('submit-fail', k, r[:200]); return None
while True:
    for k in [k for k in state if done(k)]: del state[k]  # 끝난 그림은 목록에서 뺀다 (동시 요청 수에 세지 않게)
    jobs = [j for j in load() if not done(j[0])]
    if not jobs and not state: log('ALL DONE'); break
    active = {k: v for k, v in state.items() if not done(k)}
    # 진행 확인
    for k, v in list(active.items()):
        if not v.get('id'): continue  # 다시 넣기에 실패한 것은 아래에서 다시 넣는다
        r = curl(['https://aihorde.net/api/v2/generate/check/' + v['id']] + H)
        try: d = json.loads(r)
        except Exception: continue
        if d.get('done'):
            s = curl(['https://aihorde.net/api/v2/generate/status/' + v['id']] + H, 60)
            try:
                g = json.loads(s)['generations'][0]
                if g.get('censored'):
                    wid = g.get('worker_id'); CEN[wid] = CEN.get(wid, 0) + 1
                    log('censored-by', k, g.get('worker_name'), wid, g.get('model'))
                    if (CEN[wid] >= 2 and not OKW.get(wid)) or (CEN[wid] >= 4 and CEN[wid] > OKW.get(wid, 0)): blacklist(wid)  # 잘 그려 주는 일꾼은 한두 번 검열해도 남긴다
                    raise Exception('censored')
                curl(['-o', os.path.join(out, k + '.webp'), g['img']], 120)
                log('OK', k, g.get('model'), g.get('worker_name')); OKW[g.get('worker_id')] = OKW.get(g.get('worker_id'), 0) + 1
                del state[k]
            except Exception as e:
                log('fetch-fail', k, str(e)[:120]); v['tries'] = v.get('tries', 0) + 1; v['id'] = None
        elif 'message' in d and 'not found' in d.get('message', '').lower():
            log('expired', k); v['id'] = None; v['exp'] = v.get('exp', 0) + 1  # 오래 기다려 지워진 요청: 실패로 세지 않고 다시 넣는다
        elif d.get('faulted'):
            log('fault', k, json.dumps(d)[:160]); v['tries'] = v.get('tries', 0) + 1; v['id'] = None
        elif d.get('is_possible') is False:
            v.setdefault('imp', time.time())
            if time.time() - v['imp'] > 900: log('impossible', k); v['tries'] = v.get('tries', 0) + 1; v['id'] = None; v.pop('imp', None)
            else: v['pos'] = d.get('queue_position')
        else:
            v['pos'] = d.get('queue_position'); v['wait'] = d.get('wait_time')
    # 실패한 것 다시 / 새로 넣기
    for k, v in list(state.items()):
        if v.get('id') is None:
            if v.get('tries', 0) >= 4: log('GIVEUP', k); del state[k]; open(os.path.join(out, k + '.webp'), 'wb').close(); continue
            j = next((j for j in jobs if j[0] == k), None)
            if not j: del state[k]; continue
            v['id'] = submit(*j, v.get('tries', 0)); v['t0'] = time.time()
            time.sleep(2)
    for j in jobs:
        if len([1 for v in state.values() if v.get('id')]) >= MAXC: break
        if j[0] in state or done(j[0]): continue  # 이번 바퀴에 막 끝난 그림은 다시 넣지 않는다
        i = submit(*j, 0)
        if i: state[j[0]] = {'id': i, 'tries': 0, 't0': time.time()}; log('sent', j[0])
        else: time.sleep(10); break
        time.sleep(2)
    json.dump(state, open(state_f, 'w'))
    q = sorted((v.get('pos') or 0) for v in state.values() if v.get('id'))
    log('active', len(state), 'queue', q[:8])
    time.sleep(45)

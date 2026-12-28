#!/usr/bin/env python3
"""AI Horde(무료·익명)에 도트 그림을 부탁하는 도구.
jobs.json: [{"id","prompt","neg","model","loras","w","h","steps","cfg","sampler","n","seed"}]
usage: horde.py jobs.json outdir [concurrency]"""
import json,sys,os,time,threading,urllib.request,queue,random
A='https://aihorde.net/api/v2/';H={'apikey':'0000000000','Client-Agent':'pixel-game-tools:1:anon','User-Agent':'pixel-game-tools/1','Content-Type':'application/json'}
def call(p,d=None):
    r=urllib.request.Request(A+p,json.dumps(d).encode() if d else None,H)
    try: return json.load(urllib.request.urlopen(r,timeout=60)),0
    except urllib.error.HTTPError as e:
        return {'err':e.code,'msg':e.read().decode()[:300]},e.code
    except Exception as e: return {'err':-1,'msg':str(e)},-1
LIVE=set()
def run(j,out):
    todo=[k for k in range(j.get('n',1)) if not os.path.exists(f"{out}/{j['id']}_{k}.webp")]
    for k in todo:
        f=f"{out}/{j['id']}_{k}.webp"
        P={'prompt':j['prompt']+(' ### '+j['neg'] if j.get('neg') else ''),'models':[j['model']],'nsfw':False,'censor_nsfw':False,'r2':True,'slow_workers':True,'trusted_workers':False,'replacement_filter':True,
         'params':{'width':j.get('w',1024),'height':j.get('h',1024),'steps':j.get('steps',24),'cfg_scale':j.get('cfg',6),'sampler_name':j.get('sampler','k_euler_a'),'karras':j.get('karras',True),'n':1,
           'seed':str(j.get('seed',random.randint(1,2**31))+k),'loras':j.get('loras',[])}}
        for t in range(4):
            r,c=0,0
            for w in range(60):
                r,c=call('generate/async',P)
                if c not in(429,-1,503): break
                time.sleep(5+random.random()*6)
            if 'id' not in r: print('REJECT',j['id'],r,flush=True); return
            i=r['id'];LIVE.add(i);t0=time.time();ok=False
            while time.time()-t0<5400:
                time.sleep(8+random.random()*4)
                s,c=call('generate/check/'+i)
                if s.get('faulted') or c==404 or s.get('is_possible') is False and time.time()-t0>120: break
                if s.get('done'): ok=True;break
            LIVE.discard(i)
            if ok:
                s,c=call('generate/status/'+i)
                g=s.get('generations')or[]
                if g and not g[0].get('censored'):
                    try:
                        b=urllib.request.urlopen(g[0]['img'],timeout=60).read();open(f,'wb').write(b)
                        print('OK',f,round(time.time()-t0),g[0]['worker_name'],flush=True);break
                    except Exception as e: print('dl',e)
                else: print('empty/censored',j['id'],flush=True)
            else: print('retry',j['id'],s,flush=True)
def bye(*a):
    # 멈출 때 남은 부탁을 거둬들인다
    for i in list(LIVE):
        try: urllib.request.urlopen(urllib.request.Request(A+'generate/status/'+i,None,H,method='DELETE'),timeout=10)
        except Exception: pass
    os._exit(0)
def main():
    import signal;signal.signal(signal.SIGTERM,bye)
    js=json.load(open(sys.argv[1]));out=sys.argv[2];os.makedirs(out,exist_ok=True)
    q=queue.Queue();[q.put(j) for j in js]
    def w():
        while 1:
            try:j=q.get_nowait()
            except queue.Empty:return
            try: run(j,out)
            except Exception as e: print('ERR',j['id'],e,flush=True)
    T=[threading.Thread(target=w) for _ in range(int(sys.argv[3]) if len(sys.argv)>3 else 8)]
    [t.start() for t in T];[t.join() for t in T];print('DONE')
if __name__=='__main__': main()

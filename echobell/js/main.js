'use strict';
// 저장: 이 브라우저(localStorage)에 하고, claude.ai 페이지에서 열면 계정에도 함께 남긴다.
const KEY = 'echobell.v1'; let cloud = null, cloudBusy = false, cloudNext = null;
function save() { if (!S || G.mode !== 'play') return; S.at = Date.now(); const s = JSON.stringify(S); try { localStorage.setItem(KEY, s); } catch (e) { } if (cloud) { cloudNext = s; push(); } }
async function push() { if (cloudBusy || !cloudNext) return; cloudBusy = true; const s = cloudNext; cloudNext = null; try { await cloud.set({ s }); } catch (e) { } cloudBusy = false; if (cloudNext) setTimeout(push, 1500); }
function readLocal() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v ? s : null; } catch (e) { return null; } }
async function readCloud() { try { if (!window.claude || !claude.use) return null; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return null; const id = await user.id(); if (!id) return null; const doc = db.doc(`data/users/${id}/save`); const r = await doc.get(); cloud = doc; if (r.exists) { const s = JSON.parse(r.data().s); return s && s.v ? s : null; } } catch (e) { } return null; }

function fitStage() { const px = S && S.zoom === 'px', k = px ? 1 : Math.min(innerWidth / W, innerHeight / H), e = $('#stage'); e.style.transform = `scale(${k}) translate(-50%,-50%)`; e.classList.toggle('smooth', k < 1); }
function titleScreen() {
  Coop.leave(); G.mode = 'title'; $('#hud').hidden = true; const t = $('#title'); t.hidden = false; Snd.play('title'); const sv = readLocal(); { const n = sv && sv.look && LOOK.st[sv.look.st] && LOOK.st[sv.look.st][2] && CGS.cg_titlew ? 'cg_titlew' : 'cg_title'; t.style.backgroundImage = `url(assets/cg/${n}.webp)`; }
  const draw = sv => { t.innerHTML = `<h1>메아리 종<small>기억을 태워 떠 있는 하늘섬 이야기</small></h1><div class="mn">${sv ? `<button class="btn" data-c>이어 하기 — ${esc(sv.name)} Lv.${sv.lv}</button><button class="btn b2" data-n>처음부터</button>` : `<button class="btn" data-s>시작하기</button>`}<p>키보드로 하는 게임입니다 · 방향키 이동, Space 점프, X 공격, C 맞울림, Z 대화</p></div>`;
    const q = s => t.querySelector(s); if (sv) { q('[data-c]').onclick = () => start(sv); q('[data-n]').onclick = () => { draw(null); const p = document.createElement('p'); p.textContent = '시작하면 지난 기록 위에 새로 쓴다.'; q('.mn').prepend(p); }; q('[data-c]').focus(); } else { q('[data-s]').onclick = () => UI.w_look('벨'); q('[data-s]').focus(); } };
  draw(sv); if (!cloud) readCloud().then(c => { if (c && G.mode === 'title' && (!sv || (c.at || 0) > (sv.at || 0))) draw(c); });
}
function start(s, fresh) {
  S = Object.assign(newSave(s.name), s); if (S.keys) Input.keys = Object.assign(JSON.parse(JSON.stringify(DEFKEYS)), S.keys); if (S.vol) Snd.vol = S.vol; Snd.start(); Snd.setVol(); $('#title').hidden = true; $('#hud').hidden = false; G.mode = 'play'; UI.busy = UI.inScene = false; UI.iconReset(); makePlayer(); Look.cur = null; Look.build(); fitStage(); Q_.length = 0; G.ult = null;
  if (fresh) { enter('t1', null, 1); UI.scene(PROLOGUE, () => { UI.actCard(0); setTimeout(() => UI.toast('노란 느낌표가 뜬 토비에게 다가가 Z를 누르자', 'item'), 3000); save(); }); } else { enter(S.map, null, 1); Daily.check(); Daily.dot(); const q = quest(); if (q && q.t === 'class') UI.pickClass(); if (q && q.num && S.qn >= q.num) { q.lock = 1; later(.5, finish); } }
}

// ---------- 돌리기 ----------
let last = 0, acc = 0, slowN = 0, frames = 0; const STEP = 1 / 60;
function step(dt) {
  if (FX.stop > 0) { FX.stop -= dt; return; } if (FX.slow > 0) { FX.slow -= dt; dt *= .35; } if (G.ult) { updateUlt(dt); if (G.coop) { G.t += dt; updateMap(dt); updateBoss(dt); updateProj(dt); updateTele(dt); if (!G.ult) return; } FX.update(dt); for (const q of Q_) q.t -= dt; runQ(); G.p.actT -= dt; if (G.p.actT <= 0) G.p.act = 0; for (const f of foes()) f.flash -= dt; return; }
  if (UI.busy && UI.winId && !G.coop) return; G.t += dt; updateMap(dt); updatePlayer(dt); if (!UI.inScene) { updateMobs(dt); updateBoss(dt); updateProj(dt); updateTele(dt); updateDrops(dt); } for (const q of Q_) q.t -= dt; runQ(); FX.update(dt); G.fade = Math.max(0, G.fade - dt * 2);
  const p = G.p, M = G.map, c = G.cam; c.x += (clamp(p.x - W / 2 + p.dir * 60, 0, M.w - W) - c.x) * Math.min(1, dt * 5); c.y += (clamp(p.y - H * .64, 0, M.h - H) - c.y) * Math.min(1, dt * 6);
}
function runQ() { const r = Q_.filter(q => q.t <= 0); if (r.length) { for (const q of r) Q_.splice(Q_.indexOf(q), 1); for (const q of r) q.f(); } }
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (G.mode !== 'play' || document.hidden) return; const dt = Math.min(.1, raw); acc = Math.min(.1, acc + dt); let n = 0; while (acc >= STEP - .0005 && n < 6) { step(STEP); acc -= STEP; n++; } if (n) Input.hit.up = 0; Coop.tick(dt); render(dt); UI.tick(dt);
  // 노트북이 버거워하면 효과를 줄인다
  if (raw > .024 && raw < .3) slowN++; else slowN = Math.max(0, slowN - .5); if (slowN > 90 && !FX.low && FX.auto !== false) { FX.low = true; slowN = 0; UI.toast('부드럽게 돌아가도록 효과를 가볍게 바꿨다'); }
}
addEventListener('resize', fitStage); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (Snd.ctx) Snd.ctx.suspend(); } else if (Snd.ctx) Snd.ctx.resume(); });
addEventListener('pointerdown', () => Snd.start()); addEventListener('keydown', () => Snd.start());
cv = $('#cv'); cx = cv.getContext('2d', { alpha: false }); Img.sheets = SHEETS.map(s => Img.load('assets/' + s)); Input.init(); UI.init(); fitStage(); (document.fonts ? Promise.race([document.fonts.load('16px Galmuri'), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).finally(titleScreen); document.fonts && document.fonts.load('bold 16px Galmuri'); requestAnimationFrame(loop);

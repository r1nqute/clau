// 시작점. 무대, 소리, 저장, Claude를 잇고 한 판의 흐름(쓰기 → 지도 → 전투/이벤트/휴식 → 결과)을 돌린다.
import { Stage } from './gl/stage.js';
import { Flat } from './gl/flat.js';
import { Sound } from './sound.js';
import { Voice } from './voice.js';
import { Store } from './store.js';
import { Oracle } from './oracle.js';
import { h, btn, toast, ask, wait, $, put } from './ui/dom.js';
import { titleScreen, introScreen } from './ui/title.js';
import { titleGeo, endScreen } from './ui/end.js';
import { writeScreen } from './ui/write.js';
import { mapScreen } from './ui/map.js';
import { Battle } from './ui/battle.js';
import { eventScreen, restScreen } from './ui/rooms.js';
import { codexSheet, rankSheet } from './ui/book.js';
import { settingsSheet } from './ui/settings.js';
import { coopScreen, joinFloor } from './ui/coop.js';
import { Duet } from './ui/duet.js';
import { who } from './ui/pal.js';
import { today } from './util.js';
import { alone } from './battle.js';
import * as R from './run.js';

// 뷰어가 주는 기능. 없으면 null이고, 놀이는 그대로 돌아간다
const use = (name) => { try { return window.claude && window.claude.use ? Promise.resolve(window.claude.use(name)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
const hot = () => window.claude && window.claude.hot;

class App {
  constructor() {
    this.use = use; this.store = new Store(); const P = this.store.prefs; this.sound = new Sound(); this.sound.on = P.sound; this.sound.musicOn = P.music; this.voice = new Voice({ get: () => use('tts') }); this.voice.on = P.voice;
    this.oracle = new Oracle({ get: () => use('sample'), memo: this.store.memo, enabled: () => this.store.prefs.claude }); this.ui = $('#ui'); this.pops = $('#pops'); this.cap = $('#caption'); this.epoch = 0; this.run = null; this.coop = null; this.draft = ''; this.relayout = null; this.place = null; this.view = ''; // relayout: 전투의 자리 잡기, place: 배경 그림의 자리 잡기
    this.soft = matchMedia('(prefers-reduced-motion: reduce)'); this.soft.addEventListener && this.soft.addEventListener('change', () => this.applyCalm());
  }
  makeStage() {
    const c = $('#stage'), q = new URLSearchParams(location.search); let st = null; if (!q.has('flat')) try { st = new Stage(c, { quality: q.has('q') ? Number(q.get('q')) : null }); } catch (e) { st = null; }
    if (!st) st = new Flat(c); st.shakeOn = this.store.prefs.shake; st.onresize = () => { if (this.relayout) this.relayout(); else if (this.place) this.place(); }; this.stage = st; st.start();
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') st.mouse = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; }, { passive: true });
  }
  applyCalm() { const on = this.store.prefs.calm || this.soft.matches; document.documentElement.classList.toggle('calm', on); if (this.stage) this.stage.calm = on; }

  // ── 화면 바꾸기 ──
  show(sec, view) { this.view = view; for (const o of [...this.ui.children]) { if (o.classList.contains('out')) { o.remove(); continue; } o.classList.add('out'); o.inert = true; setTimeout(() => o.remove(), 230); } this.ui.append(sec); if (view !== 'battle') this.relayout = null; document.body.dataset.view = view; return sec; }
  // 둘이 오르는 판은 이어하기에 남기지 않는다(혼자 오르던 판을 덮지 않게). 쓴 주문은 층마다 도감에 적는다
  save(now) { if (this.run && this.run.phase !== 'end' && this.run.mode !== 'coop') this.store.save(this.run, now); }
  // 동료와 이어졌다. 떠남, 끊김, 북소리는 어느 화면에서든 알린다
  pair(duo) {
    this.coop = duo; let kn = 0, away = false; duo.on.add((what) => {
      if (this.coop !== duo) return; const n = (duo.pal && duo.pal.kn) || 0; if (n > kn) { kn = n; this.sound.fx('buk'); this.stage.shake(7); toast(`${duo.palName}의 북소리`); }
      if (what === 'solo') { this.coop = null; const r = this.run; if (r && r.phase !== 'end' && !(r.duel && r.duel.over)) toast({ 끊김: `${duo.palName}의 목소리가 끊겼다. 혼자 이어 간다`, 떠남: `${who(duo, '이/가')} 떠났다. 혼자 이어 간다`, 혼자: '이제부터 혼자 오른다' }[duo.why], { ms: 4600 }); }
      else if (duo.faint && !away) { away = true; toast(`${duo.palName}의 목소리가 끊겨 잠시 기다린다`); } else if (what === 'back') away = false;
    });
  }
  // 보스의 말. 자막은 언제나, 목소리는 될 때만
  async say(foe, name, text, { hold = false } = {}) {
    const id = (this.sayId = (this.sayId || 0) + 1); let skip; const clicked = new Promise((ok) => { skip = ok; }), stop = btn('stop', '목소리 멈추기', (e) => { e.stopPropagation(); this.voice.stop(); }); stop.hidden = true; put(this.cap, h('div.cap', { on: { click: () => skip() } }, h('small', {}, name), text), stop); this.cap.className = 'on'; this.voice.tell = (on) => { stop.hidden = !on; };
    const spoken = this.voice.say(foe, text), enough = wait(2300 + text.length * 55); await Promise.race([clicked, Promise.all([enough, Promise.race([spoken, wait(14000)])])]); if (id !== this.sayId) return; if (hold) await wait(120); this.cap.className = '';
  }
  hush() { this.sayId = (this.sayId || 0) + 1; this.voice.stop(); this.cap.className = ''; }
  tip(key, text, y) { const T = this.store.prefs.tips; if (T[key]) return; this.store.pref('tips', { ...T, [key]: 1 }); this.untip(); this.tipEl = h('p.tip', { class: y === 'side' ? 'beside' : '', style: { '--y': (Number(y) || innerHeight / 2) + 'px' } }, text); this.ui.lastElementChild.append(this.tipEl); }
  untip() { if (this.tipEl) { this.tipEl.remove(); this.tipEl = null; } }
  settings(inRun) { return settingsSheet(this, inRun); }
  codex() { return codexSheet(this); }

  // ── 흐름 ──
  async home() {
    for (;;) {
      const me = ++this.epoch; this.run = null; this.hush(); const st = this.stage; st.setFoe(null); st.view.mistK = 0; Object.assign(st.fx, { toDim: 0, toHush: 0, peril: 0 }); st.calm = this.store.prefs.calm || this.soft.matches; st.setWords([...'말글이름노래편지안녕새벽달빛바람소리문장거리집창문우산시계나무별']); this.place = () => { st.scene.g = titleGeo(st); }; st.setScene('title', { g: titleGeo(st), cut: !st.scene.id });
      let what = await titleScreen(this); if (me !== this.epoch) return;
      while (what && what !== 'title') { what = await this.begin(what); if (me !== this.epoch && !this.run) return; if (me !== this.epoch) return; }
    }
  }
  // 무엇을 할지 받아 한 판을 돌리고, 끝난 뒤 무엇을 할지 돌려준다
  async begin(what) {
    if (what === 'codex') { await this.codex(); return 'title'; }
    if (what === 'coop') { return coopScreen(this); }
    let run = null; if (what === 'resume') { run = this.store.load(); if (!run) { toast('이어 할 판이 없다'); return 'title'; } }
    if (what === 'daily' && !(await rankSheet(this))) return 'title';
    if (!run) { if (this.store.load() && !(await ask('새로 오른다', '오르던 판은 여기서 끝난다. 쓴 주문은 도감에 남는다.', '새로 오른다', '돌아간다'))) return 'title'; const old = this.store.load(); if (old) this.keepRecord(old); run = R.newRun({ mode: what === 'daily' ? 'daily' : 'solo', date: today() }); }
    return this.climb(run);
  }
  async climb(run) {
    const me = this.epoch, gone = () => me !== this.epoch; this.run = run; if (run.phase === 'first' && run.mode !== 'coop' && !this.store.prefs.seenIntro) { await introScreen(this); if (gone()) return null; this.store.pref('seenIntro', true); } this.save();
    while (!gone()) {
      const p = run.phase, duo = run.mode === 'coop' ? this.coop : null; if (run.mode === 'coop' && run.spells.length) this.keepRecord(run); if (duo) duo.put({ at: { f: run.floor, p } });
      if (p === 'first') { await writeScreen(this, run, 'first'); if (gone()) return null; run.phase = 'map'; }
      else if (p === 'map') { this.oracle.prefetch(run, run.floor + 1); await mapScreen(this, run); if (gone()) return null; if (this.coop && duo && run.foes[run.floor]) { await joinFloor(this, run); if (gone()) return null; } else R.enter(run); }
      else if (p === 'battle') { if (run.duel && run.duel.coop && !this.coop) alone(run.duel, run.me); const b = run.duel && run.duel.coop ? new Duet(this, run) : new Battle(this, run); await b.start(); if (gone()) return null; }
      else if (p === 'reward') { await writeScreen(this, run, 'spell'); if (gone()) return null; R.climb(run); }
      else if (p === 'event') { await eventScreen(this, run); if (gone()) return null; }
      else if (p === 'rest') { await restScreen(this, run); if (gone()) return null; }
      else return this.over(run);
      this.save();
    }
    return null;
  }
  keepRecord(run) { const r = R.record(run); if (!r.spells.length) return; if (run.result && run.result.ending) r.end = run.result.ending; this.store.keep(r); }
  async over(run) {
    this.keepRecord(run); if (run.mode !== 'coop') this.store.clear(); else if (this.coop) { const d = this.coop; this.coop = null; setTimeout(() => d.leave(), 1200); } let rank = null; if (run.mode === 'daily') rank = this.store.post(run.date, run.result.score, run.result.floor).then(() => this.store.ranking(run.date)).then((r) => { const i = r.list.findIndex((x) => x.me); return i < 0 ? '' : r.src === 'local' ? `오늘의 탑 최고 점수 ${r.list[i].s}` : `오늘의 탑 ${r.list.length}명 가운데 ${i + 1}등 (최고 ${r.list[i].s}점)`; }).catch(() => '');
    return endScreen(this, run, rank);
  }
  part() { if (this.coop) { const d = this.coop; this.coop = null; d.leave(); } }
  leave() { this.save(true); if (this.run && this.run.mode === 'coop') this.keepRecord(this.run); this.epoch += 1; this.run = null; this.part(); for (const d of document.querySelectorAll('dialog')) d.remove(); this.home(); }
  giveUp() { const run = this.run; if (!run) return; this.part(); this.epoch += 1; this.hush(); R.finish(run, false); this.run = run; this.over(run).then((w) => { const e = this.epoch; return w === 'title' ? this.home() : this.again(w, e); }); }
  async again(what) { let w = what; const me = this.epoch; while (w && w !== 'title') { w = await this.begin(w); if (me !== this.epoch) return; } this.home(); }

  async boot(data) {
    this.makeStage(); this.applyCalm(); const wake = () => this.sound.wake(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });
    document.addEventListener('visibilitychange', () => { const ac = this.sound.ac; if (document.hidden) { this.save(true); if (ac && ac.state === 'running') ac.suspend().catch(() => {}); } else { if (ac) ac.resume().catch(() => {}); if (this.view === 'title' && Date.now() - (this.store.pulled || 0) > 20000) this.store.pull(); } });
    this.store.connect(use); use('sample'); // 미리 불러 두면 첫 해석이 기다리지 않는다
    try { await Promise.race([Promise.all([document.fonts.load("40px 'East Sea Dokdo'", '언령탑'), document.fonts.load("24px 'Song Myung'", '새게임이어하기'), document.fonts.load("16px 'Gowun Batang'", '내가쓴문장')]), wait(2600)]); } catch (e) { /* 다른 글꼴로 */ }
    const b = $('#boot'); b.classList.add('out'); setTimeout(() => b.remove(), 650); if (hot() && hot().snapshot) hot().snapshot(() => ({ playing: !!(this.run && this.run.phase !== 'end'), draft: this.draft, draftFor: this.draftFor }));
    if (data && data.playing && this.store.load()) { this.draft = data.draft || ''; this.draftFor = data.draftFor; this.epoch += 1; const me = this.epoch, w = await this.begin('resume'); if (me === this.epoch) this.again(w); return; } this.home();
  }
}
const app = window.tower = new App(); const start = (d) => app.boot(d || {}).catch((e) => { console.error(e); const n = $('#boot-note'); if (n) n.textContent = '여는 중에 문제가 생겼다. 새로 고쳐 본다.'; });
if (hot() && hot().ready) hot().ready(start); else start((hot() && hot().data) || {});

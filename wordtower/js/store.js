// 저장. 이 기기(localStorage)에는 언제나 남기고, 계정 저장소(db)가 되면 거기에도 남겨 다른 기기에서 잇는다.
// 계정 쪽이 안 되면 조용히 이 기기에만 남긴다.
import { revive } from './run.js';
import { norm } from './util.js';

const NS = 'wordtower:';
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(NS + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(NS + k); } catch (e) { /* 저장이 막힌 곳 */ } },
};
export const PREFS = { sound: true, music: true, voice: true, shake: true, calm: false, claude: true, seenIntro: false, tips: {} };

export class Store {
  constructor() {
    this.prefs = { ...PREFS, ...(ls.get('prefs') || {}) }; this.db = null; this.uid = null; this.shut = false; this.wrote = false; this.on = new Set(); this.state = 'local'; this.jobs = new Map();
    this.codex = ls.get('codex') || []; this.memoMap = new Map(Object.entries(ls.get('memo') || {})); this.ranks = [];
    this.memo = { get: (k) => this.memoMap.get(k) || null, set: (k, v) => { const { el, fx, cost, spark, name, note, motif, line, bond } = v; this.memoMap.delete(k); this.memoMap.set(k, { el, fx, cost, spark, name, note, motif, ...(line ? { line, bond } : {}) }); while (this.memoMap.size > 300) this.memoMap.delete(this.memoMap.keys().next().value); ls.set('memo', Object.fromEntries(this.memoMap)); this.push('memo'); } };
  }
  tell(what) { for (const f of this.on) f(what); }
  pref(k, v) { this.prefs[k] = v; ls.set('prefs', this.prefs); }
  // 계정 저장소에 붙는다. use는 claude.use
  async connect(use) {
    try {
      const db = await use('db'), user = await use('user'); if (!db || !user) { this.state = 'local'; this.tell('state'); return false; }
      this.uid = await user.id(); if (!this.uid) { this.state = 'local'; this.tell('state'); return false; }
      this.db = db; this.user = user; this.state = 'sync'; this.tell('state');
      await this.pull(); return true;
    } catch (e) { this.db = null; this.state = 'local'; this.tell('state'); return false; }
  }
  path(k) { return `data/users/${this.uid}/${k}`; }
  // 쓰기에 실패했다. 권한이 없는 것이면(보기 권한으로 연 페이지) 더 해 보지 않고 이 기기에만 남긴다
  fail(e) { if (!this.wrote && /invalid|permission|permitted|granted|denied|declared|disabled|removed/.test(String((e && e.code) || ''))) { this.shut = true; this.state = 'local'; } else this.state = 'late'; }
  // 계정에 있는 것을 가져와 이 기기 것과 합친다. 읽기에 성공하기 전에는 계정에 아무것도 쓰지 않는다(덮어쓸 수 있으므로)
  async pull() {
    if (!this.db) return false; this.pulled = Date.now();
    const doc = async (k) => { const s = await this.db.doc(this.path(k)).get(); if (!s.exists && s.metadata && s.metadata.fromCache) throw { code: 'unavailable' }; return s.exists ? s.data() : null; };
    let run, meta; try { [run, meta] = await Promise.all([doc('run'), doc('meta')]); } catch (e) { this.state = 'late'; this.tell('state'); return false; }
    this.read = true; this.state = 'sync';
    // 이어하기: 두 기기 가운데 가장 나중 일이 이긴다 (저장이든 지우기든)
    const mine = ls.get('run'), theirs = run && run.json ? this.parse(run.json) : null, at = { mine: (mine && mine.at) || 0, theirs: (theirs && theirs.at) || 0, wiped: ls.get('cleared') || 0, wipedThere: (run && run.cleared) || 0 }, top = Math.max(at.mine, at.theirs, at.wiped, at.wipedThere);
    if (top) { if (top === at.theirs) ls.set('run', theirs); else if (top === at.mine) this.push('run'); else if (top === at.wipedThere) ls.del('run'); else this.push('run'); }
    if (meta && meta.memo) { const m = this.parse(meta.memo); if (m && typeof m === 'object') for (const k in m) if (!this.memoMap.has(k)) this.memoMap.set(k, m[k]); }
    try { const snap = await this.db.collection(this.path('lists') + '/codex').limit(200).get(), list = snap.docs.map((d) => this.parse((d.data() || {}).json)).filter(Boolean); this.merge(list); if (!snap.metadata || !snap.metadata.fromCache) for (const r of this.codex.slice(0, 40)) if (!list.some((x) => x.id === r.id)) await this.keepRemote(r); } catch (e) { /* 도감은 이 기기 것만 */ }
    this.tell('pull'); return true;
  }
  parse(s) { try { return typeof s === 'string' ? JSON.parse(s) : null; } catch (e) { return null; } }
  merge(list) { const m = new Map(this.codex.map((r) => [r.id, r])); for (const r of list) if (r && r.id && Array.isArray(r.spells) && !m.has(r.id)) m.set(r.id, r); this.codex = [...m.values()].sort((a, b) => b.at - a.at).slice(0, 200); ls.set('codex', this.codex); }
  // 계정에 쓰기: 한 문서에 한 번에 하나씩, 몰아서
  push(k, wait = 900) {
    if (!this.db || this.shut) return; if (!this.read) { if (Date.now() - (this.pulled || 0) > 30000) this.pull(); return; } const j = this.jobs.get(k) || { timer: 0, busy: false, again: false, miss: 0 }; this.jobs.set(k, j); if (j.busy) { j.again = true; return; } clearTimeout(j.timer);
    j.timer = setTimeout(async () => { j.busy = true; try { if (k === 'run') { const r = ls.get('run'); await this.db.doc(this.path('run')).set(r ? { json: JSON.stringify(r), at: r.at } : { cleared: ls.get('cleared') || Date.now() }); } else if (k === 'memo') await this.db.doc(this.path('meta')).set({ memo: JSON.stringify(Object.fromEntries([...this.memoMap].slice(-200))) }); this.state = 'sync'; this.wrote = true; j.miss = 0; } catch (e) { this.fail(e); j.miss += 1; } j.busy = false; this.tell('state'); if (j.again || (j.miss && j.miss < 6)) { j.again = false; this.push(k, 1500 * 2 ** j.miss); } }, wait); // 못 썼으면 조금씩 늦춰 가며 다시
  }
  // ── 이어하기 ──
  save(run, now = false) { run.at = Date.now(); ls.set('run', run); this.push('run', now ? 50 : 900); }
  load() { const r = revive(ls.get('run')); return r && r.phase !== 'end' && r.mode !== 'coop' ? r : null; }
  clear() { ls.del('run'); ls.set('cleared', Date.now()); this.push('run', 50); }
  // ── 도감 ──
  keep(rec) { this.codex = [rec, ...this.codex.filter((r) => r.id !== rec.id)].slice(0, 200); ls.set('codex', this.codex); this.keepRemote(rec); }
  async keepRemote(rec) { if (!this.db || !this.read || this.shut) return; try { await this.db.doc(this.path('lists') + '/codex/' + rec.id).set({ json: JSON.stringify(rec), at: rec.at }); } catch (e) { this.fail(e); this.tell('state'); } }
  spells() { const seen = new Set(), out = []; for (const r of this.codex) for (const s of r.spells) { const k = norm(s.t); if (seen.has(k)) continue; seen.add(k); out.push({ ...s, at: r.at, run: r.id }); } return out; }
  // ── 오늘의 탑 순위: 점수와 층만 올린다. 문장은 올리지 않는다 ──
  best(date) { return (ls.get('daily') || {})[date] || null; }
  async post(date, score, floor) {
    const all = ls.get('daily') || {}, old = all[date]; if (!old || score > old.s) { all[date] = { s: score, f: floor }; for (const k of Object.keys(all).sort().slice(0, -14)) delete all[k]; ls.set('daily', all); }
    if (!this.db) return false; try { const ref = this.db.doc('ranks/' + this.uid), snap = await ref.get(), cur = snap && snap.exists ? snap.data() : {}, days = {}; for (const k of Object.keys(cur.days || {}).sort().slice(-13)) days[k] = cur.days[k]; const b = all[date]; if (!days[date] || days[date].s < b.s) { days[date] = { s: b.s, f: b.f }; await ref.set({ days }); } return true; } catch (e) { this.fail(e); return false; }
  }
  async ranking(date) {
    const me = this.best(date), local = me ? [{ id: 'me', name: '나', s: me.s, f: me.f, me: true }] : []; if (!this.db) return { list: local, src: 'local' };
    try { const snap = await this.db.collection('ranks').limit(200).get(), rows = []; for (const d of snap.docs || []) { const v = d.data(), t = v && v.days && v.days[date]; if (t && Number.isFinite(t.s)) rows.push({ id: d.id, s: Math.round(t.s), f: Math.max(1, Math.min(10, Math.round(t.f) || 1)), me: d.id === this.uid }); } const mine = rows.findIndex((r) => r.me); if (me && (mine < 0 || rows[mine].s < me.s)) { if (mine >= 0) rows.splice(mine, 1); rows.push({ id: this.uid, s: me.s, f: me.f, me: true }); this.post(date, me.s, me.f); } // 전에 못 올린 점수는 지금 올린다
      rows.sort((a, b) => b.s - a.s); const top = rows.slice(0, 50); const names = await this.names(top.map((r) => r.id)); for (const r of top) r.name = r.me ? '나' : names[r.id] || '이름 없는 이'; return { list: top, src: 'sync' }; } catch (e) { return { list: local, src: 'local' }; }
  }
  async names(ids) { const out = {}; try { const p = await this.user.profiles(ids); for (const id of ids) if (p[id] && p[id].name) out[id] = p[id].name; } catch (e) { /* 이름 없이 */ } return out; }
}

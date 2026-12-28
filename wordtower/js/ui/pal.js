// 동료가 지금 무엇을 하는지 보여 주는 줄. 지도와 대기 화면이 함께 쓴다.
import { h, put } from './dom.js';
import { josa } from '../util.js';

const DOING = { first: '첫 문장을 쓰고 있다', reward: '새 문장을 쓰고 있다', map: '지도를 보고 있다', event: '빈방에 들어가 있다', rest: '먹 가는 방에 있다', ready: '문 앞에서 기다린다', battle: '싸우고 있다' };
export const doing = (duo) => { if (duo.faint) return '연결이 끊겨 돌아오기를 기다린다'; const a = duo.pal && duo.pal.at; return a && DOING[a.p] ? `${Number(a.f) || 1}층에서 ${DOING[a.p]}` : '숨을 고르고 있다'; };
export const who = (duo, pair) => josa(duo.palName, pair);
export function palLine(app) {
  const duo = app.coop; if (!duo) return null; const e = h('p.with', { role: 'status' });
  const draw = () => { if (e.isConnected === false && e.seen) { duo.on.delete(draw); return; } if (e.isConnected) e.seen = true; if (!duo.alive) { e.remove(); duo.on.delete(draw); return; } const t = doing(duo); if (e.dataset.t !== t) { e.dataset.t = t; put(e, h('b', {}, duo.palName), ' ' + t); } };
  duo.on.add(draw); draw(); return e;
}

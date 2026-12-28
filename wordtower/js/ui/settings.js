// 설정과 메뉴.
import { h, btn, sheet, ask } from './dom.js';
import { RULES } from '../data.js';
import { callTotal } from '../run.js';
import { who } from './pal.js';

export function settingsSheet(app, inRun) {
  const S = app.store, P = S.prefs; let s;
  const set = (k, name, note, after) => h('label.set', {}, h('span', {}, h('b', {}, name), h('small', {}, note)), h('input', { type: 'checkbox', role: 'switch', id: 'set-' + k, checked: P[k], on: { change: (e) => { S.pref(k, e.target.checked); app.sound.fx('tick'); after(e.target.checked); } } }));
  const O = app.oracle, claude = O.off ? { none: '이 화면에서는 Claude를 부를 수 없어 내장 사전으로 읽는다. 공유받은 페이지라면 Contributor 권한이 있어야 한다.', not_granted: 'Claude 사용을 허락하지 않아 내장 사전으로 읽는다. 새로 고치면 다시 묻는다.' }[O.off] || '지금은 Claude를 쓸 수 없어 내장 사전으로 읽는다.' : `새 문장이 나올 때만 부른다. 한 판에 많아야 ${Object.values(RULES.calls).reduce((a, b) => a + b, 0)}번${app.run ? `, 이번 판은 지금까지 ${callTotal(app.run)}번` : ''}.`;
  const body = h('div.sets', {}, set('sound', '소리', '붓, 종이, 북 소리', (v) => app.sound.setSfx(v)), set('music', '음악', '층이 오를수록 악기가 하나씩 사라진다', (v) => app.sound.setMusic(v)), set('voice', '보스 목소리', '보스 대사를 소리 내어 읽는다. 자막은 언제나 나온다', (v) => { app.voice.on = v; if (!v) app.voice.stop(); }), set('shake', '화면 흔들림', '맞거나 때릴 때 화면이 흔들린다', (v) => { app.stage.shakeOn = v; }), set('calm', '움직임 줄이기', '번짐과 날아가는 움직임을 짧게 한다', () => app.applyCalm()), set('claude', 'Claude가 문장 읽기', claude, () => {}),
    h('p', { style: { 'font-size': '15px', color: 'var(--ink2)', padding: '12px 0 0' } }, { local: S.shut ? '저장: 이 기기에만 남는다. 계정에 남기려면 Contributor 권한이 있어야 한다.' : '저장: 이 기기에만 남는다.', sync: '저장: 계정에 남아 다른 기기에서도 이어진다.', late: '저장: 계정에 닿지 않아 우선 이 기기에 남겨 두었다.' }[S.state]),
    h('div.share', {}, h('claude-share'), h('claude-comment'), h('claude-people')));
  const duo = inRun && app.run && app.run.mode === 'coop', foot = duo ? [btn('ink.small', '탑을 떠난다', async () => { if (await ask('탑을 떠난다', `쓴 주문은 도감에 남는다.${app.coop ? ` ${who(app.coop, '은/는')} 혼자 이어 오른다.` : ''}`, '떠난다', '계속 오른다')) { s.close(); app.leave(); } })] : inRun ? [btn('line', '이 판 그만두기', async () => { if (await ask('이 판을 그만둔다', '지금까지 쓴 주문은 도감에 남고, 이 판은 여기서 끝난다.', '그만둔다', '계속 오른다')) { s.close(); app.giveUp(); } }), btn('ink.small', '처음 화면으로', () => { s.close(); app.leave(); })] : null;
  app.sound.fx('paper'); s = sheet(inRun ? '잠깐 멈춤' : '설정', body, { foot }); return s.over;
}

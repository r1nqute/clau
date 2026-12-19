/* 각성 연대기 — 시작 */
'use strict';

function boot(data) {
  loadMeta();
  document.body.classList.toggle('nomo', !META.set.motion);
  if (data && data.S) { S = data.S; registerRun(); UI.scr = data.scr || 'game'; }
  render();
}
window.claude?.hot?.snapshot?.(() => ({ S, scr: UI.scr }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

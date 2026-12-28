// 화면 만들기에 쓰는 작은 도구. 밖에서 온 글(내 문장, Claude의 답, 남의 이름)은 언제나 글자로만 넣는다.
export function h(tag, attrs, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k in attrs || {}) {
    const v = attrs[k]; if (v === null || v === undefined || v === false) continue;
    if (k === 'on') for (const n in v) e.addEventListener(n, v[n]);
    else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]);
    else if (k === 'class') e.className += ' ' + v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
export const add = (e, kids) => { for (const k of [kids].flat(3)) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
export const put = (e, ...kids) => { e.replaceChildren(); return add(e, kids); };
// 붓으로 그린 아이콘. 말이 있으면 읽어 주고, 없으면 꾸밈으로 친다
export const icon = (name, label) => h('i.ic.i-' + name, label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' });
export const btn = (cls, label, onclick, attrs = {}) => h('button.' + cls, { type: 'button', on: { click: onclick }, ...attrs }, label);
export const $ = (s, r = document) => r.querySelector(s);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const calm = () => document.documentElement.classList.contains('calm');

// ── 잠깐 뜨는 한마디 ──
export function toast(text, { ms = 2600, kind = '' } = {}) {
  const box = $('#toasts'); while (box.children.length > 2) box.firstChild.remove(); const t = h('p.toast', { class: kind }, text); box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms); return t;
}
// ── 위에 펼치는 종이. 닫힐 때 값을 돌려준다 ──
export function sheet(title, body, { wide = false, foot = null, cls = '', onclose, sticky = false } = {}) {
  const d = h('dialog.sheet', { class: (wide ? 'wide ' : '') + cls, 'aria-label': title }); let value;
  const close = (v) => { if (!d.isConnected) return; value = v; d.classList.add('out'); setTimeout(() => { if (d.open) d.close(); d.remove(); }, calm() ? 0 : 160); done(); };
  let done; const over = new Promise((ok) => { done = () => { if (onclose) onclose(value); ok(value); }; });
  add(d, h('div.sheet-in', {}, h('header', {}, h('h2', {}, title), sticky ? null : btn('x', icon('close', '닫기'), () => close())), h('div.sheet-body', {}, body), foot ? h('footer', {}, foot) : null));
  d.addEventListener('cancel', (e) => { e.preventDefault(); if (!sticky) close(); }); d.addEventListener('click', (e) => { if (e.target === d && !sticky) close(); });
  document.body.append(d); try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } return { el: d, close, over };
}
// 예, 아니오
export async function ask(title, text, yes, no = '그만둔다') {
  let s; const p = h('p.ask', {}, text); s = sheet(title, p, { cls: 'small', foot: [btn('line', no, () => s.close(false)), btn('ink', yes, () => s.close(true))] }); return !!(await s.over);
}
// ── 글꼴: 붓글씨로 쓸 글자가 도착했는지 확인하고 쓴다 ──
export async function hand(text) { try { await Promise.race([document.fonts.load("64px 'East Sea Dokdo'", text || '가'), wait(900)]); } catch (e) { /* 다른 글꼴로 쓴다 */ } }

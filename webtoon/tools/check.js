// 원고 검사기: 글자가 화면 밖으로 넘쳤는지, 서로 겹쳤는지, 바탕과 구별이 되는지 본다.
// 실제 사이트의 뷰어를 열어 보므로 제목 칸까지 독자가 보는 그대로 검사한다.
// 쓰는 법: webtoon/ 에서 python3 -m http.server 8000 을 켜 두고
//   node tools/check.js 'http://127.0.0.1:8000/index.html#oyeok-{n}' 1,2,3,4      ({n} 자리에 회차가 들어간다)
const { chromium } = require('playwright');
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  const [url, eps] = process.argv.slice(2), b = await chromium.launch(); let bad = 0;
  await Promise.all(eps.split(',').map(async n => {
    const p = await b.newPage({ viewport: { width: 720, height: 1600 } }), out = [];
    p.on('pageerror', e => out.push('스크립트 오류: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) out.push('콘솔: ' + m.text()); });
    await p.goto(url.replace('{n}', n)); await p.waitForSelector('.t-strip.ready', { timeout: 40000 }); await p.addStyleTag({ content: '.vb{display:none!important}' });
    await p.evaluate(() => document.querySelectorAll('.t-veil').forEach(b => b.click()));      // 답 가리개를 모두 걷고 본다
    const r = await p.evaluate(async () => {
      const strip = document.querySelector('.t-strip'), pics = [...strip.querySelectorAll('img')]; pics.forEach(i => i.loading = 'eager'); await Promise.all(pics.map(i => i.decode().catch(() => 0)));
      const S = strip.getBoundingClientRect(), out = [], texts = [], all = [], hit = (a, b, m = 0) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
      document.querySelectorAll('.t-b').forEach((d, i) => {
        const B = d.getBoundingClientRect(), pic = d.querySelector('.t-f'), items = [...d.querySelectorAll('.t-ov > g[data-k]')].map(g => ({ k: g.dataset.k, t: [...g.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => { const r = t.getBoundingClientRect(), s = getComputedStyle(t), sz = +t.getAttribute('font-size'), cy = (r.top + r.bottom) / 2; return { r: { left: r.left, right: r.right, top: cy - sz * .5, bottom: cy + sz * .5 }, s: t.textContent.trim(), fill: s.fill, halo: s.stroke !== 'none', sz }; }) }));
        const first = items.map(it => it.t[0]).filter(Boolean)[0], where = `${i}번째 칸${first ? '(' + first.s.slice(0, 12) + ')' : ''}`;
        // 말풍선과 창은 글자보다 크다. 글자 둘레로 이만큼은 그 물건의 몸이다
        for (const it of items) if (it.t.length) { const [px, py] = { say: [30, 24], win: [26, 20], sign: [34, 20], toast: [24, 16], chat: [20, 16], alert: [20, 16] }[it.k] || [0, 0]; all.push({ i, where, t: it.t, box: { left: Math.min(...it.t.map(t => t.r.left)) - px, right: Math.max(...it.t.map(t => t.r.right)) + px, top: Math.min(...it.t.map(t => t.r.top)) - py, bottom: Math.max(...it.t.map(t => t.r.bottom)) + py } }); }
        items.forEach((it, a) => {
          it.t.forEach(t => {
            if (t.r.left < S.left + 4 || t.r.right > S.right - 4) out.push(where + ' 옆으로 넘침: ' + t.s);
            const slack = pic ? 90 : 2; if (t.r.top < B.top - slack || t.r.bottom > B.bottom + slack) out.push(where + ' 위아래로 넘침: ' + t.s);
            if (!t.halo && !['sfx', 'raw'].includes(it.k)) texts.push({ x: t.r.left, y: t.r.top + scrollY, w: t.r.right - t.r.left, h: t.r.bottom - t.r.top, fill: t.fill, s: t.s, where, sz: t.sz });
          });
          items.slice(a + 1).forEach(o => { const pad = ['say', 'win', 'sign', 'toast', 'chat', 'typing', 'alert'].includes(o.k) ? 9 : 0; for (const t of it.t) for (const u of o.t) if (hit(t.r, { left: u.r.left - pad, right: u.r.right + pad, top: u.r.top - pad, bottom: u.r.bottom + pad }, 1)) { out.push(`${where} 겹침: ‘${t.s}’ ↔ ‘${u.s}’`); return; } });
        });
      });
      // 걷은 가리개에 남는 '다시 가리기' 단추가 답을 덮지 않는지, 가리개가 답을 다 덮는지
      document.querySelectorAll('.t-veil').forEach(v => {
        const d = v.closest('.t-b'), V = v.getBoundingClientRect(), pill = !v.classList.contains('mini') && v.querySelector('span'), P = pill && pill.getBoundingClientRect(), T = [...d.querySelectorAll('.t-ov text')].filter(t => t.textContent.trim()).map(t => { const r = t.getBoundingClientRect(), z = +t.getAttribute('font-size') * r.height / Math.max(1, t.getBBox().height) || 0, c = (r.top + r.bottom) / 2; return { s: t.textContent.trim(), r: { left: r.left, right: r.right, top: c - z * .5, bottom: c + z * .5 } }; });
        if (!v.classList.contains('off')) out.push(d.dataset.i + '번째 칸 가리개가 걷히지 않음');
        if (P) for (const t of T) if (hit(t.r, P, 1)) { out.push(`${d.dataset.i}번째 칸 '다시 가리기'가 답을 덮음: ‘${t.s}’`); break; }
        for (const t of T) if (hit(t.r, V, 2) && (t.r.left < V.left - 1 || t.r.right > V.right + 1 || t.r.top < V.top - 1 || t.r.bottom > V.bottom + 1)) { out.push(`${d.dataset.i}번째 칸 가리개 밖으로 답이 비어져 나옴: ‘${t.s}’`); break; }
      });
      if (Math.abs(S.width - 720) > 1) out.push('원고 폭이 720 이 아님: ' + S.width);
      strip.querySelectorAll('.miss').forEach(f => out.push('그림을 못 불러옴: ' + f.querySelector('img').src));
      strip.querySelectorAll('.t-title').forEach(d => { const box = d.parentNode.getBoundingClientRect(); d.querySelectorAll('.lg, .lg-t, p').forEach(e => { const r = e.getBoundingClientRect(), s = e.getAttribute('aria-label') || e.textContent.trim(); if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) out.push('제목 칸에서 넘침: ' + s); texts.push({ x: r.left, y: r.top + scrollY, w: r.width, h: r.height, fill: getComputedStyle(e).color, s, where: '제목 칸', sz: parseFloat(getComputedStyle(e).fontSize) }); }); });
      // 이웃한 칸끼리: 앞 칸의 글을 다음 칸에서 올라온 말풍선이 덮지 않는지
      all.forEach((a, n) => { for (const b of all.slice(n + 1)) { if (b.i > a.i + 2) break; if (b.i === a.i) continue; const t = a.t.find(t => hit(t.r, b.box, 1)), u = b.t.find(u => hit(u.r, a.box, 1)); if (t || u) out.push(`${a.where} ↔ ${b.where} 칸 사이에서 겹침: ‘${(t || a.t[0]).s}’ ↔ ‘${(u || b.t[0]).s}’`); } });
      const st = document.createElement('style'); st.textContent = '.t-ov text{fill:transparent!important;stroke:none!important}.t-veil{visibility:hidden!important}.t-title *{visibility:hidden!important}'; document.head.append(st);
      return { out, texts, h: S.height, end: S.bottom + scrollY, n: strip.querySelectorAll('.t-b').length };
    });
    out.push(...r.out);
    // 글자를 감춘 채 찍어서, 글자가 놓일 자리의 바탕색을 잰다
    const cv = await b.newPage(), H = 2400; let low = 0;
    for (let y = 0; y < r.end; y += H) {
      const mine = r.texts.filter(t => t.y >= y && t.y < y + H); if (!mine.length) continue;
      await p.setViewportSize({ width: 720, height: H + 200 }); await p.evaluate(y => scrollTo(0, y), y); const top = await p.evaluate(() => scrollY); await p.waitForTimeout(40);
      const png = (await p.screenshot({ type: 'png' })).toString('base64');
      const cols = await cv.evaluate(async ({ png, mine, top }) => {
        const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
        return mine.map(t => { const x = Math.max(0, t.x | 0), y = Math.max(0, (t.y - top) | 0), w = Math.max(1, Math.min(i.width - x, t.w | 0)), h = Math.max(1, Math.min(i.height - y, t.h | 0)), d = g.getImageData(x, y, w, h).data, k = 4, out = []; for (let q = 0; q < k; q++) { let s = [0, 0, 0], n = 0; for (let yy = 0; yy < h; yy += 2) for (let xx = (w * q / k) | 0; xx < w * (q + 1) / k; xx += 2) { const o = (yy * w + xx) * 4; s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; n++; } out.push(s.map(v => v / Math.max(1, n))); } return out; });
      }, { png, mine, top });
      mine.forEach((t, i) => { const f = (t.fill.match(/[\d.]+/g) || [0, 0, 0]).map(Number), c = Math.min(...cols[i].map(q => ratio(f, q))), need = t.sz >= 30 ? 3 : 4.2; if (c < need) { low++; out.push(`${t.where} 흐린 글씨 ${c.toFixed(1)}:1 ‘${t.s}’`); } });
    }
    bad += out.length; console.log(`== ${n}화: ${r.n}칸, 높이 ${Math.round(r.h)}, 글 ${r.texts.length}줄, 걸린 것 ${out.length}건\n` + out.slice(0, 60).join('\n')); await p.close(); await cv.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})();

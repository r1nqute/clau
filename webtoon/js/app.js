/* 칸칸: 웹툰을 모아 두고 읽는 사이트
   주소는 #이름 하나로 정한다.  (없음) 홈 / #works 작품 / #my 내 서재 / #search 찾기 / #oyeok 작품 / #oyeok-info 소개 / #oyeok-3 회차 */
{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], S = window.STORE;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const newest = w => w.eps.map(e => e.date).sort().at(-1) || '';
  const main = $('#main'), works = TOON.list.map((w, i) => [w, i]).sort((a, b) => newest(b[0]).localeCompare(newest(a[0])) || a[1] - b[1]).map(x => x[0]), DAYS = ['월', '화', '수', '목', '금', '토', '일'], calm = matchMedia('(prefers-reduced-motion:reduce)');
  const key = (w, n) => `${w.id}-${n}`, byId = id => works.find(w => w.id === id), date = d => d.slice(2).replaceAll('-', '.');
  const art = (w, n) => `works/${w.id}/site/${n}.webp`;
  const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('kankan:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kankan:' + k, JSON.stringify(v)); } catch { /* 기억하지 못해도 된다 */ } } };

  /* ---------- 그림표 ---------- */
  const I = {
    back: 'M15 4 7 12l8 8', next: 'm9 4 8 8-8 8', list: 'M4 6h16M4 12h16M4 18h16', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Zm5-1.500L21 21', x: 'M5 5l14 14M19 5 5 19',
    heart: 'M12 20.500S3.500 15.400 3.500 9.300C3.500 6.400 5.700 4.500 8 4.500c1.700 0 3.200 1 4 2.500.800-1.500 2.300-2.500 4-2.500 2.300 0 4.500 1.900 4.500 4.800 0 6.100-8.500 11.200-8.500 11.200Z',
    star: 'm12 3 2.800 5.900 6.400.800-4.700 4.500 1.200 6.400L12 17.500l-5.700 3.100 1.200-6.400L2.800 9.700l6.400-.800Z', talk: 'M4 5h16v11H11l-5 4v-4H4Z', down: 'M12 4v14m-6-6 6 6 6-6', play: 'M7 5v14l12-7Z', stop: 'M8 5v14M16 5v14', plus: 'M12 5v14M5 12h14', check: 'm5 12.500 4.500 4.500L19 7.500', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'
  };
  const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  const logo = (w, kind = 'full', cls = '') => {
    const L = TOON.logo && TOON.logo[w.id] && TOON.logo[w.id][kind]; if (!L) return `<span class="lg-t ${cls}">${esc(w.title)}</span>`;
    const pen = TOON.logo[w.id].pen;
    return `<svg class="lg ${cls}"${pen ? ` style="--pl:${pen[0]};--pd:${pen[1]}"` : ''} viewBox="${L.box.join(' ')}" role="img" aria-label="${esc(w.title)}" fill="currentColor"><path d="${L.ink}"/><g class="lp"><path d="${L.red}"/>${L.pen ? `<path d="${L.pen}" stroke="currentColor" stroke-width="3.400" stroke-linejoin="round"/>` : ''}</g></svg>`;
  };

  /* ---------- 조각들 ---------- */
  const rating = keys => { const r = S.rates(keys); return r.n ? `<span class="rt">${ic('star', 'fill')}<b>${r.avg.toFixed(1)}</b><i class="vh">별점, ${r.n}명 참여</i></span>` : ''; };
  const heart = k => { const n = S.likes(k); return n ? `<span class="rt">${ic('heart', 'fill')}<b>${n}</b><i class="vh">좋아요</i></span>` : ''; };
  const seen = (w, n) => { const r = S.read(key(w, n)); return r ? r.done ? 1 : r.p : 0; };
  const bar = p => p ? `<span class="pg" aria-hidden="true"><i style="width:${Math.round(p * 100)}%"></i></span>` : '';
  /* 이어서 볼 회차: 마지막으로 본 화를 다 읽었으면 그다음 화 */
  function resume(w) {
    const last = S.reads().find(r => r.k.startsWith(w.id + '-')); if (!last) return null;
    const n = +last.k.slice(w.id.length + 1), i = w.eps.findIndex(e => e.n === n); if (i < 0) return null;
    if (last.done || last.p > .97) return w.eps[i + 1] ? { ep: w.eps[i + 1], p: seen(w, w.eps[i + 1].n) < 1 ? seen(w, w.eps[i + 1].n) : 0 } : { ep: w.eps[i], p: 1, end: true };
    return { ep: w.eps[i], p: last.p };
  }
  const goto = w => { const r = resume(w); return !r ? { href: `#${key(w, w.eps[0].n)}`, t: '첫 화 보기' } : r.end ? { href: `#${key(w, w.eps[0].n)}`, t: '처음부터 다시 보기' } : { href: `#${key(w, r.ep.n)}`, t: `${r.ep.n}화 ${r.p ? '이어 보기' : '보기'}` }; };
  const epCard = (w, e) => `<a class="ec" href="#${key(w, e.n)}"><span class="pn th"><img src="${art(w, 't' + e.n)}" alt="" width="640" height="400" loading="lazy">${bar(seen(w, e.n))}</span><b>${e.n}화 ${esc(e.title)}</b><small>${works.length > 1 ? esc(w.title) + ' · ' : ''}${date(e.date)}${seen(w, e.n) >= 1 ? ' · 읽음' : ''}</small></a>`;
  const workCard = w => `<a class="wc" href="#${w.id}"><span class="pn cv"><img src="${art(w, w.cover)}" alt="" width="600" height="800" loading="lazy">${logo(w)}</span><b>${esc(w.title)}</b><small>${esc(w.by)}</small><small class="row">${rating(w.eps.map(e => key(w, e.n)))}<span>${w.eps.length}화 · ${esc(w.state)}</span></small></a>`;

  /* ---------- 홈 ---------- */
  function home() {
    const fresh = works.flatMap(w => w.eps.map(e => ({ w, e }))).sort((a, b) => b.e.date.localeCompare(a.e.date) || a.e.n - b.e.n).slice(0, 12);
    main.innerHTML = `<h1 class="vh">칸칸 웹툰</h1>
    <section class="heroes" aria-label="추천 작품"><div class="hs">${works.map(w => `
      <div class="hero" style="--up:${w.heroUp ?? 19}vw"><picture><source media="(max-width:520px)" srcset="${art(w, w.heroTall)}"><img src="${art(w, w.hero)}" alt="${esc(w.heroAlt || '')}" width="2000" height="1000" fetchpriority="high"></picture>
        <div class="in"><h2>${logo(w)}</h2><p>${esc(w.line).replace(/\n/g, '<br>')}</p><div class="go"><a class="bt" data-go="${w.id}" href="${goto(w).href}">${goto(w).t}</a><a class="bt line" href="#${w.id}">작품 정보</a></div></div></div>`).join('')}</div>${works.length > 1 ? `<div class="hn"><button type="button" class="ib" aria-label="앞 작품">${ic('back')}</button>${works.map((w, i) => `<button type="button" class="dot" data-i="${i}" aria-label="${esc(w.title)}"><i></i></button>`).join('')}<button type="button" class="ib" aria-label="다음 작품">${ic('next')}</button></div>` : ''}</section>
    <section class="sec" id="cont" hidden></section>
    <section class="sec"><h2>새로 올라온 회차</h2><div class="rail">${fresh.map(({ w, e }) => epCard(w, e)).join('')}</div></section>
    <section class="sec" id="works"><h2>요일별 작품</h2>
      <div class="tabs" role="tablist" aria-label="올라온 요일"></div><div id="shelf" role="tabpanel" aria-live="polite"></div></section>`;
    /* 대표 그림 넘기기: 밀어서도, 단추로도 */
    const hs = $('.hs'), dots = $$('.dot'); let at = 0;
    const mark = () => { at = Math.round(hs.scrollLeft / Math.max(1, hs.clientWidth)); dots.forEach((d, i) => d.setAttribute('aria-current', i === at)); };
    const slide = i => hs.scrollTo({ left: (i + works.length) % works.length * hs.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' });
    if (dots.length) { hs.onscroll = mark; mark(); $('.hn').onclick = e => { const b = e.target.closest('button'); if (b) slide(b.dataset.i ? +b.dataset.i : at + (b === b.parentNode.firstElementChild ? -1 : 1)); }; }
    let tab = '전체';
    const tabs = ['전체', ...DAYS, '완결'], bag = t => works.filter(w => t === '전체' || (t === '완결' ? w.state === '완결' : w.day === t && w.state !== '완결'));
    const shelf = () => {
      $('.tabs').innerHTML = tabs.map(t => `<button type="button" role="tab" id="tab-${tabs.indexOf(t)}" aria-selected="${t === tab}" tabindex="${t === tab ? 0 : -1}" class="${bag(t).length ? '' : 'none'}">${t}</button>`).join('');
      const L = bag(tab);
      $('#shelf').innerHTML = tab !== '전체' && !L.length ? `<p class="nil">${tab === '완결' ? '아직 완결된 작품이 없어요.' : tab + '요일에 올라온 작품이 아직 없어요.'}</p>`
        : works.length < 3 ? `<div class="feat">${L.map(feature).join('')}${tab === '전체' ? slot : ''}</div>` : `<div class="grid">${L.map(workCard).join('')}${tab === '전체' ? slot : ''}</div>`;
    };
    $('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.textContent; shelf(); $(`.tabs [aria-selected=true]`).focus(); } };
    $('.tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); tab = tabs[(tabs.indexOf(tab) + d + tabs.length) % tabs.length]; shelf(); $(`.tabs [aria-selected=true]`).focus(); };
    shelf(); cont();
    return what => { if (what === 'read' || what === 'mode') cont(); if (what === 'votes') shelf(); };
  }
  const feature = w => `<article class="ft"><a class="pn cv" href="#${w.id}" tabindex="-1" aria-hidden="true"><img src="${art(w, w.cover)}" alt="" width="600" height="800" loading="lazy">${logo(w)}</a><div><h3><a href="#${w.id}">${esc(w.title)}</a></h3>
    <p class="meta"><span>${esc(w.by)}</span><span>${esc(w.day)}요일</span><span>${w.eps.length}화까지</span>${rating(w.eps.map(e => key(w, e.n)))}</p><p>${esc(w.about.split('\n\n').at(-1))}</p><p class="tags">${w.tags.map(t => `<a href="#search" data-q="${esc(t)}">${esc(t)}</a>`).join('')}</p>
    <div class="go"><a class="bt" href="${goto(w).href}">${goto(w).t}</a><a class="bt line" href="#${w.id}">회차 목록</a></div></div></article>`;
  const slot = `<div class="slot">${ic('plus')}<b>다음 작품이 들어올 칸</b><span>새 이야기를 만들면 이 자리에 실려요.</span></div>`;
  function cont() {
    const el = $('#cont'), L = works.map(w => ({ w, r: resume(w) })).filter(x => x.r && !x.r.end); if (!el) return;
    el.hidden = !L.length; el.innerHTML = L.length ? `<h2>이어서 보기</h2>${L.slice(0, 3).map(({ w, r }) => `<a class="ct" href="#${key(w, r.ep.n)}"><span class="pn th"><img src="${art(w, 't' + r.ep.n)}" alt="" width="640" height="400"></span><span><small>${esc(w.title)}</small><b>${r.ep.n}화 ${esc(r.ep.title)}</b>${r.p ? `<span class="row">${bar(r.p)}<small>${Math.round(r.p * 100)}% 읽음</small></span>` : '<small>다음 화가 기다리고 있어요</small>'}</span>${ic('next')}</a>`).join('')}` : '';
    for (const a of $$('[data-go]')) { const g = goto(byId(a.dataset.go)); a.href = g.href; a.textContent = g.t; }
  }

  /* ---------- 작품 ---------- */
  function series(w, tab) {
    const keys = w.eps.map(e => key(w, e.n)); let sort = mem.get('sort', 'first');
    main.innerHTML = `
    <section class="top"><div class="bgp" aria-hidden="true"><img src="${art(w, w.hero)}" alt=""></div><div class="in">
      <span class="pn cv bare"><img src="${art(w, w.cover)}" alt="${esc(w.title)} 표지" width="600" height="800"></span>
      <div class="inf"><h1>${logo(w)}</h1><p class="meta"><span>${esc(w.by)}</span><span>${esc(w.art)}</span>${w.from ? `<span>원작 ${esc(w.from)}</span>` : ''}</p><p class="ln">${esc(w.line).replace(/\n/g, '<br>')}</p><p class="row st"></p>
      <div class="go"><a class="bt" data-go="${w.id}" href="${goto(w).href}">${goto(w).t}</a><button type="button" class="bt line fav" aria-pressed="false"></button></div></div></div></section>
    <nav class="sub" aria-label="작품 메뉴"><a href="#${w.id}" ${tab ? '' : 'aria-current="page"'}>회차 ${w.eps.length}</a><a href="#${w.id}-info" ${tab ? 'aria-current="page"' : ''}>작품 소개</a></nav>
    <section class="sec" id="pane"></section>`;
    const stat = () => { const r = S.rates(keys), f = S.favs(w.id); $('.st').innerHTML = `${r.n ? `<span class="rt">${ic('star', 'fill')}<b>${r.avg.toFixed(1)}</b> 별점 ${r.n}개</span>` : '<span>아직 별점이 없어요</span>'}<span>관심 ${f}</span><span>${w.eps.length}화 · ${esc(w.state)}</span>`; const b = $('.fav'), on = !!S.myFav(w.id); b.setAttribute('aria-pressed', on); b.innerHTML = `${ic(on ? 'check' : 'plus')}${on ? '관심 작품' : '관심 등록'}`; };
    $('.fav').onclick = () => { S.fav(w.id); stat(); };
    const list = () => {
      const L = [...w.eps].sort((a, b) => sort === 'first' ? a.n - b.n : b.n - a.n);
      $('#pane').innerHTML = `<div class="lh"><h2>회차 목록</h2><div class="sw" role="group" aria-label="정렬"><button type="button" data-s="first" aria-pressed="${sort === 'first'}">첫 화부터</button><button type="button" data-s="last" aria-pressed="${sort === 'last'}">최신 화부터</button></div></div>
      <ol class="el">${L.map(e => { const k = key(w, e.n), p = seen(w, e.n); return `<li><a href="#${k}" class="${p >= 1 ? 'done' : ''}"><span class="pn th"><img src="${art(w, 't' + e.n)}" alt="" width="640" height="400" loading="lazy">${bar(p)}</span><span class="tx"><b>${e.n}화 ${esc(e.title)}</b><span class="ab">${esc(e.about)}</span>${e.learn ? `<span class="le"><i>배우는 것</i>${esc(e.learn)}</span>` : ''}<small class="row"><span>${date(e.date)}</span>${rating([k])}${heart(k)}${p >= 1 ? '<span>읽음</span>' : p ? `<span class="hot">${Math.round(p * 100)}% 읽음</span>` : ''}</small></span></a></li>`; }).join('')}</ol>`;
      $('.sw').onclick = e => { const b = e.target.closest('button'); if (b) { sort = b.dataset.s; mem.set('sort', sort); list(); $(`.sw [data-s=${sort}]`).focus(); } };
    };
    const info = () => {
      $('#pane').innerHTML = `<div class="ab-t"><div><h2>줄거리</h2>${w.about.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}<p class="tags">${w.tags.map(t => `<a href="#search" data-q="${esc(t)}">${esc(t)}</a>`).join('')}</p></div>
        ${w.guide ? `<div class="gd"><h2>이렇게 읽어요</h2><dl>${w.guide.map(g => `<div><dt class="g-${g.k}">${g.k === 'glyph' ? '<svg viewBox="0 0 200 200" aria-label="하늘의 문양"><path id="g11"/></svg>' : g.k === 'art' ? g.svg : esc(g.t)}</dt><dd>${esc(g.d)}</dd></div>`).join('')}</dl></div>` : ''}</div>
      <h2>나오는 사람들</h2><div class="cast">${w.cast.map(c => `<article><span class="pn sq"><img src="${art(w, c.img)}" alt="${esc(c.name)}" width="480" height="480" loading="lazy"></span><div><h3>${esc(c.name)}${c.age ? ` <small>${c.age}세</small>` : ''}</h3>${c.line ? `<q class="${c.sign ? 'sg' : ''}">${esc(c.line)}</q>` : ''}<p>${esc(c.text)}</p></div></article>`).join('')}</div>
      ${w.making ? `<div class="mk"><h2>만든 과정</h2>${w.making.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}`;
      if ($('#g11')) need(w, 'glyphs.js').then(() => { const g = $('#g11'); if (g && TOON.glyphs) g.setAttribute('d', TOON.glyphs[10]); });
    };
    stat(); (tab ? info : list)(); if (!tab) for (const e of w.eps.slice(0, 1)) hint(w, e.n);
    return what => { if (what === 'votes' || what === 'mode') stat(); if (!tab && what !== 'talk' && what !== 'names' && !$('#pane').contains(document.activeElement)) list(); if (what === 'read' || what === 'mode') cont(); };
  }

  /* ---------- 원고 파일 불러오기 ---------- */
  const asked = {};
  const script = src => asked[src] = asked[src] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete asked[src]; s.remove(); no(new Error(src)); }; document.body.append(s); });
  const need = (w, f) => script(`works/${w.id}/${f}`);
  const imgs = {};
  async function load(w, n) { for (const f of w.files) { await need(w, f); if (f === 'img.js' && !imgs[w.id]) imgs[w.id] = TOON.imgs; } await need(w, `ep${n}.js`); return TOON.eps[w.id][n](STRIP.T); }
  const hint = (w, n) => { const go = () => load(w, n).catch(() => { /* 미리 받기는 실패해도 된다 */ }); window.requestIdleCallback ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1500); };

  /* ---------- 뷰어 ---------- */
  let leave = null;
  function viewer(w, n) {
    const i = w.eps.findIndex(e => e.n === n), e = w.eps[i], prev = w.eps[i - 1], next = w.eps[i + 1], k = key(w, n); document.body.classList.add('reading');
    main.innerHTML = `
    <div class="vb t"><a class="ib" href="#${w.id}" aria-label="회차 목록으로">${ic('back')}</a><h1><small>${esc(w.title)}</small>${n}화 ${esc(e.title)}</h1><button type="button" class="ib" id="toc" aria-expanded="false" aria-controls="drawer" aria-label="다른 회차 고르기">${ic('list')}</button><i class="pr"><i></i></i></div>
    <div id="strip" aria-label="${n}화 원고"><p class="ld"><span></span>원고를 펴는 중</p></div>
    <div class="aft"><section class="rate"><h2>이번 화는 어땠나요?</h2><div class="sr"><div class="stars" aria-hidden="true">${'<i></i>'.repeat(5)}</div><input type="range" id="stars" min="1" max="10" step="1" value="10" aria-label="별점"></div><p class="rs"></p><button type="button" class="bt" id="rate"></button></section>
      <button type="button" class="lk" aria-pressed="false"></button>
      <section class="nt"><h2>작가의 말</h2><p>${esc(e.note)}</p></section>
      ${next ? `<a class="nx" href="#${key(w, next.n)}"><span class="pn th"><img src="${art(w, 't' + next.n)}" alt="" width="640" height="400" loading="lazy"></span><span><small>다음 화</small><b>${next.n}화 ${esc(next.title)}</b><span>${esc(next.about)}</span></span>${ic('next')}</a>`
        : `<div class="nx last"><span><small>지금은 여기까지</small><b>다음 화는 아직 올라오지 않았어요</b><span>새 회차가 올라오면 이 자리에서 바로 이어집니다.</span></span><a class="bt line" href="#${w.id}">회차 목록</a></div>`}
      <section class="tk" id="talk"><h2>댓글 <b class="cn"></b></h2><div class="wr"><textarea id="say" maxlength="300" rows="3" placeholder="이번 화 이야기를 남겨 보세요" aria-label="댓글 쓰기"></textarea><div class="row"><small class="where"></small><small class="ct-n">0/300</small><button type="button" class="bt" disabled>등록</button></div></div><div class="sw" role="group" aria-label="댓글 정렬" hidden><button type="button" data-s="new" aria-pressed="true">최신순</button><button type="button" data-s="hot" aria-pressed="false">좋아요순</button></div><ul class="cl"></ul></section></div>
    <div class="vb b"><button type="button" class="ib lk2" aria-pressed="false" aria-label="좋아요"></button><button type="button" class="ib" id="totalk" aria-label="댓글로 가기">${ic('talk')}<span class="cn"></span></button><button type="button" class="ib" id="auto" aria-pressed="false" aria-label="자동으로 넘기기">${ic('play')}<span></span></button><span class="sp"></span>
      <a class="ib tx" ${prev ? `href="#${key(w, prev.n)}"` : 'aria-disabled="true"'}>${ic('back')}이전 화</a><a class="ib tx" ${next ? `href="#${key(w, next.n)}"` : 'aria-disabled="true"'}>다음 화${ic('next')}</a></div>
    <div id="drawer" hidden><div class="dw" role="dialog" aria-modal="true" aria-label="회차 고르기"><header><b>${esc(w.title)}</b><button type="button" class="ib" aria-label="닫기">${ic('x')}</button></header><ol class="el">${w.eps.map(x => `<li><a href="#${key(w, x.n)}" ${x.n === n ? 'aria-current="true"' : ''}><span class="pn th"><img src="${art(w, 't' + x.n)}" alt="" width="640" height="400" loading="lazy">${bar(seen(w, x.n))}</span><span class="tx"><b>${x.n}화 ${esc(x.title)}</b><small>${x.n === n ? '지금 보는 화' : seen(w, x.n) >= 1 ? '읽음' : date(x.date)}</small></span></a></li>`).join('')}</ol></div></div>`;
    const strip = $('#strip'), B = document.body, fill = $('.pr i'); let ready = false, live = true, ahead = null, lastY = scrollY, tick = 0, saved = S.read(k), auto = 0, speed = 1, raf = 0, rest = 0;

    /* 원고 */
    const open = () => load(w, n).then(async blocks => {
      const el = document.createElement('div'), im = imgs[w.id] || {};
      await STRIP.mount(el, blocks, { base: `works/${w.id}/img/`, meta: im.meta, alt: im.alt, fonts: w.fonts, title: b => cover(w, e, b, next) }); ahead = STRIP.ahead(el);
      if (!live) return; strip.replaceChildren(el); ready = true;
      const back = hot && hot.k === k ? hot.y : null; hot = null;
      if (back) scrollTo(0, back);
      else if (saved && !saved.done && saved.p > .03 && saved.p < .97) { at(saved.p); toast('읽던 곳에서 이어집니다.', '처음부터', () => scrollTo({ top: 0, behavior: 'instant' })); }
      lastY = scrollY; look(); if (next) hint(w, next.n);
    }).catch(err => { console.error(err); if (live) { strip.innerHTML = `<div class="ld err"><p>원고를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p><button type="button" class="bt">다시 불러오기</button></div>`; $('.err button').onclick = () => { strip.innerHTML = '<p class="ld"><span></span>원고를 펴는 중</p>'; open(); }; } });
    const place = () => { const r = strip.getBoundingClientRect(); return Math.min(1, Math.max(0, (innerHeight * .6 - r.top) / r.height)); };
    const at = p => { const r = strip.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height * p - innerHeight * .6); };
    function look() {
      if (!ready) return; ahead(); const p = place(), y = scrollY, down = y > lastY + 6, up = y < lastY - 6; fill.style.transform = `scaleX(${p})`;
      if (p >= .995 || y < 60) B.classList.remove('hush'); else if (down) B.classList.add('hush'); else if (up && !auto) B.classList.remove('hush');
      if (down || up) lastY = y;
      clearTimeout(rest); if (Date.now() - tick > 1200) save(); else rest = setTimeout(save, 250);
    }
    /* 읽는 동안 가끔, 그리고 멈출 때마다 자리를 적는다 */
    function save() { if (!live || !ready) return; tick = Date.now(); const p = place(); if (p > .01) S.mark(k, p, p > .97); }
    let queued = false; const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (live) look(); }); } };
    addEventListener('scroll', onScroll, { passive: true });
    let down = null; strip.onpointerdown = ev => { down = [ev.clientX, ev.clientY, Date.now()]; };
    strip.onpointerup = ev => { if (down && Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) < 8 && Date.now() - down[2] < 500 && !ev.target.closest('a,button')) { if (auto) play(false); else B.classList.toggle('hush'); } down = null; };

    /* 자동으로 넘기기 */
    const play = on => {
      cancelAnimationFrame(raf); auto = on ? 1 : 0; const b = $('#auto'); b.setAttribute('aria-pressed', !!on); b.innerHTML = `${ic(on ? 'stop' : 'play')}<span>${on ? speed + '배' : ''}</span>`; b.setAttribute('aria-label', on ? `자동 넘기기 ${speed}배, 누르면 속도 바꾸기` : '자동으로 넘기기'); if (!on) return;
      let t0 = performance.now(), y = scrollY; const step = t => { if (!live || !auto) return; y += (t - t0) * .11 * speed; t0 = t; if (Math.abs(y - scrollY) > 60) y = scrollY; scrollTo({ top: y, behavior: 'instant' }); if (place() >= 1) return play(false); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    };
    $('#auto').onclick = () => { if (!auto) { speed = 1; play(true); } else if (speed < 3) { speed++; play(true); } else play(false); };
    const halt = () => { if (auto) play(false); }; addEventListener('wheel', halt, { passive: true }); addEventListener('touchmove', halt, { passive: true });

    /* 별점, 좋아요 */
    const stars = $('#stars'), paint = v => { $('.stars').style.setProperty('--v', v / 10); stars.setAttribute('aria-valuetext', v + '점'); };
    const vote = () => { const m = S.myRate(k), r = S.rates([k]); if (document.activeElement !== stars) stars.value = m || 10; paint(+stars.value); $('.rs').innerHTML = r.n ? `평균 <b>${r.avg.toFixed(1)}</b>점, ${r.n}명 참여` : '아직 별점이 없어요. 첫 별점을 남겨 주세요.'; label(); };
    const label = () => { const m = S.myRate(k); $('#rate').textContent = m && m === +stars.value ? `${m}점 남김` : `${stars.value}점 ${m ? '으로 바꾸기' : '남기기'}`; $('#rate').disabled = !!m && m === +stars.value; };
    stars.oninput = () => { paint(+stars.value); label(); }; $('#rate').onclick = () => { S.rate(k, +stars.value); toast(`${stars.value}점을 남겼어요.`); };
    const likes = () => { const on = S.myLike(k), c = S.likes(k); $('.lk').setAttribute('aria-pressed', on); $('.lk').innerHTML = `${ic('heart', on ? 'fill' : '')}좋아요${c ? ` <b>${c}</b>` : ''}`; $('.lk2').setAttribute('aria-pressed', on); $('.lk2').innerHTML = `${ic('heart', on ? 'fill' : '')}<span>${c || ''}</span>`; };
    $('.lk').onclick = $('.lk2').onclick = () => S.like(k);

    /* 댓글 */
    const box = $('#say'), send = $('.tk .wr .bt'); let sort = 'new';
    const talk = () => {
      const L = S.talk(k); if (sort === 'hot') L.sort((a, b) => b.hearts - a.hearts || b.at - a.at); for (const c of $$('.cn')) c.textContent = L.length || ''; $('.tk .sw').hidden = L.length < 2;
      $('.cl').replaceChildren(...(L.length ? L.map(c => { const li = document.createElement('li'); li.innerHTML = `<p class="wh"><b></b>${c.my && c.name !== '나' ? '<i>내 댓글</i>' : ''}<time></time></p><p class="tt"></p><p class="row"><button type="button" class="hb" aria-pressed="${c.hearted}">${ic('heart', c.hearted ? 'fill' : '')}<span>${c.hearts || ''}</span><i class="vh">댓글 좋아요</i></button>${S.canDrop(c) ? '<button type="button" class="dl">지우기</button>' : ''}</p>`; $('.wh b', li).textContent = c.name; $('time', li).textContent = ago(c.at); $('.tt', li).textContent = c.t; $('.hb', li).onclick = () => S.heart(c.id); const d = $('.dl', li); if (d) d.onclick = () => { if (d.dataset.sure) { S.drop(c); return; } d.dataset.sure = 1; d.textContent = '정말 지울까요?'; setTimeout(() => { if (d.isConnected) { delete d.dataset.sure; d.textContent = '지우기'; } }, 3500); }; return li; }) : [Object.assign(document.createElement('li'), { className: 'nil', textContent: '아직 댓글이 없어요.' })]));
    };
    const where = () => { $('.where').textContent = S.trouble ? '저장소에 닿지 않아 이 기기에 먼저 담아 두었어요.' : S.mode === 'cloud' ? '이 페이지를 볼 수 있는 사람에게 보여요.' : S.mode === 'local' ? '이 기기에만 저장돼요.' : ''; };
    box.oninput = () => { $('.ct-n').textContent = `${box.value.length}/300`; send.disabled = !box.value.trim(); draft = box.value ? { k, t: box.value } : null; };
    if (draft && draft.k === k) { box.value = draft.t; box.oninput(); }
    /* form 을 쓰지 않고 단추로 바로 보낸다. 글상자에서는 Ctrl(⌘)+Enter 로도 보낸다 */
    send.onclick = () => { const t = box.value.trim(); if (!t) return; S.say(k, t); box.value = ''; box.oninput(); box.focus(); };
    box.onkeydown = ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && !ev.isComposing) { ev.preventDefault(); send.click(); } };
    $('.tk .sw').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; sort = b.dataset.s; for (const x of $$('.tk .sw button')) x.setAttribute('aria-pressed', x === b); talk(); };
    $('#totalk').onclick = () => $('#talk').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });

    /* 회차 서랍 */
    const drawer = $('#drawer'), behind = [...main.children, ...$$('.skip, #bar, #foot')].filter(x => x !== drawer), still = on => { for (const x of behind) x.inert = on; };
    const show = on => { drawer.hidden = !on; still(on); $('#toc').setAttribute('aria-expanded', on); (on ? $('.dw .ib') : $('#toc')).focus(); };
    $('#toc').onclick = () => show(true); drawer.onclick = ev => { if (ev.target === drawer || ev.target.closest('.dw .ib')) show(false); };
    const keys = ev => {
      if (ev.key === 'Tab' && !drawer.hidden) { const f = $$('a,button', drawer), i = f.indexOf(document.activeElement); if (ev.shiftKey ? i < 1 : i === f.length - 1 || i < 0) { ev.preventDefault(); f.at(ev.shiftKey ? -1 : 0).focus(); } return; }
      if (ev.target.closest && ev.target.closest('input,textarea,select') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === 'Escape') { if (!drawer.hidden) show(false); else location.hash = w.id; } else if (!drawer.hidden) return;
      else if (ev.key === 'ArrowLeft' && prev) location.hash = key(w, prev.n); else if (ev.key === 'ArrowRight' && next) location.hash = key(w, next.n);
      else if (ev.key === 'j' || ev.key === 'k') scrollBy({ top: innerHeight * .8 * (ev.key === 'j' ? 1 : -1), behavior: calm.matches ? 'auto' : 'smooth' });
    };
    addEventListener('keydown', keys);
    vote(); likes(); talk(); where(); open();
    leave = () => { save(); clearTimeout(rest); live = false; auto = 0; still(false); cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('wheel', halt); removeEventListener('touchmove', halt); removeEventListener('keydown', keys); B.classList.remove('reading', 'hush'); };
    snap = () => ({ k, y: scrollY });
    return what => { if (what === 'votes') { vote(); likes(); } if (what === 'votes' || what === 'talk' || what === 'names' || what === 'mode') talk(); if (what === 'mode') where(); };
  }
  /* 원고 안의 제목 칸과 마지막 칸 */
  function cover(w, e, b, next) {
    const d = document.createElement('div'); d.className = b.dark ? 'dk' : ''; const [y, m, dd] = e.date.split('-');
    d.innerHTML = b.end ? `<p class="en"><span>${e.n}화 끝</span>${next ? `<b>다음 화 「${esc(next.title)}」</b>` : '<b>다음 화에서 이어집니다</b>'}</p>` : `${logo(w)}<p><b>${e.n}화</b> ${esc(e.title)}</p>`; return d;
  }
  const ago = t => { const m = (Date.now() - t) / 6e4, d = new Date(t); return !t ? '' : m < 1 ? '방금' : m < 60 ? `${m | 0}분 전` : m < 1440 ? `${m / 60 | 0}시간 전` : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };

  /* ---------- 내 서재 ---------- */
  function my() {
    const draw = () => {
      const fav = works.filter(w => S.myFav(w.id)), reads = S.reads().map(r => { const m = r.k.match(/^(.+)-(\d+)$/), w = m && byId(m[1]), e = w && w.eps.find(x => x.n === +m[2]); return e && { r, w, e }; }).filter(Boolean), says = S.mine();
      main.innerHTML = `<section class="sec my"><h1>내 서재</h1><p class="where">${S.trouble ? '저장소에 닿지 않아 지금은 이 기기에 먼저 담아 두고 있어요.' : S.mode === 'cloud' ? '읽던 자리와 관심 작품은 나만 보이고, 다른 기기에서도 이어집니다.' : S.mode === 'local' ? '지금은 이 기기에만 저장되고 있어요.' : '기록을 불러오는 중이에요.'}</p>
      <h2>최근에 본 회차</h2>${reads.length ? `<div class="rail">${reads.slice(0, 8).map(({ w, e }) => epCard(w, e)).join('')}</div><button type="button" class="bt line sm" id="forget">본 기록 지우기</button>` : `<div class="nil">아직 본 회차가 없어요. <a href="#${works[0].id}-1">첫 화부터 시작하기</a></div>`}
      <h2>관심 작품</h2>${fav.length ? `<div class="grid">${fav.map(workCard).join('')}</div>` : '<div class="nil">작품 화면에서 ‘관심 등록’을 누르면 여기에 모입니다.</div>'}
      <h2>내가 쓴 댓글</h2>${says.length ? `<ul class="cl mine">${says.map(c => { const m = c.k.match(/^(.+)-(\d+)$/), w = m && byId(m[1]); return `<li><a href="#${esc(c.k)}">${w ? esc(w.title) + ' ' + m[2] + '화' : ''}</a><p class="tt">${esc(c.t)}</p><time>${ago(c.at)}</time></li>`; }).join('')}</ul>` : '<div class="nil">아직 쓴 댓글이 없어요.</div>'}</section>`;
      const f = $('#forget'); if (f) f.onclick = () => { if (f.dataset.sure) { S.forget(); toast('본 기록을 지웠어요.'); draw(); } else { f.dataset.sure = 1; f.textContent = '정말 지울까요? 한 번 더 누르세요'; } };
    };
    draw(); return what => { if (what !== 'names') draw(); };
  }

  /* ---------- 찾기 ---------- */
  let query = '';
  function search() {
    main.innerHTML = `<section class="sec find"><h1 class="vh">찾기</h1><label class="fb">${ic('search')}<input type="search" id="q" placeholder="작품, 회차, 인물, 태그" autocomplete="off" aria-label="찾을 말"></label><p class="tags">${[...new Set(works.flatMap(w => [...w.tags, ...w.cast.map(c => c.name)]))].slice(0, 9).map(t => `<button type="button">${esc(t)}</button>`).join('')}</p><div id="hits" aria-live="polite"></div></section>`;
    const q = $('#q'), norm = s => s.toLowerCase().replace(/\s+/g, '');
    const run = () => {
      query = q.value; const t = norm(query), hit = s => norm(s).includes(t), out = $('#hits'); if (!t) { out.innerHTML = ''; return; }
      const W = works.filter(w => hit([w.title, w.by, w.about, w.line, ...w.tags, ...w.cast.map(c => c.name)].join(' '))), E = works.flatMap(w => w.eps.filter(e => hit([w.title, e.title, e.about, e.learn || '', `${e.n}화`].join(' '))).map(e => [w, e])), C = works.flatMap(w => w.cast.filter(c => hit(c.name + c.text)).map(c => [w, c]));
      out.innerHTML = W.length + E.length + C.length ? `${W.length ? `<h2>작품</h2><div class="grid">${W.map(workCard).join('')}</div>` : ''}${E.length ? `<h2>회차</h2><div class="rail">${E.map(([w, e]) => epCard(w, e)).join('')}</div>` : ''}${C.length ? `<h2>인물</h2><div class="who">${C.map(([w, c]) => `<a href="#${w.id}-info"><span class="pn sq"><img src="${art(w, c.img)}" alt="" width="480" height="480" loading="lazy"></span><b>${esc(c.name)}</b><small>${esc(w.title)}</small></a>`).join('')}</div>` : ''}` : `<p class="nil">‘<b></b>’에 맞는 작품이나 회차가 없어요.</p>`;
      const b = $('.nil b', out); if (b) b.textContent = query.trim();
    };
    q.value = query; q.oninput = run; $('.find .tags').onclick = e => { const b = e.target.closest('button'); if (b) { q.value = b.textContent; run(); } }; run(); q.focus({ preventScroll: true });
  }

  /* ---------- 알림 ---------- */
  let away = 0;
  function toast(t, act, fn) {
    const el = $('#toast'); el.replaceChildren(document.createTextNode(t)); clearTimeout(away);
    if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act; b.onclick = () => { fn(); el.classList.remove('on'); }; el.append(b); }
    el.classList.add('on'); away = setTimeout(() => el.classList.remove('on'), act ? 6000 : 2400);
  }

  /* ---------- 길 찾기 ---------- */
  const spots = {}; let here = null, clicked = false, watch = null, hot = null, draft = null, snap = null;
  function route(firstY) {
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^(.+)-(\d+)$/), w = byId(h.replace(/-info$/, '')) , v = m && byId(m[1]), ep = v && v.eps.some(e => e.n === +m[2]);
    if (h === 'main') { main.focus(); return; }
    if (here !== null) spots[here] = scrollY; if (leave) { leave(); leave = null; } snap = null; $('#toast').classList.remove('on');
    const name = ep ? h : w ? h : ['my', 'search', 'works'].includes(h) ? h : '';
    watch = ep ? viewer(v, +m[2]) : w ? series(w, h.endsWith('-info')) : h === 'my' ? my() : h === 'search' ? search() : home();
    for (const a of $$('#bar nav a, #bar .ib')) a.toggleAttribute('aria-current', a.hash === '#' + (w || ep ? 'works' : name));
    const back = here !== null && !clicked && spots[name]; here = name; clicked = false; document.title = ep ? `${m[2]}화 ${v.eps.find(e => e.n === +m[2]).title} - ${v.title}` : w ? w.title : '칸칸 웹툰';
    if (name === 'works' && !back) $('#works').scrollIntoView(); else scrollTo({ top: ep ? 0 : firstY ?? (back || 0), behavior: 'instant' });
    if (!firstY && h !== 'search' && document.activeElement !== document.body) main.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; if (a.dataset.q) query = a.dataset.q; clicked = true; if (a.hash === location.hash || a.getAttribute('href') === '#') { e.preventDefault(); if (a.getAttribute('href') === '#' && location.hash) location.hash = ''; else route(); } });
  addEventListener('hashchange', () => route());
  S.on(what => { if (watch) watch(what); });

  $('#foot-works').innerHTML = works.map(w => `<a href="#${w.id}">${esc(w.title)}</a>`).join('');
  const start = d => { d = d || {}; if (d.draft) draft = d.draft; if (d.v) hot = d.v; if (typeof d.q === 'string') query = d.q; route(d.v ? undefined : d.y); S.connect(); };
  const H = window.claude && window.claude.hot;
  if (H && H.snapshot) H.snapshot(() => ({ v: snap ? snap() : null, y: scrollY, draft, q: query }));
  if (H && H.ready) H.ready(start); else start(H && H.data);
}

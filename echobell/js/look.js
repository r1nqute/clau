'use strict';
// 외모: 도트에서 머리·피부·눈·목도리·옷을 골라내 물들이고, 장식을 얹어 주인공 그림(me_0~5)을 만든다
const LOOK = {
  // [그림 꼬리표, 이름, 여자인가]
  st: [['', '짧은 머리', 0], ['b', '울프컷', 0], ['c', '단발', 1], ['d', '긴 생머리', 1], ['e', '높은 묶음', 1], ['f', '양 갈래', 1], ['g', '긴 웨이브', 1], ['h', '땋은 머리', 1], ['i', '당고 머리', 1], ['j', '낮은 묶음', 0]],
  // [이름, 어두운색, 가운데색, 밝은색]
  hair: [['청록', 0], ['검정', '#0c0c14', '#2c2c3c', '#6a6c88'], ['흑갈', '#1c100c', '#4a3026', '#8a6450'], ['밤색', '#2c1408', '#7a4420', '#c08850'], ['금발', '#5a3810', '#d8a030', '#ffeb98'], ['백금', '#5a4a40', '#d0bca0', '#fffaea'], ['은색', '#30384c', '#98a4bc', '#f0f6ff'], ['빨강', '#38080c', '#b0242c', '#ff7868'], ['주황', '#481808', '#dc6420', '#ffb868'], ['분홍', '#58183c', '#e870a0', '#ffc8dc'], ['자주', '#300c34', '#98308c', '#e888d8'], ['보라', '#201040', '#6840b0', '#b898f4'], ['남색', '#0c1238', '#2c4494', '#7ca0ec'], ['하늘', '#143858', '#4aa8e0', '#b8ecff'], ['풀빛', '#0c2c14', '#3c8c3c', '#a0dc78'], ['박하', '#144838', '#58c8a0', '#c8ffe4']],
  skin: [['기본', 0], ['우유', '#c88c80', '#ffe4d8', '#fff6f0'], ['복숭아', '#c07058', '#ffc8a8', '#ffe4cc'], ['햇살', '#a05c38', '#eca878', '#ffd0a0'], ['구릿빛', '#7c4024', '#cc8450', '#eeb080'], ['갈색', '#50281c', '#94583a', '#c08a60'], ['짙은 갈색', '#2c1610', '#643a28', '#946048'], ['달빛', '#7878a8', '#ccd0f0', '#f0f4ff']],
  eye: [['갈색', 0], ['검정', '#181820'], ['파랑', '#2870dc'], ['하늘', '#30b4ec'], ['초록', '#2c9c4c'], ['금색', '#e8a010'], ['빨강', '#dc2838'], ['분홍', '#ec5c98'], ['보라', '#8c48dc'], ['은색', '#8c9cb4']],
  coat: [['직업 색', 0], ['진홍', 352], ['주황', 22], ['금빛', 42], ['연두', 88], ['초록', 135], ['청록', 175], ['하늘', 200], ['파랑', 222], ['보라', 268], ['자주', 300], ['분홍', 332], ['잿빛', -1]],
  scarf: [['하양', 0], ['빨강', '#e03c44'], ['주황', '#f08838'], ['노랑', '#f8cc48'], ['초록', '#48b060'], ['하늘', '#58b8f0'], ['남색', '#3850a8'], ['보라', '#9058d0'], ['분홍', '#f490b8'], ['검정', '#34343f']],
  ac: [['', '없음'], ['cat', '고양이 귀'], ['ribbon', '큰 리본'], ['crown', '왕관'], ['flower', '꽃관'], ['witch', '마녀 모자'], ['straw', '밀짚모자'], ['goggle', '고글'], ['halo', '천사 고리'], ['horn', '작은 뿔'], ['bell', '종 장식']],
};
const LOOKN = { st: '머리 모양', hair: '머리색', eye: '눈', skin: '피부', coat: '옷 색', scarf: '목도리', ac: '장식' };
// 장식: [머리 너비에 견준 너비, 머리 꼭대기에서 내려오는 정도(장식 높이의 몇 배), 옆으로 밀기]
const ACPOS = { cat: [.95, .85, 0], ribbon: [.7, .55, .12], crown: [.62, .72, 0], flower: [1.02, .85, 0], witch: [1.35, .74, 0], straw: [1.45, .72, 0], goggle: [1.0, .8, 0], halo: [.95, 0, 0], horn: [.95, .6, 0], bell: [.42, .6, .3] };
const newLook = () => ({ st: 0, hair: 0, eye: 0, skin: 0, coat: 0, scarf: 0, ac: 0 });
const Look = {
  cur: null, sheet: -1, cache: {},
  hex: h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)],
  ramp(c, v) { const [a, b, d] = c, u = v < .5 ? v * 2 : v * 2 - 1, p = v < .5 ? a : b, q = v < .5 ? b : d; return [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * u); },
  hsl(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M / 255]; },
  rgb(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }; return [f(5), f(3), f(1)]; },
  navy(d, i) { return this.hsl(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])[0] > 199; },
  // 픽셀마다 어느 부위인지: 1 머리 2 피부 3 눈 4 목도리 5 옷
  parts(d, w, h, cls, port) {
    const m = new Uint8Array(w * h), at = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], N = w * h, teal = new Uint8Array(N), headY = port ? h * .72 : h * .56;
    for (let i = 0; i < N; i++) { if (d[i * 4 + 3] < 128) continue; const [r, g, b] = at(i), [H, s, v] = this.hsl(r, g, b); if (H > 150 && H < (port === 2 ? 209 : 203) && v > .1 && (s > .3 || s > .12 && v > .5 && (i / w | 0) < h * (port ? .5 : .4))) teal[i] = 1; }
    // 머리: 위쪽의 청록에서 시작해 이어진 청록을 따라간다 (긴 머리도 잡고, 옷의 청록은 두고)
    const q = []; for (let i = 0; i < N; i++) if (teal[i] && ((i / w | 0) < h * (port ? .4 : .34) || port && i % w > w * .74 && !this.navy(d, i))) { m[i] = 1; q.push(i); }
    while (q.length) { const i = q.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && teal[j] && !m[j]) { m[j] = 1; q.push(j); } }
    let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let i = 0; i < N; i++) if (m[i] === 1) { const y = i / w | 0, x = i % w; if (y < headY) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const base = { knight: [195, 250], archer: [75, 157], mage: [235, 310], drum: null, priest: [185, 240], novice: [195, 250], port: [port === 2 ? 208 : 202, 250] }[port ? 'port' : cls]; let fx0 = w, fx1 = 0, fy0 = h, fy1 = 0;
    for (let i = 0; i < N; i++) {
      if (d[i * 4 + 3] < 128 || m[i]) continue; const [r, g, b] = at(i), [H, s, v] = this.hsl(r, g, b), y = i / w | 0, x = i % w;
      if (H < 42 && s > .1 && s < .56 && v > .62 && r > g && g > b) { m[i] = 2; if (y < headY && x >= x0 && x <= x1) { fx0 = Math.min(fx0, x); fx1 = Math.max(fx1, x); fy0 = Math.min(fy0, y); fy1 = Math.max(fy1, y); } }
      else if ((s < .2 || port && s < .3 && H > 190 && H < 270) && v > (port ? .42 : .5) && y > h * (port ? .5 : .4) && y < h * (port ? 1 : cls === 'priest' || cls === 'knight' ? .56 : .7)) m[i] = 4;
      else if (base ? H > base[0] && H < base[1] && s > .2 && v > .12 : s < .4 && v < .42 && v > .1 && y > h * .45) m[i] = 5;
    }
    // 눈: 얼굴 안쪽에 따로 떨어져 있는 갈색 덩어리. 얼굴 가장자리에 닿거나 너무 크면 그늘이다
    const fw = fx1 - fx0, fh = fy1 - fy0, e = new Uint8Array(N); for (let i = 0; i < N; i++) { if (d[i * 4 + 3] < 128 || m[i] === 1 || m[i] === 5) continue; const y = i / w | 0, x = i % w; if (x < fx0 || x > fx1 || y < fy0 || y > fy1) continue; const [H, s, v] = this.hsl(...at(i)); if ((H < 45 || H > 340) && s > .35 && v > .2 && v < .72) e[i] = 1; }
    for (let i = 0; i < N; i++) if (e[i] === 1) { const c = [i]; e[i] = 2; let a0 = w, a1 = 0, b0 = h, b1 = 0; for (let k = 0; k < c.length; k++) { const p = c[k], x = p % w, y = p / w | 0; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); for (const j of [p - 1, p + 1, p - w, p + w]) if (e[j] === 1) { e[j] = 2; c.push(j); } } const my = (b0 + b1) / 2, mx = (a0 + a1) / 2; if (c.length > (port ? 25 : 0) && my > fy0 + fh * .25 && my < fy0 + fh * .78 && (!port || a0 > fx0 + fw * .03 && a1 < fx1 - fw * .08) && a1 - a0 < fw * .5 && b1 - b0 < fh * .5) for (const p of c) m[p] = 3; }
    // 이처럼 작은 흰 조각은 목도리가 아니다
    if (port) for (let i = 0; i < N; i++) if (m[i] === 4) { const c = [i]; m[i] = 9; for (let k = 0; k < c.length; k++) for (const j of [c[k] - 1, c[k] + 1, c[k] - w, c[k] + w]) if (m[j] === 4) { m[j] = 9; c.push(j); } if (c.length < 160 && (c[0] / w | 0) < h * .72) for (const j of c) m[j] = 0; }
    if (port) for (let i = 0; i < N; i++) if (m[i] === 9) m[i] = 4;
    return { m, x0, x1, y0, y1 };
  },
  // 그림 한 장 물들이기. 장식 몫으로 여백을 둔 캔버스를 돌려준다
  dye(img, sx, sy, w, h, L, cls, port) {
    const P = port ? 90 : 26, c = document.createElement('canvas'); c.width = w + P * 2; c.height = h + P; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(img, sx, sy, w, h, P, P, w, h);
    const D = x.getImageData(P, P, w, h), d = D.data, K = this.parts(d, w, h, cls, port), m = K.m, R = n => { const o = LOOK[n][L[n]]; return o && o[1] ? o.slice(1).map(this.hex) : 0; }, hr = R('hair'), sk = R('skin'), ey = LOOK.eye[L.eye][1] && this.hex(LOOK.eye[L.eye][1]), sc = LOOK.scarf[L.scarf][1] && this.hex(LOOK.scarf[L.scarf][1]);
    const bare = !port && !L.st && ['novice', 'knight', 'drum'].includes(cls); let ch = LOOK.coat[L.coat][1], csat = 1, cbr = 1, rel = null; if (!L.coat && L.cos) { const k = COSTUMES[L.cos]; rel = k.hue; csat = k.sat === undefined ? 1 : k.sat; cbr = k.br || 1; }
    for (let i = 0; i < m.length; i++) {
      const k = m[i]; if (!k) continue; const o = i * 4, r = d[o], g = d[o + 1], b = d[o + 2], v = Math.max(r, g, b) / 255; let q = null;
      if (k === 1 && hr) q = this.ramp(hr, Math.min(1, Math.max(0, (v - .12) / .62))); else if (k === 2 && sk) q = this.ramp(sk, Math.min(1, Math.max(0, (v - .62) / .38) ** 1.3 * .75 + (1 - this.hsl(r, g, b)[1]) * .22)); else if (k === 3 && ey) q = ey.map(e => e * (.45 + v * .95)); else if (k === 4 && sc && !bare) q = sc.map(e => Math.min(255, e * (.32 + v * .82)));
      else if (k === 5 && (ch || rel !== null)) { let [H, s, V] = this.hsl(r, g, b); const dark = cls === 'drum' && !port; if (dark) { s = Math.max(s, .5); V = Math.min(1, V * 1.45); if (rel !== null) H = 350; } q = ch === -1 ? [V * 235, V * 235, V * 245] : this.rgb(rel !== null ? (H + rel + 360) % 360 : ch, Math.min(1, s * csat), Math.min(1, V * cbr)); }
      if (q) { d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; }
    }
    x.putImageData(D, P, P); const ac = LOOK.ac[L.ac][0], n = 'ac_' + ac + (port ? '_b' : '');
    if (ac && ATLAS[n] && K.x1 > K.x0) { // 머리 윗부분의 가운데와 너비에 맞춘다
      const lim = K.y0 + (K.x1 - K.x0) * .45; let a0 = w, a1 = 0; const col = []; for (let i = 0; i < m.length; i++) if (m[i] === 1 && (i / w | 0) < lim) col.push(i % w); col.sort((a, b) => a - b); a0 = col[col.length * .03 | 0]; a1 = col[col.length * .97 | 0]; const full = port ? a1 - a0 : clamp(a1 - a0, 26, 36);
      const A = ATLAS[n], s = Img.sheets[A[0]], [kw, ky, kx] = ACPOS[ac], W2 = A[3], H2 = A[4], X = Math.round((a0 + a1) / 2 + full * kx - W2 / 2), Y = Math.round(K.y0 - H2 + H2 * ky + (ac === 'halo' ? -full * .06 : 0)); if (s && s.ok) x.drawImage(s, A[1], A[2], A[3], A[4], X + P, Y + P, W2, H2);
    }
    return { c, P, w, h };
  },
  frames(cls, L) { const st = LOOK.st[L.st][0], b = has(`h_${cls}${st}_0`) ? `h_${cls}${st}` : `h_${cls}`, r = []; for (let i = 0; i < 6; i++) { const n = has(b + '_' + i) ? b + '_' + i : b + '_0', a = ATLAS[n]; r.push(a ? { ...this.dye(Img.sheets[a[0]], a[1], a[2], a[3], a[4], L, cls), ax: a[5] === undefined ? a[3] / 2 : a[5] } : null); } return r; },
  of(s) { return { ...newLook(), ...s.look, cos: s.cos || 0 }; },
  // 지금 주인공의 여섯 장을 만들어 'me_0'~'me_5'로 등록한다
  build() {
    if (!S) return; const L = this.of(S), key = S.cls + JSON.stringify(L); if (key === this.cur) return; const a = ATLAS[`h_${S.cls}_0`]; if (!a) return; const s = Img.sheets[a[0]]; if (!s.ok) { if (!s.lk) { s.lk = 1; s.done.then(() => { s.lk = 0; this.build(); }); } return; }
    this.cur = key; const F = this.frames(S.cls, L), W1 = F.reduce((n, f) => n + f.c.width, 0), c = document.createElement('canvas'); c.width = W1; c.height = Math.max(...F.map(f => f.c.height)); c.ok = true; c.done = Promise.resolve(c); const x = c.getContext('2d'); if (this.sheet < 0) { this.sheet = Img.sheets.length; Img.sheets.push(c); } else Img.sheets[this.sheet] = c;
    let X = 0; F.forEach((f, i) => { x.drawImage(f.c, X, 0); ATLAS['me_' + i] = [this.sheet, X, 0, f.c.width, f.c.height, f.ax + f.P]; X += f.c.width; delete Img.flash['me_' + i + '|white']; for (const k in Img.flash) if (k.startsWith('me_')) delete Img.flash[k]; });
    this.port(L);
  },
  // 큰 얼굴 그림
  port(L) {
    const st = LOOK.st[L.st][0], k = st + JSON.stringify(L); if (this.cache[k]) return this.cache[k]; const ks = Object.keys(this.cache); if (ks.length > 6) delete this.cache[ks[0]];
    return this.cache[k] = (async () => { let im = await Img.load(`assets/port/p_hero${st}.webp`).done; if (!im.ok) im = await Img.load('assets/port/p_hero.webp').done; if (!im.ok) return null; await Img.sheets[0].done; const n = ATLAS['ac_' + LOOK.ac[L.ac][0] + '_b']; if (n) await Img.sheets[n[0]].done; return this.dye(im, 0, 0, im.width, im.height, L, 'novice', st === 'd' || st === 'f' ? 2 : 1); })();
  },
  // 화면 안의 data-me(얼굴), data-h="직업,포즈"(전신) 캔버스를 채운다
  fill(root, L = this.of(S), cls = S && S.cls) {
    root.querySelectorAll('canvas[data-me]').forEach(async e => { const r = await this.port(L); if (!r) return; e.width = r.c.width; e.height = r.c.height; e.getContext('2d').drawImage(r.c, 0, 0); });
    root.querySelectorAll('canvas[data-h]').forEach(e => { const [k, i] = e.dataset.h.split(','), a = ATLAS[`h_${k || cls}_0`]; if (!a) return; Img.sheets[a[0]].done.then(() => { const f = this.frames(k || cls, L)[+i || 0], z = +e.dataset.z || 2, x = e.getContext('2d'); e.width = e.width; x.imageSmoothingEnabled = false; x.drawImage(f.c, Math.round(e.width / 2 - (f.ax + f.P) * z), e.height - f.c.height * z, f.c.width * z, f.c.height * z); }); });
  },
  // 이야기 그림 속 주인공의 머리색도 맞춘다 [왼, 위, 오른, 아래] (그림 크기에 대한 비율)
  // 머리 모양에 맞는 이야기 그림이 있으면 그 이름을, 없으면 처음 그림을 쓴다
  cgn(n) { const t = LOOK.st[this.of(S).st], v = n === 'cg_title' ? (t[2] ? 'cg_titlew' : n) : n + t[0]; return CGS[v] ? v : n; },
  // 머리 자리 그림(_m)이 하얀 곳만 고른 머리색으로 바꾼다
  async cg(n, im) {
    const h = LOOK.hair[this.of(S).hair]; if (!CGS[n] || !h[1]) return null; const m = await Img.cg(n + '_m').done; if (!m || !m.width) return null;
    const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, W, H); const M = x.getImageData(0, 0, W, H).data; x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, W, H), d = D.data, R = h.slice(1).map(this.hex), hi = CGS[n];
    for (let i = 0; i < d.length; i += 4) { const a = M[i] / 255; if (a < .1) continue; const v = Math.max(d[i], d[i + 1], d[i + 2]) / 255, q = this.ramp(R, Math.min(1, .12 + v / hi * .7)); for (let k = 0; k < 3; k++) d[i + k] += (q[k] - d[i + k]) * a; } x.putImageData(D, 0, 0); return c;
  },
  ok: i => !i || has(`h_novice${LOOK.st[i][0]}_0`),
  // 고르는 화면
  html(L, name) {
    const sw = (k, o, i) => { const col = k === 'coat' ? (o[1] === 0 ? 'conic-gradient(#4a5aa0,#3c8c4c,#7a4ab0,#4a5aa0)' : o[1] < 0 ? '#9a9aa4' : `hsl(${o[1]} 60% 50%)`) : o[1] ? (o[2] || o[1]) : { hair: '#1f7a78', skin: '#ffd2ac', eye: '#7a4420', scarf: '#f4f4f8' }[k]; return `<button class="sw ${L[k] === i ? 'on' : ''}" data-l="${k},${i}" title="${o[0]}" aria-label="${LOOKN[k]} ${o[0]}" style="background:${col}"></button>`; };
    return `<div class="look"><div class="lkv"><canvas data-me class="lkp"></canvas><canvas data-h=",0" data-z="3" width="210" height="300" class="lkb"></canvas></div><div class="lko">${name === undefined ? '' : `<label>이름 <input maxlength="8" value="${esc(name)}"></label>`}<div class="lkr"><b>주인공</b><div>${['남자', '여자'].map((t, i) => i && !LOOK.st.some((o, j) => o[2] && Look.ok(j)) ? '' : `<button class="btn ${LOOK.st[L.st][2] === i ? '' : 'b2'}" data-g="${i}">${t}</button>`).join('')}</div></div>${Object.keys(LOOKN).map(k => `<div class="lkr"><b>${LOOKN[k]}</b><div>${k === 'st' || k === 'ac' ? LOOK[k].map((o, i) => k === 'st' && (o[2] !== LOOK.st[L.st][2] || !Look.ok(i)) || k === 'ac' && i && !has('ac_' + o[0]) ? '' : `<button class="btn ${L[k] === i ? '' : 'b2'}" data-l="${k},${i}">${o[1]}</button>`).join('') : LOOK[k].map((o, i) => sw(k, o, i)).join('')}</div></div>`).join('')}<div class="lkf"><button class="btn b2" data-rnd>아무렇게나</button><button class="btn b2" data-def>처음 모습</button><button class="btn" data-ok>${name === undefined ? '이 모습으로' : '모험 시작'}</button></div></div></div>`;
  },
  // 고르기 창을 열고, 정하면 done(모습, 이름)
  edit(root, L, cls, name, done, draw) {
    const show = keep => { const nmv = root.querySelector('.look input'); if (nmv) name = nmv.value; draw(this.html(L, name)); this.fill(root, L, cls); root.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.l.split(','); L[k] = +i; if (k === 'coat' && +i) L.cos = 0; Snd.fx('ui'); show(b.dataset.l); }); root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = +b.dataset.g; if (LOOK.st[L.st][2] !== g) L.st = Math.max(0, LOOK.st.findIndex((o, i) => o[2] === g && Look.ok(i))); Snd.fx('ok'); show('g' + g); }); root.querySelector('[data-rnd]').onclick = () => { for (const k in LOOKN) do L[k] = irnd(0, LOOK[k].length - 1); while (k === 'st' && !Look.ok(L.st)); if (Math.random() < .5) L.skin = irnd(0, 3); if (Math.random() < .4) L.ac = 0; Snd.fx('ok'); show('rnd'); }; root.querySelector('[data-def]').onclick = () => { Object.assign(L, newLook()); Snd.fx('ok'); show('def'); }; const ok = () => { const i = root.querySelector('.look input'), { cos, ...l } = L; done(l, i ? i.value.trim().slice(0, 8) || '벨' : null); }; root.querySelector('[data-ok]').onclick = ok; const inp = root.querySelector('.look input'); if (inp) inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) ok(); }; const f = keep === 'rnd' ? '[data-rnd]' : keep === 'def' ? '[data-def]' : keep === 'g0' || keep === 'g1' ? `[data-g="${keep[1]}"]` : keep ? `[data-l="${keep}"]` : '[data-ok]'; const e = root.querySelector(f); if (e) e.focus(); };
    show();
  },
};

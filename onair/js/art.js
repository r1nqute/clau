'use strict';
// ON AIR! — 캐릭터 그림 공방
// 머리 단위(두개골 반지름 = 1) 좌표로 머리카락·옷을 한 번 정의하고,
// 초상화(64px)·전투 스프라이트(48px)·필드 꼬마(20x28)를 같은 정의에서 뽑는다.
(function () {
  const px = OA.px;
  const A = OA.art = {};
  A.H = {};

  // =====================================================================
  // 표정 도장 (초상화 크기)
  // K 눈선, k 아래 속눈썹, I 홍채 어둠, i 홍채, j 홍채 밝음, P 동공, w 흰자, H 하트, S 별
  // =====================================================================
  const EYE = {
    open: ['.KKKKK.', 'KKKKKKK', 'KIIIIIw', '.IPPPIw', '.iPPPiw', '.iiiiiw', '..jjjw.', '..kkk..'],
    happy: ['.......', '.......', '..KKK..', '.KKKKK.', 'KK...KK', 'K.....K', '.......', '.......'],
    calm: ['.......', '.......', '.......', '.......', 'K.....K', 'KK...KK', '.KKKKK.', '.......'],
    squeeze: ['.......', 'KK.....', '.KKK...', '...KKK.', '.KKK...', 'KK.....', '.......', '.......'],
    wide: ['..KKK..', '.KKKKK.', 'KwwIwwK', 'KwIPIwK', 'KwwiwwK', '.KwwwK.', '..KKK..', '.......'],
    angry: ['.......', 'KK.....', '.KKKK..', '.KKKKKK', '.IPPPIw', '.iPPiiw', '..jjj..', '.......'],
    sad: ['.......', '....KKK', '..KKKK.', 'KKKIIIw', '.IPPPIw', '.iiiiiw', '..jjjw.', '...kk..'],
    half: ['.......', '.......', '.......', '.KKKKK.', 'KKKKKKK', '.IPPPIw', '.iiiijw', '..kkk..'],
    sharp: ['.......', '.......', '.KKKKK.', 'KKKKKKK', 'KIPPPIw', '.iiiiiw', '..kkk..', '.......'],
    star: ['.KKKKK.', 'KKKKKKK', 'KIISIIw', '.ISSSIw', '.iiSiiw', '.iiiiiw', '..jjjw.', '..kkk..'],
    heart: ['.KKKKK.', 'KKKKKKK', 'KHH.HHw', '.HHHHHw', '.HHHHHw', '..HHHw.', '...Hw..', '.......'],
    swirl: ['.KKKKK.', 'KwwwwwK', 'KwKKKwK', 'KwKwKwK', 'KwKwwwK', 'KwwKKKK', '.KKKKK.', '.......'],
    cry: ['.......', '.KKKKK.', 'KKKKKKK', 'KwwwwwK', '.KwwwK.', '..KKK..', '.......', '.......'],
    tear: ['.KKKKK.', 'KKKKKKK', 'KIIIIIw', '.IPPPIw', '.iPPPiw', '.iiiiiw', '.wjjjw.', '..www..'],
    gentle: ['.......', '.KKKKK.', 'KKKKKKK', 'KIIIIIw', '.IPPPIw', '.iPPPiw', '..jjjw.', '.kk....'],
    cool: ['.......', '.KKKKKK', 'KKKKKKK', '.IPPPIw', '.iPPPiw', '.iiijjw', '..kkk..', '.......']
  };
  // 하이라이트: 좌우 같은 쪽(왼쪽 위)에서 빛이 온다
  const EYE_HL = {
    open: [[1, 3], [2, 3], [1, 4], [4, 5]], tear: [[1, 3], [2, 3], [1, 4], [4, 5], [3, 6]],
    sad: [[1, 4], [2, 4], [4, 5]], angry: [[1, 4], [4, 5]], half: [[1, 5], [2, 5]],
    sharp: [[1, 4], [2, 4]], star: [], heart: [[1, 3]], wide: [[3, 3]],
    gentle: [[1, 4], [2, 4], [1, 5], [4, 6]], cool: [[1, 3], [2, 3], [4, 4]]
  };
  // 입: M 입선, m 입속, t 혀, T 이
  const MOUTH = {
    neutral: ['MMM'],
    smile: ['M...M', '.MMM.'],
    small: ['M.M', '.M.'],
    open: ['MMMMM', 'MmmmM', '.Mtm.', '..M..'],
    laugh: ['MMMMMMM', 'MmmmmmM', '.MmttM.', '..MMM..'],
    o: ['.MM.', 'MmmM', 'MmmM', '.MM.'],
    smallo: ['.M.', 'M.M', '.M.'],
    frown: ['.MMM.', 'M...M'],
    wavy: ['.M.M.M', 'M.M.M.'],
    cat: ['M..M..M', '.MM.MM.'],
    grin: ['MMMMMMM', 'MTTTTTM', '.MMMMM.'],
    grit: ['MMMMM', 'MTMTM', '.MMM.'],
    smirk: ['....M', 'MMMM.'],
    tongue: ['M...M', '.MMM.', '..tt.'],
    wail: ['.MMMMM.', 'MmmmmmM', 'MmtttmM', '.MMMMM.'],
    pout: ['.MM.', 'M..M'],
    shout: ['.MMMMM.', 'MmmmmmM', 'MmmmmmM', '.MmttM.', '..MMM..']
  };
  // 눈썹 (왼쪽 기준, 오른쪽은 뒤집는다). B 눈썹
  const BROW = {
    neutral: ['.BBBB', 'B....'],
    up: ['.BBB.', 'B...B'],
    angry: ['BB...', '..BB.', '....B'],
    sad: ['...BB', '.BB..', 'B....'],
    raised: ['.BBB.', 'B...B', '.....']
  };
  const EXPR = {
    normal: { eyes: 'open', mouth: 'smile', brow: 'neutral', name: '기본' },
    smile: { eyes: 'open', mouth: 'open', brow: 'up', name: '미소' },
    happy: { eyes: 'happy', mouth: 'open', brow: 'up', name: '기쁨' },
    laugh: { eyes: 'squeeze', mouth: 'laugh', brow: 'up', fx: ['blush'], name: '폭소' },
    surprised: { eyes: 'wide', mouth: 'o', brow: 'raised', fx: ['exclaim'], name: '놀람' },
    angry: { eyes: 'angry', mouth: 'shout', brow: 'angry', fx: ['vein'], name: '화남' },
    sad: { eyes: 'sad', mouth: 'frown', brow: 'sad', fx: ['tear'], name: '슬픔' },
    cry: { eyes: 'squeeze', mouth: 'wail', brow: 'sad', fx: ['tears'], name: '엉엉' },
    flustered: { eyes: 'open', mouth: 'wavy', brow: 'sad', fx: ['blush', 'sweat'], name: '당황' },
    wink: { eyes: 'open', eyesR: 'happy', mouth: 'tongue', brow: 'up', fx: ['sparkle1'], name: '윙크' },
    smug: { eyes: 'half', mouth: 'smirk', brow: 'neutral', name: '의기양양' },
    sleepy: { eyes: 'calm', mouth: 'smallo', brow: 'neutral', fx: ['zzz'], name: '졸림' },
    sparkle: { eyes: 'star', mouth: 'open', brow: 'up', fx: ['sparkles'], name: '반짝' },
    love: { eyes: 'heart', mouth: 'cat', brow: 'up', fx: ['blush', 'hearts'], name: '하트' },
    dizzy: { eyes: 'swirl', mouth: 'wavy', brow: 'sad', fx: ['sweat'], name: '어질' },
    determined: { eyes: 'sharp', mouth: 'grit', brow: 'angry', name: '결의' },
    pout: { eyes: 'half', mouth: 'pout', brow: 'angry', fx: ['blush', 'puff'], name: '삐짐' },
    shock: { eyes: 'wide', mouth: 'wavy', brow: 'sad', fx: ['gloom', 'sweat'], name: '멘붕' },
    teary: { eyes: 'tear', mouth: 'pout', brow: 'sad', fx: ['blush'], name: '글썽' }
  };
  A.EXPR = EXPR;
  A.EXPR_LIST = Object.keys(EXPR);

  // 표정 효과 도장
  const FX = {
    blush: ['.b.b.b', 'b.b.b.'],
    sweat: ['.s.', '.s.', 'sSs', 'sWs', '.s.'],
    vein: ['rr.rr', 'r...r', '.....', 'r...r', 'rr.rr'],
    exclaim: ['yy', 'yy', 'yy', '..', 'yy'],
    heart: ['p.p', 'ppp', '.p.'],
    spark: ['..y..', '..y..', 'yyWyy', '..y..', '..y..'],
    spark1: ['.y.', 'yWy', '.y.'],
    z: ['zzz', '.z.', 'zzz']
  };
  const FXC = {
    b: '#ff8fae', s: '#a8e4ff', S: '#6cc6ff', W: '#ffffff', r: '#ff4f6a', y: '#ffe066', p: '#ff6fae', z: '#c9b8ff'
  };

  // =====================================================================
  // 머리 맥락: 머리 단위 → 픽셀
  // =====================================================================
  function HC(B, view, cx, cy, R, o) {
    o = o || {};
    const flip = !!o.flip, rot = o.rot || 0;
    const sx = flip ? -R : R;
    const xf = px.xf(cx, cy, sx, R, rot), xfm = px.xf(cx, cy, -sx, R, rot);
    return {
      B, view, R, cx, cy, flip, rot, lod: o.lod || (R >= 11 ? 'hi' : R >= 6.5 ? 'mid' : 'lo'),
      xf, xfm, chin: o.chin || (R >= 11 ? 1.2 : 1.1),
      P: () => px.P(xf), PM: () => px.P(xfm),
      pt: (u, v) => px.xfPt(xf, u, v), ptm: (u, v) => px.xfPt(xfm, u, v)
    };
  }
  A.HC = HC;

  // 원호를 경로에 붙인다 (각도 라디안, a0 → a1)
  A.H.arc = function (P, cx, cy, rx, ry, a0, a1) {
    const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * 10));
    for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.l(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
    return P;
  };
  // 가닥: 뿌리(x0,y0) 반폭 w → 끝(x1,y1), bend 만큼 휜다
  A.H.lock = function (P, x0, y0, w, x1, y1, bend, tipW) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-6;
    const nx = -dy / L, ny = dx / L;
    bend = bend || 0; tipW = tipW || 0;
    const mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
    return P.m(x0 + nx * w, y0 + ny * w)
      .q(mx + nx * w * 0.7, my + ny * w * 0.7, x1 + nx * tipW, y1 + ny * tipW)
      .l(x1 - nx * tipW, y1 - ny * tipW)
      .q(mx - nx * w * 0.7, my - ny * w * 0.7, x0 - nx * w, y0 - ny * w);
  };
  // 앞머리: 정수리 덮개 + 가닥 끝. pts 는 왼쪽 관자놀이 → 오른쪽 관자놀이 (홈과 끝이 번갈아)
  A.H.fringe = function (P, pts, o) {
    o = o || {};
    const cx = o.cx || 0, cy = o.cy === undefined ? -0.05 : o.cy, r = o.r || 1.14, ry = o.ry || r;
    P.m(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const down = b[1] > a[1];
      // 내려갈 때는 바깥으로 불룩, 올라갈 때는 곧게
      const k = o.curl === undefined ? 0.45 : o.curl;
      if (down) P.q(a[0] + (b[0] - a[0]) * 0.15, a[1] + (b[1] - a[1]) * k + 0.08, b[0], b[1]);
      else P.q(a[0] + (b[0] - a[0]) * 0.85, a[1] + (b[1] - a[1]) * 0.55, b[0], b[1]);
    }
    const last = pts[pts.length - 1], first = pts[0];
    let a0 = Math.atan2((last[1] - cy) / ry, (last[0] - cx) / r), a1 = Math.atan2((first[1] - cy) / ry, (first[0] - cx) / r);
    if (a1 > a0) a1 -= Math.PI * 2;
    A.H.arc(P, cx, cy, r, ry, a0, a1);
    return P;
  };
  // 물결 가장자리 덩어리(솜이용): 중심선 위아래로 출렁이는 윤곽
  A.H.blob = function (P, pts, amp, freq) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      out.push(b);
      const mx = (b[0] + c[0]) / 2, my = (b[1] + c[1]) / 2;
      const dx = c[0] - b[0], dy = c[1] - b[1], L = Math.hypot(dx, dy) || 1;
      out.push([mx + dy / L * amp, my - dx / L * amp]);
      void a; void freq;
    }
    P.m(out[0][0], out[0][1]);
    P.spline(out.concat([out[0]]), false);
    return P;
  };

  // =====================================================================
  // 얼굴
  // =====================================================================
  A.face = function (hc, o) {
    const { B, view } = hc;
    o = o || {};
    const chin = hc.chin;
    if (view === 'front') {
      B.fill(hc.P().ell(0, 0, 1, 1), 'skin@face');
      B.fill(hc.P().m(-0.985, -0.05).c(-0.985, 0.78, -0.52, chin, 0, chin).c(0.52, chin, 0.985, 0.78, 0.985, -0.05), 'skin@face');
      if (!o.noEars) { B.fill(hc.P().ell(-0.99, 0.34, 0.17, 0.24), 'skin@face'); B.fill(hc.P().ell(0.99, 0.34, 0.17, 0.24), 'skin@face'); }
    } else if (view === 'side') {
      B.fill(hc.P().ell(0.05, 0, 1, 1), 'skin@face');
      const p = hc.P().m(-0.9, -0.35).l(-0.97, 0.05).l(-1.0, 0.24).l(-1.05, 0.38).l(-1.12, 0.5).l(-1.02, 0.58).l(-1.03, 0.66).l(-0.98, 0.74)
        .q(-0.95, 0.95, -0.7, chin - 0.05).q(-0.3, chin - 0.05, 0.1, 0.8).l(0.4, 0.4).l(0.2, -0.3);
      B.fill(p, 'skin@face');
      if (!o.noEars) B.fill(hc.P().ell(0.12, 0.36, 0.17, 0.24), 'skin@face');
    } else {
      B.fill(hc.P().ell(0, 0, 1, 1), 'skin@face');
      B.fill(hc.P().m(-0.9, 0.2).q(-0.6, 1.0, 0, 1.0).q(0.6, 1.0, 0.9, 0.2), 'skin@face');
      if (!o.noEars) { B.fill(hc.P().ell(-0.99, 0.34, 0.17, 0.24), 'skin@face'); B.fill(hc.P().ell(0.99, 0.34, 0.17, 0.24), 'skin@face'); }
    }
  };
  // 눈 자리 (최종 해상도 정수 좌표)
  A.eyeSpots = function (hc) {
    if (hc.view === 'front') {
      const l = hc.pt(-0.44, 0.36), r = hc.pt(0.44, 0.36);
      return [l, r];
    }
    if (hc.view === 'side') return [hc.pt(-0.6, 0.34)];
    return [];
  };

  // 초상화 표정 찍기 (얼굴 도장은 선을 그은 뒤)
  A.facePortrait = function (hc, exprName, o) {
    const { B } = hc;
    o = o || {};
    const ex = Object.assign({}, EXPR[exprName] || EXPR.normal, (o.over && o.over[exprName]) || {});
    if (o.baseEyes && ex.eyes === 'open') ex.eyes = o.baseEyes;
    const map = {
      K: 'ink:-1', k: 'ink:1', I: 'eye:-2', i: 'eye:0', j: 'eye:1', P: 'eye:-3', w: '#fbf6ff', h: '#ffffff',
      H: '#ff5c9a', S: '#fff6a8'
    };
    const [L, Rr] = A.eyeSpots(hc);
    const ew = 7, eh = 8;
    const lx = Math.round(L[0] - 3.5), rx = Math.round(Rr[0] - 3.5), ey = Math.round(L[1] - 4);
    const eL = EYE[ex.eyes] || EYE.open, eR = EYE[ex.eyesR || ex.eyes] || EYE.open;
    B.stamp(eL, lx, ey, map);
    B.stamp(eR, rx, ey, map, { flip: true });
    for (const [side, name, x0, fl] of [[0, ex.eyes, lx, false], [1, ex.eyesR || ex.eyes, rx, true]]) {
      const hl = EYE_HL[name];
      if (!hl) continue;
      void side; void fl;
      for (const [hx, hy] of hl) B.stamp(['h'], x0 + hx, ey + hy, map);
    }
    void ew; void eh;
    // 눈썹
    const bm = { B: o.browCol || 'hair:-2' };
    const br = BROW[ex.brow] || BROW.neutral;
    B.stamp(br, lx + 1, ey - 3 - (ex.brow === 'raised' ? 1 : 0), bm);
    B.stamp(br, rx + 1, ey - 3 - (ex.brow === 'raised' ? 1 : 0), bm, { flip: true });
    // 코
    const nose = hc.pt(0, 0.66);
    B.stamp(['n'], Math.round(nose[0]) - 1, Math.round(nose[1]), { n: 'skin:-1' });
    // 입
    const mo = MOUTH[ex.mouth] || MOUTH.smile;
    const mp = hc.pt(0, 0.86);
    B.stamp(mo, Math.round(mp[0] - mo[0].length / 2), Math.round(mp[1]) - 1, { M: 'skin:-3', m: '#7a2440', t: '#ff7d93', T: '#ffffff' });
    // 효과
    const fx = ex.fx || [];
    const put = (tpl, x, y, f) => B.stamp(FX[tpl], Math.round(x), Math.round(y), FXC, { flip: f });
    if (fx.indexOf('blush') >= 0 || o.blush) {
      put('blush', lx - 1, ey + 7); put('blush', rx + 2, ey + 7);
    }
    if (fx.indexOf('puff') >= 0) { const c = hc.pt(0.78, 0.7); B.stamp(['pp', 'pp'], Math.round(c[0]), Math.round(c[1]), { p: 'skin:1' }); }
    if (fx.indexOf('sweat') >= 0) { const p = hc.pt(1.05, -0.35); put('sweat', p[0], p[1]); }
    if (fx.indexOf('vein') >= 0) { const p = hc.pt(0.72, -0.62); put('vein', p[0], p[1]); }
    if (fx.indexOf('exclaim') >= 0) { const p = hc.pt(1.25, -1.15); put('exclaim', p[0], p[1]); put('exclaim', p[0] + 3, p[1] + 1); }
    if (fx.indexOf('tear') >= 0) {
      B.stamp(['s', 's', 'S', 'S'], lx + 1, ey + 7, FXC);
    }
    if (fx.indexOf('tears') >= 0) {
      B.stamp(['SS', 'sS', 'sS', 'Ss', 'S.', 's.'], lx + 1, ey + 5, FXC);
      B.stamp(['SS', 'Ss', 'Ss', 'sS', '.S', '.s'], rx + 4, ey + 5, FXC);
    }
    if (fx.indexOf('gloom') >= 0) {
      for (let k = 0; k < 6; k++) { const p = hc.pt(-0.5 + k * 0.2, -0.55); B.stamp(['g', '.', 'g', 'g', '.'].slice(k % 2), Math.round(p[0]), Math.round(p[1]), { g: '#8b6cc9' }); }
    }
    if (fx.indexOf('zzz') >= 0) { const p = hc.pt(1.2, -1.25); put('z', p[0], p[1]); put('z', p[0] + 4, p[1] - 4); }
    if (fx.indexOf('hearts') >= 0) { const p = hc.pt(1.18, -0.9); put('heart', p[0], p[1]); put('heart', p[0] + 5, p[1] + 5); const q = hc.pt(-1.45, -0.6); put('heart', q[0], q[1]); }
    if (fx.indexOf('sparkles') >= 0) { const p = hc.pt(1.22, -1.0); put('spark', p[0], p[1]); const q = hc.pt(-1.5, -0.3); put('spark1', q[0], q[1]); }
    if (fx.indexOf('sparkle1') >= 0) { const p = hc.pt(1.2, -0.2); put('spark1', p[0], p[1]); }
  };

  // 작은 얼굴 (전투·꼬마)
  const SEYE = { // 옆모습 눈 (왼쪽을 본다)
    open: ['KK.', 'Kiw', 'ij.'], happy: ['...', '.K.', 'K.K'], pain: ['K..', '.K.', 'K..'],
    angry: ['K..', '.KK', 'Kiw'], swirl: ['KK.', 'K.K', '.K.'], calm: ['...', '...', 'KKK'], wide: ['KKK', 'KwK', 'KKK']
  };
  const CEYE = { // 앞모습 꼬마 눈
    open: ['K', 'i'], happy: ['.', 'K'], pain: ['K', 'K'], angry: ['K', 'i'], swirl: ['K', 'K'], calm: ['.', 'K'], wide: ['K', 'K']
  };
  const BEYE = { // 앞모습 전투 크기 눈
    open: ['KK', 'Ki', 'ij'], happy: ['..', 'KK', 'K.'], pain: ['K.', '.K', 'K.'], angry: ['K.', 'KK', 'ij'], swirl: ['KK', 'KK', '..'], calm: ['..', '..', 'KK'], wide: ['KK', 'KK', 'KK']
  };
  const SMALL_EXPR = {
    normal: 'open', smile: 'open', happy: 'happy', laugh: 'happy', surprised: 'wide', angry: 'angry', sad: 'open', cry: 'pain',
    flustered: 'open', wink: 'happy', smug: 'calm', sleepy: 'calm', sparkle: 'open', love: 'happy', dizzy: 'swirl',
    determined: 'angry', pout: 'calm', shock: 'wide', teary: 'open', pain: 'pain'
  };
  A.faceSmall = function (hc, exprName) {
    const { B } = hc;
    const e = SMALL_EXPR[exprName] || 'open';
    const map = { K: 'ink:-1', i: 'eye:0', j: 'eye:1', w: '#fbf6ff' };
    if (hc.view === 'side') {
      const p = A.eyeSpots(hc)[0];
      const t = SEYE[e];
      const big = hc.R >= 6.5;
      if (big) B.stamp(t, Math.round(p[0] - 1), Math.round(p[1] - 1), map, { flip: hc.flip });
      else B.stamp(CEYE[e], Math.round(p[0]), Math.round(p[1] - 1), map);
      if (big && (exprName === 'angry' || exprName === 'determined' || exprName === 'laugh' || exprName === 'happy' || exprName === 'smile' || exprName === 'surprised' || exprName === 'cry')) {
        const m = hc.pt(-0.92, 0.74);
        B.stamp(exprName === 'surprised' ? ['M', 'M'] : ['M'], Math.round(m[0]), Math.round(m[1]), { M: 'skin:-3' });
      }
      if (exprName === 'flustered' || exprName === 'love' || exprName === 'laugh' || exprName === 'pout') {
        const c = hc.pt(-0.45, 0.66);
        B.stamp(['b'], Math.round(c[0]), Math.round(c[1]), { b: '#ff8fae' });
      }
    } else if (hc.view === 'front') {
      const [L, Rr] = A.eyeSpots(hc);
      const big = hc.R >= 6.5;
      const t = big ? BEYE[e] : CEYE[e];
      const ox = big ? 1 : 0;
      B.stamp(t, Math.round(L[0] - ox), Math.round(L[1] - 1), map);
      B.stamp(t, Math.round(Rr[0] - ox + (big ? 0 : 0)), Math.round(Rr[1] - 1), map, { flip: true });
      if (big) {
        const m = hc.pt(0, 0.82);
        B.stamp(e === 'happy' ? ['M.M', '.M.'] : e === 'wide' ? ['M', 'M'] : ['MM'], Math.round(m[0] - 1), Math.round(m[1]), { M: 'skin:-3' });
      }
      if (exprName === 'flustered' || exprName === 'love' || exprName === 'laugh') {
        B.stamp(['b'], Math.round(L[0] - 1), Math.round(L[1] + 2), { b: '#ff8fae' });
        B.stamp(['b'], Math.round(Rr[0] + 1), Math.round(Rr[1] + 2), { b: '#ff8fae' });
      }
    }
  };

  // =====================================================================
  // 상반신 (초상화)
  // =====================================================================
  // 목과 어깨: 머리 단위
  A.bustBase = function (hc, o) {
    const { B } = hc;
    o = o || {};
    B.fill(hc.P().rect(-0.27, 0.6, 0.54, 1.15), 'skin@neck');
    const sh = o.shoulder || 1.0;
    const P = hc.P().m(-0.32, 1.42).q(-0.9, 1.62, -1.7 * sh, 1.92).q(-2.25 * sh, 2.12, -2.4 * sh, 2.7).l(-2.55 * sh, 3.6).l(2.55 * sh, 3.6).l(2.4 * sh, 2.7).q(2.25 * sh, 2.12, 1.7 * sh, 1.92).q(0.9, 1.62, 0.32, 1.42);
    B.fill(P, (o.mat || 'c1') + '@body');
  };
  // 옷 종류별 상반신 그림. 모두 머리 단위.
  const BUST = {};
  A.BUST = BUST;
  // 둥근 목선
  function neckline(hc, mat, depth, wid) {
    hc.B.fill(hc.P().m(-wid, 1.38).q(0, 1.38 + depth * 2, wid, 1.38).l(wid, 1.2).l(-wid, 1.2), mat, { clip: 'body' });
  }
  BUST.hoodie = function (hc) {
    const { B } = hc;
    // 후드 덩어리(목 뒤로 둘러진 고리)
    B.fill(hc.P().m(-1.1, 1.78).q(-0.75, 1.36, 0, 1.44).q(0.75, 1.36, 1.1, 1.78).q(0.7, 2.22, 0, 2.16).q(-0.7, 2.22, -1.1, 1.78), 'c1:0@collar');
    B.fill(hc.P().m(-0.72, 1.7).q(0, 2.12, 0.72, 1.7).q(0, 1.84, -0.72, 1.7), 'c1:-1@collar');
    B.fill(hc.P().m(-0.36, 1.52).q(0, 1.78, 0.36, 1.52).l(0.3, 1.3).l(-0.3, 1.3), 'skin@neck');
    // 끈
    const a = hc.pt(-0.3, 2.0), b = hc.pt(-0.36, 2.7), c = hc.pt(0.3, 2.0), d = hc.pt(0.36, 2.7);
    B.line(a[0], a[1], b[0], b[1], 'c3:0@cord', 0.9);
    B.line(c[0], c[1], d[0], d[1], 'c3:0@cord', 0.9);
    B.dot(b[0], b[1] + 0.5, 'c3:-1@cord'); B.dot(d[0], d[1] + 0.5, 'c3:-1@cord');
    // 주머니 위 하트 패치
    const h = hc.pt(-1.25, 2.35);
    B.fill(hc.P().ell(-1.25, 2.45, 0.32, 0.3), 'c2:0@patch');
    void h;
  };
  BUST.jersey = function (hc) {
    const { B } = hc;
    // 어깨 줄무늬
    for (const s of [-1, 1]) {
      const P = s < 0 ? hc.P() : hc.PM();
      B.fill(P.m(-0.75, 1.62).q(-1.5, 1.8, -2.25, 2.3).l(-2.4, 2.75).q(-1.5, 2.15, -0.75, 1.92), 'c2@body2', { clip: 'body' });
    }
    // V 목
    B.fill(hc.P().m(-0.55, 1.42).l(0, 2.25).l(0.55, 1.42).l(0.3, 1.42).l(0, 1.9).l(-0.3, 1.42), 'c2@collar');
    B.fill(hc.P().m(-0.3, 1.42).l(0, 1.9).l(0.3, 1.42), 'skin@neck');
    // 번호 판
    B.fill(hc.P().rect(0.75, 2.2, 0.85, 0.75), 'c2:0@patch');
  };
  BUST.onesie = function (hc) {
    const { B } = hc;
    B.fill(hc.P().ell(0, 3.0, 1.05, 0.95), 'c2@belly', { clip: 'body' });
    neckline(hc, 'skin@neck', 0.1, 0.32);
    const a = hc.pt(0, 1.62), b = hc.pt(0, 3.4);
    B.line(a[0], a[1], b[0], b[1], 'c1:-2@zip', 0.9);
    B.dot(a[0] + 1, a[1] + 2, 'c3:1@zip'); B.dot(a[0] + 1, a[1] + 3, 'c3:0@zip');
  };
  BUST.stage = function (hc) {
    const { B } = hc;
    // 안쪽 상의
    B.fill(hc.P().m(-0.75, 1.45).l(0.75, 1.45).l(0.95, 3.6).l(-0.95, 3.6), 'c2@inner');
    // 재킷 깃
    B.fill(hc.P().m(-0.75, 1.45).l(-1.25, 1.62).l(-0.55, 3.1).l(-0.42, 2.0), 'c1:1@lapel');
    B.fill(hc.PM().m(-0.75, 1.45).l(-1.25, 1.62).l(-0.55, 3.1).l(-0.42, 2.0), 'c1:1@lapel');
    // 금단추와 별 배지
    for (const v of [2.4, 2.9]) { B.fill(hc.P().ell(-1.05, v, 0.12, 0.12), 'c3@button'); }
    B.fill(hc.P().ell(1.25, 2.3, 0.26, 0.26), 'c3:1@badge');
    // 초커
    B.fill(hc.P().rect(-0.27, 1.12, 0.54, 0.14), 'c1:-1@choker');
  };
  BUST.blouse = function (hc) {
    const { B } = hc;
    // 둥근 칼라
    for (const P of [hc.P(), hc.PM()]) {
      B.fill(P.m(-0.05, 1.42).q(-0.6, 1.35, -1.0, 1.55).q(-1.0, 2.0, -0.55, 2.08).q(-0.2, 2.0, -0.05, 1.7), 'c1:1@collar');
    }
    neckline(hc, 'skin@neck', 0.05, 0.25);
    // 리본
    B.fill(hc.P().m(0, 1.75).l(-0.62, 1.48).l(-0.6, 2.05), 'c2@ribbon');
    B.fill(hc.P().m(0, 1.75).l(0.62, 1.48).l(0.6, 2.05), 'c2@ribbon');
    B.fill(hc.P().m(-0.1, 1.8).l(-0.35, 2.6).l(-0.12, 2.5), 'c2:-1@ribbon');
    B.fill(hc.P().m(0.1, 1.8).l(0.35, 2.6).l(0.12, 2.5), 'c2:-1@ribbon');
    B.fill(hc.P().ell(0, 1.75, 0.15, 0.15), 'c2:1@ribbon');
    // 단추 줄
    for (const v of [2.55, 3.0, 3.45]) { const p = hc.pt(0, v); B.dot(p[0], p[1], 'c1:-1@button'); }
  };
  BUST.dress = function (hc) {
    const { B } = hc;
    // 어깨가 드러나지 않는 하이넥 + 금장
    B.fill(hc.P().m(-0.85, 1.5).q(0, 1.95, 0.85, 1.5).q(0, 2.15, -0.85, 1.5), 'c3@trim');
    B.fill(hc.P().rect(-0.27, 1.1, 0.54, 0.16), 'c3:-1@choker');
    B.fill(hc.P().ell(0, 1.36, 0.1, 0.1), 'c2:1@gem');
    // 반짝이 장식
    const r = OA.rng(77);
    for (let k = 0; k < 7; k++) {
      const u = -2 + r() * 4, v = 2.2 + r() * 1.2;
      const p = hc.pt(u, v);
      B.dots(['s'], p[0], p[1], { s: 'c3:2@trim' }, { clip: 'body' });
    }
  };
  BUST.coat = function (hc) {
    const { B } = hc;
    // 목도리
    B.fill(hc.P().m(-1.05, 1.35).q(0, 1.0, 1.05, 1.35).q(1.15, 1.95, 0.4, 2.1).q(0, 2.15, -0.4, 2.1).q(-1.15, 1.95, -1.05, 1.35), 'c2@scarf');
    B.fill(hc.P().m(0.35, 1.9).l(0.85, 1.95).l(0.95, 3.2).l(0.4, 3.1), 'c2@scarf');
    B.post(() => B.shade(['scarf'], (x, y) => (y % 3) === 0, -1));
    for (const v of [2.5, 3.1]) { B.fill(hc.P().ell(-0.55, v, 0.13, 0.13), 'c3@button'); }
  };
  BUST.track = function (hc) {
    const { B } = hc;
    B.fill(hc.P().m(-0.45, 1.05).l(0.45, 1.05).l(0.6, 1.6).l(0, 1.75).l(-0.6, 1.6), 'c1:1@collar');
    const a = hc.pt(0, 1.75), b = hc.pt(0, 3.6);
    B.line(a[0], a[1], b[0], b[1], 'c2:0@zip', 0.9);
    for (const P of [hc.P(), hc.PM()]) B.fill(P.m(-1.75, 1.95).l(-1.55, 1.9).l(-2.2, 3.6).l(-2.45, 3.6), 'c2@stripe', { clip: 'body' });
  };
  BUST.cardigan = function (hc) {
    const { B } = hc;
    // 안쪽 원피스
    B.fill(hc.P().m(-0.75, 1.48).q(0, 1.7, 0.75, 1.48).l(0.55, 3.6).l(-0.55, 3.6), 'c2@inner');
    // 리본
    B.fill(hc.P().m(0, 2.0).l(-0.42, 1.82).l(-0.4, 2.2), 'c3@ribbon'); B.fill(hc.P().m(0, 2.0).l(0.42, 1.82).l(0.4, 2.2), 'c3@ribbon');
    // 카디건 섶
    for (const P of [hc.P(), hc.PM()]) B.fill(P.m(-0.75, 1.48).l(-0.98, 1.55).l(-0.62, 3.6).l(-0.45, 3.6).l(-0.4, 2.3), 'c1:1@lapel');
    for (const v of [2.75, 3.2]) { B.fill(hc.P().ell(-0.66, v, 0.11, 0.11), 'c3@button'); }
    // 니트 결
    B.post(() => B.shade(['body'], (x, y) => (x + y) % 4 === 0 && y % 2 === 0, -1));
  };
  BUST.pajama = function (hc) {
    const { B } = hc;
    for (const P of [hc.P(), hc.PM()]) B.fill(P.m(-0.05, 1.45).l(-0.55, 1.38).l(-0.95, 1.6).l(-0.5, 2.15).l(-0.05, 1.8), 'c2@collar');
    neckline(hc, 'skin@neck', 0.06, 0.25);
    for (const v of [2.2, 2.7, 3.2]) { B.fill(hc.P().ell(0.08, v, 0.1, 0.1), 'c2@button'); }
    // 달 무늬
    const r = OA.rng(33);
    for (let k = 0; k < 6; k++) {
      const p = hc.pt(-2 + r() * 4, 2.1 + r() * 1.4);
      B.dots(['.m', 'm.', '.m'], p[0], p[1], { m: 'c3:1@trim' }, { clip: 'body' });
    }
  };
  BUST.raincoat = function (hc) {
    const { B } = hc;
    B.fill(hc.P().m(-1.15, 1.6).q(-0.7, 1.1, 0, 1.15).q(0.7, 1.1, 1.15, 1.6).q(0.6, 2.0, 0, 1.95).q(-0.6, 2.0, -1.15, 1.6), 'c1:-1@collar');
    B.fill(hc.P().m(-0.62, 1.38).l(-0.05, 2.0).l(-0.05, 1.5), 'c1:1@flap'); B.fill(hc.PM().m(-0.62, 1.38).l(-0.05, 2.0).l(-0.05, 1.5), 'c1:1@flap');
    neckline(hc, 'skin@neck', 0.04, 0.22);
    for (const v of [2.3, 2.85, 3.4]) { B.fill(hc.P().rect(-0.32, v - 0.06, 0.64, 0.14), 'c2@toggle'); }
  };
  BUST.hanbok = function (hc) {
    const { B } = hc;
    // 깃(목둘레 띠)과 동정(흰 줄)
    B.fill(hc.P().m(-0.45, 1.35).l(-0.25, 1.35).l(0.75, 2.55).l(0.5, 2.62), 'c3@git');
    B.fill(hc.P().m(0.45, 1.35).l(0.25, 1.35).l(-0.35, 2.15).l(-0.55, 2.05), 'c3@git');
    B.fill(hc.P().m(-0.42, 1.33).l(-0.32, 1.33).l(0.62, 2.45).l(0.55, 2.5), '#f8f4ec@dong');
    B.ramp('#f8f4ec', '#f8f4ec');
    // 고름
    B.fill(hc.P().ell(0.55, 2.62, 0.22, 0.14), 'c2@goreum');
    B.fill(hc.P().m(0.5, 2.7).l(0.35, 3.6).l(0.55, 3.6).l(0.6, 2.72), 'c2@goreum');
    B.fill(hc.P().m(0.62, 2.7).l(0.9, 3.5).l(1.05, 3.45).l(0.7, 2.68), 'c2:-1@goreum');
    // 치마 윗단
    B.fill(hc.P().rect(-2.6, 3.25, 5.2, 0.5), 'c4@chima');
  };
  BUST.overalls = function (hc) {
    const { B } = hc;
    B.post(() => B.shade(['body'], (x, y) => (y % 4) < 2, -1));
    neckline(hc, 'skin@neck', 0.08, 0.3);
    // 가슴판
    B.fill(hc.P().m(-0.95, 2.45).l(0.95, 2.45).l(1.0, 3.6).l(-1.0, 3.6), 'c2@bib');
    // 멜빵
    for (const P of [hc.P(), hc.PM()]) {
      B.fill(P.m(-0.95, 2.5).l(-0.7, 2.5).l(-1.25, 1.75).l(-1.5, 1.8), 'c2@strap');
      B.fill(P.ell(-0.82, 2.6, 0.13, 0.13), 'c3@button');
    }
    // 물감 튄 자국
    B.ramp('pnk', '#ff5fa2').ramp('ylw', '#ffd34d').ramp('sky', '#5ed1ff').ramp('grn', '#7fe08a');
    B.dots(['p.', 'pp'], hc.pt(0.35, 2.9)[0], hc.pt(0.35, 2.9)[1], { p: 'pnk@trim' }, { clip: 'bib' });
    B.dots(['y'], hc.pt(-0.5, 3.2)[0], hc.pt(-0.5, 3.2)[1], { y: 'ylw@trim' }, { clip: 'bib' });
    B.dots(['.b', 'bb'], hc.pt(-0.2, 2.65)[0], hc.pt(-0.2, 2.65)[1], { b: 'sky@trim' }, { clip: 'bib' });
  };
  BUST.smock = function (hc) {
    const { B } = hc;
    neckline(hc, 'skin@neck', 0.08, 0.3);
    B.fill(hc.P().ell(-0.45, 1.68, 0.48, 0.24, 0.3), 'c2@bow'); B.fill(hc.P().ell(0.45, 1.68, 0.48, 0.24, -0.3), 'c2@bow');
    B.fill(hc.P().m(-0.1, 1.7).l(-0.4, 2.55).l(-0.15, 2.5), 'c2:-1@bow'); B.fill(hc.P().m(0.1, 1.7).l(0.4, 2.55).l(0.15, 2.5), 'c2:-1@bow');
    B.fill(hc.P().ell(0, 1.68, 0.16, 0.16), 'c2:1@bow');
    B.ramp('pnk', '#ff5fa2').ramp('ylw', '#ffd34d').ramp('sky', '#5ed1ff').ramp('grn', '#7fe08a');
    const r = OA.rng(91), cols = ['pnk', 'sky', 'ylw', 'grn'];
    for (let k = 0; k < 6; k++) {
      const p = hc.pt(-2.1 + r() * 4.2, 2.3 + r() * 1.2);
      B.dots(['c.', 'cc'], p[0], p[1], { c: cols[k % 4] + '@trim' }, { clip: 'body' });
    }
  };
  BUST.tshirt = function (hc) {
    const { B } = hc;
    neckline(hc, 'skin@neck', 0.1, 0.32);
    B.fill(hc.P().m(-0.34, 1.36).q(0, 1.68, 0.34, 1.36).q(0, 1.78, -0.34, 1.36), 'c1:-1@rib');
    // 가슴 그림: 붓 자국 하트
    B.fill(hc.P().ell(-0.25, 2.5, 0.32, 0.3), 'c2@print'); B.fill(hc.P().ell(0.25, 2.5, 0.32, 0.3), 'c2@print');
    B.fill(hc.P().m(-0.55, 2.6).l(0, 3.2).l(0.55, 2.6), 'c2@print');
  };
  BUST.apron = function (hc) {
    const { B } = hc;
    neckline(hc, 'skin@neck', 0.08, 0.3);
    // 앞치마 가슴판과 목끈
    B.fill(hc.P().m(-0.85, 2.1).l(0.85, 2.1).l(1.05, 3.6).l(-1.05, 3.6), 'c2@bib');
    B.fill(hc.P().m(-0.85, 2.12).l(-0.6, 2.12).l(-0.3, 1.38).l(-0.5, 1.38), 'c2@strap');
    B.fill(hc.P().m(0.85, 2.12).l(0.6, 2.12).l(0.3, 1.38).l(0.5, 1.38), 'c2@strap');
    B.fill(hc.P().rect(-0.45, 2.85, 0.9, 0.5), 'c2:1@pocket');
    // 걷어 올린 소매 자리
    B.fill(hc.P().m(-2.1, 2.2).l(-2.5, 2.4).l(-2.6, 2.9).l(-2.2, 2.7), 'c1:1@cuff');
    B.fill(hc.PM().m(-2.1, 2.2).l(-2.5, 2.4).l(-2.6, 2.9).l(-2.2, 2.7), 'c1:1@cuff');
  };
  BUST.chef = function (hc) {
    const { B } = hc;
    B.fill(hc.P().m(-0.5, 1.0).l(0.5, 1.0).l(0.62, 1.5).l(-0.62, 1.5), 'c1:1@collar');
    // 목수건
    B.fill(hc.P().m(-0.45, 1.45).l(0.45, 1.45).l(0, 2.05), 'c2@kerchief');
    // 겹여밈 단추 두 줄
    for (const v of [2.3, 2.8, 3.3]) { B.fill(hc.P().ell(-0.45, v, 0.12, 0.12), 'c3@button'); B.fill(hc.P().ell(0.45, v, 0.12, 0.12), 'c3@button'); }
    B.fill(hc.P().m(0.75, 1.55).l(0.55, 3.6).l(0.65, 3.6).l(0.85, 1.6), 'c1:-1@fold');
  };
  BUST.flannel = function (hc) {
    const { B } = hc;
    // 체크무늬
    B.post(() => B.shade(['body'], (x, y) => (x % 6) < 2, -1));
    B.post(() => B.shade(['body'], (x, y) => (y % 6) < 2, -1));
    // 안쪽 티와 칼라
    B.fill(hc.P().m(-0.55, 1.42).l(0.55, 1.42).l(0.3, 2.4).l(-0.3, 2.4), 'c2@inner');
    neckline(hc, 'skin@neck', 0.06, 0.26);
    for (const P of [hc.P(), hc.PM()]) B.fill(P.m(-0.3, 1.38).l(-0.95, 1.55).l(-0.62, 2.1).l(-0.3, 2.42), 'c1:1@collar');
  };

  // =====================================================================
  // 몸 (전투·꼬마)
  // =====================================================================
  const D2R = Math.PI / 180;
  function dir(deg) { return [-Math.sin(deg * D2R), Math.cos(deg * D2R)]; }
  // 옆모습(왼쪽을 본다) 뼈대 계산. 단위: 픽셀. s 는 크기(전투 1, 꼬마 0.6)
  function sideRig(o, pose, s) {
    const hipY = o.feet - 12 * s - (pose.crouch || 0) * s + (pose.bob || 0);
    const hip = [o.x + (pose.dx || 0) * s, hipY];
    const lean = (pose.lean || 0) * D2R;
    const up = [Math.sin(lean), -Math.cos(lean)];
    const torsoLen = 10 * s;
    const sh = [hip[0] - up[0] * -1 * torsoLen * 0 + Math.sin(-lean) * 0 - torsoLen * Math.sin(lean), hip[1] - torsoLen * Math.cos(lean)];
    void up;
    const neck = [sh[0] - 1.6 * s * Math.sin(lean), sh[1] - 1.6 * s * Math.cos(lean)];
    return { hip, sh, neck, lean };
  }
  function limb(start, a1, a2, l1, l2) {
    const d1 = dir(a1), mid = [start[0] + d1[0] * l1, start[1] + d1[1] * l1];
    const d2 = dir(a1 + a2), end = [mid[0] + d2[0] * l2, mid[1] + d2[1] * l2];
    return [start, mid, end];
  }

  // 옷 스펙 → 몸 그리기 (옆모습)
  function bodySide(B, ch, sk, pose, o) {
    const s = o.s;
    const rig = sideRig(o, pose, s);
    const fit = sk.fit;
    const legR = 2.0 * s, armR = 1.7 * s;
    const thigh = 6.0 * s, shin = 6.0 * s, up = 5.0 * s, fore = 4.8 * s;
    const lF = pose.lF || [8, -6], lB = pose.lB || [-8, -6];
    const aF = pose.aF || [12, 18], aB = pose.aB || [-12, 14];
    const hipF = [rig.hip[0] - 0.9 * s, rig.hip[1]], hipB = [rig.hip[0] + 1.1 * s, rig.hip[1]];
    const shF = [rig.sh[0] - 0.2 * s, rig.sh[1] + 1.5 * s], shB = [rig.sh[0] + 0.9 * s, rig.sh[1] + 1.1 * s];
    const legBack = limb(hipB, lB[0], lB[1], thigh, shin), legFront = limb(hipF, lF[0], lF[1], thigh, shin);
    const armBack = limb(shB, aB[0], aB[1], up, fore), armFront = limb(shF, aF[0], aF[1], up, fore);
    const out = { rig, armFront, armBack, legFront, legBack };
    const legMat = (grp, dk) => {
      // 다리 색: 바지면 하의색, 아니면 다리(스타킹/피부)
      return fit.bottom === 'pants' ? 'c4:' + dk + '@' + grp : (fit.legs === 'skin' ? 'skin:' + dk + '@' + grp : 'leg:' + dk + '@' + grp);
    };
    const drawLeg = (L, grp, dk) => {
      B.fill(px.P().capsule(L[0][0], L[0][1], L[1][0], L[1][1], legR * 1.05, legR * 0.9), legMat(grp, dk));
      B.fill(px.P().capsule(L[1][0], L[1][1], L[2][0], L[2][1], legR * 0.9, legR * 0.75), legMat(grp, dk));
      // 반바지/짧은 하의는 허벅지 윗부분만 덮는다
      if (fit.bottom === 'shorts') B.fill(px.P().capsule(L[0][0], L[0][1], L[0][0] + (L[1][0] - L[0][0]) * 0.45, L[0][1] + (L[1][1] - L[0][1]) * 0.45, legR * 1.2, legR * 1.15), 'c4:' + dk + '@' + grp);
      // 양말
      if (fit.legs === 'socks') B.fill(px.P().capsule(L[1][0] + (L[2][0] - L[1][0]) * 0.35, L[1][1] + (L[2][1] - L[1][1]) * 0.35, L[2][0], L[2][1], legR * 0.85, legR * 0.78), 'leg:' + dk + '@' + grp);
      // 신발
      const fd = dir((lF === L ? 0 : 0));
      void fd;
      B.fill(px.P().ell(L[2][0] - 1.0 * s, L[2][1] + 0.7 * s, 2.5 * s, 1.5 * s), 'shoe:' + dk + '@' + grp);
    };
    const drawArm = (Ar, grp, dk) => {
      const sl = fit.sleeve;
      const upMat = sl === 'none' ? 'skin:' + dk + '@' + grp : 'c1:' + dk + '@' + grp;
      const foreMat = sl === 'long' || sl === 'puffy' ? (fit.sleeveCol || 'c1') + ':' + dk + '@' + grp : 'skin:' + dk + '@' + grp;
      B.fill(px.P().capsule(Ar[0][0], Ar[0][1], Ar[1][0], Ar[1][1], armR * (sl === 'puffy' ? 1.35 : 1.05), armR * 0.95), upMat);
      B.fill(px.P().capsule(Ar[1][0], Ar[1][1], Ar[2][0], Ar[2][1], armR * 0.95, armR * (sl === 'puffy' ? 1.1 : 0.85)), foreMat);
      // 손
      if (!fit.longSleeve) B.fill(px.P().ell(Ar[2][0], Ar[2][1], armR * 0.95, armR * 0.95), 'skin:' + dk + '@' + grp);
    };
    o.drawArmB = () => drawArm(armBack, 'armB', -1);
    o.drawLegB = () => drawLeg(legBack, 'legB', -1);
    o.drawLegF = () => drawLeg(legFront, 'legF', 0);
    o.drawArmF = () => drawArm(armFront, 'armF', 0);
    o.drawTorso = () => {
      // 목
      B.fill(px.P().capsule(rig.neck[0], rig.neck[1] - 1 * s, rig.sh[0], rig.sh[1] + 1 * s, 1.3 * s, 1.3 * s), 'skin@neck');
      // 몸통: 가슴~엉덩이
      const L = rig.lean;
      const t = (dx, dy) => [rig.hip[0] + dx * Math.cos(L) - dy * Math.sin(L), rig.hip[1] + dx * Math.sin(L) + dy * Math.cos(L)];
      const len = 10 * s;
      const pts = [t(-3.1 * s, -len + 0.8 * s), t(-3.6 * s, -len * 0.55), t(-3.0 * s, -len * 0.2), t(-3.4 * s, 0.6 * s), t(3.4 * s, 0.7 * s), t(3.2 * s, -len * 0.3), t(3.0 * s, -len + 0.4 * s), t(0, -len - 0.6 * s)];
      B.fill(px.P().m(pts[0][0], pts[0][1]).spline(pts.concat([pts[0]]), false), 'c1@body');
      // 상의 길이: 엉덩이 아래로 내려오면 치마처럼 퍼진다
      const lenMap = { hip: 0.5, thigh: 3.2, knee: 6.5, ankle: 11 };
      const tl = lenMap[fit.topLen || 'hip'] * s;
      if (tl > 1 * s) {
        const flare = fit.topFlare === undefined ? 1.2 : fit.topFlare;
        B.fill(px.P().m(t(-3.3 * s, -1 * s)[0], t(-3.3 * s, -1 * s)[1]).l(t(3.3 * s, -1 * s)[0], t(3.3 * s, -1 * s)[1]).l(t((3.4 + flare) * s, tl)[0], t((3.4 + flare) * s, tl)[1]).l(t((-3.4 - flare) * s, tl)[0], t((-3.4 - flare) * s, tl)[1]), 'c1@body');
      }
      // 겉옷 겹 (앞치마, 멜빵, 원피스 위 카디건 등)
      if (fit.over) fit.over(B, t, s, len);
    };
    o.drawSkirt = () => {
      if (fit.bottom !== 'skirt' && fit.bottom !== 'longskirt') return;
      const L = rig.lean;
      const t = (dx, dy) => [rig.hip[0] + dx * Math.cos(L) - dy * Math.sin(L), rig.hip[1] + dx * Math.sin(L) + dy * Math.cos(L)];
      const hem = (fit.bottom === 'longskirt' ? 11 : 4.6) * s, fl = (fit.bottom === 'longskirt' ? 2.0 : 2.2) * s;
      const sw = (pose.skirt || 0) * s;
      B.fill(px.P().m(t(-3.3 * s, -1.6 * s)[0], t(-3.3 * s, -1.6 * s)[1]).l(t(3.3 * s, -1.6 * s)[0], t(3.3 * s, -1.6 * s)[1])
        .l(t(3.3 * s + fl + sw, hem)[0], t(3.3 * s + fl + sw, hem)[1]).l(t(-3.3 * s - fl + sw, hem)[0], t(-3.3 * s - fl + sw, hem)[1]), 'c4@skirt');
      // 주름
      if (s >= 0.9) for (let k = -1; k <= 1; k++) {
        const a = t(k * 1.6 * s, 0), b = t(k * 2.2 * s + sw * 0.5, hem - 0.6 * s);
        B.fill(px.P().m(a[0], a[1]).l(b[0] - 0.4, b[1]).l(b[0] + 0.4, b[1]), 'c4:-1@skirt');
      }
    };
    return out;
  }

  // 앞/뒤 모습 몸
  function bodyFront(B, ch, sk, pose, o, back) {
    const s = o.s, fit = sk.fit;
    const cx = o.x, feet = o.feet;
    const bob = pose.bob || 0;
    const hipY = feet - 8.2 * s + bob;
    const shY = hipY - 8.2 * s;
    const legR = 1.75 * s, armR = 1.5 * s;
    const lL = pose.lL || 0, lR = pose.lR || 0; // 발 들기
    const aL = pose.aL || 0, aR = pose.aR || 0; // 팔 흔들기(도)
    const legMat = (dk, grp) => fit.bottom === 'pants' ? 'c4:' + dk + '@' + grp : (fit.legs === 'skin' ? 'skin:' + dk + '@' + grp : 'leg:' + dk + '@' + grp);
    const leg = (x, lift, grp) => {
      const top = [x, hipY - 1 * s], bot = [x, feet - 1.2 * s - lift];
      B.fill(px.P().capsule(top[0], top[1], bot[0], bot[1], legR, legR * 0.85), legMat(0, grp));
      if (fit.bottom === 'shorts') B.fill(px.P().capsule(top[0], top[1], top[0], top[1] + 2.4 * s, legR * 1.2, legR * 1.15), 'c4@' + grp);
      if (fit.legs === 'socks') B.fill(px.P().capsule(bot[0], bot[1] - 2.6 * s, bot[0], bot[1], legR * 0.9, legR * 0.85), 'leg@' + grp);
      B.fill(px.P().ell(bot[0], bot[1] + 0.9 * s, 1.7 * s, 1.1 * s), 'shoe@' + grp);
    };
    o.drawLegs = () => { leg(cx - 1.8 * s, lL, 'legs'); leg(cx + 1.8 * s, lR, 'legs'); };
    o.drawTorso = () => {
      B.fill(px.P().rect(cx - 1.1 * s, shY - 2.2 * s, 2.2 * s, 3 * s), 'skin@neck');
      const pts = [[cx - 3.4 * s, shY + 0.2 * s], [cx - 3.7 * s, shY + 3 * s], [cx - 3.3 * s, hipY + 0.6 * s], [cx + 3.3 * s, hipY + 0.6 * s], [cx + 3.7 * s, shY + 3 * s], [cx + 3.4 * s, shY + 0.2 * s], [cx, shY - 0.6 * s]];
      B.fill(px.P().m(pts[0][0], pts[0][1]).spline(pts.concat([pts[0]]), false), 'c1@body');
      const lenMap = { hip: 0.4, thigh: 2.8, knee: 5.6, ankle: 8.6 };
      const tl = lenMap[fit.topLen || 'hip'] * s;
      if (tl > 1 * s) {
        const fl = (fit.topFlare === undefined ? 1.0 : fit.topFlare) * s;
        B.fill(px.P().m(cx - 3.1 * s, hipY - 1 * s).l(cx + 3.1 * s, hipY - 1 * s).l(cx + 3.2 * s + fl, hipY + tl).l(cx - 3.2 * s - fl, hipY + tl), 'c1@body');
      }
      if (fit.overFront) fit.overFront(B, cx, shY, hipY, s, back);
    };
    o.drawSkirt = () => {
      if (fit.bottom !== 'skirt' && fit.bottom !== 'longskirt') return;
      const hem = (fit.bottom === 'longskirt' ? 8.4 : 3.6) * s;
      B.fill(px.P().m(cx - 3.0 * s, hipY - 1.4 * s).l(cx + 3.0 * s, hipY - 1.4 * s).l(cx + 4.4 * s, hipY + hem).l(cx - 4.4 * s, hipY + hem), 'c4@skirt');
    };
    o.drawArms = () => {
      for (const [side, ang] of [[-1, aL], [1, aR]]) {
        const sh = [cx + side * 3.6 * s, shY + 1.3 * s];
        const a = ang * D2R;
        const len = 6.2 * s;
        // 팔은 옆으로 벌어지지 않고 앞뒤로 흔들린다: 앞모습에서는 손이 위아래로만 조금 움직인다
        const hand = [sh[0] + side * (0.8 * s + Math.abs(Math.sin(a)) * 1.2 * s * (pose.armsUp ? 0 : 1)), sh[1] + len * Math.cos(a)];
        if (pose.armsUp) { hand[0] = sh[0] + side * 2.2 * s; hand[1] = sh[1] - len * 0.85; }
        const sl = fit.sleeve;
        const mid = [(sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2];
        B.fill(px.P().capsule(sh[0], sh[1], mid[0], mid[1], armR * (sl === 'puffy' ? 1.35 : 1.05), armR), (sl === 'none' ? 'skin' : 'c1') + '@arms');
        B.fill(px.P().capsule(mid[0], mid[1], hand[0], hand[1], armR, armR * 0.9), ((sl === 'long' || sl === 'puffy') ? (fit.sleeveCol || 'c1') : 'skin') + '@arms');
        if (!fit.longSleeve) B.fill(px.P().ell(hand[0], hand[1], armR * 0.95, armR * 0.95), 'skin@arms');
      }
    };
    return { shY, hipY };
  }

  // =====================================================================
  // 조립
  // =====================================================================
  // 스킨 색을 빌더 램프로
  A.applyPalette = function (B, ch, sk) {
    const pal = Object.assign({}, ch.base, sk.cols || {});
    const opts = { skin: { cool: 345, hs: 6, ds: -0.04 }, eye: { lineL: 0.18 } };
    for (const k in pal) B.ramp(k, pal[k], opts[k] || (k === 'skin' ? opts.skin : undefined));
    B.ramp('ink', pal.ink || '#3a2034', { lineL: 0.12 });
    return pal;
  };

  // 초상화 64x64
  A.renderPortrait = function (ch, sk, expr, o) {
    o = o || {};
    const B = new px.Builder(64, 64, 4);
    A.applyPalette(B, ch, sk);
    // 그룹 순서(선 규칙용)
    B.group('hairB', 1).group('neck', 2, { inner: false }).group('body', 3).group('inner', 4).group('body2', 4)
      .group('bib', 5).group('strap', 6).group('lapel', 5).group('collar', 6).group('ribbon', 7).group('scarf', 6)
      .group('face', 8).group('hairM', 9).group('hairF', 10).group('acc', 11).group('acc2', 12).group('top', 13);
    for (const n of ['patch', 'cord', 'button', 'badge', 'choker', 'zip', 'belly', 'trim', 'gem', 'git', 'dong', 'goreum', 'chima', 'flap', 'toggle', 'stripe', 'bow', 'print', 'rib', 'pocket', 'cuff', 'kerchief', 'fold']) B.group(n, 7, { inner: n === 'badge' || n === 'bow' || n === 'goreum' || n === 'patch' });
    const hc = A.HC(B, 'front', 32, 25 + (sk.portraitDy || 0), 13, { lod: 'hi', chin: 1.22 });
    if (sk.hair && sk.hair.back) sk.hair.back(hc);
    else if (ch.hair.back) ch.hair.back(hc, sk);
    A.bustBase(hc, { shoulder: ch.shoulder || 1 });
    if (sk.bust) (typeof sk.bust === 'function' ? sk.bust : BUST[sk.bust])(hc, sk);
    A.face(hc);
    if (ch.hair.mid) ch.hair.mid(hc, sk);
    ch.hair.front(hc, sk);
    if (sk.head) sk.head(hc, 'pre');
    B.resolve();
    // 음영
    B.castShadow(['hairF', 'hairM', 'acc'], ['face'], 0, 2, -1);
    B.castShadow(['face'], ['neck'], 0, 3, -1);
    B.castShadow(['hairF', 'hairM', 'face', 'neck', 'collar', 'scarf'], ['body', 'bib', 'inner', 'lapel', 'body2'], 1, 2, -1);
    B.edge(['face'], 2, 0, -1, 1);
    B.edge(['hairB'], 0, 0, 0);
    B.edge(['body', 'body2'], 1, 0, -1, 3);
    B.edge(['hairF', 'hairM'], 1, 1, -1, 1);
    B.shine(['hairF'], 32, 25 - 2, 9, 11.2, 200, 340, 1, 0);
    B.shine(['hairF'], 32, 25 - 2, 9.6, 10.4, 225, 300, 1, 3);
    B.shade(['hairB'], (x, y) => !(x < 30 && ((x + y) % 7 === 0)), -1);
    if (ch.hair.shade) ch.hair.shade(hc, sk);
    B.outline({ selOut: true });
    A.facePortrait(hc, expr, { over: ch.exprOver, baseEyes: ch.baseEyes, browCol: ch.browCol });
    if (ch.post) ch.post(hc, expr, sk);
    if (sk.head) sk.head(hc, 'post');
    return B.toCanvas();
  };

  // 몸 전체 (view: side|front|back), size: battle|chibi
  A.renderFigure = function (ch, sk, view, pose, size, expr) {
    const battle = size === 'battle';
    const W = battle ? 56 : 20, H = battle ? 48 : 28;
    const B = new px.Builder(W, H, 4);
    A.applyPalette(B, ch, sk);
    const s = battle ? 1 : 0.62;
    const o = { x: battle ? 31 : 10, feet: battle ? 46 : 26, s };
    const R = battle ? 7.4 : 5.3;
    const flip = !!pose.flip;
    let hc;
    if (view === 'side') {
      B.group('armB', 1).group('legB', 2).group('hairB', 3).group('neck', 4, { inner: false }).group('body', 5).group('legF', 6)
        .group('skirt', 7).group('face', 8).group('hairM', 9).group('hairF', 10).group('acc', 11).group('weapB', 0).group('weap', 12).group('armF', 13).group('top', 14).group('over', 6.5);
      const parts = bodySide(B, ch, sk, pose, o);
      const rig = parts.rig;
      const headRot = ((pose.head || 0) + (pose.lean || 0) * 0.6) * D2R;
      const hx = rig.neck[0] - 0.4 * R / 7.4 - Math.sin(headRot) * 0.9 * R, hy = rig.neck[1] - 0.92 * R + (1 - Math.cos(headRot)) * R * 0.5;
      hc = A.HC(B, 'side', hx, hy, R, { rot: headRot, chin: 1.08 });
      if (ch.weapon && pose.weapon && pose.weaponBack) ch.weapon(B, parts.armFront, pose, s, 'weapB');
      o.drawArmB();
      o.drawLegB();
      if (ch.hair.back) ch.hair.back(hc, sk);
      if (sk.figBack) sk.figBack(B, hc, parts, s, 'side');
      o.drawTorso();
      o.drawLegF();
      o.drawSkirt();
      A.face(hc);
      if (ch.hair.mid) ch.hair.mid(hc, sk);
      ch.hair.front(hc, sk);
      if (sk.head) sk.head(hc, 'pre');
      if (ch.weapon && pose.weapon && !pose.weaponBack) ch.weapon(B, parts.armFront, pose, s, 'weap');
      o.drawArmF();
      if (sk.figFront) sk.figFront(B, hc, parts, s, 'side');
    } else {
      const back = view === 'back';
      if (!back) {
        B.group('hairB', 1).group('legs', 2).group('neck', 2.5, { inner: false }).group('body', 3).group('skirt', 4).group('arms', 5).group('face', 6).group('hairM', 7).group('hairF', 8).group('acc', 9).group('top', 10).group('over', 3.5);
      } else {
        B.group('legs', 1).group('neck', 1.5, { inner: false }).group('body', 2).group('skirt', 3).group('arms', 4).group('face', 5).group('hairB', 6).group('hairM', 7).group('hairF', 8).group('acc', 9).group('top', 10).group('over', 2.5);
      }
      const parts = bodyFront(B, ch, sk, pose, o, back);
      const hx = o.x, hy = parts.shY - (battle ? 8.2 : 5.4) - (pose.headBob || 0);
      hc = A.HC(B, view, hx, hy, R, { chin: 1.08 });
      if (!back && ch.hair.back) ch.hair.back(hc, sk);
      if (sk.figBack && !back) sk.figBack(B, hc, parts, s, view);
      o.drawLegs();
      o.drawTorso();
      o.drawSkirt();
      o.drawArms();
      A.face(hc, { noEars: back });
      if (back && ch.hair.back) ch.hair.back(hc, sk);
      if (ch.hair.mid) ch.hair.mid(hc, sk);
      ch.hair.front(hc, sk);
      if (sk.head) sk.head(hc, 'pre');
      if (sk.figFront) sk.figFront(B, hc, parts, s, view);
    }
    B.resolve();
    if (view !== 'back') B.castShadow(['hairF', 'hairM', 'acc'], ['face'], 0, 1, -1);
    B.castShadow(['face'], ['neck'], 0, 2, -1);
    B.edge(['body', 'skirt'], flip ? -1 : 1, 0, -1, battle ? 2 : 1);
    B.edge(['hairF', 'hairM', 'hairB'], 1, 1, -1, 1);
    if (battle) B.shine(['hairF'], hc.cx, hc.cy - 1, R * 0.62, R * 0.86, 190, 320, 1, 0);
    if (view === 'back') {
      // 뒷모습: 머리결(세로 결) + 정수리 광택
      const cx = Math.round(hc.cx);
      B.shade(['hairB', 'hairM'], (x, y) => y > hc.cy - R * 0.1 && ((x - cx + 99) % 3) === 1 && ((y + x) % 5) !== 0, -1);
      B.shine(['hairB', 'hairM', 'hairF'], hc.cx, hc.cy, R * 0.55, R * 0.85, 200, 340, 1, 0);
    }
    if (battle) B.outline({ outer: false, selOut: true });
    else B.outline({ outer: true, inner: false });
    if (view !== 'back') A.faceSmall(hc, expr || pose.expr || 'normal');
    if (ch.post) ch.post(hc, expr || pose.expr || 'normal', sk);
    if (sk.head) sk.head(hc, 'post');
    let cv = B.toCanvas();
    if (pose.rotate) {
      const c2 = px.canvas(W, H), x2 = c2.getContext('2d');
      // 머리가 왼쪽(앞)으로 오도록 눕히고, 바닥선에 맞춘다
      x2.translate(W / 2 - 3, H / 2 + (o.x - W / 2) + H * 0.3); x2.rotate(pose.rotate * D2R); x2.drawImage(cv, -W / 2, -H / 2);
      cv = c2;
    }
    return flip ? px.flip(cv) : cv;
  };

  // =====================================================================
  // 포즈
  // =====================================================================
  A.POSES = {
    idle: [{ aF: [22, 96], aB: [-14, 30], lF: [8, -6], lB: [-8, -6], weapon: 1 }, { bob: 1, crouch: 0.4, aF: [24, 100], aB: [-12, 34], lF: [8, -8], lB: [-8, -8], weapon: 1 }],
    ready: [{ bob: 1, crouch: 1.2, lean: 10, aF: [48, 70], aB: [-6, 60], lF: [26, -22], lB: [-20, -14], weapon: 1, expr: 'determined' }],
    windup: [{ lean: -12, head: -6, aF: [158, 28], aB: [-40, 40], lF: [18, -10], lB: [-24, -10], weapon: 1, weaponBack: 1, expr: 'determined' }],
    strike: [{ bob: 2, crouch: 2.4, lean: 20, aF: [78, -6], aB: [-50, 30], lF: [40, -32], lB: [-32, -8], weapon: 1, expr: 'angry', dx: -3 }],
    follow: [{ bob: 1, crouch: 1.6, lean: 14, aF: [30, -4], aB: [-40, 36], lF: [32, -26], lB: [-28, -10], weapon: 1, expr: 'determined', dx: -2 }],
    cast: [{ lean: -4, head: -8, aF: [165, 0], aB: [-60, 30], lF: [10, -4], lB: [-10, -4], weapon: 1, expr: 'determined' }, { bob: -1, lean: -6, head: -10, aF: [172, -6], aB: [-75, 20], lF: [12, -4], lB: [-12, -4], weapon: 1, expr: 'smile' }],
    sing: [{ lean: -6, head: -12, aF: [58, 98], aB: [-50, 40], lF: [10, -4], lB: [-10, -4], weapon: 1, expr: 'happy' }, { bob: -1, lean: -8, head: -16, aF: [62, 96], aB: [-95, 30], lF: [10, -4], lB: [-10, -4], weapon: 1, expr: 'laugh' }],
    hurt: [{ crouch: 1, lean: -18, head: 14, aF: [-35, 50], aB: [-55, 40], lF: [18, -12], lB: [-4, -18], weapon: 0, expr: 'pain', dx: 3 }],
    guard: [{ bob: 1, crouch: 2.6, lean: 10, head: 6, aF: [72, 100], aB: [60, 100], lF: [28, -32], lB: [-20, -22], weapon: 1, expr: 'determined' }],
    victory: [{ bob: -2, lean: -6, head: -10, aF: [172, -6], aB: [-30, 30], lF: [4, -2], lB: [-14, -34], weapon: 1, expr: 'happy' }, { lean: -2, head: -4, aF: [150, 14], aB: [-20, 30], lF: [6, -4], lB: [-6, -4], weapon: 1, expr: 'wink' }],
    ko: [{ aF: [60, 10], aB: [40, 10], lF: [4, 0], lB: [-4, 0], weapon: 0, expr: 'dizzy', rotate: -90 }],
    walk: [{ aF: [10, 96], aB: [24, 20], lF: [-24, -10], lB: [24, -16], weapon: 1 }, { bob: -1, aF: [20, 96], aB: [0, 24], lF: [0, -8], lB: [0, -8], weapon: 1 }, { aF: [30, 96], aB: [-24, 20], lF: [24, -16], lB: [-24, -10], weapon: 1 }, { bob: -1, aF: [20, 96], aB: [0, 24], lF: [0, -8], lB: [0, -8], weapon: 1 }]
  };
  A.POSE_NAMES = { idle: '대기', ready: '준비', windup: '힘 모으기', strike: '공격', follow: '마무리', cast: '스킬', sing: '노래', hurt: '피격', guard: '방어', victory: '승리', ko: '기절', walk: '걷기' };
  // 꼬마 걷기: 0 서기, 1 왼발, 2 서기, 3 오른발
  A.WALK_FRONT = [{ bob: 0 }, { bob: -1, lL: 1, aL: 30, aR: -30 }, { bob: 0 }, { bob: -1, lR: 1, aL: -30, aR: 30 }];
  A.WALK_SIDE = [
    { aF: [0, 10], aB: [0, 10], lF: [0, -2], lB: [0, -2] },
    { bob: -1, aF: [-32, 20], aB: [32, 16], lF: [-28, -8], lB: [26, -20] },
    { aF: [0, 10], aB: [0, 10], lF: [0, -2], lB: [0, -2] },
    { bob: -1, aF: [32, 20], aB: [-32, 16], lF: [26, -20], lB: [-28, -8] }
  ];

  // =====================================================================
  // 캐시를 낀 공개 함수
  // =====================================================================
  A.cast = {};      // cast.js 가 채운다
  A.skinOf = function (id, skinId) {
    const ch = A.cast[id];
    if (!ch) return null;
    if (skinId && skinId.indexOf('custom') === 0) {
      const cs = OA.store.get('customSkins', {})[id] || {};
      const c = cs[skinId];
      if (c) {
        const baseSk = ch.skins[c.from] || ch.skins.default;
        return Object.assign({}, baseSk, { name: c.name || '커스텀', cols: Object.assign({}, baseSk.cols || {}, c.cols || {}) });
      }
    }
    return ch.skins[skinId] || ch.skins.default;
  };
  A.portrait = function (id, skinId, expr) {
    skinId = skinId || 'default'; expr = expr || 'normal';
    return px.cached('P|' + id + '|' + skinId + '|' + expr, () => A.renderPortrait(A.cast[id], A.skinOf(id, skinId), expr));
  };
  A.battle = function (id, skinId, poseName, frame) {
    skinId = skinId || 'default';
    const set = A.POSES[poseName] || A.POSES.idle, f = (frame || 0) % set.length;
    const ch = A.cast[id];
    const over = (ch.poseOver && ch.poseOver[poseName]) || null;
    return px.cached('B|' + id + '|' + skinId + '|' + poseName + '|' + f, () => A.renderFigure(ch, A.skinOf(id, skinId), 'side', Object.assign({}, set[f], over ? (Array.isArray(over) ? over[f % over.length] : over) : {}), 'battle'));
  };
  // dir: 0 아래, 1 왼쪽, 2 오른쪽, 3 위
  A.chibi = function (id, skinId, dirN, frame, pose) {
    skinId = skinId || 'default';
    const f = (frame || 0) % 4;
    const key = 'C|' + id + '|' + skinId + '|' + dirN + '|' + f + '|' + (pose || '');
    return px.cached(key, () => {
      const ch = A.cast[id], sk = A.skinOf(id, skinId);
      if (dirN === 1 || dirN === 2) {
        const p = Object.assign({ weapon: 0 }, A.WALK_SIDE[f]);
        if (pose === 'cheer') { p.aF = [170, 0]; p.aB = [160, 10]; p.bob = -1; }
        const cv = A.renderFigure(ch, sk, 'side', p, 'chibi', pose === 'cheer' ? 'happy' : 'normal');
        return dirN === 2 ? px.flip(cv) : cv;
      }
      const p = Object.assign({}, A.WALK_FRONT[f]);
      if (pose === 'cheer') { p.armsUp = 1; p.bob = -1; }
      return A.renderFigure(ch, sk, dirN === 3 ? 'back' : 'front', p, 'chibi', pose === 'cheer' ? 'happy' : (pose || 'normal'));
    });
  };
})();

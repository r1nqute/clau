'use strict';
// ON AIR! — 반짝 스튜디오 멤버 다섯 (전부 이 게임을 위해 새로 만든 캐릭터)
// 머리카락은 머리 단위 좌표의 점 목록으로 그린다. 세 번째 값이 1이면 뾰족한 끝.
(function () {
  const A = OA.art, H = A.H, px = OA.px;

  // ---------- 도형 도구 ----------
  H.shape = function (P, pts, tension) {
    const n = pts.length, k = tension === undefined ? 1 : tension;
    const T = pts.map((p, i) => {
      if (p[2]) return [0, 0];
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      return [(b[0] - a[0]) * 0.5 * k, (b[1] - a[1]) * 0.5 * k];
    });
    P.m(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % n], t0 = T[i], t1 = T[(i + 1) % n];
      P.c(p0[0] + t0[0] / 3, p0[1] + t0[1] / 3, p1[0] - t1[0] / 3, p1[1] - t1[1] / 3, p1[0], p1[1]);
    }
    return P;
  };
  // 왼쪽 절반(위 가운데 → 왼쪽 → 아래 가운데)을 좌우로 이어 붙인다
  H.sym = function (half) {
    const out = half.slice();
    for (let i = half.length - 2; i >= 1; i--) out.push([-half[i][0], half[i][1], half[i][2]]);
    return out;
  };
  H.fill = (hc, pts, mat, o) => hc.B.fill(H.shape(hc.P(), pts), mat, o);
  H.fillM = (hc, pts, mat, o) => hc.B.fill(H.shape(hc.PM(), pts), mat, o);
  // 초상화 기준 길이를 몸 크기에 맞게 줄인다 (어깨 아래만)
  H.len = (hc, v) => v <= 1 ? v : 1 + (v - 1) * (hc.R >= 11 ? 1 : hc.R >= 6.5 ? 0.78 : 0.5);
  H.L = (hc, pts) => pts.map(p => [p[0], H.len(hc, p[1]), p[2]]);
  H.fringe = function (P, pts, o) {
    o = o || {};
    const cx = o.cx || 0, cy = o.cy === undefined ? -0.05 : o.cy, r = o.r || 1.14;
    const first = pts[0], last = pts[pts.length - 1];
    let a0 = Math.atan2(last[1] - cy, last[0] - cx), a1 = Math.atan2(first[1] - cy, first[0] - cx);
    if (a1 > a0) a1 -= Math.PI * 2;
    const arc = [];
    for (let i = 1; i < 14; i++) { const a = a0 + (a1 - a0) * i / 14; arc.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    const all = pts.map((p, i) => (i === 0 || i === pts.length - 1) ? [p[0], p[1], 1] : p).concat(arc);
    return H.shape(P, all);
  };
  // 옆모습 정수리: front(관자놀이→이마 위) + 원호 + back(뒤통수→귀 위)
  H.sideCap = function (hc, frontPts, backPts, mat, o) {
    o = o || {};
    const cx = o.cx === undefined ? 0.1 : o.cx, cy = o.cy === undefined ? -0.06 : o.cy, r = o.r || 1.14;
    const f = frontPts[frontPts.length - 1], b = backPts[0];
    let a0 = Math.atan2(f[1] - cy, f[0] - cx), a1 = Math.atan2(b[1] - cy, b[0] - cx);
    if (a1 < a0) a1 += Math.PI * 2;
    const arc = [];
    for (let i = 1; i < 12; i++) { const a = a0 + (a1 - a0) * i / 12; arc.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    const pts = frontPts.slice();
    pts[pts.length - 1] = [f[0], f[1], 1];
    hc.B.fill(H.shape(hc.P(), pts.concat(arc, backPts)), mat);
  };
  H.band = function (P, cx, cy, r1, r2, a0, a1) {
    P.m(cx + Math.cos(a0) * r2, cy + Math.sin(a0) * r2);
    H.arc(P, cx, cy, r2, r2, a0, a1);
    P.l(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
    H.arc(P, cx, cy, r1, r1, a1, a0);
    return P;
  };
  // 최종 해상도 타원 테두리 (안경)
  function ring(B, cx, cy, rx, ry, mat) {
    const n = 48;
    let px0 = null;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      if (px0 && (px0[0] !== x || px0[1] !== y)) B.stamp(['g'], x, y, { g: mat });
      px0 = [x, y];
    }
  }
  const norm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };

  // ---------- 옷 겹 (몸 그림) ----------
  const OVER = {
    overalls: {
      side(B, t, s, len) {
        B.fill(px.P().poly([t(-3.0 * s, -len * 0.56), t(-0.6 * s, -len * 0.56), t(-0.2 * s, 0.2 * s), t(-3.1 * s, 0.2 * s)]), 'c2@over');
        const a = t(-1.2 * s, -len * 0.55), b = t(0.8 * s, -len + 0.6 * s);
        B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.55 * s, 0.55 * s), 'c2@over');
      },
      front(B, cx, shY, hipY, s) {
        B.fill(px.P().rect(cx - 2.3 * s, shY + 2.6 * s, 4.6 * s, hipY - shY - 1.6 * s), 'c2@over');
        for (const d of [-1, 1]) B.fill(px.P().capsule(cx + d * 1.8 * s, shY + 2.8 * s, cx + d * 2.4 * s, shY + 0.2 * s, 0.55 * s, 0.55 * s), 'c2@over');
      }
    },
    apron: {
      side(B, t, s, len) {
        B.fill(px.P().poly([t(-3.2 * s, -len * 0.62), t(-1.2 * s, -len * 0.62), t(-1.0 * s, 5.5 * s), t(-3.9 * s, 5.5 * s)]), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        if (back) { B.fill(px.P().rect(cx - 2.4 * s, hipY - 2.8 * s, 4.8 * s, 0.9 * s), 'c2@over'); return; }
        B.fill(px.P().rect(cx - 2.5 * s, shY + 1.6 * s, 5 * s, hipY - shY + 2.4 * s), 'c2@over');
      }
    },
    cardigan: {
      side() { },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        B.fill(px.P().poly([[cx - 0.8 * s, shY - 0.2 * s], [cx + 0.8 * s, shY - 0.2 * s], [cx + 1.3 * s, hipY + 1.2 * s], [cx - 1.3 * s, hipY + 1.2 * s]]), 'c2@over');
      }
    },
    scarf: {
      side(B, t, s, len) {
        const a = t(-0.6 * s, -len - 0.2 * s);
        B.fill(px.P().ell(a[0], a[1] + 0.6 * s, 3.0 * s, 1.6 * s), 'c2@over');
        const b = t(-2.6 * s, -len + 1.2 * s), c = t(-3.0 * s, -len * 0.4);
        B.fill(px.P().capsule(b[0], b[1], c[0], c[1], 0.9 * s, 0.8 * s), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        B.fill(px.P().ell(cx, shY - 0.2 * s, 3.4 * s, 1.5 * s), 'c2@over');
        if (!back) B.fill(px.P().capsule(cx + 1.2 * s, shY + 0.5 * s, cx + 1.6 * s, shY + 4.2 * s, 0.9 * s, 0.85 * s), 'c2@over');
      }
    },
    onesie: {
      side(B, t, s, len) {
        const a = t(-1.6 * s, -len * 0.45);
        B.fill(px.P().ell(a[0], a[1], 1.4 * s, 3.0 * s), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        B.fill(px.P().ell(cx, (shY + hipY) / 2 + 0.6 * s, 2.0 * s, 3.0 * s), 'c2@over');
      }
    },
    chef: {
      side() { },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        for (let k = 0; k < 3; k++) { B.fill(px.P().ell(cx - 1.1 * s, shY + 2 * s + k * 2 * s, 0.45 * s, 0.45 * s), 'c3@over'); B.fill(px.P().ell(cx + 1.1 * s, shY + 2 * s + k * 2 * s, 0.45 * s, 0.45 * s), 'c3@over'); }
      }
    },
    stage: {
      side(B, t, s, len) {
        B.fill(px.P().poly([t(-3.1 * s, -len * 0.9), t(-1.6 * s, -len * 0.9), t(-1.4 * s, 0), t(-3.2 * s, 0)]), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        B.fill(px.P().poly([[cx - 1.2 * s, shY], [cx + 1.2 * s, shY], [cx + 1.0 * s, hipY], [cx - 1.0 * s, hipY]]), 'c2@over');
      }
    },
    hanbok: {
      side(B, t, s, len) {
        const a = t(-2.6 * s, -len * 0.62);
        B.fill(px.P().ell(a[0], a[1], 1.0 * s, 0.7 * s), 'c2@over');
        const b = t(-3.0 * s, -len * 0.3);
        B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.45 * s, 0.4 * s), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        B.fill(px.P().ell(cx + 0.9 * s, shY + 2.4 * s, 1.0 * s, 0.65 * s), 'c2@over');
        B.fill(px.P().capsule(cx + 0.9 * s, shY + 2.6 * s, cx + 1.1 * s, shY + 5.4 * s, 0.45 * s, 0.4 * s), 'c2@over');
      }
    },
    raincoat: {
      side() { },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        for (let k = 0; k < 3; k++) B.fill(px.P().rect(cx - 0.9 * s, shY + 1.8 * s + k * 2.2 * s, 1.8 * s, 0.6 * s), 'c2@over');
      }
    },
    smock: {
      side(B, t, s, len) {
        const a = t(-2.4 * s, -len + 0.8 * s);
        B.fill(px.P().ell(a[0], a[1], 1.3 * s, 0.9 * s), 'c2@over');
      },
      front(B, cx, shY, hipY, s, back) {
        if (back) return;
        B.fill(px.P().ell(cx - 1.1 * s, shY + 0.8 * s, 1.2 * s, 0.8 * s), 'c2@over');
        B.fill(px.P().ell(cx + 1.1 * s, shY + 0.8 * s, 1.2 * s, 0.8 * s), 'c2@over');
      }
    }
  };
  function fit(o, overName) {
    if (overName) { o.over = OVER[overName].side; o.overFront = OVER[overName].front; }
    return o;
  }

  // 공통 옆머리 (귀 앞으로 내려오는 가닥)
  function sideLockS(hc, len, mat, w) {
    hc.B.fill(H.lock(hc.P(), -0.22, -0.15, w || 0.2, -0.3, H.len(hc, len), 0.05), mat);
  }

  // =====================================================================
  // 도담 — 게임 스트리머. 밤톨색 단발, 안쪽 주황 브릿지, 큰 헤드폰.
  // =====================================================================
  const dodam = {
    id: 'dodam', name: '도담', job: '게이머', genre: '게임 방송', color: '#ff9a3c',
    intro: '한 판만 더를 외치다 새벽을 맞는 게임 스트리머. 지면 분해서 잠을 못 자고, 이기면 기뻐서 잠을 못 잔다.',
    line: '한 판만 더! 진짜 이번이 마지막!',
    base: { skin: '#ffdcc6', hair: '#7a4634', hair2: '#ff8f3f', eye: '#f2a52a', ink: '#3b1f2b', acc: '#2f2b3d', led: '#ff7a2a', metal: '#9aa0b8', wpn: '#3d3654', wpn2: '#ff5a6e', wpn3: '#4fb3ff', eyew: '#ffffff' },
    hair: {
      back(hc, sk) {
        const { B, view } = hc;
        if (sk.hood) {
          if (view === 'back') {
            hc.B.fill(hc.P().ell(0, -0.08, 1.36, 1.32), 'c1@hairB');
          }
          return;
        }
        if (view === 'front') {
          H.fill(hc, H.sym([[0, -1.2], [-0.62, -1.06], [-1.04, -0.62], [-1.2, 0.02], [-1.2, 0.6], [-1.24, 0.9], [-1.52, 1.06, 1], [-1.3, 1.14], [-1.0, 1.08], [-0.6, 0.95], [0, 0.9]]), 'hair@hairB');
          B.fill(hc.P().rect(-2, 0.86, 0.86, 0.6), 'hair2@hairB', { clip: 'hairB' });
          B.fill(hc.P().rect(1.14, 0.86, 0.86, 0.6), 'hair2@hairB', { clip: 'hairB' });
        } else if (view === 'side') {
          H.fill(hc, [[0.3, 0.2], [1.12, 0.0], [1.2, 0.6], [1.18, 0.88], [1.44, 1.04, 1], [1.08, 1.12], [0.62, 1.02], [0.36, 0.7]], 'hair@hairB');
          B.fill(hc.P().rect(0, 0.9, 2, 0.6), 'hair2@hairB', { clip: 'hairB' });
        } else {
          H.fill(hc, H.sym([[0, -1.2], [-0.62, -1.06], [-1.04, -0.62], [-1.18, 0.02], [-1.2, 0.6], [-1.24, 0.9], [-1.52, 1.06, 1], [-1.3, 1.16], [-0.95, 1.14], [-0.5, 1.08], [0, 1.1]]), 'hair@hairB');
          B.fill(hc.P().rect(-2, 0.92, 4, 0.6), 'hair2@hairB', { clip: 'hairB' });
        }
      },
      front(hc, sk) {
        const { B, view } = hc;
        const hood = sk.hood;
        if (view === 'front') {
          const lock = [[-0.98, -0.35], [-1.16, -0.3], [-1.2, 0.3], [-1.18, 0.8], [-1.38, 1.0, 1], [-1.06, 0.98], [-0.98, 0.55], [-0.92, 0.1]];
          const lk = hood ? H.L(hc, lock.map(p => [p[0] * 0.92, Math.min(p[1], 0.75), p[2]])) : lock;
          H.fill(hc, lk, 'hair@hairF'); H.fillM(hc, lk, 'hair@hairF');
          B.fill(hc.P().rect(-2, 0.82, 4, 0.5), 'hair2@hairF', { clip: 'hairF' });
          B.fill(H.fringe(hc.P(), [[-1.12, 0.12], [-0.92, 0.2, 1], [-0.76, -0.16], [-0.54, 0.12, 1], [-0.36, -0.16], [-0.14, 0.1, 1], [0.02, -0.2], [0.22, 0.14, 1], [0.4, -0.16], [0.62, 0.1, 1], [0.8, -0.18], [0.96, 0.18, 1], [1.12, 0.12]]), 'hair@hairF');
          if (!hood) {
            B.fill(H.lock(hc.P(), 0.05, -1.08, 0.1, 0.42, -1.55, -0.12), 'hair@hairF');
            B.fill(H.lock(hc.P(), 0.42, -1.52, 0.06, 0.16, -1.68, 0.05), 'hair@hairF');
          }
        } else if (view === 'side') {
          H.sideCap(hc, [[-0.42, 0.08], [-0.66, 0.18, 1], [-0.72, -0.1], [-0.98, 0.14, 1], [-0.9, -0.16], [-1.12, 0.02, 1], [-1.0, -0.42]],
            [[1.2, 0.3], [1.18, 0.62], [0.95, 0.86], [0.55, 0.62], [0.38, 0.15], [0.1, -0.02], [-0.2, -0.02]], 'hair@hairF');
          sideLockS(hc, 0.95, 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.3, 0.82, 0.1, -0.56, 1.0, 0.05), 'hair@hairF');
          B.fill(hc.P().rect(-2, 0.84, 4, 0.5), 'hair2@hairF', { clip: 'hairF' });
          if (!hood) {
            B.fill(H.lock(hc.P(), 0.0, -1.12, 0.09, -0.34, -1.56, 0.1), 'hair@hairF');
            B.fill(H.lock(hc.P(), -0.34, -1.54, 0.05, -0.12, -1.7, 0.05), 'hair@hairF');
          }
        } else if (!hood) {
          B.fill(H.lock(hc.P(), -0.05, -1.08, 0.1, -0.42, -1.55, 0.12), 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.42, -1.52, 0.06, -0.16, -1.68, -0.05), 'hair@hairF');
        }
        // 머리에 얹는 것
        if (sk.phones) {
          if (view === 'front' || view === 'back') {
            B.fill(H.band(hc.P(), 0, -0.05, 1.13, 1.28, -2.86, -0.28), 'acc@acc');
            for (const d of [-1, 1]) {
              B.fill(hc.P().ell(d * 1.12, 0.22, 0.3, 0.42), 'acc@acc');
              if (view === 'front') { B.fill(hc.P().ell(d * 1.14, 0.22, 0.18, 0.28), 'led@acc2'); B.fill(hc.P().ell(d * 1.14, 0.22, 0.08, 0.15), 'acc:-1@acc2'); }
            }
          } else {
            B.fill(hc.P().capsule(0.14, 0.0, 0.08, -1.22, 0.1, 0.1), 'acc@acc');
            B.fill(hc.P().ell(0.16, 0.34, 0.3, 0.38), 'acc@acc');
            B.fill(hc.P().ell(0.15, 0.34, 0.18, 0.24), 'led@acc2');
            if (hc.R > 7) B.fill(hc.P().ell(0.15, 0.34, 0.08, 0.13), 'acc:-1@acc2');
          }
        }
        if (sk.headset) {
          if (view === 'front' || view === 'back') {
            B.fill(H.band(hc.P(), 0, -0.05, 1.14, 1.22, -2.86, -0.28), 'c3@acc');
            for (const d of [-1, 1]) B.fill(hc.P().ell(d * 1.1, 0.25, 0.2, 0.28), 'c1@acc');
            if (view === 'front') B.fill(hc.P().ell(-0.62, 0.98, 0.12, 0.1), 'c3@acc2');
          } else {
            B.fill(hc.P().capsule(0.14, 0.05, 0.08, -1.18, 0.07, 0.07), 'c3@acc');
            B.fill(hc.P().ell(0.14, 0.32, 0.24, 0.3), 'c1@acc');
            B.fill(hc.P().ell(-0.72, 0.9, 0.12, 0.1), 'c3@acc2');
          }
        }
        if (hood) {
          // 공룡 후드: 얼굴 구멍이 뚫린 두건 + 등뼈 가시 + 위에 달린 눈
          if (view === 'front') {
            const P = hc.P();
            H.shape(P, H.sym([[0, -1.44], [-0.8, -1.28], [-1.3, -0.74], [-1.42, 0.12], [-1.32, 0.9], [-1.0, 1.36], [-0.5, 1.5], [0, 1.52]]));
            P.ell(0, 0.34, 0.99, 1.06).hole();
            B.fill(P, 'c1@acc');
            for (const [u, v, w] of [[-0.62, -1.24, 0.2], [0, -1.42, 0.24], [0.62, -1.24, 0.2]]) {
              B.fill(hc.P().m(u - w, v + 0.16).l(u, v - 0.36).l(u + w, v + 0.16), 'c3@acc2');
            }
            for (const d of [-1, 1]) B.fill(hc.P().ell(d * 0.48, -0.98, 0.22, 0.2), 'eyew@acc2');
          } else if (view === 'side') {
            const P = hc.P();
            P.ell(0.18, -0.06, 1.36, 1.3);
            P.ell(-0.42, 0.36, 0.86, 0.9).hole();
            B.fill(P, 'c1@acc');
            for (const a of [-2.2, -1.6, -1.0, -0.4]) {
              const u = 0.18 + Math.cos(a) * 1.36, v = -0.06 + Math.sin(a) * 1.3;
              const nx = Math.cos(a), ny = Math.sin(a);
              B.fill(hc.P().m(u - ny * 0.2, v + nx * 0.2).l(u + nx * 0.36, v + ny * 0.36).l(u + ny * 0.2, v - nx * 0.2), 'c3@acc2');
            }
            B.fill(hc.P().ell(-0.3, -1.0, 0.2, 0.19), 'eyew@acc2');
          } else {
            for (const [u, v, w] of [[0, -1.42, 0.24], [0, -0.7, 0.2], [0, 0.05, 0.18]]) {
              B.fill(hc.P().m(u - w, v + 0.16).l(u, v - 0.36).l(u + w, v + 0.16), 'c3@acc2');
            }
          }
        }
      }
    },
    post(hc, expr, sk) {
      const { B, view } = hc;
      if (sk.hood && view !== 'back') {
        // 공룡 눈동자
        const pts = view === 'front' ? [hc.pt(-0.48, -0.98), hc.pt(0.48, -0.98)] : [hc.pt(-0.34, -1.0)];
        for (const p of pts) B.stamp(hc.R > 10 ? ['KK', 'KK'] : ['K'], Math.round(p[0]) - (hc.R > 10 ? 1 : 0), Math.round(p[1]) - (hc.R > 10 ? 1 : 0), { K: '#26202e' });
      }
      if (sk.headset && view === 'front' && hc.R > 10) {
        const a = hc.pt(-1.05, 0.45), b = hc.pt(-0.66, 0.96);
        B.oline(a[0], a[1], b[0], b[1], 'c3:-1');
      }
    },
    poseOver: { idle: [{ aF: [6, 34], wAng: -8 }, { aF: [8, 38], wAng: -8 }], ready: { aF: [40, 110], wAng: 10 } },
    weapon(B, arm, pose, s, grp) {
      // 아케이드 스틱 망치
      const hd = arm[2], d = norm(arm[1], arm[2]);
      const ang = (pose.wAng || 0) * Math.PI / 180, c = Math.cos(ang), sn = Math.sin(ang);
      const dd = [d[0] * c - d[1] * sn, d[0] * sn + d[1] * c];
      const a = [hd[0] - dd[0] * 2 * s, hd[1] - dd[1] * 2 * s], b = [hd[0] + dd[0] * 8 * s, hd[1] + dd[1] * 8 * s];
      B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.75 * s, 0.75 * s), 'metal@' + grp);
      const n = [-dd[1], dd[0]], m = [b[0] + dd[0] * 2 * s, b[1] + dd[1] * 2 * s];
      B.fill(px.P().capsule(m[0] - n[0] * 3.6 * s, m[1] - n[1] * 3.6 * s, m[0] + n[0] * 3.6 * s, m[1] + n[1] * 3.6 * s, 2.5 * s, 2.5 * s), 'wpn@' + grp);
      B.fill(px.P().ell(m[0] + n[0] * 1.6 * s + dd[0] * 0.6 * s, m[1] + n[1] * 1.6 * s + dd[1] * 0.6 * s, 0.95 * s, 0.95 * s), 'wpn2@' + grp);
      B.fill(px.P().ell(m[0] - n[0] * 1.4 * s + dd[0] * 0.6 * s, m[1] - n[1] * 1.4 * s + dd[1] * 0.6 * s, 0.95 * s, 0.95 * s), 'wpn3@' + grp);
    },
    skins: {
      default: { name: '기본 후드', cols: { c1: '#5dc46e', c2: '#ff5a6e', c3: '#ffffff', c4: '#2d2b3a', leg: '#ffffff', shoe: '#ff8a3d' }, bust: 'hoodie', phones: true, fit: fit({ topLen: 'thigh', sleeve: 'long', bottom: 'shorts', legs: 'socks' }) },
      pro: { name: '프로게이머', cols: { c1: '#f4f5fb', c2: '#ff4b5c', c3: '#ffd34d', c4: '#2a2836', shoe: '#f4f5fb' }, bust: 'jersey', phones: true, fit: fit({ topLen: 'hip', sleeve: 'short', bottom: 'pants' }) },
      dino: { name: '공룡 잠옷', cols: { c1: '#86d36a', c2: '#f6f1b0', c3: '#ffae47', c4: '#86d36a', shoe: '#6fb957' }, bust: 'onesie', hood: 'dino', fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'pants' }, 'onesie'),
        figBack(B, hc, parts, s, view) {
          if (view !== 'side') return;
          const h = parts.rig.hip;
          B.fill(H.lock(px.P(), h[0] + 2.5 * s, h[1] - 1 * s, 1.6 * s, h[0] + 9 * s, h[1] + 4 * s, 1 * s), 'c1:-1@hairB');
        } },
      stage: { name: '무대 의상', cols: { c1: '#2b2738', c2: '#ff8a3d', c3: '#ffd34d', c4: '#ff8a3d', leg: '#2b2738', shoe: '#2b2738' }, bust: 'stage', headset: true, fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'skirt', legs: 'socks' }, 'stage') }
    }
  };

  // =====================================================================
  // 세하 — 노래 스트리머. 민트빛 긴 생머리, 한쪽 땋은 머리, 음표 핀.
  // =====================================================================
  const seha = {
    id: 'seha', name: '세하', job: '디바', genre: '노래 방송', color: '#5fd6c4',
    intro: '고음 하나로 채팅창을 멈추게 하는 노래 스트리머. 칭찬을 들으면 음이탈이 난다.',
    line: '다음 곡은요~ 신청곡 받을게요!',
    baseEyes: 'gentle',
    base: { skin: '#ffe3d6', hair: '#7fd8c6', hair2: '#3aa6a3', eye: '#3ba7d8', ink: '#2a2340', acc: '#f2c94c', metal: '#c9ced8', wpn: '#36324a', ribbon: '#ff8fb0' },
    hair: {
      back(hc) {
        const { B, view } = hc;
        if (view === 'front') {
          H.fill(hc, H.sym(H.L(hc, [[0, -1.2], [-0.62, -1.06], [-1.05, -0.6], [-1.2, 0.05], [-1.28, 1.0], [-1.36, 2.2], [-1.42, 3.3], [-1.2, 3.44, 1], [-1.0, 3.3], [-0.75, 3.46, 1], [-0.5, 3.32], [-0.25, 3.46, 1], [0, 3.34]])), 'hair@hairB');
          B.fill(hc.P().rect(-2, H.len(hc, 2.3), 4, 2), 'hair2@hairB', { clip: 'hairB' });
        } else if (view === 'side') {
          H.fill(hc, H.L(hc, [[0.2, -0.4], [1.15, 0.0], [1.3, 1.0], [1.4, 3.1], [1.22, 3.36, 1], [0.98, 3.18], [0.74, 3.38, 1], [0.55, 3.0], [0.55, 1.2], [0.4, 0.6]]), 'hair@hairB');
          B.fill(hc.P().rect(-1, H.len(hc, 2.3), 4, 2), 'hair2@hairB', { clip: 'hairB' });
        } else {
          H.fill(hc, H.sym(H.L(hc, [[0, -1.2], [-0.62, -1.06], [-1.05, -0.6], [-1.2, 0.05], [-1.3, 1.0], [-1.38, 2.9], [-1.25, 3.42, 1], [-1.0, 3.26], [-0.75, 3.44, 1], [-0.5, 3.26], [-0.25, 3.44, 1], [0, 3.3]])), 'hair@hairB');
          B.fill(hc.P().rect(-2, H.len(hc, 2.3), 4, 2), 'hair2@hairB', { clip: 'hairB' });
        }
      },
      front(hc, sk) {
        const { B, view } = hc;
        if (view === 'front') {
          H.fill(hc, H.L(hc, [[0.95, -0.3], [1.18, -0.2], [1.27, 0.6], [1.3, 1.6], [1.22, 2.3, 1], [1.04, 1.6], [0.98, 0.6]]), 'hair@hairF');
          B.fill(hc.P().rect(-2, H.len(hc, 1.6), 4, 2), 'hair2@hairF', { clip: 'hairF' });
          // 땋은 머리
          const n = hc.R > 10 ? 9 : 5, end = H.len(hc, 2.0);
          for (let i = 0; i < n; i++) {
            const v = 0.2 + (end - 0.2) * i / (n - 1), u = -1.06 - i * 0.012 + (i % 2 ? 0.05 : -0.05);
            B.fill(hc.P().ell(u, v, 0.18, (end - 0.2) / (n - 1) * 0.62), (i % 2 ? 'hair:-1' : 'hair:0') + '@hairF');
          }
          B.fill(hc.P().ell(-1.1, end + 0.12, 0.14, 0.1), 'ribbon@hairF');
          B.fill(H.lock(hc.P(), -1.1, end + 0.15, 0.12, -1.12, end + 0.45, 0.02), 'hair2@hairF');
          B.fill(H.fringe(hc.P(), [[-1.13, 0.2], [-0.95, 0.32, 1], [-0.82, -0.02], [-0.6, 0.22, 1], [-0.48, -0.1], [-0.25, 0.12, 1], [-0.12, -0.2], [0.12, 0.02, 1], [0.3, -0.3], [0.48, -0.12, 1], [0.62, -0.45], [0.86, -0.08, 1], [1.12, 0.1]]), 'hair@hairF');
        } else if (view === 'side') {
          H.sideCap(hc, [[-0.45, 0.15], [-0.8, 0.3, 1], [-0.78, 0.0], [-1.08, 0.12, 1], [-1.0, -0.4]],
            [[1.2, 0.3], [1.15, 0.7], [0.8, 0.95], [0.5, 0.6], [0.35, 0.12], [0.05, -0.05], [-0.2, 0.0]], 'hair@hairF');
          sideLockS(hc, 2.1, 'hair@hairF', 0.22);
          B.fill(hc.P().rect(-2, H.len(hc, 1.6), 4, 2), 'hair2@hairF', { clip: 'hairF' });
        }
        if (sk.muffs && view !== 'side') {
          B.fill(H.band(hc.P(), 0, -0.05, 1.12, 1.22, -2.86, -0.28), 'c3@acc');
          for (const d of [-1, 1]) B.fill(hc.P().ell(d * 1.12, 0.28, 0.36, 0.4), 'muff@acc2');
        } else if (sk.muffs) {
          B.fill(hc.P().capsule(0.14, 0.0, 0.08, -1.2, 0.08, 0.08), 'c3@acc');
          B.fill(hc.P().ell(0.14, 0.32, 0.42, 0.46), 'muff@acc2');
        }
        if (sk.tiara && view !== 'back') {
          const P = hc.P();
          if (view === 'front') B.fill(P.m(-0.45, -0.92).l(-0.25, -1.3).l(0, -1.05).l(0.25, -1.3).l(0.45, -0.92), 'acc@acc');
          else B.fill(P.m(-0.6, -0.95).l(-0.4, -1.32).l(-0.15, -1.08).l(0.0, -1.0), 'acc@acc');
        }
      }
    },
    post(hc, expr, sk) {
      const { B, view } = hc;
      // 음표 핀
      let p = null;
      if (view === 'front') p = hc.pt(0.78, -0.62);
      else if (view === 'side') p = hc.pt(0.3, -0.66);
      else p = hc.pt(-0.8, -0.6);
      if (p && !sk.muffs) {
        const big = hc.R > 10;
        B.stamp(big ? ['..aa', '..aA', '..a.', 'aaa.', 'aA..'] : ['.a', 'aa'], Math.round(p[0]) - 2, Math.round(p[1]) - 2, { a: 'acc:0', A: 'acc:2' });
      }
    },
    poseOver: { idle: [{ aF: [30, 108] }, { aF: [32, 110] }] },
    weapon(B, arm, pose, s, grp) {
      // 손 마이크
      const hd = arm[2], d = norm(arm[1], arm[2]);
      const a = [hd[0] - d[0] * 1.5 * s, hd[1] - d[1] * 1.5 * s], b = [hd[0] + d[0] * 3.5 * s, hd[1] + d[1] * 3.5 * s];
      B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.7 * s, 0.9 * s), 'wpn@' + grp);
      B.fill(px.P().ell(b[0] + d[0] * 1.2 * s, b[1] + d[1] * 1.2 * s, 1.7 * s, 1.7 * s), 'metal@' + grp);
    },
    skins: {
      default: { name: '기본 블라우스', cols: { c1: '#f7f5ff', c2: '#36b5a8', c3: '#f2c94c', c4: '#2f8f8a', leg: '#ffffff', shoe: '#2f6f7a' }, bust: 'blouse', fit: fit({ topLen: 'hip', sleeve: 'puffy', bottom: 'skirt', legs: 'socks' }) },
      concert: { name: '콘서트 드레스', cols: { c1: '#2b3a8a', c2: '#7fe3d6', c3: '#f6c945', c4: '#2b3a8a', leg: '#3a3360', shoe: '#f6c945' }, bust: 'dress', tiara: true, fit: fit({ topLen: 'knee', topFlare: 2.4, sleeve: 'long', sleeveCol: 'c3', bottom: 'none', legs: 'tights' }) },
      winter: { name: '겨울 코트', cols: { c1: '#efe4d2', c2: '#d9485a', c3: '#8a5a3c', c4: '#4b4a6a', leg: '#4b4a6a', shoe: '#8a5a3c', muff: '#fff7fb' }, bust: 'coat', muffs: true, fit: fit({ topLen: 'knee', sleeve: 'long', bottom: 'none', legs: 'tights' }, 'scarf') },
      practice: { name: '연습복', cols: { c1: '#3cc0b0', c2: '#ffffff', c3: '#2c3550', c4: '#2c3550', shoe: '#ffffff' }, bust: 'track', fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'pants' }) }
    }
  };

  // =====================================================================
  // 솜이 — ASMR 스트리머. 라일락빛 곱슬머리, 정수리 경단 두 개, 졸린 눈.
  // =====================================================================
  const somi = {
    id: 'somi', name: '솜이', job: '드리머', genre: 'ASMR 방송', color: '#c9a6e8',
    intro: '속삭이는 목소리로 시청자를 재우는 ASMR 스트리머. 정작 본인이 방송 중에 먼저 잠든다.',
    line: '쉬이… 오늘도 다들 푹 자요…',
    baseEyes: 'half',
    base: { skin: '#ffe8de', hair: '#c9a6e8', hair2: '#f2b6d8', eye: '#8b5cd6', ink: '#33203f', acc: '#ffb3cf', metal: '#f7efe6', wpn: '#f7efe6', wpn2: '#ffb3cf' },
    hair: {
      back(hc) {
        const { B, view } = hc;
        const wav = [[0, -1.2], [-0.7, -1.05], [-1.12, -0.6], [-1.32, 0.0], [-1.5, 0.55], [-1.42, 1.0], [-1.62, 1.5], [-1.48, 2.0], [-1.62, 2.6], [-1.35, 3.0, 1], [-1.12, 2.8], [-0.85, 3.05, 1], [-0.55, 2.85], [0, 2.92]];
        if (view === 'front') {
          H.fill(hc, H.sym(H.L(hc, wav)), 'hair@hairB');
        } else if (view === 'side') {
          H.fill(hc, H.L(hc, [[0.2, -0.5], [1.15, -0.1], [1.42, 0.5], [1.35, 1.0], [1.55, 1.6], [1.45, 2.2], [1.58, 2.7], [1.3, 3.0, 1], [1.05, 2.75], [0.8, 2.95, 1], [0.6, 2.5], [0.65, 1.6], [0.5, 1.0], [0.4, 0.5]]), 'hair@hairB');
        } else {
          H.fill(hc, H.sym(H.L(hc, wav.slice(0, -1).concat([[-0.3, 3.05, 1], [0, 2.88]]))), 'hair@hairB');
        }
        B.fill(hc.P().rect(-2.5, H.len(hc, 2.4), 5, 2), 'hair2@hairB', { clip: 'hairB' });
      },
      front(hc, sk) {
        const { B, view } = hc;
        if (!sk.cap) {
          const buns = view === 'front' || view === 'back' ? [[-0.62, -1.02], [0.62, -1.02]] : [[0.38, -1.06], [0.0, -1.2]];
          for (const [u, v] of buns) { B.fill(hc.P().ell(u, v, 0.37, 0.36), 'hair@hairF'); B.fill(hc.P().ell(u + 0.08, v + 0.08, 0.16, 0.14), 'hair:-1@hairF'); }
        }
        if (view === 'front') {
          const lk = H.L(hc, [[-0.95, -0.3], [-1.2, -0.2], [-1.3, 0.4], [-1.22, 0.9], [-1.38, 1.4], [-1.18, 1.82, 1], [-1.02, 1.35], [-1.08, 0.85], [-0.95, 0.4]]);
          H.fill(hc, lk, 'hair@hairF'); H.fillM(hc, lk, 'hair@hairF');
          B.fill(hc.P().rect(-2, H.len(hc, 1.5), 4, 2), 'hair2@hairF', { clip: 'hairF' });
          B.fill(H.fringe(hc.P(), [[-1.12, 0.15], [-0.92, 0.22], [-0.78, -0.05], [-0.58, 0.16], [-0.42, -0.06], [-0.2, 0.14], [0, -0.06], [0.2, 0.14], [0.42, -0.06], [0.58, 0.16], [0.78, -0.05], [0.92, 0.22], [1.12, 0.15]]), 'hair@hairF');
        } else if (view === 'side') {
          H.sideCap(hc, [[-0.42, 0.12], [-0.7, 0.2], [-0.72, -0.05], [-1.05, 0.14], [-1.0, -0.4]],
            [[1.2, 0.3], [1.2, 0.7], [0.85, 0.95], [0.5, 0.6], [0.35, 0.12], [0.05, -0.05], [-0.2, 0.0]], 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.22, -0.15, 0.24, -0.36, H.len(hc, 1.7), 0.12), 'hair@hairF');
        }
        if (sk.mask && view !== 'back') {
          if (view === 'front') {
            B.fill(H.band(hc.P(), 0, -0.05, 1.12, 1.2, -2.75, -0.39), 'acc:-1@acc');
            B.fill(hc.P().capsule(-0.5, -0.84, 0.5, -0.84, 0.27, 0.27), 'acc@acc2');
          } else {
            B.fill(hc.P().ell(-0.55, -0.85, 0.36, 0.2, 0.5), 'acc@acc');
          }
        }
        if (sk.cap) {
          // 수면 모자
          const P = hc.P();
          if (view === 'front' || view === 'back') {
            const f = view === 'back' ? -1 : 1;
            H.shape(P, [[-1.14, -0.42], [-0.95, -1.12], [-0.2, -1.48], [0.6 * f, -1.6], [1.2 * f, -1.42], [1.6 * f, -0.95, 1], [1.12 * f, -1.0], [0.9 * f, -0.72], [1.14, -0.42]]);
            B.fill(P, 'c1@acc');
            B.fill(H.band(hc.P(), 0, -0.05, 1.04, 1.2, -2.9, -0.24), 'c2@acc2');
            B.fill(hc.P().ell(1.62 * f, -0.86, 0.22, 0.22), 'c3@acc2');
          } else {
            H.shape(P, [[-1.05, -0.42], [-0.7, -1.2], [0.2, -1.5], [1.05, -1.25], [1.55, -0.7, 1], [1.15, -0.62], [1.2, -0.3]]);
            B.fill(P, 'c1@acc');
            B.fill(hc.P().capsule(-1.0, -0.36, 1.2, -0.3, 0.12, 0.12), 'c2@acc2');
            B.fill(hc.P().ell(1.58, -0.6, 0.22, 0.22), 'c3@acc2');
          }
        }
      }
    },
    post(hc, expr, sk) {
      const { B, view } = hc;
      if (sk.mask && view === 'front' && hc.R > 10) {
        for (const d of [-1, 1]) { const p = hc.pt(d * 0.34, -0.84); B.stamp(['k...k', '.kkk.'], Math.round(p[0]) - 2, Math.round(p[1]) - 1, { k: 'acc:-3' }); }
      }
      if (sk.flower && view !== 'back') {
        const p = view === 'front' ? hc.pt(0.78, -0.78) : hc.pt(0.2, -0.86);
        B.stamp(hc.R > 10 ? ['.f.', 'fyf', '.f.'] : ['f'], Math.round(p[0]) - 1, Math.round(p[1]) - 1, { f: '#ff7fa8', y: '#ffe066' });
      }
    },
    poseOver: { idle: [{ aF: [42, 96], aB: [44, 92] }, { aF: [44, 98], aB: [46, 94] }], ready: { aF: [50, 90], aB: [52, 88] } },
    weapon(B, arm, pose, s, grp) {
      // 귀 달린 더미헤드 인형 마이크
      const hd = arm[2], d = norm(arm[1], arm[2]);
      const c = [hd[0] + d[0] * 2.2 * s, hd[1] + d[1] * 2.2 * s - 0.5 * s];
      B.fill(px.P().ell(c[0] - 2.2 * s, c[1] - 2.6 * s, 1.0 * s, 1.0 * s), 'wpn2@' + grp);
      B.fill(px.P().ell(c[0] + 2.2 * s, c[1] - 2.6 * s, 1.0 * s, 1.0 * s), 'wpn2@' + grp);
      B.fill(px.P().ell(c[0], c[1], 3.0 * s, 2.8 * s), 'wpn@' + grp);
    },
    skins: {
      default: { name: '기본 카디건', cols: { c1: '#f6ecd4', c2: '#bba3e8', c3: '#ff9fc4', c4: '#bba3e8', leg: '#ffffff', shoe: '#ffc6dc' }, bust: 'cardigan', mask: true, fit: fit({ topLen: 'thigh', sleeve: 'long', longSleeve: true, bottom: 'skirt', legs: 'socks' }, 'cardigan') },
      moon: { name: '달밤 잠옷', cols: { c1: '#3d3f8f', c2: '#f6e7a8', c3: '#ffe066', c4: '#3d3f8f', shoe: '#f6e7a8' }, bust: 'pajama', cap: true, fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'pants' }) },
      rain: { name: '노란 우비', cols: { c1: '#ffd23c', c2: '#e0a21f', c3: '#ffffff', c4: '#ffd23c', shoe: '#4f9be0' }, bust: 'raincoat', fit: fit({ topLen: 'knee', sleeve: 'long', bottom: 'none', legs: 'skin' }, 'raincoat') },
      hanbok: { name: '한복', cols: { c1: '#ffd3dd', c2: '#e04a5a', c3: '#8f6bd8', c4: '#b9a3f0', shoe: '#ffffff' }, bust: 'hanbok', flower: true, fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'longskirt', legs: 'skin' }, 'hanbok') }
    }
  };

  // =====================================================================
  // 채이 — 그림 스트리머. 남색 비대칭 단발, 분홍 물감 브릿지, 베레모, 동그란 안경.
  // =====================================================================
  const chaei = {
    id: 'chaei', name: '채이', job: '아티스트', genre: '그림 방송', color: '#5b6fd6',
    intro: '마감 직전에만 손이 빨라지는 그림 스트리머. 방송 중 그린 낙서가 가끔 살아 움직인다.',
    line: '마감은… 내일의 내가 하겠지.',
    base: { skin: '#f9d6c0', hair: '#3b4a9e', hair2: '#ff5fa2', eye: '#e04fa0', ink: '#241b3a', acc: '#e2463b', gls: '#4a3540', pencil: '#ffd34d', metal: '#c9ced8', wpn: '#c98b4a', wpn2: '#ff5fa2' },
    hair: {
      back(hc) {
        const { view } = hc;
        const pts = [[0, -1.2], [-0.62, -1.06], [-1.05, -0.62], [-1.2, 0.05], [-1.22, 0.7], [-1.18, 1.2], [-1.05, 1.38, 1], [-0.85, 1.15], [-0.4, 1.0], [0.4, 0.95], [0.85, 0.92], [1.08, 0.98, 1], [1.18, 0.6], [1.2, 0.05], [1.05, -0.62], [0.62, -1.06]];
        if (view === 'front') H.fill(hc, pts, 'hair@hairB');
        else if (view === 'side') H.fill(hc, [[0.25, 0.0], [1.15, -0.05], [1.22, 0.55], [1.12, 0.95, 1], [0.85, 0.92], [0.6, 0.96, 1], [0.4, 0.7]], 'hair@hairB');
        else H.fillM(hc, pts, 'hair@hairB');
      },
      front(hc, sk) {
        const { B, view } = hc;
        if (view === 'front') {
          H.fill(hc, [[-0.95, -0.3], [-1.18, -0.25], [-1.25, 0.5], [-1.2, 1.2], [-1.08, 1.42, 1], [-0.98, 0.9], [-0.92, 0.3]], 'hair@hairF');
          H.fill(hc, [[0.95, -0.3], [1.16, -0.25], [1.2, 0.08], [1.08, 0.2, 1], [0.98, 0.02]], 'hair@hairF');
          B.fill(H.fringe(hc.P(), [[-1.12, 0.15], [-0.95, 0.25, 1], [-0.82, -0.12], [-0.62, 0.05, 1], [-0.45, -0.3], [-0.22, 0.1, 1], [-0.08, -0.18], [0.12, 0.15, 1], [0.3, -0.12], [0.5, 0.12, 1], [0.68, -0.15], [0.9, 0.16, 1], [1.12, 0.12]]), 'hair@hairF');
          B.fill(H.lock(hc.P(), 0.38, -0.98, 0.12, 0.5, 0.12, -0.05), 'hair2@hairF');
          if (!sk.noPencil) {
            B.fill(hc.P().capsule(1.02, -0.3, 1.36, 0.56, 0.075, 0.075), 'pencil@acc');
            B.fill(hc.P().ell(1.36, 0.58, 0.07, 0.07), 'gls@acc');
            B.fill(hc.P().ell(1.02, -0.3, 0.08, 0.08), 'acc:1@acc');
          }
        } else if (view === 'side') {
          H.sideCap(hc, [[-0.42, 0.1], [-0.68, 0.2, 1], [-0.72, -0.12], [-1.05, 0.1, 1], [-1.0, -0.42]],
            [[1.2, 0.3], [1.15, 0.65], [0.85, 0.88], [0.55, 0.62], [0.38, 0.15], [0.1, -0.02], [-0.2, -0.02]], 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.22, -0.15, 0.22, -0.32, H.len(hc, 1.35), 0.06), 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.3, -0.95, 0.1, -0.85, 0.05, 0.1), 'hair2@hairF');
        } else {
          B.fill(H.lock(hc.P(), -0.3, -0.9, 0.1, -0.5, 0.3, 0.05), 'hair2@hairB');
        }
        const hat = sk.hat || 'beret';
        if (hat === 'beret' || hat === 'bigberet') {
          const big = hat === 'bigberet';
          const f = view === 'back' ? -1 : 1;
          if (view === 'side') {
            B.fill(hc.P().ell(0.12, -1.0, big ? 1.3 : 1.05, big ? 0.42 : 0.32, 0.18), 'acc@acc');
            B.fill(hc.P().ell(0.1, -0.86, big ? 1.2 : 0.98, 0.14, 0.18), 'acc:-1@acc');
            B.fill(hc.P().ell(0.2, -1.36, 0.08, 0.1), 'acc:-1@acc');
          } else {
            B.fill(hc.P().ell(0.28 * f, -0.98, big ? 1.32 : 0.98, big ? 0.48 : 0.36, -0.22 * f), 'acc@acc');
            B.fill(hc.P().ell(0.24 * f, -0.8, big ? 1.22 : 0.9, 0.14, -0.22 * f), 'acc:-1@acc');
            B.fill(hc.P().ell(0.34 * f, -1.38, 0.08, 0.12), 'acc:-1@acc');
          }
        } else if (hat === 'sun') {
          if (view === 'side') {
            B.fill(hc.P().ell(0.05, -0.78, 1.8, 0.24, 0.1), 'acc@acc');
            B.fill(hc.P().ell(0.12, -1.05, 0.95, 0.5), 'acc@acc');
            B.fill(hc.P().rect(-0.8, -0.92, 1.85, 0.2), 'acc2@acc', { clip: 'acc' });
          } else {
            B.fill(hc.P().ell(0, -0.72, 1.85, 0.36), 'acc@acc');
            B.fill(hc.P().ell(0, -1.05, 0.98, 0.56), 'acc@acc');
            B.fill(hc.P().rect(-1.0, -0.92, 2.0, 0.2), 'acc2@acc', { clip: 'acc' });
          }
        } else if (hat === 'band') {
          if (view === 'side') B.fill(hc.P().capsule(-0.95, -0.5, 1.12, -0.6, 0.11, 0.11), 'acc@acc');
          else B.fill(H.band(hc.P(), 0, -0.05, 1.1, 1.22, -2.85, -0.29), 'acc@acc');
          B.fill(H.lock(hc.P(), 0.2, -1.1, 0.08, 0.5, -1.5, 0.1), 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.1, -1.12, 0.07, -0.35, -1.45, -0.1), 'hair@hairF');
        }
      }
    },
    post(hc, expr, sk) {
      const { B, view } = hc;
      if (view === 'back') return;
      const spots = A.eyeSpots(hc);
      if (view === 'front' && hc.R > 10) {
        const [L, R] = spots;
        ring(B, L[0] - 0.5, L[1] + 0.6, 4.8, 4.5, 'gls:0');
        ring(B, R[0] - 0.5, R[1] + 0.6, 4.8, 4.5, 'gls:0');
        B.oline(Math.round(L[0] + 4), Math.round(L[1]), Math.round(R[0] - 5), Math.round(R[1]), 'gls:0');
        B.stamp(['w'], Math.round(L[0] + 2), Math.round(L[1] - 3), { w: '#ffffff' });
        B.stamp(['w'], Math.round(R[0] + 2), Math.round(R[1] - 3), { w: '#ffffff' });
        if (sk.bags) {
          B.stamp(['.ddd.'], Math.round(L[0] - 2), Math.round(L[1] + 5), { d: '#b58fb8' });
          B.stamp(['.ddd.'], Math.round(R[0] - 2), Math.round(R[1] + 5), { d: '#b58fb8' });
        }
      } else if (view === 'side' && hc.R > 6) {
        const p = spots[0];
        B.stamp(['ggg', 'g.g', 'ggg'], Math.round(p[0]) - 2, Math.round(p[1]) - 1, { g: 'gls:0' });
        const e = hc.pt(0.1, 0.3);
        B.oline(Math.round(p[0]) + 1, Math.round(p[1]) - 1, Math.round(e[0]), Math.round(e[1]), 'gls:0');
      } else if (view === 'front') {
        const [L, R] = spots;
        B.stamp(['g'], Math.round(L[0]) - 1, Math.round(L[1]), { g: 'gls:1' });
        B.stamp(['g'], Math.round(R[0]) + 1, Math.round(R[1]), { g: 'gls:1' });
      } else {
        const p = spots[0];
        B.stamp(['g'], Math.round(p[0]) + 1, Math.round(p[1]) - 1, { g: 'gls:1' });
      }
    },
    poseOver: { idle: [{ aF: [16, 140] }, { aF: [18, 142] }] },
    weapon(B, arm, pose, s, grp) {
      // 큰 붓
      const hd = arm[2], d = norm(arm[1], arm[2]);
      const a = [hd[0] - d[0] * 3 * s, hd[1] - d[1] * 3 * s], b = [hd[0] + d[0] * 9 * s, hd[1] + d[1] * 9 * s];
      B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.65 * s, 0.75 * s), 'wpn@' + grp);
      const c = [b[0] + d[0] * 1.2 * s, b[1] + d[1] * 1.2 * s];
      B.fill(px.P().capsule(b[0], b[1], c[0], c[1], 0.95 * s, 0.95 * s), 'metal@' + grp);
      const e = [c[0] + d[0] * 3.2 * s, c[1] + d[1] * 3.2 * s];
      B.fill(px.P().capsule(c[0], c[1], e[0], e[1], 1.2 * s, 0.3 * s), 'wpn2@' + grp);
    },
    skins: {
      default: { name: '기본 멜빵', cols: { c1: '#f5f3ff', c2: '#5876c9', c3: '#ffd34d', c4: '#5876c9', leg: '#ffffff', shoe: '#e8453c' }, bust: 'overalls', hat: 'beret', fit: fit({ topLen: 'hip', sleeve: 'short', bottom: 'shorts', legs: 'socks' }, 'overalls') },
      deadline: { name: '마감 모드', cols: { c1: '#8d8fa3', c2: '#ffcf4a', c3: '#ffffff', c4: '#3a3a4a', shoe: '#3a3a4a', acc: '#ff5fa2' }, bust: 'hoodie', hat: 'band', bags: true, noPencil: false, fit: fit({ topLen: 'thigh', sleeve: 'long', longSleeve: true, bottom: 'pants' }) },
      painter: { name: '화가 작업복', cols: { c1: '#f2ebdc', c2: '#2f6b4f', c3: '#ffd34d', c4: '#55607a', shoe: '#6b4a3a', acc: '#2f6b4f' }, bust: 'smock', hat: 'bigberet', fit: fit({ topLen: 'knee', topFlare: 1.6, sleeve: 'long', bottom: 'pants' }, 'smock') },
      summer: { name: '여름 나들이', cols: { c1: '#ffffff', c2: '#ff5fa2', c3: '#ffd34d', c4: '#6b8fd6', shoe: '#ffffff', acc: '#e8c77a', acc2: '#ff5fa2' }, bust: 'tshirt', hat: 'sun', noPencil: true, fit: fit({ topLen: 'hip', sleeve: 'short', bottom: 'shorts', legs: 'skin' }) }
    }
  };

  // =====================================================================
  // 바로 — 요리 스트리머. 구릿빛 높은 포니테일, 두건, 주근깨.
  // =====================================================================
  const baro = {
    id: 'baro', name: '바로', job: '셰프', genre: '요리 방송', color: '#e0703a', shoulder: 1.06,
    intro: '먹방보다 만드는 방송이 좋은 요리 스트리머. 남이 밥 굶는 꼴을 못 본다.',
    line: '밥은 먹고 다니냐? 일단 앉아 봐.',
    baseEyes: 'cool',
    base: { skin: '#f6cdb0', hair: '#cf6a2e', hair2: '#ffb35a', eye: '#45a85f', ink: '#3a2018', acc: '#d64545', hat: '#fbfbff', metal: '#4a4a58', wpn: '#2f2d38', wpn2: '#7a7a8c' },
    hair: {
      back(hc, sk) {
        const { B, view } = hc;
        if (view === 'front') {
          if (!sk.noTail) {
            H.fill(hc, H.L(hc, [[0.35, -1.15], [0.9, -1.25], [1.35, -0.95], [1.55, -0.3], [1.6, 0.5], [1.5, 1.3], [1.62, 1.9, 1], [1.3, 1.4], [1.2, 0.6], [1.15, 0.0], [0.95, -0.6]]), 'hair@hairB');
            B.fill(hc.P().rect(0, H.len(hc, 1.35), 3, 2), 'hair2@hairB', { clip: 'hairB' });
          }
          H.fill(hc, H.sym([[0, -1.2], [-0.62, -1.06], [-1.05, -0.6], [-1.16, 0.0], [-1.1, 0.55], [-0.95, 0.8], [0, 0.75]]), 'hair@hairB');
        } else if (view === 'side') {
          if (!sk.noTail) {
            H.fill(hc, H.L(hc, [[0.55, -0.95], [1.1, -1.12], [1.55, -0.82], [1.75, -0.1], [1.7, 0.7], [1.84, 1.3, 1], [1.45, 0.8], [1.35, 0.1], [1.15, -0.45], [0.8, -0.55]]), 'hair@hairB');
            B.fill(hc.P().rect(0, H.len(hc, 0.9), 3, 2), 'hair2@hairB', { clip: 'hairB' });
          }
          H.fill(hc, [[0.3, 0.1], [1.1, 0.0], [1.05, 0.6], [0.7, 0.85], [0.4, 0.6]], 'hair@hairB');
        } else {
          H.fill(hc, H.sym([[0, -1.2], [-0.62, -1.06], [-1.05, -0.6], [-1.16, 0.0], [-1.1, 0.55], [-0.9, 0.82], [0, 0.85]]), 'hair@hairB');
          if (!sk.noTail) {
            H.fill(hc, H.L(hc, [[-0.25, -0.65], [0.25, -0.65], [0.38, 0.2], [0.45, 1.1], [0.2, 1.75, 1], [-0.05, 1.1], [-0.3, 0.3]]), 'hair@hairM');
            B.fill(hc.P().rect(-1, H.len(hc, 1.2), 2, 2), 'hair2@hairM', { clip: 'hairM' });
          }
        }
      },
      front(hc, sk) {
        const { B, view } = hc;
        if (view === 'front') {
          const lk = [[-0.96, -0.2], [-1.16, -0.1], [-1.2, 0.45], [-1.08, 0.85, 1], [-0.98, 0.4]];
          H.fill(hc, lk, 'hair@hairF'); H.fillM(hc, lk, 'hair@hairF');
          B.fill(H.fringe(hc.P(), [[-1.12, 0.1], [-0.98, 0.3, 1], [-0.85, -0.15], [-0.65, 0.12, 1], [-0.5, -0.25], [-0.28, 0.02, 1], [-0.12, -0.35], [0.12, -0.12, 1], [0.28, -0.38], [0.55, -0.1, 1], [0.7, -0.32], [0.98, 0.05, 1], [1.12, 0.08]]), 'hair@hairF');
        } else if (view === 'side') {
          H.sideCap(hc, [[-0.42, 0.06], [-0.7, 0.16, 1], [-0.72, -0.15], [-1.05, 0.05, 1], [-1.0, -0.45]],
            [[1.2, 0.3], [1.12, 0.62], [0.85, 0.82], [0.55, 0.6], [0.38, 0.15], [0.1, -0.02], [-0.2, -0.02]], 'hair@hairF');
          B.fill(H.lock(hc.P(), -0.22, -0.15, 0.18, -0.28, 0.82, 0.05), 'hair@hairF');
        }
        const hat = sk.hat || 'bandana';
        if (hat === 'bandana') {
          const col = sk.bandCol || 'acc';
          if (view === 'front') {
            B.fill(hc.P().m(-1.18, -0.3).q(0, -1.14, 1.18, -0.3).l(1.12, -0.08).q(0, -0.86, -1.12, -0.08), col + '@acc');
            B.fill(hc.P().ell(1.16, -0.24, 0.2, 0.17), col + ':-1@acc');
            B.fill(H.lock(hc.P(), 1.2, -0.18, 0.11, 1.48, 0.2, 0.05), col + '@acc');
            B.fill(H.lock(hc.P(), 1.12, -0.14, 0.1, 1.26, 0.32, -0.05), col + '@acc');
          } else if (view === 'side') {
            B.fill(hc.P().m(-1.04, -0.46).q(0.1, -1.02, 1.14, -0.6).l(1.12, -0.36).q(0.1, -0.78, -0.98, -0.2), col + '@acc');
            B.fill(hc.P().ell(1.18, -0.48, 0.2, 0.18), col + ':-1@acc');
            B.fill(H.lock(hc.P(), 1.25, -0.45, 0.11, 1.62, -0.12, 0.05), col + '@acc');
          } else {
            B.fill(hc.P().m(-1.16, -0.44).q(0, -0.18, 1.16, -0.44).l(1.12, -0.2).q(0, 0.06, -1.12, -0.2), col + '@acc');
            B.fill(hc.P().ell(0, -0.3, 0.22, 0.17), col + ':-1@acc');
            B.fill(H.lock(hc.P(), 0.05, -0.25, 0.11, 0.2, 0.25, 0.05), col + '@acc');
            B.fill(H.lock(hc.P(), -0.05, -0.25, 0.1, -0.22, 0.2, -0.05), col + '@acc');
          }
        } else if (hat === 'toque') {
          const w = view === 'side' ? 0.85 : 0.9, ox = view === 'side' ? 0.1 : 0;
          B.fill(hc.P().rect(ox - w, -1.62, w * 2, 0.86), 'hat@acc');
          for (const [u, v, r] of [[-0.55, -1.62, 0.5], [0, -1.82, 0.56], [0.55, -1.62, 0.5]]) B.fill(hc.P().ell(ox + u * (w / 0.9), v, r, r * 0.9), 'hat@acc');
          B.fill(hc.P().rect(ox - w - 0.04, -0.98, w * 2 + 0.08, 0.3), 'hat:-1@acc');
        } else if (hat === 'beanie') {
          const ox = view === 'side' ? 0.08 : 0;
          const P = hc.P().m(ox - 1.2, -0.3);
          H.arc(P, ox, -0.42, 1.2, 1.12, Math.PI, Math.PI * 2);
          P.l(ox + 1.2, -0.3);
          B.fill(P, 'acc@acc');
          B.fill(hc.P().rect(ox - 1.23, -0.5, 2.46, 0.34), 'acc:-1@acc');
          B.fill(hc.P().ell(ox, -1.52, 0.26, 0.24), 'acc:1@acc');
        }
      }
    },
    post(hc, expr, sk) {
      const { B, view } = hc;
      if (view === 'back') return;
      if (view === 'front' && hc.R > 10) {
        const [L, R] = A.eyeSpots(hc);
        for (const p of [L, R]) B.stamp(['f.f', '.f.'], Math.round(p[0]) - 1, Math.round(p[1]) + 5, { f: 'skin:-2' });
        if ((sk.hat || 'bandana') === 'bandana') {
          const r = OA.rng(5);
          for (let k = 0; k < 7; k++) {
            const p = hc.pt(-1 + r() * 2, -0.8 + r() * 0.5);
            B.stamp(['w'], Math.round(p[0]), Math.round(p[1]), { w: (sk.bandCol || 'acc') + ':3' }, { onlyOn: 'acc' });
          }
        }
        if (sk.hat === 'beanie') B.shade && B.stamp(['r.r.r.r.r.r.r.r.r'], Math.round(hc.pt(-1.1, -0.42)[0]), Math.round(hc.pt(0, -0.42)[1]), { r: 'acc:-2' }, { onlyOn: 'acc' });
      } else if (view === 'side' && hc.R > 6) {
        const p = A.eyeSpots(hc)[0];
        B.stamp(['f.f'], Math.round(p[0]), Math.round(p[1]) + 3, { f: 'skin:-1' });
      }
    },
    poseOver: { idle: [{ aF: [24, 66] }, { aF: [26, 70] }] },
    weapon(B, arm, pose, s, grp) {
      // 프라이팬
      const hd = arm[2], d = norm(arm[1], arm[2]);
      const a = [hd[0] - d[0] * 1 * s, hd[1] - d[1] * 1 * s], b = [hd[0] + d[0] * 5 * s, hd[1] + d[1] * 5 * s];
      B.fill(px.P().capsule(a[0], a[1], b[0], b[1], 0.75 * s, 0.75 * s), 'wpn@' + grp);
      const c = [b[0] + d[0] * 3.6 * s, b[1] + d[1] * 3.6 * s];
      B.fill(px.P().ell(c[0], c[1], 4.0 * s, 4.0 * s), 'metal@' + grp);
      B.fill(px.P().ell(c[0] - 0.5 * s, c[1] - 0.5 * s, 2.8 * s, 2.8 * s), 'wpn2@' + grp);
    },
    skins: {
      default: { name: '기본 앞치마', cols: { c1: '#f3e6cf', c2: '#3a3540', c3: '#d64545', c4: '#4a5f8f', shoe: '#5a3a2a' }, bust: 'apron', hat: 'bandana', fit: fit({ topLen: 'hip', sleeve: 'short', bottom: 'pants' }, 'apron') },
      chef: { name: '셰프 코트', cols: { c1: '#fbfbff', c2: '#e04a4a', c3: '#2a2830', c4: '#3a3a46', shoe: '#2a2830' }, bust: 'chef', hat: 'toque', portraitDy: 4, fit: fit({ topLen: 'thigh', sleeve: 'long', bottom: 'pants' }, 'chef') },
      camping: { name: '캠핑 플란넬', cols: { c1: '#c8413f', c2: '#f3e6cf', c3: '#2a2830', c4: '#6b6a4a', shoe: '#5a3a2a', acc: '#d9a53a' }, bust: 'flannel', hat: 'beanie', fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'pants' }) },
      stage: { name: '무대 의상', cols: { c1: '#2b2738', c2: '#e86a2c', c3: '#ffd34d', c4: '#e86a2c', leg: '#2b2738', shoe: '#2b2738' }, bust: 'stage', hat: 'bandana', bandCol: 'c3', fit: fit({ topLen: 'hip', sleeve: 'long', bottom: 'skirt', legs: 'socks' }, 'stage') }
    }
  };

  A.cast = { dodam, seha, somi, chaei, baro };
  A.CAST_IDS = ['dodam', 'seha', 'somi', 'chaei', 'baro'];
})();

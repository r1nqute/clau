'use strict';
// ON AIR! — 도트 엔진
// 벡터 도형을 고해상도로 찍은 뒤 다수결로 줄이고, 그룹별 선·그림자·하이라이트를 얹는다.
// 같은 엔진이 사용자가 불러온 그림을 도트로 바꾸는 데도 쓰인다.
(function () {
  const px = OA.px = {};

  // ---------- 색 ----------
  px.hex = function (h) {
    if (Array.isArray(h)) return h.slice(0, 3);
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  px.toHex = c => '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);
  px.css = (c, a) => a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  px.rgb2hsl = function (c) {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  };
  px.hsl2rgb = function (hsl) {
    let [h, s, l] = hsl;
    h = ((h % 360) + 360) % 360 / 360;
    s = OA.clamp(s, 0, 1); l = OA.clamp(l, 0, 1);
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  };
  function hueToward(h, target, amt) {
    const d = ((target - h + 540) % 360) - 180;
    if (Math.abs(d) <= amt) return target;
    return (h + Math.sign(d) * amt + 360) % 360;
  }
  px.mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  // 색상/채도/명도를 밀어서 새 색을 만든다 (커스텀 스킨용)
  px.shift = function (hex, dh, ds, dl) {
    const [h, s, l] = px.rgb2hsl(px.hex(hex));
    return px.toHex(px.hsl2rgb([h + (dh || 0), s + (ds || 0), l + (dl || 0)]));
  };

  // 색 하나로 일곱 단계 램프를 만든다. -3(선) ~ +3(반짝).
  // 어두워질수록 차가운 쪽으로, 밝아질수록 따뜻한 쪽으로 색상을 민다.
  px.ramp = function (base, o) {
    o = o || {};
    const [h, s, l] = px.rgb2hsl(px.hex(base));
    const cool = o.cool !== undefined ? o.cool : 250, warm = o.warm !== undefined ? o.warm : 55;
    const out = [];
    const dark = o.dark || [0.84, 0.66, 0.42];
    for (let k = -3; k <= 3; k++) {
      let hh = h, ss = s, ll = l;
      if (k < 0) {
        const t = -k;
        hh = hueToward(h, cool, t * (o.hs !== undefined ? o.hs : 7));
        ss = Math.min(1, s + t * (o.ds !== undefined ? o.ds : 0.07) + (s < 0.12 ? 0.08 * t : 0));
        ll = l * dark[t - 1];
        if (k === -3) ll = Math.min(ll, o.lineL !== undefined ? o.lineL : 0.3);
      } else if (k > 0) {
        hh = hueToward(h, warm, k * (o.hw !== undefined ? o.hw : 5));
        ss = Math.max(0, s - k * 0.05);
        ll = l + (1 - l) * [0.3, 0.56, 0.82][k - 1];
      }
      out.push(px.hsl2rgb([hh, ss, ll]));
    }
    return out;
  };

  // ---------- 경로 ----------
  // 2x3 변환: [a b c d e f] → x' = a*x + c*y + e, y' = b*x + d*y + f
  px.xf = function (tx, ty, sx, sy, rot) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    return { a: c * sx, b: s * sx, c: -s * sy, d: c * sy, e: tx, f: ty };
  };
  px.xfMul = function (m, n) { // m 다음에 n 을 적용하지 않고, n(로컬) → m(바깥)
    return {
      a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b,
      c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
      e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f
    };
  };
  px.xfPt = (m, x, y) => m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : [x, y];

  class Path {
    constructor(xf) { this.polys = []; this.cur = null; this.xf = xf || null; }
    _p(x, y) { return px.xfPt(this.xf, x, y); }
    m(x, y) { this.cur = [this._p(x, y)]; this.polys.push(this.cur); return this; }
    l(x, y) { this.cur.push(this._p(x, y)); return this; }
    q(cx, cy, x, y) {
      const p0 = this.cur[this.cur.length - 1], c = this._p(cx, cy), p = this._p(x, y);
      const n = OA.clamp(Math.ceil((Math.hypot(c[0] - p0[0], c[1] - p0[1]) + Math.hypot(p[0] - c[0], p[1] - c[1])) / 0.7), 3, 40);
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        this.cur.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p[1]]);
      }
      return this;
    }
    c(ax, ay, bx, by, x, y) {
      const p0 = this.cur[this.cur.length - 1], a = this._p(ax, ay), b = this._p(bx, by), p = this._p(x, y);
      const len = Math.hypot(a[0] - p0[0], a[1] - p0[1]) + Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(p[0] - b[0], p[1] - b[1]);
      const n = OA.clamp(Math.ceil(len / 0.7), 4, 48);
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        this.cur.push([
          u * u * u * p0[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * p[0],
          u * u * u * p0[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * p[1]
        ]);
      }
      return this;
    }
    // 점들을 지나는 부드러운 곡선 (Catmull-Rom)
    spline(pts, closed) {
      const n = pts.length;
      if (!this.cur) this.m(pts[0][0], pts[0][1]); else this.l(pts[0][0], pts[0][1]);
      const get = i => closed ? pts[(i + n) % n] : pts[OA.clamp(i, 0, n - 1)];
      const last = closed ? n : n - 1;
      for (let i = 0; i < last; i++) {
        const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
        this.c(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
      return this;
    }
    ell(cx, cy, rx, ry, rot) {
      const pts = [];
      const n = OA.clamp(Math.ceil((rx + ry) * (this.xf ? Math.hypot(this.xf.a, this.xf.b) : 1) * 1.6), 12, 72);
      const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        pts.push(this._p(cx + x * c - y * s, cy + x * s + y * c));
      }
      this.polys.push(pts); this.cur = pts;
      return this;
    }
    rect(x, y, w, h) { return this.m(x, y).l(x + w, y).l(x + w, y + h).l(x, y + h); }
    hole() { if (this.cur) this.cur.hole = true; return this; }
    poly(pts) { this.cur = pts.map(p => this._p(p[0], p[1])); this.polys.push(this.cur); return this; }
    // 두 원을 잇는 캡슐 (팔다리)
    capsule(x1, y1, x2, y2, r1, r2) {
      if (r2 === undefined) r2 = r1;
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.001;
      const a = Math.atan2(dy, dx);
      const d = Math.asin(OA.clamp((r1 - r2) / L, -1, 1));
      const pts = [];
      const n = 14;
      for (let i = 0; i <= n; i++) { const t = a + Math.PI / 2 + d + i / n * (Math.PI - 2 * d); pts.push([x1 + Math.cos(t) * r1, y1 + Math.sin(t) * r1]); }
      for (let i = 0; i <= n; i++) { const t = a - Math.PI / 2 + d + i / n * (Math.PI + 2 * d); pts.push([x2 + Math.cos(t) * r2, y2 + Math.sin(t) * r2]); }
      return this.poly(pts);
    }
  }
  px.Path = Path;
  px.P = xf => new Path(xf);

  // ---------- 빌더 ----------
  class Builder {
    constructor(w, h, ss) {
      this.w = w; this.h = h; this.ss = ss || 4;
      this.W = w * this.ss; this.H = h * this.ss;
      this.hi = new Uint16Array(this.W * this.H);
      this.mats = [null]; this.matKey = {};
      this.matGroup = [0];
      this.groups = [null]; this.gKey = {};
      this.ramps = {};
      this.f = null;
    }
    ramp(name, c, o) { this.ramps[name] = (Array.isArray(c) && Array.isArray(c[0])) ? c : px.ramp(c, o); return this; }
    group(name, z, o) {
      if (this.gKey[name]) { const g = this.groups[this.gKey[name]]; g.z = z; Object.assign(g, o || {}); return this; }
      this.groups.push(Object.assign({ name, z, inner: true }, o || {}));
      this.gKey[name] = this.groups.length - 1;
      return this;
    }
    gid(name) { if (!this.gKey[name]) this.group(name, this.groups.length); return this.gKey[name]; }
    // 재료 = 램프 + 단계 + 그룹. 'hair:0@hairF' 처럼 문자열로도 받는다.
    mat(ramp, lvl, group) {
      if (typeof ramp === 'number') return ramp;
      if (lvl === undefined && ramp.indexOf('@') >= 0) {
        const at = ramp.split('@'); const rl = at[0].split(':');
        ramp = rl[0]; lvl = rl[1] ? +rl[1] : 0; group = at[1];
      }
      const key = ramp + '|' + lvl + '|' + group;
      let id = this.matKey[key];
      if (id === undefined) {
        this.mats.push({ ramp, lvl: lvl || 0, group });
        id = this.mats.length - 1;
        this.matKey[key] = id;
        this.matGroup[id] = this.gid(group);
      }
      return id;
    }
    _gset(list) {
      if (!list) return null;
      if (!Array.isArray(list)) list = [list];
      const set = new Uint8Array(this.groups.length + 32);
      for (const n of list) if (this.gKey[n]) set[this.gKey[n]] = 1;
      return set;
    }
    // 고해상도 칠하기 (nonzero winding)
    fill(path, mat, o) {
      o = o || {};
      const m = this.mat(mat);
      const ss = this.ss, W = this.W, H = this.H, hi = this.hi, mg = this.matGroup;
      const clip = this._gset(o.clip), not = this._gset(o.not);
      const under = !!o.under, erase = !!o.erase;
      const edges = [];
      let ymin = Infinity, ymax = -Infinity;
      for (const poly of path.polys) {
        const n = poly.length;
        // 방향을 맞춰서 겹친 도형이 서로 지워지지 않게 한다 (구멍은 반대로)
        let area = 0;
        for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
        const sgn = (area >= 0 ? 1 : -1) * (poly.hole ? -1 : 1);
        for (let i = 0; i < n; i++) {
          const a = poly[i], b = poly[(i + 1) % n];
          const x0 = a[0] * ss, y0 = a[1] * ss, x1 = b[0] * ss, y1 = b[1] * ss;
          if (y0 === y1) continue;
          edges.push(y0 < y1 ? [x0, y0, x1, y1, sgn] : [x1, y1, x0, y0, -sgn]);
          ymin = Math.min(ymin, y0, y1); ymax = Math.max(ymax, y0, y1);
        }
      }
      if (!edges.length) return this;
      const ya = Math.max(0, Math.floor(ymin)), yb = Math.min(H - 1, Math.ceil(ymax));
      const xs = [];
      for (let y = ya; y <= yb; y++) {
        const yc = y + 0.5;
        xs.length = 0;
        for (const e of edges) {
          if (yc < e[1] || yc >= e[3]) continue;
          xs.push([e[0] + (yc - e[1]) / (e[3] - e[1]) * (e[2] - e[0]), e[4]]);
        }
        if (xs.length < 2) continue;
        xs.sort((p, q) => p[0] - q[0]);
        let wind = 0;
        for (let k = 0; k < xs.length - 1; k++) {
          wind += xs[k][1];
          if (wind === 0) continue;
          const xa = Math.max(0, Math.ceil(xs[k][0] - 0.5)), xb = Math.min(W - 1, Math.floor(xs[k + 1][0] - 0.5));
          const row = y * W;
          for (let x = xa; x <= xb; x++) {
            const i = row + x, cur = hi[i];
            if (under && cur) continue;
            if (clip && (!cur || !clip[mg[cur]])) continue;
            if (not && cur && not[mg[cur]]) continue;
            hi[i] = erase ? 0 : m;
          }
        }
      }
      return this;
    }
    // 고해상도 단계에서 쓰는 가는 선과 점 (resolve 전)
    line(x0, y0, x1, y1, mat, w) { return this.fill(px.P().capsule(x0, y0, x1, y1, (w || 1) / 2), mat); }
    dot(x, y, mat, o) { return this.fill(px.P().rect(Math.floor(x), Math.floor(y), 1, 1), mat, o); }
    // 글자 격자를 고해상도 단계에서 점으로 찍는다 (resolve 전)
    dots(rows, x0, y0, map, o) {
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
        const m = map[rows[r][c]];
        if (m) this.dot(Math.round(x0) + c, Math.round(y0) + r, m, o);
      }
      return this;
    }
    // 다 그린 뒤 덧칠하는 한 칸 선 (resolve 후, 색만 얹는다)
    oline(x0, y0, x1, y1, spec) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        if (x0 >= 0 && y0 >= 0 && x0 < this.w && y0 < this.h) { const i = y0 * this.w + x0; this.ov[i] = this.color(spec, i); }
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
      return this;
    }
    // 다수결로 최종 해상도로 줄인다
    resolve() {
      const { w, h, ss, W, hi } = this, N = ss * ss;
      const f = this.f = new Uint16Array(w * h);
      this.dl = new Int8Array(w * h);
      this.ln = new Uint8Array(w * h);
      this.ov = new Int32Array(w * h).fill(-1);
      this.outer = new Uint16Array(w * h);
      const ids = new Uint16Array(N), cnt = new Uint16Array(N);
      const gz = this.groups.map(g => g ? g.z : -1);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let k = 0, empty = 0;
        for (let sy = 0; sy < ss; sy++) {
          const row = (y * ss + sy) * W + x * ss;
          for (let sx = 0; sx < ss; sx++) {
            const v = hi[row + sx];
            if (!v) { empty++; continue; }
            let j = 0;
            while (j < k && ids[j] !== v) j++;
            if (j === k) { ids[k] = v; cnt[k] = 0; k++; }
            cnt[j]++;
          }
        }
        if (empty * 2 > N || k === 0) continue;
        let best = 0;
        for (let j = 1; j < k; j++) {
          if (cnt[j] > cnt[best] || (cnt[j] === cnt[best] && gz[this.matGroup[ids[j]]] > gz[this.matGroup[ids[best]]])) best = j;
        }
        f[y * w + x] = ids[best];
      }
      if (this._post) { const fns = this._post; this._post = null; for (const fn of fns) fn(); }
      return this;
    }
    // resolve 직후에 할 일 (무늬 음영처럼 최종 해상도에서 해야 하는 것)
    post(fn) { (this._post || (this._post = [])).push(fn); return this; }
    // ----- 최종 해상도 작업 -----
    gAt(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; const m = this.f[y * this.w + x]; return m ? this.matGroup[m] : 0; }
    fset(x, y, mat) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
      this.f[y * this.w + x] = mat ? this.mat(mat) : 0;
      return this;
    }
    // 최종 해상도에서 한 칸 굵기 선
    fline(x0, y0, x1, y1, mat, o) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const m = mat ? this.mat(mat) : 0, clip = o && this._gset(o.clip);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        if (x0 >= 0 && y0 >= 0 && x0 < this.w && y0 < this.h) {
          const i = y0 * this.w + x0;
          if (!clip || (this.f[i] && clip[this.matGroup[this.f[i]]])) this.f[i] = m;
        }
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
      return this;
    }
    // 그룹 마스크
    mask(groups) {
      const set = this._gset(groups), f = this.f, out = new Uint8Array(f.length);
      for (let i = 0; i < f.length; i++) if (f[i] && set[this.matGroup[f[i]]]) out[i] = 1;
      return out;
    }
    // from 그룹이 (dx,dy)만큼 떨어진 곳에 드리우는 그림자
    castShadow(from, onto, dx, dy, d) {
      const fm = this.mask(from), om = this.mask(onto), { w, h } = this;
      const hit = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!om[i] || fm[i]) continue;
        for (let s = 1; s <= Math.max(Math.abs(dx), Math.abs(dy)); s++) {
          const sx = x - Math.round(dx * s / Math.max(Math.abs(dx), Math.abs(dy))), sy = y - Math.round(dy * s / Math.max(Math.abs(dx), Math.abs(dy)));
          if (sx >= 0 && sy >= 0 && sx < w && sy < h && fm[sy * w + sx]) { hit[i] = 1; break; }
        }
      }
      for (let i = 0; i < hit.length; i++) if (hit[i]) this.dl[i] += (d || -1);
      return this;
    }
    // 그룹 가장자리 음영: (dx,dy) 쪽 이웃이 그룹 밖이면 어둡게(또는 밝게)
    edge(groups, dx, dy, d, depth) {
      const m = this.mask(groups), { w, h } = this, hit = [];
      depth = depth || 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!m[i]) continue;
        for (let s = 1; s <= depth; s++) {
          const nx = x + dx * s, ny = y + dy * s;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !m[ny * w + nx]) { hit.push(i); break; }
        }
      }
      for (const i of hit) this.dl[i] += d;
      return this;
    }
    // 임의 조건으로 단계 밀기
    shade(groups, fn, d) {
      const m = this.mask(groups), { w } = this;
      for (let i = 0; i < m.length; i++) if (m[i] && fn(i % w, (i / w) | 0)) this.dl[i] += d;
      return this;
    }
    // 머리카락 윤기 띠: 중심(cx,cy)에서 r1~r2 사이, 각도 a0~a1 (도)
    shine(groups, cx, cy, r1, r2, a0, a1, d, gap) {
      gap = gap || 0;
      return this.shade(groups, (x, y) => {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const r = Math.hypot(dx, dy);
        const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        const jag = ((x * 7 + y * 3) % 3 === 0) ? 0.8 : 0;
        if (r < r1 - jag || r > r2 + jag) return false;
        let inA = a0 <= a1 ? (a >= a0 && a <= a1) : (a >= a0 || a <= a1);
        if (!inA) return false;
        if (gap && (x % gap === 0)) return false;
        return true;
      }, d);
    }
    // 외곽선과 그룹 사이 선
    outline(o) {
      o = o || {};
      const { w, h, f } = this, mg = this.matGroup, G = this.groups;
      const outer = !!o.outer, inner = o.inner !== false, sel = o.selOut !== false;
      const N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
      const ln = this.ln;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, m = f[i];
        if (!m) continue;
        const g = G[mg[m]];
        if (g.noLine) continue;
        let edge = 0, innerHit = false;
        for (let k = 0; k < 4; k++) {
          const nx = x + N4[k][0], ny = y + N4[k][1];
          const inb = nx >= 0 && ny >= 0 && nx < w && ny < h;
          const q = inb ? f[ny * w + nx] : 0;
          if (!q) {
            if (outer) { if (inb && !this.outer[ny * w + nx]) this.outer[ny * w + nx] = m; }
            else if (!edge || k > 1) edge = (sel && k <= 1) ? 2 : 1;
          } else if (inner && g.inner) {
            const gq = G[mg[q]];
            if (gq !== g && gq.z < g.z && !(g.soft && g.soft.indexOf(gq.name) >= 0)) innerHit = true;
          }
        }
        if (edge) ln[i] = edge;
        else if (innerHit) ln[i] = 3;
      }
      return this;
    }
    // 글자 격자 도장. map: 글자 → 'ramp:lvl' | '#hex' | null(지움)
    stamp(rows, x0, y0, map, o) {
      o = o || {};
      const flip = !!o.flip, hh = rows.length;
      for (let r = 0; r < hh; r++) {
        const row = rows[r], ww = row.length;
        for (let c = 0; c < ww; c++) {
          const ch = row[c];
          if (ch === '.' || ch === ' ') continue;
          const x = x0 + (flip ? ww - 1 - c : c), y = y0 + r;
          if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
          const i = y * this.w + x;
          if (o.onlyOn && !(this.f[i] && this.mask(o.onlyOn)[i])) continue;
          const spec = map[ch];
          if (spec === undefined) continue;
          this.ov[i] = this.color(spec, i);
        }
      }
      return this;
    }
    // 색 해석: '#hex' | 'ramp:lvl' | '=lvl'(그 자리 재료의 램프) | null
    color(spec, i) {
      if (spec === null) return -2;
      if (typeof spec === 'number') return spec;
      if (spec[0] === '#') { const c = px.hex(spec); return (c[0] << 16) | (c[1] << 8) | c[2]; }
      let ramp, lvl;
      if (spec[0] === '=') {
        const m = this.f[i] ? this.mats[this.f[i]] : null;
        if (!m) return -1;
        ramp = m.ramp; lvl = m.lvl + (+spec.slice(1));
      } else { const p = spec.split(':'); ramp = p[0]; lvl = p[1] ? +p[1] : 0; }
      const R = this.ramps[ramp];
      if (!R) return -1;
      const c = R[OA.clamp(lvl, -3, 3) + 3];
      return (c[0] << 16) | (c[1] << 8) | c[2];
    }
    pxColor(i) {
      const ov = this.ov[i];
      if (ov >= 0) return ov;
      if (ov === -2) return -1;
      const m = this.f[i];
      if (!m) {
        const om = this.outer[i];
        if (!om) return -1;
        const R = this.ramps[this.mats[om].ramp];
        const c = R[0];
        return (c[0] << 16) | (c[1] << 8) | c[2];
      }
      const mt = this.mats[m], R = this.ramps[mt.ramp];
      if (!R) return 0xff00ff;
      let lvl = mt.lvl + this.dl[i];
      const l = this.ln[i];
      if (l === 1) lvl = -3;
      else if (l === 2) lvl = -2 - (mt.lvl + this.dl[i] < 0 ? 1 : 0);
      else if (l === 3) lvl = Math.min(lvl, 0) - 2;
      const c = R[OA.clamp(lvl, -3, 3) + 3];
      return (c[0] << 16) | (c[1] << 8) | c[2];
    }
    toCanvas() {
      const cv = px.canvas(this.w, this.h), cx = cv.getContext('2d');
      const img = cx.createImageData(this.w, this.h), d = img.data;
      for (let i = 0; i < this.w * this.h; i++) {
        const c = this.pxColor(i);
        if (c < 0) continue;
        d[i * 4] = (c >> 16) & 255; d[i * 4 + 1] = (c >> 8) & 255; d[i * 4 + 2] = c & 255; d[i * 4 + 3] = 255;
      }
      cx.putImageData(img, 0, 0);
      return cv;
    }
  }
  px.Builder = Builder;

  // ---------- 캔버스 도구 ----------
  px.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
    return c;
  };
  px.flip = function (src) {
    const c = px.canvas(src.width, src.height), x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
    return c;
  };
  // 모양만 남기고 한 색으로 (맞았을 때 번쩍)
  px.solid = function (src, color) {
    const c = px.canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  };
  px.scaleUp = function (src, k) {
    const c = px.canvas(src.width * k, src.height * k), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };
  // 바깥 테두리 한 겹
  px.outlined = function (src, color) {
    const c = px.canvas(src.width + 2, src.height + 2), x = c.getContext('2d');
    const s = px.solid(src, color);
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(s, dx, dy);
    x.drawImage(src, 1, 1);
    return c;
  };

  // 같은 키는 한 번만 그린다
  const cache = new Map();
  px.cached = function (key, fn) {
    let v = cache.get(key);
    if (!v) { v = fn(); cache.set(key, v); }
    return v;
  };
  px.uncache = function (prefix) { for (const k of Array.from(cache.keys())) if (k.startsWith(prefix)) cache.delete(k); };

  // ---------- 그림 → 도트 변환기 ----------
  // 사용자가 직접 불러온 이미지에만 쓴다. 줄이고, 색을 k개로 모으고, 디더링과 테두리를 얹는다.
  px.pixelize = function (img, o) {
    o = Object.assign({ size: 64, colors: 12, dither: 'none', outline: true, contrast: 1.1, sat: 1.15, clean: true, bg: 'keep' }, o || {});
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const sc = o.size / Math.max(iw, ih);
    const w = Math.max(4, Math.round(iw * sc)), h = Math.max(4, Math.round(ih * sc));
    // 반씩 줄여 가며 평균 내기
    let src = img, cw = iw, ch = ih;
    while (cw / 2 > w * 1.5) {
      const t = px.canvas(Math.round(cw / 2), Math.round(ch / 2)), tx = t.getContext('2d');
      tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high';
      tx.drawImage(src, 0, 0, t.width, t.height);
      src = t; cw = t.width; ch = t.height;
    }
    const sm = px.canvas(w, h), sx = sm.getContext('2d');
    sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
    sx.drawImage(src, 0, 0, w, h);
    const id = sx.getImageData(0, 0, w, h), d = id.data;
    // 대비·채도
    const pts = [];
    for (let i = 0; i < w * h; i++) {
      let r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const a = d[i * 4 + 3];
      if (a < 128) { d[i * 4 + 3] = 0; continue; }
      d[i * 4 + 3] = 255;
      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * o.sat; g = avg + (g - avg) * o.sat; b = avg + (b - avg) * o.sat;
      r = (r - 128) * o.contrast + 128; g = (g - 128) * o.contrast + 128; b = (b - 128) * o.contrast + 128;
      d[i * 4] = OA.clamp(r, 0, 255); d[i * 4 + 1] = OA.clamp(g, 0, 255); d[i * 4 + 2] = OA.clamp(b, 0, 255);
      pts.push(i);
    }
    // k-means (k-means++ 시작점, 고정 시드)
    const R = OA.rng(12345), K = Math.max(2, Math.min(o.colors, pts.length));
    const cent = [];
    if (pts.length) {
      const p0 = pts[Math.floor(R() * pts.length)];
      cent.push([d[p0 * 4], d[p0 * 4 + 1], d[p0 * 4 + 2]]);
      const dist = new Float64Array(pts.length).fill(Infinity);
      while (cent.length < K) {
        const c = cent[cent.length - 1];
        let sum = 0;
        for (let j = 0; j < pts.length; j++) {
          const i = pts[j];
          const dd = (d[i * 4] - c[0]) ** 2 + (d[i * 4 + 1] - c[1]) ** 2 + (d[i * 4 + 2] - c[2]) ** 2;
          if (dd < dist[j]) dist[j] = dd;
          sum += dist[j];
        }
        if (sum === 0) break;
        let r = R() * sum, j = 0;
        while (j < pts.length - 1 && (r -= dist[j]) > 0) j++;
        const i = pts[j];
        cent.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
      }
      const asg = new Uint16Array(pts.length);
      for (let it = 0; it < 10; it++) {
        const acc = cent.map(() => [0, 0, 0, 0]);
        for (let j = 0; j < pts.length; j++) {
          const i = pts[j];
          let best = 0, bd = Infinity;
          for (let k = 0; k < cent.length; k++) {
            const c = cent[k];
            const dd = (d[i * 4] - c[0]) ** 2 * 0.3 + (d[i * 4 + 1] - c[1]) ** 2 * 0.59 + (d[i * 4 + 2] - c[2]) ** 2 * 0.11;
            if (dd < bd) { bd = dd; best = k; }
          }
          asg[j] = best;
          const a = acc[best]; a[0] += d[i * 4]; a[1] += d[i * 4 + 1]; a[2] += d[i * 4 + 2]; a[3]++;
        }
        for (let k = 0; k < cent.length; k++) if (acc[k][3]) cent[k] = [acc[k][0] / acc[k][3], acc[k][1] / acc[k][3], acc[k][2] / acc[k][3]];
      }
    }
    const pal = cent.map(c => c.map(v => Math.round(v)));
    const near = (r, g, b) => {
      let best = 0, bd = Infinity;
      for (let k = 0; k < pal.length; k++) {
        const c = pal[k];
        const dd = (r - c[0]) ** 2 * 0.3 + (g - c[1]) ** 2 * 0.59 + (b - c[2]) ** 2 * 0.11;
        if (dd < bd) { bd = dd; best = k; }
      }
      return best;
    };
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const err = o.dither === 'fs' ? new Float32Array(w * h * 3) : null;
    const idx = new Int16Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (d[i * 4 + 3] === 0 || !pal.length) continue;
      let r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      if (o.dither === 'bayer') {
        const t = (bayer[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 48;
        r += t; g += t; b += t;
      } else if (err) { r += err[i * 3]; g += err[i * 3 + 1]; b += err[i * 3 + 2]; }
      const k = near(r, g, b);
      idx[i] = k;
      if (err) {
        const c = pal[k], er = r - c[0], eg = g - c[1], eb = b - c[2];
        const put = (xx, yy, f) => { if (xx < 0 || yy < 0 || xx >= w || yy >= h) return; const j = yy * w + xx; err[j * 3] += er * f; err[j * 3 + 1] += eg * f; err[j * 3 + 2] += eb * f; };
        put(x + 1, y, 7 / 16 * 0.8); put(x - 1, y + 1, 3 / 16 * 0.8); put(x, y + 1, 5 / 16 * 0.8); put(x + 1, y + 1, 1 / 16 * 0.8);
      }
    }
    // 외톨이 점 정리
    if (o.clean) {
      const copy = idx.slice();
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, v = copy[i];
        if (v < 0) continue;
        const nb = [copy[i - 1], copy[i + 1], copy[i - w], copy[i + w]];
        if (nb.every(n => n !== v) && nb[0] === nb[1] && nb[0] === nb[2] && nb[0] >= 0) idx[i] = nb[0];
      }
    }
    const pad = o.outline ? 1 : 0;
    const out = px.canvas(w + pad * 2, h + pad * 2), ox = out.getContext('2d');
    const od = ox.createImageData(out.width, out.height), dd = od.data;
    let darkest = [20, 16, 28];
    if (pal.length) { const s = pal.slice().sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]))[0]; darkest = px.mix(s, [12, 8, 20], 0.55); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = idx[y * w + x];
      if (k < 0) continue;
      const j = ((y + pad) * out.width + x + pad) * 4, c = pal[k];
      dd[j] = c[0]; dd[j + 1] = c[1]; dd[j + 2] = c[2]; dd[j + 3] = 255;
    }
    if (o.outline) {
      const W2 = out.width, H2 = out.height, a = new Uint8Array(W2 * H2);
      for (let i = 0; i < W2 * H2; i++) a[i] = dd[i * 4 + 3];
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
        const i = y * W2 + x;
        if (a[i]) continue;
        const on = (xx, yy) => xx >= 0 && yy >= 0 && xx < W2 && yy < H2 && a[yy * W2 + xx];
        if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) {
          dd[i * 4] = darkest[0]; dd[i * 4 + 1] = darkest[1]; dd[i * 4 + 2] = darkest[2]; dd[i * 4 + 3] = 255;
        }
      }
    }
    ox.putImageData(od, 0, 0);
    out.palette = pal;
    return out;
  };

  // ---------- ZIP (압축 없이 묶기) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  px.zip = function (files) {
    const enc = new TextEncoder(), parts = [], central = [];
    let off = 0;
    const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const head = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      parts.push(head, name, data);
      central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += head.length + name.length + data.length;
    }
    let csize = 0; for (const c of central) csize += c.length;
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(csize), ...u32(off), ...u16(0)]);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  };
  px.pngBytes = function (canvas) {
    return new Promise(res => canvas.toBlob(b => b.arrayBuffer().then(a => res(new Uint8Array(a))), 'image/png'));
  };
  px.download = function (blobOrCanvas, name) {
    const go = blob => {
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    };
    if (blobOrCanvas instanceof Blob) go(blobOrCanvas);
    else blobOrCanvas.toBlob(go, 'image/png');
  };
})();

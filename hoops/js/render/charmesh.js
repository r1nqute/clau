// 선수의 그림용 메시: 뼈로 움직이는 부위 + 옷(시뮬레이션 정점) + 표정
import * as T from '../../lib/three.js';
export const MORPHS = ['blink', 'jaw', 'smile', 'browDown', 'browUp', 'sneer', 'stretch', 'frown', 'press', 'squint', 'wide', 'puff'];
export const SKIN_GLSL = `
uniform highp sampler2D uBones; uniform vec3 uLo, uHi; in uvec4 si; in vec4 sw;
void skinRows(out vec4 a, out vec4 b, out vec4 c) { a = b = c = vec4(0.); for (int i = 0; i < 4; i++) { float w = sw[i]; if (w > 0.) { int k = int(si[i]) * 3; a += w * texelFetch(uBones, ivec2(k, 0), 0); b += w * texelFetch(uBones, ivec2(k + 1, 0), 0); c += w * texelFetch(uBones, ivec2(k + 2, 0), 0); } } }`;
export class CharMesh {
  constructor(pk, rig) {
    this.pk = pk; this.rig = rig; const a = pk.a, m = this.meta = pk.meta, inf = pk.info; this.group = new T.Group(); this.parts = {}; const n = rig.n; this.boneTex = new T.DataTexture(rig.skin, n * 3, 1, T.RGBAFormat, T.FloatType); this.boneTex.needsUpdate = true;
    for (const p of ['body', 'head', 'lash', 'teeth', 'tongue', 'shoe']) {
      const g = new T.BufferGeometry(), e = inf[p + '.p'], dyn = p === 'head' || p === 'lash' || p === 'teeth' || p === 'tongue'; if (dyn) { const f = pk.f32(p + '.p'); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.attributes.position.setUsage(T.DynamicDrawUsage); g.userData.base = f.slice(); } else { g.setAttribute('position', new T.BufferAttribute(a[p + '.p'], 3, true)); }
      g.userData.lo = dyn ? [0, 0, 0] : e.lo; g.userData.hi = dyn ? [1, 1, 1] : e.hi; g.setAttribute('normal', new T.BufferAttribute(a[p + '.n'], 4, true)); g.setAttribute('uv', new T.BufferAttribute(a[p + '.uv'], 2, true)); const si = new T.BufferAttribute(a[p + '.si'], 4); si.gpuType = T.IntType; g.setAttribute('si', si); g.setAttribute('sw', new T.BufferAttribute(a[p + '.sw'], 4, true)); g.setIndex(new T.BufferAttribute(a[p + '.i'], 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1e3); this.parts[p] = g;
      if (p === 'body') {   // 몸통 메시에 섞인 머리 안쪽 면(눈구멍)은 맨 뒤로 모아 1인칭에서 빼고 그린다
        const hb = new Set(), H = rig.ix.head; for (let b = 0; b < n; b++) { let q = b; while (q >= 0 && q !== H) q = rig.par[q]; if (q === H) hb.add(b); } const I = g.index.array, S = si.array, W = g.attributes.sw.array, on = v => { let w = 0; for (let k = 0; k < 4; k++) if (hb.has(S[v * 4 + k])) w += W[v * 4 + k]; return w > 127; }, A = [], B = []; for (let t = 0; t < I.length; t += 3) (on(I[t]) && on(I[t + 1]) && on(I[t + 2]) ? B : A).push(I[t], I[t + 1], I[t + 2]); I.set(A); I.set(B, A.length); g.userData.nBody = A.length;
      }
    }
    // 머리 정점 -> 원본 정점 번호로 표정 변위를 찾는다
    const vi = a['head.vi'], map = new Map(); vi.forEach((v, i) => { let l = map.get(v); if (!l) map.set(v, l = []); l.push(i); }); this.morph = {}; for (const q of MORPHS) { const id = a['m.' + q + '.i'], d = pk.f32('m.' + q + '.d'), I = [], D = []; id.forEach((v, k) => { for (const r of map.get(v) || []) { I.push(r); D.push(d[k * 3], d[k * 3 + 1], d[k * 3 + 2]); } }); this.morph[q] = { i: Uint16Array.from(I), d: Float32Array.from(D) }; } this.lashD = pk.f32('lash.blink'); this.w = Object.fromEntries(MORPHS.map(k => [k, 0])); this.w0 = null;
    // 옷
    this.cloth = {}; for (const k of 'js') { const p = 'c' + k, x = pk.f32(p + '.x'), g = new T.BufferGeometry(), gid = a[p + '.g'], nv = gid.length, P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3); g.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(a[p + '.uv'], 2, true)); g.setIndex(new T.BufferAttribute(a[p + '.i'], 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1e3); this.cloth[k] = { g, x0: x, n: x.length / 3, gid, idx: a[p + '.i'], si: a[p + '.si'], sw: a[p + '.sw'], n0: a[p + '.n'], P, N: Nn, X: new Float32Array(x.length), TN: new Float32Array(x.length), VN: new Float32Array(x.length) }; }
  }
  // 뼈 행렬로 옷의 목표 위치와 법선 계산
  clothTargets(k) {
    const c = this.cloth[k], S = this.rig.skin, { x0, si, sw, n0, X, TN } = c; for (let i = 0; i < c.n; i++) { let a = 0, b = 0, d = 0, e = 0, f = 0, g = 0, h = 0, l = 0, m = 0, t0 = 0, t1 = 0, t2 = 0; for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q] / 255; if (!w) continue; const o = si[i * 4 + q] * 12; a += w * S[o]; b += w * S[o + 1]; d += w * S[o + 2]; t0 += w * S[o + 3]; e += w * S[o + 4]; f += w * S[o + 5]; g += w * S[o + 6]; t1 += w * S[o + 7]; h += w * S[o + 8]; l += w * S[o + 9]; m += w * S[o + 10]; t2 += w * S[o + 11]; } const x = x0[i * 3], y = x0[i * 3 + 1], z = x0[i * 3 + 2], u = n0[i * 4] / 127, v = n0[i * 4 + 1] / 127, r = n0[i * 4 + 2] / 127; X[i * 3] = a * x + b * y + d * z + t0; X[i * 3 + 1] = e * x + f * y + g * z + t1; X[i * 3 + 2] = h * x + l * y + m * z + t2; TN[i * 3] = a * u + b * v + d * r; TN[i * 3 + 1] = e * u + f * v + g * r; TN[i * 3 + 2] = h * u + l * v + m * r; } return c;
  }
  // 시뮬레이션 정점 X를 그림 정점에 옮긴다
  clothWrite(k, X) {
    const c = this.cloth[k], { gid, idx, P, N, VN } = c; VN.fill(0); for (let t = 0; t < idx.length; t += 3) { const a = gid[idx[t]] * 3, b = gid[idx[t + 1]] * 3, d = gid[idx[t + 2]] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[d] - X[a], vy = X[d + 1] - X[a + 1], vz = X[d + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, b, d]) { VN[q] += nx; VN[q + 1] += ny; VN[q + 2] += nz; } }
    for (let i = 0; i < c.n; i++) { const l = 1 / (Math.hypot(VN[i * 3], VN[i * 3 + 1], VN[i * 3 + 2]) || 1); VN[i * 3] *= l; VN[i * 3 + 1] *= l; VN[i * 3 + 2] *= l; } for (let i = 0; i < gid.length; i++) { const g = gid[i] * 3, o = i * 3; P[o] = X[g]; P[o + 1] = X[g + 1]; P[o + 2] = X[g + 2]; N[o] = VN[g]; N[o + 1] = VN[g + 1]; N[o + 2] = VN[g + 2]; } c.g.attributes.position.needsUpdate = true; c.g.attributes.normal.needsUpdate = true;
  }
  updateBones() { this.rig.matrices(); this.boneTex.needsUpdate = true; }
  updateFace() {
    const w = this.w, w0 = this.w0; let ch = !w0; if (w0) for (const k of MORPHS) if (Math.abs(w[k] - w0[k]) > .004) { ch = true; break; } if (!ch) return; const g = this.parts.head, p = g.attributes.position.array; p.set(g.userData.base); for (const k of MORPHS) { const s = w[k]; if (Math.abs(s) < .003) continue; const m = this.morph[k]; for (let i = 0; i < m.i.length; i++) { const o = m.i[i] * 3; p[o] += m.d[i * 3] * s; p[o + 1] += m.d[i * 3 + 1] * s; p[o + 2] += m.d[i * 3 + 2] * s; } } g.attributes.position.needsUpdate = true;
    const l = this.parts.lash, q = l.attributes.position.array; for (let i = 0; i < q.length; i++) q[i] = l.userData.base[i] + this.lashD[i] * w.blink; l.attributes.position.needsUpdate = true; this.w0 = { ...w };
  }
}

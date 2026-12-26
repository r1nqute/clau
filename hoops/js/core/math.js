// 벡터·사원수 계산. 사원수는 [x,y,z,w], 모두 배열+시작 위치로 다룬다.
export const PI = Math.PI, TAU = Math.PI * 2;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
export const hypot2 = (x, z) => Math.sqrt(x * x + z * z);
export const damp = (half, dt) => 1 - Math.pow(2, -dt / Math.max(half, 1e-5));       // 반감기 half로 다가가는 비율
export const approach = (x, t, s) => x < t ? Math.min(x + s, t) : Math.max(x - s, t);
export const angLerp = (a, b, t) => a + wrap(b - a) * t;
let seed = 12345;
export const srand = s => { seed = s >>> 0 || 1; };
export const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rand = (a, b) => a + (b - a) * rnd();
export const gauss = () => { let u = rnd() + 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

export function qmul(o, a, b, oi = 0, ai = 0, bi = 0) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx; o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; return o;
}
export function qinvmul(o, a, b, oi = 0, ai = 0, bi = 0) {      // a^-1 * b
  const ax = -a[ai], ay = -a[ai + 1], az = -a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx; o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; return o;
}
export function qmulinv(o, a, b, oi = 0, ai = 0, bi = 0) {      // a * b^-1
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = -b[bi], by = -b[bi + 1], bz = -b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx; o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; return o;
}
export function qrot(o, q, v, oi = 0, qi = 0, vi = 0) {
  const x = q[qi], y = q[qi + 1], z = q[qi + 2], w = q[qi + 3], vx = v[vi], vy = v[vi + 1], vz = v[vi + 2];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  o[oi] = vx + w * tx + y * tz - z * ty; o[oi + 1] = vy + w * ty + z * tx - x * tz; o[oi + 2] = vz + w * tz + x * ty - y * tx; return o;
}
export function qirot(o, q, v, oi = 0, qi = 0, vi = 0) {
  const x = -q[qi], y = -q[qi + 1], z = -q[qi + 2], w = q[qi + 3], vx = v[vi], vy = v[vi + 1], vz = v[vi + 2];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  o[oi] = vx + w * tx + y * tz - z * ty; o[oi + 1] = vy + w * ty + z * tx - x * tz; o[oi + 2] = vz + w * tz + x * ty - y * tx; return o;
}
export function qnorm(q, i = 0) { const l = 1 / (Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; return q; }
export function qnlerp(o, a, b, t, oi = 0, ai = 0, bi = 0) {
  const s = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3] < 0 ? -t : t, u = 1 - t;
  o[oi] = u * a[ai] + s * b[bi]; o[oi + 1] = u * a[ai + 1] + s * b[bi + 1]; o[oi + 2] = u * a[ai + 2] + s * b[bi + 2]; o[oi + 3] = u * a[ai + 3] + s * b[bi + 3]; return qnorm(o, oi);
}
export function qslerp(o, a, b, t, oi = 0, ai = 0, bi = 0) {
  let d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = 1; if (d < 0) { d = -d; s = -1; }
  if (d > .9995) return qnlerp(o, a, b, t, oi, ai, bi);
  const th = Math.acos(d), is = 1 / Math.sin(th), u = Math.sin((1 - t) * th) * is, v = Math.sin(t * th) * is * s;
  for (let k = 0; k < 4; k++) o[oi + k] = u * a[ai + k] + v * b[bi + k]; return qnorm(o, oi);
}
export function qpow(o, q, t, oi = 0, qi = 0) {                  // 단위회전에서 q까지의 t만큼
  let x = q[qi], y = q[qi + 1], z = q[qi + 2], w = q[qi + 3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = Math.sqrt(x * x + y * y + z * z); if (s < 1e-6) { o[oi] = x * t; o[oi + 1] = y * t; o[oi + 2] = z * t; o[oi + 3] = 1; return o; }
  const a = Math.atan2(s, w) * t, k = Math.sin(a) / s; o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = Math.cos(a); return o;
}
export function qaxis(o, x, y, z, a, oi = 0) { const s = Math.sin(a / 2); o[oi] = x * s; o[oi + 1] = y * s; o[oi + 2] = z * s; o[oi + 3] = Math.cos(a / 2); return o; }
export function qyaw(o, a, oi = 0) { o[oi] = 0; o[oi + 1] = Math.sin(a / 2); o[oi + 2] = 0; o[oi + 3] = Math.cos(a / 2); return o; }
export function qlog(o, q, oi = 0, qi = 0) {                     // 회전 벡터(라디안)
  let x = q[qi], y = q[qi + 1], z = q[qi + 2], w = q[qi + 3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = Math.sqrt(x * x + y * y + z * z), k = s < 1e-7 ? 2 : 2 * Math.atan2(s, w) / s; o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; return o;
}
export function qexp(o, v, oi = 0, vi = 0) {
  const x = v[vi], y = v[vi + 1], z = v[vi + 2], a = Math.sqrt(x * x + y * y + z * z), k = a < 1e-7 ? .5 : Math.sin(a / 2) / a; o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = Math.cos(a / 2); return o;
}
export function qarc(o, a, b) {                                  // 방향 a를 b로 돌리는 가장 짧은 회전 (길이 무관)
  const la = Math.hypot(a[0], a[1], a[2]) || 1, lb = Math.hypot(b[0], b[1], b[2]) || 1, d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb);
  if (d < -.99999) { o[0] = 0; o[1] = 0; o[2] = 1; o[3] = 0; return o; }
  o[0] = (a[1] * b[2] - a[2] * b[1]) / (la * lb); o[1] = (a[2] * b[0] - a[0] * b[2]) / (la * lb); o[2] = (a[0] * b[1] - a[1] * b[0]) / (la * lb); o[3] = 1 + d; return qnorm(o);
}
export function qtwistX(o, q, oi = 0, qi = 0) { const x = q[qi], w = q[qi + 3], n = Math.hypot(x, w); if (n < 1e-6) { o[oi] = o[oi + 1] = o[oi + 2] = 0; o[oi + 3] = 1; } else { o[oi] = x / n; o[oi + 1] = 0; o[oi + 2] = 0; o[oi + 3] = w / n; } return o; }
export function qtwistY(o, q, oi = 0, qi = 0) { const y = q[qi + 1], w = q[qi + 3], n = Math.hypot(y, w); if (n < 1e-6) { o[oi] = o[oi + 1] = o[oi + 2] = 0; o[oi + 3] = 1; } else { o[oi] = 0; o[oi + 1] = y / n; o[oi + 2] = 0; o[oi + 3] = w / n; } return o; }
export function qlook(o, fx, fy, fz, ux = 0, uy = 1, uz = 0) {   // z축이 f, y축이 되도록 u 쪽인 회전
  let l = 1 / (Math.hypot(fx, fy, fz) || 1); fx *= l; fy *= l; fz *= l; let rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx; l = Math.hypot(rx, ry, rz); if (l < 1e-6) { rx = 1; ry = 0; rz = 0; l = 1; } rx /= l; ry /= l; rz /= l;
  return qmat(o, rx, ry, rz, fy * rz - fz * ry, fz * rx - fx * rz, fx * ry - fy * rx, fx, fy, fz);
}
export function qmat(o, xx, xy, xz, yx, yy, yz, zx, zy, zz) {    // 세 축(열벡터)으로 만든 회전
  const t = xx + yy + zz; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (yz - zy) / s; o[1] = (zx - xz) / s; o[2] = (xy - yx) / s; }
  else if (xx > yy && xx > zz) { s = Math.sqrt(1 + xx - yy - zz) * 2; o[3] = (yz - zy) / s; o[0] = s / 4; o[1] = (yx + xy) / s; o[2] = (zx + xz) / s; }
  else if (yy > zz) { s = Math.sqrt(1 + yy - xx - zz) * 2; o[3] = (zx - xz) / s; o[0] = (yx + xy) / s; o[1] = s / 4; o[2] = (zy + yz) / s; }
  else { s = Math.sqrt(1 + zz - xx - yy) * 2; o[3] = (xy - yx) / s; o[0] = (zx + xz) / s; o[1] = (zy + yz) / s; o[2] = s / 4; }
  return qnorm(o);
}
export const vset = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; return o; };
export const vdist = (a, b, ai = 0, bi = 0) => Math.hypot(a[ai] - b[bi], a[ai + 1] - b[bi + 1], a[ai + 2] - b[bi + 2]);

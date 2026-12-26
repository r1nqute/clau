// PNG 안에 담긴 배열 묶음 읽기 (tools/pack.py가 만든다). 캔버스를 거치지 않으므로 값이 바뀌지 않는다.
const TYPES = { f4: Float32Array, u2: Uint16Array, i2: Int16Array, u1: Uint8Array, i1: Int8Array, u4: Uint32Array, i4: Int32Array, f2: Uint16Array };
export async function readPack(buf) {
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let p = 8, W = 0, H = 0; const parts = [];
  while (p < u.length) { const n = dv.getUint32(p), t = dv.getUint32(p + 4); if (t === 0x49484452) { W = dv.getUint32(p + 8); H = dv.getUint32(p + 12); } else if (t === 0x49444154) parts.push(u.subarray(p + 8, p + 8 + n)); else if (t === 0x49454E44) break; p += 12 + n; }
  const st = new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')), raw = new Uint8Array(await new Response(st).arrayBuffer()), d = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) d.set(raw.subarray(y * (W + 1) + 1, (y + 1) * (W + 1)), y * W);
  const hl = new DataView(d.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + hl))), base = 4 + hl, out = { meta: h.m, a: {}, info: h.a };
  for (const k in h.a) {
    const e = h.a[k], C = TYPES[e.t], w = C.BYTES_PER_ELEMENT, src = d.subarray(base + e.o, base + e.o + e.n * w); let b;
    if (e.p) { b = new Uint8Array(e.n * w); for (let q = 0; q < w; q++) { const o = q * e.n; for (let i = 0, j = q; i < e.n; i++, j += w) b[j] = src[o + i]; } } else b = src.slice();
    out.a[k] = new C(b.buffer, 0, e.n);
  }
  const half = x => { const s = x & 0x8000 ? -1 : 1, e = x >> 10 & 31, f = x & 1023; return e === 0 ? s * f * 2 ** -24 : e === 31 ? s * 65504 : s * (1 + f / 1024) * 2 ** (e - 15); };
  out.f32 = k => { const e = h.a[k], a = out.a[k]; if (e.t === 'f2') { const r = new Float32Array(a.length); for (let i = 0; i < a.length; i++) r[i] = half(a[i]); return r; } if (!e.lo) return Float32Array.from(a); const c = e.lo.length, m = e.t === 'u2' ? 65535 : 255, r = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const j = i % c; r[i] = e.lo[j] + (e.hi[j] - e.lo[j]) * a[i] / m; } return r; };
  return out;
}

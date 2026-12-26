"""이진 자료를 표준 PNG(회색조, 필터 0) 안에 담는다. 페이지 서버가 .bin을 공개 방문자에게 주지 않아서 쓰는 방식.
JS(js/core/pack.js)는 IDAT를 DecompressionStream으로 직접 풀므로 캔버스 색 변환의 영향을 받지 않는다."""
import zlib, struct, json, numpy as np
def png(path, data, W=4096):
    n = len(data); H = max(1, (n+W-1)//W); buf = data+b'\0'*(W*H-n); raw = b''.join(b'\0'+buf[i*W:(i+1)*W] for i in range(H)); c = zlib.compress(raw, 9)
    ch = lambda t, d: struct.pack('>I', len(d))+t+d+struct.pack('>I', zlib.crc32(t+d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 0, 0, 0, 0))+ch(b'IDAT', c)+ch(b'IEND', b'')); return len(c)
class Pack:
    """배열 묶음: [u32 헤더길이][JSON 헤더][4바이트 정렬된 배열들]"""
    T = {'float32': 'f4', 'float16': 'f2', 'uint16': 'u2', 'int16': 'i2', 'uint8': 'u1', 'int8': 'i1', 'uint32': 'u4', 'int32': 'i4'}
    def __init__(s): s.d = {}; s.meta = {}; s.b = b''
    def add(s, name, a, split=True):
        a = np.ascontiguousarray(a); t = s.T[a.dtype.name]; raw = a.tobytes(); w = a.dtype.itemsize; sp = 0
        if split and w > 1: raw = np.frombuffer(raw, np.uint8).reshape(-1, w).T.tobytes(); sp = 1     # 바이트 자리별로 모으면 더 잘 압축된다
        s.b += b'\0'*(-len(s.b) % 4); s.d[name] = dict(o=len(s.b), n=int(a.size), t=t, s=list(a.shape), p=sp); s.b += raw
    def quant(s, name, a, bits=16, lo=None, hi=None):
        a = np.asarray(a, float); lo = a.min(0) if lo is None else np.asarray(lo, float); hi = a.max(0) if hi is None else np.asarray(hi, float); r = np.maximum(hi-lo, 1e-9); m = (1 << bits)-1; s.add(name, np.round((a-lo)/r*m).clip(0, m).astype(np.uint16 if bits == 16 else np.uint8)); s.d[name].update(lo=np.atleast_1d(lo).tolist(), hi=np.atleast_1d(hi).tolist())
    def save(s, path):
        h = json.dumps(dict(a=s.d, m=s.meta), ensure_ascii=False, separators=(',', ':')).encode(); h += b' '*(-(len(h)+4) % 4); return png(path, struct.pack('<I', len(h))+h+s.b)

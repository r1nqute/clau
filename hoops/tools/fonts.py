# 화면에 쓰는 글자만 남긴 글꼴을 만든다: fonts.py <pretendard.woff2> <black-han-sans 폴더> <anton.woff2>
import sys, re, glob, os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = [ROOT+'/index.html'] + glob.glob(ROOT+'/js/app/*.js') + [ROOT+'/js/game/chars.js', ROOT+'/js/game/ai.js', ROOT+'/js/render/gymdef.js', ROOT+'/js/render/parkdef.js', ROOT+'/js/render/gfx.js']
txt = ''.join(open(f, encoding='utf8').read() for f in src)
txt = re.sub(r'//[^\n]*', '', txt)
used = sorted({ord(c) for c in txt if '가' <= c <= '힣'}); asc = list(range(0x20, 0x7f)) + [0xb7, 0xd7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2190, 0x2191, 0x2192, 0x2193]
print('한글', len(used), '자')
def cut(font, out, uni, axes=None, keep=()):
    f = TTFont(font) if isinstance(font, str) else font
    if axes:
        from fontTools.varLib.instancer import instantiateVariableFont; f = instantiateVariableFont(f, axes)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'tnum', 'liga', 'calt', *keep]; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True; o.hinting = False; o.desubroutinize = True
    s = subset.Subsetter(o); s.populate(unicodes=uni); s.subset(f); f.flavor = 'woff2'; f.save(out); print(os.path.basename(out), os.path.getsize(out)//1024, 'KB')
pre, bhs, anton = sys.argv[1:4]; O = ROOT+'/data/fonts/'
cut(pre, O+'text.woff2', used+asc, {'wght': (400, 800)})
# Black Han Sans는 조각으로 나뉘어 있어 필요한 조각만 모아 하나로 합친다
import tempfile; tmp = tempfile.mkdtemp(); parts = []; need = set(used+asc)
for p in sorted(glob.glob(bhs+'/*.woff2')):
    f = TTFont(p); have = set(f.getBestCmap()) & need
    if not have: continue
    need -= have; o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = ['*']; s = subset.Subsetter(o); s.populate(unicodes=sorted(have)); s.subset(f); f.flavor = None
    for t in ('vhea', 'vmtx', 'VORG', 'GSUB', 'GPOS', 'GDEF', 'DSIG'):
        if t in f: del f[t]
    q = f'{tmp}/{len(parts)}.ttf'; f.save(q); parts.append(q)
print('조각', len(parts), '빠진 글자', [chr(c) for c in need][:20])
m = Merger().merge(parts); m.flavor = 'woff2'; m.save(O+'head.woff2'); print('head.woff2', os.path.getsize(O+'head.woff2')//1024, 'KB')
cut(anton, O+'num.woff2', asc)

#!/usr/bin/env python3
"""원고에 쓰인 글자만 남겨 글꼴을 작게 줄인다. 대사를 고치거나 새 회차를 더한 뒤 한 번 돌리면 된다.

쓰는 법: python3 tools/fonts.py [원본 글꼴을 받아 둘 폴더] [이 글꼴만(쉼표로 여럿)]
필요한 것: pip install fonttools brotli
글꼴은 모두 SIL OFL 1.1 로 공개된 것이고, 원본은 google/fonts 저장소에서 받는다(글꼴마다 fonts/OFL-*.txt)."""
import glob, os, subprocess, sys, urllib.parse
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'tools', '.fonts')
G = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
# 이름: (원본, 넣을 글자. ko = 원고에 나온 글자 전부)
FONTS = {
    'say': ('nanumgothic/NanumGothic-Bold.ttf', 'ko'),            # 대사
    'shout': ('nanumgothic/NanumGothic-ExtraBold.ttf', 'ko'),     # 외침, 이름표
    'nar': ('gowunbatang/GowunBatang-Bold.ttf', 'ko'),            # 내레이션
    'win': ('ibmplexsanskr/IBMPlexSansKR-SemiBold.ttf', 'ko'),    # 시스템 창
    'hand': ('gaegu/Gaegu-Bold.ttf', 'ko'),                       # 수어
    'pen': ('nanumpenscript/NanumPenScript-Regular.ttf', 'ko'),   # 빨간 펜 메모
    'big': ('blackhansans/BlackHanSans-Regular.ttf', 'ko'),       # 큰 효과음
    'brush': ('eastseadokdo/EastSeaDokdo-Regular.ttf', 'ko'),     # 거친 효과음
    'cute': ('jua/Jua-Regular.ttf', 'ko'),                        # 가벼운 효과음
    'num': ('ibmplexsanscondensed/IBMPlexSansCondensed-Bold.ttf', '0123456789:−-,.%/→+() '),
    # 수식: 숫자와 기호는 곧은 글자, 문자는 기운 글자
    'math': ('stixtwotext/STIXTwoText[wght].ttf', 'math', 600),
    'mathi': ('stixtwotext/STIXTwoText-Italic[wght].ttf', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 600),
    # 다른 나라 말. han = 한자와 가나, cyr = 키릴 글자, deva = 데바나가리. 마지막 칸은 굵기
    'jp': ('notosansjp/NotoSansJP[wght].ttf', 'han', 650),
    'sc': ('notosanssc/NotoSansSC[wght].ttf', 'han', 650),
    'cyr': ('notosans/NotoSans[wdth,wght].ttf', 'cyr', 650),
    'deva': ('notosansdevanagari/NotoSansDevanagari[wdth,wght].ttf', 'deva', 650),
}
RANGE = {'han': [(0x3000, 0x30ff), (0x4e00, 0x9fff), (0xff00, 0xffef)], 'cyr': [(0x400, 0x4ff)], 'deva': [(0x900, 0x97f), (0x200c, 0x200d), (0x25cc, 0x25cc)]}
MATH = ''.join(chr(c) for c in range(32, 127)) + '−×÷±·=<>…′ωα'
BASE = ''.join(chr(c) for c in range(32, 127)) + '…—–·“”‘’「」『』〈〉《》※→←↑↓×÷−±◈■□▶％、。，！？：；（）'


def text():
    s = set(BASE)
    for f in glob.glob(os.path.join(ROOT, 'works', '**', '*.js'), recursive=True): s |= set(open(f, encoding='utf8').read())
    return ''.join(sorted(c for c in s if c.isprintable()))


def fetch(rel):
    p = os.path.join(SRC, rel.replace('/', '__'))
    if not os.path.exists(p):
        os.makedirs(SRC, exist_ok=True); print('받는 중', rel)
        subprocess.run(['curl', '-sS', '-f', '-m', '180', '-o', p, G + urllib.parse.quote(rel)], check=True)
    return p


def cut(src, chars, out, weight=None):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'palt'] if 'Devanagari' not in src else ['*']
    o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True; o.hinting = False
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text=chars); s.subset(f)
    if weight and 'fvar' in f:
        from fontTools.varLib import instancer
        f = instancer.instantiateVariableFont(f, {a.axisTag: weight if a.axisTag == 'wght' else a.defaultValue for a in f['fvar'].axes})
    subset.save_font(f, out, o); f.close()


if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'fonts'), exist_ok=True); ko = text(); lack = {}
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    for name, (rel, chars, *w) in FONTS.items():
        if only and name not in only: continue
        src = fetch(rel); want = ko if chars == 'ko' else MATH if chars == 'math' else ''.join(c for c in ko if any(a <= ord(c) <= b for a, b in RANGE[chars])) if chars in RANGE else chars; out = os.path.join(ROOT, 'fonts', name + '.woff2')
        have = TTFont(src, lazy=True).getBestCmap(); lack[name] = [c for c in want if ord(c) not in have]
        cut(src, want, out, *w)
        lic = os.path.join(ROOT, 'fonts', f'OFL-{rel.split("/")[0]}.txt')
        if not os.path.exists(lic): subprocess.run(['curl', '-sS', '-f', '-m', '60', '-o', lic, G + rel.split('/')[0] + '/OFL.txt'])
        print(f'{name:6} {os.path.getsize(out) // 1024:4}KB  없는 글자 {len(lack[name])}: {"".join(lack[name])[:60]}')

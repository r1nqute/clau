#!/usr/bin/env python3
"""주인공 시트를 자세마다 나눈 번호를 보여 준다: poses.py out.png 그림…"""
import sys,os
sys.argv,a=['bake','',''],sys.argv
import importlib.util
sp=importlib.util.spec_from_file_location('b',os.path.join(os.path.dirname(os.path.abspath(__file__)),'bake.py'));b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
from PIL import Image,ImageDraw
F=a[2:];W=Image.new('RGB',(1800,150*len(F)),(120,130,150));d=ImageDraw.Draw(W)
for r,f in enumerate(F):
    n=os.path.basename(f)[:-7];x=150;d.text((4,r*150+4),n,fill='yellow')
    for i,p in enumerate(b.heroparts(f,n)):
        p=p.crop(p.getbbox());p.thumbnail((130,130));W.paste(p,(x,r*150+15),p);d.text((x,r*150+2),str(i),fill='white');x+=p.width+12
W.save(a[1])

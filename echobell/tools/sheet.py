"""그림 여러 장을 한눈에: sheet.py out.png cols cell 파일..."""
import sys
from PIL import Image,ImageDraw
o,c,z=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
W=Image.new('RGB',(c*z,-(-len(f)//c)*z),'#667');d=ImageDraw.Draw(W)
for i,p in enumerate(f):
    m=Image.open(p).convert('RGBA');m.thumbnail((z,z));x,y=i%c*z,i//c*z;W.paste(m,(x,y),m);d.text((x+3,y+3),p.split('/')[-1],fill='red',stroke_width=2,stroke_fill='white')
W.save(o)

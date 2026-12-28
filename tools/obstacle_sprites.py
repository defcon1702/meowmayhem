"""Hindernisse der fünf Arenen in Zellen von 32 x 32 px, mit fester Palette und 1 px Kontur.
Laterne, Pflanze, Kiste und Karton werden aus assets/concepts/garden-atlas-concept.png übertragen. Matsuri und Mochi sind
nach den Arenabildern gezeichnet (dort sind sie nur rund 21 Bildpunkte breit), Wohnzimmer und Tierarzt im selben Stil.
Braucht Pillow und NumPy. Ausgabe: python3 tools/obstacle_sprites.py ziel.png
Bogen: Zeilen in der Reihenfolge von ROWS, Spalte 0 fest, Spalten 1 bis 3 zerstörbar; Boden auf der letzten Zeile."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
N=32
ATLAS=Path(__file__).resolve().parent.parent/'assets/concepts/garden-atlas-concept.png'
OUT='#2a1512'
rgb=lambda h:tuple(bytes.fromhex(h[1:]))
class Art:
  'Zeichenfläche: Dictionary aus Punkten, Farben als Hexwert'
  def __init__(s):s.g={}
  def rect(s,x,y,w,h,c,cut=0):
    'Rechteck, cut nimmt die Ecken stufig weg'
    for j in range(h):
      e=max(0,cut-min(j,h-1-j))
      for i in range(e,w-e):s.g[x+i,y+j]=c
  def dots(s,c,*p):
    for q in p:s.g[q]=c
  def disc(s,cx,cy,rx,ry,c,clip=None):
    for y in range(N):
      for x in range(N):
        if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1 and (clip is None or (x,y) in clip):s.g[x,y]=c
  def rows(s,x,y,art,pal):
    for j,r in enumerate(art):
      for i,k in enumerate(r):
        if k in pal:s.g[x+i,y+j]=pal[k]
  def outline(s,c=OUT):
    o=dict(s.g)
    for x,y in s.g:
      for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        if q not in s.g:o[q]=c
    s.g=o;return s
  def image(s):
    i=Image.new('RGBA',(N,N))
    for (x,y),c in s.g.items():
      if not(0<=x<N and 0<=y<N):raise ValueError(f'Punkt {x},{y} liegt außerhalb der Zelle')
      i.putpixel((x,y),rgb(c)+(255,))
    return i
PAW=['..##..##..','..##..##..','##......##','##.####.##','..######..','..######..','...####...']
BOW=['.###....###.','#g##....##g#','#gg##..##gg#','.#gg#dd#gg#.','..###dd###..','.##g#..#g##.','##g#....#g##']
def trace(box,pal,out=OUT):
  'Ausschnitt des Atlas ohne seine dunkle Außenkontur auf 30 px bringen, je Zielpunkt gewinnt die häufigste Palettenfarbe'
  a=np.array(Image.open(ATLAS).convert('RGBA').crop(box)).astype(int);op=a[...,3]>=250;L=a[...,:3].sum(-1);H,W=op.shape
  gone=~op;edge=[(y,x,0) for y,x in zip(*np.where(gone))]
  edge+=[(y,x,1) for y in range(H) for x in range(W) if (y in(0,H-1) or x in(0,W-1)) and op[y,x] and L[y,x]<190]
  for y,x,_ in edge:gone[y,x]=True
  while edge:
    y,x,n=edge.pop(0)
    for u,v in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
      if 0<=u<H and 0<=v<W and not gone[u,v] and L[u,v]<190 and n<9:gone[u,v]=True;edge.append((u,v,n+1))
  ins=~gone;ys,xs=np.where(ins);l,r,t,b=xs.min(),xs.max()+1,ys.min(),ys.max()+1;k=min(30/(r-l),30/(b-t));w,h=round((r-l)*k),round((b-t)*k)
  C=np.array([rgb(c) for c in pal]);idx=((a[...,None,:3]-C)**2).sum(-1).argmin(-1);s=Art();dx,dy=(N-w)//2,N-1-h
  for y in range(h):
    for x in range(w):
      q=(slice(int(t+y*(b-t)/h),int(t+(y+1)*(b-t)/h)),slice(int(l+x*(r-l)/w),int(l+(x+1)*(r-l)/w)));m=ins[q]
      if m.mean()>=.5:s.g[x+dx,y+dy]=pal[np.bincount(idx[q][m],minlength=len(pal)).argmax()]
  # Einzelne Streupunkte an die Umgebung angleichen
  for _ in range(2):
    for (x,y),c in list(s.g.items()):
      n=[s.g[q] for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if q in s.g]
      if len(n)==4 and c not in n:s.g[x,y]=max(n,key=n.count)
  return s.outline(out)
def lantern():
  s=trace((805,58,977,270),['#2a2430','#4f4757','#756c7d','#a49bab','#c9c1cc','#ff9d1e','#ffe36a'])
  s.rect(12,15,8,5,'#ff9d1e');s.rect(13,16,6,3,'#ffe36a');s.rect(15,17,2,1,'#fff8d0');return s
def planter():
  s=trace((1125,59,1333,269),['#23301a','#3f7a1f','#6cab2a','#a3cf3c','#5a2a22','#a8432f','#cf6244','#ec9068','#fdeccd'])
  s.rect(10,23,14,8,'#cf6244');s.rect(4,30,1,1,OUT);s.rows(12,23,PAW,{'#':'#fdeccd'});return s
def crate():return trace((126,333,314,523),['#3a1d12','#6b3518','#a35c24','#cf8537','#f0b35c','#fdeccd'])
def box():return trace((448,836,650,1016),['#4a2917','#8a5428','#b97a3c','#d79a55','#ecba7a','#fdeccd'])
def stone():
  s=Art();s.rect(3,12,26,16,'#3b3688');s.rect(3,12,4,16,'#5f59b8');s.rect(25,12,4,16,'#4b459f');s.rect(8,14,16,13,'#332e78')
  s.rect(3,12,26,2,'#28235f');s.rect(1,28,30,3,'#5f59b8');s.rect(1,28,30,1,'#8d87dc')
  s.rect(1,2,30,10,'#7771cb',2);s.rect(3,2,26,2,'#a9a4ee');s.rect(1,4,2,4,'#a9a4ee');s.rect(2,9,28,2,'#5f59b8');s.rect(3,11,26,1,'#4b459f')
  s.dots('#8d87dc',(8,6),(9,6),(20,7),(21,7),(22,7));s.rows(11,17,PAW,{'#':'#e6d3dd'});return s.outline('#17123f')
def gift():
  s=Art();s.rect(2,16,28,15,'#b5233b');s.rect(2,16,28,2,'#7f1530');s.rect(2,28,28,3,'#931b34');s.rect(2,18,1,10,'#d8414a')
  s.rect(1,8,30,8,'#d93b45');s.rect(1,8,30,1,'#f5796a');s.rect(1,13,30,2,'#f2b22e');s.rect(1,15,30,1,'#a81f38')
  for x,y in((5,21),(21,20)):s.rows(x,y,['##.##','##.##','..g..','##.##','##.##'],{'#':'#ffe0c0','g':'#f2b22e'})
  s.rows(10,2,BOW,{'#':'#f2b22e','g':'#ffe07a','d':'#c77a18'});s.rect(15,9,2,7,'#f2b22e');s.dots('#8c4a14',(12,9),(19,9),(14,6),(17,6));return s.outline('#33101f')
def jade():
  s=Art();s.rect(6,15,20,6,'#4f9d84');s.rect(6,15,20,2,'#2f6f61');s.rect(8,17,3,4,'#8fd4b6')
  s.rect(3,21,26,10,'#73bfa1',2);s.rect(5,21,22,2,'#b9ecd0');s.rect(3,27,26,1,'#4f9d84');s.rect(4,28,24,2,'#5fae92');s.rect(5,30,22,1,'#4f9d84')
  s.rect(2,1,28,14,'#84cdae',3);s.rect(5,1,22,2,'#b9ecd0');s.rect(2,4,2,7,'#b9ecd0');s.rect(4,12,24,2,'#4f9d84');s.rect(5,14,22,1,'#3f8a74');s.rect(28,4,2,8,'#5fae92')
  s.rect(6,4,5,2,'#f2fff4');s.rect(6,6,2,2,'#f2fff4');return s.outline('#17403c')
def basket(dark,mid,light):
  s=Art();s.rect(2,13,28,18,'#d99a45',2);s.rect(2,12,28,3,'#7a3f1e',1)
  for y in range(18,30):
    for x in range(2,30):
      if (x,y) in s.g:
        k,j=divmod(y-18,3);over=((x-2)//4+k)%2;s.g[x,y]=('#f3c673','#e0a650','#b97834')[j] if over else ('#c98a3c','#c98a3c','#a9682a')[j]
  s.rect(4,30,24,1,'#8a5020')
  for x,y in((16,6),(8,9),(24,9),(12,12),(20,12)):
    s.disc(x-.5,y,5.2,4.7,dark);s.disc(x-.5,y,4.2,3.7,mid);s.rect(x-3,y-2,3,1,light);s.dots(light,(x-3,y-1))
  s.rect(2,15,28,2,'#f3c673');s.rect(2,17,28,1,'#a9682a')
  s.rows(10,19,['.###....###.','#h##....##h#','##h##dd##h##','.####dd####.','...##..##...','..##....##..','..#......#..'],{'#':'#d23a4e','h':'#f4808a','d':'#8f1f36'});return s.outline('#3a1d12')
def post():
  s=Art();s.rect(2,26,28,5,'#a85a78',1);s.rect(3,26,26,1,'#e6a3b0');s.rect(3,29,26,2,'#7d3f5e')
  s.rect(10,11,12,15,'#dcb070')
  for y in range(11,26):
    if y%3==1:s.rect(10,y,12,1,'#a87743')
    elif y%3==2:s.rect(11,y,5,1,'#f3d49a')
  s.rect(20,11,2,15,'#b98a50');s.rect(10,11,12,2,'#7a5030')
  s.rect(2,2,28,9,'#d97f98',3);s.rect(5,2,22,2,'#f7bcc4');s.rect(2,5,2,3,'#f7bcc4');s.rect(6,4,20,3,'#f0a3b1');s.rect(4,8,24,2,'#a85a78');s.rect(5,10,22,1,'#8c4867')
  s.rect(26,11,1,5,'#5a3140');s.rect(24,16,5,5,'#5fb3b8',1);s.dots('#c4ecdf',(25,17),(26,17),(25,18));s.rect(25,20,3,1,'#33767a');return s.outline()
def pillow(dark,mid,light,shine,paw=None):
  s=Art();s.rect(3,9,26,20,mid,1);s.rect(7,7,18,2,mid);s.rect(7,29,18,2,mid)
  s.rect(1,8,4,3,mid,1);s.rect(27,8,4,3,mid,1);s.rect(1,27,4,3,mid,1);s.rect(27,27,4,3,mid,1)
  s.rect(5,10,20,14,light,3);s.rect(8,8,15,2,light);s.rect(9,8,12,1,shine);s.rect(6,10,5,1,shine);s.rect(5,11,2,4,shine)
  s.rect(7,30,18,1,dark);s.rect(5,28,22,2,dark,1);s.rect(28,14,1,12,dark);s.rect(27,24,1,4,dark);s.dots(shine,(1,9),(2,8),(28,8),(29,8))
  if paw:s.rows(11,15,PAW,{'#':paw})
  else:
    s.rect(14,16,4,4,dark,1);s.dots(shine,(15,17));s.dots(dark,(13,15),(12,14),(18,15),(19,14),(13,20),(12,21),(18,20),(19,21),(15,14),(16,22))
  return s.outline()
def table():
  s=Art();s.rect(12,12,8,14,'#8fb0bd');s.rect(13,12,2,14,'#e2f1f2');s.rect(18,12,2,14,'#5c8193');s.rect(12,12,8,2,'#3d5f73')
  s.rect(4,25,24,6,'#6f9aab',2);s.rect(6,25,20,1,'#cfe6ea');s.rect(4,29,24,1,'#4b7387');s.rect(6,30,20,1,'#4b7387')
  s.rect(1,8,30,4,'#7fa3b2',1);s.rect(2,8,28,1,'#d8ecef');s.rect(2,11,28,1,'#4b7387')
  s.rect(2,2,28,6,'#5cc0bd',2);s.rect(4,2,24,2,'#b5efe4');s.rect(3,6,26,2,'#38939a');s.rect(6,3,6,1,'#f4fffb');return s.outline('#1c2f40')
def carrier():
  s=Art();s.rect(2,17,28,14,'#e8738d',2);s.rect(2,17,28,2,'#f7aab5');s.rect(3,28,26,2,'#b94d6e');s.rect(4,30,24,1,'#b94d6e')
  s.rect(2,5,28,12,'#dbe9ee',3);s.rect(5,5,22,2,'#ffffff');s.rect(2,8,2,8,'#ffffff');s.rect(28,8,2,9,'#a9c3cf');s.rect(2,16,28,1,'#a9c3cf')
  s.rect(10,1,12,2,'#e8738d',1);s.rect(10,2,2,3,'#b94d6e');s.rect(20,2,2,3,'#b94d6e')
  s.rect(7,10,18,16,'#3c566b',2);s.rect(9,12,14,12,'#22344a')
  for x in range(10,23,3):s.rect(x,11,1,14,'#cfe0e6')
  s.rect(8,17,16,1,'#cfe0e6');s.rect(23,16,2,4,'#ffd05e');s.dots('#ffd35c',(12,15),(17,15),(12,14),(17,14));return s.outline('#1c2f40')
def aid():
  s=Art();s.rect(10,3,12,2,'#7fa3b2',1);s.rect(10,4,2,4,'#7fa3b2');s.rect(20,4,2,4,'#5c8193')
  s.rect(1,8,30,23,'#f4f6ee',2);s.rect(3,8,26,2,'#ffffff');s.rect(27,10,4,19,'#c5d9dc');s.rect(3,28,26,2,'#a5c2c9');s.rect(3,30,26,1,'#a5c2c9')
  s.rect(1,14,30,1,'#a5c2c9');s.rect(5,13,3,4,'#7fa3b2');s.rect(24,13,3,4,'#7fa3b2')
  s.disc(15.5,20,7.4,7.4,'#ffffff');s.rect(13,14,6,12,'#dd4459');s.rect(10,17,12,6,'#dd4459');s.rect(13,14,6,1,'#f58b92');s.rect(10,17,3,1,'#f58b92');s.rect(13,25,6,1,'#a92a48');s.rect(10,22,3,1,'#a92a48');s.rect(19,22,3,1,'#a92a48');return s.outline('#1c2f40')
ROWS={
 'koi-sakura':[lantern,planter,crate],
 'living-room':[post,lambda:pillow('#a84f74','#dc7f98','#eb9fae','#fbd0cf'),box,lambda:pillow('#33767a','#5aa8a0','#7cc4b2','#c4ecd2','#eafbdc')],
 'vet-clinic':[table,carrier,aid],
 'midnight-matsuri':[stone,gift],
 'mochi-workshop':[jade,lambda:basket('#b8486f','#f597b4','#ffe0e6'),lambda:basket('#4c7d44','#94c476','#dcf2b4')]}
if __name__=='__main__':
  sheet=Image.new('RGBA',(4*N,len(ROWS)*N))
  for y,row in enumerate(ROWS.values()):
    for x,f in enumerate(row):sheet.paste(f().image(),(x*N,y*N))
  sheet.save(sys.argv[1])

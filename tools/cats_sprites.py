"""Überträgt die vier Originalkatzen aus assets/concepts/cat-cast-directions-v4.png formtreu in Zellen von 32 x 32 px.
Form und Fell kommen aus der Vorlage, Palette und Kontur werden bereinigt, Augen und Mund nachgesetzt.
Braucht Pillow und NumPy. Ausgabe: python3 tools/cats_sprites.py ziel.png
Bogen: je Lidstellung (offen, halb, zu) vier Spalten Cleo, Leo, Suri, Kiana; Zeilen vorn, links, hinten, rechts; Füße auf der letzten Zeile."""
import sys
from collections import Counter,deque
from pathlib import Path
import numpy as np
from PIL import Image
SHEET=Image.open(Path(__file__).resolve().parent.parent/'assets/concepts/cat-cast-directions-v4.png').convert('RGBA');W,H=SHEET.size
XX=[round(v*W/1456) for v in(0,385,725,1045,1456)];YY=[round(v*H/1088) for v in(0,305,550,801,1088)]
def cell(c,d):return SHEET.crop((XX[c],YY[d],XX[c+1],YY[d+1]))
N=32
P={'Cleo':dict(o='#2a1512',f='#fde3cc',s='#e9c4aa',m='#8f5b55',q='#a9685f',p='#f0847c',e='#1c8fd8',E='#0b5f9c',k='#160d14',w='#ffffff'),
'Leo':dict(o='#2a1512',f='#ffe3ca',s='#fdbd8b',c='#fbd0ab',m='#bd8062',d='#dd8d4c',q='#f9a59a',p='#ee7f7a',e='#87a03a',E='#59701f',k='#1c140c',w='#ffffff'),
'Suri':dict(o='#2a1512',f='#a78076',s='#cfa898',l='#e8c5b4',m='#8a5f5a',d='#64494c',q='#ff978a',p='#f0807c',e='#f5b01a',E='#b87408',k='#1c100c',w='#ffffff'),
'Kiana':dict(o='#2a1512',f='#feeadf',s='#e3c5bd',m='#b5999b',d='#967a7e',q='#d59d97',p='#f0857f',e='#58c3da',E='#2f8ba6',k='#171014',w='#ffffff')}
rgb=lambda h:tuple(bytes.fromhex(h[1:]))
def biggest(m):
  seen=np.zeros(m.shape,bool);best=[];H,W=m.shape
  for y,x in zip(*np.where(m)):
    if seen[y,x]:continue
    q=deque([(y,x)]);seen[y,x]=1;c=[]
    while q:
      a,b=q.popleft();c.append((a,b))
      for u,v in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
        if 0<=u<H and 0<=v<W and m[u,v] and not seen[u,v]:seen[u,v]=1;q.append((u,v))
    if len(c)>len(best):best=c
  r=np.zeros(m.shape,bool);r[tuple(zip(*best))]=1;return r
def trace(c,d,name,scale):
  FACE='eEkwp'
  a=np.array(cell(c,d)).astype(int);op=biggest(a[...,3]>=250);L=a[...,:3].sum(-1)
  dark=L<170
  # außen = transparent plus die daran hängende dunkle Kontur
  H,W=op.shape;out=np.zeros((H,W),bool);dq=deque();dist={}
  for y in range(H):
    for x in range(W):
      if not op[y,x]:out[y,x]=1;dq.append((y,x,0))
  while dq:
    y,x,n=dq.popleft()
    for u,v in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
      if 0<=u<H and 0<=v<W and not out[u,v] and dark[u,v] and n<9:out[u,v]=1;dq.append((u,v,n+1))
  ins=~out
  ys,xs=np.where(ins);l,r,t,b=xs.min(),xs.max()+1,ys.min(),ys.max()+1
  keys=list(P[name]);C=np.array([rgb(P[name][k]) for k in keys]);idx=((a[...,None,:3]-C)**2).sum(-1).argmin(-1)
  w,h=round((r-l)*scale),round((b-t)*scale);g={}
  for y in range(h):
    for x in range(w):
      s=(slice(int(t+y*(b-t)/h),int(t+(y+1)*(b-t)/h)),slice(int(l+x*(r-l)/w),int(l+(x+1)*(r-l)/w)));m=ins[s]
      if m.mean()<.5:continue
      n=np.bincount(idx[s][m],minlength=len(keys)).astype(float);n[keys.index('o')]*=1.3
      u,v=x/w,y/h;face=(d==0 and .36<v<.78 and .15<u<.85) or (d==1 and u<.42 and .25<v<.75) or (d==3 and u>.58 and .25<v<.75)
      if not face:
        n[keys.index('o')]+=n[keys.index('k')]
        kill=[keys.index(q) for q in FACE];lost=n[kill].sum();n[kill]=0
        if n.sum()==0 or (name=='Leo' and lost>n.max()):n[keys.index('m')]+=99
      g[x,y]=keys[n.argmax()]
  return g,w,h,(l,t,r,b)
def place(g,w,h):
  dx,dy=(N-w)//2,N-1-h;g={(x+dx,y+dy):c for (x,y),c in g.items()};o=dict(g)
  for x,y in g:
    for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if q not in g:o[q]='o'
  return o
def img(g,name):
  i=Image.new('RGBA',(N,N))
  for (x,y),c in g.items():
    if 0<=x<N and 0<=y<N:i.putpixel((x,y),rgb(P[name][c])+(255,))
  return i
# Lidstellungen für das Zwinkern: offen, halb, zu. Wo ein Punkt steht, bleibt das Fell darunter sichtbar.
EYES=[['..kkk.','.kwwkk','kekwkk','kekkkk','keekkk','.kkkk.'],['......','......','.kkkk.','kekkkk','keekkk','.kkkk.'],['......','......','......','k....k','.kkkk.','......']]
SIDES=[['.kk.','kwwk','kkke','kkke','.ke.'],['....','.kk.','kkke','kkke','.ke.'],['....','....','k..k','.kk.','....']]
nb=lambda x,y:((x+1,y),(x-1,y),(x,y+1),(x,y-1))
def load(n,d):
  'Ansicht d (vorn, links, hinten, rechts) formtreu verkleinern; rechts wird gespiegelt'
  c=list(P).index(n);l,t,r,b=trace(c,d,n,.01)[3];k=min(30/(r-l),30/(b-t));g=place(*trace(c,d,n,k)[:3])
  return {(N-1-x,y):v for (x,y),v in g.items()} if d==3 else g
def edgeset(g):return {q for q in g if any(p not in g for p in nb(*q))}
def heal(g,cells,ban='eEkwpo'):
  'Bereich leeren und aus den Nachbarfarben auffüllen'
  E=edgeset(g);todo={q for q in cells if q in g and q not in E and g[q] in ban}
  while todo:
    new={}
    for q in todo:
      c=Counter(g[p] for p in nb(*q) if p in g and p not in todo and g[p] not in ban)
      if c:new[q]=c.most_common(1)[0][0]
    if not new:break
    g.update(new);todo-=set(new)
def despeckle(g,times=2):
  E=edgeset(g)
  for _ in range(times):
    for q in sorted(set(g)-E):
      c=Counter(g[p] for p in nb(*q) if p in g)
      if g[q] not in c and g[q]!='p':
        c.pop('o',0) if len(c)>1 else None;g[q]=c.most_common(1)[0][0]
def put(g,rows,x0,y0,mir=None):
  for y,r in enumerate(rows):
    for x,c in enumerate(r):
      if c!='.':
        g[x0+x,y0+y]=c
        if mir is not None:g[2*mir-x0-x,y0+y]=c
def mirror(g,a,rows,src):
  'Kopf spiegeln, damit das Gesicht gerade sitzt'
  for y in rows:
    line={x:c for (x,yy),c in g.items() if yy==y}
    keep={x for x in line if (x<a if src=='R' else x>a)}
    lim=[x for x in line if (x>=a if src=='R' else x<=a)]
    for x in keep:g.pop((x,y))
    for x in lim:
      if 0<=2*a-x<N:g[2*a-x,y]=line[x]
def front(n,a,t,src,rows,mouth,base=None,after=None,lid=0):
  g=load(n,0);orig=dict(g);mirror(g,a,rows,src)
  if after:after(g,orig,a)
  heal(g,[(x,y) for x in range(a-13,a+14) for y in range(t-1,t+9)]);despeckle(g)
  put(g,EYES[lid],a-8,t,a)
  # Nase, breiter W-Mund, bei offenem Maul die Zungenspitze
  put(g,['ooo' if n=='Cleo' else 'ppp'],a-1,t+4);put(g,['o..o..o'],a-3,t+5);put(g,['oo.oo'],a-2,t+6)
  if mouth=='open':g[a,t+6]='p';g[a,t+7]='o'
  put(g,['oo'],a-11,t+6,a);put(g,['oo'],a-10,t+8,a)
  return g
def side(n,d,ex,ey,nose,mouth,wh,lid=0):
  g=load(n,d);heal(g,[(x,y) for x in range(2,15) for y in range(ey-1,ey+8)]);despeckle(g)
  put(g,SIDES[lid],ex,ey);g[1,nose]='p';g[2,nose]='p'
  for x,y,c in mouth:g[x,y]=c
  put(g,['ooo','...','ooo'],*wh);return g
def back(n):
  g=load(n,2);despeckle(g);return g
def leo_tail(g,o,a):
  for (x,y),c in o.items():
    if y<15 and x>=23 and (x,y) not in g:g[x,y]=c
smile=lambda y:[(2,y+1,'o'),(3,y+1,'o'),(4,y,'o')]
def cast(lid=0):
  R={}
  R['Cleo']=[front('Cleo',16,13,'R',range(0,22),'open',lid=lid),side('Cleo',1,4,15,18,smile(21),(10,18),lid=lid),back('Cleo')]
  R['Leo']=[front('Leo',14,15,'L',range(4,31),'w',after=leo_tail,lid=lid),side('Leo',3,4,16,19,[(1,21,'o'),(2,21,'o'),(3,21,'o'),(4,21,'o'),(2,22,'p'),(3,22,'p'),(4,22,'o'),(2,23,'o'),(3,23,'o')],(10,19),lid=lid),back('Leo')]
  R['Suri']=[front('Suri',15,15,'L',range(0,32),'open',lid=lid),side('Suri',3,4,16,19,smile(21),(10,18),lid=lid),back('Suri')]
  # Suris Ohrpinsel gehen beim Verkleinern verloren
  for g,pts in zip(R['Suri'],(((7,0),(6,0),(23,0),(24,0)),((7,6),(6,6),(15,5),(16,5)),((6,0),(5,0),(24,1),(25,1)))):
    for q in pts:g[q]='o'
  R['Kiana']=[front('Kiana',16,13,'R',range(0,22),'w',lid=lid),side('Kiana',3,4,15,19,smile(21),(10,18),lid=lid),back('Kiana')]
  return R
def sprites(lid=0):
  R={}
  for n,(f,l,b) in cast(lid).items():R[n]=[img(g,n) for g in(f,l,b,{(N-1-x,y):c for (x,y),c in l.items()})]
  return R
if __name__=='__main__':
  sheet=Image.new('RGBA',(len(EYES)*4*N,4*N))
  for lid in range(len(EYES)):
    for c,v in enumerate(sprites(lid).values()):
      for d,i in enumerate(v):sheet.paste(i,((lid*4+c)*N,d*N))
  sheet.save(sys.argv[1])

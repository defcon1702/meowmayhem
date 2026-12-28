"""Zeichnet die Symbole der neuen Sammelstücke aus Code, je 22 x 22 px mit einem Pixel Luft am Rand.
Braucht Pillow. Ausgabe: python3 tools/item_sprites.py ziel.png
Bogen: eine Zeile, Reihenfolge wie ORDER (Wollkick, Katzenminze, Großes Knäuel).
Die fünf älteren Symbole stammen weiter aus dem gemalten Atlas assets/concepts/garden-atlas-concept.png."""
import sys
from PIL import Image
N=22
ORDER=['kick','catnip','mega']
P=dict(o='#2a1512',p='#e85f9c',P='#b83a74',l='#ffb3cf',h='#fff3f7',w='#fff0dc',s='#e6c9a8',k='#f08aa0',
       g='#5fae4a',G='#2f6b34',L='#9fdc72',v='#9a6ad6',V='#5d3c94',t='#c98455',T='#8a5636',
       y='#f7c93c',Y='#c98a1e',e='#fff3ac',x='#fffdf0')
rgb=lambda h:tuple(bytes.fromhex(h[1:]))
def disc(g,cx,cy,r,c):
  for y in range(N):
    for x in range(N):
      if (x-cx)**2+(y-cy)**2<=r*r+r:g[x,y]=c
def rim(g,inner,c='o'):
  'Umrandet alle Pixel der Farben in inner mit einer ein Pixel starken Kontur'
  body={p for p,v in g.items() if v in inner}
  for (x,y) in body:
    for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
      q=(x+dx,y+dy)
      if q not in g and 0<=q[0]<N and 0<=q[1]<N:g[q]=c
def dots(g,pts,c):
  for x,y in pts:g[x,y]=c
def ball(g,cx,cy,r,body,dark,light,shine):
  'Wollknäuel: Scheibe, Schatten unten rechts, Fadenbögen als Ausschnitte größerer Kreise, Glanzpunkt'
  disc(g,cx,cy,r,body);own=[p for p,v in g.items() if v==body]
  for (x,y) in own:
    if (x-cx)+(y-cy)>r*.95:g[x,y]=dark
  for ax,ay,ar,c in((cx-r,cy+r,r*1.35,dark),(cx-r,cy+r,r*.7,dark),(cx+r,cy+r*.8,r*1.5,light)):
    for (x,y) in own:
      if abs(((x-ax)**2+(y-ay)**2)**.5-ar)<.5:g[x,y]=c
  dots(g,[(cx-r//2,cy-r//2-1),(cx-r//2+1,cy-r//2-1)],shine)
def paw(g,x,y):
  'Pfote von oben: Ballen und vier Zehen'
  for a,b,w,h in((2,5,6,3),(1,6,8,2),(3,8,4,1)):
    for i in range(w):
      for j in range(h):g[x+a+i,y+b+j]='w'
  for a,b in((0,3),(2,1),(6,1),(8,3)):
    for i in range(2):
      for j in range(2):g[x+a+i,y+b+j]='w'
  dots(g,[(x+4,y+6),(x+5,y+6),(x+3,y+7),(x+4,y+7),(x+5,y+7),(x+6,y+7)],'k')
def kick():
  g={}
  ball(g,14,7,5,'p','P','l','h');rim(g,'pPlh')
  dots(g,[(4,2),(5,2),(6,2),(3,5),(4,5),(5,5),(6,5)],'e')
  q={};paw(q,1,10);rim(q,'wk');g.update(q)
  return g
def catnip():
  g={}
  # Topf
  for y,(a,b) in enumerate([(6,15),(6,15),(7,14),(7,14),(8,13),(8,13)]):
    for x in range(a,b+1):g[x,15+y]='t' if y>1 else 'T' if y==1 else 't'
  for x in range(6,16):g[x,15]='t'
  for x in range(7,15):g[x,16]='T'
  # Stängel und Blätter
  for y in range(8,15):g[10,y]='G'
  for cx,cy,r in((7,9,2),(14,8,2),(10,5,2),(6,12,1),(14,12,1)):
    for x in range(N):
      for y in range(N):
        if abs(x-cx)+abs(y-cy)<=r:g[x,y]='g'
  dots(g,[(6,8),(13,7),(9,4),(10,4)],'L');dots(g,[(8,10),(15,9),(11,6)],'G')
  rim(g,'gGLtT')
  # Wirbel als Zeichen für den Fluch
  dots(g,[(17,2),(18,2),(19,3),(19,4),(18,5),(17,5),(16,4),(17,3)],'v');dots(g,[(18,3),(18,4)],'V');dots(g,[(3,3),(4,2),(2,4)],'v')
  return g
def mega():
  g={}
  ball(g,10,12,7,'y','Y','e','x');rim(g,'yYex')
  # Funken: das Knäuel ist geladen
  dots(g,[(18,2),(18,3),(18,4),(18,5),(18,6),(16,4),(17,4),(19,4),(20,4),(3,2),(2,3),(3,3),(4,3),(3,4)],'x')
  return g
def img(g):
  i=Image.new('RGBA',(N,N))
  for (x,y),c in g.items():
    assert 0<=x<N and 0<=y<N,(x,y)
    i.putpixel((x,y),rgb(P[c])+(255,))
  return i
def sprites():return [img(dict(kick=kick,catnip=catnip,mega=mega)[n]()) for n in ORDER]
if __name__=='__main__':
  sheet=Image.new('RGBA',(N*len(ORDER),N))
  for k,i in enumerate(sprites()):sheet.paste(i,(k*N,0))
  sheet.save(sys.argv[1])

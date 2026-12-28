"""Zeichnet den Hund aus Pixelzeilen in Zellen von 32 x 32 px. Vorbild ist der gemalte Welpe in assets/concepts/garden-atlas-concept.png.
Braucht Pillow. Ausgabe: python3 tools/dog_sprites.py ziel.png
Bogen: Spalten Stand, Schritt A, Schritt B; Zeilen vorn, links, hinten, rechts (gespiegelt); Pfoten auf der letzten Zeile."""
import sys
from PIL import Image
N=32
P=dict(o='#2a1512',t='#d9964f',T='#b06f38',w='#fff0dc',s='#ecd0b0',r='#d8413f',g='#f7c93c',k='#160d14',h='#ffffff',n='#3a1f1a',p='#f0847c')
rgb=lambda h:tuple(bytes.fromhex(h[1:]))
# Vorn und hinten sind spiegelgleich: notiert ist die linke Hälfte, 'fix' setzt danach einzelne Pixel (Glanzlicht, Schwanz).
# Beine je Pose (Stand, Schritt A, Schritt B) als linke und rechte Hälfte, beide von außen nach innen notiert.
LEG=[".....owwwwooo",".....owwwwo..","......oooo..."];UP=[".....owwwwooo","......oooo...","............."]
FRONT=dict(half=[
"......ooooooo",
"....oottttttw",
"..oottttttttw",
".oTTttttttttw",
"oTTTtttttttww",
"oTTTttttttwww",
"oTTTttkktwwww",
"oTTTttkktwwww",
"oTTTttkkwwwww",
"oTTTtwwwwwwnn",
".oTTowwwwwwnn",
"..oo.owwwwwpp",
".....owwwwwwp",
"......oowwwww",
".....orrrrrrr",
".....otwwwwgg",
".....ottwwwwg",
".....ottwwwww",
".....ottwwwww",
".....otwwwwww"],legs=[(LEG,LEG),(UP,LEG),(LEG,UP)],fix=[(6,6,'h'),(18,6,'h')])
BACK=dict(half=[
"......ooooooo",
"....oottttttt",
"..oottttttttt",
".oTTttttttttt",
"oTTTttttttttt",
"oTTTttttttttt",
"oTTTttttttttt",
"oTTTttttttttt",
"oTTTttttttttt",
"oTTTttttttttt",
".oTTotttttttt",
"..oo.ottttttt",
".....ottttttt",
"......oottttt",
".....orrrrrrr",
".....ottttttt",
".....ottttttt",
".....ottttttt",
".....ottttttt",
".....ottttttt"],legs=[(LEG,LEG),(UP,LEG),(LEG,UP)],
fix=[(12,13,'o'),(13,13,'o'),(11,14,'o'),(12,14,'w'),(13,14,'w'),(14,14,'o'),(11,15,'o'),(12,15,'w'),(13,15,'w'),(14,15,'o'),(11,16,'o'),(12,16,'t'),(13,16,'t'),(14,16,'o'),(11,17,'o'),(12,17,'t'),(13,17,'t'),(14,17,'o'),(11,18,'o'),(12,18,'t'),(13,18,'t'),(14,18,'o'),(10,4,'T'),(11,4,'T'),(12,4,'T'),(13,4,'T'),(14,4,'T'),(15,4,'T'),(9,5,'T'),(10,5,'T'),(11,5,'T'),(12,5,'T'),(13,5,'T'),(14,5,'T'),(15,5,'T'),(16,5,'T'),(10,6,'T'),(11,6,'T'),(12,6,'T'),(13,6,'T'),(14,6,'T'),(15,6,'T')])
SIDE=dict(body=[
"......ooooooo...............",
"....oottttttToo.............",
"...ottttttttTTTo............",
"..ottwwwtttTTTTTo.......ooo.",
".otwwwwwwttTTTTTo......owwwo",
".owwwwwwwwtTTTTTo......owwwo",
"owwwwkhwwwtTTTTTo.....owwto.",
"owwwwkkwwwwTTTTTo....ottto..",
"onnwwkkwwwwtTTTo.....otto...",
"onnwwwwwwwwwtTTo....ottto...",
"owwwwwwwwwwwwooooooootttto..",
".owwppwwwwwwrrttttttttttto..",
"..oowwwwwwwrrgtttttttttttto.",
"....oooooowrrggwttttttttttto",
"..........owwggwwwtttttttto.",
"..........owwwwwwwwwttttttto",
"..........owwwwwwwwwwtttttto",
"..........owwwwwwwwwwwttttto"],legs=[[
"..........owwwoooooooootttto",
"..........owwwo.......ottto.",
"...........ooo.........ooo.."],[
".........owwwooooooooootttto",
"........owwwo..........ottto",
".........ooo............ooo."],[
"..........owwwooooooootttto.",
"...........owwwo.....ottto..",
"............ooo.......ooo..."]])
def rows(view,pose):
  if 'body' in view:return view['body']+view['legs'][pose],[]
  l,r=view['legs'][pose];return [a+a[::-1] for a in view['half']]+[a+b[::-1] for a,b in zip(l,r)],view['fix']
def grid(view,pose):
  rr,fix=rows(view,pose);w=max(map(len,rr));assert all(len(r)==w for r in rr),[len(r) for r in rr];dx=(N-w)//2;dy=N-len(rr)
  g={(x+dx,y+dy):c for y,r in enumerate(rr) for x,c in enumerate(r) if c!='.'}
  for x,y,c in fix:g[x+dx,y+dy]=c
  return g
def img(g):
  i=Image.new('RGBA',(N,N))
  for (x,y),c in g.items():i.putpixel((x,y),rgb(P[c])+(255,))
  return i
def sprites():
  'Je Pose (Stand, Schritt A, Schritt B) vier Bilder: vorn, links, hinten, rechts'
  out=[]
  for pose in range(3):
    f,l,b=[grid(v,pose) for v in(FRONT,SIDE,BACK)];out.append([img(g) for g in(f,l,b,{(N-1-x,y):c for (x,y),c in l.items()})])
  return out
if __name__=='__main__':
  sheet=Image.new('RGBA',(3*N,4*N))
  for c,views in enumerate(sprites()):
    for d,i in enumerate(views):sheet.paste(i,(c*N,d*N))
  sheet.save(sys.argv[1])

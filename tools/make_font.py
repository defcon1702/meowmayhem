"""Build the original Meow Pixel display font from compact block glyphs."""
import struct as s, pathlib, time
P=lambda fmt,*v:s.pack('>'+fmt,*v)
# 5x7 pixel shapes, encoded in hex rows. Lowercase uses small-cap arcade forms.
data={
'A':'0E11111F111111','B':'1E11111E11111E','C':'0F10101010100F','D':'1E11111111111E','E':'1F10101E10101F','F':'1F10101E101010','G':'0F10101711110F','H':'1111111F111111','I':'1F04040404041F','J':'0702020212120C','K':'11121418141211','L':'1010101010101F','M':'111B1515111111','N':'11191513111111','O':'0E11111111110E','P':'1E11111E101010','Q':'0E11111115120D','R':'1E11111E141211','S':'0F10100E01011E','T':'1F040404040404','U':'1111111111110E','V':'11111111110A04','W':'11111115151B11','X':'11110A040A1111','Y':'11110A04040404','Z':'1F01020408101F',
'0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1E01010E01011E','4':'02060A121F0202','5':'1F10101E01011E','6':'0E10101E11110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01010E',
'!':'04040404040004','?':'0E110102040004',':':'00040400040400','.':'00000000000C0C',',':'00000000000408','-':'0000001F000000','+':'0004041F040400','/':'01010204081010','&':'0C12140A15120D','(':'02040808080402',')':'08040202020408','=':'00001F001F0000','%':'19190204081313','*':'00150E1F0E1500','|':'04040404040404','_':'0000000000001F',' ':'00000000000000','♥':'001B1F1F0E0400','♡':'001B15110A0400','·':'00000004000000','Ä':'0A000E111F1111','Ö':'0A000E1111110E','Ü':'0A00111111110E','ß':'0C12141A11111E','↔':'00040A1F0A0400','▶':'10181C1E1C1810','Ⅱ':'0A0A0A0A0A0A0A','♪':'040604040C1C18','↻':'0E11010213010E','←':'0004081F080400','→':'0004021F020400','↑':'040E1504040400','↓':'00040404150E04',
}
for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ':data[c.lower()]=data[c]
# .notdef and glyph records
chars=['\uffff']+sorted(data,key=ord)
glyphs=[];loca=[0];metrics=[]
for c in chars:
 rows=[int(data.get(c,'1F11111111111F')[i:i+2],16) for i in range(0,14,2)]
 contours=[]
 for y,row in enumerate(rows):
  x=0
  while x<5:
   if not row&(1<<(4-x)):x+=1;continue
   start=x
   while x<5 and row&(1<<(4-x)):x+=1
   l=50+start*100;r=50+x*100;b=(6-y)*100;t=b+100
   contours.append([(l,b),(l,t),(r,t),(r,b)])
 pts=[p for contour in contours for p in contour]
 if pts:
  g=P('hhhhh',len(contours),min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts))
  g+=b''.join(P('H',4*(i+1)-1) for i in range(len(contours)))+P('H',0)+bytes([1]*len(pts))
  for j in (0,1):
   prev=0
   for p in pts:g+=P('h',p[j]-prev);prev=p[j]
 else:g=P('hhhhhH',0,0,0,0,0,0)
 g+=b'\0'*((-len(g))%4);glyphs.append(g);loca.append(loca[-1]+len(g));metrics.append(P('Hh',600,50 if pts else 0))
n=len(chars);mapping={ord(c):i for i,c in enumerate(chars) if c!='\uffff'}
codes=sorted(mapping)+[0xffff];seg=len(codes);pow2=2**(seg.bit_length()-1)
sub=P('HHHHHHH',4,16+8*seg,0,2*seg,2*pow2,pow2.bit_length()-1,2*seg-2*pow2)+b''.join(P('H',c) for c in codes)+P('H',0)+b''.join(P('H',c) for c in codes)+b''.join(P('H',(mapping.get(c,0)-c)&65535) for c in codes)+b'\0\0'*seg
cmap=P('HHHHI',0,1,3,1,12)+sub
names=[(1,'Meow Pixel'),(2,'Regular'),(3,'Meow Pixel 1.0'),(4,'Meow Pixel Regular'),(5,'Version 1.0'),(6,'MeowPixel-Regular')]
st=b'';recs=b''
for i,txt in names:
 b=txt.encode('utf-16be');recs+=P('HHHHHH',3,1,0x409,i,len(b),len(st));st+=b
name=P('HHH',0,len(names),6+12*len(names))+recs+st
now=int(time.time())+2082844800
head=P('IIIIHHQQhhhhHHhhh',0x10000,0x10000,0,0x5F0F3CF5,3,1000,now,now,0,0,550,700,0,8,2,1,0)
hhea=P('IhhhHhhhhhhhhhhhH',0x10000,800,-100,100,600,0,50,550,1,0,0,0,0,0,0,0,n)
maxp=P('I'+'H'*14,0x10000,n,140,35,0,0,2,0,0,0,0,0,0,0,0)
os2=P('HhHHHhhhhhhhhhh',0,600,400,5,0,650,600,0,75,650,600,0,350,50,250)+P('h',0)+b'\0'*10+P('IIII',1,0,0,0)+b'MEOW'+P('HHHhhhHH',0x40,32,0xffff,800,-100,100,800,100)
post=P('IIhhIIIII',0x30000,0,-75,50,1,0,0,0,0)
tables={'head':head,'hhea':hhea,'maxp':maxp,'hmtx':b''.join(metrics),'loca':b''.join(P('I',v) for v in loca),'glyf':b''.join(glyphs),'cmap':cmap,'name':name,'OS/2':os2,'post':post}
def checksum(b):
 b+=b'\0'*((-len(b))%4);return sum(s.unpack('>'+str(len(b)//4)+'I',b))&0xffffffff
tags=sorted(tables);m=len(tags);pw=2**(m.bit_length()-1);header=P('IHHHH',0x10000,m,pw*16,pw.bit_length()-1,m*16-pw*16);off=12+16*m;directory=b'';payload=b'';offsets={}
for k in tags:
 b=tables[k];offsets[k]=off;directory+=k.encode()+P('III',checksum(b),off,len(b));padded=b+b'\0'*((-len(b))%4);payload+=padded;off+=len(padded)
font=bytearray(header+directory+payload);font[offsets['head']+8:offsets['head']+12]=P('I',(0xB1B0AFBA-checksum(font))&0xffffffff)
out=pathlib.Path(__file__).resolve().parents[1]/'assets/fonts/meow-pixel.ttf';out.write_bytes(font);print(out,len(font))

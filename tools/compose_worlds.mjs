// Four independent original MIDI-style themes for future Meow Mayhem arenas.
// Run: node tools/compose_worlds.mjs (optional FFmpeg for MP3; otherwise WAV).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const sr=32000,tau=2*Math.PI,hz=n=>440*2**((n-69)/12);
const worlds=[
 {
  id:'living-room',title:'Cushion Caper',bpm:124,seed:88421,feel:'funk',lead:'reed',
  chords:[[55,59,62,66],[52,55,59,62],[48,55,59,64],[50,57,60,66],[55,59,62,64],[59,62,66,69],[48,55,59,62],[50,57,60,66],
          [52,55,59,64],[57,60,64,67],[50,57,60,66],[55,59,62,66],[48,55,59,64],[59,62,66,69],[57,60,64,67],[50,57,60,66]],
  lines:[
   '.5:67:.45 1:71:.7 2:69:.4 2.5:67:.45 3.25:62:.6',
   '0:64:.65 1:67:.45 1.5:71:.75 2.75:69:.45 3.25:67:.45',
   '.25:64:.65 1.25:67:.4 2:72:.75 3:71:.6',
   '0:69:.7 1:66:.45 1.5:64:.45 2.5:62:1',
   '0:67:.65 1:71:.5 1.75:74:.65 2.75:71:.5 3.5:69:.35',
   '0:66:.65 .75:69:.65 1.75:71:.9 3:74:.65',
   '0:72:1.15 1.5:67:.6 2.5:64:.6 3.5:67:.3',
   '0:66:.65 1:69:.7 2:67:.4 2.5:66:.45 3:62:.65',
   '0:71:1.35 1.75:67:.5 2.5:64:.8',
   '0:69:.6 .75:72:.6 1.75:76:1.1 3.25:72:.5',
   '0:74:1.1 1.5:72:.65 2.5:69:.85',
   '0:71:.75 1:67:.55 2:74:1.25',
   '0:72:.65 1:71:.5 1.5:67:.85 3:64:.55',
   '0:66:.6 .75:71:.65 1.75:74:.8 3:71:.7',
   '0:72:.75 1:69:.75 2:67:.75 3:64:.65',
   '0:66:.65 1:69:.65 2:74:.75 3:69:.65'
  ]
 },
 {
  id:'vet-clinic',title:'Waiting Room Rumble',bpm:140,seed:654229,feel:'sneak',lead:'softbrass',
  chords:[[45,52,55,60],[41,48,52,57],[50,57,60,65],[52,59,62,68],[45,52,55,60],[43,50,53,59],[41,48,57,60],[52,59,62,68],
          [48,55,59,64],[43,50,55,59],[45,52,60,64],[40,47,55,59],[50,57,60,65],[41,48,52,57],[47,53,57,62],[52,59,62,68]],
  lines:[
   '0:60:.4 .75:64:.5 1.5:63:.3 2:64:.7 3:57:.8',
   '0:60:.7 1:65:.5 1.75:64:.7 3:60:.65',
   '.5:62:.5 1.25:65:.5 2:69:.8 3:67:.7',
   '0:68:.65 1:65:.4 1.5:64:.6 2.5:62:.45 3.25:64:.55',
   '0:69:.6 .75:67:.45 1.5:64:.9 3:60:.7',
   '0:62:.7 1:67:.55 1.75:65:.55 2.75:62:.8',
   '0:60:.5 .75:65:.5 1.5:69:.8 3:65:.6',
   '0:68:.55 1:71:.55 2:69:.55 3:64:.7',
   '0:67:.6 .75:72:.75 2:71:.55 3:67:.7',
   '0:67:.6 1:71:.5 1.75:74:.75 3:71:.5',
   '0:72:1 1.5:69:.75 2.75:64:.7',
   '0:67:.7 1:64:.4 1.5:59:.9 3:62:.7',
   '0:65:.5 .75:69:.65 1.75:72:.9 3:69:.7',
   '0:72:.6 1:69:.6 2:65:.75 3:64:.6',
   '0:62:.7 1:65:.6 2:69:.5 3:65:.8',
   '0:64:.75 1:68:.5 2:71:.6 3:68:.7'
  ]
 },
 {
  id:'midnight-matsuri',title:'Lantern Dash',bpm:134,seed:984241,feel:'lantern',lead:'flute',
  chords:[[52,59,62,67],[48,55,59,64],[55,62,66,71],[50,57,62,66],[52,59,62,67],[48,55,59,64],[45,52,55,60],[47,54,57,63],
          [55,62,66,71],[50,57,62,69],[52,59,62,67],[48,55,59,64],[45,52,60,64],[50,57,62,66],[48,55,59,64],[47,54,57,63]],
  lines:[
   '0:64:1 1.5:67:.7 2.5:71:.9',
   '0:69:.65 1:67:.85 2.25:64:1.25',
   '.5:67:.55 1.25:71:.65 2.25:74:1.25',
   '0:69:.9 1.25:66:.6 2.5:64:1.05',
   '0:64:.55 .75:67:.55 1.5:69:.5 2.25:71:1.25',
   '0:76:1.1 1.5:74:.65 2.5:71:.9',
   '0:69:.7 1:67:.65 2:64:.8 3:67:.6',
   '0:66:.9 1.5:64:.6 2.5:63:.95',
   '0:71:1.6 2:74:.6 3:76:.7',
   '0:74:.8 1.25:71:.6 2.25:69:1.3',
   '0:67:.65 1:71:.6 2:76:1.5',
   '0:74:1.1 1.5:71:.7 2.75:67:.8',
   '0:69:.65 1:72:.5 1.75:76:1.25 3.5:74:.35',
   '0:74:.85 1.25:69:.65 2.5:66:1',
   '0:67:.75 1:64:.65 2:67:.55 3:71:.7',
   '0:69:.8 1:66:.7 2:63:.8 3:66:.65'
  ]
 },
 {
  id:'mochi-workshop',title:'Sugar Sprint',bpm:136,seed:184233,feel:'bounce',lead:'mallet',
  chords:[[48,55,60,64],[45,52,55,60],[50,57,60,65],[43,50,53,59],[52,55,59,62],[45,52,55,60],[41,48,52,57],[43,50,53,59],
          [41,48,52,57],[43,50,55,59],[48,55,59,64],[45,52,55,60],[50,57,60,65],[52,55,59,62],[41,48,52,57],[43,50,53,59]],
  lines:[
   '0:64:.55 .75:67:.5 1.5:72:.75 2.75:67:.45 3.25:69:.55',
   '0:69:.65 1:64:.55 1.75:67:.65 3:72:.7',
   '0:65:.65 1:69:.45 1.5:72:.8 3:70:.6',
   '0:67:.85 1.25:65:.6 2.25:62:.9',
   '0:67:.55 .75:71:.6 1.5:74:.65 2.75:71:.8',
   '0:72:.75 1:69:.75 2.25:67:.6 3.25:64:.5',
   '0:65:.6 .75:69:.6 1.5:72:1.0 3:69:.7',
   '0:67:.55 1:71:.6 2:74:.7 3:71:.6',
   '0:72:1.2 1.5:69:.45 2:65:.7 3:69:.65',
   '0:71:.6 .75:74:.7 2:72:.7 3:67:.65',
   '0:76:1.25 1.5:74:.55 2.5:72:.9',
   '0:69:.8 1.25:72:.8 2.5:67:.8',
   '0:65:.6 .75:69:.7 1.75:72:.55 2.75:74:.85',
   '0:71:.7 1:67:.45 1.75:64:.9 3:67:.65',
   '0:69:.6 1:72:.6 2:77:.75 3:76:.65',
   '0:74:.6 1:71:.5 1.75:67:.7 3:62:.75'
  ]
 }
];
function render(w,dir){
 const {bpm,feel}=w,beat=60/bpm,bars=24,N=Math.round(bars*4*beat*sr);
 const left=new Float32Array(N),right=new Float32Array(N);let seed=w.seed;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
 const out=(i,v,pan)=>{i=((i%N)+N)%N;left[i]+=v*Math.sqrt((1-pan)*.5);right[i]+=v*Math.sqrt((1+pan)*.5)};
 function voice(at,d,n,kind,vol,pan=0){
  const start=Math.round(at*beat*sr),len=d*beat,f=hz(n);
  const attack={lead:.026,bass:.012,keys:.008,pad:.14,pluck:.006}[kind];
  const release={lead:.10,bass:.055,keys:.20,pad:.22,pluck:.11}[kind];
  for(let i=0;i<Math.round((len+release)*sr);i++){
   const t=i/sr,p=tau*f*t,env=Math.min(1,t/attack)*(t<=len?1:Math.max(0,1-(t-len)/release));
   let v=0;
   if(kind==='lead'){
    const ph=p+.055*Math.sin(tau*5*t);
    if(w.lead==='reed')v=.78*Math.sin(ph+.48*Math.sin(2*ph))+.11*Math.sin(2*ph)+.11*Math.sin(3*ph)*Math.exp(-t*3);
    if(w.lead==='softbrass')v=.72*Math.sin(ph+(.46+.3*Math.exp(-t*6))*Math.sin(ph))+.17*Math.sin(2*ph)+.08*Math.sin(3*ph);
    if(w.lead==='flute')v=.87*Math.sin(ph+.28*Math.sin(2*ph))+.09*Math.sin(2*ph)+.04*Math.sin(3*ph);
    if(w.lead==='mallet')v=(.80*Math.sin(ph+.48*Math.exp(-t*8)*Math.sin(2*ph))+.15*Math.sin(2*ph)*Math.exp(-t*5))*(.62+.38*Math.exp(-t*4));
    v*=.83+.17*Math.exp(-t*5);
   }else if(kind==='bass'){
    v=(.79*Math.sin(p+.30*Math.exp(-t*8)*Math.sin(2*p))+.19*Math.sin(2*p)+.09*Math.sin(3*p))*(.77+.23*Math.exp(-t*7));
   }else if(kind==='keys'){
    v=(.73*Math.sin(p+.62*Math.exp(-t*8)*Math.sin(2*p))+.18*Math.sin(p*2)*Math.exp(-t*5)+.07*Math.sin(p*3)*Math.exp(-t*12))*Math.exp(-t*1.9);
   }else if(kind==='pad'){
    v=.47*Math.sin(p+.22*Math.sin(2*p))+.27*Math.sin(p*1.002)+.18*Math.sin(p*.998)+.08*Math.sin(2*p);
   }else{
    v=(.76*Math.sin(p+.43*Math.exp(-t*15)*Math.sin(2*p))+.15*Math.sin(2*p)+.09*Math.sin(3*p))*Math.exp(-t*7);
   }
   const sample=v*env*vol;out(start+i,sample,pan);
   if(kind==='lead'||kind==='keys')out(start+i+Math.round(.75*beat*sr),sample*(feel==='lantern'?.19:.12),-pan*.75);
  }
 }
 function drum(at,kind,vol,pan=0){
  const start=Math.round(at*beat*sr),len={kick:.20,snare:.17,hat:.072,tom:.16}[kind];let low=0;
  for(let i=0;i<len*sr;i++){
   const t=i/sr,n=noise();low+=.21*(n-low);let v;
   if(kind==='kick')v=Math.sin(tau*(49*t+84*(1-Math.exp(-t*30))/30))*Math.exp(-t*23)+.09*n*Math.exp(-t*100);
   else if(kind==='snare')v=(.61*low+.17*(n-low)+.22*Math.sin(tau*170*t)*Math.exp(-t*25))*Math.exp(-t*28);
   else if(kind==='tom')v=Math.sin(tau*(95*t+24*(1-Math.exp(-t*30))/30))*Math.exp(-t*24);
   else v=(n-low)*Math.exp(-t*65)*.55;
   out(start+i,v*vol*Math.min(1,t/.002),pan);
  }
 }
 const groove={
  funk:{bass:[[0,0,.65],[.75,12,.3],[1.5,0,.34],[2,7,.55],[2.75,12,.4],[3.5,0,.35]],keys:[.5,1.75,2.5,3.5],kick:[0,1.5,2.75],hat:[0,.5,1,1.5,2,2.5,3,3.5],pad:.027},
  sneak:{bass:[[0,0,.4],[.5,0,.4],[1.5,12,.32],[2,7,.5],[3,0,.36],[3.5,7,.35]],keys:[0,1.25,2.5,3.5],kick:[0,2,3.25],hat:[.5,1,1.5,2.5,3,3.5],pad:.035},
  lantern:{bass:[[0,0,.9],[1,7,.7],[2,12,.7],[3,7,.65]],keys:[.5,1.5,2.5,3.5],kick:[0,2],hat:[.5,1.5,2.5,3.5],pad:.048},
  bounce:{bass:[[0,0,.5],[.75,12,.4],[1.5,7,.35],[2,0,.5],[2.75,7,.4],[3.5,12,.35]],keys:[.25,1.25,2.25,3.25],kick:[0,1.75,2.5],hat:[0,.5,1,1.5,2,2.5,3,3.5],pad:.032}
 }[feel];
 for(let b=0;b<bars;b++){
  const a=b*4,j=b<16?b:b-16,ch=w.chords[j],root=ch[0]-12,chorus=b>=8&&b<16,reprise=b>=16;
  const line=w.lines[j].split(' ').map(x=>x.split(':').map(Number));
  for(const [q,n,d] of line){
   voice(a+q,d,n,'lead',chorus?.18:.16,-.10);
   if(reprise&&q<2&&n>=64)voice(a+q,d*.8,n-12,'keys',.05,.48);
  }
  for(let k=1;k<4;k++){
   const n=ch[k];voice(a,3.8,n,'pad',groove.pad+(chorus?.009:0),k===1?-.55:.48);
   for(const q of groove.keys)voice(a+q,feel==='lantern'?.6:.32,n,'keys',.035,k===1?-.58:.42);
  }
  for(const [q,delta,d] of groove.bass)voice(a+q,d,root+delta,'bass',.15);
  for(const q of groove.hat)drum(a+q,'hat',q%1?.042:.032,.38);
  for(const q of groove.kick)drum(a+q,'kick',feel==='lantern'?.16:.18);
  for(const q of [1,3])drum(a+q,'snare',feel==='lantern'?.13:.18,-.12);
  if(feel==='lantern')for(const q of [1.5,3.5])drum(a+q,'tom',.105,.18);
  if(chorus||reprise){
   const qs=feel==='lantern'?[.75,1.5,2.75,3.5]:[.25,1.25,2.25,3.25];
   for(let k=0;k<4;k++)voice(a+qs[k],.26,ch[[2,3,1,2][k]]+12,'pluck',.039,.50);
  }
 }
 const buf=Buffer.alloc(44+N*4);buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*4,40);
 let peak=0,sum=0;
 for(let i=0;i<N;i++)for(let c=0;c<2;c++){const v=Math.tanh((c?right:left)[i]*1.65)*.92;peak=Math.max(peak,Math.abs(v));sum+=v*v;buf.writeInt16LE(Math.round(v*32767),44+i*4+c*2)}
 const wav=path.join(dir,w.id+'.wav'),mp3=path.join(dir,w.id+'.mp3');
 fs.writeFileSync(wav,buf);
 const res=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',wav,'-c:a','libmp3lame','-q:a','3','-metadata','title='+w.title,mp3]);
 if(res.status===0)fs.unlinkSync(wav);else if(fs.existsSync(mp3))fs.unlinkSync(mp3);
 console.log(w.title,(N/sr).toFixed(2)+'s', 'peak='+peak.toFixed(3),'RMS='+Math.sqrt(sum/(2*N)).toFixed(3),res.status===0?mp3:wav);
}
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/audio/worlds');fs.mkdirSync(dir,{recursive:true});
for(const w of worlds)render(w,dir);

// Original Meow Mayhem composition: "Moonlit Paws".
// 24 bars of MIDI-style melodic arcade music, entirely synthesized offline.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const sr=32000,bpm=132,beat=60/bpm,bars=24,N=Math.round(bars*4*beat*sr),tau=2*Math.PI;
const left=new Float32Array(N),right=new Float32Array(N);
const hz=n=>440*2**((n-69)/12);
let seed=423187;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
const chords=[
 [50,57,60,65],[46,53,60,62],[53,57,60,64],[48,55,60,64],
 [50,57,60,65],[46,53,57,62],[43,50,53,58],[45,52,55,61],
 [53,60,64,69],[48,55,60,64],[50,57,60,65],[46,53,57,62],
 [43,50,58,62],[50,57,60,65],[46,53,60,62],[48,55,60,64],
 [50,57,60,65],[48,55,60,64],[46,53,57,62],[45,52,55,61],
 [43,50,58,62],[46,53,57,62],[45,52,55,61],[45,52,57,61]
];
// Each entry: beat offset, MIDI note, duration in beats.
const motifs=[
 [[.5,65,.75],[1.5,69,.9],[2.5,67,.4],[3,64,.85]],
 [[0,65,1.3],[1.5,62,.45],[2,60,.75],[3,62,.75]],
 [[0,64,.75],[1,67,.45],[1.5,69,1.4],[3.25,72,.5]],
 [[0,67,1.4],[1.5,65,.75],[2.5,64,.5],[3,60,.7]],
 [[0,62,.75],[1,65,.75],[2,69,.75],[3,72,.75]],
 [[0,70,.9],[1.25,69,.45],[1.75,65,.9],[3,62,.8]],
 [[.5,67,.5],[1,65,.75],[2,62,.9],[3,65,.75]],
 [[0,64,.9],[1,61,.9],[2,64,.65],[3,69,.8]],
 [[0,72,1.65],[2,69,.75],[3,67,.75]],
 [[0,64,.85],[1,67,.85],[2,72,1.25],[3.5,71,.4]],
 [[0,69,1.3],[1.5,65,.75],[2.5,67,.5],[3,69,.75]],
 [[0,70,.75],[1,72,.75],[2,65,1.5]],
 [[0,67,.75],[1,74,.7],[2,72,.75],[3,70,.75]],
 [[0,69,1.5],[1.75,65,.45],[2.5,62,1.25]],
 [[0,65,.85],[1,69,.85],[2,70,.65],[3,72,.75]],
 [[0,67,1.4],[1.75,64,.75],[2.75,60,.9]],
 [[0,65,.45],[.5,69,.85],[1.5,67,.55],[2.25,65,.45],[3,62,.8]],
 [[0,64,.75],[1,67,.5],[1.5,72,.9],[3,67,.75]],
 [[0,65,1.25],[1.5,62,.75],[2.5,65,.45],[3,69,.7]],
 [[0,64,.75],[1,61,.7],[2,64,.75],[3,67,.7]],
 [[0,70,1.0],[1.5,67,.5],[2,65,.7],[3,62,.7]],
 [[0,65,.7],[1,69,.7],[2,72,1.25],[3.5,70,.4]],
 [[0,69,.8],[1,67,.7],[2,64,1.1],[3.25,61,.5]],
 [[0,64,.85],[1,67,.75],[2,69,1.2]]
];
function out(i,v,pan){i=((i%N)+N)%N;left[i]+=v*Math.sqrt((1-pan)*.5);right[i]+=v*Math.sqrt((1+pan)*.5)}
function voice(at,d,n,kind,vol,pan=0){
 const start=Math.round(at*beat*sr),len=d*beat,f=hz(n);
 const attack={lead:.033,bass:.012,keys:.008,pad:.14,pluck:.006}[kind];
 const release={lead:.09,bass:.055,keys:.20,pad:.22,pluck:.11}[kind];
 for(let i=0;i<Math.round((len+release)*sr);i++){
  const t=i/sr,p=tau*f*t,env=Math.min(1,t/attack)*(t<=len?1:Math.max(0,1-(t-len)/release));
  let v=0;
  if(kind==='lead'){
   const ph=p+.055*Math.sin(tau*5*t);
   v=.77*Math.sin(ph+(.46+.25*Math.exp(-t*7))*Math.sin(ph*2))+.15*Math.sin(ph*2)+.08*Math.sin(ph*3);
   v*=.83+.17*Math.exp(-t*5);
  }else if(kind==='bass'){
   v=.79*Math.sin(p+.30*Math.exp(-t*8)*Math.sin(2*p))+.19*Math.sin(2*p)+.09*Math.sin(3*p);
   v*=.77+.23*Math.exp(-t*7);
  }else if(kind==='keys'){
   v=(.73*Math.sin(p+.62*Math.exp(-t*8)*Math.sin(2*p))+.18*Math.sin(p*2)*Math.exp(-t*5)+.07*Math.sin(p*3)*Math.exp(-t*12))*Math.exp(-t*1.9);
  }else if(kind==='pad'){
   v=.47*Math.sin(p+.22*Math.sin(2*p))+.27*Math.sin(p*1.002)+.18*Math.sin(p*.998)+.08*Math.sin(2*p);
  }else{
   v=(.76*Math.sin(p+.43*Math.exp(-t*15)*Math.sin(2*p))+.15*Math.sin(2*p)+.09*Math.sin(3*p))*Math.exp(-t*7);
  }
  const sample=v*env*vol;out(start+i,sample,pan);
  if(kind==='lead'||kind==='keys')out(start+i+Math.round(.75*beat*sr),sample*.13,-pan*.75);
 }
}
function drum(at,kind,vol,pan=0){
 const start=Math.round(at*beat*sr),len={kick:.20,snare:.17,hat:.072}[kind];let low=0;
 for(let i=0;i<len*sr;i++){
  const t=i/sr,w=noise();low+=.21*(w-low);let v;
  if(kind==='kick')v=Math.sin(tau*(49*t+84*(1-Math.exp(-t*30))/30))*Math.exp(-t*23)+.09*w*Math.exp(-t*100);
  else if(kind==='snare')v=(.61*low+.17*(w-low)+.22*Math.sin(tau*170*t)*Math.exp(-t*25))*Math.exp(-t*28);
  else v=(w-low)*Math.exp(-t*65)*.55;
  out(start+i,v*vol*Math.min(1,t/.002),pan);
 }
}
for(let b=0;b<bars;b++){
 const a=b*4,ch=chords[b],root=ch[0]-12,chorus=b>=8&&b<16;
 for(const [q,n,d] of motifs[b])voice(a+q,d,n,'lead',chorus?.18:.16,-.10);
 // A held harmony gives the melody room, with syncopated electric-piano stabs.
 for(let k=1;k<4;k++){
   const n=ch[k];voice(a,3.8,n,'pad',chorus?.047:.038,k===1?-.55:.48);
   for(const q of [.5,1.75,3])voice(a+q,.50,n,'keys',.042,k===1?-.58:.42);
 }
 for(const [q,n,d] of [[0,root,.72],[.75,root,.24],[1.5,root+12,.35],[2,ch[1]-12,.68],[2.75,root,.30],[3.5,root+12,.35]])voice(a+q,d,n,'bass',.15);
 for(const q of [0,.5,1,1.5,2,2.5,3,3.5])drum(a+q,'hat',q%1?.040:.058,.38);
 for(const q of [0,2,2.75])drum(a+q,'kick',.18);
 for(const q of [1,3])drum(a+q,'snare',.19,-.12);
 if(chorus||b>=16)for(const [q,k] of [[.25,2],[1.25,3],[2.25,1],[3.25,2]])voice(a+q,.34,ch[k]+12,'pluck',.045,.50);
}
const buf=Buffer.alloc(44+N*4);buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*4,40);
let peak=0,sum=0;
for(let i=0;i<N;i++)for(let c=0;c<2;c++){const v=Math.tanh((c?right:left)[i]*1.65)*.92;peak=Math.max(peak,Math.abs(v));sum+=v*v;buf.writeInt16LE(Math.round(v*32767),44+i*4+c*2)}
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/audio');
const wav=path.join(dir,'arena.wav'),mp3=path.join(dir,'arena.mp3');fs.writeFileSync(wav,buf);
// Optional local compression; WAV remains the reproducible source/fallback.
const res=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',wav,'-c:a','libmp3lame','-q:a','3',mp3]);
if(res.status===0)fs.unlinkSync(wav);else if(fs.existsSync(mp3))fs.unlinkSync(mp3);
console.log('Moonlit Paws:',(N/sr).toFixed(2)+'s', 'peak='+peak.toFixed(3),'RMS='+Math.sqrt(sum/(2*N)).toFixed(3),res.status===0?mp3:wav);

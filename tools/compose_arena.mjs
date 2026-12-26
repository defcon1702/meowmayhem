// Original composition for Meow Mayhem: "Koi & Sakura Rush".
// A 16-bar, 148 BPM chiptune with original melody, bass and counterpoint.
// Deterministic synthesis; no samples, external melodies or music services.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const sr=22050,bpm=148,beat=60/bpm,bar=beat*4,bars=16,duration=bar*bars,N=Math.round(duration*sr),mix=new Float32Array(N);
const hz=n=>440*2**((n-69)/12),tau=2*Math.PI;let seed=1234567;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
// pitches use MIDI, each phrase is 8 eighth notes; null is a deliberate rest.
const melody=[
 [76,79,81,79,76,74,72,null],[74,76,79,76,74,71,69,null],
 [72,76,77,79,81,79,77,76],[74,77,79,74,72,null,71,null],
 [76,79,84,81,79,76,74,72],[74,77,81,79,77,74,72,null],
 [72,76,79,81,84,81,79,76],[74,77,76,74,71,74,72,null],
 [81,84,86,84,81,79,76,null],[79,81,84,81,79,77,74,null],
 [77,81,84,86,84,81,77,76],[74,77,79,81,79,76,74,null],
 [76,79,81,84,79,81,76,74],[77,81,84,81,77,76,74,null],
 [72,76,79,81,79,76,72,74],[77,74,71,74,72,72,null,null]
];
const chords=[[48,52,55],[43,47,50],[45,48,52],[41,45,48],[48,52,55],[46,50,53],[45,48,52],[43,47,50],[45,48,52],[41,45,48],[50,53,57],[43,47,50],[48,52,55],[41,45,48],[43,47,50],[48,52,55]];
function add(start,len,n,kind,vol){const f=hz(n),startI=Math.round(start*sr),count=Math.round(len*sr);for(let i=0;i<count&&startI+i<N;i++){const t=i/sr,rel=t/len,env=Math.min(1,t/.006)*Math.min(1,(len-t)/.018)*(kind==='pluck'?Math.exp(-rel*2.8):.96-.38*rel);let v=0;
 if(kind==='lead'){// softened variable duty pulse; harmonics limited for a crisp, non-harsh tone
   const duty=.30+.05*Math.sin(t*8);for(let h=1;h<=7&&h*f<sr*.43;h++)v+=Math.sin(tau*h*f*t)*Math.sin(Math.PI*h*duty)/(h*1.6);v*=1.25;
 }else if(kind==='bass'){v=2/Math.PI*Math.asin(Math.sin(tau*f*t));v=.85*v+.15*Math.sin(tau*2*f*t)}else if(kind==='pluck'){v=.8*Math.sin(tau*f*t+1.6*Math.exp(-t*14)*Math.sin(tau*f*2*t))+.20*Math.sin(tau*f*t*2)}
 mix[startI+i]+=v*env*vol;}}
function drum(start,kind,vol){const len=kind==='kick'?.13:kind==='snare'?.10:.045,offset=Math.round(start*sr);for(let i=0;i<len*sr&&offset+i<N;i++){const t=i/sr,env=Math.exp(-t/(len*.23))*Math.min(1,t/.002);let v=kind==='kick'?Math.sin(tau*(52*t+95*(1-Math.exp(-t*25))/25)) :kind==='snare'?.8*noise()+.2*Math.sin(tau*175*t):noise()*.75;mix[offset+i]+=v*vol*env;}}
for(let b=0;b<bars;b++){const at=b*bar,ch=chords[b];for(let q=0;q<8;q++){const t=at+q*beat/2,n=melody[b][q];if(n!==null)add(t,beat*.43,n,'lead',.17);if(q%2===0){const bass=ch[q===4?2:0]-12;add(t,beat*.77,bass,'bass',.15)}else add(t,beat*.34,ch[q%3]+12,'pluck',.08);drum(t,'hat',q%2?.035:.055);if(q===0||q===4)drum(t,'kick',.19);if(q===2||q===6)drum(t,'snare',.10);}
 // short syncopated counterline; the second half answers the main motif
 for(const [q,n] of [[1.5,ch[1]+24],[3.5,ch[2]+24],[5.5,ch[1]+24]])add(at+q*beat/2,beat*.19,n,'pluck',b<8?.055:.073);
}
const buf=Buffer.alloc(44+N*2);buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*2,40);
let peak=0,sum=0;for(let i=0;i<N;i++){const fade=Math.min(1,i/(sr*.004),(N-1-i)/(sr*.008));const v=Math.tanh(mix[i]*1.35)*.82*fade;peak=Math.max(peak,Math.abs(v));sum+=v*v;buf.writeInt16LE(Math.round(v*32767),44+2*i)}
const dest=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/audio/arena.wav');fs.writeFileSync(dest,buf);console.log('Original soundtrack:',duration.toFixed(2)+'s', 'peak='+peak.toFixed(3),'RMS='+Math.sqrt(sum/N).toFixed(3), dest);

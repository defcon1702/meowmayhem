// Sound effects, synthesised with Web Audio.
import {settings,volume} from './settings.js';
let audioCtx=null, lastBurst=-Infinity;
export let masterGain=null;
export const SOUND_GAIN=.24;
// Original procedural effects from v0.1, remixed with short layered retro waveforms.
export function sound(kind,level=1){
 if(!settings.sound.on)return;
 try{
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume();
  if(!masterGain){masterGain=audioCtx.createGain();masterGain.gain.value=SOUND_GAIN*volume('sound');const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;masterGain.connect(limiter);limiter.connect(audioCtx.destination)}
  const t=audioCtx.currentTime;
  const tone=(freq,end,dur,type='square',amp=.13,delay=0)=>{
   const o=audioCtx.createOscillator(),g=audioCtx.createGain(),at=t+delay;o.type=type;o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(30,end),at+dur);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(amp*level,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g);g.connect(masterGain);o.start(at);o.stop(at+dur+.01);
  };
  if(kind==='burst'){
   if(t-lastBurst<.045)return;lastBurst=t;
   // short low-frequency noise + pitched impact, not a sustained tone
   const len=Math.floor(audioCtx.sampleRate*.24),buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),a=buf.getChannelData(0);let v=0;
   for(let i=0;i<len;i++){if(i%10===0)v=Math.random()*2-1;a[i]=v*Math.pow(1-i/len,2.4)}
   const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=buf;filter.type='lowpass';filter.frequency.setValueAtTime(2100,t);filter.frequency.exponentialRampToValueAtTime(180,t+.24);g.gain.value=.38*level;src.connect(filter);filter.connect(g);g.connect(masterGain);src.start(t);
   tone(155,43,.23,'triangle',.38);tone(95,40,.12,'square',.10);
  }else if(kind==='place'){tone(330,145,.085,'triangle',.22);tone(720,460,.045,'square',.07)}
  else if(kind==='pick'){tone(740,860,.075,'square',.14);tone(1040,1320,.10,'triangle',.24,.045)}
  else if(kind==='hit'){tone(370,130,.18,'square',.10);tone(520,175,.14,'triangle',.22)}
  else if(kind==='laser'){tone(1250,330,.18,'square',.09);tone(560,200,.15,'triangle',.10)}
  else if(kind==='throw'){tone(520,900,.09,'triangle',.14)}
  else if(kind==='stun'){tone(880,440,.12,'square',.08);tone(660,330,.16,'triangle',.16,.05)}
  else if(kind==='flap'){tone(300,520,.05,'square',.08);tone(520,300,.07,'triangle',.16,.05)}
  else if(kind==='mega'){tone(220,110,.14,'triangle',.26);tone(880,1320,.12,'square',.07,.03)}
  else if(kind==='curse'){tone(620,310,.16,'square',.08);tone(466,233,.2,'triangle',.16,.07)}
  else if(kind==='kick'){tone(260,150,.06,'triangle',.22);tone(640,420,.05,'square',.07,.015)}
  else if(kind==='nudge'){tone(210,120,.07,'triangle',.20);tone(420,300,.05,'square',.05,.02)}
  else if(kind==='bark'){tone(160,77,.105,'triangle',.18);tone(250,110,.07,'square',.09,.05)}
  else if(kind==='win'){tone(480,720,.16,'triangle',.19);tone(840,1020,.20,'square',.10,.12)}
  else{tone(500,820,.09,'square',.12)}
 }catch(e){}
}

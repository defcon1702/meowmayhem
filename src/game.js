import {DROPS,NAMES,COLORS,DEFAULT_WORLD,worldFlaps,validWorld,WORLD_IDS,W,H,clamp,createPlayer,dist,cell,resolveWorld,OX,TILE,OY,rand,DIRS,ROWS,COLS,ROLL_SPEED,position,ringPos,ghostAim,FUR_RANGE,STEP} from '../shared/index.ts';
import {options,game,hooks,makeBoard,actions,update,movement,place,castLaser} from './round.js';
import {t,worldName,worldShort,say,onLang} from './i18n.js';
import {settings,volume,boundAction,onSettings} from './settings.js';
import {PREVIEW_W,PREVIEW_H,drawWorldPreview,drawAlternateWorld,worldPreviewArt} from './world-art.js';
import {setCapturing,capturing,captureKey,setSettingsNote,renderSettings,settingsTab} from './settings-panel.js';
import {showMenu,showSetup,drawFront,showSplash,matchMenu,closeMatchMenu,openMatchMenu,renderPause,menuKey,currentScreen,padMenu,escapeText,syncScreen,screenEnter} from './menu.js';
export const $=id=>document.getElementById(id);
const canvas=$('board'), ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
// Game rules (which pickups drop, cat flaps, ghosts, dog) are remembered between visits. Whatever is stored is rebuilt from known names only.
const RULES_KEY='meow-mayhem.rules.v1';
function normalizeRules(r){r=r&&typeof r==='object'?r:{};return {off:Object.keys(DROPS).filter(t=>Array.isArray(r.off)&&r.off.includes(t)),flaps:r.flaps!==false,dog:r.dog!==false,ghosts:r.ghosts!==false}}
export function saveRules(){try{window.localStorage.setItem(RULES_KEY,JSON.stringify(normalizeRules(options)))}catch(e){}}
try{Object.assign(options,normalizeRules(JSON.parse(window.localStorage.getItem(RULES_KEY)||'null')))}catch(e){}
export const modeCounts={solo:3,coop:2,versus:2};
// One local ranking per mode: Koop counts team wins, others count cats.
const RANK_KEY='meow-mayhem.ranking.v1', RANK_MODES=['solo','coop','versus'];
const emptyRanking=()=>Object.fromEntries(RANK_MODES.map(m=>[m,{wins:Array(m==='coop'?2:4).fill(0),draws:0}]));
function normalizeRanking(raw){const result=emptyRanking();const num=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000?n:0;for(const m of RANK_MODES){const r=raw?.[m];result[m].wins=result[m].wins.map((_,i)=>num(r?.wins?.[i]));result[m].draws=num(r?.draws)}return result}
export let ranking=emptyRanking(),rankingPersistent=false,rankMode='coop',rankReturn='menu';
try{const store=window.localStorage;ranking=normalizeRanking(JSON.parse(store.getItem(RANK_KEY)||'null'));store.setItem(RANK_KEY,JSON.stringify(ranking));rankingPersistent=true}catch(e){}
function recordRound(mode,team){if(!RANK_MODES.includes(mode))return;const r=ranking[mode];if(team===null)r.draws++;else if(Number.isInteger(team)&&team>=0&&team<r.wins.length)r.wins[team]++;else return;try{window.localStorage.setItem(RANK_KEY,JSON.stringify(ranking));rankingPersistent=true}catch(e){rankingPersistent=false}}
function rankingRows(mode){const names=mode==='coop'?[t('team.0'),t('team.1')]:NAMES;const roles=mode==='coop'?['Cleo + Leo','CPU']:mode==='solo'?['P1','CPU','CPU','CPU']:['P1','P2','CPU','CPU'];return ranking[mode].wins.map((wins,i)=>({i,name:names[i],role:roles[i],wins})).sort((a,b)=>b.wins-a.wins||a.i-b.i).map((r,i,rows)=>({...r,rank:i&&r.wins===rows[i-1].wins?rows.findIndex(x=>x.wins===r.wins)+1:i+1}))}
function rankTotal(mode){const r=ranking[mode];return r.draws+r.wins.reduce((a,b)=>a+b,0)}
export function openRanking(){if(window.meowOnline?.active)return;if(state!=='menu'&&state!=='ended')return;rankReturn=state;rankMode=options.mode;state='leaderboard';renderRanking()}
export function closeRanking(){if(rankReturn==='ended'){state='ended';renderResult()}else showMenu()}
function rankSwitch(delta){rankMode=RANK_MODES[(RANK_MODES.indexOf(rankMode)+delta+3)%3];renderRanking()}
function renderRanking(){
 $('overlay').hidden=false;
 const rows=rankingRows(rankMode).map(r=>'<div class="rank-row"><span class="rank-num">'+r.rank+'.</span><span class="rank-color" style="background:'+COLORS[rankMode==='coop'?r.i*2:r.i]+'"></span><span class="rank-name">'+r.name+'<small>'+r.role+'</small></span><strong class="rank-wins">'+r.wins+'</strong></div>').join('');
 const r=ranking[rankMode];$('panel').innerHTML='<div class="eyebrow">'+t('rank.eyebrow')+'</div><h1>'+t('rank.title')+'</h1><div class="rank-tabs">'+RANK_MODES.map(m=>'<button class="mode '+(m===rankMode?'active':'')+'" data-rank="'+m+'" aria-pressed="'+(m===rankMode)+'">'+t('mode.'+m)+'</button>').join('')+'</div><div class="rank-summary"><span>'+t('rank.rounds',{n:rankTotal(rankMode)})+'</span><span>'+t('rank.draws',{n:r.draws})+'</span></div><div class="rank-caption">'+t('rank.wins')+'</div><div class="rank-table">'+rows+'</div><p class="hint">'+t(rankingPersistent?'rank.saved':'rank.session')+' · '+t('rank.hint')+'</p><button class="play" id="rank-back">'+t('btn.back')+'</button>';
 $('panel').querySelectorAll('[data-rank]').forEach(b=>b.onclick=()=>{rankMode=b.dataset.rank;renderRanking()});$('rank-back').onclick=closeRanking;
}
const SHAKE_TIME=.25, SHAKE_PIXELS=2;
export let activeWorld=DEFAULT_WORLD,flapsOn=true;game.flaps=worldFlaps(activeWorld);
export function setActiveWorld(id){const next=validWorld(id)?id:DEFAULT_WORLD;if(next!==activeWorld){activeWorld=next;game.flaps=flapsOn?worldFlaps(next):[];game.backgroundDirty=true}}
// Cat flaps can be switched off in the game rules; the arena then has none, in the rules and in the picture.
export function syncFlaps(on){if(on===flapsOn)return;flapsOn=on;game.flaps=on?worldFlaps(activeWorld):[];game.backgroundDirty=true}
export function worldPicker(value){return '<div class="world-label">'+t('menu.arena')+'</div><div class="world-picker">'+[...WORLD_IDS,'random'].map(id=>'<button class="world-card '+(id===value?'active':'')+'" data-world="'+id+'" aria-pressed="'+(id===value)+'" aria-label="'+worldName(id)+'"><canvas width="'+PREVIEW_W+'" height="'+PREVIEW_H+'" data-preview="'+id+'"></canvas><span>'+(id==='random'?t('world.random'):worldShort(id))+'</span></button>').join('')+'</div>'}
export function bindWorldPicker(panel,onSelect){panel.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>onSelect(b.dataset.world));panel.querySelectorAll('[data-preview]').forEach(c=>drawWorldPreview(c,c.dataset.preview));}
export function chooseWorld(id){if(id!=='random'&&!validWorld(id))return;options.world=id;if(id!=='random')setActiveWorld(id);showSetup()}
let accumulator=0, shakeFrame=null;
export let state='menu', toastUntil=0, winner='', last=performance.now();
export let previousPads=[], padSlots=[null,null], padUsed=[false,false], audioCtx=null, hudAt=0, hudMarkup='', ready=false, frameCache=null, shake=0, shakeStrength=0, lastBurst=-Infinity;
let masterGain=null;
const SOUND_GAIN=.24;
export const keys=new Set(), keyOrder=[];
export const imgs={}, cats=[], casts={}, art={}, poseCasts=[], dogPoses=[];
const load=(url)=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});
export function sprite(image,rect,threshold=165,maxSize=32){
 const [x,y,w,h]=rect, c=document.createElement('canvas');c.width=w;c.height=h;const cctx=c.getContext('2d');cctx.drawImage(image,x,y,w,h,0,0,w,h);
 let im=cctx.getImageData(0,0,w,h), d=im.data,l=w,t=h,r=-1,b=-1;
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let k=(yy*w+xx)*4;if(d[k+3]<threshold)d[k+3]=0;else{d[k+3]=255;l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);b=Math.max(b,yy);}}
 cctx.putImageData(im,0,0);if(r<0)return c;
 const res=document.createElement('canvas');const ratio=Math.min(maxSize/(r-l+1),maxSize/(b-t+1));res.width=Math.max(1,Math.round((r-l+1)*ratio));res.height=Math.max(1,Math.round((b-t+1)*ratio));const rc=res.getContext('2d');rc.imageSmoothingEnabled=false;rc.drawImage(c,l,t,r-l+1,b-t+1,0,0,res.width,res.height);return res;
}
// Cell of one cat (0-3) and direction (0-3) in the character sheet.
export function catRect(c,d){const xx=[0,385,725,1045,1456].map(v=>Math.round(v*imgs.cats.width/1456)),yy=[0,305,550,801,1088].map(v=>Math.round(v*imgs.cats.height/1088));return [xx[c],yy[d],xx[c+1]-xx[c],yy[d+1]-yy[d]]}
// Grid cats are drawn at their final size: whole 32 px cells, no trimming and no scaling.
// The sheet holds one block of four cats per pose: rest, lids half, lids closed, tail left, tail right, ear flicked.
function gridCell(c,d,pose=0){const s=document.createElement('canvas');s.width=s.height=32;s.getContext('2d').drawImage(imgs.cats32,(pose*4+c)*32,d*32,32,32,0,0,32,32);return s}
// Blinking, tail wagging and ear flicking are decoration: every cat has its own clock in this browser, nothing of it is part of the rules or the network.
// A cat does one of them at a time, so the sheet needs no mixed poses and the arena stays calm.
const BLINK_MS=210,calmMotion=(()=>{try{return window.matchMedia?.('(prefers-reduced-motion: reduce)')||null}catch(e){return null}})();
function lidFrame(ms){return ms<0||ms>=BLINK_MS?0:ms<60||ms>=150?1:2}
// Two swings of 130 ms per position; 1 is left, 2 is right.
const WAG_STEP=130,WAG_SWINGS=[1,0,2,0,1,0,2,0],WAG_MS=WAG_STEP*WAG_SWINGS.length;
function tailFrame(ms){return ms<0||ms>=WAG_MS?0:WAG_SWINGS[Math.floor(ms/WAG_STEP)]}
// Two flicks of 90 ms with a pause of 90 ms.
const EAR_STEP=90,EAR_MS=EAR_STEP*3;
function earFrame(ms){return ms<0||ms>=EAR_MS||Math.floor(ms/EAR_STEP)%2?0:1}
const GESTURE_MS={blink:BLINK_MS,tail:WAG_MS,ear:EAR_MS},gestures=Array.from({length:4},()=>({kind:'blink',at:0,again:false}));
// Pose block of cat i at time now (ms). After a gesture the cat rests 1.8 to 4.2 s, then blinks (half of the time), wags or flicks an ear; now and then a second blink follows at once.
function poseOf(i,now){
 const g=gestures[i];
 if(now>=g.at+GESTURE_MS[g.kind]){
  if(g.again){g.again=false;g.at=now+90}
  else{const r=Math.random();g.kind=r<.5?'blink':r<.75?'tail':'ear';g.at=now+1800+Math.random()*2400;g.again=g.kind==='blink'&&Math.random()<.18}
 }
 const ms=now-g.at;return g.kind==='blink'?lidFrame(ms):g.kind==='tail'?[0,3,4][tailFrame(ms)]:earFrame(ms)*5;
}
function applyLook(){const cast=casts[settings.look];if(!cast||cats[0]===cast[0])return;cats.splice(0,cats.length,...cast);if(ready)renderHUD(true)}
async function loadArt(){
 [imgs.cats,imgs.cats32,imgs.dog,imgs.items,imgs.tiles,imgs.garden,imgs.splash]=await Promise.all([ASSETS.cats,ASSETS.cats32,ASSETS.dog,ASSETS.items,ASSETS.tiles,ASSETS.garden,ASSETS.splash].map(load));
 imgs.garden=withoutPaintedClock(imgs.garden);
 imgs.worlds={};await Promise.all(Object.entries(ASSETS.worldImages||{}).map(async ([id,url])=>{imgs.worlds[id]=await load(url)}));
 const cast=cell=>Array.from({length:4},(_,c)=>Array.from({length:4},(_,d)=>cell(c,d)));
 casts.grid=cast(gridCell);poseCasts.push(casts.grid);for(let pose=1;pose<6;pose++)poseCasts.push(cast((c,d)=>gridCell(c,d,pose)));casts.classic=cast((c,d)=>sprite(imgs.cats,catRect(c,d),190,30));applyLook();
 // The dog sheet holds three poses (standing, step A, step B) in columns and the four directions in rows.
 for(let pose=0;pose<3;pose++)dogPoses.push(Array.from({length:4},(_,d)=>{const s=document.createElement('canvas');s.width=s.height=32;s.getContext('2d').drawImage(imgs.dog,pose*32,d*32,32,32,0,0,32,32);return s}));
 // Longest side in game pixels, so that nothing but the pulsing yarn ball is scaled again while drawing.
 const ART_SIZE={lantern:32,planter:30,crate:30,ball:28,charged:28};
 const boxes={lantern:[805,58,172,212],planter:[1125,59,208,210],crate:[126,333,188,190],rock:[440,332,222,189],ball:[782,343,213,181],charged:[1120,300,224,230],range:[102,575,216,190],fish:[450,578,201,181],laser:[770,596,240,161],speed:[1085,597,270,154],box:[446,833,196,185]};
 for(const [name,rect] of Object.entries(boxes))art[name]=sprite(imgs.tiles,rect,194,ART_SIZE[name]||22);
 art.cap=sprite(imgs.tiles,boxes.ball,194,22);
 // The newer pickups come from tools/item_sprites.py: one row of 22 px icons.
 ITEM_ICONS.forEach((name,k)=>{const s=document.createElement('canvas');s.width=s.height=22;s.getContext('2d').drawImage(imgs.items,k*22,0,22,22,0,0,22,22);art[name]=s});
 art.floor=imgs.tiles;
 frameCache=document.createElement('canvas');frameCache.width=W;frameCache.height=H;shakeFrame=document.createElement('canvas');shakeFrame.width=W;shakeFrame.height=H;
 ready=true;makeBoard(false);
 drawFront();showSplash();window.meowOnline?.autoResume();requestAnimationFrame(frame);
}
function humans(){return options.mode==='solo'?1:2}
export function cpuMin(){return options.mode==='versus'?0:1}
export function cpuMax(){return 4-humans()}
export function setMode(mode){modeCounts[options.mode]=options.cpu;options.mode=mode;options.cpu=clamp(modeCounts[mode],cpuMin(),cpuMax());showSetup()}
// Empty arena behind the menus; also forgets which gamepad belonged to whom.
export function resetBoard(){
 accumulator=0;shake=0;shakeStrength=0;padSlots.fill(null);setCapturing(null);
 game.players=Array.from({length:humans()+options.cpu},(_,i)=>createPlayer(i,i<humans(),options.mode==='coop'?(i<2?0:1):i));game.bombs=[];game.flames=[];game.items=[];game.particles=[];game.furballs=[];game.dog=null;game.laser=null;game.remaining=150;makeBoard(false);renderHUD(true);
}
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
export function rumble(b){
 if(settings.shake){shake=SHAKE_TIME;shakeStrength=SHAKE_PIXELS}
 if(!settings.rumble)return;
 playerPads(pads()).forEach((pad,i)=>{const p=game.players[window.meowOnline?.active?window.meowOnline.slot:i];if(!pad||!p?.alive)return;const proximity=1-clamp(dist(cell(p),b)/9,0,1),strength=.18+.65*proximity,duration=110+Math.round(100*proximity);
  try{const a=pad.vibrationActuator;if(a?.playEffect)Promise.resolve(a.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude:strength,weakMagnitude:Math.min(1,strength*.8+.15)})).catch(()=>{});else if(pad.hapticActuators?.[0]?.pulse)Promise.resolve(pad.hapticActuators[0].pulse(strength,duration)).catch(()=>{});}catch(e){}
 });
}
export function start(){if(window.meowOnline?.active){window.meowOnline.restart();return}if(!ready)return;window.meowShare?.clear();setActiveWorld(resolveWorld(options.world,activeWorld));syncFlaps(options.flaps!==false);accumulator=0;game.players=Array.from({length:humans()+options.cpu},(_,i)=>createPlayer(i,i<humans(),options.mode==='coop'?(i<2?0:1):i));makeBoard();game.bombs=[];game.flames=[];game.items=[];game.particles=[];game.furballs=[];game.laser=null;game.dog=null;game.dogAt=45;game.sim=0;game.remaining=150;game.nextBomb=1;shake=0;shakeStrength=0;padUsed.fill(false);state='playing';$('overlay').hidden=true;actions.forEach(a=>a.bomb=a.laser=false);keys.clear();keyOrder.length=0;sound('pick');renderHUD(true);toast({k:options.mode==='coop'?'start.coop':'start.go'},2);}
// Particles are cosmetic and exist only in the browser; the server engine reports a puff as an event.
export function puff(x,y,color,n=8){for(let j=0;j<n;j++){let a=Math.random()*Math.PI*2,s=10+Math.random()*32;game.particles.push({x:OX+(x+.5)*TILE,y:OY+(y+.5)*TILE,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.25+Math.random()*.35,color,size:1+rand(3)})}}
export function toast(s,seconds=1.8){$('toast').textContent=say(s);$('toast').hidden=false;toastUntil=performance.now()+seconds*1000}
// Online the match cannot stop: the menu opens on top and the cat stands still.
export function pause(lost){
 const note=typeof lost==='string'?lost:'';
 if(window.meowOnline?.active){if(state==='playing'){if(matchMenu)closeMatchMenu();else openMatchMenu(note)}return}
 if(state==='playing'){accumulator=0;state='paused';keys.clear();keyOrder.length=0;renderPause(note)}
 else if(state==='paused'){accumulator=0;state='playing';$('overlay').hidden=true;actions.forEach(a=>a.bomb=a.laser=false)}
}
function finish(text,winningTeam=null){if(state!=='playing')return;recordRound(options.mode,winningTeam);window.meowShare?.record({mode:options.mode,online:false,world:activeWorld,difficulty:options.difficulty,players:game.players,winningTeam,text,local:game.players.filter(p=>p.human).map(p=>p.i)});state='ended';winner=text;renderResult();sound('win');renderHUD(true)}
function renderResult(){const text=say(winner),share=window.meowShare?.markup()||{teaser:'',button:''};$('overlay').hidden=false;$('panel').innerHTML='<div class="eyebrow">'+t('result.eyebrow')+'</div><h1>'+text+'</h1><p>'+(options.mode==='coop'?t('result.team'):t('result.quiet',{world:worldName(activeWorld)}))+'</p><button class="play" id="again">'+t('result.again')+'</button>'+share.teaser+'<div class="result-actions"><button class="btn" id="leaderboard">'+t('rank.title')+'</button>'+share.button+'<button class="btn" id="back">'+t('btn.toMenu')+'</button></div>';$('again').onclick=start;$('back').onclick=showMenu;$('leaderboard').onclick=openRanking;window.meowShare?.bind(renderResult);}
$('pause').onclick=pause;
window.addEventListener('keydown',e=>{if(capturing){captureKey(e);return}if(e.ctrlKey||e.metaKey||e.altKey)return;if(state!=='playing'||matchMenu){menuKey(e);return}const bound=boundAction(e.code),pauseKey=e.code==='Escape'||(e.code==='KeyP'&&!bound);if(bound||pauseKey)e.preventDefault();if(e.repeat)return;if(pauseKey){pause();return}if(!keys.has(e.code)){keys.add(e.code);keyOrder.push(e.code)}if(bound&&usesKeyboard(bound.player)&&(bound.action==='bomb'||bound.action==='laser'))actions[bound.player][bound.action]=true});
window.addEventListener('keyup',e=>{keys.delete(e.code);let i=keyOrder.indexOf(e.code);if(i>=0)keyOrder.splice(i,1)});window.addEventListener('blur',()=>{if(capturing){setCapturing(null);setSettingsNote('');renderSettings()}keys.clear();keyOrder.length=0;if(window.meowOnline?.active)window.meowOnline.neutral();else if(state==='playing')pause()});
export function pads(){return !settings.pads?[]:Array.from(navigator.getGamepads?.()||[]).filter(Boolean).filter(p=>p.connected)}
function refreshSettings(){
 applyLook();
 if(!settings.shake){shake=0;shakeStrength=0;canvas.style.transform='none'}
 if(masterGain)masterGain.gain.value=SOUND_GAIN*volume('sound');
 // A changed device is not a lost gamepad.
 padUsed.fill(false);
}
// The language can be changed in the main menu and in the settings; both are simply drawn again.
function refreshLanguage(){if(!ready)return;const s=currentScreen();if(s==='menu')showMenu();else if(s==='settings')renderSettings();renderHUD(true)}
onSettings(refreshSettings);onLang(refreshLanguage);refreshSettings();
function localPlayers(){return window.meowOnline?.active?1:humans()}
function usesKeyboard(i){const d=settings.players[i].device;return !d.startsWith('pad')||!pads().some(p=>'pad'+p.index===d)}
// The gamepad of each local player, or null. A slot stays with its gamepad: when one disconnects, the others keep their player.
function playerPads(pp){
 const n=localPlayers(),find=index=>pp.find(p=>p.index===index)||null,claimed=new Set(),device=i=>settings.players[i].device,auto=[];
 for(let i=0;i<n;i++){if(device(i)==='auto')auto.push(i);else{padSlots[i]=device(i)==='keyboard'?null:+device(i)[3];if(padSlots[i]!==null)claimed.add(padSlots[i])}}
 const open=auto.filter(i=>{if(padSlots[i]===null||claimed.has(padSlots[i])||!find(padSlots[i]))return true;claimed.add(padSlots[i]);return false});
 for(const i of open){const free=pp.find(p=>!claimed.has(p.index));if(free){padSlots[i]=free.index;claimed.add(free.index)}else if(claimed.has(padSlots[i]))padSlots[i]=null}
 return Array.from({length:n},(_,i)=>padSlots[i]===null?null:find(padSlots[i]));
}
let padList='';
function gamepads(){
 const pp=pads();
 const list=pp.map(p=>p.index).join();if(list!==padList){padList=list;if(currentScreen()==='settings'&&settingsTab==='controls'&&!capturing)renderSettings()}
 const out=[],own=playerPads(pp),pressed=(p,n)=>!!p.buttons[n]?.pressed,edgeOf=p=>{const old=previousPads[p.index]||[];return n=>pressed(p,n)&&!old[n]};
 const before=currentScreen();
 if(before==='playing'){
  own.forEach((p,i)=>{
   if(!p){if(padUsed[i]){padUsed[i]=false;pause('P'+(i+1))}out[i]=null;return}
   const b=n=>pressed(p,n),edge=edgeOf(p);let x=(p.axes[0]||0),y=(p.axes[1]||0);if(b(14))x=-1;if(b(15))x=1;if(b(12))y=-1;if(b(13))y=1;let d=null;if(Math.max(Math.abs(x),Math.abs(y))>.25)d=Math.abs(x)>Math.abs(y)?(x<0?DIRS[1]:DIRS[3]):(y<0?DIRS[2]:DIRS[0]);
   if(d||p.buttons.some(z=>z.pressed))padUsed[i]=true;
   if(edge(0)||edge(1))actions[i].bomb=true;if(edge(2)||edge(3))actions[i].laser=true;out[i]=d;
  });
  if(pp.some(p=>edgeOf(p)(9)))pause();
 }else for(const p of pp){padMenu(p,edgeOf(p));if(currentScreen()!==before)break}
 for(const p of pp)previousPads[p.index]=p.buttons.map(z=>z.pressed);
 return out;
}
const KEY_DIRS=['down','left','up','right'];
export function keyboard(i){if(!usesKeyboard(i))return null;for(let k=keyOrder.length-1;k>=0;k--){const b=boundAction(keyOrder[k]);if(b?.player===i&&KEY_DIRS.includes(b.action))return DIRS[KEY_DIRS.indexOf(b.action)]}return null}
// A rolling yarn ball changes its cell at once in the rules; on screen it follows at rolling speed, offline and online alike.
const ballAt=new Map();let ballSeen=0;
function ballPlace(b,step){let at=ballAt.get(b.id);if(!at||Math.abs(at.x-b.x)+Math.abs(at.y-b.y)>2.5){at={x:b.x,y:b.y};ballAt.set(b.id,at)}for(const k of ['x','y']){const gap=b[k]-at[k];at[k]=Math.abs(gap)<=step?b[k]:at[k]+Math.sign(gap)*step}return {x:Math.round(at.x*TILE)/TILE,y:Math.round(at.y*TILE)/TILE}}
// Two steps per tile while the dog walks, standing pose when it waits.
const ITEM_ICONS=['kick','catnip','mega'];
// Catnip curse above a cat's head: a small green spiral whose bright dot runs around.
const CURSE_SPIRAL=[[0,0],[1,0],[2,0],[2,1],[2,2],[1,2],[0,2],[-1,2],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[2,-1],[3,-1],[3,0],[3,1]];
function drawCurse(x,y,time){ctx.fillStyle='#2a1512';ctx.fillRect(x-4,y-4,10,9);CURSE_SPIRAL.forEach(([a,b],k)=>{ctx.fillStyle=(k+Math.floor(time*10))%6===0?'#e9ffc9':k%2?'#5fae4a':'#9fdc72';ctx.fillRect(x-1+a,y-1+b,1,1)})}
function dogPose(d){return state==='playing'&&d.progress<1?d.progress<.5?1:2:0}
function drawSprite(img,x,y,w,h=w){if(!img)return;let s=Math.min(w/img.width,h/img.height),iw=Math.round(img.width*s),ih=Math.round(img.height*s);ctx.drawImage(img,Math.round(x+(w-iw)/2),Math.round(y+h-ih),iw,ih)}
function drawCat(p,x,y){
 const pose=settings.look==='grid'&&!calmMotion?.matches?poseOf(p.i,performance.now()):0,img=pose?poseCasts[pose][p.i][p.dir]:cats[p.i][p.dir],w=img.width,h=img.height;
 const sx=Math.round(x-w/2),sy=Math.round(y+12-h);const paw=Math.min(2,h);
 // The body never bobs. Only alternating paws change by one native pixel.
 ctx.drawImage(img,0,0,w,h-paw,sx,sy,w,h-paw);
 const motion=state==='playing'&&(p.human?p.moving:p.progress<1),phase=Math.floor((p.human?p.walk:p.progress)*4)%2,mid=Math.floor(w/2);
 ctx.drawImage(img,0,h-paw,mid,paw,sx,sy+h-paw-(motion&&phase===0?1:0),mid,paw);
 ctx.drawImage(img,mid,h-paw,w-mid,paw,sx+mid,sy+h-paw-(motion&&phase===1?1:0),w-mid,paw);
}
// The garden painting carries a mock-up clock on its roof. Cover it with the roof next to it; the real clock lives in the HUD.
function withoutPaintedClock(img){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');if(!x)return img;x.imageSmoothingEnabled=false;x.drawImage(img,0,0);
 x.drawImage(img,432,112,194,40,626,112,194,40);x.drawImage(img,636,162,174,10,636,152,174,10);return c}
function drawFrame(){if(activeWorld!==DEFAULT_WORLD){drawAlternateWorld(ctx,activeWorld,game.board,imgs.worlds?.[activeWorld],art,game.flaps);return}ctx.fillStyle='#422a47';ctx.fillRect(0,0,W,H);const g=imgs.garden;
 ctx.drawImage(g,0,119,1448,106,0,0,W,OY);
 ctx.drawImage(g,0,998,1448,88,0,OY+ROWS*TILE,W,H-(OY+ROWS*TILE));
 ctx.drawImage(g,0,225,116,773,0,OY,OX,ROWS*TILE);
 ctx.drawImage(g,1349,225,99,773,OX+COLS*TILE,OY,W-OX-COLS*TILE,ROWS*TILE);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let px=OX+x*TILE,py=OY+y*TILE;ctx.fillStyle=(x+y)%2?'#8aa84e':'#91ad50';ctx.fillRect(px,py,TILE,TILE);ctx.drawImage(art.floor,((x*5+y*3)%9===0?451:118),64,201,198,px,py,TILE,TILE);
  if((x+y)%2){ctx.fillStyle='#524d2522';ctx.fillRect(px,py,TILE,TILE)}ctx.fillStyle='#374d2730';ctx.fillRect(px,py+TILE-1,TILE,1);ctx.fillRect(px+TILE-1,py,1,TILE)}
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let a=game.board[y][x];if(a){let px=OX+x*TILE,py=OY+y*TILE;ctx.fillStyle='#24302950';ctx.fillRect(px+3,py+27,27,4);drawSprite(a===1?art.lantern:((x+y)%3===0?art.planter:art.crate),px+1,py-2,30,32)}}
}
function draw(){if(!ready)return;
 if(game.backgroundDirty||!frameCache){drawFrame();if(frameCache){const bc=frameCache.getContext('2d');bc.imageSmoothingEnabled=false;bc.drawImage(canvas,0,0)}game.backgroundDirty=false}
 else ctx.drawImage(frameCache,0,0);
 for(let a of game.items){let px=OX+a.x*TILE,py=OY+a.y*TILE;ctx.fillStyle='#ffe6a43b';ctx.fillRect(px+5,py+5,22,23);drawSprite(art[a.type],px+5,py+5+Math.round(Math.sin(a.age*5)*2),22,22);if(a.type==='cap'){ctx.fillStyle='#fff9db';ctx.fillRect(px+22,py+4,6,2);ctx.fillRect(px+24,py+2,2,6)}}
 const ballNow=performance.now(),ballStep=Math.min(.1,(ballNow-ballSeen)/1000)*ROLL_SPEED;ballSeen=ballNow;for(const id of ballAt.keys())if(!game.bombs.some(b=>b.id===id))ballAt.delete(id);
 for(let b of game.bombs){const at=ballPlace(b,ballStep);let px=OX+at.x*TILE,py=OY+at.y*TILE,sz=(b.mega?30:26)+Math.round(Math.sin(b.t*14)*2);ctx.fillStyle='#3a2a3a50';ctx.fillRect(px+5,py+28,22,3);drawSprite(b.t<.7&&Math.floor(b.t*16)%2===0?art.charged:art.ball,px+(TILE-sz)/2,py+(b.mega?31:29)-sz,sz,sz);
  // A big ball is larger and throws four sparks that circle it.
  if(b.mega)for(let k=0;k<4;k++){const a=(calmMotion?.matches?0:b.t*4)+k*Math.PI/2,sx=Math.round(px+16+Math.cos(a)*15),sy=Math.round(py+15+Math.sin(a)*15);ctx.fillStyle='#2a1512';ctx.fillRect(sx-2,sy-2,4,4);ctx.fillStyle=k%2?'#fff3ac':'#f7c93c';ctx.fillRect(sx-1,sy-1,2,2)}}
 for(let f of game.flames){let x=OX+f.x*TILE,y=OY+f.y*TILE,k=clamp(f.t/.55,0,1);ctx.fillStyle='rgba(255,131,180,'+(0.3+k*.5)+')';ctx.fillRect(x+1,y+1,30,30);ctx.fillStyle='#ffe1a0';ctx.fillRect(x+4,y+13,24,6);ctx.fillRect(x+13,y+4,6,24);ctx.fillStyle='#fff8e0';ctx.fillRect(x+10,y+10,12,12);if(f.center){ctx.fillStyle='#ff82ba';ctx.fillRect(x+8,y+8,16,16);ctx.fillStyle='#fff1d2';ctx.fillRect(x+11,y+11,10,10)}}
 if(game.laser){let x=OX+(game.laser.x+.5)*TILE,y=OY+(game.laser.y+.5)*TILE;ctx.fillStyle='#ff00403b';ctx.fillRect(x-7,y-7,14,14);ctx.fillStyle='#ff3658';ctx.fillRect(x-3,y-3,6,6);ctx.fillStyle='#fff5f5';ctx.fillRect(x-1,y-1,2,2)}
 const online=window.meowOnline?.active?window.meowOnline:null;
 const drawables=game.players.filter(p=>p.alive).map(p=>({...(online?online.view(p):p),kind:'cat'}));if(game.dog&&game.dog.warning<=0)drawables.push({...(online?online.viewDog(game.dog):game.dog),kind:'dog'});drawables.sort((a,b)=>position(a).y-position(b).y);
 for(let p of drawables){const pos=position(p);let x=OX+(pos.x+.5)*TILE,y=OY+(pos.y+.5)*TILE;ctx.fillStyle='#263a2d70';ctx.fillRect(Math.round(x-10),Math.round(y+11),20,3);if(p.kind==='dog'){ctx.drawImage(dogPoses[dogPose(p)][p.dir],Math.round(x-16),Math.round(y-20));continue}if(p.inv>0&&Math.floor(p.inv*14)%2===0)continue;drawCat(p,x,y);if(p.stun>0)for(let k=0;k<3;k++){const a=game.sim*9+k*2.094;ctx.fillStyle=k%2?'#fff3a8':'#ffd23e';ctx.fillRect(Math.round(x+Math.cos(a)*9)-1,Math.round(y-22+Math.sin(a)*3)-1,3,3)}if(p.curse&&(p.curseT>2||calmMotion?.matches||Math.floor(p.curseT*6)%2===0))drawCurse(Math.round(x),Math.round(y-25),calmMotion?.matches?0:game.sim);ctx.fillStyle=COLORS[p.i];ctx.fillRect(Math.round(x-7),Math.round(y+14),14,2);if(p.human){ctx.fillStyle='#342a3e';ctx.fillRect(Math.round(x-5),Math.round(y-27),10,7);ctx.fillStyle=COLORS[p.i];ctx.font='7px MeowPixel, monospace';ctx.textAlign='center';ctx.fillText('P'+(p.i+1),Math.round(x),Math.round(y-21))}}
 // Ghosts float on the rim, half transparent, looking into the arena; a dot in their colour shows that a fur ball is ready.
 for(const p of game.players){const g=p.ghost;if(p.alive||!g)continue;const q=ringPos(g.s),a=ghostAim(g.s),x=OX+(q.x+.5)*TILE,y=OY+(q.y+.5)*TILE-Math.round(Math.abs(Math.sin(game.sim*3+p.i))*2),img=cats[p.i][a?(a.dy>0?0:a.dy<0?2:a.dx>0?3:1):0];
  ctx.globalAlpha=.7;ctx.drawImage(img,Math.round(x-img.width/2),Math.round(y+12-img.height));ctx.globalAlpha=1;if(a&&g.cool<=0){ctx.fillStyle='#2a1512';ctx.fillRect(Math.round(x+a.dx*15)-3,Math.round(y-4+a.dy*15)-3,6,6);ctx.fillStyle=COLORS[p.i];ctx.fillRect(Math.round(x+a.dx*15)-2,Math.round(y-4+a.dy*15)-2,4,4)}}
 for(const f of game.furballs){const x=Math.round(OX+(f.x+f.dx*f.go+.5)*TILE),y=Math.round(OY+(f.y+f.dy*f.go+.5)*TILE),h=Math.round(Math.sin(Math.min(1,f.go/FUR_RANGE)*Math.PI)*6);ctx.fillStyle='#263a2d70';ctx.fillRect(x-4,y+8,8,3);ctx.fillStyle='#2a1512';ctx.fillRect(x-5,y-6-h,10,10);ctx.fillStyle='#d9b48a';ctx.fillRect(x-4,y-5-h,8,8);ctx.fillStyle='#f3dcc0';ctx.fillRect(x-3,y-4-h,3,3);ctx.fillStyle='#b98f66';ctx.fillRect(x+1,y-h,2,2)}
 for(let p of game.particles){ctx.fillStyle=p.color;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.size,p.size)}
 // scattered petals remain decorative, never obscure gameplay
 for(let i=0;i<5;i++){let x=(i*111+game.sim*7)%W,y=(i*53+game.sim*13)%H;if(x<OX||x>=OX+COLS*TILE||y<OY||y>=OY+ROWS*TILE){ctx.fillStyle='#f9a5c5';ctx.fillRect(x|0,y|0,3,2)}}
}
export function renderHUD(force=false){if(!force&&performance.now()-hudAt<120)return;hudAt=performance.now();const fmt=n=>String(n).padStart(2,'0'),seconds=Math.ceil(game.remaining),clockText=fmt(Math.floor(seconds/60))+':'+fmt(seconds%60);
 let markup='';for(let i=0;i<4;i++){if(i===2)markup+='<div class="clock"><small>'+t('hud.round')+'</small><span>'+clockText+'</span></div>';const p=game.players[i];if(!p){markup+='<div class="player out"><div class="pface"></div><div class="pinfo"><div class="pname">'+t('hud.free')+'</div></div></div>';continue}markup+='<div class="player c'+i+(p.alive?'':' out')+(p.alive&&p.curse?' cursed':'')+'"><div class="pface"><canvas class="portrait" data-cat="'+i+'" width="32" height="32"></canvas><span class="ptag'+(p.human?'':' cpu')+'">'+(p.human?(window.meowOnline?.active&&i===window.meowOnline.slot?t('hud.you'):'P'+(i+1)):'CPU')+'</span></div><div class="pinfo"><div class="prow"><div class="pname">'+escapeText(p.name)+'</div>'+(options.mode==='coop'?'<span class="team-tag">'+t('team.'+(p.team===0?0:1)+'.tag')+'</span>':'')+'</div><div class="hearts">'+'♥'.repeat(p.hp)+'♡'.repeat(3-p.hp)+'</div><div class="pstats"><span>'+t('hud.cap')+p.cap+'</span><span>'+t('hud.range')+p.range+'</span>'+(p.laser?'<span>•'+p.laser+'</span>':'')+(p.kick?'<span>'+t('hud.kick')+'</span>':'')+(p.mega?'<span>'+t('hud.mega')+p.mega+'</span>':'')+'</div></div></div>'}
 if(markup===hudMarkup&&!force)return;hudMarkup=markup;$('hud').innerHTML=markup;$('hud').querySelectorAll('canvas[data-cat]').forEach(c=>{let x=c.getContext('2d');x.imageSmoothingEnabled=false;let img=cats[+c.dataset.cat][0],s=Math.min(32/img.width,32/img.height);x.drawImage(img,Math.floor((32-img.width*s)/2),Math.floor((32-img.height*s)/2),Math.round(img.width*s),Math.round(img.height*s))});
}
// Fixed 60 Hz simulation, inputs are sampled before stepping. No CSS zoom on a blast.
function runFixedSteps(dt,padDirs){
 if(state!=='playing'){accumulator=0;return 0}accumulator+=clamp(dt,0,.1);let steps=0;
 while(accumulator+1e-9>=STEP&&steps<6&&state==='playing'){accumulator=Math.max(0,accumulator-STEP);update(STEP,padDirs);steps++}
 if(state!=='playing')accumulator=0;return steps;
}
function shakeOffset(dt){
 if(!settings.shake||shake<=0){shake=0;shakeStrength=0;return {x:0,y:0}}
 const amount=Math.round(shakeStrength);const v={x:rand(amount*2+1)-amount,y:rand(amount*2+1)-amount};shake=Math.max(0,shake-dt);if(!shake)shakeStrength=0;return v;
}
function presentShake(offset){if(!shakeFrame||(!offset.x&&!offset.y))return;const sc=shakeFrame.getContext('2d');sc.imageSmoothingEnabled=false;sc.drawImage(canvas,0,0);ctx.fillStyle='#422a47';ctx.fillRect(0,0,W,H);ctx.drawImage(shakeFrame,offset.x,offset.y)}
function frame(now){const dt=clamp((now-last)/1000,0,.1);last=now;const d=gamepads();if(window.meowOnline?.active)window.meowOnline.tick(d,dt);else runFixedSteps(dt,d);if(performance.now()>toastUntil)$('toast').hidden=true;draw();presentShake(shakeOffset(dt));renderHUD();syncScreen();requestAnimationFrame(frame)}
// Exposed diagnostics for automated local regression tests, no network or data collection.
// What the rules need from the page (see Host in shared/rules.ts). The functions are looked up at call time.
Object.assign(hooks,{sound:(kind,level)=>sound(kind,level),rumble:b=>rumble(b),puff:(x,y,color,n)=>puff(x,y,color,n),toast:(msg,seconds)=>toast(msg,seconds),finish:(msg,team)=>finish(msg,team),keyboard:i=>keyboard(i)});
window.meowDebug={screenEnter,worldPreviewArt,withoutPaintedClock,tailFrame,poseOf,lidFrame,earFrame,dogPose,ranking:()=>JSON.parse(JSON.stringify(ranking)),spriteInfo:()=>cats.map((dirs,c)=>({name:NAMES[c],directions:dirs.map(s=>({w:s.width,h:s.height,opaque:[...s.getContext('2d').getImageData(0,0,s.width,s.height).data].filter((v,i)=>i%4===3&&v>0).length}))})),snapshot:()=>({state,world:activeWorld,options:{...options},players:game.players.map(p=>({...p})),bombs:game.bombs.map(b=>({...b})),flames:game.flames.map(f=>({...f})),board:game.board.map(r=>[...r]),items:game.items.map(i=>({...i})),remaining:game.remaining,sim:game.sim,dog:game.dog,laser:game.laser,shake,settings:JSON.parse(JSON.stringify(settings))}),setMode,chooseWorld,start,pause,move:(i,d)=>movement(game.players[i],DIRS[d],STEP),place:i=>place(game.players[i]),setLaser:i=>{game.players[i].laser=1},castLaser:i=>castLaser(game.players[i]),advance:(seconds)=>{for(let i=0;i<Math.round(seconds*60)&&state==='playing';i++)update(1/60,[])},setHP:(i,hp)=>{game.players[i].hp=hp;game.players[i].alive=hp>0}};
loadArt().catch(e=>{$('panel').textContent=t('error.art')+' '+e.message;console.error(e)});
// Other modules cannot assign to an imported binding; they change these through a function.
export function setState(v){return state=v}
export function setWinner(v){return winner=v}

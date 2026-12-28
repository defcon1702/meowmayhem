'use strict';
const $=id=>document.getElementById(id);
const canvas=$('board'), ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const options={mode:'coop',cpu:2,difficulty:'normal',world:DEFAULT_WORLD};
const modeCounts={solo:3,coop:2,versus:2};
// One local ranking per mode: Koop counts team wins, others count cats.
const RANK_KEY='meow-mayhem.ranking.v1', RANK_MODES=['solo','coop','versus'];
const emptyRanking=()=>Object.fromEntries(RANK_MODES.map(m=>[m,{wins:Array(m==='coop'?2:4).fill(0),draws:0}]));
function normalizeRanking(raw){const result=emptyRanking();const num=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000?n:0;for(const m of RANK_MODES){const r=raw?.[m];result[m].wins=result[m].wins.map((_,i)=>num(r?.wins?.[i]));result[m].draws=num(r?.draws)}return result}
let ranking=emptyRanking(),rankingPersistent=false,rankMode='coop',rankReturn='menu';
try{const store=window.localStorage;ranking=normalizeRanking(JSON.parse(store.getItem(RANK_KEY)||'null'));store.setItem(RANK_KEY,JSON.stringify(ranking));rankingPersistent=true}catch(e){}
function recordRound(mode,team){if(!RANK_MODES.includes(mode))return;const r=ranking[mode];if(team===null)r.draws++;else if(Number.isInteger(team)&&team>=0&&team<r.wins.length)r.wins[team]++;else return;try{window.localStorage.setItem(RANK_KEY,JSON.stringify(ranking));rankingPersistent=true}catch(e){rankingPersistent=false}}
function rankingRows(mode){const names=mode==='coop'?[t('team.0'),t('team.1')]:NAMES;const roles=mode==='coop'?['Cleo + Leo','CPU']:mode==='solo'?['P1','CPU','CPU','CPU']:['P1','P2','CPU','CPU'];return ranking[mode].wins.map((wins,i)=>({i,name:names[i],role:roles[i],wins})).sort((a,b)=>b.wins-a.wins||a.i-b.i).map((r,i,rows)=>({...r,rank:i&&r.wins===rows[i-1].wins?rows.findIndex(x=>x.wins===r.wins)+1:i+1}))}
function rankTotal(mode){const r=ranking[mode];return r.draws+r.wins.reduce((a,b)=>a+b,0)}
function openRanking(){if(window.meowOnline?.active)return;if(state!=='menu'&&state!=='ended')return;rankReturn=state;rankMode=options.mode;state='leaderboard';renderRanking()}
function closeRanking(){if(rankReturn==='ended'){state='ended';renderResult()}else showMenu()}
function rankSwitch(delta){rankMode=RANK_MODES[(RANK_MODES.indexOf(rankMode)+delta+3)%3];renderRanking()}
function renderRanking(){
 $('overlay').hidden=false;
 const rows=rankingRows(rankMode).map(r=>'<div class="rank-row"><span class="rank-num">'+r.rank+'.</span><span class="rank-color" style="background:'+COLORS[rankMode==='coop'?r.i*2:r.i]+'"></span><span class="rank-name">'+r.name+'<small>'+r.role+'</small></span><strong class="rank-wins">'+r.wins+'</strong></div>').join('');
 const r=ranking[rankMode];$('panel').innerHTML='<div class="eyebrow">'+t('rank.eyebrow')+'</div><h1>'+t('rank.title')+'</h1><div class="rank-tabs">'+RANK_MODES.map(m=>'<button class="mode '+(m===rankMode?'active':'')+'" data-rank="'+m+'" aria-pressed="'+(m===rankMode)+'">'+t('mode.'+m)+'</button>').join('')+'</div><div class="rank-summary"><span>'+t('rank.rounds',{n:rankTotal(rankMode)})+'</span><span>'+t('rank.draws',{n:r.draws})+'</span></div><div class="rank-caption">'+t('rank.wins')+'</div><div class="rank-table">'+rows+'</div><p class="hint">'+t(rankingPersistent?'rank.saved':'rank.session')+' · '+t('rank.hint')+'</p><button class="play" id="rank-back">'+t('btn.back')+'</button>';
 $('panel').querySelectorAll('[data-rank]').forEach(b=>b.onclick=()=>{rankMode=b.dataset.rank;renderRanking()});$('rank-back').onclick=closeRanking;
}
const SHAKE_TIME=.25, SHAKE_PIXELS=2;
let activeWorld=DEFAULT_WORLD;
function setActiveWorld(id){const next=validWorld(id)?id:DEFAULT_WORLD;if(next!==activeWorld){activeWorld=next;backgroundDirty=true}const el=$('worldTitle');if(el&&el._world!==next){el._world=next;el.textContent=worldName(activeWorld).toUpperCase()+' · v__VERSION__';}}
function worldPicker(value){return '<div class="world-label">'+t('menu.arena')+'</div><div class="world-picker">'+[...WORLD_IDS,'random'].map(id=>'<button class="world-card '+(id===value?'active':'')+'" data-world="'+id+'" aria-pressed="'+(id===value)+'" aria-label="'+worldName(id)+'"><canvas width="60" height="40" data-preview="'+id+'"></canvas><span>'+(id==='random'?t('world.random'):worldShort(id))+'</span></button>').join('')+'</div>'}
function bindWorldPicker(panel,onSelect){panel.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>onSelect(b.dataset.world));panel.querySelectorAll('[data-preview]').forEach(c=>drawWorldPreview(c,c.dataset.preview));}
function chooseWorld(id){if(id!=='random'&&!validWorld(id))return;options.world=id;if(id!=='random')setActiveWorld(id);showMenu()}
let accumulator=0, shakeFrame=null;
let state='menu', players=[], board=[], bombs=[], flames=[], items=[], particles=[], laser=null, dog=null, dogAt=45, remaining=150, sim=0, toastUntil=0, winner='', nextBomb=1, last=performance.now();
let previousPads=[], padSlots=[null,null], padUsed=[false,false], audioCtx=null, hudAt=0, hudMarkup='', ready=false, backgroundDirty=true, frameCache=null, shake=0, shakeStrength=0, lastBurst=-Infinity;
let masterGain=null;
const SOUND_GAIN=.24;
const keys=new Set(), keyOrder=[], actions=[{bomb:false,laser:false},{bomb:false,laser:false}];
const imgs={}, cats=[], art={};
const load=(url)=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});
function sprite(image,rect,threshold=165,maxSize=32){
 const [x,y,w,h]=rect, c=document.createElement('canvas');c.width=w;c.height=h;const cctx=c.getContext('2d');cctx.drawImage(image,x,y,w,h,0,0,w,h);
 let im=cctx.getImageData(0,0,w,h), d=im.data,l=w,t=h,r=-1,b=-1;
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let k=(yy*w+xx)*4;if(d[k+3]<threshold)d[k+3]=0;else{d[k+3]=255;l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);b=Math.max(b,yy);}}
 cctx.putImageData(im,0,0);if(r<0)return c;
 const res=document.createElement('canvas');const ratio=Math.min(maxSize/(r-l+1),maxSize/(b-t+1));res.width=Math.max(1,Math.round((r-l+1)*ratio));res.height=Math.max(1,Math.round((b-t+1)*ratio));const rc=res.getContext('2d');rc.imageSmoothingEnabled=false;rc.drawImage(c,l,t,r-l+1,b-t+1,0,0,res.width,res.height);return res;
}
// Cell of one cat (0-3) and direction (0-3) in the character sheet.
function catRect(c,d){const xx=[0,385,725,1045,1456].map(v=>Math.round(v*imgs.cats.width/1456)),yy=[0,305,550,801,1088].map(v=>Math.round(v*imgs.cats.height/1088));return [xx[c],yy[d],xx[c+1]-xx[c],yy[d+1]-yy[d]]}
async function loadArt(){
 [imgs.cats,imgs.tiles,imgs.garden]=await Promise.all([load(ASSETS.cats),load(ASSETS.tiles),load(ASSETS.garden)]);
 imgs.garden=withoutPaintedClock(imgs.garden);
 imgs.worlds={};await Promise.all(Object.entries(ASSETS.worldImages||{}).map(async ([id,url])=>{imgs.worlds[id]=await load(url)}));
 for(let c=0;c<4;c++){cats[c]=[];for(let d=0;d<4;d++)cats[c][d]=sprite(imgs.cats,catRect(c,d),190,26);}
 const boxes={lantern:[805,58,172,212],planter:[1125,59,208,210],crate:[126,333,188,190],rock:[440,332,222,189],ball:[782,343,213,181],charged:[1120,300,224,230],range:[102,575,216,190],fish:[450,578,201,181],laser:[770,596,240,161],speed:[1085,597,270,154],dog:[97,804,247,218],box:[446,833,196,185]};
 for(const [name,rect] of Object.entries(boxes))art[name]=sprite(imgs.tiles,rect,194);
 art.floor=imgs.tiles;
 frameCache=document.createElement('canvas');frameCache.width=W;frameCache.height=H;shakeFrame=document.createElement('canvas');shakeFrame.width=W;shakeFrame.height=H;
 const logo=$('logoCat').getContext('2d');logo.imageSmoothingEnabled=false;logo.drawImage(cats[0][0],1,1,30,30);
 renderLegend();
 ready=true;makeBoard(false);
 showMenu();window.meowOnline?.autoResume();requestAnimationFrame(frame);
}
function renderLegend(){$('legend').innerHTML=['ball','range','fish','speed','laser'].map(n=>'<span><img src="'+art[n].toDataURL()+'" alt=""><b>'+t('legend.'+n)+'</b></span>').join('')}
function humans(){return options.mode==='solo'?1:2}
function cpuMin(){return options.mode==='versus'?0:1}
function cpuMax(){return 4-humans()}
function setMode(mode){modeCounts[options.mode]=options.cpu;options.mode=mode;options.cpu=clamp(modeCounts[mode],cpuMin(),cpuMax());showMenu()}
function showMenu(){
 accumulator=0;shake=0;shakeStrength=0;padSlots.fill(null);capturing=null;state='menu';$('overlay').hidden=false;$('pause').textContent=t('btn.pause');
 const panel=$('panel');panel.classList?.add('menu-panel');if(options.world!=='random')setActiveWorld(options.world);
 panel.innerHTML='<h1>'+t('menu.title')+'</h1><div class="modes">'+['solo','coop','versus'].map(m=>'<button class="mode '+(options.mode===m?'active':'')+'" data-mode="'+m+'">'+t('mode.'+m)+'<small>'+t('mode.'+m+'.hint')+'</small></button>').join('')+'</div>'+worldPicker(options.world)+'<div class="settings"><label>'+t('menu.cpu')+'<select id="cpu"></select></label><label>'+t('menu.difficulty')+'<select id="difficulty">'+['easy','normal','hard'].map(d=>'<option value="'+d+'">'+t('difficulty.'+d)+'</option>').join('')+'</select></label></div><button id="start" class="play">'+t('menu.start')+'</button><div class="result-actions menu-actions"><button class="btn" id="leaderboard">'+t('rank.title')+'</button><button class="btn" id="onlinePlay">'+t('mode.online')+'</button><button class="btn" id="settings">'+t('set.title')+'</button><button class="btn" id="lang" aria-label="'+t('aria.lang')+'">'+t('lang.other')+'</button></div><p class="hint">'+t('menu.hint')+'</p>';
 bindWorldPicker(panel,chooseWorld);panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));const c=$('cpu');for(let i=cpuMin();i<=cpuMax();i++)c.add(new Option(String(i),String(i)));c.value=String(options.cpu);c.onchange=()=>{options.cpu=+c.value;modeCounts[options.mode]=options.cpu};$('difficulty').value=options.difficulty;$('difficulty').onchange=e=>options.difficulty=e.target.value;$('start').onclick=start;$('leaderboard').onclick=openRanking;$('settings').onclick=openSettings;$('onlinePlay').onclick=()=>window.meowOnline?.open();$('lang').onclick=()=>setLang(LANG==='de'?'en':'de');
 players=Array.from({length:humans()+options.cpu},(_,i)=>createPlayer(i,i<humans(),options.mode==='coop'?(i<2?0:1):i));bombs=[];flames=[];items=[];particles=[];dog=null;laser=null;remaining=150;makeBoard(false);renderHUD(true);
}
// Original procedural effects from v0.1, remixed with short layered retro waveforms.
function sound(kind,level=1){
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
  else if(kind==='bark'){tone(160,77,.105,'triangle',.18);tone(250,110,.07,'square',.09,.05)}
  else if(kind==='win'){tone(480,720,.16,'triangle',.19);tone(840,1020,.20,'square',.10,.12)}
  else{tone(500,820,.09,'square',.12)}
 }catch(e){}
}
function rumble(b){
 if(settings.shake){shake=SHAKE_TIME;shakeStrength=SHAKE_PIXELS}
 if(!settings.rumble)return;
 playerPads(pads()).forEach((pad,i)=>{const p=players[window.meowOnline?.active?window.meowOnline.slot:i];if(!pad||!p?.alive)return;const proximity=1-clamp(dist(cell(p),b)/9,0,1),strength=.18+.65*proximity,duration=110+Math.round(100*proximity);
  try{const a=pad.vibrationActuator;if(a?.playEffect)Promise.resolve(a.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude:strength,weakMagnitude:Math.min(1,strength*.8+.15)})).catch(()=>{});else if(pad.hapticActuators?.[0]?.pulse)Promise.resolve(pad.hapticActuators[0].pulse(strength,duration)).catch(()=>{});}catch(e){}
 });
}
function start(){if(window.meowOnline?.active){window.meowOnline.restart();return}if(!ready)return;window.meowShare?.clear();setActiveWorld(resolveWorld(options.world,activeWorld));accumulator=0;players=Array.from({length:humans()+options.cpu},(_,i)=>createPlayer(i,i<humans(),options.mode==='coop'?(i<2?0:1):i));makeBoard();bombs=[];flames=[];items=[];particles=[];laser=null;dog=null;dogAt=45;sim=0;remaining=150;nextBomb=1;shake=0;shakeStrength=0;padUsed.fill(false);state='playing';$('overlay').hidden=true;$('pause').textContent=t('btn.pause');actions.forEach(a=>a.bomb=a.laser=false);keys.clear();keyOrder.length=0;sound('pick');renderHUD(true);toast({k:options.mode==='coop'?'start.coop':'start.go'},2);}
// Particles are cosmetic and exist only in the browser; the server engine reports a puff as an event.
function puff(x,y,color,n=8){for(let j=0;j<n;j++){let a=Math.random()*Math.PI*2,s=10+Math.random()*32;particles.push({x:OX+(x+.5)*TILE,y:OY+(y+.5)*TILE,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.25+Math.random()*.35,color,size:1+rand(3)})}}
function toast(s,seconds=1.8){$('toast').textContent=say(s);$('toast').hidden=false;toastUntil=performance.now()+seconds*1000}
function renderPause(lost=''){$('overlay').hidden=false;$('panel').innerHTML='<div class="eyebrow">'+t('pause.eyebrow')+'</div><h1>'+t('pause.title')+'</h1><p>'+(lost?t('pause.padLost',{p:lost}):t('pause.text'))+'</p><button class="play" id="resume">'+t('pause.resume')+'</button><div class="result-actions"><button class="btn" id="settings">'+t('set.title')+'</button><button class="btn" id="back">'+t('btn.toMenu')+'</button></div>';$('resume').onclick=pause;$('settings').onclick=openSettings;$('back').onclick=showMenu;$('pause').textContent=t('btn.resume')}
function pause(lost){if(window.meowOnline?.active){keys.clear();keyOrder.length=0;window.meowOnline.neutral();return}if(state==='settings'){closeSettings();return}if(state==='playing'){accumulator=0;state='paused';keys.clear();keyOrder.length=0;renderPause(typeof lost==='string'?lost:'')}else if(state==='paused'){accumulator=0;state='playing';$('overlay').hidden=true;$('pause').textContent=t('btn.pause');actions.forEach(a=>a.bomb=a.laser=false)}}
function finish(text,winningTeam=null){if(state!=='playing')return;recordRound(options.mode,winningTeam);window.meowShare?.record({mode:options.mode,online:false,world:activeWorld,difficulty:options.difficulty,players,winningTeam,text,local:players.filter(p=>p.human).map(p=>p.i)});state='ended';winner=text;renderResult();sound('win');renderHUD(true)}
function renderResult(){const text=say(winner),share=window.meowShare?.markup()||{teaser:'',button:''};$('overlay').hidden=false;$('panel').innerHTML='<div class="eyebrow">'+t('result.eyebrow')+'</div><h1>'+text+'</h1><p>'+(options.mode==='coop'?t('result.team'):t('result.quiet',{world:worldName(activeWorld)}))+'</p><button class="play" id="again">'+t('result.again')+'</button>'+share.teaser+'<div class="result-actions"><button class="btn" id="leaderboard">'+t('rank.title')+'</button>'+share.button+'<button class="btn" id="back">'+t('btn.toMenu')+'</button></div>';$('again').onclick=start;$('back').onclick=showMenu;$('leaderboard').onclick=openRanking;window.meowShare?.bind(renderResult);}
$('pause').onclick=pause;$('menu').onclick=()=>window.meowOnline?.connected?window.meowOnline.leave():showMenu();$('sound').onclick=()=>{settings.sound.on=!settings.sound.on;saveSettings();sound('pick')};
// The header button switches both effects together; the settings screen has one switch each.
$('rumble').onclick=()=>{settings.rumble=settings.shake=!(settings.rumble||settings.shake);saveSettings()};
window.addEventListener('keydown',e=>{if(capturing){captureKey(e);return}if(e.ctrlKey||e.metaKey||e.altKey)return;if(['SELECT','INPUT','BUTTON'].includes(document.activeElement?.tagName)&&state!=='playing'&&e.code!=='Escape')return;const bound=boundAction(e.code),pauseKey=e.code==='Escape'||(e.code==='KeyP'&&!bound);if(bound||pauseKey)e.preventDefault();if(!keys.has(e.code)){keys.add(e.code);keyOrder.push(e.code)}if(e.repeat)return;if(pauseKey){if(state==='leaderboard')closeRanking();else if(state==='share')window.meowShare.close();else pause();return}if(state==='playing'&&bound&&usesKeyboard(bound.player)&&(bound.action==='bomb'||bound.action==='laser'))actions[bound.player][bound.action]=true});
window.addEventListener('keyup',e=>{keys.delete(e.code);let i=keyOrder.indexOf(e.code);if(i>=0)keyOrder.splice(i,1)});window.addEventListener('blur',()=>{if(capturing){capturing=null;settingsNote='';renderSettings()}keys.clear();keyOrder.length=0;if(state==='playing')pause()});
function pads(){return !settings.pads?[]:Array.from(navigator.getGamepads?.()||[]).filter(Boolean).filter(p=>p.connected)}
let padText='';
// Language switch: only offered in the main menu, so everything on screen can simply be drawn again.
function refreshSettings(){
 $('sound').textContent=t(settings.sound.on?'btn.sound.on':'btn.sound.off');$('sound').setAttribute('aria-pressed',String(settings.sound.on));
 const effects=settings.rumble||settings.shake;$('rumble').textContent=t(effects?'btn.rumble.on':'btn.rumble.off');$('rumble').setAttribute('aria-pressed',String(effects));
 if(!settings.shake){shake=0;shakeStrength=0;canvas.style.transform='none'}
 if(masterGain)masterGain.gain.value=SOUND_GAIN*volume('sound');
 // A changed device is not a lost gamepad.
 padUsed.fill(false);
 renderControls();
}
// Key overview below the arena, always with the current bindings.
function renderControls(){settings.players.forEach((p,i)=>{const names=KEY_ACTIONS.map(a=>keyName(p.keys[a])),move=names.slice(0,4);$('keys'+i).querySelectorAll('.key').forEach((el,j)=>{el.textContent=j?names[j+3]:move.join(move.every(n=>Array.from(n).length===1)?'':' ')})})}
function refreshLanguage(){refreshSettings();padText='';const title=$('worldTitle');if(title)title._world=null;setActiveWorld(activeWorld);if(!ready)return;renderLegend();if(state==='menu')showMenu();else if(state==='settings')renderSettings('#setLang');renderHUD(true)}
onSettings(refreshSettings);onLang(refreshLanguage);refreshLanguage();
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
function padMenu(edge){
 if(state==='menu'){if(edge(14)||edge(15)){let m=['solo','coop','versus'];setMode(m[(m.indexOf(options.mode)+(edge(14)?2:1))%3])}if(edge(12)||edge(13)){const choices=[...WORLD_IDS,'random'];chooseWorld(choices[(choices.indexOf(options.world)+(edge(12)?choices.length-1:1))%choices.length])}if(edge(2)||edge(3))openRanking();else if(edge(0)||edge(9))start()}
 else if(state==='paused'&&(edge(0)||edge(9)))pause();
 else if(state==='settings'){if(!capturing&&(edge(1)||edge(9)))closeSettings()}
 else if(state==='ended'){if(edge(3)&&window.meowShare?.available)window.meowShare.open();else if(edge(2)||edge(3))openRanking();else if(edge(0)||edge(9))start()}
 else if(state==='share'){if(edge(1)||edge(0)||edge(9))window.meowShare.close()}
 else if(state==='leaderboard'){if(edge(14))rankSwitch(-1);else if(edge(15))rankSwitch(1);else if(edge(1)||edge(0)||edge(9))closeRanking()}
}
let padList='';
function gamepads(){
 const pp=pads(),newText=!settings.pads?t('pads.off'):pp.length?t('pads.some',{n:pp.length}):t('pads.none');if(newText!==padText){$('pads').textContent=newText;padText=newText}
 const list=pp.map(p=>p.index).join();if(list!==padList){padList=list;if(state==='settings'&&settingsTab==='controls'&&!capturing)renderSettings()}
 const out=[],own=playerPads(pp),pressed=(p,n)=>!!p.buttons[n]?.pressed,edgeOf=p=>{const old=previousPads[p.index]||[];return n=>pressed(p,n)&&!old[n]};
 const before=state;
 if(before==='playing'){
  own.forEach((p,i)=>{
   if(!p){if(padUsed[i]){padUsed[i]=false;pause('P'+(i+1))}out[i]=null;return}
   const b=n=>pressed(p,n),edge=edgeOf(p);let x=(p.axes[0]||0),y=(p.axes[1]||0);if(b(14))x=-1;if(b(15))x=1;if(b(12))y=-1;if(b(13))y=1;let d=null;if(Math.max(Math.abs(x),Math.abs(y))>.25)d=Math.abs(x)>Math.abs(y)?(x<0?DIRS[1]:DIRS[3]):(y<0?DIRS[2]:DIRS[0]);
   if(d||p.buttons.some(z=>z.pressed))padUsed[i]=true;
   if(edge(0)||edge(1))actions[i].bomb=true;if(edge(2)||edge(3))actions[i].laser=true;out[i]=d;
  });
  if(pp.some(p=>edgeOf(p)(9)))pause();
 }else for(const p of pp){padMenu(edgeOf(p));if(state!==before)break}
 for(const p of pp)previousPads[p.index]=p.buttons.map(z=>z.pressed);
 return out;
}
const KEY_DIRS=['down','left','up','right'];
function keyboard(i){if(!usesKeyboard(i))return null;for(let k=keyOrder.length-1;k>=0;k--){const b=boundAction(keyOrder[k]);if(b?.player===i&&KEY_DIRS.includes(b.action))return DIRS[KEY_DIRS.indexOf(b.action)]}return null}
function drawSprite(img,x,y,w,h=w){if(!img)return;let s=Math.min(w/img.width,h/img.height),iw=Math.round(img.width*s),ih=Math.round(img.height*s);ctx.drawImage(img,Math.round(x+(w-iw)/2),Math.round(y+h-ih),iw,ih)}
function drawCat(p,x,y){
 const img=cats[p.i][p.dir],w=img.width,h=img.height;
 const sx=Math.round(x-w/2),sy=Math.round(y+10-h);const paw=Math.min(2,h);
 // The body never bobs. Only alternating paws change by one native pixel.
 ctx.drawImage(img,0,0,w,h-paw,sx,sy,w,h-paw);
 const motion=state==='playing'&&(p.human?p.moving:p.progress<1),phase=Math.floor((p.human?p.walk:p.progress)*4)%2,mid=Math.floor(w/2);
 ctx.drawImage(img,0,h-paw,mid,paw,sx,sy+h-paw-(motion&&phase===0?1:0),mid,paw);
 ctx.drawImage(img,mid,h-paw,w-mid,paw,sx+mid,sy+h-paw-(motion&&phase===1?1:0),w-mid,paw);
}
// The garden painting carries a mock-up clock on its roof. Cover it with the roof next to it; the real clock lives in the HUD.
function withoutPaintedClock(img){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');if(!x)return img;x.imageSmoothingEnabled=false;x.drawImage(img,0,0);
 x.drawImage(img,432,112,194,40,626,112,194,40);x.drawImage(img,636,162,174,10,636,152,174,10);return c}
function drawFrame(){if(activeWorld!==DEFAULT_WORLD){drawAlternateWorld(ctx,activeWorld,board,imgs.worlds?.[activeWorld],art);return}ctx.fillStyle='#422a47';ctx.fillRect(0,0,W,H);const g=imgs.garden;
 ctx.drawImage(g,0,119,1448,106,0,0,W,OY);
 ctx.drawImage(g,0,998,1448,88,0,OY+ROWS*TILE,W,H-(OY+ROWS*TILE));
 ctx.drawImage(g,0,225,116,773,0,OY,OX,ROWS*TILE);
 ctx.drawImage(g,1349,225,99,773,OX+COLS*TILE,OY,W-OX-COLS*TILE,ROWS*TILE);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let px=OX+x*TILE,py=OY+y*TILE;ctx.fillStyle=(x+y)%2?'#8aa84e':'#91ad50';ctx.fillRect(px,py,TILE,TILE);ctx.drawImage(art.floor,((x*5+y*3)%9===0?451:118),64,201,198,px,py,TILE,TILE);
  if((x+y)%2){ctx.fillStyle='#524d2522';ctx.fillRect(px,py,TILE,TILE)}ctx.fillStyle='#374d2730';ctx.fillRect(px,py+27,TILE,1);ctx.fillRect(px+27,py,1,TILE)}
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let a=board[y][x];if(a){let px=OX+x*TILE,py=OY+y*TILE;ctx.fillStyle='#24302950';ctx.fillRect(px+3,py+23,23,4);drawSprite(a===1?art.lantern:((x+y)%3===0?art.planter:art.crate),px+1,py-2,26,29)}}
}
function draw(){if(!ready)return;
 if(backgroundDirty||!frameCache){drawFrame();if(frameCache){const bc=frameCache.getContext('2d');bc.imageSmoothingEnabled=false;bc.drawImage(canvas,0,0)}backgroundDirty=false}
 else ctx.drawImage(frameCache,0,0);
 for(let a of items){let px=OX+a.x*TILE,py=OY+a.y*TILE;ctx.fillStyle='#ffe6a43b';ctx.fillRect(px+5,py+5,18,19);let img=a.type==='cap'?art.ball:art[a.type];drawSprite(img,px+5,py+3+Math.round(Math.sin(a.age*5)*2),18,20);if(a.type==='cap'){ctx.fillStyle='#fff9db';ctx.fillRect(px+19,py+3,6,2);ctx.fillRect(px+21,py+1,2,6)}}
 for(let b of bombs){let px=OX+b.x*TILE,py=OY+b.y*TILE,sz=22+Math.round(Math.sin(b.t*14)*2);ctx.fillStyle='#3a2a3a50';ctx.fillRect(px+4,py+24,20,3);drawSprite(b.t<.7&&Math.floor(b.t*16)%2===0?art.charged:art.ball,px+(28-sz)/2,py+25-sz,sz,sz)}
 for(let f of flames){let x=OX+f.x*TILE,y=OY+f.y*TILE,k=clamp(f.t/.55,0,1);ctx.fillStyle='rgba(255,131,180,'+(0.3+k*.5)+')';ctx.fillRect(x+1,y+1,26,26);ctx.fillStyle='#ffe1a0';ctx.fillRect(x+4,y+11,20,6);ctx.fillRect(x+11,y+4,6,20);ctx.fillStyle='#fff8e0';ctx.fillRect(x+9,y+9,10,10);if(f.center){ctx.fillStyle='#ff82ba';ctx.fillRect(x+7,y+7,14,14);ctx.fillStyle='#fff1d2';ctx.fillRect(x+10,y+10,8,8)}}
 if(laser){let x=OX+(laser.x+.5)*TILE,y=OY+(laser.y+.5)*TILE;ctx.fillStyle='#ff00403b';ctx.fillRect(x-7,y-7,14,14);ctx.fillStyle='#ff3658';ctx.fillRect(x-3,y-3,6,6);ctx.fillStyle='#fff5f5';ctx.fillRect(x-1,y-1,2,2)}
 const online=window.meowOnline?.active?window.meowOnline:null;
 const drawables=players.filter(p=>p.alive).map(p=>({...(online?online.view(p):p),kind:'cat'}));if(dog&&dog.warning<=0)drawables.push({...(online?online.viewDog(dog):dog),kind:'dog'});drawables.sort((a,b)=>position(a).y-position(b).y);
 for(let p of drawables){const pos=position(p);let x=OX+(pos.x+.5)*TILE,y=OY+(pos.y+.5)*TILE;ctx.fillStyle='#263a2d70';ctx.fillRect(Math.round(x-8),Math.round(y+9),16,3);if(p.kind==='dog'){drawSprite(art.dog,x-14,y-19,28,30);continue}if(p.inv>0&&Math.floor(p.inv*14)%2===0)continue;drawCat(p,x,y);ctx.fillStyle=COLORS[p.i];ctx.fillRect(Math.round(x-6),Math.round(y+13),12,2);if(p.human){ctx.fillStyle='#342a3e';ctx.fillRect(Math.round(x-5),Math.round(y-23),10,7);ctx.fillStyle=COLORS[p.i];ctx.font='7px MeowPixel, monospace';ctx.textAlign='center';ctx.fillText('P'+(p.i+1),Math.round(x),Math.round(y-17))}}
 for(let p of particles){ctx.fillStyle=p.color;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.size,p.size)}
 // scattered petals remain decorative, never obscure gameplay
 for(let i=0;i<5;i++){let x=(i*111+sim*7)%W,y=(i*53+sim*13)%H;if(x<OX||x>=OX+COLS*TILE||y<OY||y>=OY+ROWS*TILE){ctx.fillStyle='#f9a5c5';ctx.fillRect(x|0,y|0,3,2)}}
}
function renderHUD(force=false){if(!force&&performance.now()-hudAt<120)return;hudAt=performance.now();const fmt=n=>String(n).padStart(2,'0'),seconds=Math.ceil(remaining),clockText=fmt(Math.floor(seconds/60))+':'+fmt(seconds%60);
 let markup='';for(let i=0;i<4;i++){if(i===2)markup+='<div class="clock"><small>'+t('hud.round')+'</small><span>'+clockText+'</span></div>';const p=players[i];if(!p){markup+='<div class="player out"><div class="pface"></div><div class="pinfo"><div class="pname">'+t('hud.free')+'</div></div></div>';continue}markup+='<div class="player c'+i+(p.alive?'':' out')+'"><div class="pface"><canvas class="portrait" data-cat="'+i+'" width="32" height="32"></canvas><span class="ptag'+(p.human?'':' cpu')+'">'+(p.human?(window.meowOnline?.active&&i===window.meowOnline.slot?t('hud.you'):'P'+(i+1)):'CPU')+'</span></div><div class="pinfo"><div class="prow"><div class="pname">'+p.name+'</div>'+(options.mode==='coop'?'<span class="team-tag">'+t('team.'+(p.team===0?0:1)+'.tag')+'</span>':'')+'</div><div class="hearts">'+'♥'.repeat(p.hp)+'♡'.repeat(3-p.hp)+'</div><div class="pstats"><span>'+t('hud.cap')+p.cap+'</span><span>'+t('hud.range')+p.range+'</span>'+(p.laser?'<span>•'+p.laser+'</span>':'')+'</div></div></div>'}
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
function frame(now){const dt=clamp((now-last)/1000,0,.1);last=now;const d=gamepads();if(window.meowOnline?.active)window.meowOnline.tick(d,dt);else runFixedSteps(dt,d);if(performance.now()>toastUntil)$('toast').hidden=true;draw();presentShake(shakeOffset(dt));renderHUD();requestAnimationFrame(frame)}
// Exposed diagnostics for automated local regression tests, no network or data collection.
window.meowDebug={ranking:()=>JSON.parse(JSON.stringify(ranking)),spriteInfo:()=>cats.map((dirs,c)=>({name:NAMES[c],directions:dirs.map(s=>({w:s.width,h:s.height,opaque:[...s.getContext('2d').getImageData(0,0,s.width,s.height).data].filter((v,i)=>i%4===3&&v>0).length}))})),snapshot:()=>({state,world:activeWorld,options:{...options},players:players.map(p=>({...p})),bombs:bombs.map(b=>({...b})),flames:flames.map(f=>({...f})),board:board.map(r=>[...r]),items:items.map(i=>({...i})),remaining,sim,dog,laser,shake,settings:JSON.parse(JSON.stringify(settings))}),setMode,chooseWorld,start,pause,move:(i,d)=>movement(players[i],DIRS[d],STEP),place:i=>place(players[i]),setLaser:i=>{players[i].laser=1},castLaser:i=>castLaser(players[i]),advance:(seconds)=>{for(let i=0;i<Math.round(seconds*60)&&state==='playing';i++)update(1/60,[])},setHP:(i,hp)=>{players[i].hp=hp;players[i].alive=hp>0}};
loadArt().catch(e=>{$('panel').textContent=t('error.art')+' '+e.message;console.error(e)});

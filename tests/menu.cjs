// Menus in the built page: every screen by keyboard and by gamepad, ways back, help, focus, online match menu.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const {JSDOM}=require(process.env.JSDOM_PATH||'jsdom');
let frames=[],pads=[],clock=1000,sock;const errors=[];
class FakeWS{static OPEN=1;static CONNECTING=0;constructor(){this.readyState=0;this.sent=[];sock=this}send(s){this.sent.push(JSON.parse(s))}close(){}emit(m){this.onmessage({data:JSON.stringify(m)})}}
const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),{url:'https://meow.example.test/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
 Object.defineProperty(w.navigator,'language',{value:'de-DE',configurable:true});w.console.error=(...a)=>errors.push(a.join(' '));w.requestAnimationFrame=f=>{frames.push(f);return 1};w.performance.now=()=>clock;w.WebSocket=FakeWS;
 w.Image=class{set src(s){this.width=1456;this.height=1088;queueMicrotask(()=>this.onload?.())}};
 w.HTMLCanvasElement.prototype.getContext=function(){return {drawImage(){},fillRect(){},fillText(){},measureText:t=>({width:t.length*8}),getImageData(x,y,a,b){return {data:new Uint8ClampedArray(a*b*4).fill(255)}},putImageData(){}}};w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,';
 w.Audio=class{constructor(){this.paused=true}addEventListener(){}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}};w.navigator.getGamepads=()=>pads;
 // jsdom has no layout: controls stand below each other, tabs, modes and small buttons side by side.
 w.Element.prototype.getBoundingClientRect=function(){const all=[...w.document.querySelectorAll('#overlay button,#overlay select,#overlay input,#overlay a')],row=e=>e.closest('.modes,.world-picker,.result-actions,.settings,.credit');let y=0,x=0,last=null;for(const e of all){const r=row(e);if(r&&r===last)x+=100;else{y+=40;x=0}last=r;if(e===this){const hidden=e.closest('.credit')&&!['menu','splash'].includes(w.document.body.dataset.screen);return {left:x,right:x+(hidden?0:90),top:y,bottom:y+30,width:hidden?0:90,height:30}}}return {left:0,right:0,top:0,bottom:0,width:0,height:0}};
}});
(async()=>{
 const w=dom.window,d=w.document;await new Promise(r=>setTimeout(r,60));
 const st=()=>w.meowDebug.snapshot().state,scr=()=>d.body.dataset.screen,frame=(ms=20)=>{clock+=ms;for(const f of frames.splice(0))f(clock)};
 const key=code=>{const el=d.activeElement||d.body,e=new w.KeyboardEvent('keydown',{code,key:code,bubbles:true,cancelable:true});el.dispatchEvent(e);if(!e.defaultPrevented&&['Enter','Space'].includes(code)&&el.tagName==='BUTTON')el.click();w.dispatchEvent(new w.KeyboardEvent('keyup',{code}));frame()};
 const pad=(...press)=>{pads=[{index:0,connected:true,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:press.includes(i)}))}];frame();pads=[{index:0,connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))}];frame()};
 const A=0,B=1,START=9,UP=12,DOWN=13,LEFT=14,RIGHT=15,on=()=>d.activeElement.id||Object.values(d.activeElement.dataset)[0];
 // Splash, then the whole way with the keyboard.
 frame();assert.equal(scr(),'splash');assert.equal(d.body.dataset.scene,'front');assert.equal(d.getElementById('stage').inert,true);key('KeyX');assert.equal(st(),'menu');
 key('ArrowDown');assert.equal(on(),'play');key('ArrowDown');assert.equal(on(),'onlinePlay');key('ArrowDown');key('ArrowDown');assert.equal(on(),'settings');key('Enter');assert.equal(st(),'settings');
 key('Escape');assert.equal(st(),'menu');assert.equal(on(),'settings','focus returns to where it was');key('ArrowDown');key('Enter');assert.equal(st(),'help');assert.match(d.getElementById('panel').textContent,/Laufen/);assert.equal(d.querySelectorAll('.help-grid .key').length,18);
 key('ArrowDown');key('ArrowUp');key('ArrowLeft');key('ArrowLeft');key('ArrowRight');assert.equal(on(),'extras');key('Enter');assert.equal(d.querySelectorAll('.help-item').length,5);assert.equal(on(),'extras','redrawn screen keeps the focus');key('Escape');
 key('ArrowUp');key('ArrowUp');key('ArrowUp');key('ArrowUp');assert.equal(on(),'play');key('Enter');assert.equal(st(),'setup');key('Escape');assert.equal(st(),'menu');
 // The same with a gamepad only: mode, difficulty, start, pause, settings, help, back to the menu.
 key('ArrowUp');pad(A);assert.equal(st(),'setup');pad(DOWN);assert.equal(on(),'start');pad(UP);assert.equal(d.activeElement.id,'cpu');pad(RIGHT);const cpu=w.meowDebug.snapshot().options.cpu;pad(LEFT);assert.equal(w.meowDebug.snapshot().options.cpu,cpu-1);
 pad(UP);pad(UP);assert.ok(d.activeElement.dataset.mode);pad(LEFT);pad(LEFT);assert.equal(on(),'solo');pad(A);assert.equal(w.meowDebug.snapshot().options.mode,'solo');assert.equal(on(),'solo');pad(START);assert.equal(st(),'playing');frame();
 assert.equal(d.body.dataset.scene,'round');assert.equal(d.getElementById('stage').inert,false);assert.equal(d.getElementById('overlay').hidden,true);
 pad(START);assert.equal(st(),'paused');pad(A);assert.equal(st(),'paused','input right after the pause is ignored');frame(400);pad(DOWN);pad(DOWN);assert.equal(on(),'settings');pad(A);assert.equal(st(),'settings');assert.equal(d.body.dataset.scene,'round');
 const music=w.meowDebug.snapshot().settings.music.level;pad(UP);const range=d.querySelector('[data-level="music"]');range.focus();pad(RIGHT);assert.equal(w.meowDebug.snapshot().settings.music.level,music+1);pad(B);assert.equal(st(),'paused');frame(400);assert.equal(on(),'settings');pad(RIGHT);assert.equal(on(),'help');pad(A);assert.equal(st(),'help');pad(B);frame(400);pad(B);assert.equal(st(),'playing');
 // Mashing the button at the end of a round does not start the next one.
 for(const p of w.meowDebug.snapshot().players)if(!p.human)w.meowDebug.setHP(p.i,0);w.meowDebug.advance(.1);assert.equal(st(),'ended');frame();pad(A);key('Space');assert.equal(st(),'ended');frame(1000);pad(A);assert.equal(st(),'playing');frame();
 key('Escape');frame(400);d.getElementById('back').click();frame();assert.equal(st(),'menu');
 // Online: the menu opens on top of the running match, inputs stop, snapshots go on, the end of the round closes it.
 d.getElementById('onlinePlay').click();frame();key('Escape');assert.equal(st(),'menu');d.getElementById('onlinePlay').click();d.getElementById('createRoom').click();sock.readyState=1;sock.onopen();sock.emit({type:'hello',id:'a',protocol:4});sock.emit({type:'room',host:'a',code:'ABC234',status:'lobby',total:2,difficulty:'normal',world:'living-room',humans:[{id:'a'},{id:'b'}]});frame();key('Escape');assert.equal(st(),'online-lobby','Escape does not close the room');
 sock.emit({type:'start',slot:0,world:'living-room'});const cats=w.meowDebug.snapshot().players.slice(0,2).map(p=>({...p,human:true,alive:true})),snap=(extra={})=>sock.emit({type:'snapshot',acks:[-1],events:[],data:{world:'living-room',state:'playing',winner:'',players:cats,board:w.meowDebug.snapshot().board,bombs:[],flames:[],items:[],laser:null,dog:null,remaining:100,sim:5,...extra}});snap();frame();assert.equal(scr(),'playing');
 key('Escape');assert.equal(scr(),'match');assert.match(d.getElementById('panel').textContent,/läuft weiter/);snap({sim:5.1});frame(400);assert.equal(scr(),'match');assert.equal(st(),'playing');
 w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyD'}));frame(50);assert.ok(sock.sent.filter(m=>m.type==='input').slice(-2).every(m=>m.dir===null),'cat stands still');
 d.getElementById('settings').click();frame();assert.equal(scr(),'settings');key('Escape');frame(400);assert.equal(scr(),'match');key('Escape');assert.equal(scr(),'playing');assert.equal(d.getElementById('overlay').hidden,true);
 key('Escape');snap({state:'ended',winner:{k:'win.cat',name:'Cleo'},sim:6});frame();assert.equal(scr(),'ended');assert.ok(d.getElementById('onlineAgain'));d.getElementById('onlineBack').click();frame();assert.equal(scr(),'menu');
 assert.deepEqual(errors,[]);console.log('PASS menus: splash, keyboard and gamepad through every screen, focus memory, ways back, mash guard, online match menu.');dom.window.close();
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1});

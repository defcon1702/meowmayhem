const vm=require('node:vm');const fs=require('node:fs');const assert=require('node:assert/strict');
const elems=new Map(), stub=()=>({hidden:false,innerHTML:'',textContent:'',getContext:()=>({imageSmoothingEnabled:false}),querySelectorAll:()=>[],add(){},value:'',onclick:null,setAttribute(){},style:{}});
let pads=[];const stored=new Map();const localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
const context=vm.createContext({console,performance:{now:()=>1000},document:{getElementById(id){if(!elems.has(id))elems.set(id,stub());return elems.get(id)},activeElement:{}},navigator:{getGamepads:()=>pads},window:{addEventListener(){},localStorage}, Option:function(){},Math});
const code=fs.readFileSync(require('node:path').join(__dirname,'../src/i18n.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/settings.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/worlds.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/rules.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/settings-panel.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/menu.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/game.js'),'utf8').replace(/loadArt\(\)\.catch\(e=>\{[^\n]*\}\);/,'');
vm.runInContext(code,context);
const ev=s=>vm.runInContext(s,context);
ev("ready=true; settings.sound.on=false; renderHUD=()=>{}; options.mode='coop'; options.cpu=2; start()");
assert.equal(ev('players.length'),4);
assert.deepEqual(JSON.parse(ev('JSON.stringify(players.map(p=>p.name))')),['Cleo','Leo','Suri','Kiana']);
assert.equal(ev('players[0].team'),ev('players[1].team'));assert.notEqual(ev('players[0].team'),ev('players[2].team'));
ev('movement(players[0],DIRS[3],.3); movement(players[0],null,.25)');assert.equal(ev('cell(players[0]).x'),1);
assert.equal(ev('place(players[0])'),true);assert.equal(ev('place(players[0])'),false);
ev('board=Array.from({length:ROWS},()=>Array(COLS).fill(0)); players[0].x=players[0].tx=2; players[0].y=players[0].ty=2; players[0].progress=1; bombs=[]; players[0].cap=2; place(players[0]); players[0].x=players[0].tx=4;place(players[0]);board[2][5]=2;');
// A wave does not set the next ball off at once but 0.1 s later; a ball that was about to go off anyway keeps its shorter fuse.
assert.equal(ev('bombs.length'),2);ev('explode(bombs[0])');assert.equal(ev('bombs.length'),1);assert.equal(ev('bombs[0].t'),.1);assert.equal(ev('board[2][5]'),2);ev('for(const b of [...bombs]){b.t-=.09;if(b.t<=0)explode(b)}');assert.equal(ev('bombs.length'),1);ev('for(const b of [...bombs]){b.t-=.02;if(b.t<=0)explode(b)}');assert.equal(ev('bombs.length'),0);assert.equal(ev('board[2][5]'),0);
{ev('const keep=bombs,keepFlames=flames;bombs=[{id:901,x:0,y:0,t:1,range:2,owner:0,team:0},{id:902,x:1,y:0,t:.04,range:2,owner:0,team:0},{id:903,x:0,y:2,t:2,range:1,owner:0,team:0}];explode(bombs[0])');assert.equal(ev('bombs.find(b=>b.id===902).t'),.04);assert.equal(ev('bombs.find(b=>b.id===903).t'),.1);assert.equal(ev('dangerMap().get(key(0,3))'),.1);ev('bombs=[{id:904,x:4,y:4,t:1,range:2,owner:0,team:0},{id:905,x:6,y:4,t:2,range:2,owner:0,team:0}]');assert.ok(Math.abs(ev('dangerMap().get(key(8,4))')-1.1)<1e-9);ev('bombs=[];flames=flames.filter(f=>f.y===2)')}
assert.ok(ev('flames.length')>4);
ev('players[0].alive=players[1].alive=true; players[0].hp=players[1].hp=3; players[0].inv=players[1].inv=0; players[0].x=players[0].tx=2;players[0].y=players[0].ty=2;players[1].x=players[1].tx=3;players[1].y=players[1].ty=2;players[1].progress=1; update(.01,[])');assert.equal(ev('players[0].hp'),2);assert.equal(ev('players[1].hp'),3);
ev('players[0].laser=1;players[0].dir=3;castLaser(players[0])');assert.equal(ev('players[0].laser'),0);assert.ok(ev('laser.x>2'));
ev('pause()');assert.equal(ev('state'),'paused');ev('pause()');assert.equal(ev('state'),'playing');
ev('options.mode="solo";options.cpu=3;start()');assert.equal(ev('players.filter(p=>p.human).length'),1);assert.equal(ev('players.length'),4);
const initial=ev('board.flat().filter(n=>n===2).length');ev('for(let i=0;i<1200&&state==="playing";i++)update(1/60,[])');let after=ev('board.flat().filter(n=>n===2).length');assert.ok(after<initial,'CPU should destroy obstacles');
console.log('CPU 20 seconds:',initial,'→',after,'crates',ev('players.map(p=>({x:p.x,y:p.y,hp:p.hp}))'));
ev('options.mode="versus";options.cpu=0;start()');assert.equal(ev('players.length'),2);
pads=[{index:0,connected:true,axes:[1,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===0}))},{index:1,connected:true,axes:[-1,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===0}))}];
ev('let directions=gamepads();update(.01,directions)');assert.equal(ev('bombs.length'),2);assert.ok(ev('players[0].x>0'));assert.ok(ev('players[1].x<12'));
ev('players[1].hp=0;players[1].alive=false;update(.01,[])');assert.equal(ev('state'),'ended');assert.equal(ev('JSON.stringify(winner)'),'{"k":"win.cat","name":"Cleo"}');assert.equal(ev('say(winner)'),'Cleo gewinnt!');assert.equal(ev('LANG="en";say(winner)'),'Cleo wins!');ev('LANG="de"');
// v0.2: continuous movement consumes leftover dt, quick reversal, max four cats, screen shake and rumble.
ev('options.mode="solo";options.cpu=3;start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));movement(players[0],DIRS[3],.60)');
assert.ok(Math.abs(ev('players[0].x')-2.1)<1e-8);assert.ok(ev('players[0].moving'));
ev('movement(players[0],DIRS[1],.01)');assert.ok(Math.abs(ev('players[0].x')-2.065)<1e-8);assert.equal(ev('players[0].dir'),1);
assert.equal(ev('cpuMax()'),3);ev('options.mode="coop";options.cpu=2;start()');assert.equal(ev('cpuMax()'),2);assert.equal(ev('players.length'),4);
let effects=[];pads=[0,1].map(index=>({index,connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false})),vibrationActuator:{playEffect:(kind,opts)=>{effects.push({index,kind,opts});return Promise.resolve()}}}));
ev('settings.rumble=settings.shake=true;rumble({x:0,y:0,range:2})');assert.ok(ev('shake>0'));assert.equal(effects.length,2);assert.ok(effects[0].opts.strongMagnitude>effects[1].opts.strongMagnitude);
ev('settings.rumble=settings.shake=false;shake=0;rumble({x:0,y:0,range:2})');assert.equal(ev('shake'),0);assert.equal(effects.length,2);
ev('backgroundDirty=false;makeBoard(false)');assert.equal(ev('backgroundDirty'),true);
console.log('PASS v0.2: continuous movement, immediate reversal, max four, proximity haptics, screen shake, toggle and render-cache invalidation.');
console.log('PASS: movement, capacity, blast chains, destruction, friendly fire, laser, pause, CPU movement/destruction, solo/coop/versus, simulated two gamepads, round result.');

// Local leaderboard: mode isolation, team wins, timeouts, draws, aborted and repeated rounds, persistence.
const getRanking=()=>JSON.parse(ev('JSON.stringify(ranking)'));
ev('ranking=emptyRanking();options.mode="versus";options.cpu=0;start();players[1].alive=false;players[1].hp=0;update(.01,[])');
assert.deepEqual(getRanking().versus.wins,[1,0,0,0]);
ev('finish("repeat",0);openRanking()');assert.equal(ev('state'),'leaderboard');assert.equal(ev('rankMode'),'versus');ev('rankSwitch(1)');assert.equal(ev('rankMode'),'solo');ev('closeRanking()');assert.equal(ev('state'),'ended');assert.equal(getRanking().versus.wins[0],1);
ev('options.mode="coop";options.cpu=2;start();players[0].alive=players[1].alive=false;players[0].hp=players[1].hp=0;update(.01,[])');assert.deepEqual(getRanking().coop.wins,[0,1]);
ev('options.mode="solo";options.cpu=1;start();players.forEach(p=>{p.alive=false;p.hp=0});update(.01,[])');assert.equal(getRanking().solo.draws,1);
ev('options.mode="versus";options.cpu=0;start();remaining=.01;players[0].hp=1;players[1].hp=3;update(.02,[])');assert.deepEqual(getRanking().versus.wins,[1,1,0,0]);
assert.equal(ev('rankingRows("versus")[1].rank'),1);assert.equal(ev('rankTotal("versus")'),2);
ev('start();showMenu()');assert.equal(ev('rankTotal("versus")'),2);
assert.deepEqual(JSON.parse(stored.get('meow-mayhem.ranking.v1')),getRanking());assert.equal(ev('rankingPersistent'),true);
ev('ranking=normalizeRanking(JSON.parse(window.localStorage.getItem(RANK_KEY)))');assert.equal(ev('rankTotal("versus")'),2);
assert.equal(ev('normalizeRanking({solo:{wins:[-4,"5",2],draws:NaN}}).solo.wins[2]'),2);assert.equal(ev('normalizeRanking({solo:{wins:[-4]}}).solo.wins[0]'),0);
ev('window.localStorage.setItem=()=>{throw Error("blocked")};options.mode="versus";options.cpu=0;start();finish("Cleo gewinnt!",0)');assert.equal(ev('rankingPersistent'),false);assert.equal(getRanking().versus.wins[0],2);
console.log('PASS ranking: mode isolation, CPU/team wins, timeout, draw, tied rank, no duplicate or aborted round, reload and storage fallback.');

// v0.4: free position, exact stop, corner glide, walls, bomb pass, fixed rate.
ev('options.mode="versus";options.cpu=0;start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));movement(players[0],DIRS[3],.2)');
assert.ok(Math.abs(ev('players[0].x')-.7)<1e-8);ev('movement(players[0],null,.5)');assert.ok(Math.abs(ev('players[0].x')-.7)<1e-8);assert.equal(ev('players[0].moving'),false);
ev('movement(players[0],DIRS[0],.2)');assert.ok(Math.abs(ev('players[0].x')-1)<1e-8);assert.ok(Math.abs(ev('players[0].y')-.4)<1e-8);
ev('players[0].x=players[0].tx=.7;players[0].y=players[0].ty=0;board[1][1]=1;movement(players[0],DIRS[0],.3)');assert.ok(Math.abs(ev('players[0].x'))<1e-8);assert.ok(ev('players[0].y>.3'));
ev('players[0].x=players[0].tx=0;players[0].y=players[0].ty=0;board[0][2]=2;movement(players[0],DIRS[3],1)');assert.ok(Math.abs(ev('players[0].x')-1)<1e-8);
ev('board[0][2]=0;players[0].x=players[0].tx=0;players[0].y=players[0].ty=0;place(players[0]);movement(players[0],DIRS[3],.3)');assert.equal(ev('bombs[0].pass.includes(0)'),false);assert.ok(ev('players[0].x>=1'));ev('movement(players[0],DIRS[1],.3)');assert.ok(Math.abs(ev('players[0].x')-1)<1e-8);
const fixedRun=(fps)=>ev('start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));for(let i=0;i<'+fps+';i++)runFixedSteps(1/'+fps+', [DIRS[3],null]);position(players[0]).x');
assert.ok(Math.abs(fixedRun(30)-fixedRun(120))<1e-8);assert.ok(Math.abs(fixedRun(60)-3.5)<1e-8);
ev('settings.rumble=settings.shake=true;rumble({x:0,y:0,range:2})');for(let i=0;i<10;i++){let o=JSON.parse(ev('JSON.stringify(shakeOffset(.01))'));assert.ok(Number.isInteger(o.x)&&Number.isInteger(o.y)&&Math.abs(o.x)<=2&&Math.abs(o.y)<=2)}ev('shakeOffset(.2)');assert.equal(ev('shake'),0);
console.log('PASS v0.4: immediate stop/reversal, corner glide nearest/alternate lane, solid walls, bomb re-entry blocked, equal 30/60/120 Hz movement, integer shake decay.');

// World selection and prediction share gameplay collision and must not mutate authoritative bombs.
for(const id of ['koi-sakura','living-room','vet-clinic','midnight-matsuri','mochi-workshop']){ev('options.world='+JSON.stringify(id)+';start()');assert.equal(ev('activeWorld'),id)}
ev('options.world="random";start()');assert.ok(ev('WORLD_IDS.includes(activeWorld)'));let prior=ev('activeWorld');ev('start()');assert.notEqual(ev('activeWorld'),prior);
ev('board=Array.from({length:ROWS},()=>Array(COLS).fill(0)); players[0].x=0;players[0].y=0; bombs=[{id:100,x:0,y:0,pass:[0]}];let ghost={...players[0],predictionLost:[]};movement(ghost,DIRS[3],.3);movement(ghost,DIRS[1],.3)');
assert.equal(ev('bombs[0].pass.includes(0)'),true);assert.ok(ev('ghost.predictionLost.includes(100)'));assert.ok(ev('ghost.x>=.5'));
console.log('PASS world selection, random non-repeat, and prediction without authoritative bomb mutations.');

// Dog and rolling yarn: one dog, stopped by obstacles, nudges balls ahead of it; a ball rolls until something is in its way.
{const open='start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));items=[];flames=[];for(const p of players){p.x=p.tx=12;p.y=p.ty=8;p.progress=1}players[1].x=players[1].tx=10;';
 const ball=(x,y,t=9)=>'bombs.push({id:nextBomb++,x:'+x+',y:'+y+',owner:0,team:0,t:'+t+',range:1,pass:[]});';
 const dogAt=(x,y)=>'dog={x:'+x+',y:'+y+',tx:'+x+',ty:'+y+',progress:1,warning:0,ttl:99,route:0,dir:3};';
 const run=s=>'for(let i=0;i<'+Math.round(s*60)+';i++){updateRolling(STEP);updateDog(STEP)}';
 // Free row: the ball leaves faster than the dog follows and stops in front of the far wall.
 ev(open+ball(1,0)+dogAt(0,0)+run(.05));assert.equal(ev('bombs[0].x'),2);assert.equal(ev('JSON.stringify([dog.tx,dog.ty])'),'[1,0]');assert.ok(ev('bombs[0].roll'));
 ev(run(2));assert.equal(ev("bombs[0].x"),12);assert.equal(ev('bombs[0].roll'),null);assert.equal(ev('bombs[0].slide'),1);assert.ok(ev('dog.x<12'));
 // The dog never shares a cell with a ball, however long it runs.
 ev(open+ball(3,0)+ball(12,4)+ball(6,8)+dogAt(0,0));for(let i=0;i<900;i++){ev('updateRolling(STEP);updateDog(STEP)');assert.equal(ev('bombs.some(b=>b.x===dog.x&&b.y===dog.y||b.x===dog.tx&&b.y===dog.ty)'),false)}
 // A ball stops in front of an obstacle, another ball, a cat and an item.
 for(const [block,stop] of [['board[0][5]=2;',4],[ball(6,0),5],['players[1].x=players[1].tx=7;players[1].y=players[1].ty=0;',6],['items.push({x:4,y:0,type:"fish",age:1});',3]]){ev(open+ball(1,0)+block+dogAt(0,0)+run(1.5));assert.equal(ev('bombs[0].x'),stop,block)}
 // A ball that cannot move blocks the dog: it turns around instead of walking through.
 ev(open+'board[0][2]=1;'+ball(1,0)+dogAt(0,0)+run(.2));assert.equal(ev('JSON.stringify([bombs[0].x,bombs[0].y])'),'[1,0]');assert.equal(ev('JSON.stringify([dog.tx,dog.ty])'),'[0,1]');assert.equal(ev('dog.dir'),0);
 // Walls and obstacles stop the dog as before.
 ev(open+'board[0][1]=2;board[1][0]=2;'+dogAt(0,0)+run(1));assert.equal(ev('JSON.stringify([dog.x,dog.y,dog.progress])'),'[0,0,1]');
 // The fuse keeps running while the ball rolls, and the blast is where the ball counts.
 ev(open+ball(1,0,.2)+dogAt(0,0)+'for(let i=0;i<30;i++)update(STEP,[])');assert.equal(ev('bombs.length'),0);assert.ok(ev('flames.some(f=>f.center&&f.x>1&&f.y===0)'));
 // Rolling into a yarn wave sets the ball off.
 ev(open+ball(1,0)+'flames.push({x:4,y:0,t:5,owner:1,team:1});'+dogAt(0,0)+run(.6));assert.equal(ev('bombs.length'),0);
 // A rolling ball is not nudged a second time; only one dog exists at a time.
 ev(open+ball(1,0)+'nudge(bombs[0],DIRS[3])');assert.equal(ev('nudge(bombs[0],DIRS[0])'),false);
 ev(open+'sim=45;dogAt=45;updateDog(STEP);dog.mark=1;sim=200;updateDog(STEP)');assert.equal(ev('dog.mark'),1);
 ev('dog=null;bombs=[]');
 console.log('PASS dog and rolling yarn: nudge, stop conditions, blocked dog turns, fuse while rolling, wave ignition, single dog.');
}

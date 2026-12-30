const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const elems = new Map(),
  stub = () => ({
    hidden: false,
    innerHTML: '',
    textContent: '',
    getContext: () => ({ imageSmoothingEnabled: false }),
    querySelectorAll: () => [],
    add() {},
    value: '',
    onclick: null,
    setAttribute() {},
    style: {},
  });
let pads = [];
const stored = new Map();
const localStorage = { getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v) };
const context = vm.createContext({
  console,
  performance: { now: () => 1000 },
  document: {
    getElementById(id) {
      if (!elems.has(id)) elems.set(id, stub());
      return elems.get(id);
    },
    activeElement: {},
  },
  navigator: { getGamepads: () => pads },
  window: { addEventListener() {}, localStorage },
  Option: function () {},
  Math,
});
const { bundle, plainState, withoutArt } = require('./bundle.cjs');
// Online, winner card and soundtrack are left out: the game runs without them, as it does before they have loaded.
context.require = () => ({});
vm.runInContext(withoutArt(bundle('src/game.ts', { external: ['./online.ts', './share.ts', './music.ts'] })), context);
const ev = (s) => context.__ev(s);
ev(plainState);
ev("ready=true; settings.sound.on=false; renderHUD=()=>{}; options.mode='coop'; options.cpu=2; start()");
assert.equal(ev('players.length'), 4);
assert.deepEqual(JSON.parse(ev('JSON.stringify(players.map(p=>p.name))')), ['Cleo', 'Leo', 'Suri', 'Kiana']);
assert.equal(ev('players[0].team'), ev('players[1].team'));
assert.notEqual(ev('players[0].team'), ev('players[2].team'));
ev('movement(players[0],DIRS[3],.3); movement(players[0],null,.25)');
assert.equal(ev('cell(players[0]).x'), 1);
assert.equal(ev('place(players[0])'), true);
assert.equal(ev('place(players[0])'), false);
ev(
  'board=Array.from({length:ROWS},()=>Array(COLS).fill(0)); players[0].x=players[0].tx=2; players[0].y=players[0].ty=2; players[0].progress=1; bombs=[]; players[0].cap=2; place(players[0]); players[0].x=players[0].tx=4;place(players[0]);board[2][5]=2;',
);
// A wave does not set the next ball off at once but 0.1 s later; a ball that was about to go off anyway keeps its shorter fuse.
assert.equal(ev('bombs.length'), 2);
ev('explode(bombs[0])');
assert.equal(ev('bombs.length'), 1);
assert.equal(ev('bombs[0].t'), 0.1);
assert.equal(ev('board[2][5]'), 2);
ev('for(const b of [...bombs]){b.t-=.09;if(b.t<=0)explode(b)}');
assert.equal(ev('bombs.length'), 1);
ev('for(const b of [...bombs]){b.t-=.02;if(b.t<=0)explode(b)}');
assert.equal(ev('bombs.length'), 0);
assert.equal(ev('board[2][5]'), 0);
{
  ev(
    'globalThis.keep=bombs;globalThis.keepFlames=flames;bombs=[{id:901,x:0,y:0,t:1,range:2,owner:0,team:0},{id:902,x:1,y:0,t:.04,range:2,owner:0,team:0},{id:903,x:0,y:2,t:2,range:1,owner:0,team:0}];explode(bombs[0])',
  );
  assert.equal(ev('bombs.find(b=>b.id===902).t'), 0.04);
  assert.equal(ev('bombs.find(b=>b.id===903).t'), 0.1);
  assert.equal(ev('dangerMap().get(key(0,3))'), 0.1);
  ev('bombs=[{id:904,x:4,y:4,t:1,range:2,owner:0,team:0},{id:905,x:6,y:4,t:2,range:2,owner:0,team:0}]');
  assert.ok(Math.abs(ev('dangerMap().get(key(8,4))') - 1.1) < 1e-9);
  ev('bombs=[];flames=flames.filter(f=>f.y===2)');
}
assert.ok(ev('flames.length') > 4);
ev(
  'players[0].alive=players[1].alive=true; players[0].hp=players[1].hp=3; players[0].inv=players[1].inv=0; players[0].x=players[0].tx=2;players[0].y=players[0].ty=2;players[1].x=players[1].tx=3;players[1].y=players[1].ty=2;players[1].progress=1; update(.01,[])',
);
assert.equal(ev('players[0].hp'), 2);
assert.equal(ev('players[1].hp'), 3);
ev('players[0].laser=1;players[0].dir=3;castLaser(players[0])');
assert.equal(ev('players[0].laser'), 0);
assert.ok(ev('laser.x>2'));
ev('pause()');
assert.equal(ev('state'), 'paused');
ev('pause()');
assert.equal(ev('state'), 'playing');
ev('options.mode="solo";options.cpu=3;start()');
assert.equal(ev('players.filter(p=>p.human).length'), 1);
assert.equal(ev('players.length'), 4);
const initial = ev('board.flat().filter(n=>n===2).length');
ev('for(let i=0;i<1200&&state==="playing";i++)update(1/60,[])');
let after = ev('board.flat().filter(n=>n===2).length');
assert.ok(after < initial, 'CPU should destroy obstacles');
console.log('CPU 20 seconds:', initial, '→', after, 'crates', ev('players.map(p=>({x:p.x,y:p.y,hp:p.hp}))'));
ev('options.mode="versus";options.cpu=0;start()');
assert.equal(ev('players.length'), 2);
pads = [
  {
    index: 0,
    mapping: 'standard',
    connected: true,
    axes: [1, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 0 })),
  },
  {
    index: 1,
    mapping: 'standard',
    connected: true,
    axes: [-1, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 0 })),
  },
];
ev('globalThis.directions=gamepads();update(.01,directions)');
assert.equal(ev('bombs.length'), 2);
assert.ok(ev('players[0].x>0'));
assert.ok(ev('players[1].x<12'));
ev('players[1].hp=0;players[1].alive=false;update(.01,[])');
assert.equal(ev('state'), 'ended');
assert.equal(ev('JSON.stringify(winner)'), '{"k":"win.cat","name":"Cleo"}');
assert.equal(ev('say(winner)'), 'Cleo gewinnt!');
assert.equal(ev('LANG="en";say(winner)'), 'Cleo wins!');
ev('LANG="de"');
// v0.2: continuous movement consumes leftover dt, quick reversal, max four cats, screen shake and rumble.
ev(
  'options.mode="solo";options.cpu=3;start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));movement(players[0],DIRS[3],.60)',
);
assert.ok(Math.abs(ev('players[0].x') - 2.1) < 1e-8);
assert.ok(ev('players[0].moving'));
ev('movement(players[0],DIRS[1],.01)');
assert.ok(Math.abs(ev('players[0].x') - 2.065) < 1e-8);
assert.equal(ev('players[0].dir'), 1);
assert.equal(ev('cpuMax()'), 3);
ev('options.mode="coop";options.cpu=2;start()');
assert.equal(ev('cpuMax()'), 2);
assert.equal(ev('players.length'), 4);
let effects = [];
pads = [0, 1].map((index) => ({
  index,
  mapping: 'standard',
  connected: true,
  axes: [0, 0],
  buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
  vibrationActuator: {
    playEffect: (kind, opts) => {
      effects.push({ index, kind, opts });
      return Promise.resolve();
    },
  },
}));
ev('settings.rumble=settings.shake=true;rumble({x:0,y:0,range:2})');
assert.ok(ev('shake>0'));
assert.equal(effects.length, 2);
assert.ok(effects[0].opts.strongMagnitude > effects[1].opts.strongMagnitude);
ev('settings.rumble=settings.shake=false;shake=0;rumble({x:0,y:0,range:2})');
assert.equal(ev('shake'), 0);
assert.equal(effects.length, 2);
ev('backgroundDirty=false;makeBoard(false)');
assert.equal(ev('backgroundDirty'), true);
console.log(
  'PASS v0.2: continuous movement, immediate reversal, max four, proximity haptics, screen shake, toggle and render-cache invalidation.',
);
console.log(
  'PASS: movement, capacity, blast chains, destruction, friendly fire, laser, pause, CPU movement/destruction, solo/coop/versus, simulated two gamepads, round result.',
);

// Local leaderboard: mode isolation, team wins, timeouts, draws, aborted and repeated rounds, persistence.
const getRanking = () => JSON.parse(ev('JSON.stringify(ranking)'));
ev(
  'ranking=emptyRanking();options.mode="versus";options.cpu=0;start();players[1].alive=false;players[1].hp=0;update(.01,[])',
);
assert.deepEqual(getRanking().versus.wins, [1, 0, 0, 0]);
ev('finish("repeat",0);openRanking()');
assert.equal(ev('state'), 'leaderboard');
assert.equal(ev('rankMode'), 'versus');
ev('closeRanking()');
assert.equal(ev('state'), 'ended');
assert.equal(getRanking().versus.wins[0], 1);
ev(
  'options.mode="coop";options.cpu=2;start();players[0].alive=players[1].alive=false;players[0].hp=players[1].hp=0;update(.01,[])',
);
assert.deepEqual(getRanking().coop.wins, [0, 1]);
ev('options.mode="solo";options.cpu=1;start();players.forEach(p=>{p.alive=false;p.hp=0});update(.01,[])');
assert.equal(getRanking().solo.draws, 1);
ev('options.mode="versus";options.cpu=0;start();remaining=.01;players[0].hp=1;players[1].hp=3;update(.02,[])');
assert.deepEqual(getRanking().versus.wins, [1, 1, 0, 0]);
assert.equal(ev('rankingRows("versus")[1].rank'), 1);
assert.equal(ev('rankTotal("versus")'), 2);
ev('start();showMenu()');
assert.equal(ev('rankTotal("versus")'), 2);
assert.deepEqual(JSON.parse(stored.get('meow-mayhem.ranking.v1')), getRanking());
assert.equal(ev('rankingPersistent'), true);
ev('ranking=normalizeRanking(JSON.parse(window.localStorage.getItem(RANK_KEY)))');
assert.equal(ev('rankTotal("versus")'), 2);
assert.equal(ev('normalizeRanking({solo:{wins:[-4,"5",2],draws:NaN}}).solo.wins[2]'), 2);
assert.equal(ev('normalizeRanking({solo:{wins:[-4]}}).solo.wins[0]'), 0);
ev(
  'window.localStorage.setItem=()=>{throw Error("blocked")};options.mode="versus";options.cpu=0;start();finish("Cleo gewinnt!",0)',
);
assert.equal(ev('rankingPersistent'), false);
assert.equal(getRanking().versus.wins[0], 2);
console.log(
  'PASS ranking: mode isolation, CPU/team wins, timeout, draw, tied rank, no duplicate or aborted round, reload and storage fallback.',
);

// v0.4: free position, exact stop, corner glide, walls, bomb pass, fixed rate.
ev(
  'options.mode="versus";options.cpu=0;start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));movement(players[0],DIRS[3],.2)',
);
assert.ok(Math.abs(ev('players[0].x') - 0.7) < 1e-8);
ev('movement(players[0],null,.5)');
assert.ok(Math.abs(ev('players[0].x') - 0.7) < 1e-8);
assert.equal(ev('players[0].moving'), false);
ev('movement(players[0],DIRS[0],.2)');
assert.ok(Math.abs(ev('players[0].x') - 1) < 1e-8);
assert.ok(Math.abs(ev('players[0].y') - 0.4) < 1e-8);
ev('players[0].x=players[0].tx=.7;players[0].y=players[0].ty=0;board[1][1]=1;movement(players[0],DIRS[0],.3)');
assert.ok(Math.abs(ev('players[0].x')) < 1e-8);
assert.ok(ev('players[0].y>.3'));
ev('players[0].x=players[0].tx=0;players[0].y=players[0].ty=0;board[0][2]=2;movement(players[0],DIRS[3],1)');
assert.ok(Math.abs(ev('players[0].x') - 1) < 1e-8);
ev(
  'board[0][2]=0;players[0].x=players[0].tx=0;players[0].y=players[0].ty=0;place(players[0]);movement(players[0],DIRS[3],.3)',
);
assert.equal(ev('bombs[0].pass.includes(0)'), false);
assert.ok(ev('players[0].x>=1'));
ev('movement(players[0],DIRS[1],.3)');
assert.ok(Math.abs(ev('players[0].x') - 1) < 1e-8);
const fixedRun = (fps) =>
  ev(
    'start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));for(let i=0;i<' +
      fps +
      ';i++)runFixedSteps(1/' +
      fps +
      ', [DIRS[3],null]);position(players[0]).x',
  );
assert.ok(Math.abs(fixedRun(30) - fixedRun(120)) < 1e-8);
assert.ok(Math.abs(fixedRun(60) - 3.5) < 1e-8);
ev('settings.rumble=settings.shake=true;rumble({x:0,y:0,range:2})');
for (let i = 0; i < 10; i++) {
  let o = JSON.parse(ev('JSON.stringify(shakeOffset(.01))'));
  assert.ok(Number.isInteger(o.x) && Number.isInteger(o.y) && Math.abs(o.x) <= 2 && Math.abs(o.y) <= 2);
}
ev('shakeOffset(.2)');
assert.equal(ev('shake'), 0);
console.log(
  'PASS v0.4: immediate stop/reversal, corner glide nearest/alternate lane, solid walls, bomb re-entry blocked, equal 30/60/120 Hz movement, integer shake decay.',
);

// World selection and prediction share gameplay collision and must not mutate authoritative bombs.
for (const id of ['koi-sakura', 'living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop']) {
  ev('options.world=' + JSON.stringify(id) + ';start()');
  assert.equal(ev('activeWorld'), id);
}
ev('options.world="random";start()');
assert.ok(ev('WORLD_IDS.includes(activeWorld)'));
let prior = ev('activeWorld');
ev('start()');
assert.notEqual(ev('activeWorld'), prior);
ev(
  'board=Array.from({length:ROWS},()=>Array(COLS).fill(0)); players[0].x=0;players[0].y=0; bombs=[{id:100,x:0,y:0,pass:[0]}];globalThis.ghost={...players[0],predictionLost:[]};movement(ghost,DIRS[3],.3);movement(ghost,DIRS[1],.3)',
);
assert.equal(ev('bombs[0].pass.includes(0)'), true);
assert.ok(ev('ghost.predictionLost.includes(100)'));
assert.ok(ev('ghost.x>=.5'));
console.log('PASS world selection, random non-repeat, and prediction without authoritative bomb mutations.');

// Dog and rolling yarn: one dog, stopped by obstacles, nudges balls ahead of it; a ball rolls until something is in its way.
{
  const open =
    'start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));items=[];flames=[];for(const p of players){p.x=p.tx=12;p.y=p.ty=8;p.progress=1}players[1].x=players[1].tx=10;';
  const ball = (x, y, t = 9) =>
    'bombs.push({id:nextBomb++,x:' + x + ',y:' + y + ',owner:0,team:0,t:' + t + ',range:1,pass:[]});';
  const dogAt = (x, y) =>
    'dog={x:' + x + ',y:' + y + ',tx:' + x + ',ty:' + y + ',progress:1,warning:0,ttl:99,route:0,dir:3};';
  const run = (s) => 'for(let i=0;i<' + Math.round(s * 60) + ';i++){updateRolling(STEP);updateDog(STEP)}';
  // Free row: the ball leaves faster than the dog follows and stops in front of the far wall.
  ev(open + ball(1, 0) + dogAt(0, 0) + run(0.05));
  assert.equal(ev('bombs[0].x'), 2);
  assert.equal(ev('JSON.stringify([dog.tx,dog.ty])'), '[1,0]');
  assert.ok(ev('bombs[0].roll'));
  ev(run(2));
  assert.equal(ev('bombs[0].x'), 12);
  assert.equal(ev('bombs[0].roll'), null);
  assert.equal(ev('bombs[0].slide'), 1);
  assert.ok(ev('dog.x<12'));
  // The dog never shares a cell with a ball, however long it runs.
  ev(open + ball(3, 0) + ball(12, 4) + ball(6, 8) + dogAt(0, 0));
  for (let i = 0; i < 900; i++) {
    ev('updateRolling(STEP);updateDog(STEP)');
    assert.equal(ev('bombs.some(b=>b.x===dog.x&&b.y===dog.y||b.x===dog.tx&&b.y===dog.ty)'), false);
  }
  // A ball stops in front of an obstacle, another ball, a cat and an item.
  for (const [block, stop] of [
    ['board[0][5]=2;', 4],
    [ball(6, 0), 5],
    ['players[1].x=players[1].tx=7;players[1].y=players[1].ty=0;', 6],
    ['items.push({x:4,y:0,type:"fish",age:1});', 3],
  ]) {
    ev(open + ball(1, 0) + block + dogAt(0, 0) + run(1.5));
    assert.equal(ev('bombs[0].x'), stop, block);
  }
  // A ball that cannot move blocks the dog: it turns around instead of walking through.
  ev(open + 'board[0][2]=1;' + ball(1, 0) + dogAt(0, 0) + run(0.2));
  assert.equal(ev('JSON.stringify([bombs[0].x,bombs[0].y])'), '[1,0]');
  assert.equal(ev('JSON.stringify([dog.tx,dog.ty])'), '[0,1]');
  assert.equal(ev('dog.dir'), 0);
  // Walls and obstacles stop the dog as before.
  ev(open + 'board[0][1]=2;board[1][0]=2;' + dogAt(0, 0) + run(1));
  assert.equal(ev('JSON.stringify([dog.x,dog.y,dog.progress])'), '[0,0,1]');
  // The fuse keeps running while the ball rolls, and the blast is where the ball counts.
  ev(open + ball(1, 0, 0.2) + dogAt(0, 0) + 'for(let i=0;i<30;i++)update(STEP,[])');
  assert.equal(ev('bombs.length'), 0);
  assert.ok(ev('flames.some(f=>f.center&&f.x>1&&f.y===0)'));
  // Rolling into a yarn wave sets the ball off.
  ev(open + ball(1, 0) + 'flames.push({x:4,y:0,t:5,owner:1,team:1});' + dogAt(0, 0) + run(0.6));
  assert.equal(ev('bombs.length'), 0);
  // A rolling ball is not nudged a second time; only one dog exists at a time.
  ev(open + ball(1, 0) + 'nudge(bombs[0],DIRS[3])');
  assert.equal(ev('nudge(bombs[0],DIRS[0])'), false);
  ev(open + 'sim=45;dogAt=45;updateDog(STEP);dog.mark=1;sim=200;updateDog(STEP)');
  assert.equal(ev('dog.mark'), 1);
  // The dog growls once when it comes within two fields of a living cat, and not again right away.
  ev('globalThis.heard=[];globalThis.loud=hooks.sound;hooks.sound=(k)=>heard.push(k)');
  const growls = () => ev('heard.filter(k=>k==="growl").length'),
    cat = (x, y) => 'players[0].x=players[0].tx=' + x + ';players[0].y=players[0].ty=' + y + ';',
    away = cat(12, 8) + 'updateDog(STEP);';
  ev(open + 'bombs=[];dog=null;sim=45;dogAt=45;updateDog(STEP);dog.warning=0;dog.ttl=99;' + cat(6, 1) + run(0.5));
  assert.equal(growls(), 0);
  ev(run(2.5));
  assert.equal(growls(), 1);
  ev(away + cat('dog.tx', 1) + 'updateDog(STEP)');
  assert.equal(growls(), 1);
  ev(away + 'sim+=3;' + cat('dog.tx', 1) + 'updateDog(STEP)');
  assert.equal(growls(), 2);
  ev(away + 'sim+=3;players[0].alive=false;' + cat('dog.tx', 1) + 'updateDog(STEP);players[0].alive=true');
  assert.equal(growls(), 2);
  // The hit that takes a cat out sounds as a hit and then as out; one that leaves it standing only as a hit.
  ev(open + 'heard.length=0;players[0].hp=2;players[0].inv=0;hit(players[0])');
  assert.equal(ev('heard.join()'), 'hit');
  ev('players[0].inv=0;hit(players[0])');
  assert.equal(ev('heard.join()'), 'hit,hit,out');
  assert.equal(ev('players[0].alive'), false);
  ev('hooks.sound=loud;dog=null;bombs=[]');
  console.log(
    'PASS dog and rolling yarn: nudge, stop conditions, blocked dog turns, fuse while rolling, wave ignition, single dog, growl on approach.',
  );
}
// Wollkick: a pickup, kicks resting balls a cat runs into, never the ball it still stands in; the CPU's danger map follows the rolling ball.
{
  const open =
    "options.mode='coop';options.cpu=2;options.world='koi-sakura';" +
    'start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));items=[];flames=[];bombs=[];dog=null;dogAt=1e9;for(const p of players){p.x=p.tx=12;p.y=p.ty=8;p.progress=1;p.kick=false}players[0].x=players[0].tx=0;players[0].y=players[0].ty=0;';
  const ball = (x, y, t = 9) =>
      'bombs.push({id:nextBomb++,x:' + x + ',y:' + y + ',owner:1,team:1,t:' + t + ',range:1,pass:[]});',
    walk = (d, s) =>
      'for(let i=0;i<' + Math.round(s * 60) + ';i++){movement(players[0],DIRS[' + d + '],STEP);updateRolling(STEP)}';
  ev(open + ball(1, 0) + walk(3, 0.5));
  assert.equal(ev('bombs[0].x'), 1, 'no kick without the pickup');
  assert.equal(ev('players[0].x'), 0);
  ev(open + 'items.push({x:0,y:0,type:"kick",age:1});pickup(players[0]);');
  assert.equal(ev('players[0].kick'), true);
  assert.equal(ev('items.length'), 0);
  ev(ball(1, 0) + walk(3, 0.05));
  assert.equal(ev('bombs[0].x'), 2);
  assert.ok(ev('bombs[0].roll'));
  ev(walk(3, 3));
  assert.equal(ev('bombs[0].x'), 12);
  assert.equal(ev('bombs[0].roll'), null);
  assert.ok(ev('players[0].x>10'), 'the cat follows into the freed lane');
  // Stops like every rolling ball: in front of an obstacle.
  ev(open + 'players[0].kick=true;board[0][4]=2;' + ball(1, 0) + walk(3, 2));
  assert.equal(ev('bombs[0].x'), 3);
  // A ball that cannot roll stays, and so does the cat.
  ev(open + 'players[0].kick=true;board[0][2]=1;' + ball(1, 0) + walk(3, 0.5));
  assert.equal(ev('bombs[0].x'), 1);
  assert.equal(ev('players[0].x'), 0);
  // Not from beside the lane, and not by the online prediction.
  ev(open + 'players[0].kick=true;players[0].y=players[0].ty=.4;' + ball(1, 0) + 'kick(players[0],DIRS[3])');
  assert.equal(ev('bombs[0].x'), 1);
  ev(open + 'players[0].kick=true;players[0].predictionLost=[];' + ball(1, 0) + walk(3, 0.2));
  assert.equal(ev('bombs[0].x'), 1);
  ev('delete players[0].predictionLost');
  // The own fresh ball is walked out of first, then kicked on the way back.
  ev(open + 'players[0].kick=true;players[0].x=players[0].tx=3;place(players[0]);' + walk(3, 0.1));
  assert.equal(ev('bombs[0].x'), 3);
  ev(walk(3, 0.4) + walk(1, 2));
  assert.equal(ev('bombs[0].x'), 0);
  // A CPU cat with the pickup kicks when it is sent into a ball.
  ev(
    open +
      'players[2].kick=true;players[2].x=players[2].tx=5;players[2].y=players[2].ty=4;' +
      ball(6, 4) +
      'movement(players[2],DIRS[3],STEP)',
  );
  assert.ok(ev('bombs[0].roll'));
  assert.equal(ev('bombs[0].x'), 7);
  // Danger map: a resting ball threatens its own cross, a rolling one every tile along its lane.
  ev(open + ball(1, 2));
  assert.equal(ev('dangerMap().has(key(9,3))'), false);
  ev('nudge(bombs[0],DIRS[3])');
  assert.equal(ev('dangerMap().has(key(9,3))'), true);
  assert.equal(ev('dangerMap().has(key(12,1))'), true);
  assert.equal(ev('dangerMap().has(key(0,2))'), false);
  // Crates drop every listed type and nothing else; the kick stays rare.
  ev('items=[];for(let i=0;i<6000;i++)drop(0,0)');
  const types = JSON.parse(ev('JSON.stringify(items.map(i=>i.type))')),
    share = types.filter((t) => t === 'kick').length / types.length;
  assert.deepEqual([...new Set(types)].sort(), JSON.parse(ev('JSON.stringify(Object.keys(DROPS).sort())')));
  assert.ok(types.length > 2900 && types.length < 3700);
  assert.ok(share > 0.03 && share < 0.12, share);
  ev('items=[]');
  console.log(
    'PASS yarn kick: pickup, kick and follow, stop conditions, lane and prediction guards, own ball, CPU, danger map along the lane, drop weights.',
  );
}

// Catnip: a curse of eight seconds that slows a cat or makes it lay yarn; it jumps to a cat on the same tile; the CPU on "hard" walks around it.
{
  const open =
      "options.mode='coop';options.cpu=2;options.world='koi-sakura';options.difficulty='normal';" +
      'start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));items=[];flames=[];bombs=[];dog=null;dogAt=1e9;players.forEach((p,i)=>{p.x=p.tx=[0,12,0,12][i];p.y=p.ty=[0,0,8,8][i];p.progress=1;p.human=i<2;p.decision=i<2?0:1e9});',
    steps = (s) => 'for(let i=0;i<' + Math.round(s * 60) + ';i++)update(STEP,[]);';
  const rnd = (v) => '{const r=Math.random;Math.random=()=>' + v + ';pickup(players[0]);Math.random=r}';
  ev(open + 'items.push({x:0,y:0,type:"catnip",age:1});' + rnd(0.9));
  assert.equal(ev('players[0].curse'), 'slow');
  assert.equal(ev('players[0].curseT'), 8);
  assert.equal(ev('pace(players[0])'), 3.5 * 0.6);
  assert.equal(ev('pace(players[1])'), 3.5);
  ev(steps(7.9));
  assert.equal(ev('players[0].curse'), 'slow');
  ev(steps(0.2));
  assert.equal(ev('players[0].curse'), '');
  assert.equal(ev('pace(players[0])'), 3.5);
  // "drop": the cat lays a ball as soon as it stands on a free tile and has one left, and again after the blast.
  ev(open + 'items.push({x:0,y:0,type:"catnip",age:1});' + rnd(0.1));
  assert.equal(ev('players[0].curse'), 'drop');
  ev('update(STEP,[])');
  assert.equal(ev('bombs.length'), 1);
  assert.equal(ev('bombs[0].owner'), 0);
  ev('update(STEP,[])');
  assert.equal(ev('bombs.length'), 1, 'capacity still counts');
  // A second catnip starts the eight seconds again.
  ev('players[0].curseT=2;items.push({x:0,y:0,type:"catnip",age:1});' + rnd(0.9));
  assert.equal(ev('players[0].curseT'), 8);
  assert.equal(ev('players[0].curse'), 'slow');
  // Jumping over: remaining time moves along, the giver is free, and nothing jumps back within a second.
  ev(
    open +
      'bombs=[];players[0].curse="slow";players[0].curseT=5;players[1].x=players[1].tx=0;players[1].y=players[1].ty=0;update(STEP,[])',
  );
  assert.equal(ev('players[0].curse'), '');
  assert.equal(ev('players[1].curse'), 'slow');
  assert.ok(Math.abs(ev('players[1].curseT') - 5) < 0.05);
  ev(steps(0.5));
  assert.equal(ev('players[1].curse'), 'slow', 'no ping-pong');
  ev(steps(0.6));
  assert.equal(ev('players[0].curse'), 'slow', 'after a second it can jump back');
  // A hit does not end the curse; a cat that is out carries none on.
  ev(open + 'players[0].curse="slow";players[0].curseT=5;hit(players[0])');
  assert.equal(ev('players[0].curse'), 'slow');
  // CPU: "hard" never steps on catnip while it is not fleeing, "normal" does not look for it, "easy" collects it.
  const lane =
    open +
    'for(let x=0;x<COLS;x++)board[1][x]=1;players.forEach(p=>p.human=false);players[1].x=players[1].tx=12;players[1].y=players[1].ty=8;players[0].decision=0;items.push({x:2,y:0,type:"catnip",age:1});';
  const first = (diff) => ev(lane + "options.difficulty='" + diff + "';JSON.stringify(cpu(players[0],1))");
  assert.equal(first('easy'), JSON.stringify({ x: 1, y: 0, n: 3 }));
  for (let i = 0; i < 40; i++) {
    ev(lane + "options.difficulty='hard';for(let i=0;i<240;i++){const p=players[0];movement(p,cpu(p,STEP),STEP)}");
    assert.ok(ev('players[0].x<2&&players[0].tx<2'), 'hard stays in front of the catnip');
    assert.equal(ev('items.length'), 1);
  }
  ev(lane + "options.difficulty='normal';items[0].x=1");
  assert.equal(
    ev('search(players[0],a=>items.some(i=>i.x===a.x&&i.y===a.y&&i.type!=="catnip"),dangerMap(),null,8)'),
    null,
  );
  ev("options.difficulty='normal'");
  console.log('PASS catnip: both curses, duration, renewal, jump with cooldown, survives a hit, CPU by difficulty.');
}

// Big yarn: one pickup, one ball that reaches down the whole lane; walls and the first crate still stop the wave.
{
  const open =
    "options.mode='coop';options.cpu=2;options.world='koi-sakura';" +
    'start();board=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>x%2===1&&y%2===1?1:0));items=[];flames=[];bombs=[];dog=null;dogAt=1e9;players.forEach((p,i)=>{p.x=p.tx=[0,12,0,12][i];p.y=p.ty=[0,0,8,8][i];p.progress=1;p.decision=1e9});';
  ev(open + 'for(let i=0;i<3;i++){items.push({x:0,y:0,type:"mega",age:1});pickup(players[0])}');
  assert.equal(ev('players[0].mega'), 2, 'at most two in stock');
  assert.equal(ev('reach(players[0])'), 12);
  assert.equal(ev('reach(players[1])'), 2);
  ev('players[0].x=players[0].tx=4;players[0].cap=2;place(players[0])');
  assert.equal(ev('bombs[0].mega'), true);
  assert.equal(ev('bombs[0].range'), 12);
  assert.equal(ev('players[0].mega'), 1);
  assert.equal(ev('blastCells(bombs[0]).length'), 13 + 8, 'whole row and column');
  ev('board[0][7]=2;board[3][4]=2');
  assert.equal(ev('blastCells(bombs[0]).length'), 1 + 4 + 3 + 3, 'stopped by the first crate each way');
  // The stock is used up one ball at a time; after that balls are normal again.
  ev('bombs=[];players[0].mega=1;place(players[0]);players[0].x=players[0].tx=6;place(players[0])');
  assert.equal(ev('JSON.stringify(bombs.map(b=>[b.mega,b.range]))'), '[[true,12],[false,2]]');
  // A refused ball does not use it up.
  ev('bombs=[];players[0].mega=1;players[0].cap=0;place(players[0])');
  assert.equal(ev('players[0].mega'), 1);
  // The CPU plans its escape with the long reach: where a normal ball leaves a safe end of the lane, the big one does not, so it is not laid.
  const lane = (m) =>
    ev(
      open +
        'for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)board[y][x]=y===0&&x<7?0:1;board[0][6]=2;players[1].x=players[1].tx=12;players[1].y=players[1].ty=8;{const p=players[0];p.x=p.tx=4;p.mega=' +
        m +
        ';p.decision=0;const r=Math.random;Math.random=()=>0;cpu(p,1);Math.random=r}bombs.length',
    );
  assert.equal(lane(0), 1, 'normal ball: the far end is safe');
  assert.equal(lane(1), 0, 'big ball: nowhere to go');
  console.log(
    'PASS big yarn: stock of two, full lane, crates and walls stop it, used once, kept when refused, CPU escape planning.',
  );
}

// Cat flaps: a pair of tiles in some arenas; cats and rolling yarn go through, waves do not, a ball on the far side keeps the flap shut.
{
  assert.deepEqual(JSON.parse(ev('JSON.stringify(WORLD_IDS.map(id=>worldFlaps(id).length))')), [0, 2, 2, 0, 2]);
  for (const id of ['living-room', 'vet-clinic', 'mochi-workshop'])
    for (const f of JSON.parse(ev("JSON.stringify(worldFlaps('" + id + "'))"))) {
      assert.ok(f.x > 0 && f.x < 12 && f.y > 0 && f.y < 8, 'off the outer ring');
      assert.ok(f.x % 2 === 0 && f.y % 2 === 0, 'on an open crossing');
    }
  const open =
    "options.mode='coop';options.cpu=2;options.world='living-room';" +
    'start();board=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>x%2===1&&y%2===1?1:0));items=[];flames=[];bombs=[];dog=null;dogAt=1e9;players.forEach((p,i)=>{p.x=p.tx=[0,12,0,12][i];p.y=p.ty=[0,0,8,8][i];p.progress=1;p.decision=1e9});';
  const walk = (d, s, i = 0) =>
      'for(let i=0;i<' +
      Math.round(s * 60) +
      ';i++){movement(players[' +
      i +
      '],DIRS[' +
      d +
      '],STEP);updateRolling(STEP)}',
    at = (i = 0) => ev('JSON.stringify([players[' + i + '].x,players[' + i + '].y])');
  ev(open);
  assert.equal(ev('JSON.stringify(flaps)'), '[{"x":2,"y":4},{"x":10,"y":4}]');
  // No crate ever grows on a flap.
  for (let i = 0; i < 30; i++) {
    ev('makeBoard()');
    assert.equal(ev('board[4][2]+board[4][10]'), 0);
  }
  ev('makeBoard(false)');
  assert.equal(ev('board[4][2]+board[4][10]'), 0);
  ev(open);
  // A cat walks onto one flap and stands on the other; it is not sent back, and walks off normally.
  ev('players[0].x=players[0].tx=0;players[0].y=players[0].ty=4;' + walk(3, 0.6));
  assert.ok(ev('players[0].x>=10&&players[0].x<10.6&&players[0].y===4'), at());
  assert.equal(ev('players[0].flap'), true);
  ev(walk(3, 0.7));
  assert.equal(at(), '[12,4]');
  assert.equal(ev('players[0].flap'), false);
  // Back the other way.
  ev(walk(1, 0.6));
  assert.ok(ev('players[0].x<=2&&players[0].x>1.4'), at());
  ev(walk(1, 1));
  assert.equal(at(), '[0,4]');
  // A ball on the far tile keeps the flap shut: the cat simply walks across.
  ev(
    open +
      'players[0].x=players[0].tx=0;players[0].y=players[0].ty=4;bombs.push({id:nextBomb++,x:10,y:4,owner:1,team:1,t:9,range:1,pass:[]});' +
      walk(3, 1),
  );
  assert.ok(ev('Math.abs(players[0].x-3.5)<.01&&players[0].y===4'), at());
  // CPU cats use it too, when they arrive on the tile.
  ev(open + 'players[2].x=players[2].tx=1;players[2].y=players[2].ty=4;' + walk(3, 0.4, 2));
  assert.equal(at(2), '[10,4]');
  // A rolling ball goes in on one side, comes out of the other and rolls on in the same direction.
  ev(
    open +
      'bombs.push({id:nextBomb++,x:1,y:4,owner:1,team:1,t:9,range:1,pass:[]});nudge(bombs[0],DIRS[3]);for(let i=0;i<120;i++)updateRolling(STEP)',
  );
  assert.equal(ev('JSON.stringify([bombs[0].x,bombs[0].y,bombs[0].roll])'), '[12,4,null]');
  // With the exit taken the ball rolls across the flap like across any tile.
  ev(
    open +
      'players[1].x=players[1].tx=10;players[1].y=players[1].ty=4;bombs.push({id:nextBomb++,x:1,y:4,owner:1,team:1,t:9,range:1,pass:[]});nudge(bombs[0],DIRS[3]);for(let i=0;i<120;i++)updateRolling(STEP)',
  );
  assert.equal(ev('bombs[0].x'), 9);
  // The danger map follows the ball through the flap.
  ev(open + 'bombs.push({id:nextBomb++,x:1,y:4,owner:1,team:1,t:9,range:1,pass:[]});nudge(bombs[0],DIRS[3])');
  assert.equal(ev('dangerMap().has(key(12,3))'), true);
  assert.equal(ev('dangerMap().has(key(5,4))'), false);
  // Waves stop at walls as ever and never come out of the other flap.
  ev(open + 'explode({x:2,y:4,range:2,owner:0,team:0});');
  ev('bombs=[]');
  ev(open + 'bombs.push({id:1,x:2,y:4,owner:0,team:0,t:0,range:2,pass:[]});explode(bombs[0])');
  assert.equal(ev('flames.some(f=>f.x>=8)'), false);
  // CPU path search counts the trip as one step.
  ev(open + 'players[2].x=players[2].tx=1;players[2].y=players[2].ty=4;players[2].human=false');
  assert.equal(ev('search(players[2],a=>a.x===11&&a.y===4,new Map(),null,3).length'), 2);
  assert.equal(
    ev('search(players[2],a=>a.x===2&&a.y===4,new Map(),null,3)'),
    null,
    'nobody comes to rest on an open flap',
  );
  // Arenas without flaps are untouched; the online prediction makes no noise.
  ev("options.world='koi-sakura';start()");
  assert.equal(ev('flaps.length'), 0);
  ev("options.world='koi-sakura'");
  console.log(
    'PASS cat flaps: arenas, no crates on them, both ways, shut by a ball, CPU, rolling yarn through and past, danger map, waves stay, path search.',
  );
}

// Game rules: pickups switched off never drop, the dog stays away, flaps can be taken out; stored rules are rebuilt from known names.
{
  ev(
    "options.mode='coop';options.cpu=2;options.world='living-room';options.off=['laser','catnip','nonsense'];start();items=[];for(let i=0;i<4000;i++)drop(0,0)",
  );
  assert.deepEqual(JSON.parse(ev('JSON.stringify([...new Set(items.map(i=>i.type))].sort())')), [
    'cap',
    'fish',
    'kick',
    'mega',
    'range',
    'speed',
  ]);
  ev('items=[];options.off=Object.keys(DROPS);for(let i=0;i<200;i++)drop(0,0)');
  assert.equal(ev('items.length'), 0, 'everything off: crates are empty');
  ev('options.off=[]');
  ev('options.dog=false;start();sim=60;dogAt=45;updateDog(STEP)');
  assert.equal(ev('dog'), null);
  ev('options.dog=true;updateDog(STEP)');
  assert.ok(ev('dog'));
  ev('dog=null');
  ev('options.flaps=false;start()');
  assert.equal(ev('flaps.length'), 0);
  ev(
    'players[0].x=players[0].tx=0;players[0].y=players[0].ty=4;board[4][1]=board[4][2]=board[4][3]=0;for(let i=0;i<40;i++)movement(players[0],DIRS[3],STEP)',
  );
  assert.ok(ev('players[0].x>2&&players[0].x<3'), 'no trip without flaps');
  ev('options.flaps=true;start()');
  assert.equal(ev('flaps.length'), 2);
  assert.equal(
    ev('JSON.stringify(normalizeRules({off:["laser","x",3,"laser"],flaps:false,dog:0,ghosts:"no"}))'),
    '{"off":["laser"],"flaps":false,"dog":true,"ghosts":true}',
  );
  assert.equal(ev('JSON.stringify(normalizeRules("broken"))'), '{"off":[],"flaps":true,"dog":true,"ghosts":true}');
  ev("options.world='koi-sakura'");
  console.log('PASS game rules: pickups off, empty crates, dog off, flaps off, stored rules cleaned.');
}

// Ghosts: a cat that is out walks the rim and throws fur balls; a hit stuns for a moment. Off by option.
{
  const near = (a, b) => Math.abs(a - b) < 1e-9,
    pos = (s) => JSON.parse(ev('JSON.stringify(ringPos(' + s + '))'));
  const open =
    'options.mode="solo";options.cpu=3;options.difficulty="normal";options.ghosts=true;start();board=Array.from({length:ROWS},()=>Array(COLS).fill(0));items=[];flames=[];bombs=[];furballs=[];dog=null;dogAt=999;for(const p of players){p.human=p.i===0;p.decision=99}';
  assert.equal(ev('RING'), 48);
  assert.deepEqual(pos(0), { x: -1, y: -1 });
  assert.deepEqual(pos(14), { x: 13, y: -1 });
  assert.deepEqual(pos(24), { x: 13, y: 9 });
  assert.deepEqual(pos(38), { x: -1, y: 9 });
  assert.deepEqual(pos(47), { x: -1, y: 0 });
  assert.deepEqual(pos(48), pos(0));
  // Out of hearts: the ghost appears on the rim next to where the cat stood.
  ev(open + 'players[0].x=players[0].tx=3;players[0].y=players[0].ty=0;players[0].hp=1;hit(players[0])');
  assert.equal(ev('players[0].alive'), false);
  assert.equal(ev('players[0].ghost.s'), 4);
  assert.deepEqual(pos(4), { x: 3, y: -1 });
  // Along the rim: left and right on the top edge, nothing towards the arena, around the corner with the fitting key.
  ev('ghostMove(players[0].ghost,DIRS[3],.2)');
  assert.ok(near(ev('players[0].ghost.s'), 5));
  ev('ghostMove(players[0].ghost,DIRS[1],.4)');
  assert.ok(near(ev('players[0].ghost.s'), 3));
  ev('ghostMove(players[0].ghost,DIRS[0],.2)');
  assert.ok(near(ev('players[0].ghost.s'), 3));
  ev('players[0].ghost.s=14;ghostMove(players[0].ghost,DIRS[0],.2)');
  assert.ok(near(ev('players[0].ghost.s'), 15));
  ev('players[0].ghost.s=0;ghostMove(players[0].ghost,DIRS[0],.2)');
  assert.ok(near(ev('players[0].ghost.s'), 47));
  // No throw from a corner or while the paw is still tired.
  ev('players[0].ghost.s=14;players[0].ghost.cool=0');
  assert.equal(ev('throwFur(players[0])'), false);
  ev('players[0].ghost.s=4;players[0].ghost.cool=1');
  assert.equal(ev('throwFur(players[0])'), false);
  // A fur ball flies down its lane over obstacles, stuns the first cat within five tiles and is gone.
  ev(
    'players[0].ghost.cool=0;board[1][3]=1;players[1].x=players[1].tx=3;players[1].y=players[1].ty=2;players[2].x=players[2].tx=3;players[2].y=players[2].ty=4;players[3].x=players[3].tx=9;players[3].y=players[3].ty=8',
  );
  assert.equal(ev('throwFur(players[0])'), true);
  assert.equal(ev('players[0].ghost.cool'), 4);
  assert.equal(ev('JSON.stringify([furballs[0].x,furballs[0].y,furballs[0].dx,furballs[0].dy])'), '[3,-1,0,1]');
  ev('for(let i=0;i<60;i++)updateGhosts(STEP,[])');
  assert.ok(ev('players[1].stun>0&&players[1].stunFree>players[1].stun'));
  assert.equal(ev('players[2].stun'), 0);
  assert.equal(ev('furballs.length'), 0);
  // Stunned: no step and no yarn ball; afterwards three seconds of peace.
  ev(
    'players[1].human=true;players[1].stun=.7;players[1].stunFree=3.7;actions[1].bomb=true;for(let i=0;i<30;i++)update(STEP,[null,DIRS[3]])',
  );
  assert.equal(ev('players[1].x'), 3);
  assert.equal(ev('bombs.length'), 0);
  ev('for(let i=0;i<20;i++)update(STEP,[null,DIRS[3]])');
  assert.ok(ev('players[1].x>3'));
  ev(
    'players[1].x=players[1].tx=3;players[0].ghost.cool=0;throwFur(players[0]);for(let i=0;i<60;i++)updateGhosts(STEP,[])',
  );
  assert.equal(ev('players[1].stun'), 0);
  assert.ok(ev('players[2].stun>0'), 'the ball passes the immune cat and meets the next one');
  // Out of reach beyond five tiles.
  ev(
    'for(const p of players){p.stun=p.stunFree=0}players[1].y=players[1].ty=6;players[2].y=players[2].ty=7;players[0].ghost.cool=0;throwFur(players[0]);for(let i=0;i<90;i++)updateGhosts(STEP,[])',
  );
  assert.equal(ev('players[1].stun+players[2].stun'), 0);
  assert.equal(ev('furballs.length'), 0);
  // Co-op: no stun for the partner. Ghosts do not count as living: the round ends as before.
  ev(
    'options.mode="coop";players[1].team=players[0].team;players[1].y=players[1].ty=2;players[0].ghost.cool=0;throwFur(players[0]);for(let i=0;i<60;i++)updateGhosts(STEP,[])',
  );
  assert.equal(ev('players[1].stun'), 0);
  ev('options.mode="solo"');
  ev(open + 'for(const p of players.slice(1)){p.hp=1;hit(p)}update(STEP,[])');
  assert.equal(ev('state'), 'ended');
  // CPU ghosts act on "hard" only: walk in line with a cat and throw.
  ev(
    open +
      'players[1].hp=1;players[1].x=players[1].tx=6;players[1].y=players[1].ty=0;hit(players[1]);players[1].ghost.cool=0;players[0].x=players[0].tx=2;players[0].y=players[0].ty=1;players[2].x=players[2].tx=12;players[2].y=players[2].ty=8;players[3].x=players[3].tx=12;players[3].y=players[3].ty=8;for(let i=0;i<90;i++)updateGhosts(STEP,[])',
  );
  assert.equal(ev('players[0].stun'), 0);
  assert.equal(ev('players[1].ghost.s'), 7);
  ev('options.difficulty="hard";for(let i=0;i<90;i++)updateGhosts(STEP,[])');
  assert.ok(ev('players[0].stunFree>0'));
  ev('options.difficulty="normal"');
  // Switched off: nobody becomes a ghost.
  ev(open + 'options.ghosts=false;players[0].hp=1;hit(players[0])');
  assert.equal(ev('players[0].ghost'), null);
  ev('options.ghosts=true;options.mode="coop";options.cpu=2');
  console.log(
    'PASS ghosts: rim walk, corners, fur ball lane and range, stun and immunity, co-op partner, CPU on hard only, switch.',
  );
}

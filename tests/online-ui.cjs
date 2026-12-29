// DOM/adapter test: Fake transport, real UI code. No network or browser launch.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const dom = new JSDOM('<main><button id="pause"></button><div id="overlay"><div id="panel"></div></div></main>', {
    runScripts: 'outside-only',
    url: 'https://meow.example.test/',
  }),
  w = dom.window;
let sock;
class FakeWS {
  static OPEN = 1;
  static CONNECTING = 0;
  constructor(url) {
    this.url = String(url);
    this.readyState = 0;
    this.sent = [];
    sock = this;
  }
  send(s) {
    this.sent.push(JSON.parse(s));
  }
  close() {
    this.closed = true;
  }
  emit(m) {
    this.onmessage({ data: JSON.stringify(m) });
  }
}
w.WebSocket = FakeWS;
Object.defineProperty(w.navigator, 'language', { value: 'de-DE', configurable: true }); // online.js is the real module; what it imports from the rest of the page is replaced by the small stand-ins below.
const { bundle } = require('./bundle.cjs');
w.eval(`const $=id=>document.getElementById(id);let matchMenu='',state='menu',ready=true,activeWorld='koi-sakura',winner='';
const options={mode:'coop',cpu:2,difficulty:'normal',world:'koi-sakura'},game={players:[],board:[],bombs:[],flames:[],items:[],particles:[],furballs:[],laser:null,dog:null,remaining:150,sim:0,backgroundDirty:false};
const keys=new Set(),keyOrder=[],actions=[{bomb:false,laser:false},{bomb:false,laser:false}];
function setActiveWorld(w){activeWorld=w}function movement(p,d,dt){if(d){p.x+=d.x*dt*3.5;p.y+=d.y*dt*3.5}}function stepParticles(){}function puff(x,y,color,n){game.particles.push({x,y,color,n})}function sound(){}function rumble(){}function toast(){}function renderHUD(){}function keyboard(){return {n:3}}function showMenu(){state='menu'}
let flapsOn=true,rulesReturn='setup',rulesFocus='';function syncFlaps(on){flapsOn=on}function rulesSummary(r){return 'off:'+(r.off||[]).join()+(r.dog===false?',dog':'')}function rulesButton(id,r){return '<button id="'+id+'">'+rulesSummary(r)+'</button>'}function openRules(from){rulesReturn=from;state='rules'}function renderRules(){window.rulesDrawn=(window.rulesDrawn||0)+1}
// One bag for every replaced module: online.js only asks for names.
const standIn={actions,options,game,movement,stepParticles,leaveMatchMenu:()=>matchMenu='',showMenu,rulesButton,rulesSummary,openRules,renderRules,get rulesReturn(){return rulesReturn},get rulesFocus(){return rulesFocus},
 keys,keyOrder,toast,setActiveWorld,syncFlaps,sound,rumble,puff,renderHUD,keyboard,setState:v=>state=v,setWinner:v=>winner=v,get ready(){return ready},get winner(){return winner},get state(){return state},get activeWorld(){return activeWorld}};
window.require=()=>standIn;window.getState=()=>({state,options,players:game.players,activeWorld,particles:game.particles,flapsOn});window.fire=()=>{actions[0].bomb=true};`);
w.eval(
  bundle('src/online.ts', {
    external: [
      './round.ts',
      './menu.ts',
      './game.ts',
      './audio.ts',
      './draw.ts',
      './hud.ts',
      './input.ts',
      './music.ts',
    ],
  }),
);
// A page older than the server's protocol is told to reload and never enters a room.
w.meowOnline.open();
w.document.getElementById('createRoom').click();
sock.readyState = 1;
sock.onopen();
sock.emit({ type: 'hello', id: 'old', protocol: 4 });
assert.equal(sock.closed, true);
assert.equal(w.getState().state, 'online-menu');
assert.equal(
  w.document.getElementById('onlineStatus').textContent,
  'Neue Version verfügbar. Bitte die Seite neu laden.',
);
w.meowOnline.open();
assert.equal(w.getState().state, 'online-menu');
w.document.getElementById('playerName').value = '  Mia ';
w.document.getElementById('createRoom').click();
assert.equal(sock.url, 'wss://meow.example.test/ws');
sock.readyState = 1;
sock.onopen();
assert.deepEqual(sock.sent[0], { type: 'create', name: 'Mia' });
assert.equal(w.localStorage.getItem('meow-mayhem.player-name.v1'), 'Mia');
sock.emit({ type: 'hello', id: 'a', protocol: 12 });
sock.emit({
  type: 'room',
  host: 'a',
  code: 'ABC234',
  total: 4,
  difficulty: 'normal',
  world: 'living-room',
  names: ['Mia', '<b>x</b>', 'Suri', 'Kiana'],
  humans: [{ id: 'a' }, { id: 'b' }],
});
assert.equal(w.getState().state, 'online-lobby');
assert.deepEqual(
  [...w.document.querySelectorAll('.lobby-slot>span:first-child')].map((e) => e.textContent),
  ['Mia · Cleo', '<b>x</b> · Leo', 'Suri', 'Kiana'],
);
assert.equal(w.document.querySelector('.lobby-slot b'), null, 'names are text, never markup');
assert.equal(w.document.querySelectorAll('.lobby-slot').length, 4);
assert.equal(w.document.getElementById('onlineWorld').value, 'living-room');
// Game rules in a room: the host opens them from the lobby, a change goes to the server, the answer redraws the rules instead of the lobby; the round then runs with the room's flaps setting.
{
  const room = {
    type: 'room',
    host: 'a',
    code: 'ABC234',
    status: 'lobby',
    total: 4,
    difficulty: 'normal',
    world: 'living-room',
    names: ['Mia', '<b>x</b>', 'Suri', 'Kiana'],
    humans: [{ id: 'a' }, { id: 'b' }],
  };
  w.document.getElementById('onlineRules').click();
  assert.equal(w.getState().state, 'rules');
  assert.equal(w.meowOnline.rules().code, 'ABC234');
  w.meowOnline.config({ off: ['laser'] });
  assert.deepEqual(sock.sent.at(-1), { type: 'config', off: ['laser'] });
  sock.emit({ ...room, off: ['laser'], flaps: false, dog: true });
  assert.equal(w.rulesDrawn, 1);
  assert.equal(w.getState().state, 'rules');
  w.meowOnline.lobby();
  assert.equal(w.getState().state, 'online-lobby');
  assert.equal(w.document.getElementById('onlineRules').textContent, 'off:laser');
  sock.emit({ ...room, host: 'b', off: ['laser'], flaps: false });
  assert.equal(w.meowOnline.rules(), null, 'only the host may change them');
  assert.equal(w.document.getElementById('onlineRules'), null);
  assert.match(w.document.getElementById('panel').textContent, /off:laser/);
  sock.emit({ ...room, off: ['laser'], flaps: false });
}
w.document.getElementById('onlineStart').click();
assert.equal(sock.sent.at(-1).type, 'start');
sock.emit({ type: 'start', slot: 0, code: 'ABC234', world: 'living-room' });
assert.equal(w.meowOnline.active, true);
assert.equal(w.getState().state, 'playing');
assert.equal(w.getState().flapsOn, false);
const live = {
  world: 'living-room',
  state: 'playing',
  winner: '',
  players: [{ i: 0, human: true, alive: true, x: 0, y: 0 }],
  board: [[0]],
  bombs: [],
  flames: [],
  items: [],
  particles: [],
  laser: null,
  dog: null,
  remaining: 100,
  sim: 50,
};
sock.emit({ type: 'snapshot', data: live, acks: [-1], events: [{ type: 'puff', x: 2, y: 3, color: '#ffb4d2', n: 6 }] });
assert.deepEqual(JSON.parse(JSON.stringify(w.getState().particles)), [{ x: 2, y: 3, color: '#ffb4d2', n: 6 }]);
w.fire();
w.meowOnline.tick([]);
assert.equal(sock.sent.at(-1).bomb, true);
assert.equal(sock.sent.at(-1).dir, 3);
assert.ok(w.meowOnline.predicted(w.getState().players[0]).x > 0);
assert.equal(w.getState().players[0].x, 0);
sock.emit({
  type: 'snapshot',
  data: { ...live, players: [{ i: 0, human: true, alive: true, x: 0.058333, y: 0 }] },
  acks: [1],
  events: [],
});
assert.ok(Math.abs(w.meowOnline.predicted(w.getState().players[0]).x - 0.058333) < 1e-8);
assert.ok(Math.abs(w.meowOnline.view(w.getState().players[0]).x - 0.058333) < 1e-6);
// A server correction moves the prediction at once, the drawn cat follows smoothly.
sock.emit({
  type: 'snapshot',
  data: { ...live, players: [{ i: 0, human: true, alive: true, x: 0.5, y: 0 }] },
  acks: [1],
  events: [],
});
assert.ok(Math.abs(w.meowOnline.predicted(w.getState().players[0]).x - 0.5) < 1e-8);
let drawn = w.meowOnline.view(w.getState().players[0]).x;
assert.ok(drawn < 0.1);
for (let i = 0; i < 60; i++) w.meowOnline.tick([null], 1 / 60);
assert.ok(w.meowOnline.view(w.getState().players[0]).x - w.meowOnline.predicted(w.getState().players[0]).x > -1e-3);
(async () => {
  const saved = 'a'.repeat(48);
  sock.emit({ type: 'session', token: saved, id: 'a', code: 'ABC234' });
  const old = sock;
  sock.onclose();
  assert.equal(w.getState().state, 'reconnecting');
  await new Promise((r) => setTimeout(r, 950));
  assert.notEqual(sock, old);
  sock.readyState = 1;
  sock.onopen();
  assert.deepEqual(sock.sent[0], { type: 'resume', token: saved });
  sock.emit({ type: 'session', token: saved, id: 'a' });
  sock.emit({ type: 'resumed', id: 'a' });
  sock.emit({
    type: 'room',
    host: 'a',
    code: 'ABC234',
    status: 'playing',
    total: 4,
    difficulty: 'normal',
    world: 'living-room',
    humans: [{ id: 'a' }, { id: 'b' }],
  });
  sock.emit({ type: 'start', slot: 0, world: 'living-room', resumed: true });
  sock.emit({ type: 'snapshot', data: live, acks: [-1], events: [] });
  assert.equal(w.getState().state, 'playing');
  // Other cats and the dog are drawn between two snapshots, 70 ms behind the newest one.
  const remote = (sim, x) => ({
    type: 'snapshot',
    data: {
      ...live,
      sim,
      players: [
        { i: 0, human: true, alive: true, x: 0, y: 0 },
        {
          i: 1,
          human: false,
          alive: true,
          x: Math.floor(x),
          y: 2,
          tx: Math.floor(x) + 1,
          ty: 2,
          progress: x - Math.floor(x),
        },
      ],
      dog: { x: 3, y: 0, tx: 4, ty: 0, progress: sim > 60 ? 0.5 : 0 },
    },
    acks: [-1],
    events: [],
  });
  sock.emit(remote(60, 5));
  sock.emit(remote(60 + 1 / 30, 5.2));
  const other = () => w.meowOnline.view(w.getState().players[1]),
    at = other();
  assert.ok(Math.abs(at.x - 5) < 1e-9);
  assert.equal(at.tx, at.x);
  assert.equal(at.progress, w.getState().players[1].progress);
  assert.ok(Math.abs(w.meowOnline.viewDog({ x: 3, y: 0, tx: 4, ty: 0, progress: 0.5 }).x - 3) < 1e-9);
  await new Promise((r) => setTimeout(r, 45));
  assert.ok(other().x >= 5 && other().x <= 5.2 + 1e-9);
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(Math.abs(other().x - 5.2) < 1e-9);
  assert.ok(Math.abs(w.meowOnline.viewDog({ x: 3, y: 0, tx: 4, ty: 0, progress: 0.5 }).x - 3.5) < 1e-9);
  const snapshot = {
    state: 'ended',
    winner: { k: 'win.cat', name: 'Cleo' },
    players: [],
    board: [[0]],
    bombs: [],
    flames: [],
    items: [],
    particles: [],
    laser: null,
    dog: null,
    remaining: 100,
    sim: 50,
  };
  sock.emit({ type: 'snapshot', data: snapshot, events: [] });
  assert.equal(w.getState().state, 'ended');
  assert.ok(w.document.getElementById('onlineAgain'));
  w.document.getElementById('onlineBack').click();
  assert.equal(w.getState().state, 'menu');
  assert.equal(w.getState().options.mode, 'coop');
  assert.equal(w.meowOnline.active, false);
  console.log(
    'PASS online browser adapter: create lobby, room code, world, prediction/reconciliation, smoothed correction, remote interpolation, reconnect, result, leave and restore offline mode.',
  );
  dom.window.close();
})().catch((e) => {
  console.error(e);
  dom.window.close();
  process.exitCode = 1;
});

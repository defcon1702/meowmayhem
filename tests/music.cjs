// Soundtrack: loop, screens on which it plays, volume, switch, arena change, load error.
const vm = require('node:vm'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
let frames = [],
  audio,
  plays = 0;
const events = {};
class Audio {
  constructor() {
    audio = this;
    this.paused = true;
    this.events = {};
  }
  addEventListener(k, f) {
    this.events[k] = f;
  }
  play() {
    this.paused = false;
    plays++;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}
const ctx = vm.createContext({
  document: {
    addEventListener(k, f) {
      events[k] = f;
    },
  },
  window: { addEventListener() {} },
  Audio,
  ASSETS: { music: 'data:garden', worldMusic: { 'vet-clinic': 'data:vet' } },
  state: 'splash',
  matchMenu: '',
  activeWorld: 'koi-sakura',
  front: false,
  requestAnimationFrame: (f) => frames.push(f),
});
// music.js and the settings are the real modules; menu and game are stand-ins that read the values set on the context.
vm.runInContext(
  "const modules={'./menu.ts':{currentScreen:()=>matchMenu||state,isFront:()=>front,get matchMenu(){return matchMenu}},'./game.ts':{get activeWorld(){return activeWorld}}};globalThis.require=id=>modules[id];\n" +
    require('./bundle.cjs').bundle('src/music.ts', { external: ['./menu.ts', './game.ts'] }),
  ctx,
);
const tick = (o = {}) => {
    Object.assign(ctx, o);
    frames.shift()();
    return !audio.paused;
  },
  run = (s) => ctx.__ev(s);
assert.equal(audio.loop, true);
assert.equal(tick(), false, 'silent on the splash');
assert.equal(audio.src, 'data:garden');
for (const s of ['menu', 'setup', 'playing', 'settings', 'online-lobby']) assert.equal(tick({ state: s }), true, s);
for (const s of ['paused', 'ended', 'share', 'reconnecting']) assert.equal(tick({ state: s }), false, s);
assert.equal(tick({ state: 'help', front: true }), true);
assert.equal(tick({ front: false }), false, 'help from a pause stays quiet');
assert.equal(tick({ state: 'playing', matchMenu: 'help' }), true, 'online the match goes on');
// The arena brings its own track, without a gap in between when nothing changes.
tick({ state: 'playing', matchMenu: '' });
const before = plays;
assert.equal(tick({ state: 'settings' }), true);
assert.equal(plays, before);
assert.equal(tick({ activeWorld: 'vet-clinic' }), true);
assert.equal(audio.src, 'data:vet');
const normal = audio.volume;
run("setLevel('music',3)");
assert.ok(audio.volume > 0 && audio.volume < normal);
run("setLevel('music',0)");
assert.equal(audio.paused, true);
run("setLevel('music',7)");
assert.equal(audio.paused, false);
assert.equal(audio.volume, normal);
assert.equal(ctx.window.meowMusic.adjustable, true);
// Playback blocked by the browser starts with the next input.
audio.paused = true;
events.keydown();
assert.equal(audio.paused, false);
audio.events.error();
audio.pause();
events.pointerdown();
assert.equal(audio.paused, true);
console.log('PASS music: loop, screens, arena track, volume, switch, retry after input, load error.');

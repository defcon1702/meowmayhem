// Soundtrack: which piece sounds on which screen, intro and loop points, pause and resume, the hurry signal,
// the fanfare, volume, switch, hidden tab, load error.
const vm = require('node:vm'),
  assert = require('node:assert/strict');
const frames = [],
  events = {},
  live = new Set(),
  url = (id) => 'data:audio/mpeg;base64,' + btoa(id);
let broken = '';
// A stand-in for Web Audio that remembers what was started, where and how fast.
const audio = {
  currentTime: 0,
  state: 'running',
  destination: {},
  gain: { gain: { value: 1 }, connect() {} },
  addEventListener() {},
  resume() {},
  createGain() {
    return this.gain;
  },
  createBufferSource() {
    const node = {
      playbackRate: { value: 1 },
      connect() {},
      disconnect() {},
      start(when = 0, offset = 0) {
        Object.assign(node, { when, offset });
        live.add(node);
      },
      stop() {
        live.delete(node);
      },
    };
    return node;
  },
  // Answers at once, so the test needs no waiting.
  decodeAudioData(data) {
    const name = Buffer.from(data).toString();
    return { then: (ok, fail) => (name === broken ? fail() : ok({ name })) };
  },
};
const tracks = Object.fromEntries(
  ['menu', 'koi-sakura', 'vet-clinic'].map((id) => [id, { url: url(id), start: id === 'menu' ? 0.1 : 3, end: 60 }]),
);
const ctx = vm.createContext({
  document: {
    hidden: false,
    addEventListener(k, f) {
      events[k] = f;
    },
  },
  window: { addEventListener() {} },
  atob,
  ASSETS: {
    music: {
      tracks,
      jingles: { fanfare: { url: url('fanfare'), seconds: 3 }, hurry: { url: url('hurry'), seconds: 2 } },
    },
  },
  audio,
  state: 'splash',
  matchMenu: '',
  activeWorld: 'koi-sakura',
  front: false,
  remaining: 150,
  requestAnimationFrame: (f) => frames.push(f),
});
// music.ts and the settings are the real modules; menu, game, round and audio are stand-ins that read the values set on the context.
vm.runInContext(
  "const modules={'./menu.ts':{currentScreen:()=>matchMenu||state,isFront:()=>front,get matchMenu(){return matchMenu}},'./game.ts':{get activeWorld(){return activeWorld}},'./round.ts':{game:{get remaining(){return remaining}}},'./audio.ts':{audioContext:()=>audio}};globalThis.require=id=>modules[id];\n" +
    require('./bundle.cjs').bundle('src/music.ts', {
      external: ['./menu.ts', './game.ts', './round.ts', './audio.ts'],
    }),
  ctx,
);
// One frame; returns what sounds as "name@offset" (and "×rate" when not at normal speed).
const tick = (o = {}) => {
    Object.assign(ctx, o);
    frames.shift()();
    return [...live]
      .map(
        (n) =>
          n.buffer.name +
          (n.loop ? '@' + +n.offset.toFixed(2) : '') +
          (n.playbackRate.value !== 1 ? '×' + n.playbackRate.value : ''),
      )
      .sort()
      .join(' ');
  },
  run = (s) => ctx.__ev(s),
  only = () => [...live][0],
  music = ctx.window.meowMusic;
// Nothing before the first input, and nothing on the splash.
assert.equal(tick({ state: 'menu' }), '');
events.keydown();
assert.equal(tick({ state: 'splash' }), '');
// The menus share one piece, which keeps playing from screen to screen.
assert.equal(tick({ state: 'menu' }), 'menu@0');
const menuNode = only();
for (const s of ['setup', 'rules', 'settings', 'online-menu', 'online-lobby'])
  assert.equal(tick({ state: s }), 'menu@0', s);
assert.equal(only(), menuNode, 'no restart between menus');
assert.equal(tick({ state: 'help', front: true }), 'menu@0');
// A round brings the arena's piece from its intro; it loops between the two loop points.
audio.currentTime = 5;
assert.equal(tick({ state: 'playing', front: false }), 'koi-sakura@0');
assert.equal(only().loop, true);
assert.equal(only().loopStart, 3);
assert.equal(only().loopEnd, 60);
// A pause is silent and picks the piece up where it stopped; so do the settings opened from a pause.
audio.currentTime = 15;
for (const s of ['paused', 'reconnecting']) assert.equal(tick({ state: s }), '', s);
assert.equal(tick({ state: 'help' }), '', 'help from a pause stays quiet');
assert.equal(tick({ state: 'settings' }), 'koi-sakura@10');
assert.equal(tick({ state: 'playing' }), 'koi-sakura@10');
assert.equal(tick({ matchMenu: 'help' }), 'koi-sakura@10', 'online the match goes on');
tick({ matchMenu: '' });
// Past the end of the file the position folds back into the loop, not into the intro.
audio.currentTime = 15 + 50 + 57 + 4;
tick({ state: 'paused' });
assert.equal(tick({ state: 'playing' }), 'koi-sakura@7');
// Time runs out: the signal sounds, then the piece returns from the top of its loop, faster. Once per round.
audio.currentTime = 200;
assert.equal(tick({ remaining: 30 }), 'hurry koi-sakura@3×1.12');
assert.equal([...live].find((n) => n.loop).when, 202, 'after the signal');
assert.equal(tick({ remaining: 29 }), 'hurry koi-sakura@3×1.12');
audio.currentTime = 212;
tick({ state: 'paused' });
assert.equal(tick({ state: 'playing' }), 'koi-sakura@14.2×1.12', 'a pause keeps the faster speed');
// The round ends with the fanfare alone; the short effect is then left out.
assert.equal(tick({ state: 'ended' }), 'fanfare');
assert.equal(music.fanfare(), true);
assert.equal(tick({ state: 'share' }), '');
// Back in the menu, then a new round in another arena: from the intro, at normal speed. A clock that still shows
// the old round's last seconds does not set off the signal.
assert.match(tick({ state: 'menu' }), /^menu@/);
assert.equal(tick({ state: 'playing', activeWorld: 'vet-clinic', remaining: 12 }), 'vet-clinic@0');
assert.equal(tick({ remaining: 150 }), 'vet-clinic@0');
// Volume and switch.
const normal = audio.gain.gain.value;
run("setLevel('music',3)");
assert.ok(audio.gain.gain.value > 0 && audio.gain.gain.value < normal);
run("setLevel('music',0)");
assert.equal(tick(), '');
assert.equal(music.fanfare(), false);
run("setLevel('music',7)");
assert.match(tick(), /^vet-clinic@/);
assert.equal(audio.gain.gain.value, normal);
// A hidden tab is silent at once, without waiting for a frame.
ctx.document.hidden = true;
events.visibilitychange();
assert.equal(live.size, 0);
ctx.document.hidden = false;
assert.match(tick(), /^vet-clinic@/);
// A suspended context (before the browser allows sound) plays nothing; the next input tries again.
audio.state = 'suspended';
assert.equal(tick(), '');
audio.state = 'running';
events.pointerdown();
assert.match(tick(), /^vet-clinic@/);
// An arena without a piece of its own falls back to the first one. A piece that cannot be decoded stays silent.
assert.equal(tick({ state: 'ended' }), 'fanfare');
assert.equal(tick({ state: 'playing', activeWorld: 'unknown' }), 'koi-sakura@0');
broken = 'vet-clinic';
tick({ state: 'ended' });
assert.equal(tick({ state: 'playing', activeWorld: 'vet-clinic' }), '');
console.log(
  'PASS music: menu piece, arena piece with intro and loop points, pause and resume, hurry signal, fanfare, volume, switch, hidden tab, retry after input, load error.',
);

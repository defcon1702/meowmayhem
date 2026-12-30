// Menus in the built page: every screen by keyboard and by gamepad, ways back, help, focus, online match menu.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
let frames = [],
  pads = [],
  clock = 1000,
  sock;
const errors = [];
class FakeWS {
  static OPEN = 1;
  static CONNECTING = 0;
  constructor() {
    this.readyState = 0;
    this.sent = [];
    sock = this;
  }
  send(s) {
    this.sent.push(JSON.parse(s));
  }
  close() {}
  emit(m) {
    this.onmessage({ data: JSON.stringify(m) });
  }
}
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8'), {
  url: 'https://meow.example.test/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  beforeParse(w) {
    Object.defineProperty(w.navigator, 'language', { value: 'de-DE', configurable: true });
    w.console.error = (...a) => errors.push(a.join(' '));
    w.requestAnimationFrame = (f) => {
      frames.push(f);
      return 1;
    };
    w.performance.now = () => clock;
    w.WebSocket = FakeWS;
    w.Image = class {
      set src(s) {
        this.width = 1456;
        this.height = 1088;
        queueMicrotask(() => this.onload?.());
      }
    };
    w.HTMLCanvasElement.prototype.getContext = function () {
      return {
        drawImage() {},
        fillRect() {},
        fillText() {},
        measureText: (t) => ({ width: t.length * 8 }),
        getImageData(x, y, a, b) {
          return { data: new Uint8ClampedArray(a * b * 4).fill(255) };
        },
        putImageData() {},
      };
    };
    w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
    w.Audio = class {
      constructor() {
        this.paused = true;
      }
      addEventListener() {}
      play() {
        this.paused = false;
        return Promise.resolve();
      }
      pause() {
        this.paused = true;
      }
    };
    w.navigator.getGamepads = () => pads;
    // jsdom has no layout: controls stand below each other, tabs, modes and small buttons side by side.
    w.Element.prototype.getBoundingClientRect = function () {
      const all = [...w.document.querySelectorAll('#overlay button,#overlay select,#overlay input,#overlay a')],
        row = (e) => e.closest('.modes,.world-picker,.result-actions,.settings,.credit');
      let y = 0,
        x = 0,
        last = null;
      for (const e of all) {
        const r = row(e);
        if (r && r === last) x += 100;
        else {
          y += 40;
          x = 0;
        }
        last = r;
        if (e === this) {
          const hidden = e.closest('.credit') && !['menu', 'splash'].includes(w.document.body.dataset.screen);
          return { left: x, right: x + (hidden ? 0 : 90), top: y, bottom: y + 30, width: hidden ? 0 : 90, height: 30 };
        }
      }
      return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    };
  },
});
(async () => {
  const w = dom.window,
    d = w.document;
  await new Promise((r) => setTimeout(r, 60));
  const st = () => w.meowDebug.snapshot().state,
    scr = () => d.body.dataset.screen,
    frame = (ms = 20) => {
      clock += ms;
      for (const f of frames.splice(0)) f(clock);
    };
  const key = (code) => {
    const el = d.activeElement || d.body,
      e = new w.KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    if (!e.defaultPrevented && ['Enter', 'Space'].includes(code) && el.tagName === 'BUTTON') el.click();
    w.dispatchEvent(new w.KeyboardEvent('keyup', { code }));
    frame();
  };
  const pad = (...press) => {
    pads = [
      {
        index: 0,
        mapping: 'standard',
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: press.includes(i) })),
      },
    ];
    frame();
    pads = [
      {
        index: 0,
        mapping: 'standard',
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      },
    ];
    frame();
  };
  const A = 0,
    B = 1,
    START = 9,
    UP = 12,
    DOWN = 13,
    LEFT = 14,
    RIGHT = 15,
    on = () => d.activeElement.id || Object.values(d.activeElement.dataset)[0];
  // Splash, then the whole way with the keyboard.
  frame();
  assert.equal(scr(), 'splash');
  assert.equal(d.body.dataset.scene, 'front');
  assert.equal(d.getElementById('stage').inert, true);
  key('KeyX');
  assert.equal(st(), 'menu');
  // Leaderboard: its tabs switch the mode shown, back leads to the menu.
  d.getElementById('leaderboard').click();
  assert.equal(st(), 'leaderboard');
  for (const mode of ['coop', 'versus', 'solo']) {
    d.querySelector('[data-rank="' + mode + '"]').click();
    assert.equal(d.querySelector('[data-rank].active').dataset.rank, mode);
  }
  d.getElementById('rank-back').click();
  assert.equal(st(), 'menu');
  key('ArrowDown');
  assert.equal(on(), 'play');
  key('ArrowDown');
  assert.equal(on(), 'onlinePlay');
  key('ArrowDown');
  key('ArrowDown');
  assert.equal(on(), 'settings');
  key('Enter');
  assert.equal(st(), 'settings');
  key('Escape');
  assert.equal(st(), 'menu');
  assert.equal(on(), 'settings', 'focus returns to where it was');
  key('ArrowDown');
  key('Enter');
  assert.equal(st(), 'help');
  assert.match(d.getElementById('panel').textContent, /Laufen/);
  assert.equal(d.querySelectorAll('.help-grid .key').length, 21);
  key('ArrowDown');
  key('ArrowUp');
  key('ArrowLeft');
  key('ArrowLeft');
  key('ArrowRight');
  assert.equal(on(), 'extras');
  key('Enter');
  assert.equal(d.querySelectorAll('.help-item').length, 8);
  assert.equal(on(), 'extras', 'redrawn screen keeps the focus');
  key('Escape');
  key('ArrowUp');
  key('ArrowUp');
  key('ArrowUp');
  key('ArrowUp');
  assert.equal(on(), 'play');
  key('Enter');
  assert.equal(st(), 'setup');
  key('Escape');
  assert.equal(st(), 'menu');
  // The same with a gamepad only: mode, difficulty, start, pause, settings, help, back to the menu.
  key('ArrowUp');
  pad(A);
  assert.equal(st(), 'setup');
  pad(DOWN);
  assert.equal(on(), 'start');
  pad(UP);
  assert.equal(d.activeElement.id, 'rules');
  pad(UP);
  assert.equal(d.activeElement.id, 'cpu');
  pad(RIGHT);
  const cpu = w.meowDebug.snapshot().options.cpu;
  pad(LEFT);
  assert.equal(w.meowDebug.snapshot().options.cpu, cpu - 1);
  pad(UP);
  pad(UP);
  assert.ok(d.activeElement.dataset.mode);
  pad(LEFT);
  pad(LEFT);
  assert.equal(on(), 'solo');
  pad(A);
  assert.equal(w.meowDebug.snapshot().options.mode, 'solo');
  assert.equal(on(), 'solo');
  pad(START);
  assert.equal(st(), 'playing');
  frame();
  assert.equal(d.body.dataset.scene, 'round');
  assert.equal(d.getElementById('stage').inert, false);
  assert.equal(d.getElementById('overlay').hidden, true);
  pad(START);
  assert.equal(st(), 'paused');
  pad(A);
  assert.equal(st(), 'paused', 'input right after the pause is ignored');
  frame(400);
  pad(DOWN);
  pad(DOWN);
  assert.equal(on(), 'settings');
  pad(A);
  assert.equal(st(), 'settings');
  assert.equal(d.body.dataset.scene, 'round');
  const music = w.meowDebug.snapshot().settings.music.level;
  d.querySelector('[data-tab="audio"]').click();
  const range = d.querySelector('[data-level="music"]');
  range.focus();
  pad(RIGHT);
  assert.equal(w.meowDebug.snapshot().settings.music.level, music + 1);
  pad(B);
  assert.equal(st(), 'paused');
  frame(400);
  assert.equal(on(), 'settings');
  pad(RIGHT);
  assert.equal(on(), 'help');
  pad(A);
  assert.equal(st(), 'help');
  pad(B);
  frame(400);
  pad(B);
  assert.equal(st(), 'playing');
  // Mashing the button at the end of a round does not start the next one.
  for (const p of w.meowDebug.snapshot().players) if (!p.human) w.meowDebug.setHP(p.i, 0);
  w.meowDebug.advance(0.1);
  assert.equal(st(), 'ended');
  frame();
  pad(A);
  key('Space');
  assert.equal(st(), 'ended');
  frame(1000);
  pad(A);
  assert.equal(st(), 'playing');
  frame();
  key('Escape');
  frame(400);
  d.getElementById('back').click();
  frame();
  assert.equal(st(), 'menu');
  // Online: the menu opens on top of the running match, inputs stop, snapshots go on, the end of the round closes it.
  d.getElementById('onlinePlay').click();
  frame();
  {
    const name = d.getElementById('playerName');
    name.focus();
    name.value = 'Mia';
    key('Enter');
    assert.equal(st(), 'online-menu');
    assert.equal(
      d.getElementById('onlineStatus').textContent.trim(),
      '',
      'Enter in the name field does not try to join',
    );
    assert.equal(d.activeElement.id, 'createRoom');
  }
  key('Escape');
  assert.equal(st(), 'menu');
  d.getElementById('onlinePlay').click();
  d.getElementById('createRoom').click();
  sock.readyState = 1;
  sock.onopen();
  sock.emit({ type: 'hello', id: 'a', protocol: 12 });
  sock.emit({
    type: 'room',
    host: 'a',
    code: 'ABC234',
    status: 'lobby',
    total: 2,
    difficulty: 'normal',
    world: 'living-room',
    humans: [{ id: 'a' }, { id: 'b' }],
  });
  frame();
  key('Escape');
  assert.equal(st(), 'online-lobby', 'Escape does not close the room');
  sock.emit({ type: 'start', slot: 0, world: 'living-room' });
  const cats = w.meowDebug
      .snapshot()
      .players.slice(0, 2)
      .map((p) => ({ ...p, human: true, alive: true })),
    snap = (extra = {}) =>
      sock.emit({
        type: 'snapshot',
        acks: [-1],
        events: [],
        data: {
          world: 'living-room',
          state: 'playing',
          winner: '',
          players: cats,
          board: w.meowDebug.snapshot().board,
          bombs: [],
          flames: [],
          items: [],
          laser: null,
          dog: null,
          remaining: 100,
          sim: 5,
          ...extra,
        },
      });
  snap();
  frame();
  assert.equal(scr(), 'playing');
  key('Escape');
  assert.equal(scr(), 'match');
  assert.match(d.getElementById('panel').textContent, /läuft weiter/);
  snap({ sim: 5.1 });
  frame(400);
  assert.equal(scr(), 'match');
  assert.equal(st(), 'playing');
  w.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'KeyD' }));
  frame(50);
  assert.ok(
    sock.sent
      .filter((m) => m.type === 'input')
      .slice(-2)
      .every((m) => m.dir === null),
    'cat stands still',
  );
  d.getElementById('settings').click();
  frame();
  assert.equal(scr(), 'settings');
  key('Escape');
  frame(400);
  assert.equal(scr(), 'match');
  key('Escape');
  assert.equal(scr(), 'playing');
  assert.equal(d.getElementById('overlay').hidden, true);
  key('Escape');
  snap({ state: 'ended', winner: { k: 'win.cat', name: 'Cleo' }, sim: 6 });
  frame();
  assert.equal(scr(), 'ended');
  assert.ok(d.getElementById('onlineAgain'));
  d.getElementById('onlineBack').click();
  frame();
  assert.equal(scr(), 'menu');
  // Game rules: opened from the round setup, every switch is stored at once; Escape leads back to the setup, whose button says what is off.
  {
    d.getElementById('play').click();
    frame();
    d.getElementById('rules').click();
    frame();
    assert.equal(scr(), 'rules');
    assert.equal(d.querySelectorAll('[data-item]').length, 8);
    assert.equal(d.querySelectorAll('[data-rule]').length, 3);
    d.querySelector('[data-item="laser"]').click();
    d.querySelector('[data-rule="dog"]').click();
    const o = w.meowDebug.snapshot().options;
    assert.deepEqual([...o.off], ['laser']);
    assert.equal(o.dog, false);
    assert.equal(d.querySelector('[data-item="laser"]').getAttribute('aria-checked'), 'false');
    assert.equal(d.querySelector('[data-item="kick"]').getAttribute('aria-checked'), 'true');
    assert.equal(
      w.localStorage.getItem('meow-mayhem.rules.v1'),
      '{"off":["laser"],"flaps":true,"dog":false,"ghosts":true}',
    );
    key('Escape');
    frame(400);
    assert.equal(scr(), 'setup');
    assert.match(d.getElementById('rules').textContent, /Laser.*Hund/);
    d.getElementById('rules').click();
    frame();
    d.getElementById('rulesReset').click();
    assert.equal(w.meowDebug.snapshot().options.off.length, 0);
    assert.equal(w.meowDebug.snapshot().options.dog, true);
    d.getElementById('rulesBack').click();
    frame();
    assert.equal(scr(), 'setup');
    assert.match(d.getElementById('rules').textContent, /Alles an/);
    key('Escape');
    frame(400);
    assert.equal(scr(), 'menu');
  }
  // Screen changes animate the panel: pop after the splash and over a round, forward going deeper, back returning; tabs and redraws do not restart it.
  {
    const enter = () => d.getElementById('panel').dataset.enter;
    assert.equal(w.meowDebug.screenEnter('splash', 'menu'), 'pop');
    assert.equal(w.meowDebug.screenEnter('menu', 'help'), 'forward');
    assert.equal(w.meowDebug.screenEnter('online-lobby', 'online-menu'), 'back');
    assert.equal(w.meowDebug.screenEnter('playing', 'paused'), 'pop');
    assert.equal(w.meowDebug.screenEnter('setup', 'settings'), 'pop');
    assert.equal(scr(), 'menu');
    d.getElementById('help').click();
    frame();
    assert.equal(scr(), 'help');
    assert.equal(enter(), 'forward');
    delete d.getElementById('panel').dataset.enter;
    d.querySelector('#panel .mode:not(.active)').click();
    frame();
    assert.equal(enter(), undefined);
    key('Escape');
    assert.equal(scr(), 'menu');
    assert.equal(enter(), 'back');
    const css = d.querySelector('style').textContent;
    assert.match(css, /prefers-reduced-motion:reduce\)\{[^@]*\.panel\[data-enter\]\{animation:none\}/);
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS menus: splash, keyboard and gamepad through every screen, focus memory, ways back, mash guard, online match menu.',
  );
  dom.window.close();
})().catch((e) => {
  console.error(e);
  dom.window.close();
  process.exitCode = 1;
});

// Settings: storage, bindings, device choice, gamepad assignment and disconnects.
const vm = require('node:vm'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
  KEY = 'meow-mayhem.settings.v1';
const { bundle, withoutArt } = require('./bundle.cjs'),
  // Online, winner card and soundtrack are left out: the settings do not need them.
  CODE = withoutArt(bundle('src/game.ts', { external: ['./online.ts', './share.ts', './music.ts'] }));
function boot(raw, { calm = false, blocked = false } = {}) {
  const stored = new Map(raw === undefined ? [] : [[KEY, typeof raw === 'string' ? raw : JSON.stringify(raw)]]),
    elems = new Map(),
    handlers = {},
    world = { pads: [] };
  const stub = () => ({
    hidden: false,
    innerHTML: '',
    textContent: '',
    style: {},
    classList: { toggle() {}, add() {} },
    setAttribute() {},
    focus() {},
    getContext: () => ({}),
    querySelectorAll: () => [],
    querySelector: () => null,
    add() {},
    value: '',
  });
  const localStorage = {
    getItem: (k) => {
      if (blocked) throw Error('blocked');
      return stored.get(k) ?? null;
    },
    setItem: (k, v) => {
      if (blocked) throw Error('blocked');
      stored.set(k, v);
    },
  };
  const ctx = vm.createContext({
    require: () => ({}),
    console,
    performance: { now: () => 1000 },
    document: {
      getElementById(id) {
        if (!elems.has(id)) elems.set(id, stub());
        return elems.get(id);
      },
      activeElement: {},
    },
    navigator: { language: 'de-DE', getGamepads: () => world.pads },
    window: {
      addEventListener(k, f) {
        handlers[k] = f;
      },
      localStorage,
      matchMedia: () => ({ matches: calm }),
    },
    Option: function () {},
    Math,
  });
  vm.runInContext(CODE, ctx);
  const ev = (s) => ctx.__ev(s),
    json = (s) => JSON.parse(ev('JSON.stringify(' + s + ')'));
  ev('ready=true;renderHUD=()=>{};sound=()=>{}');
  return {
    ev,
    json,
    stored,
    world,
    elems,
    key: (code, extra = {}) =>
      handlers.keydown({
        code,
        key: code,
        preventDefault() {
          this.stopped = true;
        },
        ...extra,
      }),
  };
}
const pad = (index, { x = 0, press = [], mapping = 'standard' } = {}) => ({
  index,
  id: 'pad ' + index,
  mapping,
  connected: true,
  axes: [x, 0],
  buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: press.includes(i) })),
});
// Storage: defaults, broken data, partial data, blocked storage, reduced motion.
{
  const d = boot();
  assert.equal(d.json('settings').sound.level, 7);
  assert.equal(d.ev("volume('music')"), 1);
  assert.equal(d.ev('settings.shake'), true);
  assert.equal(d.ev('settings.look'), 'grid');
  assert.equal(boot({ look: 'classic' }).ev('settings.look'), 'classic');
  assert.equal(boot({ look: 'x' }).ev('settings.look'), 'grid');
  for (const bad of [
    '{',
    'null',
    '[]',
    '{"sound":{"level":99,"on":"x"},"players":[{"device":"pad9","keys":{"up":"KeyX"}}]}',
  ])
    assert.deepEqual(boot(bad).json('settings'), d.json('settings'), bad);
  const c = boot(undefined, { calm: true });
  assert.equal(c.ev('settings.shake||settings.rumble'), false);
  assert.equal(boot({ shake: true }, { calm: true }).ev('settings.shake'), true);
  const b = boot(undefined, { blocked: true });
  b.ev("setLevel('sound',2)");
  assert.equal(b.ev('settings.sound.level'), 2);
  d.ev("setLevel('sound',0)");
  assert.equal(d.ev("volume('sound')"), 0);
  assert.equal(d.ev('settings.sound.level'), 7);
  assert.equal(boot(d.stored.get(KEY)).ev('settings.sound.on'), false);
  d.ev("setLevel('sound',10)");
  assert.ok(d.ev("volume('sound')") > 1);
}
// Bindings: swap instead of duplicate, refused keys, printed letter, reload, no duplicates from storage.
{
  const s = boot();
  assert.equal(s.json("bindKey(0,'bomb','KeyZ','y')").swapped, null);
  assert.equal(s.ev("keyName('KeyZ')"), 'Y');
  assert.deepEqual(s.json("bindKey(0,'laser','Enter','Enter')").swapped, { player: 1, action: 'bomb' });
  assert.equal(s.ev('settings.players[1].keys.bomb'), 'KeyQ');
  for (const code of ['Escape', 'Tab', 'ControlLeft', 'MetaLeft', 'AltRight', 'F5', '', 'Unidentified'])
    assert.equal(s.ev('bindKey(0,"up",' + JSON.stringify(code) + ',"")'), false, code);
  const again = boot(s.stored.get(KEY));
  assert.deepEqual(again.json('settings'), s.json('settings'));
  const dup = s.json('settings');
  dup.players[0].keys.up = 'KeyA';
  assert.equal(boot(dup).ev('settings.players[0].keys.up'), 'KeyW');
  const evil = s.json('settings');
  evil.labels.KeyZ = '<img>';
  assert.equal(boot(evil).ev("keyName('KeyZ')"), 'Z');
  s.ev('resetControls()');
  assert.deepEqual(s.json('settings.players'), boot().json('settings.players'));
  assert.deepEqual(s.json("boundAction('ShiftLeft')"), { player: 1, action: 'laser' });
  s.ev("bindKey(0,'laser','ShiftLeft','Shift')");
  assert.deepEqual(s.json("boundAction('ShiftLeft')"), { player: 0, action: 'laser' });
  assert.equal(s.ev("keyName('ShiftLeft')"), 'SHIFT L');
}
// Keyboard in a round: new keys work, old ones do not, browser shortcuts pass through, P pauses unless it is bound.
{
  const s = boot();
  s.ev("options.mode='versus';options.cpu=0;bindKey(0,'bomb','KeyE','e');start()");
  s.key('Space');
  assert.equal(s.ev('actions[0].bomb'), false);
  s.key('KeyE', { ctrlKey: true });
  assert.equal(s.ev('actions[0].bomb'), false);
  s.key('KeyE');
  assert.equal(s.ev('actions[0].bomb'), true);
  s.key('KeyD');
  assert.equal(s.ev('keyboard(0)===DIRS[3]'), true);
  assert.equal(s.ev('keyboard(1)'), null);
  s.key('KeyP');
  assert.equal(s.ev('state'), 'paused');
  s.ev('pause()');
  s.ev("bindKey(1,'bomb','KeyP','p')");
  s.key('KeyP');
  assert.equal(s.ev('state'), 'playing');
  assert.equal(s.ev('actions[1].bomb'), true);
  s.key('Escape');
  assert.equal(s.ev('state'), 'paused');
}
// Gamepads: a disconnect pauses and never hands the other pad to the wrong player; the returning pad gets its player back.
{
  const s = boot(),
    right = () => s.ev('gamepads().map(d=>d?d.n:null).join()');
  s.ev("options.mode='versus';options.cpu=0;start()");
  s.world.pads = [pad(0, { x: 1 }), pad(1, { x: -1 })];
  assert.equal(right(), '3,1');
  s.world.pads = [null, pad(1, { x: -1 })];
  assert.equal(right(), ',1');
  assert.equal(s.ev('state'), 'paused');
  assert.match(s.elems.get('panel').innerHTML, /Gamepad von P1/);
  s.ev('pause()');
  assert.equal(right(), ',1');
  assert.equal(s.ev('state'), 'playing', 'paused once, the keyboard can take over');
  s.world.pads = [pad(0, { x: 1 }), pad(1, { x: -1 })];
  assert.equal(right(), '3,1');
  // Unused pads going to sleep do not interrupt anybody.
  s.ev('start()');
  s.world.pads = [pad(0), pad(1)];
  right();
  s.world.pads = [];
  right();
  assert.equal(s.ev('state'), 'playing');
}
// Device choice: off, keyboard only, fixed pad, one pad for one player, fallback while the chosen pad is missing.
{
  const s = boot(),
    dirs = () => s.ev('gamepads().map(d=>d?d.n:null).join()');
  s.ev("options.mode='versus';options.cpu=0;start()");
  s.world.pads = [pad(0, { x: 1 }), pad(1, { x: -1 })];
  assert.equal(dirs(), '3,1');
  s.ev("setDevice(0,'keyboard')");
  assert.equal(dirs(), ',1');
  s.ev("setDevice(1,'pad0')");
  assert.equal(dirs(), ',3');
  s.key('ArrowUp');
  assert.equal(s.ev('keyboard(1)'), null);
  s.ev("setDevice(0,'pad0')");
  assert.equal(s.ev('settings.players[1].device'), 'auto');
  assert.equal(dirs(), '3,1');
  s.ev("setDevice(0,'pad3')");
  assert.equal(s.ev('usesKeyboard(0)'), true);
  s.ev('settings.pads=false;saveSettings()');
  s.world.pads = [pad(0, { x: 1, press: [0, 9] })];
  assert.equal(s.ev('pads().length'), 0);
  dirs();
  assert.equal(s.ev('actions[0].bomb'), false);
  const one = boot();
  one.ev("options.mode='solo';options.cpu=1;start()");
  one.world.pads = [pad(1, { x: 1 })];
  assert.equal(one.ev('gamepads()[0].n'), 3);
  // A gamepad in a layout of the browser's own is left alone: no direction, no action, and the settings say why.
  const raw = boot();
  raw.ev("options.mode='solo';options.cpu=1;start()");
  raw.world.pads = [pad(0, { x: 1, press: [0], mapping: '' })];
  assert.equal(raw.ev('pads().length'), 0);
  assert.equal(raw.ev('foreignPads().length'), 1);
  assert.equal(raw.ev('gamepads()[0]'), null);
  assert.equal(raw.ev('actions[0].bomb'), false);
  assert.equal(raw.ev('actions[0].bomb'), false);
  assert.equal(raw.ev('usesKeyboard(0)'), true);
  const hint = () => raw.ev("settingsTab='controls';renderSettings();document.getElementById('panel').innerHTML");
  assert.match(hint(), /id="padsUnreadable"/);
  assert.match(hint(), /data-learn="0"/);
  // Once its layout is learned it is read like any other: here the stick is axis 0 at 1 for right, button 0 the ball.
  raw.ev(
    "setPadLayout('pad 0',{rest:{},map:{up:{b:4},down:{b:5},left:{b:6},right:{a:0,v:1},bomb:{b:0},laser:{b:7},back:{b:8},pause:{b:9}}})",
  );
  assert.equal(raw.ev('pads().length'), 1);
  assert.equal(raw.json('settings').padLayouts['pad 0'].map.right.a, 0);
  assert.equal(raw.ev('gamepads()[0].n'), 3);
  assert.equal(raw.ev('actions[0].bomb'), true);
  assert.doesNotMatch(hint(), /id="padsUnreadable"/);
  assert.match(hint(), /data-learn="0"/);
  // Only the latest few layouts are kept.
  for (let n = 1; n <= 7; n++) raw.ev("setPadLayout('other " + n + "',Object.values(settings.padLayouts)[0])");
  assert.deepEqual(
    Object.keys(raw.json('settings').padLayouts),
    [2, 3, 4, 5, 6, 7].map((n) => 'other ' + n),
  );
  raw.world.pads = [pad(0)];
  assert.doesNotMatch(hint(), /id="padsUnreadable"|data-learn/);
}
console.log(
  'PASS settings: storage, volumes, bindings, swaps, refused keys, gamepad assignment, disconnect pause, device choice, foreign gamepad left alone until learned.',
);

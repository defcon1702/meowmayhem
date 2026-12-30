// Built-document smoke test with real DOM, decoded asset metadata, fake Canvas/Audio.
// No network or browser process required; verifies all five world selections.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
let frames = [],
  draws = 0,
  audio;
// Runtime art is WebP (VP8X with alpha, plain VP8 without); PNG stays supported for replaced assets.
function imageSize(b) {
  const tag = b.toString('latin1', 12, 16);
  if (b.toString('latin1', 0, 4) !== 'RIFF') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (tag === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (tag === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (tag === 'VP8L') {
    const n = b.readUInt32LE(21);
    return [1 + (n & 0x3fff), 1 + ((n >>> 14) & 0x3fff)];
  }
  throw Error('Unsupported image chunk ' + tag);
}
const errors = [];
const dom = new JSDOM(html, {
  url: 'file:///meow/index.html',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  beforeParse(w) {
    Object.defineProperty(w.navigator, 'language', { value: 'de-DE', configurable: true });
    w.console.error = (...args) => errors.push(args.join(' '));
    w.requestAnimationFrame = (f) => {
      frames.push(f);
      return frames.length;
    };
    w.Image = class {
      set src(s) {
        const bytes = Buffer.from(s.split(',')[1], 'base64');
        [this.width, this.height] = imageSize(bytes);
        queueMicrotask(() => this.onload?.());
      }
    };
    w.HTMLCanvasElement.prototype.getContext = function () {
      return {
        drawImage() {
          draws++;
        },
        fillRect() {
          draws++;
        },
        fillText() {},
        measureText: (t) => ({ width: t.length * 8 }),
        getImageData(x, y, a, b) {
          const data = new Uint8ClampedArray(a * b * 4);
          data.fill(255);
          return { data };
        },
        putImageData() {},
        imageSmoothingEnabled: false,
        fillStyle: '',
        font: '',
        textAlign: '',
      };
    };
    w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
    // Web Audio stand-in: decodes at once and remembers which looping piece sounds.
    w.AudioContext = class {
      constructor() {
        this.currentTime = 0;
        this.state = 'running';
        this.destination = {};
      }
      addEventListener() {}
      resume() {}
      createGain() {
        return { gain: { value: 1 }, connect() {} };
      }
      createBufferSource() {
        const node = {
          playbackRate: { value: 1 },
          connect() {},
          disconnect() {},
          start() {
            if (node.loop) audio = node;
          },
          stop() {
            if (audio === node) audio = null;
          },
        };
        return node;
      }
      decodeAudioData(data) {
        return { then: (ok) => ok({ bytes: data.byteLength }) };
      }
    };
    w.navigator.getGamepads = () => [];
    w.HTMLCanvasElement.prototype.toBlob = function (cb) {
      cb(new w.Blob(['png'], { type: 'image/png' }));
    };
  },
});
(async () => {
  const w = dom.window,
    d = w.document;
  await new Promise((r) => setTimeout(r, 25));
  const meta = (n) => d.querySelector('meta[property="' + n + '"],meta[name="' + n + '"]')?.content || '';
  assert.ok(meta('description').length > 80 && meta('description').length <= 160);
  assert.match(meta('og:image'), /^https:\/\/[^/]+\/og\.jpg$/);
  assert.match(d.querySelector('link[rel=canonical]').href, /^https:\/\//);
  assert.match(d.querySelector('link[rel=icon]').href, /^data:image\/png/);
  assert.equal(JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@type'], 'VideoGame');
  assert.ok(!html.includes('__SITE_URL__') && !html.includes('__FAVICON__'));
  assert.equal(d.getElementById('toast').getAttribute('aria-live'), 'polite');
  // The page's scripts are modules: nothing of the game is a global any more, only the four handles are.
  for (const name of ['state', 'players', 'bombs', 'options', 'settings', 'update', 'start', 't', 'MeowShared', 'game'])
    assert.equal(typeof w[name], 'undefined', 'no global ' + name);
  for (const name of ['meowDebug', 'meowOnline', 'meowShare', 'meowMusic'])
    assert.equal(typeof w[name], 'object', name);
  assert.ok(w.meowDebug);
  assert.ok(d.querySelector('.credit').textContent.includes('v' + require('../package.json').version));
  assert.equal(w.meowDebug.snapshot().state, 'splash');
  d.getElementById('splashStart').click();
  assert.equal(w.meowDebug.snapshot().state, 'menu');
  d.getElementById('play').click();
  assert.ok(!html.includes('__VERSION__'));
  assert.equal(d.querySelectorAll('[data-world]').length, 6);
  const toMenu = () => {
    w.meowDebug.pause();
    d.getElementById('back').click();
    assert.equal(w.meowDebug.snapshot().state, 'menu');
  };
  let sources = new Set();
  // Sound needs a key press or click first.
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Shift', bubbles: true }));
  // Arena cards: large cut-outs that lie completely inside their source image.
  assert.ok([...d.querySelectorAll('[data-preview]')].every((c) => c.width === 432 && c.height === 288));
  for (const id of ['koi-sakura', 'living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop']) {
    const [img, x, y, sw, sh] = w.meowDebug.worldPreviewArt(id);
    assert.ok(x >= 0 && y >= 0 && x + sw <= img.width && y + sh <= img.height, id);
    assert.equal(sw / sh, 1.5, id);
  }
  for (const id of ['koi-sakura', 'living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop']) {
    d.querySelector('[data-world="' + id + '"]').click();
    assert.equal(w.meowDebug.snapshot().world, id);
    d.getElementById('start').click();
    assert.equal(w.meowDebug.snapshot().state, 'playing');
    // First scheduled game + music frame: both remain live at the next frame.
    for (const f of frames.splice(0)) f(w.performance.now());
    assert.ok(audio, 'the arena piece sounds');
    sources.add(audio.buffer.bytes);
    toMenu();
    d.getElementById('play').click();
    assert.equal(w.meowDebug.snapshot().state, 'setup');
  }
  d.querySelector('[data-world="koi-sakura"]').click();
  d.querySelector('[data-mode="solo"]').click();
  d.getElementById('start').click();
  for (const p of w.meowDebug.snapshot().players) if (!p.human) w.meowDebug.setHP(p.i, 0);
  w.meowDebug.advance(0.1);
  assert.equal(w.meowDebug.snapshot().state, 'ended');
  assert.match(d.getElementById('shareOpen').textContent, /Erster Sieg!/);
  assert.ok(d.getElementById('again'));
  d.getElementById('shareOpen').click();
  assert.equal(w.meowDebug.snapshot().state, 'share');
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(d.querySelector('#sharePreview canvas').width, 1080);
  d.getElementById('shareBack').click();
  assert.equal(w.meowDebug.snapshot().state, 'ended');
  assert.ok(d.getElementById('shareOpen'));
  d.getElementById('again').click();
  assert.equal(w.meowDebug.snapshot().state, 'playing');
  assert.equal(w.meowShare.available, false);
  toMenu();
  // Cat gestures: six poses per cat in the sheet; blink 210 ms, wag two swings of 130 ms per position, ear two flicks of 90 ms.
  {
    assert.deepEqual(imageSize(fs.readFileSync(path.join(__dirname, '../assets/game/cat-cast-32.webp'))), [768, 128]);
    assert.deepEqual(
      [-1, 0, 59, 60, 149, 150, 209, 210].map((ms) => w.meowDebug.lidFrame(ms)),
      [0, 1, 1, 2, 2, 1, 1, 0],
    );
    assert.deepEqual(
      [-1, 0, 129, 130, 260, 389, 390, 520, 780, 1039, 1040].map((ms) => w.meowDebug.tailFrame(ms)),
      [0, 1, 1, 0, 2, 2, 0, 1, 2, 0, 0],
    );
    assert.deepEqual(
      [-1, 0, 89, 90, 179, 180, 269, 270].map((ms) => w.meowDebug.earFrame(ms)),
      [0, 1, 1, 0, 0, 1, 1, 0],
    );
    // One gesture at a time per cat: within a run of poses only one family (lids 1-2, tail 3-4, ear 5) appears, and runs are separated by rest.
    const family = (p) => (p === 0 ? 0 : p < 3 ? 1 : p < 5 ? 2 : 3),
      seen = new Set(),
      runs = [];
    let run = null,
      rest = 0;
    for (let t = 0; t < 180000; t += 10) {
      const p = w.meowDebug.poseOf(3, t);
      seen.add(p);
      if (p) {
        if (!run || rest > 400) {
          run = { start: t, kinds: new Set() };
          runs.push(run);
        }
        run.kinds.add(family(p));
        rest = 0;
      } else rest += 10;
    }
    assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5]);
    assert.ok(
      runs.every((r) => r.kinds.size === 1),
      'no mixed gestures',
    );
    assert.ok(runs.length >= 30 && runs.length <= 80, 'a gesture every few seconds');
  }
  // Dog: three poses times four directions in the sheet; it stands while waiting and takes two steps per tile.
  {
    assert.deepEqual(imageSize(fs.readFileSync(path.join(__dirname, '../assets/game/dog-32.webp'))), [96, 128]);
    assert.deepEqual(imageSize(fs.readFileSync(path.join(__dirname, '../assets/game/items-22.webp'))), [66, 22]);
    w.meowDebug.start();
    assert.deepEqual(
      [1, 0, 0.2, 0.49, 0.5, 0.99].map((progress) => w.meowDebug.dogPose({ progress })),
      [0, 1, 1, 1, 2, 2],
    );
    toMenu();
  }
  // The garden painting is repainted once on load so its mock-up clock is gone.
  {
    const clean = w.meowDebug.withoutPaintedClock({ width: 1448, height: 1086 });
    assert.equal(clean.tagName, 'CANVAS');
    assert.equal(clean.width, 1448);
    assert.equal(clean.height, 1086);
  }
  // Player cards: portrait block first, role tag on it, then name, hearts and power-ups.
  w.meowDebug.setMode('coop');
  w.meowDebug.start();
  w.meowDebug.advance(0.2);
  await new Promise((r) => setTimeout(r, 160));
  w.meowDebug.advance(0.02);
  const cards = [...d.querySelectorAll('#hud .player')];
  assert.equal(cards.length, 4);
  for (const c of cards) {
    if (!c.querySelector('.portrait')) continue;
    assert.ok(c.querySelector('.pface>canvas.portrait'));
    assert.deepEqual(
      [...c.querySelector('.pinfo').children].map((e) => e.className),
      ['prow', 'hearts', 'pstats'],
    );
    assert.match(c.querySelector('.ptag').textContent, /^(P[1-4]|CPU|DU)$/);
    assert.match(c.querySelector('.team-tag').textContent, /^(ROSA|BLAU)$/);
  }
  assert.equal(d.querySelectorAll('#hud .ptag.cpu').length, d.querySelectorAll('#hud .ptag').length - 2);
  toMenu();
  // Language switch lives in the settings only, on the first tab: page language, menu, header buttons and player cards follow at once, and back again.
  const plain = (id) =>
    d.getElementById(id).querySelector('.pixel-sr')?.textContent ?? d.getElementById(id).textContent;
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(d.documentElement.lang, 'de');
  assert.equal(plain('play'), 'Spielen');
  assert.equal(d.getElementById('lang'), null);
  assert.equal(d.querySelector('.credit button'), null);
  const flip = async (want) => {
    d.getElementById('settings').click();
    assert.deepEqual(
      [...d.querySelectorAll('#panel [data-tab]')].map((b) => b.dataset.tab),
      ['display', 'audio', 'controls'],
    );
    assert.equal(plain('setLang'), want);
    d.getElementById('setLang').click();
    await new Promise((r) => setTimeout(r, 20));
    d.getElementById('settingsBack').click();
    await new Promise((r) => setTimeout(r, 20));
  };
  // The switch names the language that is set, not the one it leads to.
  await flip('Deutsch');
  assert.equal(d.documentElement.lang, 'en');
  assert.equal(plain('play'), 'Play');
  assert.equal(plain('settings'), 'Settings');
  assert.equal(d.getElementById('board').getAttribute('aria-label'), 'Game arena');
  assert.match(d.getElementById('hud').textContent, /ROUND/);
  w.meowDebug.setMode('solo');
  w.meowDebug.start();
  for (const p of w.meowDebug.snapshot().players) if (!p.human) w.meowDebug.setHP(p.i, 0);
  w.meowDebug.advance(0.1);
  assert.equal(d.querySelector('#panel h1').textContent.trim(), 'Cleo wins!');
  d.getElementById('back').click();
  await flip('English');
  assert.equal(d.documentElement.lang, 'de');
  assert.equal(plain('play'), 'Spielen');
  // Settings: open from the menu, change volume and keys, and return to a paused round.
  const click = (s) => d.querySelector(s).click(),
    press = (code, key, extra = {}) =>
      w.dispatchEvent(new w.KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true, ...extra })),
    saved = () => w.meowDebug.snapshot().settings,
    st = () => w.meowDebug.snapshot();
  d.getElementById('settings').click();
  assert.equal(st().state, 'settings');
  assert.equal(
    d.querySelector('#panel [data-tab][aria-selected="true"],#panel [data-tab].active').dataset.tab,
    'display',
  );
  click('[data-tab="audio"]');
  const range = d.querySelector('[data-level="sound"]');
  range.value = '3';
  range.oninput();
  assert.equal(saved().sound.level, 3);
  assert.equal(saved().music.level, 7);
  assert.match(d.querySelector('[data-value="sound"]').textContent, /30 %/);
  click('[data-tab="controls"]');
  assert.equal(d.querySelectorAll('[data-key]').length, 12);
  assert.equal(d.querySelectorAll('[data-device]').length, 2);
  click('[data-key="0.bomb"]');
  press('KeyW', 'w', { ctrlKey: true });
  assert.equal(saved().players[0].keys.bomb, 'KeyW');
  assert.equal(saved().players[0].keys.up, 'Space', 'taken key is swapped');
  click('[data-key="0.bomb"]');
  press('Escape', 'Escape');
  assert.equal(st().state, 'settings');
  assert.equal(saved().players[0].keys.bomb, 'KeyW');
  click('[data-key="0.bomb"]');
  press('ControlLeft', 'Control');
  assert.equal(saved().players[0].keys.bomb, 'KeyW');
  press('KeyE', 'e');
  assert.equal(saved().players[0].keys.bomb, 'KeyE');
  click('[data-tab="display"]');
  assert.equal(d.querySelector('[data-toggle="rumble"]'), null);
  click('[data-toggle="shake"]');
  assert.equal(saved().shake, false);
  assert.equal(saved().rumble, true);
  click('[data-tab="controls"]');
  click('[data-toggle="rumble"]');
  assert.equal(saved().rumble, false);
  click('[data-toggle="rumble"]');
  assert.equal(saved().rumble, true);
  click('[data-tab="display"]');
  {
    const sizes = () => w.meowDebug.spriteInfo().map((c) => c.directions.map((s) => s.w + 'x' + s.h).join()),
      grid = sizes();
    assert.ok(grid.every((s) => s === '32x32,32x32,32x32,32x32'));
    click('#setLook');
    assert.equal(saved().look, 'classic');
    assert.notDeepEqual(sizes(), grid);
    click('#setLook');
    assert.equal(saved().look, 'grid');
    assert.deepEqual(sizes(), grid);
  }
  click('#setLang');
  assert.equal(d.documentElement.lang, 'en');
  assert.equal(st().state, 'settings');
  click('#setLang');
  press('Escape', 'Escape');
  assert.equal(st().state, 'menu');
  w.meowDebug.setMode('solo');
  w.meowDebug.start();
  d.activeElement?.blur();
  press('KeyE', 'e');
  w.meowDebug.advance(0.02);
  assert.equal(st().bombs.filter((b) => b.owner === 0).length, 1, 'new key places the yarn ball');
  w.meowDebug.pause();
  const before = st();
  d.getElementById('settings').click();
  click('[data-tab="controls"]');
  click('#keysReset');
  assert.equal(saved().players[0].keys.bomb, 'Space');
  click('#settingsBack');
  assert.equal(st().state, 'paused');
  assert.equal(st().remaining, before.remaining);
  d.getElementById('resume').click();
  assert.equal(st().state, 'playing');
  toMenu();
  assert.equal(sources.size, 5);
  assert.ok(draws > 1000);
  assert.deepEqual(errors, []);
  console.log(
    'PASS built HTML: 6 arena options, 5 render paths, 5 unique audio sources, menu/round flow, no runtime errors (mock canvas/audio).',
  );
  await new Promise((r) => setTimeout(r, 5));
  dom.window.close();
})().catch((e) => {
  console.error(e);
  dom.window.close();
  process.exitCode = 1;
});

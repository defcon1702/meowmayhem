// Touch controls in the built page: the stick appears under the thumb, moves the first cat and follows a wandering
// thumb; the buttons lay a yarn ball and fire the laser; nothing of it shows before a touch or outside a round.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
let frames = [],
  clock = 1000;
const errors = [];
const dom = new JSDOM(fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8'), {
  url: 'https://meow.example.test/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  beforeParse(w) {
    w.console.error = (...a) => errors.push(a.join(' '));
    w.requestAnimationFrame = (f) => {
      frames.push(f);
      return 1;
    };
    w.performance.now = () => clock;
    w.innerWidth = 844;
    w.innerHeight = 390;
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
      addEventListener() {}
      play() {
        return Promise.resolve();
      }
      pause() {}
    };
  },
});
(async () => {
  const w = dom.window,
    d = w.document,
    debug = w.meowDebug;
  await new Promise((r) => setTimeout(r, 60));
  const frame = (n = 1) => {
      for (let i = 0; i < n; i++) {
        clock += 16;
        for (const f of frames.splice(0)) f(clock);
      }
    },
    pointer = (type, x, y, { id = 1, on = d.body, kind = 'touch' } = {}) =>
      on.dispatchEvent(
        new w.PointerEvent(type, {
          pointerId: id,
          pointerType: kind,
          clientX: x,
          clientY: y,
          bubbles: true,
          cancelable: true,
        }),
      ),
    cat = () => debug.snapshot().players[0],
    stick = d.getElementById('stick'),
    css = d.querySelector('style').textContent;
  frame();
  assert.match(css, /\.touch\{display:none\}/, 'hidden unless the rules below show it');
  assert.match(css, /body\[data-touch\]\[data-screen=playing\] \.touch\{display:block/);
  assert.equal(d.body.dataset.touch, undefined, 'no touch yet');

  // A mouse is not a touch.
  pointer('pointerdown', 100, 300, { kind: 'mouse' });
  assert.equal(d.body.dataset.touch, undefined);

  debug.setMode('versus');
  debug.start();
  frame();
  assert.equal(d.body.dataset.screen, 'playing');
  const start = cat().x;

  // The laser button shows only while there is a charge. In its corner the cat always has a free cell ahead.
  pointer('pointerdown', 700, 100, { id: 9 });
  pointer('pointerup', 700, 100, { id: 9 });
  frame();
  assert.equal(d.getElementById('touchLaser').hidden, true);
  debug.setLaser(0);
  frame();
  assert.equal(d.getElementById('touchLaser').hidden, false);
  pointer('pointerdown', 780, 230, { id: 3, on: d.getElementById('touchLaser') });
  frame(2);
  assert.equal(cat().laser, 0, 'laser fired');
  pointer('pointerup', 780, 230, { id: 3 });
  frame();
  assert.equal(d.getElementById('touchLaser').hidden, true);

  // Thumb down on the left half: the stick appears there and does nothing until it is pushed.
  pointer('pointerdown', 120, 300);
  assert.equal(d.body.dataset.touch, '1');
  assert.equal(stick.hidden, false);
  assert.equal(stick.style.left, '120px');
  frame(10);
  assert.equal(cat().x, start, 'resting thumb does not move the cat');
  pointer('pointermove', 150, 304);
  frame(20);
  assert.ok(cat().x > start, 'pushed right, the cat walks right');

  // Another finger elsewhere does not disturb the stick.
  pointer('pointermove', 400, 100, { id: 7 });
  assert.equal(stick.style.left, '120px');

  // A thumb that wanders off takes the stick along.
  pointer('pointermove', 260, 300);
  assert.equal(stick.style.left, '220px');

  // One yarn ball per press.
  const balls = () => debug.snapshot().bombs.filter((b) => b.owner === 0).length,
    before = balls();
  pointer('pointerdown', 780, 330, { id: 2, on: d.getElementById('touchBomb') });
  assert.ok(d.getElementById('touchBomb').classList.contains('on'));
  frame(2);
  assert.equal(balls(), before + 1);
  pointer('pointerup', 780, 330, { id: 2 });
  assert.equal(d.getElementById('touchBomb').classList.contains('on'), false);
  assert.equal(stick.hidden, false, 'lifting the other finger leaves the stick alone');

  // Letting go stops the cat at the next cell.
  pointer('pointerup', 260, 300);
  assert.equal(stick.hidden, true);
  frame(30);
  const rest = cat().x;
  frame(20);
  assert.equal(cat().x, rest);

  // A touch on the right half starts no stick; the pause button stays a button.
  pointer('pointerdown', 700, 100, { id: 4 });
  assert.equal(stick.hidden, true);

  // A stick still held when the round pauses lets go.
  pointer('pointerdown', 120, 300, { id: 5 });
  pointer('pointermove', 160, 300, { id: 5 });
  debug.pause();
  frame(2);
  assert.equal(stick.hidden, true);

  // The keyboard takes the buttons away again.
  w.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' }));
  assert.equal(d.body.dataset.touch, undefined);

  assert.deepEqual(errors, []);
  console.log(
    'PASS touch: stick appears, moves, follows and lets go; yarn ball and laser buttons; off for mouse and keyboard.',
  );
  w.close();
})().catch((e) => {
  console.error(e);
  dom.window.close();
  process.exitCode = 1;
});

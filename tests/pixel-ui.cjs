// DOM-only regression test. Uses the jsdom devDependency; JSDOM_PATH overrides the module location.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
(async () => {
  const dom = new JSDOM(
    '<main class="shell"><div class="logo"><strong>MEOW MAYHEM</strong><small>KOI &amp; SAKURA · v0.3.2</small></div><button id="button">SOUND AN</button><div class="hud"><div class="pname">Cleo</div><div class="hearts">♥♥♡</div><div class="clock"><small>RUNDE</small><span>02:30</span></div></div><section class="panel"><h1>Ready, set, meow!</h1><p>Wollknäuel legen. Power-ups sammeln. Katzenchaos!</p><div class="settings"><label>CPU-Gegner<select><option>1</option><option>2</option></select></label></div></section><div class="toast"></div></main>',
    { runScripts: 'outside-only' },
  );
  const w = dom.window,
    d = w.document;
  let calls = 0;
  w.HTMLCanvasElement.prototype.getContext = function () {
    return {
      fillRect() {
        calls++;
      },
      drawImage() {},
      imageSmoothingEnabled: false,
      fillStyle: '',
    };
  };
  w.eval(fs.readFileSync(path.join(__dirname, '../src/pixel-ui.js'), 'utf8'));
  const label = (q) => d.querySelector(q + ' .pixel-sr')?.textContent;
  assert.equal(label('#button'), 'SOUND AN');
  assert.equal(label('.clock>span'), '02:30');
  assert.equal(label('.pname'), 'Cleo');
  assert.equal(label('.hearts'), '♥♥♡');
  assert.equal(label('.panel h1'), 'Ready, set, meow!');
  assert.equal(d.querySelectorAll('.panel h1 canvas').length, 3);
  assert.ok(d.querySelector('.pixel-select-preview canvas'));
  assert.ok(calls > 0);
  const select = d.querySelector('select');
  select.value = '2';
  select.dispatchEvent(new w.Event('change'));
  assert.equal(d.querySelector('.pixel-select-preview').dataset.value, '2');
  d.querySelector('#button').textContent = 'SOUND AUS';
  d.querySelector('.clock>span').textContent = '02:29';
  d.querySelector('.toast').textContent = 'Los geht’s!';
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(label('#button'), 'SOUND AUS');
  assert.equal(label('.clock>span'), '02:29');
  assert.equal(label('.toast'), 'Los geht’s!');
  const before = d.querySelectorAll('canvas').length;
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(d.querySelectorAll('canvas').length, before);
  assert.equal(d.querySelectorAll('.pixel-label .pixel-label').length, 0);
  // The smallest text step is a variable: two CSS pixels on large screens, whole device pixels on phones. No label is pinned to one pixel.
  {
    const css = fs.readFileSync(path.join(__dirname, '../src/index.template.html'), 'utf8');
    assert.equal(/--px:\s*1px/.test(css), false);
    assert.match(css, /:root\{--u:2px/);
    assert.match(css, /min-resolution:2dppx\)\{:root\{--u:1\.5px\}/);
  }
  console.log(
    'PASS pixel UI: labels, glyphs, wrapping, changing timer/labels, native select overlay, no recursive mutation.',
  );
  w.close();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

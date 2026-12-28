// Winner card: decision rules, storage, limits and the card view. Real share.js, fake canvas and images.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const texts = [],
  sizes = [];
let copied = null,
  blobs = 0;
const dom = new JSDOM('<div id="overlay" hidden><div id="panel"></div></div>', {
    runScripts: 'outside-only',
    url: 'https://meow.example.test/',
    beforeParse(w) {
      w.Image = class {
        set src(s) {
          queueMicrotask(() => this.onload?.());
        }
        get width() {
          return 96;
        }
        get height() {
          return 96;
        }
      };
      w.HTMLCanvasElement.prototype.getContext = function () {
        const c = this;
        return {
          drawImage() {},
          fillRect() {},
          fillText(t) {
            texts.push(t);
            sizes.push([c.width, c.height]);
          },
          measureText: (t) => ({ width: t.length * 10 }),
          imageSmoothingEnabled: false,
          fillStyle: '',
          font: '',
          textAlign: '',
          textBaseline: '',
        };
      };
      w.HTMLCanvasElement.prototype.toBlob = function (cb) {
        blobs++;
        cb(new w.Blob(['png'], { type: 'image/png' }));
      };
      Object.defineProperty(w.navigator, 'clipboard', {
        value: {
          writeText: (t) => {
            copied = t;
            return Promise.resolve();
          },
        },
      });
    },
  }),
  w = dom.window,
  d = w.document;
const frames = JSON.stringify(
  Object.fromEntries(
    ['koi-sakura', 'living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop'].map((id) => [
      id,
      'data:image/png;base64,AA==',
    ]),
  ),
);
Object.defineProperty(w.navigator, 'language', { value: 'de-DE', configurable: true }); // share.js is the real module; settings and game are replaced by the stand-ins below.
w.eval(`const $=id=>document.getElementById(id);let state='ended',frameCache=null;const settings={look:'grid'},cats=Array.from({length:4},()=>[{width:32,height:32}]);const imgs={cats:{}};window.ASSETS={site:'https://meow.example.test',share:{logo:'data:image/png;base64,AA==',frames:${frames}}};function catRect(){return [0,0,1,1]}function sprite(){return {width:20,height:24}}
const standIn={settings,cats,sprite,imgs,catRect,setState:v=>state=v,get frameCache(){return frameCache},get state(){return state}};
window.require=()=>standIn;window.setState=s=>{state=s};window.getState=()=>state;`);
w.eval(
  require('./bundle.cjs').bundle('src/share.ts', {
    external: ['./settings.ts', './game.ts', './draw.ts', './sprites.ts'],
  }),
);
// Values created inside the page belong to another realm; compare their plain content.
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const S = w.meowShare,
  KEY = 'meow-mayhem.share.v1',
  HOUR = 3600000;
let now = 1e12;
S.clock = () => now;
const cat = (i, hp, human = true) => ({ i, team: i, hp, human, alive: hp > 0 });
const round = (o = {}) => ({
  mode: 'solo',
  online: false,
  world: 'koi-sakura',
  difficulty: 'normal',
  players: [cat(0, 2), cat(1, 0, false)],
  winningTeam: 0,
  text: 'Cleo gewinnt!',
  local: [0],
  ...o,
});
const fresh = (store) => {
  w.localStorage.clear();
  if (store) w.localStorage.setItem(KEY, typeof store === 'string' ? store : JSON.stringify(store));
  S.debug.newSession();
};
const known = { wins: 5, streak: 0, arenas: ['koi-sakura'], lastShown: 0, optOut: false };
// No card without a human win on this device; the streak ends.
fresh({ ...known, streak: 2 });
assert.equal(S.record(round({ winningTeam: 1 })), null);
assert.equal(S.debug.memory().streak, 0);
same(S.markup(), { teaser: '', button: '' });
fresh(known);
assert.equal(S.record(round({ winningTeam: null })), null);
assert.equal(S.available, false);
fresh(known);
assert.equal(S.record(round({ online: true, local: [1] })), null, 'online: someone else won');
// Each occasion on its own, then the order when several apply.
fresh();
let r = S.record(round());
assert.equal(r.occasion, 'first-win');
assert.equal(r.highlight, true);
same(S.debug.memory().arenas, ['koi-sakura']);
assert.match(S.markup().teaser, /Erster Sieg!/);
assert.equal(S.markup().button, '');
fresh(known);
assert.equal(S.record(round({ players: [cat(0, 3), cat(1, 0, false)] })).occasion, 'flawless');
fresh(known);
assert.equal(S.record(round({ players: [cat(0, 1), cat(1, 0, false)] })).occasion, 'last-heart');
fresh(known);
assert.equal(S.record(round({ difficulty: 'hard' })).occasion, 'wild');
fresh(known);
assert.equal(
  S.record(round({ difficulty: 'hard', players: [cat(0, 2), cat(1, 0)], local: [0] })).occasion,
  null,
  'wild needs a CPU',
);
fresh(known);
assert.equal(
  S.record(round({ online: true, players: [cat(0, 2), cat(1, 0), cat(2, 0), cat(3, 0)] })).occasion,
  'full-house',
);
fresh(known);
assert.equal(S.record(round({ world: 'vet-clinic' })).occasion, 'new-arena');
same(S.debug.memory().arenas, ['koi-sakura', 'vet-clinic']);
fresh(known);
r = S.record(round());
assert.equal(r.occasion, null);
assert.equal(r.highlight, false);
assert.match(S.markup().button, /Teilen/);
assert.equal(S.markup().teaser, '');
for (const n of [3, 5, 10]) {
  fresh({ ...known, streak: n - 1 });
  assert.equal(
    S.record(round({ players: [cat(0, 3), cat(1, 0, false)], difficulty: 'hard' })).occasion,
    'streak',
    'streak beats flawless and wild',
  );
}
fresh({ ...known, streak: 3 });
assert.equal(
  S.record(round({ players: [cat(0, 3), cat(1, 0, false)], difficulty: 'hard' })).occasion,
  'flawless',
  'flawless beats wild',
);
fresh();
assert.equal(
  S.record(round({ players: [cat(0, 3), cat(1, 0, false)], world: 'vet-clinic' })).occasion,
  'first-win',
  'first win beats everything',
);
// Koop: both cats of the team, flawless only if both are untouched.
fresh(known);
r = S.record(
  round({
    mode: 'coop',
    players: [
      { ...cat(0, 3), team: 0 },
      { ...cat(1, 2), team: 0 },
      { ...cat(2, 0, false), team: 1 },
    ],
    local: [0, 1],
    text: 'Team Rosa gewinnt!',
  }),
);
same(r.cats, [0, 1]);
assert.equal(r.occasion, null);
assert.equal(r.hearts, 3);
assert.equal(r.mode, 'coop');
// Limits: once per session, 24 hours apart, never after opting out. The first win is exempt from the 24 hours.
const flawless = () => S.record(round({ players: [cat(0, 3), cat(1, 0, false)] }));
fresh({ ...known, lastShown: now - 25 * HOUR });
assert.equal(flawless().highlight, true);
assert.equal(S.debug.memory().lastShown, now);
assert.equal(flawless().highlight, false, 'second special round in the same session');
assert.match(S.markup().button, /Teilen/);
S.debug.newSession();
now += HOUR;
assert.equal(flawless().highlight, false, 'reload one hour later');
S.debug.newSession();
now += 24 * HOUR;
assert.equal(flawless().highlight, true, 'next day');
fresh({ ...known, lastShown: now - 25 * HOUR, optOut: true });
assert.equal(flawless().highlight, false);
fresh({ wins: 0, streak: 0, arenas: [], lastShown: now - HOUR, optOut: false });
assert.equal(S.record(round()).highlight, true);
// Broken and blocked storage.
fresh('garbage{');
assert.equal(S.record(round()).occasion, 'first-win');
fresh({ wins: -4, streak: 'x', arenas: ['nope', 'koi-sakura', 'koi-sakura'], lastShown: null, optOut: 'yes' });
same(S.debug.memory(), { wins: 0, streak: 0, arenas: ['koi-sakura'], lastShown: 0, optOut: false });
{
  const get = w.Storage.prototype.getItem,
    set = w.Storage.prototype.setItem;
  w.Storage.prototype.getItem = w.Storage.prototype.setItem = () => {
    throw new w.Error('blocked');
  };
  S.debug.newSession();
  r = S.record(round());
  assert.ok(r && r.cats.length === 1);
  assert.equal(S.record(round()).highlight, false);
  w.Storage.prototype.getItem = get;
  w.Storage.prototype.setItem = set;
}
(async () => {
  const tick = () => new Promise((r) => setTimeout(r, 10));
  let backs = 0;
  fresh();
  S.record(round({ players: [cat(0, 3), cat(1, 0, false)] }));
  d.getElementById('panel').innerHTML = S.markup().teaser;
  S.bind(() => {
    backs++;
  });
  w.setState('playing');
  S.open();
  assert.equal(w.getState(), 'playing', 'only from the result screen');
  w.setState('ended');
  d.getElementById('shareOpen').click();
  assert.equal(w.getState(), 'share');
  assert.equal(d.getElementById('shareSave').disabled, true);
  await tick();
  const preview = () => d.querySelector('#sharePreview canvas');
  same([preview().width, preview().height], [1080, 1350]);
  assert.match(preview().getAttribute('aria-label'), /Erster Sieg! Cleo gewinnt! Koi & Sakura · Solo · 3 Herzen/);
  same(texts.slice(-4), [
    'Erster Sieg!',
    'Cleo gewinnt!',
    'Koi & Sakura · Solo · 3 Herzen',
    '#MeowMayhem · meow.example.test',
  ]);
  assert.equal(d.getElementById('shareSave').disabled, false);
  assert.equal(d.getElementById('shareNative').hidden, true, 'no system share dialog here');
  for (const [id, size] of [
    ['story', [1080, 1920]],
    ['wide', [1200, 630]],
  ]) {
    d.querySelector('[data-format="' + id + '"]').click();
    await tick();
    same([preview().width, preview().height], size);
    assert.equal(d.querySelector('[data-format="' + id + '"]').getAttribute('aria-pressed'), 'true');
  }
  d.getElementById('shareCopy').click();
  await tick();
  assert.equal(copied, 'https://meow.example.test/');
  assert.equal(d.getElementById('shareStatus').textContent, 'Link kopiert.');
  d.getElementById('shareOptOut').click();
  assert.equal(S.debug.memory().optOut, true);
  d.getElementById('shareBack').click();
  assert.equal(w.getState(), 'ended');
  assert.equal(backs, 1);
  S.close();
  assert.equal(backs, 1);
  // A new round removes the offer.
  S.clear();
  same(S.markup(), { teaser: '', button: '' });
  w.setState('ended');
  S.open();
  assert.equal(w.getState(), 'ended');
  // Without an occasion the round's own text is the headline.
  fresh(known);
  S.record(round());
  d.getElementById('panel').innerHTML = S.markup().button;
  S.bind(() => {});
  d.getElementById('shareOpen').click();
  await tick();
  same(texts.slice(-3), ['Cleo gewinnt!', 'Koi & Sakura · Solo · 2 Herzen', '#MeowMayhem · meow.example.test']);
  assert.equal(d.getElementById('shareOptOut'), null);
  assert.ok(blobs >= 4);
  console.log(
    'PASS winner card: every occasion and their order, no offer without a local win, session/24h/opt-out limits, broken and blocked storage, three formats, copy link, back and new round.',
  );
  dom.window.close();
})().catch((e) => {
  console.error(e);
  dom.window.close();
  process.exitCode = 1;
});

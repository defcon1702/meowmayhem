// Dictionary checks: both languages complete, every key used in the code exists, and the pixel font can draw the texts.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = vm.createContext({
  document: {},
  location: { search: '' },
  window: {},
  navigator: { language: 'de-DE' },
  URLSearchParams,
});
const I18N_CODE = require('./bundle.cjs').bundle('src/i18n.ts');
vm.runInContext(I18N_CODE, ctx);
ctx.api = ctx.__ev('({I18N,t,say,setLang,worldName,get LANG(){return LANG}})');
const { I18N, t, say, setLang } = ctx.api,
  de = Object.keys(I18N.de).sort(),
  en = Object.keys(I18N.en).sort();
assert.deepEqual(en, de, 'both languages carry the same keys');
const slots = (s) =>
  [...s.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join();
for (const k of de) {
  assert.equal(slots(I18N.en[k]), slots(I18N.de[k]), 'same placeholders: ' + k);
  assert.ok(I18N.de[k].trim() && I18N.en[k].trim(), 'not empty: ' + k);
}
// Keys written out in the code, plus the ones the rules and the server build from parts.
const sources = [
  'src/game.ts',
  'src/online.ts',
  'src/share.ts',
  'src/music.ts',
  'src/settings-panel.ts',
  'src/menu.ts',
  'src/index.template.html',
]
  .map(read)
  .join('\n');
const used = new Set([...sources.matchAll(/\bt\(\s*'([a-z0-9.\-]+)'\s*[,)]/gi)].map((m) => m[1]));
for (const m of sources.matchAll(/data-i18n(?:-aria|-placeholder)?="([^"]+)"/g)) used.add(m[1]);
for (const m of (
  read('shared/rules.ts') +
  read('server/engine.ts') +
  read('src/game.ts') +
  read('src/online.ts')
).matchAll(/\{\s*k:\s*'([a-z0-9.\-]+)'\s*[,}]/gi))
  used.add(m[1]);
for (const a of ['up', 'left', 'down', 'right', 'bomb', 'laser']) used.add('set.key.' + a);
for (const s of ['audio', 'controls', 'display']) used.add('set.tab.' + s);
for (const s of [
  'music',
  'sound',
  'pads',
  'rumble',
  'shake',
  'look',
  'look.grid',
  'look.classic',
  'device.auto',
  'device.keyboard',
])
  used.add('set.' + s);
for (const s of ['controls', 'extras', 'rules']) used.add('help.tab.' + s);
for (const s of ['cap', 'range', 'fish', 'speed', 'laser', 'kick', 'catnip', 'mega']) {
  used.add('help.extra.' + s);
  if (s !== 'cap') used.add('legend.' + s);
}
for (const s of ['goal', 'time', 'coop', 'dog', 'ghost', 'flap']) used.add('help.rule.' + s);
for (const s of ['flaps', 'ghosts', 'dog']) used.add('rules.' + s);
for (const type of Object.keys(
  vm.runInNewContext(
    read('shared/rules.ts')
      .match(/const DROPS[^=]*=\s*(\{[^}]*\})/)[1]
      .replace(/^/, '(') + ')',
  ),
))
  used.add('pickup.' + type);
for (const m of read('server/rooms.ts').matchAll(/fail\(c,\s*'([a-z_]+)'|error:\s*'([a-z_]+)'/g))
  used.add('err.' + (m[1] || m[2]));
// Every error code the protocol knows has its wording.
{
  const codes = read('server/protocol.ts')
    .match(/export type ErrorCode\s*=([^;]+);/)[1]
    .match(/[a-z_]+/g);
  assert.ok(codes.length >= 9);
  for (const c of codes) used.add('err.' + c);
}
for (const id of ['koi-sakura', 'living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop']) {
  used.add('world.' + id);
  used.add('world.' + id + '.short');
}
assert.ok(used.size > 90, 'key scan found the code');
for (const k of used) assert.ok(Object.hasOwn(I18N.de, k), 'key exists: ' + k);
// Nothing German is left behind in the rules or the server: they only send keys.
for (const f of ['shared/rules.ts', 'shared/worlds.ts', 'server/rooms.ts', 'server/engine.ts'])
  assert.doesNotMatch(
    read(f).replace(/\/\/[^\n]*/g, ''),
    /gewinnt|Raum |Unentschieden|Sitzung|Wollchaos/,
    f + ' sends keys, not sentences',
  );
// Lookup, fallback and switching.
assert.equal(ctx.api.LANG, 'de');
assert.equal(t('win.cat', { name: 'Cleo' }), 'Cleo gewinnt!');
assert.equal(say({ k: 'win.cat', name: 'Suri' }), 'Suri gewinnt!');
assert.equal(say('frei'), 'frei');
assert.equal(t('no.such.key'), 'no.such.key');
setLang('en');
assert.equal(ctx.api.LANG, 'en');
assert.equal(say({ k: 'win.team0' }), 'Team Pink wins!');
assert.equal(ctx.api.worldName('living-room'), 'Living Room');
setLang('fr');
assert.equal(ctx.api.LANG, 'en');
setLang('de');
const detect = (lang, search = '', page = 'de') => {
  const c = vm.createContext({
    document: { documentElement: { lang: page } },
    location: { search },
    window: {},
    navigator: { language: lang },
    URLSearchParams,
  });
  vm.runInContext(I18N_CODE, c);
  return c.__ev('LANG');
};
assert.equal(detect('de-AT'), 'de');
assert.equal(detect('fr-FR'), 'en');
assert.equal(detect('de-DE', '?lang=en'), 'en');
assert.equal(detect('de-DE', '', 'en'), 'en');
assert.equal(detect('en-US', '?lang=de'), 'de');
// The pixel font has a glyph for everything except the ellipsis, which falls back to the web font.
const glyphs = vm.runInNewContext('(' + read('src/pixel-ui.ts').match(/PIXEL_GLYPHS[^=]*=\s*(\{.*?\});/s)[1] + ')');
for (const lang of ['de', 'en'])
  for (const [k, s] of Object.entries(I18N[lang]))
    for (const ch of s.replace(/\{\w+\}/g, ''))
      assert.ok(glyphs[ch] || glyphs[ch.toUpperCase()] || ch === '…', 'glyph for "' + ch + '" in ' + lang + ':' + k);
console.log(
  'PASS i18n: ' +
    de.length +
    ' keys in two languages, ' +
    used.size +
    ' used keys present, placeholders, detection, switching, glyphs.',
);

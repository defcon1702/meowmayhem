// Page modules for a test that runs them without a browser: bundled like the page, with a way in.
// bundle(entry) returns one script. After running it, __ev(code) evaluates code inside the bundle, where every
// module's top-level names are in reach, so a test can read state, call functions and replace them.
// external: modules the test replaces; the script asks require(id) for them, which the test defines.
const { buildSync } = require('esbuild'),
  path = require('node:path'),
  root = path.join(__dirname, '..');
exports.bundle = (entry, { external = [] } = {}) => {
  const out = buildSync({
    entryPoints: [path.join(root, entry)],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    treeShaking: false,
    write: false,
    external,
    logLevel: 'warning',
  }).outputFiles[0].text;
  const end = out.lastIndexOf('})();');
  if (end < 0) throw Error('Unexpected bundle shape');
  return out.slice(0, end) + 'globalThis.__ev=s=>eval(s);\n' + out.slice(end);
};
// Run once through __ev: the rules state (players, bombs, ...) becomes readable and writable by its plain names.
exports.plainState =
  'for(const [name,d] of Object.entries(Object.getOwnPropertyDescriptors(game)))if(d.get)Object.defineProperty(globalThis,name,{configurable:true,get:d.get,set:d.set})';
// The page starts by loading its art, which a test without images cannot do.
exports.withoutArt = (code) => {
  const cut = code.replace(/loadArt\(\)\.catch\(\(e\) => \{[\s\S]*?\n  \}\);/, '');
  if (cut === code) throw Error('loadArt call not found');
  return cut;
};

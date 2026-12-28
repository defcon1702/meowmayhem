import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
// Runtime art is the WebP copy in assets/game (cwebp -q 92 -alpha_q 100 of the PNG originals in assets/concepts).
const data = (p) => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'assets/game', p)).toString('base64');
// package.json is the only place the version is written; the page receives it here.
const version = JSON.parse(read('package.json')).version;
// Absolute address for canonical link and link previews; relative paths do not work there.
const site = (process.env.SITE_URL || 'https://meow.mycatisfat.de').replace(/\/+$/, '');
const favicon =
  'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/web/favicon.png')).toString('base64');
const font =
  'data:font/ttf;base64,' + fs.readFileSync(path.join(root, 'assets/fonts/meow-pixel.ttf')).toString('base64');
const musicFile = ['mp3', 'ogg', 'wav']
  .map((ext) => ({ ext, p: path.join(root, 'assets/audio/arena.' + ext) }))
  .find((f) => fs.existsSync(f.p));
const music = musicFile
  ? 'data:audio/' +
    { mp3: 'mpeg', ogg: 'ogg', wav: 'wav' }[musicFile.ext] +
    ';base64,' +
    fs.readFileSync(musicFile.p).toString('base64')
  : '';
const worldIds = ['living-room', 'vet-clinic', 'midnight-matsuri', 'mochi-workshop'];
const worldMusic = Object.fromEntries(
  worldIds.map((id) => {
    const ext = ['mp3', 'ogg', 'wav'].find((ext) =>
      fs.existsSync(path.join(root, 'assets/audio/worlds', id + '.' + ext)),
    );
    if (!ext) throw Error('Missing arena soundtrack: ' + id);
    return [
      id,
      'data:audio/' +
        { mp3: 'mpeg', ogg: 'ogg', wav: 'wav' }[ext] +
        ';base64,' +
        fs.readFileSync(path.join(root, 'assets/audio/worlds', id + '.' + ext)).toString('base64'),
    ];
  }),
);
const worldImages = {
  'midnight-matsuri': data('midnight-matsuri.webp'),
  'mochi-workshop': data('mochi-workshop.webp'),
};
const png = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, p)).toString('base64');
// Winner card art is tiny, lossless pixel art; it stays PNG.
const shareArt = {
  logo: png('assets/share/logo-meow-mayhem.png'),
  frames: Object.fromEntries(
    ['koi-sakura', ...worldIds].map((id) => [id, png('assets/share/frames/frame-' + id + '.png')]),
  ),
};
// The page exists once per language. Only the head and the no-script note differ; the game itself picks its language at runtime (src/i18n.js).
const PAGES = {
  de: {
    file: 'index.html',
    path: '/',
    locale: 'de_DE',
    localeAlt: 'en_GB',
    ogImage: 'og.jpg',
    platform: 'Webbrowser',
    title: 'Meow Mayhem · Arcade-Spiel mit Katzen für bis zu vier Spieler',
    description:
      'Kostenloses 16-Bit-Arcadespiel im Browser: bis zu vier Katzen, Wollknäuel statt Bomben, fünf Arenen. Solo, lokal zu zweit oder online im privaten Raum.',
    ogTitle: 'Meow Mayhem · Wollknäuel-Chaos für bis zu vier Katzen',
    ogDescription: 'Kostenloses 16-Bit-Arcadespiel im Browser. Fünf Arenen, Solo, Koop, Versus und Online.',
    ogImageAlt:
      'Vier Pixel-Katzen jagen Wollknäuel durch einen Kirschblütengarten, darüber der Schriftzug Meow Mayhem.',
    noscript:
      'Meow Mayhem ist ein Arcade-Spiel für den Browser und braucht JavaScript. Bitte JavaScript aktivieren und die Seite neu laden.',
  },
  en: {
    file: 'en/index.html',
    path: '/en/',
    locale: 'en_GB',
    localeAlt: 'de_DE',
    ogImage: 'og-en.jpg',
    platform: 'Web browser',
    title: 'Meow Mayhem · Arcade game with cats for up to four players',
    description:
      'Free 16-bit arcade game in your browser: up to four cats, yarn balls instead of bombs, five arenas. Solo, two players on one device or online in a private room.',
    ogTitle: 'Meow Mayhem · Yarn ball chaos for up to four cats',
    ogDescription: 'Free 16-bit arcade game in your browser. Five arenas, solo, co-op, versus and online.',
    ogImageAlt: 'Four pixel cats chase yarn balls through a cherry blossom garden, with the Meow Mayhem logo above.',
    noscript:
      'Meow Mayhem is an arcade game for the browser and needs JavaScript. Please enable JavaScript and reload the page.',
  },
};
// The page's scripts are ES modules (entry src/main.js); the shared rules and arenas are TypeScript modules the server imports directly.
// esbuild joins them into the one inline script. Nothing is dropped or renamed, so the page stays readable in the browser's tools.
const bundle = (entry) =>
  buildSync({
    entryPoints: [path.join(root, entry)],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    treeShaking: false,
    write: false,
    logLevel: 'warning',
  })
    .outputFiles[0].text // esbuild marks side-effect-free calls for minifiers; the marker looks like one of this build's placeholders.
    .replaceAll('/* @__PURE__ */ ', '');
const gameJs = bundle('src/main.js');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const base = read('src/index.template.html')
  .replace('__FONT__', font)
  .replace('__CATS__', data('cat-cast-directions-v4.webp'))
  .replace('__CATS32__', data('cat-cast-32.webp'))
  .replace('__DOG__', data('dog-32.webp'))
  .replace('__ITEMS__', data('items-22.webp'))
  .replace('__TILES__', data('garden-atlas-concept.webp'))
  .replace('__GARDEN__', data('koi-sakura.webp'))
  .replace('__MUSIC__', music)
  .replace('__WORLD_MUSIC__', JSON.stringify(worldMusic))
  .replace('__WORLD_IMAGES__', JSON.stringify(worldImages))
  .replace('__SPLASH__', data('splash.webp'))
  .replace('__SHARE_ART__', JSON.stringify(shareArt))
  .replace('__GAME_JS__', () => gameJs)
  .replaceAll('__VERSION__', () => version)
  .replaceAll('__SITE_URL__', () => site)
  .replace('__FAVICON__', () => favicon);
fs.mkdirSync(path.join(root, 'dist/en'), { recursive: true });
let html = '';
for (const [lang, p] of Object.entries(PAGES)) {
  const page = base
    .replaceAll('__LANG__', lang)
    .replaceAll('__PAGE_URL__', site + p.path)
    .replace('__TITLE__', () => attr(p.title))
    .replaceAll('__DESCRIPTION__', () => attr(p.description))
    .replace('__OG_LOCALE__', p.locale)
    .replace('__OG_LOCALE_ALT__', p.localeAlt)
    .replace('__OG_TITLE__', () => attr(p.ogTitle))
    .replace('__OG_DESCRIPTION__', () => attr(p.ogDescription))
    .replaceAll('__OG_IMAGE__', p.ogImage)
    .replace('__OG_IMAGE_ALT__', () => attr(p.ogImageAlt))
    .replace('__PLATFORM__', p.platform)
    .replace('__NOSCRIPT__', () => attr(p.noscript));
  const left = page.match(/__[A-Z_]{3,}__/);
  if (left) throw Error('Unfilled placeholder ' + left[0] + ' in ' + p.file);
  fs.writeFileSync(path.join(root, 'dist', p.file), page);
  if (lang === 'de') html = page;
}
// Compressed copies for the server. Doing it here keeps the server start short; it takes seconds for pages of this size.
await Promise.all(
  Object.values(PAGES).map(async (p) => {
    const out = path.join(root, 'dist', p.file),
      body = fs.readFileSync(out);
    const [br, gz] = await Promise.all([
      promisify(zlib.brotliCompress)(body, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: body.length },
      }),
      promisify(zlib.gzip)(body, { level: 9 }),
    ]);
    fs.writeFileSync(out + '.br', br);
    fs.writeFileSync(out + '.gz', gz);
  }),
);
for (const f of ['favicon.png', 'apple-touch-icon.png', 'og.jpg', 'og-en.jpg'])
  fs.copyFileSync(path.join(root, 'assets/web', f), path.join(root, 'dist', f));
console.log('Build ready:', Math.round(Buffer.byteLength(html) / 1024) + ' KiB');

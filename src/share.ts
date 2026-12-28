// Winner card: decides after a round whether a shareable picture is offered, and draws it.
// Everything stays in the browser. Specification: docs/spec-teilen.md.
import { validWorld, DEFAULT_WORLD, NAMES, WORLD_IDS, W, H } from '../shared/index.ts';
import type { Notice, Player } from '../shared/index.ts';
import { $, $all, $button } from './dom.ts';
import { frameCache } from './draw.ts';
import { state, setState } from './game.ts';
import { say, t, worldName, LANG } from './i18n.ts';
import { settings } from './settings.ts';
import { cats, sprite, imgs, catRect } from './sprites.ts';
type FormatId = 'portrait' | 'story' | 'wide';
interface Format {
  w: number;
  h: number;
  frame: number;
  logo: { scale: number; cx: number; y: number };
  cat: { scale: number; cx: number; cy: number };
  text: {
    cx: number;
    y: number;
    width: number;
    sizes: number[];
    gaps: number[];
    plate: [number, number, number, number] | null;
  };
  footer: { y: number; size: number; cx?: number };
}
// What is remembered between visits.
interface Memory {
  wins: number;
  streak: number;
  arenas: string[];
  lastShown: number;
  optOut: boolean;
}
// A finished round as game.ts and online.ts report it.
export interface ShareRound {
  mode: string;
  online: boolean;
  world: string;
  difficulty?: string;
  players: readonly Pick<Player, 'i' | 'team' | 'hp' | 'human'>[];
  winningTeam: number | null;
  text: Notice | string;
  local: readonly number[];
}
type Occasion = 'first-win' | 'streak' | 'flawless' | 'last-heart' | 'wild' | 'full-house' | 'new-arena';
// What the card of the last won round shows.
export interface ShareCard {
  cats: number[];
  title: Notice | string;
  occasion: Occasion | null;
  highlight: boolean;
  world: string;
  mode: string;
  hearts: number;
}
interface CardArt {
  logo: HTMLImageElement;
  frames: Record<string, HTMLImageElement>;
}
export interface ShareApi {
  clock: () => number;
  record: (round: ShareRound) => ShareCard | null;
  markup: () => { teaser: string; button: string };
  bind: (onBack: () => void) => void;
  open: () => void;
  close: () => void;
  clear: () => void;
  readonly available: boolean;
  debug: { last: () => ShareCard | null; memory: () => Memory; newSession: () => void };
}
// The winner card. Other modules import this; the window keeps a handle for tests.
export const meowShare = (function (): ShareApi {
  const KEY = 'meow-mayhem.share.v1',
    DAY = 24 * 60 * 60 * 1000;
  // Layout per format in output pixels. Pixel art is only ever scaled by whole numbers.
  const FORMATS: Record<FormatId, Format> = {
    portrait: {
      w: 1080,
      h: 1350,
      frame: 4,
      logo: { scale: 4, cx: 540, y: 150 },
      cat: { scale: 4, cx: 540, cy: 700 },
      text: { cx: 540, y: 968, width: 760, sizes: [80, 48, 32], gaps: [96, 70], plate: [128, 950, 824, 250] },
      footer: { y: 1222, size: 32 },
    },
    story: {
      w: 1080,
      h: 1920,
      frame: 4,
      logo: { scale: 4, cx: 540, y: 300 },
      cat: { scale: 5, cx: 540, cy: 930 },
      text: { cx: 540, y: 1278, width: 760, sizes: [80, 48, 32], gaps: [96, 70], plate: [128, 1260, 824, 250] },
      footer: { y: 1560, size: 32 },
    },
    wide: {
      w: 1200,
      h: 630,
      frame: 2,
      logo: { scale: 3, cx: 370, y: 92 },
      cat: { scale: 3, cx: 900, cy: 300 },
      text: { cx: 370, y: 336, width: 520, sizes: [48, 32, 24], gaps: [62, 48], plate: null },
      footer: { y: 522, size: 24, cx: 370 },
    },
  };
  const empty = (): Memory => ({ wins: 0, streak: 0, arenas: [], lastShown: 0, optOut: false });
  let memory = empty(),
    sessionShown = false,
    last: ShareCard | null = null,
    back: (() => void) | null = null,
    art: Promise<CardArt> | null = null,
    format: FormatId = 'portrait',
    blob: Blob | null = null;
  // Everything but the clock is assigned at the end, once the functions exist.
  const api = { clock: () => Date.now() } as ShareApi;
  const esc = (s: unknown) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }) as Record<string, string>)[c],
    );
  // Stored text of unknown shape; every field is checked before it is taken over.
  function normalize(raw: Partial<Record<keyof Memory, unknown>> | null) {
    const s = empty(),
      count = (n: unknown) => (Number.isSafeInteger(n) && (n as number) >= 0 ? (n as number) : 0);
    s.wins = count(raw?.wins);
    s.streak = count(raw?.streak);
    s.lastShown = count(raw?.lastShown);
    s.optOut = raw?.optOut === true;
    if (Array.isArray(raw?.arenas)) s.arenas = [...new Set(raw.arenas.filter(validWorld))];
    return s;
  }
  // Without usable storage the numbers live for this page only.
  // Unreadable content counts as empty; unreachable storage keeps what this page already knows.
  function read() {
    let raw;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch (e) {
      return memory;
    }
    try {
      memory = normalize(JSON.parse(raw || 'null'));
    } catch (e) {
      memory = empty();
    }
    return memory;
  }
  function write(s: Memory) {
    memory = s;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  }
  // Called exactly once per finished round. `local` lists the cats played on this device.
  function record(round: ShareRound) {
    last = null;
    const s = read();
    const winners = round.winningTeam == null ? [] : round.players.filter((p) => p.team === round.winningTeam),
      mine = winners.filter((p) => round.local.includes(p.i));
    if (!mine.length) {
      s.streak = 0;
      write(s);
      return null;
    }
    const first = s.wins === 0,
      fresh = validWorld(round.world) && !s.arenas.includes(round.world);
    s.wins++;
    s.streak++;
    if (fresh) s.arenas.push(round.world);
    const hearts = mine.map((p) => p.hp),
      cpus = round.players.filter((p) => !p.human).length;
    const occasion = first
      ? 'first-win'
      : [3, 5, 10].includes(s.streak)
        ? 'streak'
        : hearts.every((h) => h === 3)
          ? 'flawless'
          : Math.max(...hearts) === 1
            ? 'last-heart'
            : round.difficulty === 'hard' && cpus > 0
              ? 'wild'
              : round.online && round.players.length - cpus === 4
                ? 'full-house'
                : fresh
                  ? 'new-arena'
                  : null;
    const now = api.clock(),
      highlight = !!occasion && !s.optOut && !sessionShown && (occasion === 'first-win' || now - s.lastShown >= DAY);
    if (highlight) {
      s.lastShown = now;
      sessionShown = true;
    }
    write(s);
    last = {
      cats: mine.slice(0, 2).map((p) => p.i),
      title: round.text,
      occasion,
      highlight,
      world: validWorld(round.world) ? round.world : DEFAULT_WORLD,
      mode: round.online ? 'online' : round.mode,
      hearts: Math.max(...hearts),
    };
    return last;
  }
  // The round is stored as keys; wording follows the language at the moment the card is shown.
  const title = () => say(last!.title);
  const headline = () => (last!.occasion ? t('share.' + last!.occasion) : title());
  const facts = () =>
    [
      worldName(last!.world),
      ['solo', 'coop', 'versus', 'online'].includes(last!.mode) ? t('mode.' + last!.mode) : '',
      last!.hearts === 1 ? t('share.heart') : last!.hearts > 1 ? t('share.hearts', { n: last!.hearts }) : '',
    ]
      .filter(Boolean)
      .join(' · ');
  const pageUrl = () => site() + (LANG === 'en' ? '/en/' : '/');
  const site = () => String(ASSETS.site || 'https://meow.mycatisfat.de').replace(/\/+$/, '');
  const host = () => {
    try {
      return new URL(site()).host;
    } catch (e) {
      return 'meow.mycatisfat.de';
    }
  };
  const fileName = () =>
    'meow-mayhem-' + last!.world + '-' + last!.cats.map((i) => NAMES[i].toLowerCase()).join('-') + '.png';
  // Result screen: a quiet button always, a highlighted one when the round was special.
  function markup() {
    if (!last) return { teaser: '', button: '' };
    return last.highlight
      ? {
          teaser:
            '<button class="share-teaser" id="shareOpen">★ ' + esc(headline()) + ' ' + t('share.view') + '</button>',
          button: '',
        }
      : { teaser: '', button: '<button class="btn" id="shareOpen">' + t('share.share') + '</button>' };
  }
  function bind(onBack: () => void) {
    back = onBack;
    const b = $('shareOpen');
    if (b) b.onclick = open;
  }
  function loadArt() {
    const one = (url: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
    art ||= Promise.all([one(ASSETS.share.logo), ...WORLD_IDS.map((id) => one(ASSETS.share.frames[id]))]).then(
      ([logo, ...frames]) => ({ logo, frames: Object.fromEntries(WORLD_IDS.map((id, i) => [id, frames[i]])) }),
    );
    return art;
  }
  // Corners stay, edges are tiled, the centre stays empty: the frame must never be stretched.
  function nineSlice(x: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, scale: number) {
    const t = 32,
      d = t * scale,
      part = (sx: number, sy: number, dx: number, dy: number, pw = t, ph = t) =>
        x.drawImage(img, sx, sy, pw, ph, dx, dy, pw * scale, ph * scale);
    for (let px = d; px < w - d; px += d) {
      const pw = Math.min(t, Math.ceil((w - d - px) / scale));
      part(t, 0, px, 0, pw, t);
      part(t, 2 * t, px, h - d, pw, t);
    }
    for (let py = d; py < h - d; py += d) {
      const ph = Math.min(t, Math.ceil((h - d - py) / scale));
      part(0, t, 0, py, t, ph);
      part(2 * t, t, w - d, py, t, ph);
    }
    part(0, 0, 0, 0);
    part(2 * t, 0, w - d, 0);
    part(0, 2 * t, 0, h - d);
    part(2 * t, 2 * t, w - d, h - d);
  }
  function fitted(x: CanvasRenderingContext2D, text: string, size: number, width: number) {
    while (size > 16) {
      x.font = size + 'px MeowPixel, monospace';
      if (x.measureText(text).width <= width) break;
      size -= 8;
    }
    x.font = size + 'px MeowPixel, monospace';
    return size;
  }
  function draw(id: FormatId, images: CardArt) {
    const f = FORMATS[id],
      c = document.createElement('canvas');
    c.width = f.w;
    c.height = f.h;
    const x = c.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    // The arena exactly as the round left it.
    x.fillStyle = '#21162e';
    x.fillRect(0, 0, f.w, f.h);
    if (frameCache) {
      const s = Math.ceil(Math.max(f.w / W, f.h / H));
      x.drawImage(frameCache, Math.round((f.w - W * s) / 2), Math.round((f.h - H * s) / 2), W * s, H * s);
    }
    x.fillStyle = '#21162e99';
    x.fillRect(0, 0, f.w, f.h);
    x.drawImage(
      images.logo,
      Math.round(f.logo.cx - (images.logo.width * f.logo.scale) / 2),
      f.logo.y,
      images.logo.width * f.logo.scale,
      images.logo.height * f.logo.scale,
    );
    // Cats stand side by side on one line.
    // The grid cats are enlarged by whole pixels to the size of the previous artwork (96 px).
    const grid = settings.look === 'grid',
      sprites = last!.cats.map((i) => (grid ? cats[i][0] : sprite(imgs.cats, catRect(i, 0), 190, 96))),
      k = f.cat.scale * (grid ? 3 : 1),
      gap = 8 * f.cat.scale,
      total = sprites.reduce((a, s) => a + s.width * k, 0) + gap * (sprites.length - 1),
      floor = Math.round(f.cat.cy + (Math.max(...sprites.map((s) => s.height)) * k) / 2);
    let cx = Math.round(f.cat.cx - total / 2);
    for (const s of sprites) {
      x.drawImage(s, cx, floor - s.height * k, s.width * k, s.height * k);
      cx += s.width * k + gap;
    }
    const t = f.text;
    if (t.plate) {
      x.fillStyle = '#150e23cc';
      const [px, py, pw, ph] = t.plate;
      x.fillRect(px, py, pw, ph);
    }
    x.textAlign = 'center';
    x.textBaseline = 'top';
    let y = t.y;
    const lines = [
      [headline(), '#ffce85'],
      [last!.occasion ? title() : '', '#fff0d4'],
      [facts(), '#ef9cae'],
    ];
    lines.forEach(([text, color], i) => {
      if (text) {
        x.fillStyle = color;
        fitted(x, text, t.sizes[i], t.width);
        x.fillText(text, t.cx, y);
      }
      y += t.gaps[i] || 0;
    });
    x.fillStyle = '#fff0d4';
    fitted(x, '#MeowMayhem · ' + host(), f.footer.size, t.width);
    x.fillText('#MeowMayhem · ' + host(), f.footer.cx || f.w / 2, f.footer.y);
    nineSlice(x, images.frames[last!.world], f.w, f.h, f.frame);
    return c;
  }
  const note = (text: string) => {
    const el = $('shareStatus');
    if (el) el.textContent = text;
  };
  function render() {
    $('overlay').hidden = false;
    $('panel').innerHTML =
      '<div class="eyebrow">' +
      t('share.title') +
      '</div><h1>' +
      esc(headline()) +
      '</h1><div id="sharePreview" class="share-preview"></div><div class="rank-tabs">' +
      Object.entries(FORMATS)
        .map(
          ([id, f]) =>
            '<button class="mode ' +
            (id === format ? 'active' : '') +
            '" data-format="' +
            id +
            '" aria-pressed="' +
            (id === format) +
            '">' +
            t('share.format.' + id) +
            '</button>',
        )
        .join('') +
      '</div><div class="result-actions"><button class="btn" id="shareNative" hidden>' +
      t('share.share') +
      '</button><button class="btn" id="shareSave" disabled>' +
      t('share.save') +
      '</button><button class="btn" id="shareCopy">' +
      t('share.copy') +
      '</button></div><p class="share-note" id="shareStatus" role="status">' +
      t('share.note') +
      '</p><button class="btn" id="shareBack">' +
      t('btn.back') +
      '</button>' +
      (last!.highlight && !memory.optOut
        ? '<p class="share-note"><button class="share-optout" id="shareOptOut">' + t('share.optout') + '</button></p>'
        : '');
    $all($('panel'), '[data-format]').forEach(
      (b) =>
        (b.onclick = () => {
          format = b.dataset.format as FormatId;
          render();
        }),
    );
    $('shareBack').onclick = close;
    $('shareSave').onclick = save;
    $('shareNative').onclick = native;
    $('shareCopy').onclick = copy;
    const out = $('shareOptOut');
    if (out)
      out.onclick = () => {
        const s = read();
        s.optOut = true;
        write(s);
        out.parentNode!.textContent = t('share.optout.done');
      };
    blob = null;
    const shown = last,
      chosen = format;
    loadArt()
      .then((images) => {
        if (state !== 'share' || last !== shown || format !== chosen) return;
        const c = draw(chosen, images);
        c.setAttribute('role', 'img');
        c.setAttribute(
          'aria-label',
          t('share.aria', { text: headline() + ' ' + (last!.occasion ? title() + ' ' : '') + facts() }),
        );
        $('sharePreview').replaceChildren(c);
        c.toBlob((b) => {
          if (!b || last !== shown || format !== chosen || state !== 'share') return;
          blob = b;
          $button('shareSave').disabled = false;
          try {
            $('shareNative').hidden = !navigator.canShare?.({ files: [file()] });
          } catch (e) {}
        }, 'image/png');
      })
      .catch(() => note(t('share.failed')));
  }
  const file = () => new File([blob!], fileName(), { type: 'image/png' });
  function save() {
    if (!blob) return;
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    note(t('share.saved'));
  }
  function native() {
    if (!blob) return;
    try {
      Promise.resolve(
        navigator.share({ files: [file()], title: 'Meow Mayhem', text: headline() + ' #MeowMayhem', url: pageUrl() }),
      ).catch(() => {});
    } catch (e) {}
  }
  function copy() {
    const url = pageUrl();
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(url)
        .then(() => note(t('share.copied')))
        .catch(() => note(url));
    else note(url);
  }
  function open() {
    if (!last || state !== 'ended') return;
    setState('share');
    format = 'portrait';
    render();
  }
  function close() {
    if (state !== 'share') return;
    setState('ended');
    blob = null;
    if (back) back();
  }
  function clear() {
    last = null;
    blob = null;
  }
  Object.assign(api, {
    record,
    markup,
    bind,
    open,
    close,
    clear,
    get available() {
      return !!last;
    },
    // For tests: what was decided, and a fresh page session.
    debug: {
      last: () => last && { ...last },
      memory: () => ({ ...read() }),
      newSession: () => {
        sessionShown = false;
        last = null;
      },
    },
  });
  window.meowShare = api;
  return api;
})();

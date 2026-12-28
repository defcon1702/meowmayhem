// The bar above the arena: players, hearts, extras and the clock.
import { meowOnline } from './online.js';
import { $, $all } from './dom.js';
import { t } from './i18n.js';
import { escapeText } from './menu.js';
import { game, options } from './round.js';
import { cats } from './sprites.js';
let hudAt = 0,
  hudMarkup = '';
export function renderHUD(force = false) {
  if (!force && performance.now() - hudAt < 120) return;
  hudAt = performance.now();
  const fmt = (n) => String(n).padStart(2, '0'),
    seconds = Math.ceil(game.remaining),
    clockText = fmt(Math.floor(seconds / 60)) + ':' + fmt(seconds % 60);
  let markup = '';
  for (let i = 0; i < 4; i++) {
    if (i === 2)
      markup += '<div class="clock"><small>' + t('hud.round') + '</small><span>' + clockText + '</span></div>';
    const p = game.players[i];
    if (!p) {
      markup +=
        '<div class="player out"><div class="pface"></div><div class="pinfo"><div class="pname">' +
        t('hud.free') +
        '</div></div></div>';
      continue;
    }
    markup +=
      '<div class="player c' +
      i +
      (p.alive ? '' : ' out') +
      (p.alive && p.curse ? ' cursed' : '') +
      '"><div class="pface"><canvas class="portrait" data-cat="' +
      i +
      '" width="32" height="32"></canvas><span class="ptag' +
      (p.human ? '' : ' cpu') +
      '">' +
      (p.human ? (meowOnline?.active && i === meowOnline.slot ? t('hud.you') : 'P' + (i + 1)) : 'CPU') +
      '</span></div><div class="pinfo"><div class="prow"><div class="pname">' +
      escapeText(p.name) +
      '</div>' +
      (options.mode === 'coop'
        ? '<span class="team-tag">' + t('team.' + (p.team === 0 ? 0 : 1) + '.tag') + '</span>'
        : '') +
      '</div><div class="hearts">' +
      '♥'.repeat(p.hp) +
      '♡'.repeat(3 - p.hp) +
      '</div><div class="pstats"><span>' +
      t('hud.cap') +
      p.cap +
      '</span><span>' +
      t('hud.range') +
      p.range +
      '</span>' +
      (p.laser ? '<span>•' + p.laser + '</span>' : '') +
      (p.kick ? '<span>' + t('hud.kick') + '</span>' : '') +
      (p.mega ? '<span>' + t('hud.mega') + p.mega + '</span>' : '') +
      '</div></div></div>';
  }
  if (markup === hudMarkup && !force) return;
  hudMarkup = markup;
  $('hud').innerHTML = markup;
  $all($('hud'), 'canvas[data-cat]').forEach((el) => {
    const c = /** @type {HTMLCanvasElement} */ (el);
    let x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    let img = cats[+c.dataset.cat][0],
      s = Math.min(32 / img.width, 32 / img.height);
    x.drawImage(
      img,
      Math.floor((32 - img.width * s) / 2),
      Math.floor((32 - img.height * s) / 2),
      Math.round(img.width * s),
      Math.round(img.height * s),
    );
  });
}

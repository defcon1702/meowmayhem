// Screens around the game: splash, main menu, round setup, help and the menu during an online match.
// Also moves the focus with arrow keys, D-pad or stick on every screen, including the online and winner card panels.
import { meowOnline } from './online.ts';
import { meowShare } from './share.ts';
import { DROPS, clamp } from '../shared/index.ts';
import { $, $all, $one, $canvas, $image, $select } from './dom.ts';
import {
  state,
  setState,
  resetBoard,
  setActiveWorld,
  worldPicker,
  bindWorldPicker,
  chooseWorld,
  setMode,
  cpuMin,
  cpuMax,
  modeCounts,
  start,
  pause,
  ready,
  type Mode,
} from './game.ts';
import { t } from './i18n.ts';
import { keys, keyOrder } from './input.ts';
import { rankReturn, openRanking, closeRanking } from './ranking.ts';
import { options, saveRules, actions, type RoundOptions } from './round.ts';
import {
  settingsReturn,
  openSettings,
  capturing,
  cancelCapture,
  renderSettings,
  closeSettings,
} from './settings-panel.ts';
import type { Pad } from './padmap.ts';
import { keyName, settings, KEY_ACTIONS, type KeyAction } from './settings.ts';
import { art, imgs } from './sprites.ts';
export let matchMenu = '',
  helpReturn = 'menu',
  helpTab = 'controls',
  shownScreen = '',
  screenAt = 0,
  focusMemory: Record<string, string> = {};
const FRONT_SCREENS = ['splash', 'menu', 'setup', 'rules', 'online-menu', 'online-lobby'],
  HELP_TABS = ['controls', 'extras', 'rules'];
// Button mashing at the end of a round must not start the next one, so these screens ignore input for a moment.
const INPUT_PAUSE: Record<string, number> = { ended: 900, paused: 350, match: 350 };
export const escapeText = (s: string) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
// An online match keeps running (and keeps setting "state") while its menu is open, so that menu has its own variable.
export function currentScreen() {
  return matchMenu || state;
}
export function isFront() {
  const s = currentScreen();
  if (matchMenu) return false;
  const from = { settings: settingsReturn, help: helpReturn, leaderboard: rankReturn }[s];
  return from ? from === 'menu' : FRONT_SCREENS.includes(s);
}
export function show(html: string) {
  $('overlay').hidden = false;
  $('panel').innerHTML = html;
}
export function tabRow(tabs: readonly string[], active: string, label: string) {
  return (
    '<div class="modes">' +
    tabs
      .map(
        (n) =>
          '<button class="mode ' +
          (n === active ? 'active' : '') +
          '" data-tab="' +
          n +
          '" aria-pressed="' +
          (n === active) +
          '">' +
          t(label + n) +
          '</button>',
      )
      .join('') +
    '</div>'
  );
}

export function showSplash() {
  setState('splash');
  show('<button class="play" id="splashStart">' + t('splash.start') + '</button>');
  $('splashStart').onclick = showMenu;
}
export function showMenu() {
  resetBoard();
  setState('menu');
  matchMenu = '';
  show(
    '<div class="menu-list"><button class="play" id="play">' +
      t('menu.play') +
      '</button><button class="btn" id="onlinePlay">' +
      t('mode.online') +
      '</button><button class="btn" id="leaderboard">' +
      t('rank.title') +
      '</button><button class="btn" id="settings">' +
      t('set.title') +
      '</button><button class="btn" id="help">' +
      t('help.title') +
      '</button></div>',
  );
  $('play').onclick = showSetup;
  $('onlinePlay').onclick = () => meowOnline?.open();
  $('leaderboard').onclick = openRanking;
  $('settings').onclick = openSettings;
  $('help').onclick = openHelp;
}
export function showSetup() {
  resetBoard();
  setState('setup');
  if (options.world !== 'random') setActiveWorld(options.world);
  show(
    '<h1>' +
      t('menu.title') +
      '</h1><div class="modes">' +
      ['solo', 'coop', 'versus']
        .map(
          (m) =>
            '<button class="mode ' +
            (options.mode === m ? 'active' : '') +
            '" data-mode="' +
            m +
            '" aria-pressed="' +
            (options.mode === m) +
            '">' +
            t('mode.' + m) +
            '<small>' +
            t('mode.' + m + '.hint') +
            '</small></button>',
        )
        .join('') +
      '</div>' +
      worldPicker(options.world) +
      '<div class="settings"><label>' +
      t('menu.cpu') +
      '<select id="cpu"></select></label><label>' +
      t('menu.difficulty') +
      '<select id="difficulty">' +
      ['easy', 'normal', 'hard']
        .map((d) => '<option value="' + d + '">' + t('difficulty.' + d) + '</option>')
        .join('') +
      '</select></label></div>' +
      rulesButton('rules', options) +
      '<button id="start" class="play">' +
      t('menu.start') +
      '</button><div class="result-actions"><button class="btn" id="back">' +
      t('btn.back') +
      '</button></div>',
  );
  const panel = $('panel');
  bindWorldPicker(panel, chooseWorld);
  $all(panel, '[data-mode]').forEach((b) => (b.onclick = () => setMode(b.dataset.mode as Mode)));
  const c = $select('cpu');
  for (let i = cpuMin(); i <= cpuMax(); i++) c.add(new Option(String(i), String(i)));
  c.value = String(options.cpu);
  c.onchange = () => {
    options.cpu = +c.value;
    modeCounts[options.mode as Mode] = options.cpu;
  };
  $select('difficulty').value = options.difficulty;
  $('difficulty').onchange = (e) => (options.difficulty = (e.target as HTMLSelectElement).value);
  $('rules').onclick = () => openRules('setup');
  $('start').onclick = start;
  $('back').onclick = showMenu;
}

// Game rules: which pickups crates may drop and which parts of the arena are on. Opened from the round setup, or by the host from the online lobby.
// Locally a change is stored at once; online it goes to the server and the screen is drawn again when the room comes back.
// What the rules screen switches: the round options locally, the room online.
export type Rules = Partial<Pick<RoundOptions, RuleSwitch | 'off'>>;
export let rulesReturn = 'setup',
  rulesFocus = '';
type RuleSwitch = 'flaps' | 'ghosts' | 'dog';
const RULE_SWITCHES: readonly RuleSwitch[] = ['flaps', 'ghosts', 'dog'],
  ruleName = (type: string) => t('legend.' + (type === 'cap' ? 'ball' : type));
function ruleSource(): Rules | null | undefined {
  return rulesReturn === 'online-lobby' ? meowOnline?.rules() : options;
}
// One line that says what is off, for the button that opens the screen and for guests in a room.
export function rulesSummary(r: Rules) {
  const off = [
    ...Object.keys(DROPS)
      .filter((x) => r.off?.includes(x))
      .map(ruleName),
    ...RULE_SWITCHES.filter((n) => r[n] === false).map((n) => t('rules.' + n)),
  ];
  return off.length ? t('rules.offList', { list: off.join(', ') }) : t('rules.all');
}
export function rulesButton(id: string, r: Rules) {
  return (
    '<button class="btn rules-open" id="' +
    id +
    '">' +
    t('rules.title') +
    '<small>' +
    escapeText(rulesSummary(r)) +
    '</small></button>'
  );
}
export function openRules(from: string) {
  rulesReturn = from;
  rulesFocus = '';
  setState('rules');
  renderRules();
}
function closeRules() {
  if (rulesReturn === 'online-lobby' && meowOnline?.rules()) meowOnline.lobby();
  else if (rulesReturn === 'online-lobby') showMenu();
  else showSetup();
}
function changeRules(change: Rules, focus: string) {
  rulesFocus = focus;
  if (rulesReturn === 'online-lobby') meowOnline.config(change);
  else {
    Object.assign(options, change);
    saveRules();
    renderRules(focus);
  }
}
export function renderRules(focus = '') {
  const r = ruleSource();
  if (!r) {
    closeRules();
    return;
  }
  const off = r.off || [],
    types = Object.keys(DROPS);
  show(
    '<h1>' +
      t('rules.title') +
      '</h1><div class="eyebrow">' +
      t('rules.items') +
      '</div><div class="rule-items">' +
      types
        .map((type) => {
          const on = !off.includes(type);
          return (
            '<div class="rule-item' +
            (on ? '' : ' off') +
            '"><img src="' +
            (art[type] as HTMLCanvasElement).toDataURL() +
            '" alt=""><button class="mode ' +
            (on ? 'active' : '') +
            '" data-item="' +
            type +
            '" role="switch" aria-checked="' +
            on +
            '">' +
            ruleName(type) +
            '</button></div>'
          );
        })
        .join('') +
      '</div><div class="eyebrow">' +
      t('rules.arena') +
      '</div><div class="set-body">' +
      RULE_SWITCHES.map((n) => {
        const on = r[n] !== false;
        return (
          '<div class="set-row"><span>' +
          t('rules.' + n) +
          '</span><button class="mode set-toggle ' +
          (on ? 'active' : '') +
          '" data-rule="' +
          n +
          '" role="switch" aria-checked="' +
          on +
          '" aria-label="' +
          t('rules.' + n) +
          '">' +
          t(on ? 'set.on' : 'set.off') +
          '</button></div>'
        );
      }).join('') +
      '</div><p class="hint">' +
      t('rules.hint') +
      '</p><div class="result-actions"><button class="btn" id="rulesReset">' +
      t('rules.reset') +
      '</button></div><button class="play" id="rulesBack">' +
      t('btn.back') +
      '</button>',
  );
  const panel = $('panel');
  $all(panel, '[data-item]').forEach((b) => {
    const type = b.dataset.item!,
      flip = () =>
        changeRules(
          { off: off.includes(type) ? off.filter((x) => x !== type) : [...off, type] },
          '[data-item="' + type + '"]',
        );
    b.onclick = (e) => {
      e.stopPropagation();
      flip();
    };
    b.parentElement!.onclick = flip;
  });
  $all(panel, '[data-rule]').forEach(
    (b) =>
      (b.onclick = () =>
        changeRules(
          { [b.dataset.rule as RuleSwitch]: r[b.dataset.rule as RuleSwitch] === false },
          '[data-rule="' + b.dataset.rule + '"]',
        )),
  );
  $('rulesReset').onclick = () => changeRules({ off: [], flaps: true, ghosts: true, dog: true }, '#rulesReset');
  $('rulesBack').onclick = closeRules;
  if (focus) $one(panel, focus)?.focus();
}
function openHelp() {
  const from = currentScreen();
  if (!['menu', 'paused', 'match'].includes(from)) return;
  helpReturn = from;
  if (from === 'match') showInMatch('help');
  else setState('help');
  renderHelp();
}
function closeHelp() {
  returnTo(helpReturn);
}
export function returnTo(screen: string) {
  if (screen === 'match') {
    matchMenu = 'match';
    renderMatchMenu();
  } else if (screen === 'paused') {
    setState('paused');
    renderPause();
  } else showMenu();
}
function renderHelp() {
  const key = (code: string) => '<span class="key">' + escapeText(keyName(code)) + '</span>',
    keys = (i: number, list: readonly KeyAction[]) =>
      '<span class="help-keys">' + list.map((a) => key(settings.players[i].keys[a])).join('') + '</span>',
    pad = (s: string) =>
      '<span class="help-keys">' +
      s
        .split(' / ')
        .map((k) => '<span class="key">' + k + '</span>')
        .join('') +
      '</span>';
  const row = (name: string, list: readonly KeyAction[], button: string) =>
    '<strong>' + name + '</strong>' + keys(0, list) + keys(1, list) + pad(button);
  const body =
    helpTab === 'controls'
      ? '<div class="help-grid"><span></span><strong>P1</strong><strong>P2</strong><strong>PAD</strong>' +
        row(t('help.move'), KEY_ACTIONS.slice(0, 4), t('help.stick')) +
        row(t('set.key.bomb'), ['bomb'], 'A / B') +
        row(t('set.key.laser'), ['laser'], 'X / Y') +
        '<strong>' +
        t('pause.eyebrow') +
        '</strong><span class="help-keys"><span class="key">ESC</span></span><span class="help-keys"><span class="key">ESC</span></span>' +
        pad('START') +
        '</div><p class="help-text">' +
        t('help.pad') +
        '</p>'
      : helpTab === 'extras'
        ? '<div class="help-list">' +
          [
            ['ball', 'cap'],
            ['range', 'range'],
            ['fish', 'fish'],
            ['speed', 'speed'],
            ['laser', 'laser'],
            ['kick', 'kick'],
            ['catnip', 'catnip'],
            ['mega', 'mega'],
          ]
            .map(
              ([icon, id]) =>
                '<div class="help-item"><img src="' +
                (art[icon] as HTMLCanvasElement).toDataURL() +
                '" alt=""><div><strong>' +
                t('legend.' + icon) +
                '</strong><p class="help-text">' +
                t('help.extra.' + id) +
                '</p></div></div>',
            )
            .join('') +
          '</div>'
        : '<div class="help-list">' +
          ['goal', 'time', 'coop', 'dog', 'ghost', 'flap']
            .map((id) => '<p class="help-text">' + t('help.rule.' + id) + '</p>')
            .join('') +
          '</div>';
  show(
    '<h1>' +
      t('help.title') +
      '</h1>' +
      tabRow(HELP_TABS, helpTab, 'help.tab.') +
      '<div class="help-body">' +
      body +
      '</div><button class="play" id="helpBack">' +
      t('btn.back') +
      '</button>',
  );
  $all($('panel'), '[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        helpTab = b.dataset.tab!;
        renderHelp();
      }),
  );
  $('helpBack').onclick = closeHelp;
}

// Shared by the paused local round and the menu of a running online match.
function pausePanel(
  eyebrow: string,
  title: string,
  text: string,
  resume: () => void,
  leaveLabel: string,
  leave: () => void,
) {
  show(
    '<div class="eyebrow">' +
      eyebrow +
      '</div><h1>' +
      title +
      '</h1><p>' +
      text +
      '</p><button class="play" id="resume">' +
      t('pause.resume') +
      '</button><div class="result-actions"><button class="btn" id="settings">' +
      t('set.title') +
      '</button><button class="btn" id="help">' +
      t('help.title') +
      '</button><button class="btn" id="back">' +
      leaveLabel +
      '</button></div>',
  );
  $('resume').onclick = resume;
  $('settings').onclick = openSettings;
  $('help').onclick = openHelp;
  $('back').onclick = leave;
}
export function renderPause(lost = '') {
  pausePanel(
    t('pause.eyebrow'),
    t('pause.title'),
    lost ? t('pause.padLost', { p: lost }) : t('pause.text'),
    pause,
    t('btn.toMenu'),
    showMenu,
  );
}
function renderMatchMenu(lost = '') {
  pausePanel(
    t('mode.online'),
    t('match.title'),
    lost ? t('pause.padLost', { p: lost }) : t('match.text'),
    closeMatchMenu,
    t('online.leave'),
    () => meowOnline.leave(),
  );
}
export function openMatchMenu(lost = '') {
  matchMenu = 'match';
  keys.clear();
  keyOrder.length = 0;
  meowOnline.neutral();
  renderMatchMenu(lost);
}
export function closeMatchMenu() {
  matchMenu = '';
  $('overlay').hidden = true;
  keys.clear();
  keyOrder.length = 0;
  actions.forEach((a) => (a.bomb = a.laser = false));
}

// One place that reacts to a changed screen: scene for the CSS, focus, and nothing behind an open screen can be reached by Tab.
function focusables() {
  return [...$all($('overlay'), 'button,select,input,a[href]')].filter(
    (e) => !(e as HTMLButtonElement).disabled && e.getBoundingClientRect().width > 0,
  );
}
function focusKey(el: Element) {
  if (el.id) return '#' + el.id;
  const a = [...el.attributes].find((a) => a.name.startsWith('data-') && !a.name.startsWith('data-i18n'));
  return a ? '[' + a.name + '="' + a.value + '"]' : '';
}
function focused() {
  const el = document.activeElement as HTMLElement | null;
  return el && el !== $('panel') && $('overlay').contains(el) ? el : null;
}
// How a screen arrives: the panel pops up after the splash and over a round, slides in from the right going deeper and from the left going back.
// Pure CSS on the panel, started here; it never blocks input and is off with reduced motion. Tabs and redraws of the same screen do not animate.
const SCREEN_DEPTH: Record<string, number | undefined> = {
  menu: 1,
  setup: 2,
  settings: 2,
  help: 2,
  leaderboard: 2,
  'online-menu': 2,
  'online-lobby': 3,
  rules: 4,
};
export function screenEnter(from: string | undefined, to: string) {
  // Before the first screen there is no name to come from, and so no depth.
  const a = SCREEN_DEPTH[from as string],
    b = SCREEN_DEPTH[to];
  return a && b && a !== b ? (b > a ? 'forward' : 'back') : 'pop';
}
function animatePanel(kind: string) {
  const p = $('panel');
  delete p.dataset.enter;
  void p.offsetWidth;
  p.dataset.enter = kind;
}
export function syncScreen() {
  const s = currentScreen(),
    key = s + (isFront() ? '' : '+'),
    open = !$('overlay').hidden,
    changed = key !== shownScreen;
  if (changed) {
    if (open && s !== 'splash') animatePanel(screenEnter(document.body.dataset.screen, s));
    shownScreen = key;
    screenAt = performance.now();
    document.body.dataset.screen = s;
    document.body.dataset.scene = isFront() ? 'front' : 'round';
    $('stage').inert = open;
    if (s === 'playing') focusMemory = {};
    if (!open) (document.activeElement as HTMLElement | null)?.blur?.();
  }
  // New markup replaces the focused button; put the focus back where it was on this screen.
  if (open && (!$('overlay').contains(document.activeElement) || (changed && !focused()))) {
    const sel = focusMemory[s];
    ((sel && $('overlay').querySelector<HTMLElement>(sel)) || $('panel')).focus({ preventScroll: true });
  }
}
function inputPaused() {
  syncScreen();
  return performance.now() - screenAt < (INPUT_PAUSE[currentScreen()] || 0);
}
function primaryButton() {
  return $one($('panel'), '.play:not(:disabled)');
}
function focusOn(el: HTMLElement | null | undefined) {
  document.body.dataset.nav = '1';
  el?.focus({ preventScroll: true });
  el?.scrollIntoView?.({ block: 'nearest' });
}
function adjust(el: HTMLElement, delta: number) {
  if (el.tagName === 'SELECT') {
    const i = clamp((el as HTMLSelectElement).selectedIndex + delta, 0, (el as HTMLSelectElement).options.length - 1);
    if (i === (el as HTMLSelectElement).selectedIndex) return;
    (el as HTMLSelectElement).selectedIndex = i;
  } else {
    const v = clamp(
      +(el as HTMLInputElement).value + delta,
      +(el as HTMLInputElement).min,
      +(el as HTMLInputElement).max,
    );
    if (v === +(el as HTMLInputElement).value) return;
    (el as HTMLInputElement).value = String(v);
    el.dispatchEvent(new Event('input'));
  }
  el.dispatchEvent(new Event('change'));
}
function moveFocus(dir: string) {
  if (inputPaused()) return;
  const el = focused(),
    list = focusables(),
    vertical = dir === 'up' || dir === 'down',
    sign = dir === 'down' || dir === 'right' ? 1 : -1;
  if (!el) {
    focusOn(primaryButton() || list[0]);
    return;
  }
  if (!vertical && (el.tagName === 'SELECT' || (el as HTMLInputElement).type === 'range')) {
    document.body.dataset.nav = '1';
    adjust(el, sign);
    return;
  }
  const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return vertical
        ? { a: r.top, b: r.bottom, c: r.left, d: r.right }
        : { a: r.left, b: r.right, c: r.top, d: r.bottom };
    },
    from = box(el);
  let best: HTMLElement | null = null,
    score = Infinity;
  for (const other of list) {
    if (other === el) continue;
    const r = box(other),
      ahead = ((r.a + r.b - (from.a + from.b)) / 2) * sign;
    if (ahead < 4) continue;
    const gap = Math.max(0, r.c - from.d, from.c - r.d);
    if (!vertical && gap > 0) continue;
    const value = ahead + gap * 2 + Math.abs(r.c + r.d - (from.c + from.d)) * 0.05;
    if (value < score) {
      score = value;
      best = other;
    }
  }
  focusOn(best || el);
}
function activate() {
  if (inputPaused()) return;
  const el = focused();
  if (!el) primaryButton()?.click();
  else if (el.tagName === 'SELECT') {
    const select = el as HTMLSelectElement;
    select.selectedIndex = (select.selectedIndex + 1) % select.options.length;
    el.dispatchEvent(new Event('change'));
  } else if (el.tagName !== 'INPUT') el.click();
}
function goBack() {
  if (inputPaused()) return;
  if (capturing) {
    cancelCapture();
    renderSettings();
    return;
  }
  const s = currentScreen();
  if (s === 'settings') closeSettings();
  else if (s === 'help') closeHelp();
  else if (s === 'leaderboard') closeRanking();
  else if (s === 'share') meowShare.close();
  else if (s === 'setup') showMenu();
  else if (s === 'rules') closeRules();
  else if (s === 'paused') pause();
  else if (s === 'match') closeMatchMenu();
  else if (s === 'online-menu') $('onlineBack')?.click();
}
export function menuKey(e: KeyboardEvent) {
  const el = focused(),
    typing = el?.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range',
    s = currentScreen(),
    stop = () => e.preventDefault();
  if (s === 'splash') {
    if (!e.repeat && e.code !== 'Tab') {
      stop();
      showMenu();
    }
    return;
  }
  if (e.code === 'Escape') {
    stop();
    if (!e.repeat) goBack();
    return;
  }
  if (e.code === 'KeyP' && !typing && (s === 'paused' || s === 'match')) {
    if (!e.repeat) goBack();
    return;
  }
  const dir = (
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as Record<string, string | undefined>
  )[e.code];
  if (dir) {
    if (typing && (dir === 'left' || dir === 'right')) return;
    stop();
    moveFocus(dir);
    return;
  }
  if (e.code === 'Tab') {
    document.body.dataset.nav = '1';
    return;
  }
  if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
    if (e.repeat) {
      if (!typing) stop();
      return;
    }
    // Enter in the room code joins; in the name field it moves on to the main button.
    if (typing) {
      if (e.code !== 'Space') {
        stop();
        if (el.id === 'roomCode') $('joinRoom').click();
        else focusOn(primaryButton());
      }
      return;
    }
    // A focused control handles the key itself.
    if (!el) {
      stop();
      activate();
    }
  }
}
const padHeld: ({ dir: string; next: number } | null)[] = [];
export function padMenu(p: Pad, edge: (n: number) => boolean) {
  const s = currentScreen();
  if (s === 'splash') {
    for (let n = 0; n < 16; n++)
      if (edge(n)) {
        showMenu();
        return;
      }
    return;
  }
  const b = (n: number) => !!p.buttons[n]?.pressed,
    x = p.axes[0] || 0,
    y = p.axes[1] || 0,
    dir = b(12)
      ? 'up'
      : b(13)
        ? 'down'
        : b(14)
          ? 'left'
          : b(15)
            ? 'right'
            : Math.max(Math.abs(x), Math.abs(y)) < 0.6
              ? ''
              : Math.abs(x) > Math.abs(y)
                ? x < 0
                  ? 'left'
                  : 'right'
                : y < 0
                  ? 'up'
                  : 'down',
    now = performance.now(),
    held = padHeld[p.index];
  if (!dir) padHeld[p.index] = null;
  else if (held?.dir !== dir) {
    padHeld[p.index] = { dir, next: now + 380 };
    moveFocus(dir);
  } else if (now >= held.next) {
    held.next = now + 130;
    moveFocus(dir);
  }
  if (edge(0)) activate();
  else if (edge(1)) goBack();
  else if (edge(9) && !inputPaused()) {
    if (s === 'match') closeMatchMenu();
    else if (['menu', 'setup', 'paused', 'ended'].includes(s)) primaryButton()?.click();
  }
}
document.addEventListener?.('focusin', (e) => {
  if ($('overlay').contains(e.target as Node) && e.target !== $('panel'))
    focusMemory[currentScreen()] = focusKey(e.target as Element);
});
document.addEventListener?.('pointerdown', () => {
  delete document.body.dataset.nav;
  delete focusMemory[currentScreen()];
});
// The splash can be left with a click anywhere.
document.addEventListener?.('click', () => {
  if (ready && state === 'splash') showMenu();
});

// Backdrop behind the menus.
export function drawFront() {
  const c = $canvas('frontArt'),
    img = imgs.splash;
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d')!.drawImage(img, 0, 0);
  $image('logo').src = ASSETS.share.logo;
}
// A screen laid over the running online match: 'match', 'help' or 'settings'.
export function showInMatch(screen: string) {
  matchMenu = screen;
}
// The match is in front again; what the overlay shows is up to the caller.
export function leaveMatchMenu() {
  matchMenu = '';
}

// Settings screen, opened from the menu, a paused round or a running online match; "back" returns to where it was opened.
import { sound } from './audio.ts';
import { $, $one } from './dom.ts';
import { setState } from './game.ts';
import { t, setLang, LANG } from './i18n.ts';
import { pads, foreignPads } from './input.ts';
import { PAD_ACTIONS, startLearning, learn, layoutOf, type PadLearner } from './padmap.ts';
import { currentScreen, showInMatch, returnTo, show, tabRow } from './menu.ts';
import {
  settings,
  LEVEL_MAX,
  DEVICES,
  KEY_ACTIONS,
  setLevel,
  saveSettings,
  setDevice,
  setPadLayout,
  keyName,
  resetControls,
  LOOKS,
  bindKey,
  type KeyAction,
} from './settings.ts';
// The two volumes, and the settings that are a plain on or off.
type LevelKind = 'music' | 'sound';
type ToggleName = 'music' | 'rumble' | 'shake' | 'pads';
export let settingsReturn = 'menu',
  settingsTab = 'display',
  capturing: { id: string; player: number; action: KeyAction } | null = null,
  // The gamepad whose layout is being learned, by the number and name the browser gives it.
  padLearning: { index: number; id: string; learner: PadLearner } | null = null,
  settingsNote = '';
const SETTINGS_TABS = ['display', 'audio', 'controls'];
export function openSettings() {
  const from = currentScreen();
  if (!['menu', 'paused', 'match'].includes(from)) return;
  settingsReturn = from;
  settingsNote = '';
  if (from === 'match') showInMatch('settings');
  else setState('settings');
  renderSettings();
}
export function closeSettings() {
  capturing = null;
  padLearning = null;
  returnTo(settingsReturn);
}
function levelRow(kind: LevelKind) {
  const s = settings[kind],
    level = s.on ? s.level : 0,
    name = t('set.' + kind);
  return (
    '<label class="set-row"><span>' +
    name +
    '</span><input type="range" min="0" max="' +
    LEVEL_MAX +
    '" step="1" value="' +
    level +
    '" data-level="' +
    kind +
    '" aria-label="' +
    name +
    '"><span class="set-value" data-value="' +
    kind +
    '">' +
    level * 10 +
    ' %</span></label>'
  );
}
function toggleRow(name: ToggleName, on: boolean) {
  return (
    '<div class="set-row"><span>' +
    t('set.' + name) +
    '</span><button class="mode set-toggle ' +
    (on ? 'active' : '') +
    '" data-toggle="' +
    name +
    '" role="switch" aria-checked="' +
    on +
    '" aria-label="' +
    t('set.' + name) +
    '">' +
    t(on ? 'set.on' : 'set.off') +
    '</button></div>'
  );
}
// One line per gamepad the browser reports in a layout of its own, with the button that starts or stops learning it.
// The name comes from the device, so it is filled in as text after rendering.
function foreignPadRows() {
  return foreignPads()
    .map((p) => {
      const busy = padLearning?.index === p.index,
        label = t(busy ? 'set.pad.cancel' : settings.padLayouts[p.id] ? 'set.pad.relearn' : 'set.pad.learn');
      return (
        '<div class="set-row"><span data-pad-name="' +
        p.index +
        '"></span><button class="mode set-toggle ' +
        (busy ? 'active' : '') +
        '" data-learn="' +
        p.index +
        '">' +
        label +
        '</button></div>'
      );
    })
    .join('');
}
const learnPrompt = (l: PadLearner) =>
  t('set.pad.step', { action: t('set.pad.' + PAD_ACTIONS[l.step]), n: l.step + 1, total: PAD_ACTIONS.length });
// Called every frame while a gamepad is being learned.
export function learnPadTick(connected: Gamepad[]) {
  if (!padLearning) return;
  const { index, id, learner } = padLearning,
    p = connected.find((x) => x.index === index && x.id === id);
  if (!p) {
    padLearning = null;
    settingsNote = t('set.pad.lost');
  } else {
    const result = learn(learner, p, performance.now());
    if (result === 'waiting') return;
    const layout = result === 'done' && layoutOf(learner);
    if (layout) {
      padLearning = null;
      setPadLayout(id, layout);
      settingsNote = t('set.pad.saved');
    } else settingsNote = (result === 'refused' ? t('set.pad.twice') + ' ' : '') + learnPrompt(learner);
  }
  renderSettings('[data-learn="' + index + '"]');
}
// Stops learning a gamepad without keeping anything.
export function cancelPadLearning() {
  padLearning = null;
  settingsNote = '';
}
function controlColumn(i: number) {
  const connected = new Set(pads().map((p) => p.index)),
    p = settings.players[i],
    label = 'P' + (i + 1);
  return (
    '<div class="set-player"><strong>' +
    label +
    '</strong><label><select data-device="' +
    i +
    '" aria-label="' +
    label +
    ' ' +
    t('set.device') +
    '">' +
    DEVICES.map(
      (d) =>
        '<option value="' +
        d +
        '"' +
        (d === p.device ? ' selected' : '') +
        '>' +
        (d.startsWith('pad')
          ? (connected.has(+d[3]) ? '● ' : '○ ') + t('set.device.pad', { n: +d[3] + 1 })
          : t('set.device.' + d)) +
        '</option>',
    ).join('') +
    '</select></label><div class="key-list">' +
    KEY_ACTIONS.map(
      (a) =>
        '<div class="key-row"><span>' +
        t('set.key.' + a) +
        '</span><button class="key-bind" data-key="' +
        i +
        '.' +
        a +
        '"></button></div>',
    ).join('') +
    '</div></div>'
  );
}
export function renderSettings(focus = '') {
  const body =
    settingsTab === 'audio'
      ? levelRow('music') + levelRow('sound')
      : settingsTab === 'controls'
        ? toggleRow('pads', settings.pads) +
          toggleRow('rumble', settings.rumble) +
          '<div class="settings set-players">' +
          controlColumn(0) +
          controlColumn(1) +
          '</div>' +
          foreignPadRows() +
          (foreignPads().some((p) => !settings.padLayouts[p.id])
            ? '<p class="hint" id="padsUnreadable">' + t('set.pads.unreadable') + '</p>'
            : '') +
          '<p class="hint" role="status">' +
          (settingsNote || t('set.keys.hint')) +
          '</p><button class="btn" id="keysReset">' +
          t('set.keys.reset') +
          '</button>'
        : toggleRow('shake', settings.shake) +
          '<div class="set-row"><span>' +
          t('set.look') +
          '</span><button class="mode set-toggle" id="setLook">' +
          t('set.look.' + settings.look) +
          '</button></div><div class="set-row"><span>' +
          t('set.language') +
          '</span><button class="mode set-toggle" id="setLang" aria-label="' +
          t('aria.lang') +
          '">' +
          t('lang.other') +
          '</button></div>';
  const panel = $('panel');
  show(
    '<h1>' +
      t('set.title') +
      '</h1>' +
      tabRow(SETTINGS_TABS, settingsTab, 'set.tab.') +
      '<div class="set-body">' +
      body +
      '</div><button class="play" id="settingsBack">' +
      t('btn.back') +
      '</button>',
  );
  const all = <E extends HTMLElement = HTMLElement>(sel: string, fn: (el: E) => void) =>
      panel.querySelectorAll<E>(sel).forEach(fn),
    again = (sel: string) => {
      capturing = null;
      padLearning = null;
      settingsNote = '';
      renderSettings(sel);
    };
  all(
    '[data-tab]',
    (b) =>
      (b.onclick = () => {
        settingsTab = b.dataset.tab!;
        again('[data-tab="' + settingsTab + '"]');
      }),
  );
  all<HTMLInputElement>('[data-level]', (r) => {
    const kind = r.dataset.level as LevelKind;
    r.oninput = () => {
      setLevel(kind, +r.value);
      panel.querySelector('[data-value="' + kind + '"]')!.textContent = +r.value * 10 + ' %';
    };
    if (kind === 'sound') r.onchange = () => sound('pick');
  });
  all(
    '[data-toggle]',
    (b) =>
      (b.onclick = () => {
        const n = b.dataset.toggle as ToggleName;
        if (n === 'music') settings.music.on = !settings.music.on;
        else settings[n] = !settings[n];
        saveSettings();
        again('[data-toggle="' + n + '"]');
      }),
  );
  all<HTMLSelectElement>(
    '[data-device]',
    (s) =>
      (s.onchange = () => {
        setDevice(+s.dataset.device!, s.value);
        again('[data-device="' + s.dataset.device + '"]');
      }),
  );
  all('[data-key]', (b) => {
    const [i, action] = b.dataset.key!.split('.') as [`${number}`, KeyAction],
      active = capturing?.id === b.dataset.key,
      name = keyName(settings.players[i].keys[action]);
    // Key names can come from storage, so they are only ever set as text.
    b.textContent = active ? t('set.key.press') : name;
    b.classList.toggle('active', active);
    b.setAttribute('aria-label', 'P' + (+i + 1) + ' ' + t('set.key.' + action) + ': ' + b.textContent);
    b.onclick = () => {
      if (active) {
        again('[data-key="' + b.dataset.key + '"]');
        return;
      }
      capturing = { id: b.dataset.key!, player: +i, action };
      settingsNote = t('set.key.pressHint');
      renderSettings('[data-key="' + b.dataset.key + '"]');
    };
  });
  all('[data-pad-name]', (s) => {
    s.textContent =
      foreignPads()
        .find((p) => p.index === +s.dataset.padName!)
        ?.id.slice(0, 40) ?? '';
  });
  all('[data-learn]', (b) => {
    b.onclick = () => {
      const p = foreignPads().find((x) => x.index === +b.dataset.learn!);
      if (padLearning || !p) {
        again('[data-learn="' + b.dataset.learn + '"]');
        return;
      }
      capturing = null;
      padLearning = { index: p.index, id: p.id, learner: startLearning(p) };
      settingsNote = learnPrompt(padLearning.learner);
      renderSettings('[data-learn="' + b.dataset.learn + '"]');
    };
  });
  if ($('keysReset'))
    $('keysReset').onclick = () => {
      resetControls();
      again('#keysReset');
    };
  if ($('setLook'))
    $('setLook').onclick = () => {
      settings.look = LOOKS[(LOOKS.indexOf(settings.look) + 1) % LOOKS.length];
      saveSettings();
      again('#setLook');
    };
  if ($('setLang')) $('setLang').onclick = () => setLang(LANG === 'de' ? 'en' : 'de');
  $('settingsBack').onclick = closeSettings;
  if (focus) $one(panel, focus)?.focus();
}
// The next key press belongs to the binding that is being changed.
export function captureKey(e: KeyboardEvent) {
  e.preventDefault();
  if (e.repeat) return;
  const { id, player, action } = capturing!;
  if (e.code === 'Escape') {
    capturing = null;
    settingsNote = '';
  } else {
    const done = bindKey(player, action, e.code, e.key);
    if (!done) settingsNote = t('set.key.refused');
    else {
      capturing = null;
      settingsNote = done.swapped
        ? t('set.key.swapped', { p: 'P' + (done.swapped.player + 1), action: t('set.key.' + done.swapped.action) })
        : t('set.key.saved');
    }
  }
  renderSettings('[data-key="' + id + '"]');
}
// Stops waiting for a key to assign and drops the hint that goes with it.
export function cancelCapture() {
  capturing = null;
  padLearning = null;
  settingsNote = '';
}

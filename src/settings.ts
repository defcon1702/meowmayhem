// Player settings: volumes, control devices, key bindings, effects. Stored in this browser only.
// No rendering here; the screen lives in src/settings-panel.js.
export const SETTINGS_KEY = 'meow-mayhem.settings.v1',
  LEVEL_MAX = 10,
  LEVEL_DEFAULT = 7,
  PAD_COUNT = 4;
export const KEY_ACTIONS = ['up', 'left', 'down', 'right', 'bomb', 'laser'];
const DEFAULT_KEYS = [
  { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', bomb: 'Space', laser: 'KeyQ' },
  { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight', bomb: 'Enter', laser: 'ShiftRight' },
];
export const DEVICES = ['auto', 'keyboard', ...Array.from({ length: PAD_COUNT }, (_, i) => 'pad' + i)];
// Escape always pauses. Ctrl, Alt and Meta would trigger browser shortcuts (Ctrl+W closes the tab), Tab and F keys belong to the browser.
const bindable = (code) =>
  typeof code === 'string' &&
  /^[A-Za-z][A-Za-z0-9]{0,23}$/.test(code) &&
  !/^(Escape|Tab|CapsLock|Unidentified|ContextMenu|(Control|Alt|Meta|OS)(Left|Right)?|F\d+)$/.test(code);
// Two casts: the cats redrawn for the 32 px grid, and the previous set as a fallback.
export const LOOKS = ['grid', 'classic'];
function defaultSettings() {
  // Motion effects start switched off for people who ask their system for less motion.
  let calm = false;
  try {
    calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}
  return {
    music: { on: true, level: LEVEL_DEFAULT },
    sound: { on: true, level: LEVEL_DEFAULT },
    rumble: !calm,
    shake: !calm,
    pads: true,
    look: LOOKS[0],
    players: DEFAULT_KEYS.map((keys) => ({ device: 'auto', keys: { ...keys } })),
    labels: {},
  };
}
function normalizeSettings(raw) {
  const s = defaultSettings(),
    bool = (v, d) => (typeof v === 'boolean' ? v : d);
  for (const k of ['music', 'sound']) {
    const r = raw?.[k];
    s[k].on = bool(r?.on, s[k].on);
    if (Number.isInteger(r?.level) && r.level >= 1 && r.level <= LEVEL_MAX) s[k].level = r.level;
  }
  for (const k of ['rumble', 'shake', 'pads']) s[k] = bool(raw?.[k], s[k]);
  if (LOOKS.includes(raw?.look)) s.look = raw.look;
  s.players.forEach((p, i) => {
    const d = raw?.players?.[i]?.device;
    if (DEVICES.includes(d)) p.device = d;
  });
  if (s.players[0].device.startsWith('pad') && s.players[0].device === s.players[1].device)
    s.players[1].device = 'auto';
  // Bindings are taken over only as a complete set without duplicates; anything else falls back to the default keys.
  const codes = s.players.flatMap((_, i) => KEY_ACTIONS.map((a) => raw?.players?.[i]?.keys?.[a]));
  if (codes.every(bindable) && new Set(codes).size === codes.length)
    s.players.forEach((p, i) =>
      KEY_ACTIONS.forEach((a, j) => {
        p.keys[a] = codes[i * KEY_ACTIONS.length + j];
      }),
    );
  if (raw?.labels && typeof raw.labels === 'object')
    for (const p of s.players)
      for (const code of Object.values(p.keys)) {
        const l = raw.labels[code];
        if (Object.hasOwn(raw.labels, code) && typeof l === 'string' && Array.from(l).length === 1) s.labels[code] = l;
      }
  return s;
}
export let settings;
try {
  settings = normalizeSettings(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || 'null'));
} catch (e) {
  settings = normalizeSettings(null);
}
const settingsListeners = [];
export function onSettings(fn) {
  settingsListeners.push(fn);
}
export function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {}
  for (const fn of settingsListeners) fn();
}
// Level 7 is the original mix; the curve is quadratic because loudness is not perceived linearly.
export function volume(kind) {
  const s = settings[kind];
  return s.on ? (s.level / LEVEL_DEFAULT) ** 2 : 0;
}
export function setLevel(kind, level) {
  const s = settings[kind];
  s.on = level > 0;
  if (level > 0) s.level = Math.min(LEVEL_MAX, level);
  saveSettings();
}
// Two players never share one gamepad: the other one goes back to automatic.
export function setDevice(player, device) {
  if (!DEVICES.includes(device)) return;
  settings.players[player].device = device;
  const other = settings.players[1 - player];
  if (device.startsWith('pad') && other.device === device) other.device = 'auto';
  saveSettings();
}
function findKey(code) {
  for (let player = 0; player < settings.players.length; player++)
    for (const action of KEY_ACTIONS) if (settings.players[player].keys[action] === code) return { player, action };
  return null;
}
// Which action a pressed key means. A bound Shift key also accepts its twin, unless that one has a job of its own.
export function boundAction(code) {
  return (
    findKey(code) ||
    (code === 'ShiftLeft' ? findKey('ShiftRight') : code === 'ShiftRight' ? findKey('ShiftLeft') : null)
  );
}
// Returns false for keys that cannot be used, otherwise {swapped}: the action that received the previous key, if any.
export function bindKey(player, action, code, label) {
  if (!bindable(code)) return false;
  const keys = settings.players[player].keys,
    old = keys[action],
    taken = findKey(code);
  if (taken) settings.players[taken.player].keys[taken.action] = old;
  keys[action] = code;
  // Remember the printed letter: KeyZ is Y on a German keyboard.
  if (typeof label === 'string' && Array.from(label).length === 1 && label.trim()) {
    const up = label.toUpperCase();
    settings.labels[code] = Array.from(up).length === 1 ? up : label;
  }
  saveSettings();
  return { swapped: taken && !(taken.player === player && taken.action === action) ? taken : null };
}
export function resetControls() {
  const d = defaultSettings();
  settings.players = d.players;
  settings.pads = d.pads;
  settings.labels = {};
  saveSettings();
}
const KEY_NAMES = {
  ArrowUp: '↑',
  ArrowLeft: '←',
  ArrowDown: '↓',
  ArrowRight: '→',
  ShiftLeft: 'SHIFT',
  ShiftRight: 'SHIFT',
  Backspace: 'BACK',
  Delete: 'DEL',
  Insert: 'INS',
  PageUp: 'PG ↑',
  PageDown: 'PG ↓',
  NumpadEnter: 'NUM ENTER',
  NumpadAdd: 'NUM +',
  NumpadSubtract: 'NUM -',
  NumpadMultiply: 'NUM *',
  NumpadDivide: 'NUM /',
  NumpadDecimal: 'NUM .',
};
export function keyName(code) {
  if (findKey('ShiftLeft') && findKey('ShiftRight') && code.startsWith('Shift'))
    return code === 'ShiftLeft' ? 'SHIFT L' : 'SHIFT R';
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  const pad = /^Numpad(\d)$/.exec(code);
  if (pad) return 'NUM ' + pad[1];
  return settings.labels[code] || code.replace(/^(Key|Digit)(?=.$)/, '').toUpperCase();
}

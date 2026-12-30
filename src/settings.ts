// Player settings: volumes, control devices, key bindings, effects. Stored in this browser only.
// No rendering here; the screen lives in src/settings-panel.ts.
import { validLayout, type PadLayout } from './padmap.ts';
export const SETTINGS_KEY = 'meow-mayhem.settings.v1',
  LEVEL_MAX = 10,
  LEVEL_DEFAULT = 7,
  PAD_COUNT = 4,
  PAD_LAYOUTS = 6;
export const KEY_ACTIONS = ['up', 'left', 'down', 'right', 'bomb', 'laser'] as const;
export type KeyAction = (typeof KEY_ACTIONS)[number];
export type KeyMap = Record<KeyAction, string>;
export interface Channel {
  on: boolean;
  level: number;
}
export interface Settings {
  music: Channel;
  sound: Channel;
  rumble: boolean;
  shake: boolean;
  pads: boolean;
  look: string;
  players: { device: string; keys: KeyMap }[];
  // Learned layouts of gamepads the browser does not report in the standard one, by the gamepad's id.
  padLayouts: Record<string, PadLayout>;
  // The letter printed on a bound key, by key code.
  labels: Record<string, string>;
}
export interface KeyBinding {
  player: number;
  action: KeyAction;
}
const DEFAULT_KEYS: KeyMap[] = [
  { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', bomb: 'Space', laser: 'KeyQ' },
  { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight', bomb: 'Enter', laser: 'ShiftRight' },
];
export const DEVICES = ['auto', 'keyboard', ...Array.from({ length: PAD_COUNT }, (_, i) => 'pad' + i)];
// Escape always pauses. Ctrl, Alt and Meta would trigger browser shortcuts (Ctrl+W closes the tab), Tab and F keys belong to the browser.
const bindable = (code: unknown): code is string =>
  typeof code === 'string' &&
  /^[A-Za-z][A-Za-z0-9]{0,23}$/.test(code) &&
  !/^(Escape|Tab|CapsLock|Unidentified|ContextMenu|(Control|Alt|Meta|OS)(Left|Right)?|F\d+)$/.test(code);
// Two casts: the cats redrawn for the 32 px grid, and the previous set as a fallback.
export const LOOKS = ['grid', 'classic'];
function defaultSettings(): Settings {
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
    padLayouts: {},
    labels: {},
  };
}
// raw is whatever JSON was found in storage; every field is tested before it is taken over, so it stays any here.
function normalizeSettings(raw: any): Settings {
  const s = defaultSettings(),
    bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  for (const k of ['music', 'sound'] as const) {
    const r = raw?.[k];
    s[k].on = bool(r?.on, s[k].on);
    if (Number.isInteger(r?.level) && r.level >= 1 && r.level <= LEVEL_MAX) s[k].level = r.level;
  }
  for (const k of ['rumble', 'shake', 'pads'] as const) s[k] = bool(raw?.[k], s[k]);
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
  if (raw?.padLayouts && typeof raw.padLayouts === 'object')
    for (const [id, l] of Object.entries(raw.padLayouts).slice(-PAD_LAYOUTS)) {
      const layout = validLayout(l);
      if (layout && id.length <= 200) s.padLayouts[id] = layout;
    }
  if (raw?.labels && typeof raw.labels === 'object')
    for (const p of s.players)
      for (const code of Object.values(p.keys)) {
        const l = raw.labels[code];
        if (Object.hasOwn(raw.labels, code) && typeof l === 'string' && Array.from(l).length === 1) s.labels[code] = l;
      }
  return s;
}
export let settings: Settings;
try {
  settings = normalizeSettings(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || 'null'));
} catch (e) {
  settings = normalizeSettings(null);
}
const settingsListeners: (() => void)[] = [];
export function onSettings(fn: () => void) {
  settingsListeners.push(fn);
}
export function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {}
  for (const fn of settingsListeners) fn();
}
// Level 7 is the original mix; the curve is quadratic because loudness is not perceived linearly.
export function volume(kind: 'music' | 'sound') {
  const s = settings[kind];
  return s.on ? (s.level / LEVEL_DEFAULT) ** 2 : 0;
}
export function setLevel(kind: 'music' | 'sound', level: number) {
  const s = settings[kind];
  s.on = level > 0;
  if (level > 0) s.level = Math.min(LEVEL_MAX, level);
  saveSettings();
}
// Keeps what was learned for one gamepad; only the most recent few are remembered.
export function setPadLayout(id: string, layout: PadLayout) {
  if (id.length > 200) return;
  delete settings.padLayouts[id];
  settings.padLayouts[id] = layout;
  for (const old of Object.keys(settings.padLayouts).slice(0, -PAD_LAYOUTS)) delete settings.padLayouts[old];
  saveSettings();
}
// Two players never share one gamepad: the other one goes back to automatic.
export function setDevice(player: number, device: string) {
  if (!DEVICES.includes(device)) return;
  settings.players[player].device = device;
  const other = settings.players[1 - player];
  if (device.startsWith('pad') && other.device === device) other.device = 'auto';
  saveSettings();
}
function findKey(code: string): KeyBinding | null {
  for (let player = 0; player < settings.players.length; player++)
    for (const action of KEY_ACTIONS) if (settings.players[player].keys[action] === code) return { player, action };
  return null;
}
// Which action a pressed key means. A bound Shift key also accepts its twin, unless that one has a job of its own.
export function boundAction(code: string) {
  return (
    findKey(code) ||
    (code === 'ShiftLeft' ? findKey('ShiftRight') : code === 'ShiftRight' ? findKey('ShiftLeft') : null)
  );
}
// Returns false for keys that cannot be used, otherwise {swapped}: the action that received the previous key, if any.
export function bindKey(player: number, action: KeyAction, code: string, label?: string) {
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
const KEY_NAMES: Record<string, string> = {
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
export function keyName(code: string) {
  if (findKey('ShiftLeft') && findKey('ShiftRight') && code.startsWith('Shift'))
    return code === 'ShiftLeft' ? 'SHIFT L' : 'SHIFT R';
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  const pad = /^Numpad(\d)$/.exec(code);
  if (pad) return 'NUM ' + pad[1];
  return settings.labels[code] || code.replace(/^(Key|Digit)(?=.$)/, '').toUpperCase();
}

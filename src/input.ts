// Local input: keyboard state, gamepads and which player uses what.
import { meowOnline } from './online.ts';
import { DIRS, type Dir } from '../shared/index.ts';
import { humans, pause } from './game.ts';
import { currentScreen, padMenu } from './menu.ts';
import { actions } from './round.ts';
import { standardView, type Pad } from './padmap.ts';
import { settingsTab, capturing, padLearning, learnPadTick, renderSettings } from './settings-panel.ts';
import { settings, boundAction } from './settings.ts';
export let previousPads: boolean[][] = [],
  padSlots: (number | null)[] = [null, null],
  padUsed = [false, false];
export const keys = new Set<string>(),
  keyOrder: string[] = [];
const connectedPads = () =>
  !settings.pads
    ? []
    : (Array.from(navigator.getGamepads?.() || []).filter(Boolean) as Gamepad[]).filter((p) => p.connected);
// Gamepads the browser reports in the standard layout are read as they are. With any other layout the stick and the
// buttons sit at other numbers (the cat would walk by itself); such a gamepad is read once its layout was learned.
export function pads(): Pad[] {
  return connectedPads().flatMap((p): Pad[] => {
    if (p.mapping === 'standard') return [p];
    const layout = settings.padLayouts[p.id];
    return layout ? [standardView(p, layout)] : [];
  });
}
// Connected, but in a layout of the browser's own: to be learned in the settings.
export function foreignPads(): Gamepad[] {
  return connectedPads().filter((p) => p.mapping !== 'standard');
}
function localPlayers() {
  return meowOnline?.active ? 1 : humans();
}
export function usesKeyboard(i: number) {
  const d = settings.players[i].device;
  return !d.startsWith('pad') || !pads().some((p) => 'pad' + p.index === d);
}
// The gamepad of each local player, or null. A slot stays with its gamepad: when one disconnects, the others keep their player.
export function playerPads(pp: Pad[]) {
  const n = localPlayers(),
    find = (index: number | null) => pp.find((p) => p.index === index) || null,
    claimed = new Set<number | null>(),
    device = (i: number): string => settings.players[i].device,
    auto: number[] = [];
  for (let i = 0; i < n; i++) {
    if (device(i) === 'auto') auto.push(i);
    else {
      padSlots[i] = device(i) === 'keyboard' ? null : +device(i)[3];
      if (padSlots[i] !== null) claimed.add(padSlots[i]);
    }
  }
  const open = auto.filter((i) => {
    if (padSlots[i] === null || claimed.has(padSlots[i]) || !find(padSlots[i])) return true;
    claimed.add(padSlots[i]);
    return false;
  });
  for (const i of open) {
    const free = pp.find((p) => !claimed.has(p.index));
    if (free) {
      padSlots[i] = free.index;
      claimed.add(free.index);
    } else if (claimed.has(padSlots[i])) padSlots[i] = null;
  }
  return Array.from({ length: n }, (_, i) => (padSlots[i] === null ? null : find(padSlots[i])));
}
let padList = '';
export function gamepads() {
  // While a gamepad is being learned, nothing it does reaches the menus or the cats.
  if (padLearning) {
    learnPadTick(foreignPads());
    return [];
  }
  const pp = pads();
  const list = pp.map((p) => p.index).join() + '/' + foreignPads().length;
  if (list !== padList) {
    padList = list;
    if (currentScreen() === 'settings' && settingsTab === 'controls' && !capturing) renderSettings();
  }
  const out: (Dir | null)[] = [],
    own = playerPads(pp),
    pressed = (p: Pad, n: number) => !!p.buttons[n]?.pressed,
    edgeOf = (p: Pad) => {
      const old = previousPads[p.index] || [];
      return (n: number) => pressed(p, n) && !old[n];
    };
  const before = currentScreen();
  if (before === 'playing') {
    own.forEach((p, i) => {
      if (!p) {
        if (padUsed[i]) {
          padUsed[i] = false;
          pause('P' + (i + 1));
        }
        out[i] = null;
        return;
      }
      const b = (n: number) => pressed(p, n),
        edge = edgeOf(p);
      let x = p.axes[0] || 0,
        y = p.axes[1] || 0;
      if (b(14)) x = -1;
      if (b(15)) x = 1;
      if (b(12)) y = -1;
      if (b(13)) y = 1;
      let d: Dir | null = null;
      if (Math.max(Math.abs(x), Math.abs(y)) > 0.25)
        d = Math.abs(x) > Math.abs(y) ? (x < 0 ? DIRS[1] : DIRS[3]) : y < 0 ? DIRS[2] : DIRS[0];
      if (d || p.buttons.some((z) => z.pressed)) padUsed[i] = true;
      if (edge(0) || edge(1)) actions[i].bomb = true;
      if (edge(2) || edge(3)) actions[i].laser = true;
      out[i] = d;
    });
    if (pp.some((p) => edgeOf(p)(9))) pause();
  } else
    for (const p of pp) {
      padMenu(p, edgeOf(p));
      if (currentScreen() !== before) break;
    }
  for (const p of pp) previousPads[p.index] = p.buttons.map((z) => z.pressed);
  return out;
}
const KEY_DIRS = ['down', 'left', 'up', 'right'];
export function keyboard(i: number): Dir | null {
  if (!usesKeyboard(i)) return null;
  for (let k = keyOrder.length - 1; k >= 0; k--) {
    const b = boundAction(keyOrder[k]);
    if (b?.player === i && KEY_DIRS.includes(b.action)) return DIRS[KEY_DIRS.indexOf(b.action)];
  }
  return null;
}

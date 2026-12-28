// The one game this page plays. Its state lives inside createGame (shared/rules.ts) and is reached as game.players, game.bombs and so on.
// What a round is played with, and what each local player has pressed since the last step. Both are handed to the rules.
import { DEFAULT_WORLD, createGame, DROPS } from '../shared/index.ts';
import type { Action, Host, Options } from '../shared/index.ts';
// The rules read mode, difficulty and the switches; cpu, world and flaps are for the page, which sets up the round.
export interface RoundOptions extends Options {
  cpu: number;
  world: string;
  ghosts: boolean;
  off: string[];
  flaps: boolean;
  dog: boolean;
}
// The part of the options that is remembered between visits, as found in storage: any field may be missing or wrong.
type StoredRules = { [K in 'off' | 'flaps' | 'dog' | 'ghosts']?: unknown };
export const options: RoundOptions = {
  mode: 'coop',
  cpu: 2,
  difficulty: 'normal',
  world: DEFAULT_WORLD,
  ghosts: true,
  off: [],
  flaps: true,
  dog: true,
};
export const actions: Action[] = [
  { bomb: false, laser: false },
  { bomb: false, laser: false },
];
// Sound, particles and wording are the page's business. game.js fills these in when it loads; the rules call them only while a round runs.
export const hooks = {} as Host;
export const game = createGame(
  {
    sound: (kind, level) => hooks.sound(kind, level),
    rumble: (b) => hooks.rumble(b),
    puff: (x, y, color, n) => hooks.puff(x, y, color, n),
    toast: (msg, seconds) => hooks.toast(msg, seconds),
    finish: (msg, team) => hooks.finish(msg, team),
    keyboard: (i) => hooks.keyboard(i),
  },
  options,
  actions,
);
export const {
  flapExit,
  flapOpen,
  useFlap,
  makeBoard,
  free,
  pass,
  prunePass,
  place,
  castLaser,
  blastCells,
  dangerMap,
  search,
  catnipAt,
  cpu,
  glide,
  movement,
  drop,
  stepParticles,
  explode,
  hit,
  pickup,
  rollFree,
  rollStep,
  rollExit,
  nudge,
  kick,
  rollLane,
  updateRolling,
  dogCan,
  dogGo,
  updateDog,
  throwFur,
  cpuGhost,
  updateGhosts,
  spreadCurse,
  update,
} = game;
// Game rules (which pickups drop, cat flaps, ghosts, dog) are remembered between visits. Whatever is stored is rebuilt from known names only.
const RULES_KEY = 'meow-mayhem.rules.v1';
function normalizeRules(r: StoredRules | null) {
  r = r && typeof r === 'object' ? r : {};
  return {
    off: Object.keys(DROPS).filter((t) => Array.isArray(r.off) && r.off.includes(t)),
    flaps: r.flaps !== false,
    dog: r.dog !== false,
    ghosts: r.ghosts !== false,
  };
}
export function saveRules() {
  try {
    window.localStorage.setItem(RULES_KEY, JSON.stringify(normalizeRules(options)));
  } catch (e) {}
}
try {
  Object.assign(options, normalizeRules(JSON.parse(window.localStorage.getItem(RULES_KEY) || 'null')));
} catch (e) {}

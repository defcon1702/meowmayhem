// One round as the server plays it: the shared rules plus what the browser would otherwise do itself
// (collect sounds, puffs and messages as events, keep the result).
import {
  createGame,
  createPlayer,
  DIRS,
  STEP,
  ITEM_TYPES,
  DEFAULT_WORLD,
  resolveWorld,
  worldFlaps,
} from '../shared/index.ts';
import type { Notice } from '../shared/index.ts';
import type { Difficulty, GameEvent, GameState, Input, RoundRules, Snapshot } from './protocol.ts';
export { WORLD_IDS, validWorld, resolveWorld, worldFlaps, DEFAULT_WORLD, ITEM_TYPES } from '../shared/index.ts';

export interface Engine {
  input(slot: number, input: Input): void;
  stop(slot: number): void;
  forfeit(slot: number): void;
  step(): void;
  snapshot(): Snapshot;
  drainEvents(): GameEvent[];
  readonly state: GameState;
}

export function createEngine(
  humanCount: number,
  total = 4,
  difficulty: Difficulty = 'normal',
  world: string = DEFAULT_WORLD,
  names: readonly string[] = [],
  ghosts = true,
  rules: RoundRules = {},
): Engine {
  world = resolveWorld(world);
  const off = rules.off;
  const options = {
    mode: 'versus',
    difficulty,
    cpu: total - humanCount,
    ghosts: ghosts !== false,
    off: ITEM_TYPES.filter((t) => Array.isArray(off) && off.includes(t)),
    dog: rules.dog !== false,
  };
  let state: GameState = 'playing',
    winner: Notice | '' = '',
    winningTeam: number | null = null,
    events: GameEvent[] = [];
  const actions = Array.from({ length: 4 }, () => ({ bomb: false, laser: false }));
  const sound = (kind: string, level = 1): void => {
    events.push({ type: 'sound', kind, level });
  };
  const game = createGame(
    {
      sound,
      keyboard: () => null,
      rumble: (b) => {
        events.push({ type: 'rumble', x: b.x, y: b.y, range: b.range });
      },
      puff: (x, y, color, n = 8) => {
        events.push({ type: 'puff', x, y, color, n });
      },
      // Messages leave the server as keys with values ({k:'win.cat',name:'Cleo'}); the browser picks the language.
      toast: (msg, seconds = 1.8) => {
        events.push({ type: 'toast', msg, seconds });
      },
      finish(msg, team) {
        if (state !== 'playing') return;
        state = 'ended';
        winner = msg;
        winningTeam = team ?? null;
        sound('win');
      },
    },
    options,
    actions,
  );
  game.flaps = rules.flaps === false ? [] : worldFlaps(world);
  game.players = Array.from({ length: total }, (_, i) => createPlayer(i, i < humanCount, i));
  game.players.forEach((p, i) => {
    const name = names[i];
    if (name) p.name = name;
  });
  game.makeBoard();
  const inputs: Input[] = Array.from({ length: humanCount }, () => ({ dir: null, bomb: false, laser: false }));
  const stop = (i: number): void => {
    const a = inputs[i];
    if (a) Object.assign(a, { dir: null, bomb: false, laser: false });
  };
  return {
    input(i, input) {
      const a = inputs[i];
      if (state !== 'playing' || i < 0 || !a) return;
      a.dir = Number.isInteger(input.dir) && input.dir !== null && input.dir >= 0 && input.dir < 4 ? input.dir : null;
      a.bomb ||= input.bomb === true;
      a.laser ||= input.laser === true;
    },
    stop,
    forfeit(i) {
      const p = game.players[i];
      if (p?.human && state === 'playing') {
        p.alive = false;
        p.hp = 0;
        p.ghost = null;
        stop(i);
      }
    },
    step() {
      if (state !== 'playing') return;
      const dirs = inputs.map((a, i) => {
        const action = actions[i];
        if (action) {
          action.bomb = a.bomb;
          action.laser = a.laser;
        }
        a.bomb = a.laser = false;
        return a.dir === null ? null : DIRS[a.dir];
      });
      game.update(STEP, dirs);
    },
    snapshot() {
      return {
        world,
        state,
        winner,
        winningTeam,
        sim: game.sim,
        remaining: game.remaining,
        players: game.players.map(
          ({
            i,
            name,
            human,
            team,
            x,
            y,
            tx,
            ty,
            progress,
            dir,
            hp,
            alive,
            inv,
            stun,
            stunFree,
            ghost,
            cap,
            range,
            speed,
            laser,
            kick,
            mega,
            flap,
            curse,
            curseT,
            walk,
            moving,
          }) => ({
            i,
            name,
            human,
            team,
            x,
            y,
            tx,
            ty,
            progress,
            dir,
            hp,
            alive,
            inv,
            stun,
            stunFree,
            ghost,
            cap,
            range,
            speed,
            laser,
            kick,
            mega,
            flap,
            curse,
            curseT,
            walk,
            moving,
          }),
        ),
        board: game.board,
        bombs: game.bombs,
        flames: game.flames,
        items: game.items,
        furballs: game.furballs,
        laser: game.laser,
        dog: game.dog,
      };
    },
    drainEvents() {
      const out = events;
      events = [];
      return out;
    },
    get state() {
      return state;
    },
  };
}

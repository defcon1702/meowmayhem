// Canonical arena identifiers shared by browser and server.
// flaps: an arena may carry one pair of cat flaps, two tiles [x,y] that lead to each other. They lie on open crossings off the outer ring.
export interface World {
  name: string;
  short: string;
  color: string;
  accent: string;
  flaps?: readonly [number, number][];
}
export const WORLDS: Record<string, World> = {
  'koi-sakura': { name: 'Koi & Sakura', short: 'Garten', color: '#91ad50', accent: '#f7a9c5' },
  'living-room': {
    name: 'Wohnzimmer',
    short: 'Wohnzimmer',
    color: '#c89563',
    accent: '#eaa3a0',
    flaps: [
      [2, 4],
      [10, 4],
    ],
  },
  'vet-clinic': {
    name: 'Tierarzt',
    short: 'Tierarzt',
    color: '#90cdd1',
    accent: '#eaf4e5',
    flaps: [
      [6, 2],
      [6, 6],
    ],
  },
  'midnight-matsuri': { name: 'Midnight Matsuri', short: 'Matsuri', color: '#417d91', accent: '#f8c46b' },
  'mochi-workshop': {
    name: 'Mochi Workshop',
    short: 'Mochi',
    color: '#9cceb4',
    accent: '#f0b3ad',
    flaps: [
      [4, 2],
      [8, 6],
    ],
  },
};
export const WORLD_IDS: readonly string[] = Object.keys(WORLDS);
export const DEFAULT_WORLD: string = WORLD_IDS[0]!;
export function worldFlaps(id: string): { x: number; y: number }[] {
  return (WORLDS[id]?.flaps || []).map(([x, y]) => ({ x, y }));
}
export function validWorld(id: unknown): id is string {
  return typeof id === 'string' && Object.hasOwn(WORLDS, id);
}
export function resolveWorld(id: unknown, previous: string | null = null): string {
  if (validWorld(id)) return id;
  if (id === 'random') {
    const pool = WORLD_IDS.filter((w) => w !== previous);
    return pool[Math.floor(Math.random() * pool.length)]!;
  }
  return DEFAULT_WORLD;
}

// Gamepads the browser reports in a layout of its own (no standard mapping): the player shows the game once which
// stick, pad or button means what, and from then on the game reads that gamepad as if it were a standard one.
// No DOM and no settings in here, only the layout, the reading and the learning.
export const PAD_ACTIONS = ['up', 'down', 'left', 'right', 'bomb', 'laser', 'back', 'pause'] as const;
export type PadAction = (typeof PAD_ACTIONS)[number];
// Where an action is read from: button b, or axis a when it sits at about v.
export type PadSource = { b: number } | { a: number; v: number };
export interface PadLayout {
  // Where an axis that is in use sits when nothing is pressed, by axis number.
  rest: Record<string, number>;
  map: Record<PadAction, PadSource>;
}
// What the game reads of a gamepad; a real Gamepad fits, and so does a learned one made to look standard.
export interface Pad {
  index: number;
  id: string;
  axes: readonly number[];
  buttons: readonly { pressed: boolean }[];
  vibrationActuator?: GamepadHapticActuator | null;
  // Firefox's older rumble interface, which the DOM typings no longer carry.
  hapticActuators?: { pulse?(strength: number, duration: number): Promise<unknown> }[];
}
// The numbers of the standard layout that the game reads.
const STANDARD: Record<PadAction, number> = {
  bomb: 0,
  back: 1,
  laser: 2,
  pause: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
const isAxis = (s: PadSource): s is { a: number; v: number } => 'a' in s;
// An axis counts for an action when it is nearer to the learned value than to rest, to zero (where browsers report
// an axis before its first use) and to every other value learned on that axis. That reads a stick, a trigger and a
// direction pad sent as one axis with a value per direction alike.
function held(p: Pad, layout: PadLayout, action: PadAction): boolean {
  const s = layout.map[action];
  if (!isAxis(s)) return !!p.buttons[s.b]?.pressed;
  const x = p.axes[s.a];
  if (typeof x !== 'number') return false;
  const d = Math.abs(x - s.v),
    others = [0, layout.rest[s.a] ?? 0];
  for (const o of PAD_ACTIONS) {
    const other = layout.map[o];
    if (o !== action && isAxis(other) && other.a === s.a) others.push(other.v);
  }
  return others.every((o) => d < Math.abs(x - o));
}
// The gamepad as the standard layout would report it: directions on the pad buttons, the stick at rest.
export function standardView(p: Pad, layout: PadLayout): Pad {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
  for (const a of PAD_ACTIONS) buttons[STANDARD[a]].pressed = held(p, layout, a);
  return {
    index: p.index,
    id: p.id,
    axes: [0, 0],
    buttons,
    vibrationActuator: p.vibrationActuator,
    hapticActuators: p.hapticActuators,
  };
}
const MAX_BUTTON = 63,
  MAX_AXIS = 31;
// A layout from storage is taken over only when every part of it is what it should be; raw is unknown JSON.
export function validLayout(raw: unknown): PadLayout | null {
  const r = raw as { rest?: unknown; map?: Record<string, unknown> } | null;
  if (!r || typeof r !== 'object' || !r.map || typeof r.map !== 'object') return null;
  const index = (v: unknown, max: number): v is number =>
      Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max,
    value = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 16,
    map = {} as Record<PadAction, PadSource>,
    rest: Record<string, number> = {};
  for (const a of PAD_ACTIONS) {
    const s = r.map[a] as { a?: unknown; b?: unknown; v?: unknown } | null;
    if (!s || typeof s !== 'object') return null;
    if (index(s.b, MAX_BUTTON)) map[a] = { b: s.b };
    else if (index(s.a, MAX_AXIS) && value(s.v)) map[a] = { a: s.a, v: s.v };
    else return null;
  }
  if (r.rest && typeof r.rest === 'object')
    for (const [k, v] of Object.entries(r.rest)) if (index(+k, MAX_AXIS) && value(v)) rest[+k] = v;
  return { rest, map };
}
// Learning, one action after the other: wait for something to be pressed or pushed and held still, take it, wait for
// the release (which shows where an axis rests), go on.
const MOVED = 0.35,
  STILL = 0.08,
  HOLD_MS = 180,
  SAME = 0.15;
export interface PadLearner {
  step: number;
  rest: Record<string, number>;
  map: Partial<Record<PadAction, PadSource>>;
  phase: 'press' | 'release';
  axes: number[];
  buttons: boolean[];
  taken: PadSource | null;
  kept: boolean;
  seen: { key: string; v: number; since: number } | null;
}
const snapshot = (p: Pad) => ({ axes: Array.from(p.axes), buttons: p.buttons.map((b) => b.pressed) });
export function startLearning(p: Pad): PadLearner {
  return { step: 0, rest: {}, map: {}, phase: 'press', taken: null, kept: false, seen: null, ...snapshot(p) };
}
const round = (v: number) => Math.round(v * 100) / 100;
// Feed it the gamepad every frame. 'taken': an action was learned, the next one is asked for. 'refused': that input
// already belongs to another action. 'done': all actions are learned, layoutOf() gives the result.
export function learn(l: PadLearner, p: Pad, now: number): 'waiting' | 'taken' | 'refused' | 'done' {
  // Held still for a moment? Otherwise a stick on its way through would be taken at half its travel.
  const steady = (key: string, v: number) => {
    if (l.seen?.key !== key || Math.abs(l.seen.v - v) > STILL) l.seen = { key, v, since: now };
    return now - l.seen.since >= HOLD_MS;
  };
  if (l.phase === 'press') {
    let found: PadSource | null = null;
    const b = p.buttons.findIndex((x, n) => x.pressed && !l.buttons[n]);
    if (b >= 0 && b <= MAX_BUTTON) found = { b };
    else {
      let far = MOVED;
      p.axes.forEach((x, n) => {
        const d = Math.abs(x - (l.axes[n] ?? 0));
        if (d >= far && n <= MAX_AXIS) {
          far = d;
          found = { a: n, v: x };
        }
      });
    }
    if (!found) {
      l.seen = null;
      return 'waiting';
    }
    const f: PadSource = found;
    if (isAxis(f)) {
      if (!steady('a' + f.a, f.v)) return 'waiting';
      f.v = round(f.v);
    }
    const twice = Object.values(l.map).some((o) =>
      isAxis(o) ? isAxis(f) && o.a === f.a && Math.abs(o.v - f.v) < SAME : !isAxis(f) && o.b === f.b,
    );
    l.taken = f;
    l.kept = !twice;
    l.phase = 'release';
    l.seen = null;
    return 'waiting';
  }
  const t = l.taken!;
  if (p.buttons.some((x, n) => x.pressed && !l.buttons[n])) {
    l.seen = null;
    return 'waiting';
  }
  if (isAxis(t)) {
    const x = p.axes[t.a] ?? 0;
    if (Math.abs(x - t.v) < MOVED / 2 || !steady('r' + t.a, x)) return 'waiting';
    if (l.kept) l.rest[t.a] = round(x);
  }
  Object.assign(l, snapshot(p), { phase: 'press', taken: null, seen: null });
  if (!l.kept) return 'refused';
  l.map[PAD_ACTIONS[l.step]] = t;
  l.step++;
  return l.step === PAD_ACTIONS.length ? 'done' : 'taken';
}
export function layoutOf(l: PadLearner): PadLayout | null {
  return validLayout({ rest: l.rest, map: l.map });
}

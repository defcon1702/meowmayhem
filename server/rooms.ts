import { randomBytes } from 'node:crypto';
import { createEngine, validWorld, resolveWorld, DEFAULT_WORLD, ITEM_TYPES } from './engine.ts';
import type { Engine } from './engine.ts';
import { PROTOCOL } from './protocol.ts';
import type {
  Difficulty,
  DirIndex,
  ErrorCode,
  QueuedInput,
  RoomInfo,
  RoomStatus,
  ServerMessage,
  SnapshotMessage,
} from './protocol.ts';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  NAMES = ['Cleo', 'Leo', 'Suri', 'Kiana'];
const MAX_ROOMS = 64,
  MAX_CLIENTS = 256,
  IDLE = 20 * 60 * 1000;
// Guessing room codes: after MAX_MISSES wrong codes within MISS_WINDOW a visitor has to wait. Counted per address, so a new connection does not reset it.
const MAX_MISSES = 8,
  MISS_WINDOW = 60 * 1000,
  MAX_MISS_ENTRIES = 4096;
export const RECONNECT_MS = 30000;
const NAME_MAX = 12;
const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];

// Player names are shown to others: letters, digits, spaces and a little punctuation, at most NAME_MAX characters. Empty means the cat's own name.
export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const s = raw
    .slice(0, 200)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N} ._!?'-]/gu, '')
    .replace(/(\p{M})\p{M}+/gu, '$1')
    .replace(/^[\p{M} ]+/u, '')
    .replace(/ {2,}/g, ' ');
  return Array.from(s).slice(0, NAME_MAX).join('').trim();
}

// One name per slot: chosen, else the cat's. Whoever comes later with the same name gets a number, so results stay unambiguous.
export function slotNames(chosen: readonly string[], total: number): string[] {
  const out: string[] = [],
    taken = new Set<string>(),
    key = (s: string) => s.toLocaleLowerCase('en');
  for (let i = 0; i < total; i++) {
    const base = chosen[i] || NAMES[i] || '';
    let name = base;
    for (let n = 2; taken.has(key(name)); n++) name = base + ' ' + n;
    taken.add(key(name));
    out.push(name);
  }
  return out;
}

// Inputs are consumed one per simulation tick, so the client's prediction replays exactly what the server will do.
// The queue stays short: every waiting input is 1/60 s of added latency for that cat.
export const MAX_QUEUE = 3;

// A connection as the room service sees it. The WebSocket of the real server fits, and so does a plain object in a test.
export interface Conn {
  ip?: string;
  send?(data: string): void;
  close?(code: number, reason: string): void;
}

interface Member<C> {
  id: string;
  name: string;
  token: string;
  socket: C | null;
  room: string | null;
  // When a reservation without a connection runs out.
  deadline: number;
  seq: number;
  applied: number;
  queue: QueuedInput[];
  lastInput: number;
}
interface Room<C> {
  code: string;
  host: string;
  members: Member<C>[];
  // Member id to player slot, fixed at the start of a round.
  slots: Map<string, number>;
  status: RoomStatus;
  engine: Engine | null;
  names: string[];
  total: number;
  difficulty: Difficulty;
  ghosts: boolean;
  off: string[];
  flaps: boolean;
  dog: boolean;
  world: string;
  activeWorld: string | null;
  acks: number[];
  last: number;
}
interface Client<C> {
  id: string;
  member: Member<C> | null;
  rateAt: number;
  count: number;
}
// What arrived over the wire after JSON.parse: an object, nothing more is known.
type Raw = Record<string, unknown>;

export interface RoomServiceOptions<C> {
  now?: () => number;
  send?: (c: C, msg: ServerMessage) => void;
  maxRooms?: number;
}

export function createRoomService<C extends Conn = Conn>({
  now = () => Date.now(),
  send = (c, msg) => c.send?.(JSON.stringify(msg)),
  maxRooms = MAX_ROOMS,
}: RoomServiceOptions<C> = {}) {
  const rooms = new Map<string, Room<C>>(),
    clients = new Map<C, Client<C>>(),
    sessions = new Map<string, Member<C>>();
  const misses = new Map<string, { n: number; at: number }>();
  let frame = 0;

  const missKey = (c: C, u: Client<C>) => c.ip || u.id;
  function blocked(c: C, u: Client<C>, t: number): boolean {
    const k = missKey(c, u),
      m = misses.get(k);
    if (m && t - m.at >= MISS_WINDOW) {
      misses.delete(k);
      return false;
    }
    return !!m && m.n >= MAX_MISSES;
  }
  function miss(c: C, u: Client<C>, t: number): void {
    const k = missKey(c, u),
      m = misses.get(k);
    if (m) {
      m.n++;
      return;
    }
    if (misses.size >= MAX_MISS_ENTRIES) {
      const oldest = misses.keys().next();
      if (!oldest.done) misses.delete(oldest.value);
    }
    misses.set(k, { n: 1, at: t });
  }

  const tell = (c: C | null, msg: ServerMessage): void => {
    if (c)
      try {
        send(c, msg);
      } catch {}
  };
  const fail = (c: C, error: ErrorCode, type: 'error' | 'resume_failed' = 'error'): void => tell(c, { type, error });
  const namesOf = (r: Room<C>): string[] =>
    r.status === 'playing'
      ? r.names
      : slotNames(
          r.members.map((m) => m.name),
          Math.max(r.total, r.members.length),
        );
  const info = (r: Room<C>): RoomInfo => ({
    type: 'room',
    code: r.code,
    status: r.status,
    host: r.host,
    humans: r.members.map((m, i) => ({ id: m.id, slot: r.slots.get(m.id) ?? i, connected: !!m.socket })),
    names: namesOf(r),
    total: r.total,
    difficulty: r.difficulty,
    ghosts: r.ghosts,
    off: r.off,
    flaps: r.flaps,
    dog: r.dog,
    world: r.world,
    activeWorld: r.activeWorld,
  });
  const broadcast = (r: Room<C>, msg: ServerMessage): void => {
    for (const m of r.members) tell(m.socket, msg);
  };
  const publish = (r: Room<C>): void => broadcast(r, info(r));
  function code(): string {
    let s: string;
    do {
      s = Array.from(randomBytes(6), (v) => ALPHABET[v % ALPHABET.length]).join('');
    } while (rooms.has(s));
    return s;
  }

  function member(c: C, u: Client<C>, r: Room<C>, name: unknown): Member<C> {
    const m: Member<C> = {
      id: u.id,
      name: cleanName(name),
      token: randomBytes(24).toString('hex'),
      socket: c,
      room: r.code,
      deadline: 0,
      seq: -1,
      applied: -1,
      queue: [],
      lastInput: now(),
    };
    u.member = m;
    r.members.push(m);
    sessions.set(m.token, m);
    tell(c, { type: 'session', token: m.token, code: r.code, id: m.id, reconnectMs: RECONNECT_MS });
    return m;
  }
  function remove(m: Member<C>): void {
    const r = m.room === null ? undefined : rooms.get(m.room);
    sessions.delete(m.token);
    if (m.socket) {
      const u = clients.get(m.socket);
      if (u?.member === m) u.member = null;
    }
    m.socket = null;
    m.room = null;
    if (!r) return;
    const slot = r.slots.get(m.id);
    if (r.status === 'playing' && slot !== undefined) r.engine?.forfeit(slot);
    r.members = r.members.filter((x) => x !== m);
    r.slots.delete(m.id);
    const first = r.members[0];
    if (!first) {
      rooms.delete(r.code);
      return;
    }
    if (r.host === m.id) r.host = first.id;
    publish(r);
  }
  // A room without any connected member only holds reconnect reservations; it must never block a new room.
  function evictOrphan(): boolean {
    let victim: Room<C> | null = null;
    for (const r of rooms.values())
      if (r.members.every((m) => !m.socket) && (!victim || r.last < victim.last)) victim = r;
    if (!victim) return false;
    for (const m of [...victim.members]) remove(m);
    return true;
  }

  function attach(c: C): boolean {
    if (clients.size >= MAX_CLIENTS) return false;
    const u: Client<C> = { id: randomBytes(8).toString('hex'), member: null, rateAt: now(), count: 0 };
    clients.set(c, u);
    tell(c, { type: 'hello', id: u.id, protocol: PROTOCOL });
    return true;
  }
  function detach(c: C): void {
    const u = clients.get(c),
      m = u?.member;
    clients.delete(c);
    if (!m || m.socket !== c) return;
    m.socket = null;
    m.deadline = now() + RECONNECT_MS;
    const r = m.room === null ? undefined : rooms.get(m.room);
    if (!r) return;
    const slot = r.slots.get(m.id);
    if (r.status === 'playing' && slot !== undefined) r.engine?.stop(slot);
    publish(r);
  }
  const snapshot = (r: Room<C>, engine: Engine): SnapshotMessage => ({
    type: 'snapshot',
    data: engine.snapshot(),
    acks: [...r.acks],
    events: [],
  });

  function resume(c: C, u: Client<C>, msg: Raw): void {
    if (u.member) return fail(c, 'in_room', 'resume_failed');
    if (typeof msg.token !== 'string' || !/^[0-9a-f]{48}$/.test(msg.token))
      return fail(c, 'session_expired', 'resume_failed');
    const m = sessions.get(msg.token),
      r = m && m.room !== null ? rooms.get(m.room) : undefined;
    if (!m || !r || (!m.socket && now() >= m.deadline)) return fail(c, 'session_expired', 'resume_failed');
    // A reconnect replaces a half-open old transport; it cannot issue further inputs.
    if (m.socket) {
      const old = clients.get(m.socket);
      if (old) old.member = null;
      try {
        m.socket.close?.(4001, 'Replaced');
      } catch {}
    }
    m.socket = c;
    m.deadline = 0;
    m.seq = -1;
    m.applied = -1;
    m.queue = [];
    m.lastInput = now();
    u.member = m;
    u.id = m.id;
    r.last = now();
    tell(c, { type: 'session', token: m.token, code: r.code, id: m.id, reconnectMs: RECONNECT_MS });
    tell(c, { type: 'resumed', id: m.id });
    publish(r);
    const slot = r.slots.get(m.id);
    if (r.status !== 'lobby' && slot !== undefined && r.engine && r.activeWorld !== null) {
      r.engine.stop(slot);
      r.acks[slot] = -1;
      tell(c, { type: 'start', slot, code: r.code, world: r.activeWorld, resumed: true });
      tell(c, snapshot(r, r.engine));
    }
  }

  function create(c: C, u: Client<C>, msg: Raw, t: number): void {
    if (u.member) return fail(c, 'in_room');
    if (rooms.size >= maxRooms && !evictOrphan()) return fail(c, 'rooms_full');
    const r: Room<C> = {
      code: code(),
      host: u.id,
      members: [],
      slots: new Map(),
      status: 'lobby',
      engine: null,
      names: [],
      total: 4,
      difficulty: 'normal',
      ghosts: true,
      off: [],
      flaps: true,
      dog: true,
      world: DEFAULT_WORLD,
      activeWorld: null,
      acks: [],
      last: t,
    };
    rooms.set(r.code, r);
    member(c, u, r, msg.name);
    publish(r);
  }
  function join(c: C, u: Client<C>, msg: Raw, t: number): void {
    if (u.member) return fail(c, 'in_room');
    if (blocked(c, u, t)) return fail(c, 'too_many_tries');
    const r = rooms.get(
      String(msg.code || '')
        .trim()
        .toUpperCase(),
    );
    if (!r) {
      miss(c, u, t);
      return fail(c, 'room_unavailable');
    }
    if (r.status === 'playing') return fail(c, 'room_unavailable');
    if (r.members.length >= 4) return fail(c, 'room_full');
    member(c, u, r, msg.name);
    r.total = Math.max(r.total, r.members.length);
    r.status = 'lobby';
    r.slots.clear();
    r.last = t;
    publish(r);
  }
  function config(r: Room<C>, msg: Raw): void {
    const total = Number(msg.total);
    if (Number.isInteger(total) && total >= Math.max(2, r.members.length) && total <= 4) r.total = total;
    const difficulty = DIFFICULTIES.find((d) => d === msg.difficulty);
    if (difficulty) r.difficulty = difficulty;
    if (typeof msg.ghosts === 'boolean') r.ghosts = msg.ghosts;
    if (typeof msg.flaps === 'boolean') r.flaps = msg.flaps;
    if (typeof msg.dog === 'boolean') r.dog = msg.dog;
    // Only known pickup types are kept, each once and in a fixed order.
    const off = msg.off;
    if (Array.isArray(off)) r.off = ITEM_TYPES.filter((type) => off.includes(type));
    if (validWorld(msg.world)) r.world = msg.world;
    else if (msg.world === 'random') r.world = 'random';
    publish(r);
  }
  function start(c: C, r: Room<C>, t: number): void {
    if (r.members.some((m) => !m.socket)) return fail(c, 'wait_players');
    r.total = Math.max(r.total, r.members.length, 2);
    r.slots = new Map(r.members.map((m, i) => [m.id, i]));
    const world = (r.activeWorld = resolveWorld(r.world, r.activeWorld));
    r.names = slotNames(
      r.members.map((m) => m.name),
      r.total,
    );
    const engine = (r.engine = createEngine(r.members.length, r.total, r.difficulty, world, r.names, r.ghosts, {
      off: r.off,
      flaps: r.flaps,
      dog: r.dog,
    }));
    r.acks = Array(r.members.length).fill(-1);
    r.status = 'playing';
    for (const [i, p] of r.members.entries()) {
      p.seq = -1;
      p.applied = -1;
      p.queue = [];
      p.lastInput = t;
      tell(p.socket, { type: 'start', slot: i, code: r.code, world });
    }
    broadcast(r, snapshot(r, engine));
  }
  const isDir = (v: unknown): v is DirIndex => v === 0 || v === 1 || v === 2 || v === 3;
  function input(r: Room<C>, m: Member<C>, msg: Raw, t: number): void {
    const slot = r.slots.get(m.id),
      seq = msg.seq,
      dir = msg.dir;
    if (slot === undefined || typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0 || seq <= m.seq) return;
    if (dir !== null && !isDir(dir)) return;
    m.seq = seq;
    m.lastInput = t;
    m.queue.push({ seq, dir, bomb: msg.bomb === true, laser: msg.laser === true });
    // A burst beyond the queue drops the oldest movement, never a bomb or laser request.
    while (m.queue.length > MAX_QUEUE) {
      const old = m.queue.shift(),
        next = m.queue[0];
      if (!old || !next) break;
      next.bomb ||= old.bomb;
      next.laser ||= old.laser;
    }
  }

  function receive(c: C, raw: unknown): void {
    const u = clients.get(c);
    if (!u || !raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    const msg = raw as Raw,
      t = now();
    if (t - u.rateAt >= 1000) {
      u.rateAt = t;
      u.count = 0;
    }
    if (++u.count > 90) return;
    if (msg.type === 'resume') return resume(c, u, msg);
    if (msg.type === 'create') return create(c, u, msg, t);
    if (msg.type === 'join') return join(c, u, msg, t);
    const m = u.member;
    if (!m || m.socket !== c || m.room === null) return fail(c, 'no_room');
    const r = rooms.get(m.room);
    if (!r) return fail(c, 'no_room');
    r.last = t;
    if (msg.type === 'leave') {
      remove(m);
      tell(c, { type: 'left' });
      return;
    }
    const hostInLobby = m.id === r.host && r.status !== 'playing';
    if (msg.type === 'config') {
      if (hostInLobby) config(r, msg);
      return;
    }
    if (msg.type === 'start') {
      if (hostInLobby) start(c, r, t);
      return;
    }
    if (msg.type === 'input' && r.status === 'playing') input(r, m, msg, t);
  }

  function tick(): void {
    const t = now();
    frame++;
    if (frame % 3600 === 0) for (const [k, m] of misses) if (t - m.at >= MISS_WINDOW) misses.delete(k);
    for (const r of rooms.values()) {
      for (const m of [...r.members]) if (!m.socket && m.deadline <= t) remove(m);
      if (!rooms.has(r.code)) continue;
      if (t - r.last > IDLE) {
        for (const m of [...r.members]) {
          tell(m.socket, { type: 'error', error: 'room_expired' });
          remove(m);
        }
        continue;
      }
      const engine = r.engine;
      if (r.status !== 'playing' || !engine) continue;
      for (const m of r.members) {
        const slot = r.slots.get(m.id);
        if (slot === undefined) continue;
        if (!m.socket || t - m.lastInput > 500) {
          m.queue.length = 0;
          engine.stop(slot);
          continue;
        }
        // With no input waiting the cat keeps its last direction for this tick.
        const next = m.queue.shift();
        if (next) {
          engine.input(slot, next);
          m.applied = next.seq;
        }
      }
      engine.step();
      for (const m of r.members) {
        const slot = r.slots.get(m.id);
        if (slot !== undefined) r.acks[slot] = m.applied;
      }
      if (frame % 2 === 0 || engine.state === 'ended') {
        const snap = snapshot(r, engine);
        snap.events = engine.drainEvents();
        broadcast(r, snap);
        if (snap.data.state === 'ended') {
          r.status = 'ended';
          publish(r);
        }
      }
    }
  }
  return { attach, detach, receive, tick, rooms, clients };
}

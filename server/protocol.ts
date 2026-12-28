// Everything that travels between browser and server, in one place.
// A change to any shape below is a change of format: raise PROTOCOL here and in src/online.ts.
import type { Bomb, Dog, Flame, Furball, Item, Laser, Notice, Player } from '../shared/index.ts';

export const PROTOCOL = 12;

export type Difficulty = 'easy' | 'normal' | 'hard';
export type RoomStatus = 'lobby' | 'playing' | 'ended';
export type GameState = 'playing' | 'ended';
// 0 down, 1 left, 2 up, 3 right: the index into DIRS in shared/rules.ts.
export type DirIndex = 0 | 1 | 2 | 3;
// Errors travel as codes; the browser has the wording in both languages (err.* in src/i18n.ts).
export type ErrorCode =
  | 'in_room'
  | 'session_expired'
  | 'rooms_full'
  | 'room_unavailable'
  | 'room_full'
  | 'no_room'
  | 'wait_players'
  | 'room_expired'
  | 'too_many_tries';
export interface Input {
  dir: DirIndex | null;
  bomb: boolean;
  laser: boolean;
}
export interface QueuedInput extends Input {
  seq: number;
}
// What a host may switch off for a round.
export interface RoundRules {
  off?: readonly string[];
  flaps?: boolean;
  dog?: boolean;
}

// The part of a cat the browser needs; what only the CPU uses stays on the server.
export type PlayerSnapshot = Pick<
  Player,
  | 'i'
  | 'name'
  | 'human'
  | 'team'
  | 'x'
  | 'y'
  | 'tx'
  | 'ty'
  | 'progress'
  | 'dir'
  | 'hp'
  | 'alive'
  | 'inv'
  | 'stun'
  | 'stunFree'
  | 'ghost'
  | 'cap'
  | 'range'
  | 'speed'
  | 'laser'
  | 'kick'
  | 'mega'
  | 'flap'
  | 'curse'
  | 'curseT'
  | 'walk'
  | 'moving'
>;
export interface Snapshot {
  world: string;
  state: GameState;
  winner: Notice | '';
  winningTeam: number | null;
  sim: number;
  remaining: number;
  players: PlayerSnapshot[];
  board: number[][];
  bombs: Bomb[];
  flames: Flame[];
  items: Item[];
  furballs: Furball[];
  laser: Laser | null;
  dog: Dog | null;
}
export type GameEvent =
  | { type: 'sound'; kind: string; level: number }
  | { type: 'rumble'; x: number; y: number; range: number }
  | { type: 'puff'; x: number; y: number; color: string; n: number }
  | { type: 'toast'; msg: Notice; seconds: number };

export interface RoomInfo {
  type: 'room';
  code: string;
  status: RoomStatus;
  host: string;
  humans: { id: string; slot: number; connected: boolean }[];
  names: string[];
  total: number;
  difficulty: Difficulty;
  ghosts: boolean;
  off: string[];
  flaps: boolean;
  dog: boolean;
  world: string;
  activeWorld: string | null;
}
export interface SnapshotMessage {
  type: 'snapshot';
  data: Snapshot;
  acks: number[];
  events: GameEvent[];
}
export type ServerMessage =
  | { type: 'hello'; id: string; protocol: number }
  | { type: 'session'; token: string; code: string; id: string; reconnectMs: number }
  | { type: 'resumed'; id: string }
  | { type: 'left' }
  | { type: 'start'; slot: number; code: string; world: string; resumed?: true }
  | { type: 'error' | 'resume_failed'; error: ErrorCode }
  | RoomInfo
  | SnapshotMessage;

// What the browser sends. It arrives unchecked, so the server reads it as ClientMessage only after testing every field.
export type ClientMessage =
  | { type: 'create'; name?: string }
  | { type: 'join'; code: string; name?: string }
  | { type: 'resume'; token: string }
  | { type: 'leave' }
  | {
      type: 'config';
      total?: number;
      difficulty?: Difficulty;
      ghosts?: boolean;
      flaps?: boolean;
      dog?: boolean;
      off?: string[];
      world?: string;
    }
  | { type: 'start' }
  | ({ type: 'input' } & QueuedInput);

// Everything that travels between browser and server, in one place.
// A change to any shape below is a change of format: raise PROTOCOL here and in src/online.js.
export const PROTOCOL=12;

export type Difficulty='easy'|'normal'|'hard';
export type RoomStatus='lobby'|'playing'|'ended';
export type GameState='playing'|'ended';
// 0 right, 1 down, 2 left, 3 up: the index into DIRS in src/rules.js.
export type DirIndex=0|1|2|3;
// Errors travel as codes; the browser has the wording in both languages (err.* in src/i18n.js).
export type ErrorCode='in_room'|'session_expired'|'rooms_full'|'room_unavailable'|'room_full'|'no_room'|'wait_players'|'room_expired'|'too_many_tries';
// A message for the player as a key with values, for example {k:'win.cat',name:'Cleo'}.
export interface Notice{k:string;[value:string]:string|number}

export interface Input{dir:DirIndex|null;bomb:boolean;laser:boolean}
export interface QueuedInput extends Input{seq:number}
// What a host may switch off for a round.
export interface RoundRules{off?:readonly string[];flaps?:boolean;dog?:boolean}

export interface PlayerSnapshot{
 i:number;name:string;human:boolean;team:number;x:number;y:number;tx:number;ty:number;progress:number;dir:number;hp:number;alive:boolean;
 inv:number;stun:number;stunFree:number;ghost:{s:number;cool:number}|null;cap:number;range:number;speed:number;laser:number;
 kick:boolean;mega:number;flap:boolean;curse:''|'drop'|'slow';curseT:number;walk:number;moving:boolean;
}
export interface Snapshot{
 world:string;state:GameState;winner:Notice|'';winningTeam:number|null;sim:number;remaining:number;players:PlayerSnapshot[];
 // The remaining lists are passed through as the rules keep them; they get their types when src/rules.js becomes a module.
 board:unknown[];bombs:unknown[];flames:unknown[];items:unknown[];furballs:unknown[];laser:unknown;dog:unknown;
}
export type GameEvent=
 |{type:'sound';kind:string;level:number}
 |{type:'rumble';x:number;y:number;range:number}
 |{type:'puff';x:number;y:number;color:string;n:number}
 |{type:'toast';msg:Notice;seconds:number};

export interface RoomInfo{
 type:'room';code:string;status:RoomStatus;host:string;humans:{id:string;slot:number;connected:boolean}[];names:string[];total:number;
 difficulty:Difficulty;ghosts:boolean;off:string[];flaps:boolean;dog:boolean;world:string;activeWorld:string|null;
}
export interface SnapshotMessage{type:'snapshot';data:Snapshot;acks:number[];events:GameEvent[]}
export type ServerMessage=
 |{type:'hello';id:string;protocol:number}
 |{type:'session';token:string;code:string;id:string;reconnectMs:number}
 |{type:'resumed';id:string}
 |{type:'left'}
 |{type:'start';slot:number;code:string;world:string;resumed?:true}
 |{type:'error'|'resume_failed';error:ErrorCode}
 |RoomInfo
 |SnapshotMessage;

// What the browser sends. It arrives unchecked, so the server reads it as ClientMessage only after testing every field.
export type ClientMessage=
 |{type:'create';name?:string}
 |{type:'join';code:string;name?:string}
 |{type:'resume';token:string}
 |{type:'leave'}
 |{type:'config';total?:number;difficulty?:Difficulty;ghosts?:boolean;flaps?:boolean;dog?:boolean;off?:string[];world?:string}
 |{type:'start'}
 |({type:'input'}&QueuedInput);

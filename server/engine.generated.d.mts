// Types for engine.generated.mjs, which build.mjs writes from engine.template.mjs and src/rules.js.
import type {Difficulty,GameEvent,GameState,Input,RoundRules,Snapshot} from './protocol.ts';
export const VERSION:string;
export const DEFAULT_WORLD:string;
export const WORLD_IDS:readonly string[];
// Pickup types a room may switch off.
export const ITEM_TYPES:readonly string[];
export function validWorld(id:unknown):id is string;
export function resolveWorld(value:unknown,previous?:string|null):string;
export function worldFlaps(id:string):{x:number;y:number}[];
export interface Engine{
 input(slot:number,input:Input):void;
 stop(slot:number):void;
 forfeit(slot:number):void;
 step():void;
 snapshot():Snapshot;
 drainEvents():GameEvent[];
 readonly state:GameState;
}
export function createEngine(humanCount:number,total?:number,difficulty?:Difficulty,world?:string,names?:readonly string[],ghosts?:boolean,rules?:RoundRules):Engine;

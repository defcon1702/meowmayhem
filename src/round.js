// The one game this page plays. Its state lives inside createGame (shared/rules.ts) and is reached as game.players, game.bombs and so on.
import {createGame,DEFAULT_WORLD} from '../shared/index.ts';
// What a round is played with, and what each local player has pressed since the last step. Both are handed to the rules.
export const options={mode:'coop',cpu:2,difficulty:'normal',world:DEFAULT_WORLD,ghosts:true,off:[],flaps:true,dog:true};
export const actions=[{bomb:false,laser:false},{bomb:false,laser:false}];
// Sound, particles and wording are the page's business. game.js fills these in when it loads; the rules call them only while a round runs.
export const hooks={};
export const game=createGame({sound:(kind,level)=>hooks.sound(kind,level),rumble:b=>hooks.rumble(b),puff:(x,y,color,n)=>hooks.puff(x,y,color,n),toast:(msg,seconds)=>hooks.toast(msg,seconds),finish:(msg,team)=>hooks.finish(msg,team),keyboard:i=>hooks.keyboard(i)},options,actions);
export const {flapExit,flapOpen,useFlap,makeBoard,free,pass,prunePass,place,castLaser,blastCells,dangerMap,search,catnipAt,cpu,glide,movement,drop,stepParticles,explode,hit,pickup,rollFree,rollStep,rollExit,nudge,kick,rollLane,updateRolling,dogCan,dogGo,updateDog,throwFur,cpuGhost,updateGhosts,spreadCurse,update}=game;

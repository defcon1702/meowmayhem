// Generated from src/rules.js by build.mjs. Never edit engine.generated.mjs manually.
__WORLDS__
export {WORLD_IDS,validWorld,resolveWorld,worldFlaps,DEFAULT_WORLD};
export const VERSION='__VERSION__';
// Pickup types a room may switch off; filled in from DROPS in src/rules.js by the build.
export const ITEM_TYPES=__ITEM_TYPES__;
export function createEngine(humanCount,total=4,difficulty='normal',world=DEFAULT_WORLD,names=[],ghosts=true,rules={}){
__RULES__
world=resolveWorld(world);
const flaps=rules.flaps===false?[]:worldFlaps(world);
const options={mode:'versus',difficulty,cpu:total-humanCount,ghosts:ghosts!==false,off:ITEM_TYPES.filter(t=>Array.isArray(rules.off)&&rules.off.includes(t)),dog:rules.dog!==false};
let players=[],board=[],bombs=[],flames=[],items=[],particles=[],furballs=[],laser=null,dog=null,dogAt=45,remaining=150,sim=0,nextBomb=1,backgroundDirty=true,state='playing',winner='',winningTeam=null,events=[];
const actions=Array.from({length:4},()=>({bomb:false,laser:false}));
function keyboard(){return null}
function sound(kind,level=1){events.push({type:'sound',kind,level})}
function rumble(b){events.push({type:'rumble',x:b.x,y:b.y,range:b.range})}
function puff(x,y,color,n=8){events.push({type:'puff',x,y,color,n})}
// Messages leave the server as keys with values ({k:'win.cat',name:'Cleo'}); the browser picks the language.
function toast(msg,seconds=1.8){events.push({type:'toast',msg,seconds})}
function finish(msg,team){if(state!=='playing')return;state='ended';winner=msg;winningTeam=team??null;sound('win')}
players=Array.from({length:total},(_,i)=>createPlayer(i,i<humanCount,i));players.forEach((p,i)=>{if(names[i])p.name=names[i]});makeBoard();
const inputs=Array.from({length:humanCount},()=>({dir:null,bomb:false,laser:false}));
return {
 input(i,input){if(state!=='playing'||i<0||i>=humanCount)return;const a=inputs[i];a.dir=Number.isInteger(input.dir)&&input.dir>=0&&input.dir<4?input.dir:null;a.bomb||=input.bomb===true;a.laser||=input.laser===true},
 stop(i){if(inputs[i])Object.assign(inputs[i],{dir:null,bomb:false,laser:false})},
 forfeit(i){if(players[i]?.human&&state==='playing'){players[i].alive=false;players[i].hp=0;players[i].ghost=null;this.stop(i)}},
 step(){if(state!=='playing')return;const dirs=inputs.map((a,i)=>{actions[i].bomb=a.bomb;actions[i].laser=a.laser;a.bomb=a.laser=false;return a.dir===null?null:DIRS[a.dir]});update(STEP,dirs)},
 snapshot(){return {world,state,winner,winningTeam,sim,remaining,players:players.map(({i,name,human,team,x,y,tx,ty,progress,dir,hp,alive,inv,stun,stunFree,ghost,cap,range,speed,laser,kick,mega,flap,curse,curseT,walk,moving})=>({i,name,human,team,x,y,tx,ty,progress,dir,hp,alive,inv,stun,stunFree,ghost,cap,range,speed,laser,kick,mega,flap,curse,curseT,walk,moving})),board,bombs,flames,items,furballs,laser,dog}},
 drainEvents(){const out=events;events=[];return out},
 get state(){return state}
};
}

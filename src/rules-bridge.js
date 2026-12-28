// Bridge, part two: the one game this page plays. Its state lives inside createGame (shared/rules.ts);
// the page's scripts still read and write it by its old global names, which are forwarded here.
// What a round is played with, and what each local player has pressed since the last step. Both are handed to the rules.
const options={mode:'coop',cpu:2,difficulty:'normal',world:DEFAULT_WORLD,ghosts:true,off:[],flaps:true,dog:true};
const actions=[{bomb:false,laser:false},{bomb:false,laser:false}];
// Sound, particles and wording are the page's business; the functions are looked up at call time (they are defined in game.js).
const GAME=createGame({sound:(kind,level)=>sound(kind,level),rumble:b=>rumble(b),puff:(x,y,color,n)=>puff(x,y,color,n),toast:(msg,seconds)=>toast(msg,seconds),finish:(msg,team)=>finish(msg,team),keyboard:i=>keyboard(i)},options,actions);
for(const [name,d] of Object.entries(Object.getOwnPropertyDescriptors(GAME))){
 if(d.get)Object.defineProperty(globalThis,name,{configurable:true,get:d.get,set:d.set});
 else globalThis[name]=d.value;
}

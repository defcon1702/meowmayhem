'use strict';
// Shared game rules. Used by the browser and the server engine generated at build time.
const COLS=13,ROWS=9,TILE=32,OX=32,OY=44,W=480,H=360;
const DIRS=[{x:0,y:1,n:0},{x:-1,y:0,n:1},{x:0,y:-1,n:2},{x:1,y:0,n:3}];
const NAMES=['Cleo','Leo','Suri','Kiana'], COLORS=['#ff98ba','#ffd383','#7dd9e9','#d8b0fb'];
const STARTS=[[0,0],[12,8],[12,0],[0,8]];
const rand=(n)=>Math.floor(Math.random()*n), key=(x,y)=>x+','+y;
const inside=(x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const BASE_SPEED=3.5, STEP=1/60;
// Catnip curse: lasts CURSE_TIME seconds and either slows the cat or makes it lay yarn on its own.
const CURSE_TIME=8,CURSE_SLOW=.6,CURSE_HOP=1;
// Big yarn: the next ball a cat lays reaches down the whole lane, once per pickup.
const MEGA_RANGE=COLS-1,MEGA_MAX=2;
function reach(p){return p.mega>0?MEGA_RANGE:p.range}
// Cat flaps (flaps: none or one pair of tiles, set by the host from the arena): who steps on one comes out of the other.
// Rolling yarn goes through as well; waves do not. A ball on the far tile keeps the flap shut.
function flapExit(x,y){const i=flaps.findIndex(f=>f.x===x&&f.y===y);return i<0?null:flaps[1-i]}
function flapOpen(x,y){const e=flapExit(x,y);return e&&!bombs.some(b=>b.x===e.x&&b.y===e.y)?e:null}
// p.flap stays set after a trip until the cat has left the flap, so nobody bounces back and forth.
function useFlap(p){
 if(!flaps.length)return;const v=position(p),gap=f=>Math.abs(f.x-v.x)+Math.abs(f.y-v.y);
 if(p.flap){if(flaps.every(f=>gap(f)>.7))p.flap=false;return}
 const a=flaps.find(f=>gap(f)<.2),e=a&&flapOpen(a.x,a.y);if(!e)return;
 p.x=p.tx=e.x;p.y=p.ty=e.y;p.progress=1;p.flap=true;prunePass(p);
 if(!p.predictionLost){puff(a.x,a.y,'#fff1c6',6);puff(e.x,e.y,'#fff1c6',6);sound('flap')}
}
function pace(p){return BASE_SPEED*p.speed*(p.curse==='slow'?CURSE_SLOW:1)}
// A yarn wave sets off the balls it reaches one after the other, so a chain can be seen and read.
const CHAIN_DELAY=.1;
function makeBoard(live=true){
 backgroundDirty=true;
 board=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>{
  if(x%2===1&&y%2===1)return 1;
  const near=STARTS.some(([sx,sy])=>Math.abs(sx-x)+Math.abs(sy-y)<=1);
  if(near||flaps.some(f=>f.x===x&&f.y===y))return 0;
  if(live)return Math.random()<.54?2:0;
  return ((x*7+y*13)%11)<5?2:0;
 }));
}
function createPlayer(i,human,team){let [x,y]=STARTS[i];return {i,name:NAMES[i],human,team,x,y,tx:x,ty:y,progress:1,dir:i===1?2:0,hp:3,alive:true,inv:0,stun:0,stunFree:0,ghost:null,cap:1,range:2,speed:1,laser:0,kick:false,mega:0,flap:false,curse:'',curseT:0,curseHop:0,decision:0,want:null,walk:0,moving:false,anim:rand(20)}}
function free(x,y,ignoreBomb=false){return inside(x,y)&&board[y][x]===0&&(ignoreBomb||!bombs.some(b=>b.x===x&&b.y===y))}
function position(p){return p.human?{x:p.x,y:p.y}:{x:p.x+(p.tx-p.x)*p.progress,y:p.y+(p.ty-p.y)*p.progress}}
function cell(p){const v=position(p);return {x:Math.round(v.x),y:Math.round(v.y)}}
// Like the supplied Pfotenknall reference, a just-placed bomb is passable to
// cats already in its tile, but not after they have left it.
function pass(p,x,y){return inside(x,y)&&board[y][x]===0&&bombs.every(b=>b.x!==x||b.y!==y||(b.pass?.includes(p.i)&&!p.predictionLost?.includes(b.id)))}
function prunePass(p){const c=cell(p);for(const b of bombs)if(b.pass?.includes(p.i)&&(c.x!==b.x||c.y!==b.y)){if(Array.isArray(p.predictionLost)){if(!p.predictionLost.includes(b.id))p.predictionLost.push(b.id)}else b.pass=b.pass.filter(i=>i!==p.i)}}
function place(p){if(!p.alive)return false;const {x,y}=cell(p);if(!free(x,y)||bombs.filter(b=>b.owner===p.i).length>=p.cap)return false;const mega=p.mega>0;bombs.push({id:nextBomb++,x,y,owner:p.i,team:p.team,t:2.55,range:reach(p),mega,pass:players.filter(o=>o.alive&&cell(o).x===x&&cell(o).y===y).map(o=>o.i)});if(mega)p.mega--;sound(mega?'mega':'place',p.human?1:.5);return true}
function castLaser(p){if(!p.alive||p.laser<=0)return;const c=cell(p),d=DIRS[p.dir];let {x,y}=c;for(let k=0;k<4;k++){if(!free(x+d.x,y+d.y,true))break;x+=d.x;y+=d.y}if(x===c.x&&y===c.y)return;p.laser--;laser={x,y,from:c,team:p.team,t:3.6};sound('laser');toast({k:'toast.laser'});}
function blastCells(b){let a=[{x:b.x,y:b.y}];for(const d of DIRS)for(let k=1;k<=b.range;k++){const x=b.x+d.x*k,y=b.y+d.y*k;if(!inside(x,y)||board[y][x]===1)break;a.push({x,y});if(board[y][x]===2)break}return a}
function dangerMap(extra=null){
 const map=new Map();const all=extra?[...bombs,extra]:bombs;
 // A rolling ball threatens every tile it could burst on along its lane.
 let times=all.map(b=>b.t),paths=all.map(b=>b.roll?rollLane(b).flatMap(c=>blastCells({...b,...c})):blastCells(b));
 for(let pass=0;pass<all.length;pass++)for(let i=0;i<all.length;i++)for(let j=0;j<all.length;j++)if(i!==j&&times[i]+CHAIN_DELAY<times[j]&&paths[i].some(c=>c.x===all[j].x&&c.y===all[j].y))times[j]=times[i]+CHAIN_DELAY;
 all.forEach((b,i)=>paths[i].forEach(c=>{let k=key(c.x,c.y);map.set(k,Math.min(map.get(k)??Infinity,times[i]))}));
 flames.forEach(f=>map.set(key(f.x,f.y),0));return map
}
// shun: never step on catnip (CPU on "hard", except when fleeing).
function search(p,criterion,map,extra=null,max=8,shun=false){
 const c=cell(p),step=1/(pace(p));let q=[{...c,path:[],depth:0}],seen=new Set([key(c.x,c.y)]);
 while(q.length){let a=q.shift();if(criterion(a))return a.path;if(a.depth>=max)continue;
 for(let d of DIRS){const x=a.x+d.x,y=a.y+d.y,k=key(x,y);if(seen.has(k)||!free(x,y)||extra&&(x===extra.x&&y===extra.y)||shun&&catnipAt(x,y))continue;const t=map.get(k)??Infinity,arrival=(a.depth+1)*step;if(t<=arrival+.18&&t+.6>=arrival)continue;seen.add(k);
  // Stepping on an open cat flap puts the cat on the far tile.
  const e=flapOpen(x,y);if(e){const ek=key(e.x,e.y),et=map.get(ek)??Infinity;if(seen.has(ek)||et<=arrival+.18&&et+.6>=arrival)continue;seen.add(ek);q.push({x:e.x,y:e.y,path:[...a.path,d],depth:a.depth+1});continue}
  q.push({x,y,path:[...a.path,d],depth:a.depth+1})}}
 return null
}
function catnipAt(x,y){return items.some(i=>i.type==='catnip'&&i.x===x&&i.y===y)}
function cpu(p,dt){p.decision-=dt;if(p.progress<1)return null;if(p.decision>0)return null;
 const difficulty=options.difficulty,pad=difficulty==='hard'?.02:difficulty==='easy'?.22:.09, c=cell(p),m=dangerMap(),risk=m.get(key(c.x,c.y));
 p.decision=pad+Math.random()*.045;
 if(risk!==undefined){const escape=search(p,a=>!m.has(key(a.x,a.y)),m,null,9);if(escape?.length)return escape[0];}
 const enemies=players.filter(o=>o.alive&&o.team!==p.team);
 if(laser&&laser.team!==p.team&&(risk===undefined||risk>1.3)&&Math.random()<(difficulty==='hard'?.55:.93)){const route=search(p,a=>a.x===laser.x&&a.y===laser.y,m,null,12);if(route?.length)return route[0];if(route?.length===0)return null;}
 if(p.laser&&enemies.some(o=>dist(c,cell(o))<4)&&Math.random()<.2)castLaser(p);
 const available=bombs.filter(b=>b.owner===p.i).length<p.cap;
 if(available&&free(c.x,c.y)){
  const hypothetical={x:c.x,y:c.y,t:2.55,range:reach(p),owner:p.i,team:p.team},path=blastCells(hypothetical);
  const hitsCrate=path.some(a=>board[a.y][a.x]===2),hitsEnemy=path.some(a=>enemies.some(o=>dist(a,cell(o))===0));
  if((hitsCrate||hitsEnemy)&&Math.random()<(difficulty==='easy'?.66:.9)){
   let future=dangerMap(hypothetical),escape=search(p,a=>!future.has(key(a.x,a.y)),future,hypothetical,8);
   if(escape?.length&&escape.length/(pace(p))<2.1&&place(p))return escape[0]
  }
 }
 // Catnip is a curse: "easy" collects it like everything, "normal" does not look for it, "hard" walks around it.
 const shun=difficulty==='hard',wanted=i=>difficulty==='easy'||i.type!=='catnip';
 if(!risk&&items.some(wanted)){let route=search(p,a=>items.some(i=>i.x===a.x&&i.y===a.y&&wanted(i)),m,null,8,shun);if(route?.length)return route[0]}
 const nearCrate=a=>DIRS.some(d=>inside(a.x+d.x,a.y+d.y)&&board[a.y+d.y][a.x+d.x]===2);
 let route=search(p,a=>a.depth>0&&(nearCrate(a)||enemies.some(o=>dist(a,cell(o))<=2)),m,null,10,shun);
 if(route?.length)return route[0];
 let choices=DIRS.filter(d=>free(c.x+d.x,c.y+d.y)&&!m.has(key(c.x+d.x,c.y+d.y))&&!(shun&&catnipAt(c.x+d.x,c.y+d.y)));
 return choices.length?choices[rand(choices.length)]:null
}
// Adapted lane alignment and continuous coordinate movement from user-supplied Pfotenknall v4.
// First choose the nearest open perpendicular lane (or the next one), glide to
// its centre using the same movement budget, then spend the remaining distance forward.
function glide(p,d,distance){
 const a=d.x?'x':'y',b=d.x?'y':'x',sign=d.x||d.y,P=(m,n)=>d.x?pass(p,m,n):pass(p,n,m);
 const current=Math.round(p[a]);let lane=Math.round(p[b]);const off=p[b]-lane;
 if(Math.abs(off)>1e-3){
  const alt=off>0?lane+1:lane-1,ok=n=>P(current+sign,n)&&P(current,n),target=ok(lane)?lane:ok(alt)?alt:null;
  if(target===null)return;
  const delta=target-p[b],step=Math.min(distance,Math.abs(delta));p[b]+=Math.sign(delta)*step;distance-=step;
  if(Math.abs(p[b]-target)<1e-3)p[b]=target;else return;lane=target;
 }
 let n=p[a]+sign*distance;
 if(!P(current+sign,lane)){if(sign>0?p[a]<=current:p[a]>=current){if(sign>0?n>current:n<current)n=current}else n=p[a]}
 p[a]=clamp(n,0,(a==='x'?COLS:ROWS)-1);
}
function movement(p,d,dt){
 if(p.human){p.moving=false;if(!d||dt<=0)return;const ox=p.x,oy=p.y;p.dir=d.n;kick(p,d);
  // Substep even batched diagnostic calls so no tile or bomb can be skipped.
  let left=pace(p)*dt;while(left>1e-7){const step=Math.min(left,.15);glide(p,d,step);prunePass(p);left-=step}
  const travelled=Math.abs(p.x-ox)+Math.abs(p.y-oy);p.moving=travelled>1e-7;p.walk+=travelled;useFlap(p);p.tx=p.x;p.ty=p.y;p.progress=1;return;
 }
 // CPU path-finding continues to use grid waypoints and the original AI decisions.
 if(p.progress<1){p.progress=Math.min(1,p.progress+dt*pace(p));prunePass(p);if(p.progress>=1){p.x=p.tx;p.y=p.ty}useFlap(p);return}
 useFlap(p);
 if(!d)return;p.dir=d.n;let x=p.x+d.x,y=p.y+d.y;if(!free(x,y)&&!kick(p,d))return;p.tx=x;p.ty=y;p.progress=Math.min(1,dt*pace(p));if(p.progress>=1){p.x=x;p.y=y}prunePass(p);useFlap(p);
}
// What a crate leaves behind, by weight. A crate drops something in 55 % of the cases.
const DROPS={range:20,cap:20,speed:15,fish:12,laser:12,kick:6,catnip:9,mega:6};
function drop(x,y){if(Math.random()>=.55)return;// options.off lists the pickup types switched off for this round.
 const list=Object.entries(DROPS).filter(([type])=>!options.off?.includes(type));if(!list.length)return;let r=Math.random()*list.reduce((s,[,w])=>s+w,0);for(const [type,w] of list){r-=w;if(r<0){items.push({x,y,type,age:0});return}}}
function stepParticles(dt){for(let p of particles){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}particles=particles.filter(p=>p.t>0)}
function explode(b){if(!bombs.includes(b))return;bombs=bombs.filter(q=>q!==b);const path=blastCells(b);
 for(let a of path){flames.push({...a,t:.55,owner:b.owner,team:b.team,center:a.x===b.x&&a.y===b.y});puff(a.x,a.y,'#ffb4d2',6);
  if(board[a.y][a.x]===2){board[a.y][a.x]=0;backgroundDirty=true;drop(a.x,a.y);puff(a.x,a.y,'#d7aa69',7)}
  for(const q of bombs)if(q.x===a.x&&q.y===a.y)q.t=Math.min(q.t,CHAIN_DELAY)
 }sound('burst');rumble(b)
}
function hit(p){if(!p.alive||p.inv>0)return;p.hp--;p.inv=1.45;sound('hit');const c=cell(p);puff(c.x,c.y,'#fce5b5',12);if(p.hp<=0){p.alive=false;if(options.ghosts)makeGhost(p);toast({k:'toast.out',name:p.name},1.2)}}
function pickup(p){let c=cell(p),i=items.findIndex(o=>o.x===c.x&&o.y===c.y&&o.age>.6);if(i<0)return;let a=items.splice(i,1)[0];if(a.type==='range')p.range=Math.min(6,p.range+1);if(a.type==='cap')p.cap=Math.min(5,p.cap+1);if(a.type==='speed')p.speed=Math.min(1.7,p.speed+.18);if(a.type==='fish')p.hp=Math.min(3,p.hp+1);if(a.type==='laser')p.laser=Math.min(3,p.laser+1);if(a.type==='kick')p.kick=true;if(a.type==='mega')p.mega=Math.min(MEGA_MAX,p.mega+1);if(a.type==='catnip'){p.curse=Math.random()<.5?'drop':'slow';p.curseT=CURSE_TIME;sound('curse')}sound('pick');puff(c.x,c.y,'#fff093',10);if(p.human)toast({k:'pickup.'+a.type,name:p.name},1)}
// Rolling yarn. b.x,b.y is always the cell the ball counts in (blocking, blast, chain); while it rolls, b.slide runs from 0 to 1 on the way into that cell.
const ROLL_SPEED=6,DOG_SPEED=3.4;
function rollFree(x,y){return free(x,y)&&!items.some(i=>i.x===x&&i.y===y)&&!players.some(p=>{if(!p.alive)return false;const c=cell(p);return c.x===x&&c.y===y})&&!(dog&&dog.warning<=0&&(dog.x===x&&dog.y===y||dog.tx===x&&dog.ty===y))}
function rollStep(b){b.x+=b.roll.x;b.y+=b.roll.y;b.slide=Math.max(0,(b.slide??1)-1);b.flap=false}
// A ball that has rolled onto a cat flap comes out of the other one if that tile is free, and rolls on from there.
function rollExit(b){const e=b.flap?null:flapExit(b.x,b.y);return e&&rollFree(e.x,e.y)?e:null}
// Start a resting ball rolling in direction d. It stops in front of walls, obstacles, other balls, cats, the dog and items.
function nudge(b,d){if(b.roll||!rollFree(b.x+d.x,b.y+d.y))return false;b.roll={x:d.x,y:d.y};b.pass=[];b.slide=1;rollStep(b);return true}
// Wollkick: a cat with the perk that runs into a resting ball it cannot walk through sets it rolling.
// The cat has to stand in the lane and at the centre of its tile. Online prediction never moves balls; the server does.
function kick(p,d){
 if(!p.kick||!d||p.predictionLost)return false;const c=cell(p),v=position(p),b=bombs.find(b=>b.x===c.x+d.x&&b.y===c.y+d.y&&!b.roll&&!b.pass?.includes(p.i));
 if(!b||Math.abs(d.x?v.y-c.y:v.x-c.x)>.2||(d.x?(v.x-c.x)*d.x:(v.y-c.y)*d.y)<-.05||!nudge(b,d))return false;sound('kick');return true
}
// Every cell a rolling ball can still come to rest in: its free lane ahead.
function rollLane(b){const lane=[{x:b.x,y:b.y}];if(!b.roll)return lane;let {x,y}=b,through=!!b.flap;for(let k=0;k<2*COLS;k++){const e=through?null:flapExit(x,y);if(e&&rollFree(e.x,e.y)){x=e.x;y=e.y;through=true;lane.push({x,y});continue}x+=b.roll.x;y+=b.roll.y;if(!rollFree(x,y))break;through=false;lane.push({x,y})}return lane}
function updateRolling(dt){
 for(const b of [...bombs]){if(!b.roll||!bombs.includes(b))continue;
  if(flames.some(f=>f.x===b.x&&f.y===b.y)){explode(b);continue}
  b.slide+=dt*ROLL_SPEED;
  if(b.slide>=1){const e=rollExit(b);if(e){b.x=e.x;b.y=e.y;b.flap=true;b.slide=1;sound('flap')}if(rollFree(b.x+b.roll.x,b.y+b.roll.y))rollStep(b);else{b.roll=null;b.slide=1}}
 }
}
// One dog at a time. It walks the outer ring, is stopped by walls and obstacles, shoves cats aside and nudges yarn balls ahead of it.
function dogCan(x,y,d){return free(x,y,true)&&bombs.every(b=>b.x!==x||b.y!==y||!b.roll&&rollFree(x+d.x,y+d.y))}
function dogGo(d){for(const b of bombs.filter(b=>b.x===dog.x+d.x&&b.y===dog.y+d.y))if(nudge(b,d))sound('nudge');dog.tx=dog.x+d.x;dog.ty=dog.y+d.y;dog.dir=d.n;dog.progress=0}
function updateDog(dt){
 if(options.dog===false&&!dog)return;
 if(!dog&&sim>=dogAt){dog={x:0,y:0,tx:0,ty:0,progress:1,warning:2.5,ttl:13,route:0,dir:3};toast({k:'toast.dog'},2.5);sound('bark');dogAt=sim+45}
 if(!dog)return;
 if(dog.warning>0){dog.warning-=dt;if(dog.warning>0)return;for(const b of bombs.filter(b=>b.x===dog.x&&b.y===dog.y)){const d=DIRS.find(d=>!b.roll&&rollFree(b.x+d.x,b.y+d.y));if(d&&nudge(b,d))sound('nudge')}}
 dog.ttl-=dt;if(dog.ttl<=0){dog=null;return}
 const corners=[[12,0],[12,8],[0,8],[0,0]], target=corners[dog.route%4];
 if(dog.progress<1){dog.progress=Math.min(1,dog.progress+dt*DOG_SPEED);if(dog.progress>=1){dog.x=dog.tx;dog.y=dog.ty}}
 else{if(dog.x===target[0]&&dog.y===target[1])dog.route++;const [tx,ty]=corners[dog.route%4],dx=Math.sign(tx-dog.x),dy=dx?0:Math.sign(ty-dog.y),ahead=DIRS.find(d=>d.x===dx&&d.y===dy);
  // Blocked ahead: take any other open way, so the dog turns around instead of walking through things.
  if(ahead&&dogCan(dog.x+dx,dog.y+dy,ahead))dogGo(ahead);else{const ways=DIRS.filter(d=>dogCan(dog.x+d.x,dog.y+d.y,d));if(ways.length)dogGo(ways[rand(ways.length)])}}
 for(let p of players.filter(p=>p.alive)){const c=cell(p),d=cell(dog);if(c.x===d.x&&c.y===d.y&&p.inv<=0){let a=DIRS.find(a=>free(c.x+a.x,c.y+a.y));if(a){p.x=p.tx=c.x+a.x;p.y=p.ty=c.y+a.y;p.progress=1;p.moving=false;prunePass(p)}p.inv=.8;puff(c.x,c.y,'#fff1c6',7);sound('bark')}}
}
// Ghosts (only with options.ghosts): a cat that is out walks the rim around the arena and throws fur balls into it.
// A fur ball flies along its row or column over everything and stuns the first living cat it meets. Ghosts never win and never return.
const RING=2*(COLS+2)+2*ROWS,GHOST_SPEED=5,FUR_SPEED=9,FUR_RANGE=5,FUR_COOLDOWN=4,STUN=.7,STUN_FREE=3;
// Rim position s runs clockwise from the top left corner, one unit per tile.
function ringPos(s){s=((s%RING)+RING)%RING;const a=COLS+1,b=a+ROWS+1,c=b+COLS+1;return s<=a?{x:s-1,y:-1}:s<=b?{x:COLS,y:s-a-1}:s<=c?{x:COLS-(s-b),y:ROWS}:{x:-1,y:ROWS-(s-c)}}
function makeGhost(p){const c=cell(p);let best=0,far=Infinity;for(let s=0;s<RING;s++){const q=ringPos(s),d=Math.abs(q.x-c.x)+Math.abs(q.y-c.y);if(d<far){far=d;best=s}}p.ghost={s:best,cool:1.5}}
function ghostMove(g,d,dt){const step=GHOST_SPEED*dt,here=ringPos(g.s),f=ringPos(g.s+step),b=ringPos(g.s-step),df=(f.x-here.x)*d.x+(f.y-here.y)*d.y,db=(b.x-here.x)*d.x+(b.y-here.y)*d.y;if(df>1e-9&&df>=db)g.s=(g.s+step)%RING;else if(db>1e-9)g.s=(g.s-step+RING)%RING}
// Where a throw from rim position s starts and which way it flies; nothing from the four corners.
function ghostAim(s){const q=ringPos(Math.round(s)),x=Math.round(q.x),y=Math.round(q.y),inX=x>=0&&x<COLS,inY=y>=0&&y<ROWS;if(inX===inY)return null;return inX?{x,y,dx:0,dy:y<0?1:-1}:{x,y,dx:x<0?1:-1,dy:0}}
function throwFur(p){const g=p.ghost,a=ghostAim(g.s);if(g.cool>0||!a)return false;g.cool=FUR_COOLDOWN;furballs.push({...a,go:0,owner:p.i,team:p.team});sound('throw');return true}
// CPU ghosts play on "hard" only: walk to the rim cell in line with a cat in reach and throw.
function cpuGhost(p,dt){
 const g=p.ghost,foes=players.filter(o=>o.alive&&o.team!==p.team).map(cell);let best=null;
 for(let s=0;s<RING;s++){const a=ghostAim(s);if(!a||!foes.some(c=>{const k=a.dx?(c.y===a.y?(c.x-a.x)*a.dx:0):(c.x===a.x?(c.y-a.y)*a.dy:0);return k>=1&&k<=FUR_RANGE}))continue;const way=Math.min((s-g.s+RING)%RING,(g.s-s+RING)%RING);if(!best||way<best.way)best={s,way}}
 if(!best)return;if(best.way<.3){throwFur(p);return}
 g.s=(g.s+((best.s-g.s+RING)%RING<=RING/2?1:-1)*Math.min(best.way,GHOST_SPEED*dt)+RING)%RING;
}
function updateGhosts(dt,padDirs){
 for(const p of players){const g=p.ghost;if(!g||p.alive)continue;g.cool=Math.max(0,g.cool-dt);
  if(p.human){const d=padDirs[p.i]||keyboard(p.i);if(d)ghostMove(g,d,dt);if(actions[p.i].bomb)throwFur(p);actions[p.i].bomb=actions[p.i].laser=false}
  else if(options.difficulty==='hard')cpuGhost(p,dt)}
 for(const f of furballs){f.go+=FUR_SPEED*dt;const x=Math.round(f.x+f.dx*f.go),y=Math.round(f.y+f.dy*f.go);if(!inside(x,y))continue;
  const p=players.find(p=>{if(!p.alive||p.stunFree>0||options.mode==='coop'&&p.team===f.team)return false;const c=cell(p);return c.x===x&&c.y===y});
  if(p){p.stun=STUN;p.stunFree=STUN+STUN_FREE;f.go=Infinity;puff(x,y,'#e9d2b0',8);sound('stun')}}
 furballs=furballs.filter(f=>f.go<FUR_RANGE+.5);
}
// The curse jumps with its remaining time to a cat that shares the tile, partner included, at most once per CURSE_HOP seconds.
function spreadCurse(){
 const living=players.filter(p=>p.alive);
 for(const a of living){if(!a.curse||a.curseHop>0)continue;const c=cell(a),b=living.find(b=>b!==a&&!b.curse&&b.curseHop<=0&&cell(b).x===c.x&&cell(b).y===c.y);
  if(b){b.curse=a.curse;b.curseT=a.curseT;a.curse='';a.curseT=0;a.curseHop=b.curseHop=CURSE_HOP;sound('curse')}}
}
function update(dt,padDirs){
 sim+=dt;remaining=Math.max(0,remaining-dt);
 for(let p of players){if(!p.alive)continue;p.inv=Math.max(0,p.inv-dt);p.stun=Math.max(0,(p.stun||0)-dt);p.stunFree=Math.max(0,(p.stunFree||0)-dt);p.curseHop=Math.max(0,(p.curseHop||0)-dt);if(p.curse){p.curseT-=dt;if(p.curseT<=0){p.curse='';p.curseT=0}}
  // A stunned cat stands still and can do nothing; waves still hit it.
  if(p.stun>0){if(p.human){actions[p.i].bomb=actions[p.i].laser=false;p.moving=false}continue}
  let d=p.human?(padDirs[p.i]||keyboard(p.i)):cpu(p,dt);if(p.human){if(actions[p.i].bomb)place(p);if(actions[p.i].laser)castLaser(p);actions[p.i].bomb=actions[p.i].laser=false}movement(p,d,dt);pickup(p);if(p.curse==='drop')place(p)}
 spreadCurse();
 updateGhosts(dt,padDirs);
 updateRolling(dt);
 for(let b of [...bombs]){if(!bombs.includes(b))continue;b.t-=dt;if(b.t<=0)explode(b)}
 for(let f of flames)f.t-=dt;flames=flames.filter(f=>f.t>0);
 for(let p of players.filter(p=>p.alive)){let c=cell(p);if(flames.some(f=>f.x===c.x&&f.y===c.y&&(options.mode!=='coop'||f.owner===p.i||f.team!==p.team)))hit(p)}
 for(let i of items)i.age+=dt;if(laser){laser.t-=dt;if(laser.t<=0)laser=null}updateDog(dt);
 stepParticles(dt);
 let living=players.filter(p=>p.alive),teams=new Set(living.map(p=>p.team));
 if(teams.size<=1){if(!living.length)finish({k:'win.draw'});else if(options.mode==='coop')finish({k:living[0].team===0?'win.team0':'win.team1'},living[0].team);else finish({k:'win.cat',name:living[0].name},living[0].team)}
 else if(remaining<=0){let scores={};for(const p of players)scores[p.team]=(scores[p.team]||0)+p.hp;let a=Object.entries(scores).sort((a,b)=>b[1]-a[1]);finish(a[0][1]===a[1][1]?{k:'win.draw'}:options.mode==='coop'?{k:+a[0][0]===0?'win.team0':'win.team1'}:{k:'win.cat',name:players.find(p=>p.team===+a[0][0]).name},a[0][1]===a[1][1]?null:+a[0][0])}
}

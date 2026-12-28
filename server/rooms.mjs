import {randomBytes} from 'node:crypto';
import {createEngine,validWorld,resolveWorld,DEFAULT_WORLD,VERSION,ITEM_TYPES} from './engine.generated.mjs';
export {VERSION};
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',NAMES=['Cleo','Leo','Suri','Kiana'];
const MAX_ROOMS=64,MAX_CLIENTS=256,IDLE=20*60*1000;
// Guessing room codes: after MAX_MISSES wrong codes within MISS_WINDOW a visitor has to wait. Counted per address, so a new connection does not reset it.
const MAX_MISSES=8,MISS_WINDOW=60*1000,MAX_MISS_ENTRIES=4096;
export const RECONNECT_MS=30000;
const NAME_MAX=12;
// Player names are shown to others: letters, digits, spaces and a little punctuation, at most NAME_MAX characters. Empty means the cat's own name.
export function cleanName(raw){
 if(typeof raw!=='string')return '';
 const s=raw.slice(0,200).normalize('NFC').replace(/\s+/g,' ').replace(/[^\p{L}\p{M}\p{N} ._!?'-]/gu,'').replace(/(\p{M})\p{M}+/gu,'$1').replace(/^[\p{M} ]+/u,'').replace(/ {2,}/g,' ');
 return Array.from(s).slice(0,NAME_MAX).join('').trim();
}
// One name per slot: chosen, else the cat's. Whoever comes later with the same name gets a number, so results stay unambiguous.
export function slotNames(chosen,total){
 const out=[],taken=new Set(),key=s=>s.toLocaleLowerCase('en');
 for(let i=0;i<total;i++){const base=chosen[i]||NAMES[i];let name=base;for(let n=2;taken.has(key(name));n++)name=base+' '+n;taken.add(key(name));out.push(name)}
 return out;
}
// Inputs are consumed one per simulation tick, so the client's prediction replays exactly what the server will do.
// The queue stays short: every waiting input is 1/60 s of added latency for that cat.
export const MAX_QUEUE=3;
export function createRoomService({now=()=>Date.now(),send=(c,msg)=>c.send(JSON.stringify(msg)),maxRooms=MAX_ROOMS}={}){
 const rooms=new Map(),clients=new Map(),sessions=new Map(),misses=new Map();let frame=0;
 const missKey=(c,u)=>c.ip||u.id;
 const blocked=(c,u,t)=>{const m=misses.get(missKey(c,u));if(m&&t-m.at>=MISS_WINDOW){misses.delete(missKey(c,u));return false}return !!m&&m.n>=MAX_MISSES};
 const miss=(c,u,t)=>{const k=missKey(c,u),m=misses.get(k);if(m)m.n++;else{if(misses.size>=MAX_MISS_ENTRIES)misses.delete(misses.keys().next().value);misses.set(k,{n:1,at:t})}};
 const tell=(c,msg)=>{if(c)try{send(c,msg)}catch{}};
 // Errors travel as codes; the browser has the wording in both languages (err.* in src/i18n.js).
 const fail=(c,error,type='error')=>tell(c,{type,error});
 const namesOf=r=>r.status==='playing'?r.names:slotNames(r.members.map(m=>m.name),Math.max(r.total,r.members.length));
 const info=r=>({type:'room',code:r.code,status:r.status,host:r.host,humans:r.members.map((m,i)=>({id:m.id,slot:r.slots.get(m.id)??i,connected:!!m.socket})),names:namesOf(r),total:r.total,difficulty:r.difficulty,ghosts:r.ghosts,off:r.off,flaps:r.flaps,dog:r.dog,world:r.world,activeWorld:r.activeWorld});
 const broadcast=(r,msg)=>{for(const m of r.members)tell(m.socket,msg)};
 const publish=r=>broadcast(r,info(r));
 const code=()=>{let s;do{s=Array.from(randomBytes(6),v=>ALPHABET[v%ALPHABET.length]).join('')}while(rooms.has(s));return s};
 const member=(c,r,name)=>{const u=clients.get(c),m={id:u.id,name:cleanName(name),token:randomBytes(24).toString('hex'),socket:c,room:r.code,deadline:0,seq:-1,applied:-1,queue:[],lastInput:now()};u.member=m;r.members.push(m);sessions.set(m.token,m);tell(c,{type:'session',token:m.token,code:r.code,id:m.id,reconnectMs:RECONNECT_MS});return m};
 function remove(m){const r=rooms.get(m.room);sessions.delete(m.token);if(m.socket){const u=clients.get(m.socket);if(u?.member===m)u.member=null}m.socket=null;m.room=null;if(!r)return;const slot=r.slots.get(m.id);if(r.status==='playing'&&slot!==undefined)r.engine.forfeit(slot);
  r.members=r.members.filter(x=>x!==m);r.slots.delete(m.id);if(!r.members.length){rooms.delete(r.code);return}
  if(r.host===m.id)r.host=r.members[0].id;publish(r);
 }
 // A room without any connected member only holds reconnect reservations; it must never block a new room.
 function evictOrphan(){let victim=null;for(const r of rooms.values())if(r.members.every(m=>!m.socket)&&(!victim||r.last<victim.last))victim=r;if(!victim)return false;for(const m of [...victim.members])remove(m);return true}
 function attach(c){if(clients.size>=MAX_CLIENTS)return false;const u={id:randomBytes(8).toString('hex'),member:null,rateAt:now(),count:0};clients.set(c,u);tell(c,{type:'hello',id:u.id,protocol:12});return true}
 function detach(c){const u=clients.get(c),m=u?.member;clients.delete(c);if(!m||m.socket!==c)return;m.socket=null;m.deadline=now()+RECONNECT_MS;const r=rooms.get(m.room);if(!r)return;const slot=r.slots.get(m.id);if(r.status==='playing'&&slot!==undefined)r.engine.stop(slot);publish(r)}
 function snapshot(r){return {type:'snapshot',data:r.engine.snapshot(),acks:[...r.acks],events:[]}}
 function resume(c,u,msg){
  if(u.member)return fail(c,'in_room','resume_failed');
  if(typeof msg.token!=='string'||!(/^[0-9a-f]{48}$/).test(msg.token))return fail(c,'session_expired','resume_failed');
  const m=sessions.get(msg.token),r=m&&rooms.get(m.room);if(!m||!r||(!m.socket&&now()>=m.deadline))return fail(c,'session_expired','resume_failed');
  // A reconnect replaces a half-open old transport; it cannot issue further inputs.
  if(m.socket){const old=clients.get(m.socket);if(old)old.member=null;try{m.socket.close?.(4001,'Replaced')}catch{}}
  m.socket=c;m.deadline=0;m.seq=-1;m.applied=-1;m.queue=[];m.lastInput=now();u.member=m;u.id=m.id;r.last=now();
  tell(c,{type:'session',token:m.token,code:r.code,id:m.id,reconnectMs:RECONNECT_MS});
  tell(c,{type:'resumed',id:m.id});publish(r);
  const slot=r.slots.get(m.id);
  if(r.status!=='lobby'&&slot!==undefined&&r.engine){r.engine.stop(slot);r.acks[slot]=-1;tell(c,{type:'start',slot,code:r.code,world:r.activeWorld,resumed:true});tell(c,snapshot(r))}
 }
 function receive(c,msg){
  const u=clients.get(c);if(!u||!msg||typeof msg!=='object'||Array.isArray(msg))return;const t=now();if(t-u.rateAt>=1000){u.rateAt=t;u.count=0}if(++u.count>90)return;
  if(msg.type==='resume'){resume(c,u,msg);return}
  if(msg.type==='create'){if(u.member)return fail(c,'in_room');if(rooms.size>=maxRooms&&!evictOrphan())return fail(c,'rooms_full');const r={code:code(),host:u.id,members:[],slots:new Map(),status:'lobby',engine:null,total:4,difficulty:'normal',ghosts:true,off:[],flaps:true,dog:true,world:DEFAULT_WORLD,activeWorld:null,acks:[],last:t};rooms.set(r.code,r);member(c,r,msg.name);publish(r);return}
  if(msg.type==='join'){if(u.member)return fail(c,'in_room');if(blocked(c,u,t))return fail(c,'too_many_tries');const r=rooms.get(String(msg.code||'').trim().toUpperCase());if(!r){miss(c,u,t);return fail(c,'room_unavailable')}if(r.status==='playing')return fail(c,'room_unavailable');if(r.members.length>=4)return fail(c,'room_full');member(c,r,msg.name);r.total=Math.max(r.total,r.members.length);r.status='lobby';r.slots.clear();r.last=t;publish(r);return}
  const m=u.member;if(!m||m.socket!==c)return fail(c,'no_room');const r=rooms.get(m.room);if(!r)return fail(c,'no_room');r.last=t;
  if(msg.type==='leave'){remove(m);tell(c,{type:'left'});return}
  if(msg.type==='config'){if(m.id!==r.host||r.status==='playing')return;const total=Number(msg.total);if(Number.isInteger(total)&&total>=Math.max(2,r.members.length)&&total<=4)r.total=total;if(['easy','normal','hard'].includes(msg.difficulty))r.difficulty=msg.difficulty;if(typeof msg.ghosts==='boolean')r.ghosts=msg.ghosts;if(typeof msg.flaps==='boolean')r.flaps=msg.flaps;if(typeof msg.dog==='boolean')r.dog=msg.dog;
   // Only known pickup types are kept, each once and in a fixed order.
   if(Array.isArray(msg.off))r.off=ITEM_TYPES.filter(t=>msg.off.includes(t));if(validWorld(msg.world)||msg.world==='random')r.world=msg.world;publish(r);return}
  if(msg.type==='start'){if(m.id!==r.host||r.status==='playing')return;if(r.members.some(m=>!m.socket))return fail(c,'wait_players');r.total=Math.max(r.total,r.members.length,2);r.slots=new Map(r.members.map((m,i)=>[m.id,i]));r.activeWorld=resolveWorld(r.world,r.activeWorld);r.names=slotNames(r.members.map(m=>m.name),r.total);r.engine=createEngine(r.members.length,r.total,r.difficulty,r.activeWorld,r.names,r.ghosts,{off:r.off,flaps:r.flaps,dog:r.dog});r.acks=Array(r.members.length).fill(-1);r.status='playing';
   for(const [i,p] of r.members.entries()){p.seq=-1;p.applied=-1;p.queue=[];p.lastInput=t;tell(p.socket,{type:'start',slot:i,code:r.code,world:r.activeWorld})}
   broadcast(r,snapshot(r));return}
  if(msg.type==='input'&&r.status==='playing'){const slot=r.slots.get(m.id);if(slot===undefined||!Number.isSafeInteger(msg.seq)||msg.seq<0||msg.seq<=m.seq)return;if(msg.dir!==null&&(!Number.isInteger(msg.dir)||msg.dir<0||msg.dir>3))return;m.seq=msg.seq;m.lastInput=t;m.queue.push({seq:msg.seq,dir:msg.dir,bomb:msg.bomb===true,laser:msg.laser===true});
   // A burst beyond the queue drops the oldest movement, never a bomb or laser request.
   while(m.queue.length>MAX_QUEUE){const old=m.queue.shift();m.queue[0].bomb||=old.bomb;m.queue[0].laser||=old.laser}return}
 }
 function tick(){const t=now();frame++;
  if(frame%3600===0)for(const [k,m] of misses)if(t-m.at>=MISS_WINDOW)misses.delete(k);
  for(const r of rooms.values()){
   for(const m of [...r.members])if(!m.socket&&m.deadline<=t)remove(m);
   if(!rooms.has(r.code))continue;
   if(t-r.last>IDLE){for(const m of [...r.members]){tell(m.socket,{type:'error',error:'room_expired'});remove(m)}continue}
   if(r.status!=='playing')continue;
   for(const m of r.members){const slot=r.slots.get(m.id);if(slot===undefined)continue;if(!m.socket||t-m.lastInput>500){m.queue.length=0;r.engine.stop(slot);continue}
    // With no input waiting the cat keeps its last direction for this tick.
    const next=m.queue.shift();if(next){r.engine.input(slot,next);m.applied=next.seq}}
   r.engine.step();for(const m of r.members){const slot=r.slots.get(m.id);if(slot!==undefined)r.acks[slot]=m.applied}
   if(frame%2===0||r.engine.state==='ended'){const snap=snapshot(r);snap.events=r.engine.drainEvents();broadcast(r,snap);if(snap.data.state==='ended'){r.status='ended';publish(r)}}
  }
 }
 return {attach,detach,receive,tick,rooms,clients};
}

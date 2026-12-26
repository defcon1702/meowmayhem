import {randomBytes} from 'node:crypto';import {createEngine} from './engine.generated.mjs';
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',NAMES=['Cleo','Leo','Suri','Kiana'];
const MAX_ROOMS=64,MAX_CLIENTS=256,IDLE=20*60*1000;
export function createRoomService({now=()=>Date.now(),send=(c,msg)=>c.send(JSON.stringify(msg)),maxRooms=MAX_ROOMS}={}){
 const rooms=new Map(),clients=new Map();let frame=0;
 const tell=(c,msg)=>{try{send(c,msg)}catch{}};
 const fail=(c,error)=>tell(c,{type:'error',error});
 const info=r=>({type:'room',code:r.code,status:r.status,host:r.host,humans:r.members.map((c,i)=>({id:clients.get(c).id,cat:NAMES[i],slot:i})),total:r.total,difficulty:r.difficulty});
 const broadcast=(r,msg)=>{for(const c of r.members)tell(c,msg)};
 const publish=r=>broadcast(r,info(r));
 const code=()=>{let s;do{s=Array.from(randomBytes(6),v=>ALPHABET[v%ALPHABET.length]).join('')}while(rooms.has(s));return s};
 function leave(c){const u=clients.get(c);if(!u?.room)return;const r=rooms.get(u.room);u.room=null;if(!r)return;const slot=r.slots.get(c);if(r.status==='playing'&&slot!==undefined)r.engine.forfeit(slot);r.members=r.members.filter(x=>x!==c);r.slots.delete(c);if(!r.members.length){rooms.delete(r.code);return}if(r.host===u.id)r.host=clients.get(r.members[0]).id;if(r.status!=='playing')publish(r);else broadcast(r,{type:'presence',host:r.host,count:r.members.length});}
 function attach(c){if(clients.size>=MAX_CLIENTS)return false;clients.set(c,{id:randomBytes(8).toString('hex'),room:null,last:now(),lastInput:now(),seq:-1,rateAt:now(),count:0});tell(c,{type:'hello',id:clients.get(c).id,protocol:1});return true}
 function detach(c){leave(c);clients.delete(c)}
 function receive(c,msg){const u=clients.get(c);if(!u||!msg||typeof msg!=='object'||Array.isArray(msg))return;const t=now();if(t-u.rateAt>=1000){u.rateAt=t;u.count=0}if(++u.count>75)return;u.last=t;
  if(msg.type==='create'){if(u.room)return fail(c,'Du bist bereits in einem Raum');if(rooms.size>=maxRooms)return fail(c,'Alle Räume sind belegt');const r={code:code(),host:u.id,members:[c],slots:new Map(),status:'lobby',engine:null,total:4,difficulty:'normal',last:t};rooms.set(r.code,r);u.room=r.code;publish(r);return}
  if(msg.type==='join'){if(u.room)return fail(c,'Du bist bereits in einem Raum');const r=rooms.get(String(msg.code||'').trim().toUpperCase());if(!r||r.status==='playing')return fail(c,'Raum nicht verfügbar');if(r.members.length>=4)return fail(c,'Raum ist voll');r.members.push(c);r.total=Math.max(r.total,r.members.length);r.status='lobby';u.room=r.code;r.last=t;publish(r);return}
  if(msg.type==='leave'){leave(c);tell(c,{type:'left'});return}
  const r=rooms.get(u.room);if(!r)return fail(c,'Kein Raum');r.last=t;
  if(msg.type==='config'){if(u.id!==r.host||r.status==='playing')return;const total=Number(msg.total);if(Number.isInteger(total)&&total>=Math.max(2,r.members.length)&&total<=4)r.total=total;if(['easy','normal','hard'].includes(msg.difficulty))r.difficulty=msg.difficulty;publish(r);return}
  if(msg.type==='start'){if(u.id!==r.host||r.status==='playing')return;if(r.members.length<1)return;r.total=Math.max(r.total,r.members.length,2);r.slots=new Map(r.members.map((m,i)=>[m,i]));r.engine=createEngine(r.members.length,r.total,r.difficulty);r.status='playing';for(const [m,i] of r.slots){const v=clients.get(m);v.seq=-1;v.lastInput=t;tell(m,{type:'start',slot:i,code:r.code})}broadcast(r,{type:'snapshot',data:r.engine.snapshot(),events:[]});return}
  if(msg.type==='input'&&r.status==='playing'){const slot=r.slots.get(c);if(slot===undefined||!Number.isSafeInteger(msg.seq)||msg.seq<=u.seq)return; if(msg.dir!==null&&(!Number.isInteger(msg.dir)||msg.dir<0||msg.dir>3))return;u.seq=msg.seq;u.lastInput=t;r.engine.input(slot,{dir:msg.dir,bomb:msg.bomb===true,laser:msg.laser===true});return}
 }
 function tick(){const t=now();frame++;for(const r of rooms.values()){if(t-r.last>IDLE){for(const c of r.members){clients.get(c).room=null;tell(c,{type:'error',error:'Raum abgelaufen'})}rooms.delete(r.code);continue}if(r.status!=='playing')continue;for(const [c,i] of r.slots)if(t-clients.get(c).lastInput>500)r.engine.stop(i);r.engine.step();if(frame%2===0||r.engine.state==='ended'){const snap=r.engine.snapshot(),events=r.engine.drainEvents();broadcast(r,{type:'snapshot',data:snap,events});if(snap.state==='ended'){r.status='ended';publish(r)}}}}
 return {attach,detach,receive,tick,rooms,clients};
}

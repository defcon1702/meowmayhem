// Canonical arena identifiers shared by client and generated server.
// flaps: an arena may carry one pair of cat flaps, two tiles [x,y] that lead to each other. They lie on open crossings off the outer ring.
const WORLDS={
 'koi-sakura':{name:'Koi & Sakura',short:'Garten',color:'#91ad50',accent:'#f7a9c5'},
 'living-room':{name:'Wohnzimmer',short:'Wohnzimmer',color:'#c89563',accent:'#eaa3a0',flaps:[[2,4],[10,4]]},
 'vet-clinic':{name:'Tierarzt',short:'Tierarzt',color:'#90cdd1',accent:'#eaf4e5',flaps:[[6,2],[6,6]]},
 'midnight-matsuri':{name:'Midnight Matsuri',short:'Matsuri',color:'#417d91',accent:'#f8c46b'},
 'mochi-workshop':{name:'Mochi Workshop',short:'Mochi',color:'#9cceb4',accent:'#f0b3ad',flaps:[[4,2],[8,6]]}
};
const WORLD_IDS=Object.keys(WORLDS),DEFAULT_WORLD=WORLD_IDS[0];
function worldFlaps(id){return (WORLDS[id]?.flaps||[]).map(([x,y])=>({x,y}))}
function validWorld(id){return typeof id==='string'&&Object.hasOwn(WORLDS,id)}
function resolveWorld(id,previous=null){if(validWorld(id))return id;if(id==='random'){const pool=WORLD_IDS.filter(w=>w!==previous);return pool[Math.floor(Math.random()*pool.length)]}return DEFAULT_WORLD}
function worldSelectOptions(value,label=id=>id==='random'?'Zufall':WORLDS[id].name){return [...WORLD_IDS,'random'].map(id=>'<option value="'+id+'"'+(id===value?' selected':'')+'>'+label(id)+'</option>').join('')}

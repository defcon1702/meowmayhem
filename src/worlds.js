// Canonical arena identifiers shared by client and generated server.
const WORLDS={
 'koi-sakura':{name:'Koi & Sakura',short:'Garten',color:'#91ad50',accent:'#f7a9c5'},
 'living-room':{name:'Wohnzimmer',short:'Wohnzimmer',color:'#c89563',accent:'#eaa3a0'},
 'vet-clinic':{name:'Tierarzt',short:'Tierarzt',color:'#90cdd1',accent:'#eaf4e5'},
 'midnight-matsuri':{name:'Midnight Matsuri',short:'Matsuri',color:'#417d91',accent:'#f8c46b'},
 'mochi-workshop':{name:'Mochi Workshop',short:'Mochi',color:'#9cceb4',accent:'#f0b3ad'}
};
const WORLD_IDS=Object.keys(WORLDS),DEFAULT_WORLD=WORLD_IDS[0];
function validWorld(id){return typeof id==='string'&&Object.hasOwn(WORLDS,id)}
function resolveWorld(id,previous=null){if(validWorld(id))return id;if(id==='random'){const pool=WORLD_IDS.filter(w=>w!==previous);return pool[Math.floor(Math.random()*pool.length)]}return DEFAULT_WORLD}
function worldSelectOptions(value,label=id=>id==='random'?'Zufall':WORLDS[id].name){return [...WORLD_IDS,'random'].map(id=>'<option value="'+id+'"'+(id===value?' selected':'')+'>'+label(id)+'</option>').join('')}

// Bridge, part one. The shared rules and arenas are a module (shared/), bundled by build.mjs into MeowShared.
// Until the page's own scripts are modules too, its constants and pure functions are handed to them as globals here.
Object.assign(globalThis,MeowShared);
function worldSelectOptions(value,label=id=>id==='random'?'Zufall':WORLDS[id].name){return [...WORLD_IDS,'random'].map(id=>'<option value="'+id+'"'+(id===value?' selected':'')+'>'+label(id)+'</option>').join('')}

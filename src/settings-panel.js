// Settings screen, opened from the menu or from a paused round; "back" returns to where it was opened.
let settingsReturn='menu',settingsTab='audio',capturing=null,settingsNote='';
const SETTINGS_TABS=['audio','controls','display'];
function openSettings(){if(window.meowOnline?.active||!['menu','paused'].includes(state))return;settingsReturn=state;settingsNote='';state='settings';renderSettings()}
function closeSettings(){capturing=null;if(settingsReturn==='paused'){state='paused';renderPause()}else showMenu()}
function levelRow(kind){
 const s=settings[kind],level=s.on?s.level:0,name=t('set.'+kind);
 // iPhone and iPad ignore the volume of web audio elements; a slider there would do nothing.
 if(kind==='music'&&window.meowMusic&&!window.meowMusic.adjustable)return toggleRow('music',s.on);
 return '<label class="set-row"><span>'+name+'</span><input type="range" min="0" max="'+LEVEL_MAX+'" step="1" value="'+level+'" data-level="'+kind+'" aria-label="'+name+'"><span class="set-value" data-value="'+kind+'">'+(level*10)+' %</span></label>';
}
function toggleRow(name,on){return '<div class="set-row"><span>'+t('set.'+name)+'</span><button class="mode set-toggle '+(on?'active':'')+'" data-toggle="'+name+'" role="switch" aria-checked="'+on+'" aria-label="'+t('set.'+name)+'">'+t(on?'set.on':'set.off')+'</button></div>'}
function controlColumn(i){
 const connected=new Set(pads().map(p=>p.index)),p=settings.players[i],label='P'+(i+1);
 return '<div class="set-player"><strong>'+label+'</strong><label><select data-device="'+i+'" aria-label="'+label+' '+t('set.device')+'">'+DEVICES.map(d=>'<option value="'+d+'"'+(d===p.device?' selected':'')+'>'+(d.startsWith('pad')?(connected.has(+d[3])?'● ':'○ ')+t('set.device.pad',{n:+d[3]+1}):t('set.device.'+d))+'</option>').join('')+'</select></label><div class="key-list">'+KEY_ACTIONS.map(a=>'<div class="key-row"><span>'+t('set.key.'+a)+'</span><button class="key-bind" data-key="'+i+'.'+a+'"></button></div>').join('')+'</div></div>';
}
function renderSettings(focus=''){
 const body=settingsTab==='audio'?levelRow('music')+levelRow('sound')
  :settingsTab==='controls'?toggleRow('pads',settings.pads)+'<div class="settings set-players">'+controlColumn(0)+controlColumn(1)+'</div><p class="hint" role="status">'+(settingsNote||t('set.keys.hint'))+'</p><button class="btn" id="keysReset">'+t('set.keys.reset')+'</button>'
  :toggleRow('rumble',settings.rumble)+toggleRow('shake',settings.shake)+'<div class="set-row"><span>'+t('set.language')+'</span><button class="mode set-toggle" id="setLang" aria-label="'+t('aria.lang')+'">'+t('lang.other')+'</button></div>';
 $('overlay').hidden=false;const panel=$('panel');
 panel.innerHTML='<h1>'+t('set.title')+'</h1><div class="modes">'+SETTINGS_TABS.map(n=>'<button class="mode '+(n===settingsTab?'active':'')+'" data-tab="'+n+'" aria-pressed="'+(n===settingsTab)+'">'+t('set.tab.'+n)+'</button>').join('')+'</div><div class="set-body">'+body+'</div><button class="play" id="settingsBack">'+t('btn.back')+'</button>';
 const all=(sel,fn)=>panel.querySelectorAll(sel).forEach(fn),again=sel=>{capturing=null;settingsNote='';renderSettings(sel)};
 all('[data-tab]',b=>b.onclick=()=>{settingsTab=b.dataset.tab;again('[data-tab="'+settingsTab+'"]')});
 all('[data-level]',r=>{const kind=r.dataset.level;r.oninput=()=>{setLevel(kind,+r.value);panel.querySelector('[data-value="'+kind+'"]').textContent=+r.value*10+' %'};if(kind==='sound')r.onchange=()=>sound('pick')});
 all('[data-toggle]',b=>b.onclick=()=>{const n=b.dataset.toggle;if(n==='music')settings.music.on=!settings.music.on;else settings[n]=!settings[n];saveSettings();again('[data-toggle="'+n+'"]')});
 all('[data-device]',s=>s.onchange=()=>{setDevice(+s.dataset.device,s.value);again('[data-device="'+s.dataset.device+'"]')});
 all('[data-key]',b=>{
  const [i,action]=b.dataset.key.split('.'),active=capturing?.id===b.dataset.key,name=keyName(settings.players[i].keys[action]);
  // Key names can come from storage, so they are only ever set as text.
  b.textContent=active?t('set.key.press'):name;b.classList.toggle('active',active);b.setAttribute('aria-label','P'+(+i+1)+' '+t('set.key.'+action)+': '+b.textContent);
  b.onclick=()=>{if(active){again('[data-key="'+b.dataset.key+'"]');return}capturing={id:b.dataset.key,player:+i,action};settingsNote=t('set.key.pressHint');renderSettings('[data-key="'+b.dataset.key+'"]')};
 });
 if($('keysReset'))$('keysReset').onclick=()=>{resetControls();again('#keysReset')};
 if($('setLang'))$('setLang').onclick=()=>setLang(LANG==='de'?'en':'de');
 $('settingsBack').onclick=closeSettings;
 if(focus)panel.querySelector(focus)?.focus();
}
// The next key press belongs to the binding that is being changed.
function captureKey(e){
 e.preventDefault();if(e.repeat)return;
 const {id,player,action}=capturing;
 if(e.code==='Escape'){capturing=null;settingsNote=''}
 else{const done=bindKey(player,action,e.code,e.key);if(!done)settingsNote=t('set.key.refused');else{capturing=null;settingsNote=done.swapped?t('set.key.swapped',{p:'P'+(done.swapped.player+1),action:t('set.key.'+done.swapped.action)}):t('set.key.saved')}}
 renderSettings('[data-key="'+id+'"]');
}

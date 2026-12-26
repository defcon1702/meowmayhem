// Independent, looped soundtrack. No network dependency for an embedded track.
// Local users can select an authorized music file when the build has no track.
(function(){
 const button=document.getElementById('music'),picker=document.getElementById('musicFile');
 const track=new Audio();track.loop=true;track.preload='metadata';track.volume=.37;
 let enabled=true,available=false,objectURL=null,request=0,source='';
 const show=()=>{button.textContent=t(available?(enabled?'btn.music.on':'btn.music.off'):'btn.music.load');button.setAttribute('aria-pressed',String(available&&enabled));button.setAttribute('aria-label',t(available?'aria.music.toggle':'aria.music.load'))};
 const sync=()=>{const token=++request;if(!available||!enabled||state!=='playing'){track.pause();return;}try{const result=track.play();if(result?.catch)result.catch(()=>{if(token===request)track.pause()})}catch(e){}};
 const setSource=(url,usable)=>{track.pause();if(objectURL&&url!==objectURL){URL.revokeObjectURL(objectURL);objectURL=null}source=url;available=usable;track.src=url;show();if(usable)sync()};
 track.addEventListener('error',()=>{available=false;show()});
 if(ASSETS.music)setSource(ASSETS.music,true);
 else if(location.protocol==='https:'||location.protocol==='http:'){
  // Optional same-origin file on a static webspace. Mark as available only after decoding begins.
  const url=new URL('arena.mp3',location.href).href;track.addEventListener('loadedmetadata',()=>{if(source===url&&!available){available=true;show();sync()}});setSource(url,false);
 }
 button.onclick=()=>{if(!available){picker.click();return}enabled=!enabled;show();sync()};
 picker.onchange=()=>{const file=picker.files?.[0];if(!file)return;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(file);enabled=true;setSource(objectURL,true);picker.value=''};
 // A click/keypress also unlocks autoplay if the match began via a gamepad.
 document.addEventListener('pointerdown',()=>{if(available&&enabled&&state==='playing'&&track.paused)sync()});
 document.addEventListener('keydown',()=>{if(available&&enabled&&state==='playing'&&track.paused)sync()});
 let prevState='',prevWorld='',base=ASSETS.music;const watch=()=>{const id=typeof activeWorld==='string'?activeWorld:'koi-sakura';if(id!==prevWorld){prevWorld=id;const url=ASSETS.worldMusic?.[id]||base;if(url&&url!==source&&!objectURL)setSource(url,true)}if(state!==prevState){prevState=state;if(state==='playing')sync();else track.pause()}requestAnimationFrame(watch)};
 window.addEventListener('pagehide',()=>track.pause());show();onLang(show);requestAnimationFrame(watch);
})();

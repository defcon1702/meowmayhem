const vm=require('node:vm');const fs=require('node:fs');const assert=require('node:assert/strict');
let frames=[],audio,plays=0,pauses=0,clicks=0;
const button={textContent:'',setAttribute(){}};const picker={click(){clicks++}};
class Audio{constructor(){audio=this;this.paused=true;this.events={}}addEventListener(k,f){this.events[k]=f}play(){this.paused=false;plays++;return Promise.resolve()}pause(){this.paused=true;pauses++}}
const ctx=vm.createContext({document:{getElementById:id=>id==='music'?button:picker,addEventListener(){}},window:{addEventListener(){}},Audio,URL,location:{protocol:'file:'},ASSETS:{music:'data:audio/mpeg;base64,abc'},state:'menu',requestAnimationFrame:f=>frames.push(f)});
const code=fs.readFileSync(require('node:path').join(__dirname,'../src/i18n.js'),'utf8')+'\n'+fs.readFileSync(require('node:path').join(__dirname,'../src/music.js'),'utf8');vm.runInContext(code,ctx);
assert.equal(button.textContent,'MUSIK AN');assert.equal(audio.loop,true);assert.equal(audio.paused,true);ctx.state='playing';frames.shift()();assert.equal(audio.paused,false);
button.onclick();assert.equal(button.textContent,'MUSIK AUS');assert.equal(audio.paused,true);button.onclick();assert.equal(audio.paused,false);ctx.state='paused';frames.shift()();assert.equal(audio.paused,true);ctx.state='playing';frames.shift()();assert.equal(audio.paused,false);
ctx.state='ended';frames.shift()();assert.equal(audio.paused,true);audio.events.error();assert.equal(button.textContent,'MUSIK LADEN');button.onclick();assert.equal(clicks,1);assert.ok(plays>=3);assert.ok(pauses>=3);console.log('PASS music: loop, toggle, round lifecycle, load error and file selection.');

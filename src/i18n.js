// Two languages, one dictionary. German is the reference; a key missing in English falls back to German.
// The shared rules and the server never send sentences, only messages like {k:'win.cat',name:'Cleo'}; say() turns them into text here.
const I18N={
 de:{
  'btn.sound.on':'SOUND AN','btn.sound.off':'SOUND AUS','aria.sound':'Sound umschalten',
  'btn.music.on':'MUSIK AN','btn.music.off':'MUSIK AUS','btn.music.load':'MUSIK LADEN','aria.music.toggle':'Musik umschalten','aria.music.load':'Musikdatei auswählen',
  'btn.rumble.on':'RUMBLE AN','btn.rumble.off':'RUMBLE AUS','aria.rumble':'Rumble und Screen Shake umschalten',
  'btn.pause':'Ⅱ Pause','btn.resume':'▶ Weiter','btn.menu':'Menü','btn.back':'← Zurück','btn.toMenu':'Zum Menü',
  'aria.board':'Spielarena','controls.pad':'Stick/D-Pad · A Knäuel · X Laser',
  'pads.off':'○ Gamepads aus','pads.none':'○ Kein Controller','pads.some':'● {n} Controller verbunden',
  'credit.by':'Vom Macher von','credit.imprint':'Impressum','credit.privacy':'Datenschutz',
  'legend.ball':'Knäuel','legend.range':'Reichweite','legend.fish':'Heilung','legend.speed':'Tempo','legend.laser':'Laser',
  'lang.other':'English','aria.lang':'Sprache wechseln: Englisch',
  'team.0':'Team Rosa','team.1':'Team Blau','team.0.tag':'ROSA','team.1.tag':'BLAU',
  'mode.solo':'Solo','mode.coop':'Koop','mode.versus':'Versus','mode.online':'Online',
  'mode.solo.hint':'1 Spieler','mode.coop.hint':'2 im Team','mode.versus.hint':'2 Spieler',
  'rank.eyebrow':'Lokale Bestenliste','rank.title':'Rangliste','rank.rounds':'{n} Runden','rank.draws':'{n} Remis','rank.wins':'Siege',
  'rank.saved':'Lokal gespeichert','rank.session':'Nur diese Sitzung','rank.hint':'D-Pad Modus / B zurück',
  'menu.arena':'Arena · D-Pad ↑↓','menu.title':'Ready, set, meow!','menu.cpu':'CPU-Gegner','menu.difficulty':'Schwierigkeit',
  'difficulty.easy':'Entspannt','difficulty.normal':'Normal','difficulty.hard':'Wild',
  'menu.start':'▶ Runde starten','menu.hint':'A Runde starten · X Rangliste · D-Pad ←→ Modus / ↑↓ Arena',
  'world.random':'Zufall','world.koi-sakura':'Koi & Sakura','world.koi-sakura.short':'Garten','world.living-room':'Wohnzimmer','world.living-room.short':'Wohnzimmer',
  'world.vet-clinic':'Tierarzt','world.vet-clinic.short':'Tierarzt','world.midnight-matsuri':'Midnight Matsuri','world.midnight-matsuri.short':'Matsuri',
  'world.mochi-workshop':'Mochi Workshop','world.mochi-workshop.short':'Mochi',
  'start.coop':'Team Rosa gegen Team Blau!','start.go':'Los geht’s!',
  'pause.eyebrow':'Pause','pause.title':'Kurzes Nickerchen?','pause.text':'Die Katzen warten auf dich.','pause.resume':'▶ Weiterspielen',
  'pause.padLost':'Das Gamepad von {p} ist getrennt.',
  'set.title':'Einstellungen','set.tab.audio':'Audio','set.tab.controls':'Steuerung','set.tab.display':'Anzeige','set.on':'AN','set.off':'AUS',
  'set.music':'Musik','set.sound':'Effekte','set.pads':'Gamepads','set.rumble':'Gamepad-Vibration','set.shake':'Bildwackeln','set.language':'Sprache',
  'set.device':'Eingabegerät','set.device.auto':'Automatisch','set.device.keyboard':'Nur Tastatur','set.device.pad':'Gamepad {n}',
  'set.key.up':'Hoch','set.key.left':'Links','set.key.down':'Runter','set.key.right':'Rechts','set.key.bomb':'Knäuel','set.key.laser':'Laser',
  'set.keys.hint':'Taste anklicken, um sie neu zu belegen.','set.keys.reset':'Standard wiederherstellen','set.key.press':'TASTE?','set.key.pressHint':'Neue Taste drücken. Escape bricht ab.',
  'set.key.saved':'Gespeichert.','set.key.swapped':'Getauscht mit {p} · {action}.','set.key.refused':'Diese Taste geht nicht. Bitte eine andere drücken.',
  'result.eyebrow':'Runde beendet','result.team':'Teamwertung','result.quiet':'{world} ist wieder ruhig.','result.again':'↻ Revanche',
  'hud.round':'RUNDE','hud.free':'Frei','hud.you':'DU','hud.cap':'K','hud.range':'R',
  'error.art':'Die Spielgrafiken konnten nicht geladen werden.',
  'toast.laser':'Laserpointer!','toast.out':'{name} hat genug Wollchaos!','toast.dog':'Wuff! Ein Hund ist unterwegs!',
  'pickup.range':'{name} · Reichweite +','pickup.cap':'{name} · Knäuel +','pickup.speed':'{name} · Zoomies!','pickup.fish':'{name} · Fischsnack','pickup.laser':'{name} · Laserpointer geladen',
  'win.draw':'Unentschieden!','win.team0':'Team Rosa gewinnt!','win.team1':'Team Blau gewinnt!','win.cat':'{name} gewinnt!',
  'online.lost.eyebrow':'Verbindung unterbrochen','online.lost.title':'Katze auf Abwegen!','online.lost.text':'Dein Platz bleibt kurz reserviert. Wir verbinden dich erneut.',
  'online.connecting':'Verbinde …','online.expired':'Sitzung abgelaufen. Bitte einem Raum erneut beitreten.','online.closed':'Verbindung getrennt.',
  'online.needsServer':'Online benötigt den Webspace mit Gameserver.','online.unreachable':'Gameserver nicht erreichbar.','online.outdated':'Neue Version verfügbar. Bitte die Seite neu laden.',
  'online.eyebrow':'Online Multiplayer','online.title':'Privater Raum','online.text':'Spiele mit bis zu vier Katzen.','online.create':'Raum erstellen','online.join':'Beitreten',
  'online.code':'Raumcode','online.code.placeholder':'RAUMCODE','online.code.invalid':'Bitte 6 Zeichen eingeben.','online.code.copy':'Code kopieren','online.code.copied':'Code kopiert.','online.code.show':'Code: {code}',
  'online.noServer':'Online-Modus benötigt Gameserver.','online.slot.reconnect':'Reconnect','online.slot.online':'Online',
  'online.cats':'Katzen','online.cpu':'CPU-Stärke','online.arena':'Arena','online.arenaIs':'Arena: {world}','online.waitHost':'Warte auf den Gastgeber.','online.leave':'← Verlassen',
  'online.result.eyebrow':'Online · Runde beendet','online.room':'Raum {code}','online.peerReconnect':'Mitspieler verbindet sich erneut …',
  'err.in_room':'Du bist bereits in einem Raum','err.session_expired':'Sitzung abgelaufen','err.rooms_full':'Alle Räume sind belegt','err.room_unavailable':'Raum nicht verfügbar',
  'err.room_full':'Raum ist voll','err.no_room':'Kein Raum','err.wait_players':'Warte auf die Verbindung der Mitspieler.','err.room_expired':'Raum abgelaufen',
  'share.first-win':'Erster Sieg!','share.streak':'Siegesserie!','share.flawless':'Makellos!','share.last-heart':'Auf der letzten Pfote!','share.wild':'Wild gewonnen!','share.full-house':'Volle Bude!','share.new-arena':'Arena erobert!',
  'share.format.portrait':'Hochformat','share.format.story':'Story','share.format.wide':'Quer',
  'share.heart':'1 Herz','share.hearts':'{n} Herzen','share.view':'Siegerkarte ansehen','share.share':'Teilen','share.title':'Siegerkarte','share.save':'Bild speichern','share.copy':'Link kopieren',
  'share.optout':'Nicht mehr anbieten','share.optout.done':'Die Siegerkarte wird nicht mehr hervorgehoben.','share.note':'Für Instagram und TikTok: Bild speichern und in der App hochladen.',
  'share.failed':'Die Siegerkarte konnte nicht gezeichnet werden.','share.saved':'Bild gespeichert.','share.copied':'Link kopiert.','share.aria':'Siegerkarte: {text}'
 },
 en:{
  'btn.sound.on':'SOUND ON','btn.sound.off':'SOUND OFF','aria.sound':'Toggle sound',
  'btn.music.on':'MUSIC ON','btn.music.off':'MUSIC OFF','btn.music.load':'LOAD MUSIC','aria.music.toggle':'Toggle music','aria.music.load':'Choose a music file',
  'btn.rumble.on':'RUMBLE ON','btn.rumble.off':'RUMBLE OFF','aria.rumble':'Toggle rumble and screen shake',
  'btn.pause':'Ⅱ Pause','btn.resume':'▶ Resume','btn.menu':'Menu','btn.back':'← Back','btn.toMenu':'To menu',
  'aria.board':'Game arena','controls.pad':'Stick/D-pad · A yarn · X laser',
  'pads.off':'○ Gamepads off','pads.none':'○ No controller','pads.some':'● Controllers connected: {n}',
  'credit.by':'From the maker of','credit.imprint':'Legal notice','credit.privacy':'Privacy',
  'legend.ball':'Yarn','legend.range':'Range','legend.fish':'Heal','legend.speed':'Speed','legend.laser':'Laser',
  'lang.other':'Deutsch','aria.lang':'Switch language: German',
  'team.0':'Team Pink','team.1':'Team Blue','team.0.tag':'PINK','team.1.tag':'BLUE',
  'mode.solo':'Solo','mode.coop':'Co-op','mode.versus':'Versus','mode.online':'Online',
  'mode.solo.hint':'1 player','mode.coop.hint':'2 as a team','mode.versus.hint':'2 players',
  'rank.eyebrow':'Local leaderboard','rank.title':'Leaderboard','rank.rounds':'Rounds: {n}','rank.draws':'Draws: {n}','rank.wins':'Wins',
  'rank.saved':'Saved locally','rank.session':'This session only','rank.hint':'D-pad mode / B back',
  'menu.arena':'Arena · D-pad ↑↓','menu.title':'Ready, set, meow!','menu.cpu':'CPU opponents','menu.difficulty':'Difficulty',
  'difficulty.easy':'Relaxed','difficulty.normal':'Normal','difficulty.hard':'Wild',
  'menu.start':'▶ Start round','menu.hint':'A start round · X leaderboard · D-pad ←→ mode / ↑↓ arena',
  'world.random':'Random','world.koi-sakura':'Koi & Sakura','world.koi-sakura.short':'Garden','world.living-room':'Living Room','world.living-room.short':'Lounge',
  'world.vet-clinic':'Vet Clinic','world.vet-clinic.short':'Vet','world.midnight-matsuri':'Midnight Matsuri','world.midnight-matsuri.short':'Matsuri',
  'world.mochi-workshop':'Mochi Workshop','world.mochi-workshop.short':'Mochi',
  'start.coop':'Team Pink vs Team Blue!','start.go':'Let’s go!',
  'pause.eyebrow':'Pause','pause.title':'Quick catnap?','pause.text':'The cats are waiting for you.','pause.resume':'▶ Keep playing',
  'pause.padLost':'The gamepad of {p} is disconnected.',
  'set.title':'Settings','set.tab.audio':'Audio','set.tab.controls':'Controls','set.tab.display':'Display','set.on':'ON','set.off':'OFF',
  'set.music':'Music','set.sound':'Effects','set.pads':'Gamepads','set.rumble':'Gamepad rumble','set.shake':'Screen shake','set.language':'Language',
  'set.device':'Input device','set.device.auto':'Automatic','set.device.keyboard':'Keyboard only','set.device.pad':'Gamepad {n}',
  'set.key.up':'Up','set.key.left':'Left','set.key.down':'Down','set.key.right':'Right','set.key.bomb':'Yarn ball','set.key.laser':'Laser',
  'set.keys.hint':'Click a key to change it.','set.keys.reset':'Restore defaults','set.key.press':'KEY?','set.key.pressHint':'Press the new key. Escape cancels.',
  'set.key.saved':'Saved.','set.key.swapped':'Swapped with {p} · {action}.','set.key.refused':'This key cannot be used. Please press another one.',
  'result.eyebrow':'Round over','result.team':'Team score','result.quiet':'{world} is quiet again.','result.again':'↻ Rematch',
  'hud.round':'ROUND','hud.free':'Open','hud.you':'YOU','hud.cap':'Y','hud.range':'R',
  'error.art':'The game graphics could not be loaded.',
  'toast.laser':'Laser pointer!','toast.out':'{name} has had enough yarn chaos!','toast.dog':'Woof! A dog is on the loose!',
  'pickup.range':'{name} · Range +','pickup.cap':'{name} · Yarn +','pickup.speed':'{name} · Zoomies!','pickup.fish':'{name} · Fish snack','pickup.laser':'{name} · Laser pointer loaded',
  'win.draw':'It’s a draw!','win.team0':'Team Pink wins!','win.team1':'Team Blue wins!','win.cat':'{name} wins!',
  'online.lost.eyebrow':'Connection lost','online.lost.title':'Cat gone astray!','online.lost.text':'Your seat is held for a moment. We are reconnecting you.',
  'online.connecting':'Connecting …','online.expired':'Session expired. Please join a room again.','online.closed':'Disconnected.',
  'online.needsServer':'Online needs the hosted site with its game server.','online.unreachable':'Game server unreachable.','online.outdated':'New version available. Please reload the page.',
  'online.eyebrow':'Online multiplayer','online.title':'Private room','online.text':'Play with up to four cats.','online.create':'Create room','online.join':'Join',
  'online.code':'Room code','online.code.placeholder':'ROOM CODE','online.code.invalid':'Please enter 6 characters.','online.code.copy':'Copy code','online.code.copied':'Code copied.','online.code.show':'Code: {code}',
  'online.noServer':'Online mode needs a game server.','online.slot.reconnect':'Reconnect','online.slot.online':'Online',
  'online.cats':'Cats','online.cpu':'CPU strength','online.arena':'Arena','online.arenaIs':'Arena: {world}','online.waitHost':'Waiting for the host.','online.leave':'← Leave',
  'online.result.eyebrow':'Online · Round over','online.room':'Room {code}','online.peerReconnect':'A player is reconnecting …',
  'err.in_room':'You are already in a room','err.session_expired':'Session expired','err.rooms_full':'All rooms are taken','err.room_unavailable':'Room not available',
  'err.room_full':'Room is full','err.no_room':'No room','err.wait_players':'Waiting for the other players to connect.','err.room_expired':'Room expired',
  'share.first-win':'First win!','share.streak':'Winning streak!','share.flawless':'Flawless!','share.last-heart':'On the last paw!','share.wild':'Won on Wild!','share.full-house':'Full house!','share.new-arena':'Arena conquered!',
  'share.format.portrait':'Portrait','share.format.story':'Story','share.format.wide':'Wide',
  'share.heart':'1 heart','share.hearts':'{n} hearts','share.view':'View winner card','share.share':'Share','share.title':'Winner card','share.save':'Save image','share.copy':'Copy link',
  'share.optout':'Don’t offer again','share.optout.done':'The winner card will no longer be highlighted.','share.note':'For Instagram and TikTok: save the image and upload it in the app.',
  'share.failed':'The winner card could not be drawn.','share.saved':'Image saved.','share.copied':'Link copied.','share.aria':'Winner card: {text}'
 }
};
const LANGS=Object.keys(I18N),LANG_KEY='meow-mayhem.lang';
// Order: explicit ?lang=, the stored choice, an English page (/en/), then the browser language. Anything not German reads English.
function detectLang(){
 try{const q=new URLSearchParams(location.search).get('lang');if(LANGS.includes(q))return q}catch(e){}
 try{const s=window.localStorage.getItem(LANG_KEY);if(LANGS.includes(s))return s}catch(e){}
 try{if(document.documentElement.lang==='en')return 'en';return /^de\b/i.test(navigator.language||'de')?'de':'en'}catch(e){return 'de'}
}
let LANG=detectLang();
const langListeners=[];
function t(key,vars){const s=I18N[LANG][key]??I18N.de[key]??key;return vars?s.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??''):s}
// Text for a message from the rules or the server; plain strings pass through.
function say(m){return m&&typeof m==='object'?t(String(m.k),m):String(m??'')}
function worldName(id){return t('world.'+id)}
function worldShort(id){return t('world.'+id+'.short')}
function applyStaticText(root=document){
 if(!root.querySelectorAll)return;
 root.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n)});
 root.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
 root.querySelectorAll('[data-i18n-placeholder]').forEach(el=>el.setAttribute('placeholder',t(el.dataset.i18nPlaceholder)));
}
function onLang(fn){langListeners.push(fn)}
function setLang(next){if(!LANGS.includes(next))return;LANG=next;try{window.localStorage.setItem(LANG_KEY,next)}catch(e){}if(document.documentElement)document.documentElement.lang=next;applyStaticText();for(const fn of langListeners)fn(next)}
if(document.documentElement)document.documentElement.lang=LANG;applyStaticText();

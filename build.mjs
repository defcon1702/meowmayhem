import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
// Runtime art is the WebP copy in assets/game (cwebp -q 92 -alpha_q 100 of the PNG originals in assets/concepts).
const data=p=>'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/game',p)).toString('base64');
// package.json is the only place the version is written; the page and the server receive it here.
const version=JSON.parse(read('package.json')).version;
// Absolute address for canonical link and link previews; relative paths do not work there.
const site=(process.env.SITE_URL||'https://meow.mycatisfat.de').replace(/\/+$/,'');
const favicon='data:image/png;base64,'+fs.readFileSync(path.join(root,'assets/web/favicon.png')).toString('base64');
const font='data:font/ttf;base64,'+fs.readFileSync(path.join(root,'assets/fonts/meow-pixel.ttf')).toString('base64');
const musicFile=['mp3','ogg','wav'].map(ext=>({ext,p:path.join(root,'assets/audio/arena.'+ext)})).find(f=>fs.existsSync(f.p));
const music=musicFile?'data:audio/'+({mp3:'mpeg',ogg:'ogg',wav:'wav'}[musicFile.ext])+';base64,'+fs.readFileSync(musicFile.p).toString('base64'):'';
const worldIds=['living-room','vet-clinic','midnight-matsuri','mochi-workshop'];
const worldMusic=Object.fromEntries(worldIds.map(id=>{const ext=['mp3','ogg','wav'].find(ext=>fs.existsSync(path.join(root,'assets/audio/worlds',id+'.'+ext)));if(!ext)throw Error('Missing arena soundtrack: '+id);return [id,'data:audio/'+({mp3:'mpeg',ogg:'ogg',wav:'wav'}[ext])+';base64,'+fs.readFileSync(path.join(root,'assets/audio/worlds',id+'.'+ext)).toString('base64')]}));
const worldImages={'midnight-matsuri':data('midnight-matsuri.webp'),'mochi-workshop':data('mochi-workshop.webp')};
const png=p=>'data:image/png;base64,'+fs.readFileSync(path.join(root,p)).toString('base64');
// Winner card art is tiny, lossless pixel art; it stays PNG.
const shareArt={logo:png('assets/share/logo-meow-mayhem.png'),frames:Object.fromEntries(['koi-sakura',...worldIds].map(id=>[id,png('assets/share/frames/frame-'+id+'.png')]))};
const html=read('src/index.template.html').replace('__FONT__',font).replace('__CATS__',data('cat-cast-directions-v4.webp')).replace('__TILES__',data('garden-atlas-concept.webp')).replace('__GARDEN__',data('koi-sakura.webp')).replace('__MUSIC__',music).replace('__WORLD_MUSIC__',JSON.stringify(worldMusic)).replace('__WORLD_IMAGES__',JSON.stringify(worldImages)).replace('__SHARE_ART__',JSON.stringify(shareArt)).replace('__GAME_JS__',()=>read('src/worlds.js')+'\n'+read('src/rules.js')+'\n'+read('src/world-art.js')+'\n'+read('src/game.js')+'\n'+read('src/online.js')+'\n'+read('src/share.js')+'\n'+read('src/music.js')+'\n'+read('src/pixel-ui.js')).replaceAll('__VERSION__',()=>version).replaceAll('__SITE_URL__',()=>site).replace('__FAVICON__',()=>favicon);
fs.mkdirSync(path.join(root,'dist'),{recursive:true});fs.writeFileSync(path.join(root,'dist/index.html'),html);
for(const f of ['favicon.png','apple-touch-icon.png','og.jpg'])fs.copyFileSync(path.join(root,'assets/web',f),path.join(root,'dist',f));
fs.writeFileSync(path.join(root,'server/engine.generated.mjs'),read('server/engine.template.mjs').replace('__VERSION__',()=>version).replace('__WORLDS__',()=>read('src/worlds.js')).replace('__RULES__',()=>read('src/rules.js').replace(/^'use strict';\n/,'')));
console.log('Build ready:', Math.round(Buffer.byteLength(html)/1024)+' KiB');

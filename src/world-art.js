// Original pixel-art environment renderer. All coordinates are native pixels.
const ARENA_PALETTES={
 'living-room':{base:'#bd895d',alt:'#d3a16f',line:'#9e704e',light:'#ebbf8c',shadow:'#6b413e',wall:'#ab6c75',trim:'#f1b8a2'},
 'vet-clinic':{base:'#a4d5d7',alt:'#c7e6df',line:'#79afb7',light:'#eef5e5',shadow:'#487381',wall:'#6e9aab',trim:'#d8ebdf'},
 'midnight-matsuri':{base:'#3d7892',alt:'#39708b',line:'#2b4e76',light:'#5997a4',shadow:'#212746',wall:'#493568',trim:'#ecb16b'},
 'mochi-workshop':{base:'#a9d8bd',alt:'#ffcab2',line:'#8cb5a2',light:'#eff2d4',shadow:'#714d57',wall:'#a66d63',trim:'#f5b2a1'}
};
function pixelRect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function block(c,x,y,w,h,body,top,dark,edge,front=7){
 const r=(a,b,d,e,f)=>pixelRect(c,x+a,y+b,d,e,f);
 r(2,0,w-4,h,dark);r(0,2,w,h-4,dark);r(2,2,w-4,h-4,body);r(3,2,w-6,h-front-2,top);
 r(3,2,w-6,1,edge);r(2,3,1,h-6,edge);r(3,h-front,w-6,1,dark);r(3,h-3,w-6,1,body);r(w-3,3,1,h-6,dark);
}
function cushion(c,x,y,body='#c36682',light='#efafad',dark='#663d5c'){
 block(c,x,y,24,19,body,light,dark,'#ffe0c4',5);pixelRect(c,x+5,y+5,3,2,body);pixelRect(c,x+16,y+5,3,2,body);pixelRect(c,x+11,y+10,2,2,dark);
}
function boxArt(c,x,y,body='#bc854c',top='#e4b772',dark='#74503e'){
 block(c,x,y,24,23,body,top,dark,'#f8deb0',8);
 pixelRect(c,x+10,y+2,4,13,'#f2dfb6');pixelRect(c,x+10,y+15,4,5,'#c79861');pixelRect(c,x+4,y+17,5,1,dark);pixelRect(c,x+5,y+19,3,1,dark);
}
// Obstacle sheet (tools/obstacle_sprites.py): one row of 32 px cells per arena, column 0 solid, the others breakable.
// pick() spreads the breakable ones over the board; the choice is only a matter of looks.
const OBSTACLES={
 'koi-sakura':{row:0,kinds:2,pick:(x,y)=>(x+y)%3?1:0},
 'living-room':{row:1,kinds:3,pick:(x,y)=>(x+y)%3},
 'vet-clinic':{row:2,kinds:2,pick:(x,y)=>(x+y*3)%2},
 'midnight-matsuri':{row:3,kinds:1,pick:()=>0},
 'mochi-workshop':{row:4,kinds:2,pick:(x,y)=>(x*2+y)%3?0:1}
};
function drawObstacles(c,id,grid){
 const o=OBSTACLES[id];
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const type=grid[y][x];if(!type)continue;
  const px=OX+x*TILE,py=OY+y*TILE;pixelRect(c,px+2,py+27,28,4,'#20192d55');
  c.drawImage(imgs.obstacles,(type===1?0:1+o.pick(x,y))*32,o.row*32,32,32,px,py-2,32,32);
 }
}
function roomFrame(c,id,p){
 const r=(x,y,w,h,col)=>pixelRect(c,x,y,w,h,col);
 r(0,0,W,H,p.shadow);r(0,0,W,OY-4,p.wall);
 // Wallpaper paneling, wood or white skirting, and inset wall edges.
 for(let x=0;x<W;x+=16){r(x,2,8,34,id==='living-room'?'#bc7f86':'#86b4bd');r(x+1,2,1,33,'#ffffff22')}
 r(0,36,W,8,p.shadow);r(0,36,W,2,p.trim);r(0,40,W,2,'#ffffff28');
 r(0,OY,OX,ROWS*TILE,p.wall);r(OX+COLS*TILE,OY,OX,ROWS*TILE,p.wall);r(0,OY+ROWS*TILE,W,H-(OY+ROWS*TILE),p.shadow);
 for(let y=OY;y<OY+ROWS*TILE;y+=14){r(3,y,23,11,p.wall);r(W-26,y,23,11,p.wall);r(3,y+1,20,1,p.trim);r(W-26,y+1,20,1,p.trim)}
 r(26,OY,5,ROWS*TILE,p.trim);r(W-31,OY,5,ROWS*TILE,p.trim);
 // The furniture along the wall was laid out for a width of 428 and stays centred.
 const mid=(W-428)/2,floor=OY+ROWS*TILE,mr=(x,...a)=>r(x+mid,...a),mb=(x,...a)=>block(c,x+mid,...a);
 if(id==='living-room'){
  // Window with curtains, framed paw portrait, sofa and shelving.
  mb(35,3,73,30,'#92666d','#f1c7b1','#754655','#ffdfb9',5);
  mr(42,8,59,19,'#a0c9cb');mr(46,8,2,19,'#eef2dc');mr(69,8,2,19,'#eef2dc');mr(42,17,59,2,'#eef2dc');mr(42,22,59,5,'#94b99c');
  for(let i=0;i<5;i++){mr(35+i*2,4,2,26,i%2?'#a95b73':'#e08a9c');mr(97+i*2,4,2,26,i%2?'#a95b73':'#e08a9c')}
  mb(151,1,116,36,'#985a71','#cd8d93','#663e54','#f4beaa',11);
  for(let i=0;i<3;i++){mb(157+i*35,6,33,23,'#a7657b','#e2a2a3','#885269','#f5c2ae',6)}
  mb(146,14,12,21,'#a7657b','#d995a0','#663e54','#f4beaa',7);mb(261,14,12,21,'#a7657b','#d995a0','#663e54','#f4beaa',7);
  mb(319,2,55,34,'#936249','#c99667','#65443e','#f2ca93',5);
  for(let i=0;i<5;i++)mr(324+i*8,6+(i%2)*2,6,18,['#a0b7a5','#cb7382','#d5aa64'][i%3]);mr(322,25,48,3,'#68483e');
  for(let y=60;y<floor-11;y+=65){cushion(c,3,y,'#b86a83','#e5a0a9','#75435c');boxArt(c,W-27,y+6)}
  for(let x=36;x<W-28;x+=22){r(x,floor+4,18,24,'#a96d83');r(x+2,floor+6,14,19,'#d5a39b');r(x+5,floor+10,8,10,'#f0c4a4')}r(15,floor+1,W-30,3,'#f2c2a8');
 }else{
  // Reception desk, medicine cabinets and a prominent clinic cross.
  mb(30,3,76,33,'#729ca7','#d4e5e0','#466674','#eef8e8',15);
  for(let i=0;i<4;i++){mr(35+i*17,7,15,13,'#b7d7d1');mr(37+i*17,9,4,7,'#e5f1d9');mr(43+i*17,11,5,5,'#b77f91')}
  mb(145,5,137,33,'#729daa','#c2e0d9','#3a6477','#f7f8e6',16);mr(157,7,112,7,'#e7f2dc');mr(196,21,35,13,'#e2efe2');mr(211,22,5,11,'#bd7187');mr(207,25,13,5,'#bd7187');
  mb(321,4,78,32,'#6e9ca8','#d7e9dd','#456978','#f6f7df',12);mr(329,7,62,15,'#527c8e');mr(333,9,54,10,'#b9ded7');mr(348,11,24,6,'#eff3d9');
  for(let y=61;y<floor-6;y+=58){block(c,4,y,23,24,'#6293a2','#b1d5d0','#486b7a','#ecf5dc',8);r(10,y+6,10,2,'#fff8df');block(c,W-27,y,23,23,'#7da9b1','#d2e8de','#466674','#f8f5db',10);r(W-17,y+7,3,10,'#cb7a88');r(W-20,y+10,9,3,'#cb7a88')}
  for(let x=34;x<W-30;x+=26){block(c,x,floor+3,24,24,'#699ba6','#bce0d4','#486e7c','#edf7e2',8)}
 }
}
function drawAlternateWorld(c,id,grid,img,art){
 const p=ARENA_PALETTES[id];if(!p)return;c.imageSmoothingEnabled=false;
 const r=(x,y,w,h,col)=>pixelRect(c,x,y,w,h,col);
 if(img){
  const upper=id==='midnight-matsuri'?119:120,top=id==='midnight-matsuri'?224:234,bottom=id==='midnight-matsuri'?987:1046,left=id==='midnight-matsuri'?101:75,right=id==='midnight-matsuri'?1345:1370;
  r(0,0,W,H,p.shadow);c.drawImage(img,0,upper,1448,top-upper,0,0,W,OY);c.drawImage(img,0,bottom,1448,1086-bottom,0,OY+ROWS*TILE,W,H-OY-ROWS*TILE);
  c.drawImage(img,0,top,left,bottom-top,0,OY,OX,ROWS*TILE);c.drawImage(img,right,top,1448-right,bottom-top,W-OX,OY,OX,ROWS*TILE);
 }else roomFrame(c,id,p);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=OX+x*TILE,py=OY+y*TILE,even=(x+y)%2;
  r(px,py,TILE,TILE,even?p.base:p.alt);
  if(id==='living-room'){ // staggered parquet, subtle grain
   for(let k=0;k<4;k++){const a=py+k*8;r(px,a+7,TILE,1,p.line);r(px+((x*13+y*7+k*11)%28),a+1,1,6,p.line);r(px+((x*7+y*13+k*5)%21),a+2,8,1,p.light)}
  }else if(id==='midnight-matsuri'){
   if(img)c.drawImage(img,321,228,86,80,px,py,TILE,TILE);
   else for(let k=0;k<5;k++)r(px+(x*7+y*3+k*11)%23,py+(x*3+y*9+k*7)%23,4,3,p.light);
   if(even)r(px,py,TILE,TILE,'#242b5629');
  }else{
   r(px+1,py+1,TILE-2,1,'#ffffff45');r(px+1,py+1,1,TILE-2,'#ffffff3b');
   if(id==='vet-clinic'&&(x*7+y*3)%11===0){r(px+7,py+7,2,2,'#ffffff60');r(px+18,py+19,2,2,'#ffffff60')}
  }
  r(px,py+TILE-1,TILE,1,p.line);r(px+TILE-1,py,1,TILE,p.line);
 }
 drawObstacles(c,id,grid);
}
// Arena cards show a cut-out with the theme, not the whole arena. Values are the top left corner of a 3:2 window:
// in painting pixels (432 x 288) for the painted arenas, in game pixels (144 x 96) for the ones drawn above.
const PREVIEW_W=432,PREVIEW_H=288,PREVIEW_CROP={'koi-sakura':[0,385],'living-room':[169,0],'vet-clinic':[168,0],'midnight-matsuri':[0,330],'mochi-workshop':[196,120]};
function worldPreviewArt(id){
 const scene=id===DEFAULT_WORLD?imgs.garden:imgs.worlds?.[id],[x,y]=PREVIEW_CROP[id];if(scene)return [scene,x,y,PREVIEW_W,PREVIEW_H];
 const temp=document.createElement('canvas');temp.width=W;temp.height=H;
 const grid=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>x%2&&y%2?1:(x+y*3)%5===0?2:0));
 drawAlternateWorld(temp.getContext('2d'),id,grid,null,art);return [temp,x,y,PREVIEW_W/3,PREVIEW_H/3];
}
function drawWorldPreview(canvas,id){
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 if(id!=='random'){c.drawImage(...worldPreviewArt(id),0,0,PREVIEW_W,PREVIEW_H);return}
 // Random: a strip of every arena behind the question mark.
 const strip=Math.ceil(PREVIEW_W/WORLD_IDS.length);
 WORLD_IDS.forEach((w,i)=>{const [img,x,y,sw,sh]=worldPreviewArt(w),part=strip/PREVIEW_W*sw;c.drawImage(img,x+(sw-part)*(w==='living-room'||w==='vet-clinic'?.5:.12),y,part,sh,i*strip,0,strip,PREVIEW_H)});
 pixelRect(c,0,0,PREVIEW_W,PREVIEW_H,'#2a163a8c');c.font='192px MeowPixel, monospace';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#3a1d3c';c.fillText('?',PREVIEW_W/2+12,PREVIEW_H/2+12);c.fillStyle='#ffdc91';c.fillText('?',PREVIEW_W/2,PREVIEW_H/2);
}

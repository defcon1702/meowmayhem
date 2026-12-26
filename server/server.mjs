import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';import {WebSocketServer,WebSocket} from 'ws';import {createRoomService,VERSION} from './rooms.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// The page is one self-contained file of several MiB: compress once at startup and let browsers revalidate via ETag.
const html=fs.readFileSync(path.join(root,'dist','index.html'));
const etag='"'+createHash('sha1').update(html).digest('base64url')+'"';
const encoded={br:zlib.brotliCompressSync(html,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:html.length}}),gzip:zlib.gzipSync(html,{level:9})};
const MAX_PER_IP=12,perIp=new Map();
// Behind Coolify's proxy the socket address is the proxy; the last X-Forwarded-For entry is the one the proxy itself appended.
const clientIp=req=>String(req.headers['x-forwarded-for']||'').split(',').pop().trim()||req.socket.remoteAddress||'';
const service=createRoomService({send:(c,msg)=>{if(c.readyState===WebSocket.OPEN&&c.bufferedAmount<512*1024)c.send(JSON.stringify(msg))}});
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Cache-Control':'no-store'};
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,headers);res.end();return}
 if(u.pathname==='/'||u.pathname==='/index.html'){
  const page={...headers,'Cache-Control':'no-cache','ETag':etag,'Vary':'Accept-Encoding','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"};
  if(req.headers['if-none-match']===etag){res.writeHead(304,page);res.end();return}
  const accept=String(req.headers['accept-encoding']||''),enc=/\bbr\b/.test(accept)?'br':/\bgzip\b/.test(accept)?'gzip':null,body=enc?encoded[enc]:html;
  if(enc)page['Content-Encoding']=enc;
  res.writeHead(200,{...page,'Content-Type':'text/html; charset=utf-8','Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);
 }else if(u.pathname==='/healthz'||u.pathname==='/api/info'){res.writeHead(200,{...headers,'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,version:VERSION,protocol:3,rooms:service.rooms.size}))}
 else{res.writeHead(404,headers);res.end('Not found')}
});
const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{let allow=false;try{const u=new URL(req.url,'http://localhost');const origin=req.headers.origin;const host=req.headers.host;allow=u.pathname==='/ws'&&(!origin||new URL(origin).host===host||origin===process.env.PUBLIC_ORIGIN)}catch{}if(!allow){socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');return}const ip=clientIp(req);if((perIp.get(ip)||0)>=MAX_PER_IP){socket.end('HTTP/1.1 429 Too Many Requests\r\n\r\n');return}wss.handleUpgrade(req,socket,head,c=>{c.ip=ip;wss.emit('connection',c,req)})});
wss.on('connection',c=>{perIp.set(c.ip,(perIp.get(c.ip)||0)+1);c.on('close',()=>{const n=(perIp.get(c.ip)||1)-1;if(n>0)perIp.set(c.ip,n);else perIp.delete(c.ip)});if(!service.attach(c)){c.close(1013,'Server busy');return}c.alive=true;c.on('pong',()=>c.alive=true);c.on('error',()=>{});c.on('message',(buf,binary)=>{if(binary)return;try{service.receive(c,JSON.parse(buf.toString()))}catch{}});c.on('close',()=>service.detach(c))});
let last=performance.now(),acc=0;const ticker=setInterval(()=>{const t=performance.now();acc+=Math.min(100,t-last);last=t;while(acc>=1000/60){service.tick();acc-=1000/60}},8);
const heartbeat=setInterval(()=>{for(const c of wss.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},10000);
const port=Number(process.env.PORT)||3000;server.listen(port,'0.0.0.0',()=>console.log('Meow Mayhem listening on '+port));
function close(){clearInterval(ticker);clearInterval(heartbeat);for(const c of wss.clients)c.terminate();wss.close();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref()}
process.on('SIGTERM',close);process.on('SIGINT',close);

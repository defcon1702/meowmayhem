import http from 'node:http';
import type { IncomingMessage, OutgoingHttpHeaders } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { createRoomService } from './rooms.ts';
import { VERSION } from './version.ts';
import { clientIp, cspHost } from './net.ts';
import { PROTOCOL } from './protocol.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = (name: string) => fs.readFileSync(path.join(root, 'dist', name));

interface Page {
  url: string;
  body: Buffer;
  etag: string;
  encoded: { br: Buffer; gzip: Buffer };
  csp(host: string): string;
}
interface StaticFile {
  body: Buffer;
  type: string;
}

// The page is one self-contained file of several MiB: build.mjs compresses it, browsers revalidate via ETag.
// One page per language: German at /, English at /en/. Each has its own compressed copies, ETag and script hashes.
// Only the page's own inline scripts may run: their hashes replace 'unsafe-inline'. The JSON-LD block is data and needs none.
function page(name: string, url: string): Page {
  const body = dist(name);
  const scriptHashes = [...body.toString().matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(
      (m) =>
        "'sha256-" +
        createHash('sha256')
          .update(m[1] ?? '')
          .digest('base64') +
        "'",
    )
    .join(' ');
  return {
    url,
    body,
    etag: '"' + createHash('sha1').update(body).digest('base64url') + '"',
    encoded: { br: dist(name + '.br'), gzip: dist(name + '.gz') },
    // The page talks to its own server only. Older browsers do not count ws: and wss: as 'self', so the host is named.
    csp: (host) =>
      "default-src 'self' data: blob:; script-src " +
      scriptHashes +
      "; style-src 'unsafe-inline'; connect-src 'self'" +
      (host ? ' ws://' + host + ' wss://' + host : '') +
      "; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  };
}
const german = page('index.html', '/'),
  english = page('en/index.html', '/en/');
const pages = new Map<string, Page>([
  ['/', german],
  ['/index.html', german],
  ['/en/', english],
  ['/en/index.html', english],
]);
const file = (name: string, type: string): StaticFile => ({ body: dist(name), type });
const icon = file('favicon.png', 'image/png');
const files = new Map<string, StaticFile>([
  ['/favicon.ico', icon],
  ['/favicon.png', icon],
  ['/apple-touch-icon.png', file('apple-touch-icon.png', 'image/png')],
  ['/og.jpg', file('og.jpg', 'image/jpeg')],
  ['/og-en.jpg', file('og-en.jpg', 'image/jpeg')],
  ['/robots.txt', { body: Buffer.from('User-agent: *\nAllow: /\n'), type: 'text/plain; charset=utf-8' }],
]);

// Page views are reported to Umami from here. The page stays free of third-party scripts, and no visitor address is passed on.
const UMAMI_URL = String(process.env.UMAMI_URL || '').replace(/\/+$/, ''),
  UMAMI_WEBSITE_ID = String(process.env.UMAMI_WEBSITE_ID || '');
let viewSecond = 0,
  viewsThisSecond = 0;
function countView(req: IncomingMessage, url: string): void {
  const agent = req.headers['user-agent'];
  if (!UMAMI_URL || !UMAMI_WEBSITE_ID || !agent || req.method !== 'GET') return;
  const second = Math.floor(Date.now() / 1000);
  if (second !== viewSecond) {
    viewSecond = second;
    viewsThisSecond = 0;
  }
  if (++viewsThisSecond > 50) return;
  const language = (String(req.headers['accept-language'] || '').split(',')[0] ?? '').split(';')[0] ?? '';
  const payload = {
    website: UMAMI_WEBSITE_ID,
    hostname: String(req.headers.host || '').slice(0, 200),
    url,
    title: 'Meow Mayhem',
    language: language.trim().replace(/^\*$/, '').slice(0, 35),
    referrer: String(req.headers.referer || '').slice(0, 500),
  };
  // Umami needs the visitor's User-Agent to recognise browsers and drop bots.
  fetch(UMAMI_URL + '/api/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': String(agent).slice(0, 400) },
    body: JSON.stringify({ type: 'event', payload }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}

// A game connection: the socket plus the visitor's address and the heartbeat mark.
type Client = WebSocket & { ip?: string; alive?: boolean };
const MAX_PER_IP = 12,
  perIp = new Map<string, number>();
const service = createRoomService<Client>({
  send: (c, msg) => {
    if (c.readyState === WebSocket.OPEN && c.bufferedAmount < 512 * 1024) c.send(JSON.stringify(msg));
  },
});

const server = http.createServer((req, res) => {
  const headers: OutgoingHttpHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cache-Control': 'no-store',
  };
  // The proxy terminates TLS; only then is the promise to stay on HTTPS true.
  if (req.headers['x-forwarded-proto'] === 'https') headers['Strict-Transport-Security'] = 'max-age=31536000';
  // A request target like "//" is no valid URL; it gets a 400 instead of an exception that would stop the server.
  let u: URL;
  try {
    u = new URL(req.url ?? '', 'http://localhost');
  } catch {
    res.writeHead(400, headers);
    res.end();
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, headers);
    res.end();
    return;
  }
  const p = pages.get(u.pathname),
    f = files.get(u.pathname);
  if (u.pathname === '/en') {
    res.writeHead(301, { ...headers, Location: '/en/' });
    res.end();
    return;
  }
  if (p) {
    const head: OutgoingHttpHeaders = {
      ...headers,
      'Cache-Control': 'no-cache',
      ETag: p.etag,
      Vary: 'Accept-Encoding',
      'Content-Security-Policy': p.csp(cspHost(req.headers.host)),
    };
    countView(req, p.url);
    if (req.headers['if-none-match'] === p.etag) {
      res.writeHead(304, head);
      res.end();
      return;
    }
    const accept = String(req.headers['accept-encoding'] || ''),
      enc = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null,
      body = enc ? p.encoded[enc] : p.body;
    if (enc) head['Content-Encoding'] = enc;
    res.writeHead(200, { ...head, 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  } else if (u.pathname === '/healthz' || u.pathname === '/api/info') {
    res.writeHead(200, { ...headers, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, version: VERSION, protocol: PROTOCOL, rooms: service.rooms.size }));
  } else if (f) {
    res.writeHead(200, {
      ...headers,
      'Cache-Control': 'public, max-age=86400',
      'Content-Type': f.type,
      'Content-Length': f.body.length,
    });
    res.end(req.method === 'HEAD' ? undefined : f.body);
  } else {
    res.writeHead(404, headers);
    res.end('Not found');
  }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
server.on('upgrade', (req, socket, head) => {
  let allow = false;
  try {
    const u = new URL(req.url ?? '', 'http://localhost'),
      origin = req.headers.origin,
      host = req.headers.host;
    allow = u.pathname === '/ws' && (!origin || new URL(origin).host === host || origin === process.env.PUBLIC_ORIGIN);
  } catch {}
  if (!allow) {
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    return;
  }
  const ip = clientIp(req);
  if ((perIp.get(ip) || 0) >= MAX_PER_IP) {
    socket.end('HTTP/1.1 429 Too Many Requests\r\n\r\n');
    return;
  }
  wss.handleUpgrade(req, socket, head, (c: Client) => {
    c.ip = ip;
    wss.emit('connection', c, req);
  });
});
wss.on('connection', (c: Client) => {
  const ip = c.ip ?? '';
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  c.on('close', () => {
    const n = (perIp.get(ip) || 1) - 1;
    if (n > 0) perIp.set(ip, n);
    else perIp.delete(ip);
  });
  if (!service.attach(c)) {
    c.close(1013, 'Server busy');
    return;
  }
  c.alive = true;
  c.on('pong', () => {
    c.alive = true;
  });
  c.on('error', () => {});
  c.on('message', (buf, binary) => {
    if (binary) return;
    try {
      service.receive(c, JSON.parse(buf.toString()));
    } catch {}
  });
  c.on('close', () => service.detach(c));
});

let last = performance.now(),
  acc = 0;
const ticker = setInterval(() => {
  const t = performance.now();
  acc += Math.min(100, t - last);
  last = t;
  while (acc >= 1000 / 60) {
    service.tick();
    acc -= 1000 / 60;
  }
}, 8);
const heartbeat = setInterval(() => {
  for (const c of wss.clients as Set<Client>) {
    if (!c.alive) c.terminate();
    else {
      c.alive = false;
      c.ping();
    }
  }
}, 10000);
const port = Number(process.env.PORT) || 3000;
server.listen(port, '0.0.0.0', () => console.log('Meow Mayhem listening on ' + port));
function close(): void {
  clearInterval(ticker);
  clearInterval(heartbeat);
  for (const c of wss.clients) c.terminate();
  wss.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGTERM', close);
process.on('SIGINT', close);

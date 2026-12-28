import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';
// Stand-in for Umami: records what the game server reports.
const views = [],
  umami = (await import('node:http')).createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      views.push({
        path: req.url,
        agent: req.headers['user-agent'],
        forwarded: req.headers['x-forwarded-for'],
        body: JSON.parse(body),
      });
      res.end('{}');
    });
  });
await new Promise((r) => umami.listen(0, '127.0.0.1', r));
const port = 32347,
  child = spawn(process.execPath, ['server/server.ts'], {
    env: {
      ...process.env,
      PORT: String(port),
      UMAMI_URL: 'http://127.0.0.1:' + umami.address().port + '/',
      UMAMI_WEBSITE_ID: 'test-site',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const sockets = [];
child.stderr.on('data', (b) => process.stderr.write(b));
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => {
      throw Error('server exit ' + code);
    }),
    new Promise((_, rej) => setTimeout(() => rej(Error('server timeout')), 4000)),
  ]);
  const res = await fetch('http://127.0.0.1:' + port + '/healthz');
  assert.equal(res.status, 200);
  const info = await res.json();
  assert.equal(info.ok, true);
  assert.equal(info.protocol, 12);
  assert.equal(info.version, JSON.parse((await import('node:fs')).readFileSync('package.json', 'utf8')).version);
  async function client() {
    const c = new WebSocket('ws://127.0.0.1:' + port + '/ws');
    sockets.push(c);
    const messages = [];
    c.on('message', (b) => messages.push(JSON.parse(b)));
    await once(c, 'open');
    return { c, messages, send: (m) => c.send(JSON.stringify(m)) };
  }
  const awaitMsg = async (c, t) => {
    for (let i = 0; i < 50; i++) {
      const m = c.messages.findLast((m) => m.type === t);
      if (m) return m;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw Error('missing ' + t);
  };

  for (const [p, type] of [
    ['/favicon.ico', 'image/png'],
    ['/apple-touch-icon.png', 'image/png'],
    ['/og.jpg', 'image/jpeg'],
    ['/robots.txt', 'text/plain; charset=utf-8'],
  ]) {
    const r = await fetch('http://127.0.0.1:' + port + p);
    assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('content-type'), type);
    assert.ok((await r.arrayBuffer()).byteLength > 10);
  }
  // The page may only talk to its own host: no blanket ws: or wss: in the policy, and a forged Host header adds nothing.
  {
    const http = await import('node:http'),
      csp = (host) =>
        new Promise((ok, fail) =>
          http
            .get({ host: '127.0.0.1', port, path: '/', headers: { host } }, (r) => {
              r.resume();
              r.on('end', () => ok(r.headers['content-security-policy']));
            })
            .on('error', fail),
        );
    const own = await csp('meow.example:8443');
    assert.match(own, /connect-src 'self' ws:\/\/meow\.example:8443 wss:\/\/meow\.example:8443;/);
    assert.doesNotMatch(own, /ws: |wss:;/);
    const forged = await csp('x; script-src *');
    assert.match(forged, /connect-src 'self';/);
    assert.doesNotMatch(forged, /script-src \*/);
  }
  // Request targets that are no valid URL get a 400 and leave the server running.
  {
    const http = await import('node:http'),
      raw = (path) =>
        new Promise((ok, fail) =>
          http
            .get({ host: '127.0.0.1', port, path }, (r) => {
              r.resume();
              r.on('end', () => ok(r.statusCode));
            })
            .on('error', fail),
        );
    for (const bad of ['//', '//[', '//:0']) assert.equal(await raw(bad), 400, bad);
    assert.equal((await fetch('http://127.0.0.1:' + port + '/healthz')).status, 200);
  }
  // The compressed copies come from the build and must be exactly the page next to them.
  {
    const zlib = await import('node:zlib'),
      fs = await import('node:fs'),
      http = await import('node:http'),
      get = (p, enc) =>
        new Promise((ok, fail) =>
          http
            .get({ host: '127.0.0.1', port, path: p, headers: { 'accept-encoding': enc } }, (r) => {
              const b = [];
              r.on('data', (d) => b.push(d));
              r.on('end', () => ok({ enc: r.headers['content-encoding'], body: Buffer.concat(b) }));
            })
            .on('error', fail),
        );
    for (const [p, f] of [
      ['/', 'dist/index.html'],
      ['/en/', 'dist/en/index.html'],
    ]) {
      const raw = fs.readFileSync(f);
      for (const [enc, open] of [
        ['br', zlib.brotliDecompressSync],
        ['gzip', zlib.gunzipSync],
      ]) {
        const r = await get(p, enc);
        assert.equal(r.enc, enc);
        assert.ok(open(r.body).equals(raw), p + ' ' + enc);
      }
      assert.ok((await get(p, 'identity')).body.equals(raw));
    }
  }
  const page = await fetch('http://127.0.0.1:' + port + '/'),
    csp = page.headers.get('content-security-policy'),
    body = await page.text();
  assert.match(csp, /script-src 'sha256-[^;]+' 'sha256-[^;]+';/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
  assert.match(csp, /form-action 'none'/);
  const { createHash } = await import('node:crypto');
  for (const m of body.matchAll(/<script>([\s\S]*?)<\/script>/g))
    assert.ok(
      csp.includes("'sha256-" + createHash('sha256').update(m[1]).digest('base64') + "'"),
      'every inline script is allowed by hash',
    );
  assert.equal(page.headers.get('strict-transport-security'), null);
  assert.equal(
    (await fetch('http://127.0.0.1:' + port + '/', { headers: { 'x-forwarded-proto': 'https' } })).headers.get(
      'strict-transport-security',
    ),
    'max-age=31536000',
  );
  assert.ok(page.headers.get('permissions-policy'));
  await new Promise((r) => setTimeout(r, 200));
  views.length = 0;
  const http = await import('node:http'),
    visit = (o = {}) =>
      new Promise((ok, fail) => {
        http
          .request({ host: '127.0.0.1', port, path: '/', method: o.method || 'GET', headers: o.headers || {} }, (r) => {
            r.resume();
            r.on('end', () => ok({ status: r.statusCode, headers: { get: (k) => r.headers[k] } }));
          })
          .on('error', fail)
          .end();
      }),
    seen = async (n) => {
      for (let i = 0; i < 50 && views.length < n; i++) await new Promise((r) => setTimeout(r, 20));
      return views.length;
    };
  const first = await visit({
    headers: {
      'user-agent': 'Mozilla/5.0 Test',
      'accept-language': 'de-DE,de;q=0.9',
      referer: 'https://example.test/x',
      'x-forwarded-for': '203.0.113.9',
    },
  });
  assert.equal(await seen(1), 1);
  assert.deepEqual(views[0].body, {
    type: 'event',
    payload: {
      website: 'test-site',
      hostname: '127.0.0.1:' + port,
      url: '/',
      title: 'Meow Mayhem',
      language: 'de-DE',
      referrer: 'https://example.test/x',
    },
  });
  assert.equal(views[0].path, '/api/send');
  assert.equal(views[0].agent, 'Mozilla/5.0 Test');
  assert.equal(views[0].forwarded, undefined, 'no visitor address is passed on');
  await visit({ headers: { 'user-agent': 'Mozilla/5.0 Test', 'if-none-match': first.headers.get('etag') } });
  assert.equal(await seen(2), 2, 'a revalidated visit is a view');
  const english = await fetch('http://127.0.0.1:' + port + '/en/', { headers: { 'user-agent': 'Mozilla/5.0 Test' } }),
    englishPage = await english.text();
  assert.equal(english.status, 200);
  assert.match(englishPage, /^<!doctype html>\n<html lang="en">/);
  assert.match(englishPage, /<link rel="canonical" href="https:\/\/[^"]+\/en\/">/);
  assert.match(englishPage, /og-en\.jpg/);
  assert.match(english.headers.get('content-security-policy'), /script-src 'sha256-/);
  assert.notEqual(english.headers.get('etag'), first.headers.get('etag'));
  assert.equal(await seen(3), 3);
  assert.equal(views[2].body.payload.url, '/en/');
  const bare = await fetch('http://127.0.0.1:' + port + '/en', { redirect: 'manual' });
  assert.equal(bare.status, 301);
  assert.equal(bare.headers.get('location'), '/en/');
  assert.equal((await fetch('http://127.0.0.1:' + port + '/og-en.jpg')).headers.get('content-type'), 'image/jpeg');
  const germanPage = await (await fetch('http://127.0.0.1:' + port + '/')).text();
  assert.match(germanPage, /<html lang="de">/);
  for (const pageText of [germanPage, englishPage]) {
    assert.match(pageText, /hreflang="de" href="https:\/\/[^"]+\/"/);
    assert.match(pageText, /hreflang="en" href="https:\/\/[^"]+\/en\/"/);
  }
  views.length = 2;
  await new Promise((r) => setTimeout(r, 150));
  views.length = 2;
  await visit({ method: 'HEAD', headers: { 'user-agent': 'Mozilla/5.0 Test' } });
  await fetch('http://127.0.0.1:' + port + '/healthz', { headers: { 'user-agent': 'Mozilla/5.0 Test' } });
  await fetch('http://127.0.0.1:' + port + '/og.jpg', { headers: { 'user-agent': 'Mozilla/5.0 Test' } });
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(views.length, 2, 'only page views count');
  const a = await client();
  a.send({ type: 'create', name: 'Mia' });
  const room = await awaitMsg(a, 'room');
  const b = await client();
  b.send({ type: 'join', code: room.code });
  await awaitMsg(b, 'room');
  a.send({ type: 'config', total: 2, world: 'midnight-matsuri' });
  a.send({ type: 'start' });
  const s = await awaitMsg(b, 'start');
  assert.equal(s.slot, 1);
  assert.equal(s.world, 'midnight-matsuri');
  assert.deepEqual(
    (await awaitMsg(b, 'snapshot')).data.players.map((p) => p.name),
    ['Mia', 'Leo'],
  );
  a.send({ type: 'input', seq: 1, dir: 3, bomb: true });
  await new Promise((r) => setTimeout(r, 160));
  const latest = await awaitMsg(b, 'snapshot');
  assert.ok(latest.data.players[0].x > 0);
  assert.ok(latest.data.bombs.some((z) => z.owner === 0));
  const session = await awaitMsg(b, 'session');
  b.c.terminate();
  const b2 = await client();
  b2.send({ type: 'resume', token: session.token });
  const resumed = await awaitMsg(b2, 'start');
  assert.equal(resumed.slot, 1);
  assert.equal(resumed.world, 'midnight-matsuri');
  assert.equal(resumed.resumed, true);
  console.log('PASS HTTP health, real two-client WebSocket match and reconnect');
} finally {
  umami.close();
  for (const s of sockets) s.close();
  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGTERM');
    await once(child, 'exit').catch(() => {});
  }
}

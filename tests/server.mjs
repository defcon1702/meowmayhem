import assert from 'node:assert/strict';
import { createRoomService } from '../server/rooms.ts';
import { createEngine } from '../server/engine.ts';
let time = 0;
const received = new Map();
const service = createRoomService({
  now: () => time,
  send: (c, m) => {
    if (!received.has(c)) received.set(c, []);
    received.get(c).push(JSON.parse(JSON.stringify(m)));
  },
});
const a = {},
  b = {},
  c = {},
  d = {},
  e = {};
for (const p of [a, b, c, d, e]) assert.ok(service.attach(p));
const last = (p, type) => received.get(p).findLast((m) => m.type === type);
const tx = (p, m) => service.receive(p, m);
const step = (n) => {
  for (let i = 0; i < n; i++) {
    time += 1000 / 60;
    service.tick();
  }
};
tx(a, { type: 'create' });
const code = last(a, 'room').code;
assert.match(code, /^[A-Z2-9]{6}$/);
tx(b, { type: 'join', code });
assert.equal(last(b, 'room').humans.length, 2);
tx(b, { type: 'config', total: 2 });
assert.equal(last(a, 'room').total, 4);
tx(a, { type: 'config', total: 2, world: 'vet-clinic' });
assert.equal(last(a, 'room').total, 2);
assert.equal(last(b, 'room').world, 'vet-clinic');
tx(b, { type: 'start' });
assert.equal(service.rooms.get(code).status, 'lobby');
tx(a, { type: 'start' });
assert.equal(last(a, 'start').slot, 0);
assert.equal(last(b, 'start').slot, 1);
assert.equal(last(a, 'snapshot').data.players.length, 2);
assert.equal(last(a, 'snapshot').data.world, 'vet-clinic');
assert.equal(last(b, 'start').world, 'vet-clinic');
tx(a, { type: 'input', seq: 1, dir: 3, bomb: true, slot: 1, x: 12 });
tx(b, { type: 'input', seq: 1, dir: 1 });
step(4);
let snap = last(a, 'snapshot').data;
assert.ok(snap.players[0].x > 0);
assert.ok(snap.players[1].x < 12);
assert.ok(snap.bombs.some((z) => z.owner === 0));
assert.ok(!snap.bombs.some((z) => z.owner === 1));
assert.deepEqual(snap, last(b, 'snapshot').data);
tx(a, { type: 'input', seq: 1, dir: 1, bomb: true });
step(4);
assert.ok(last(a, 'snapshot').data.players[0].x > snap.players[0].x);
tx(a, { type: 'input', seq: 2, dir: null });
step(2);
let x = last(a, 'snapshot').data.players[0].x;
step(4);
assert.equal(last(a, 'snapshot').data.players[0].x, x);
const token = last(b, 'session').token;
service.detach(b);
step(2);
assert.equal(last(a, 'snapshot').data.state, 'playing');
assert.equal(last(a, 'room').humans[1].connected, false);
const b2 = {};
assert.ok(service.attach(b2));
tx(b2, { type: 'resume', token });
assert.equal(last(b2, 'start').slot, 1);
assert.equal(last(b2, 'snapshot').data.world, 'vet-clinic');
assert.equal(last(a, 'room').humans[1].connected, true);
tx(b2, { type: 'input', seq: 1, dir: 1 });
step(4);
assert.equal(last(b2, 'snapshot').acks[1], 1);
tx(b2, { type: 'leave' });
step(2);
assert.equal(last(a, 'snapshot').data.state, 'ended');
assert.deepEqual(last(a, 'snapshot').data.winner, { k: 'win.cat', name: 'Cleo' });
tx(a, { type: 'start' });
assert.equal(last(a, 'snapshot').data.state, 'playing');
tx(a, { type: 'leave' });
assert.equal(service.rooms.size, 0);
tx(c, { type: 'create' });
const newCode = last(c, 'room').code;
tx(d, { type: 'join', code: newCode });
tx(e, { type: 'join', code: newCode });
assert.equal(last(e, 'room').humans.length, 3);
tx(c, { type: 'leave' });
assert.equal(last(d, 'room').host, last(d, 'hello').id);
tx(d, { type: 'leave' });
tx(e, { type: 'leave' });
assert.equal(service.rooms.size, 0);
const engine = createEngine(1, 4);
const initial = engine
  .snapshot()
  .board.flat()
  .filter((x) => x === 2).length;
for (let i = 0; i < 1200 && engine.state === 'playing'; i++) engine.step();
assert.ok(
  engine
    .snapshot()
    .board.flat()
    .filter((x) => x === 2).length < initial,
  'CPU workload and explosion logic',
);
console.log(
  'PASS server: private room, host authorization, authoritative input, two identical snapshots, spoofed slot ignored, input sequencing, forfeit, rematch, host transfer and CPU simulation.',
);

const f = {},
  g = {},
  h = {};
for (const p of [f, g, h]) service.attach(p);
tx(f, { type: 'create' });
const code2 = last(f, 'room').code;
tx(g, { type: 'join', code: code2 });
tx(f, { type: 'config', total: 2, world: 'random' });
tx(f, { type: 'start' });
const world = last(f, 'start').world;
assert.equal(last(g, 'start').world, world);
assert.equal(last(g, 'snapshot').data.world, world);
tx(h, { type: 'resume', token: 'f'.repeat(48) });
assert.equal(last(h, 'resume_failed').type, 'resume_failed');
const old = last(g, 'session').token;
service.detach(g);
time += 30001;
service.tick();
assert.equal(last(f, 'snapshot').data.state, 'ended');
tx(h, { type: 'resume', token: old });
assert.equal(last(h, 'resume_failed').type, 'resume_failed');
tx(f, { type: 'start' });
assert.notEqual(last(f, 'start').world, world);
console.log(
  'PASS reconnect reservation, same slot/world on resume, credential validation, expiry/forfeit, input acknowledgements, random world synchronization and no immediate repeat.',
);

{
  const svc = createRoomService({
    now: () => time,
    send: (c, m) => {
      if (!received.has(c)) received.set(c, []);
      received.get(c).push(JSON.parse(JSON.stringify(m)));
    },
    maxRooms: 3,
  });
  for (let i = 0; i < 5; i++) {
    const p = {};
    svc.attach(p);
    svc.receive(p, { type: 'create' });
    svc.detach(p);
  }
  assert.equal(svc.rooms.size, 3);
  const live = {};
  svc.attach(live);
  svc.receive(live, { type: 'create' });
  assert.equal(last(live, 'room').status, 'lobby');
  assert.equal(svc.rooms.size, 3);
  const held = [];
  for (let i = 0; i < 2; i++) {
    const p = {};
    svc.attach(p);
    svc.receive(p, { type: 'create' });
    held.push(p);
  }
  assert.equal(svc.rooms.size, 3);
  assert.ok(held.every((p) => last(p, 'room')));
  const late = {};
  svc.attach(late);
  svc.receive(late, { type: 'create' });
  assert.equal(last(late, 'error').error, 'rooms_full');
  assert.equal(svc.rooms.size, 3);
  console.log(
    'PASS room capacity: abandoned reconnect reservations are evicted for new rooms, rooms with a connected member are kept.',
  );
}
{
  const svc = createRoomService({
    now: () => time,
    send: (c, m) => {
      if (!received.has(c)) received.set(c, []);
      received.get(c).push(JSON.parse(JSON.stringify(m)));
    },
  });
  const p = {};
  svc.attach(p);
  svc.receive(p, { type: 'create' });
  svc.receive(p, { type: 'config', total: 2 });
  svc.receive(p, { type: 'start' });
  svc.receive(p, { type: 'input', seq: 1, dir: null, bomb: true });
  const puffs = [];
  for (let i = 0; i < 200; i++) {
    time += 1000 / 60;
    svc.tick();
  }
  for (const m of received.get(p))
    if (m.type === 'snapshot') {
      assert.equal('particles' in m.data, false);
      puffs.push(...m.events.filter((e) => e.type === 'puff'));
    }
  assert.ok(puffs.length > 0);
  assert.ok(
    puffs.every((e) => Number.isInteger(e.x) && Number.isInteger(e.y) && typeof e.color === 'string' && e.n > 0),
  );
  console.log('PASS cosmetic particles: absent from snapshots, reported as puff events.');
}

{
  const got = [];
  const svc = createRoomService({ now: () => time, send: (c, m) => got.push(JSON.parse(JSON.stringify(m))) });
  const p = {};
  svc.attach(p);
  svc.receive(p, { type: 'create' });
  svc.receive(p, { type: 'config', total: 2 });
  svc.receive(p, { type: 'start' });
  const snap = () => got.findLast((m) => m.type === 'snapshot'),
    tick = (n) => {
      for (let i = 0; i < n; i++) {
        time += 1000 / 60;
        svc.tick();
      }
    },
    x0 = snap().data.players[0].x,
    per = 3.5 / 60;
  // Two inputs in one network burst are two simulation steps, not one.
  svc.receive(p, { type: 'input', seq: 1, dir: 3 });
  svc.receive(p, { type: 'input', seq: 2, dir: 3 });
  svc.receive(p, { type: 'input', seq: 3, dir: null });
  tick(1);
  assert.equal(svc.rooms.values().next().value.acks[0], 1);
  tick(1);
  assert.equal(snap().acks[0], 2);
  tick(2);
  assert.equal(snap().acks[0], 3);
  assert.ok(Math.abs(snap().data.players[0].x - x0 - 2 * per) < 1e-9);
  tick(4);
  assert.ok(Math.abs(snap().data.players[0].x - x0 - 2 * per) < 1e-9);
  // With nothing queued the last direction continues; a late stop ends it.
  svc.receive(p, { type: 'input', seq: 4, dir: 3 });
  tick(4);
  assert.ok(Math.abs(snap().data.players[0].x - x0 - 6 * per) < 1e-9);
  assert.equal(snap().acks[0], 4);
  svc.receive(p, { type: 'input', seq: 5, dir: null });
  tick(2);
  assert.ok(Math.abs(snap().data.players[0].x - x0 - 6 * per) < 1e-9);
  // A flood keeps only the newest inputs but never loses the bomb request.
  for (let s = 6; s < 16; s++) svc.receive(p, { type: 'input', seq: s, dir: null, bomb: s === 6 });
  assert.equal(svc.rooms.values().next().value.members[0].queue.length, 3);
  tick(2);
  assert.equal(snap().acks[0], 14);
  assert.ok(snap().data.bombs.some((b) => b.owner === 0));
  tick(2);
  assert.equal(snap().acks[0], 15);
  console.log(
    'PASS input queue: one input per tick, burst order kept, direction held when starved, bounded queue, bomb request survives overflow.',
  );
}

// Player names: cleaned by the server, unique per round, part of snapshots, results and rematches.
{
  const { cleanName, slotNames } = await import('../server/rooms.ts');
  for (const [raw, want] of [
    ['  Mia   Lou ', 'Mia Lou'],
    ['Jörg ß', 'Jörg ß'],
    ['<img src=x>', 'img srcx'],
    ['abcdefghijklmnop', 'abcdefghijkl'],
    ['a\u202Eb\u200Bc\u0000', 'abc'],
    ['e\u0301\u0301\u0301\u0301', 'é\u0301'],
    ['😺😺', ''],
    ['   ', ''],
    [null, ''],
    [{}, ''],
    [42, ''],
    ['x'.repeat(1e4), 'x'.repeat(12)],
  ])
    assert.equal(cleanName(raw), want, JSON.stringify(raw)?.slice(0, 40));
  assert.deepEqual(slotNames(['Mia', 'mia', '', ''], 4), ['Mia', 'mia 2', 'Suri', 'Kiana']);
  assert.deepEqual(slotNames(['', 'Cleo', 'Kiana'], 4), ['Cleo', 'Cleo 2', 'Kiana', 'Kiana 2']);
  const got = new Map(),
    svc = createRoomService({
      now: () => time,
      send: (c, m) => {
        if (!got.has(c)) got.set(c, []);
        got.get(c).push(JSON.parse(JSON.stringify(m)));
      },
    }),
    of = (c, type) => got.get(c).findLast((m) => m.type === type),
    p = {},
    q = {};
  svc.attach(p);
  svc.attach(q);
  svc.receive(p, { type: 'create', name: 'Mia' });
  svc.receive(q, { type: 'join', code: of(p, 'room').code, name: 'MIA' });
  assert.deepEqual(of(p, 'room').names, ['Mia', 'MIA 2', 'Suri', 'Kiana']);
  svc.receive(p, { type: 'config', total: 2 });
  svc.receive(p, { type: 'start' });
  assert.deepEqual(
    of(q, 'snapshot').data.players.map((x) => x.name),
    ['Mia', 'MIA 2'],
  );
  svc.detach(q);
  const q2 = {};
  svc.attach(q2);
  svc.receive(q2, { type: 'resume', token: of(q, 'session').token });
  assert.deepEqual(of(q2, 'room').names, ['Mia', 'MIA 2'], 'a reconnect keeps the name');
  svc.receive(p, { type: 'leave' });
  for (let i = 0; i < 3; i++) {
    time += 1000 / 60;
    svc.tick();
  }
  assert.deepEqual(of(q2, 'snapshot').data.winner, { k: 'win.cat', name: 'MIA 2' });
  assert.deepEqual(of(q2, 'room').names, ['MIA', 'Leo'], 'the next round starts with fresh names');
  // Time up: the winner on hearts is called by the chosen name as well.
  const e = createEngine(2, 2, 'normal', 'koi-sakura', ['Mia', 'Bo']);
  for (let i = 0; i < 60 * 160 && e.state === 'playing'; i++) {
    if (i === 60) e.input(1, { bomb: true });
    e.step();
  }
  assert.equal(e.state, 'ended');
  const w = e.snapshot();
  if (w.winner.k === 'win.cat') assert.ok(['Mia', 'Bo'].includes(w.winner.name));
  console.log('PASS player names: cleaned, limited, unique, kept on reconnect, used in snapshots and results.');
}
// Ghosts are a room setting of the host: on by default, only a real boolean changes it, and snapshots carry fur balls and ghost state.
{
  const got = new Map(),
    svc = createRoomService({
      now: () => time,
      send: (c, m) => {
        if (!got.has(c)) got.set(c, []);
        got.get(c).push(JSON.parse(JSON.stringify(m)));
      },
    }),
    of = (c, type) => got.get(c).findLast((m) => m.type === type),
    p = {},
    q = {};
  svc.attach(p);
  svc.attach(q);
  svc.receive(p, { type: 'create' });
  svc.receive(q, { type: 'join', code: of(p, 'room').code });
  assert.equal(of(q, 'room').ghosts, true);
  svc.receive(q, { type: 'config', ghosts: false });
  assert.equal(of(p, 'room').ghosts, true, 'only the host decides');
  svc.receive(p, { type: 'config', ghosts: 'no' });
  assert.equal(of(p, 'room').ghosts, true);
  svc.receive(p, { type: 'config', ghosts: false });
  assert.equal(of(q, 'room').ghosts, false);
  svc.receive(p, { type: 'config', total: 2 });
  svc.receive(p, { type: 'start' });
  const s = of(q, 'snapshot').data;
  assert.deepEqual(s.furballs, []);
  assert.equal(s.players[0].ghost, null);
  assert.equal(s.players[0].stun, 0);
  console.log('PASS ghosts online: host setting, default on, snapshot fields.');
}
// New pickups and cat flaps on the server: player fields in the snapshot, flaps free of crates, a cat sent onto a flap arrives on the far tile.
{
  const fields = createEngine(1, 2).snapshot().players[0];
  for (const k of ['kick', 'mega', 'curse', 'curseT', 'flap']) assert.ok(k in fields, k);
  for (let n = 0; n < 20; n++) {
    const b = createEngine(1, 2, 'normal', 'living-room').snapshot().board;
    assert.equal(b[4][2] + b[4][10], 0);
  }
  let through = false;
  for (let n = 0; n < 200 && !through; n++) {
    const e = createEngine(1, 2, 'normal', 'mochi-workshop'),
      s = e.snapshot();
    // Mochi workshop: flaps at [4,2] and [8,6]. The human starts at [0,0]; take a round in which the way along the top row and down to the flap is free of crates.
    if (s.board[0][2] || s.board[0][3] || s.board[0][4] || s.board[1][4]) continue;
    const go = (dir, steps) => {
      for (let i = 0; i < steps; i++) {
        e.input(0, { dir });
        e.step();
      }
    };
    go(3, 75);
    go(0, 45);
    const p = e.snapshot().players[0];
    through = p.alive && Math.round(p.x) === 8 && p.y >= 6;
  }
  assert.ok(through, 'a cat walked through the flap on the server');
  console.log('PASS extras online: snapshot fields, flaps without crates, a trip through the flap.');
}
// Game rules in a room: only the host sets them, only known names and real booleans are kept, the engine follows them.
{
  const sent = new Map(),
    svc = createRoomService({ send: (c, m) => sent.get(c).push(m) }),
    client = () => {
      const c = {};
      sent.set(c, []);
      svc.attach(c);
      return c;
    },
    last = (c, type) => sent.get(c).findLast((m) => m.type === type);
  const a = client(),
    b = client();
  svc.receive(a, { type: 'create' });
  const room = last(a, 'room');
  assert.deepEqual([room.off, room.flaps, room.dog], [[], true, true]);
  svc.receive(b, { type: 'join', code: room.code });
  svc.receive(b, { type: 'config', off: ['laser'], dog: false });
  assert.deepEqual(last(a, 'room').off, [], 'a guest changes nothing');
  svc.receive(a, { type: 'config', off: ['mega', 'laser', '<b>', 'laser', 7, '__proto__'], flaps: 'no', dog: false });
  const r = last(b, 'room');
  assert.deepEqual(r.off, ['laser', 'mega']);
  assert.equal(r.flaps, true);
  assert.equal(r.dog, false);
  svc.receive(a, { type: 'config', off: 'laser' });
  assert.deepEqual(last(a, 'room').off, ['laser', 'mega'], 'not a list: unchanged');
  svc.receive(a, { type: 'config', flaps: false, world: 'living-room' });
  svc.receive(a, { type: 'start' });
  for (let i = 0; i < 60 * 50; i++) svc.tick();
  const snap = last(a, 'snapshot').data;
  assert.equal(snap.dog, null, 'no dog after 45 seconds');
  assert.ok(!snap.items.some((i) => i.type === 'laser' || i.type === 'mega'));
  const e = createEngine(1, 2, 'normal', 'living-room', [], true, { off: ['kick'], flaps: false });
  let crates = 0;
  for (let n = 0; n < 40; n++) {
    const s = createEngine(1, 2, 'normal', 'living-room', [], true, { flaps: false }).snapshot().board;
    crates += s[4][2] + s[4][10];
  }
  assert.ok(crates > 0, 'without flaps their tiles are ordinary tiles');
  assert.ok(e.snapshot());
  console.log('PASS game rules online: host only, cleaned input, dog and pickups off in the engine, flaps off.');
}
// Guessing room codes is slowed down per address; a right code does not help while blocked, and a new connection does not reset the count.
{
  let t = 1e6;
  const sent = new Map(),
    svc = createRoomService({ now: () => t, send: (c, m) => sent.get(c).push(m) }),
    client = (ip) => {
      const c = { ip };
      sent.set(c, []);
      svc.attach(c);
      return c;
    },
    last = (c) => sent.get(c).at(-1);
  const host = client('10.0.0.1');
  svc.receive(host, { type: 'create' });
  const code = sent.get(host).findLast((m) => m.type === 'room').code;
  let g = client('10.0.0.2');
  for (let i = 0; i < 8; i++) {
    svc.receive(g, { type: 'join', code: 'ZZZZZ' + (i % 9) });
    assert.equal(last(g).error, 'room_unavailable');
  }
  svc.receive(g, { type: 'join', code });
  assert.equal(last(g).error, 'too_many_tries');
  g = client('10.0.0.2');
  svc.receive(g, { type: 'join', code });
  assert.equal(last(g).error, 'too_many_tries', 'same address, new connection');
  const other = client('10.0.0.3');
  svc.receive(other, { type: 'join', code });
  assert.equal(last(other).type, 'room', 'another address is not affected');
  t += 61000;
  svc.receive(g, { type: 'join', code });
  assert.equal(last(g).type, 'room', 'after the window it works again');
  console.log(
    'PASS join limit: eight wrong codes per address and minute, new connection keeps the count, others unaffected, window ends.',
  );
}
// Addresses: X-Forwarded-For only counts when the peer is a proxy in a private network; the CSP host must be a plain host name.
{
  const { clientIp, isPrivateAddress, cspHost } = await import('../server/net.ts'),
    req = (peer, xff) => ({
      socket: { remoteAddress: peer },
      headers: xff === undefined ? {} : { 'x-forwarded-for': xff },
    });
  assert.equal(clientIp(req('10.0.1.5', '1.2.3.4, 5.6.7.8')), '5.6.7.8');
  assert.equal(clientIp(req('::ffff:172.18.0.3', '9.9.9.9')), '9.9.9.9');
  assert.equal(clientIp(req('127.0.0.1')), '127.0.0.1');
  assert.equal(clientIp(req('203.0.113.7', '10.0.0.1')), '203.0.113.7', 'a direct visitor cannot pick an address');
  assert.equal(clientIp(req('2001:db8::1', '1.1.1.1')), '2001:db8::1');
  for (const a of [
    '10.1.2.3',
    '192.168.0.1',
    '172.16.0.1',
    '172.31.255.255',
    '127.0.0.1',
    '::1',
    'fd12:3456::1',
    '::ffff:10.0.0.1',
  ])
    assert.equal(isPrivateAddress(a), true, a);
  for (const a of ['172.32.0.1', '11.0.0.1', '8.8.8.8', '2001:db8::1', '', '999.1.1.1x'])
    assert.equal(isPrivateAddress(a), false, a);
  assert.equal(cspHost('meow.mycatisfat.de'), 'meow.mycatisfat.de');
  assert.equal(cspHost('LOCALHOST:3000'), 'localhost:3000');
  for (const h of ['a b', 'x; script-src *', '[::1]:3000', '', undefined, 'evil.test/path', "x'y"])
    assert.equal(cspHost(h), '', String(h));
  console.log('PASS addresses: forwarded header only from a private peer, private ranges, CSP host.');
}
// One protocol number: the server's lives in server/protocol.ts, the page's in src/online.ts, and they must agree.
{
  const { PROTOCOL } = await import('../server/protocol.ts'),
    fs = await import('node:fs'),
    page = Number(fs.readFileSync('src/online.ts', 'utf8').match(/PROTOCOL\s*=\s*(\d+)/)[1]);
  assert.equal(page, PROTOCOL);
  const hello = [];
  const svc = createRoomService({ send: (c, m) => hello.push(m) });
  svc.attach({});
  assert.equal(hello[0].protocol, PROTOCOL);
  console.log('PASS protocol number: page and server agree, hello carries it.');
}
// Every engine has its own game: two rounds played in turns end exactly like the same rounds played one after the other.
{
  const seeded = (a) => () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    real = Math.random;
  const make = (world) => createEngine(1, 3, 'hard', world, [], true, {}),
    drive = (e, n) => {
      e.input(0, { dir: n % 4, bomb: n % 37 === 0, laser: false });
      e.step();
    },
    end = (e) => JSON.stringify(e.snapshot());
  try {
    Math.random = seeded(7);
    const a = make('living-room');
    for (let n = 0; n < 1500; n++) drive(a, n);
    const alone = end(a);
    // The second game draws from its own random numbers, so the first one's are not disturbed.
    const first = seeded(7),
      second = seeded(99);
    Math.random = first;
    const b = make('living-room');
    Math.random = second;
    const c = make('koi-sakura');
    for (let n = 0; n < 1500; n++) {
      Math.random = first;
      drive(b, n);
      Math.random = second;
      drive(c, n);
    }
    assert.equal(end(b), alone, 'a second game running alongside changes nothing');
    assert.notEqual(end(c), alone);
    assert.equal(JSON.parse(end(c)).world, 'koi-sakura');
    assert.ok(JSON.parse(alone).sim > 24);
  } finally {
    Math.random = real;
  }
  console.log('PASS game instances: two engines side by side do not share state.');
}

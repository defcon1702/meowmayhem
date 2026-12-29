// Online: server-authoritative game state, reconnect token, local input prediction and interpolation of everyone else.
import { meowMusic } from './music.ts';
import { meowShare } from './share.ts';
import { WORLDS, WORLD_IDS, DEFAULT_WORLD, validWorld, DIRS, STEP, position } from '../shared/index.ts';
import { sound } from './audio.ts';
import { $, $button, $input, $select } from './dom.ts';
import { rumble } from './draw.ts';
import {
  setState,
  ready,
  winner,
  state,
  toast,
  setActiveWorld,
  syncFlaps,
  activeWorld,
  setWinner,
  puff,
} from './game.ts';
import { renderHUD } from './hud.ts';
import { t, worldName, say } from './i18n.ts';
import { keys, keyOrder, keyboard } from './input.ts';
import { touchDir } from './touch.ts';
import {
  leaveMatchMenu,
  showMenu,
  rulesButton,
  rulesSummary,
  openRules,
  rulesReturn,
  renderRules,
  rulesFocus,
} from './menu.ts';
import { actions, options, game, movement, stepParticles } from './round.ts';
import type { RoundOptions } from './round.ts';
import type { Cell, Dog, Mover, Notice, PadDirs, Player } from '../shared/index.ts';
import type { ClientMessage, Difficulty, DirIndex, RoomInfo, ServerMessage, Snapshot } from '../server/protocol.ts';
type ConfigMessage = Extract<ClientMessage, { type: 'config' }>;
type InputMessage = Extract<ClientMessage, { type: 'input' }>;
// Where the cats and the dog stood at one moment of the server's simulation, t in milliseconds.
interface Frame {
  t: number;
  cats: Cell[];
  dog: Cell | null;
}
function worldSelectOptions(value: string, label = (id: string) => (id === 'random' ? 'Zufall' : WORLDS[id].name)) {
  return [...WORLD_IDS, 'random']
    .map((id) => '<option value="' + id + '"' + (id === value ? ' selected' : '') + '>' + label(id) + '</option>')
    .join('');
}
// The page's online side. Other modules import this; the window keeps a handle for tests.
export const meowOnline = (function () {
  let ws: WebSocket | null = null,
    id: string | null = null,
    room: RoomInfo | null = null,
    slot = 0,
    active = false,
    seq = 0,
    oldOptions: RoundOptions | null = null,
    boardKey = '',
    leaving = false;
  // clearTimeout takes the null of a timer that is not running, which its declaration leaves out.
  let token: string | null = null,
    retryTimer: number | null = null,
    retryDeadline = 0,
    reconnecting = false,
    pending: { seq: number; dir: DirIndex | null }[] = [],
    pred: Player | null = null,
    predAcc = 0;
  // Other cats and the dog are drawn INTERP_MS in the past, between two snapshots. Corrections of the own cat fade out over SMOOTH_S.
  // Must match the number the server announces in its hello; a page from before a format change asks for a reload.
  const PROTOCOL = 12,
    INTERP_MS = 70,
    SMOOTH_S = 0.08,
    CLOCK_DRIFT_MS = 0.05;
  let history: Frame[] = [],
    clock = -Infinity,
    err: Cell = { x: 0, y: 0 };
  const hosted = location.protocol === 'http:' || location.protocol === 'https:',
    SESSION = 'meow-mayhem.online-session.v2',
    NAME = 'meow-mayhem.player-name.v1',
    CATS = ['Cleo', 'Leo', 'Suri', 'Kiana'];
  // The chosen name stays in this browser; the server cleans it and has the last word.
  let playerName = '';
  try {
    playerName = String(localStorage.getItem(NAME) || '').slice(0, 12);
  } catch {}
  function readName() {
    playerName = $input('playerName').value.trim().slice(0, 12);
    try {
      if (playerName) localStorage.setItem(NAME, playerName);
      else localStorage.removeItem(NAME);
    } catch {}
    return playerName;
  }
  const esc = (s: unknown) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }) as Record<string, string>)[c],
    );
  const send = (m: ClientMessage) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(m));
      return true;
    }
    return false;
  };
  const status = (s: string) => {
    const el = $('onlineStatus');
    if (el) el.textContent = s;
  };
  function saveToken(value: string | null) {
    token = value;
    try {
      if (value) sessionStorage.setItem(SESSION, value);
      else sessionStorage.removeItem(SESSION);
    } catch {}
  }
  function clearPrediction() {
    pending = [];
    pred = null;
    predAcc = 0;
    seq = 0;
    history = [];
    clock = -Infinity;
    err = { x: 0, y: 0 };
  }
  function cancelRetry() {
    clearTimeout(retryTimer!);
    retryTimer = null;
    reconnectDeadlineReset();
  }
  function reconnectDeadlineReset() {
    retryDeadline = 0;
    reconnecting = false;
  }
  function renderReconnect() {
    setState('reconnecting');
    leaveMatchMenu();
    $('overlay').hidden = false;
    $('panel').innerHTML =
      '<div class="eyebrow">' +
      t('online.lost.eyebrow') +
      '</div><h1>' +
      t('online.lost.title') +
      '</h1><p>' +
      t('online.lost.text') +
      '</p><p class="hint" id="onlineStatus">' +
      t('online.connecting') +
      '</p><button class="btn" id="onlineBack">' +
      t('btn.toMenu') +
      '</button>';
    $('onlineBack').onclick = leave;
  }
  function retry() {
    if (leaving || !token) return;
    if (Date.now() >= retryDeadline) {
      failResume(t('online.expired'));
      return;
    }
    clearTimeout(retryTimer!);
    retryTimer = setTimeout(() => {
      if (!leaving && token) connect({ type: 'resume', token }, true);
    }, 850);
  }
  function beginReconnect() {
    if (!token) {
      failResume(t('online.closed'));
      return;
    }
    if (!reconnecting) {
      retryDeadline = Date.now() + 30000;
      reconnecting = true;
      pending = [];
      pred = null;
      predAcc = 0;
      keys.clear();
      keyOrder.length = 0;
      actions.forEach((a) => (a.bomb = a.laser = false));
      renderReconnect();
    }
    retry();
  }
  function failResume(msg: string) {
    cancelRetry();
    active = false;
    clearPrediction();
    saveToken(null);
    if (ws) {
      const s = ws;
      ws = null;
      s.close();
    }
    room = null;
    restore();
    renderEntry(msg);
  }
  function connect(action: ClientMessage, resume = false) {
    if (!oldOptions) oldOptions = { ...options };
    if (!hosted) {
      status(t('online.needsServer'));
      return;
    }
    if (ws?.readyState === WebSocket.OPEN) {
      send(action);
      return;
    }
    if (ws?.readyState === WebSocket.CONNECTING) return;
    status(t('online.connecting'));
    leaving = false;
    const url = new URL('/ws', location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    let current: WebSocket;
    try {
      current = new WebSocket(url);
      ws = current;
    } catch {
      if (resume) retry();
      else status(t('online.unreachable'));
      return;
    }
    current.onopen = () => {
      if (current === ws) send(action);
    };
    current.onmessage = (e) => {
      if (current !== ws) return;
      try {
        message(JSON.parse(e.data));
      } catch (err) {
        console.error('Online message', err);
      }
    };
    current.onerror = () => status(t('online.unreachable'));
    current.onclose = () => {
      if (current !== ws || leaving) return;
      ws = null;
      if (token) beginReconnect();
      else {
        active = false;
        restore();
        renderEntry(t('online.closed'));
      }
    };
    if (resume) {
      clearTimeout(retryTimer!);
      retryTimer = setTimeout(() => {
        if (current === ws && reconnecting) {
          ws = null;
          current.close();
          retry();
        }
      }, 4000);
    }
  }
  function renderEntry(msg = '') {
    setState('online-menu');
    $('overlay').hidden = false;
    $('panel').innerHTML =
      '<div class="eyebrow">' +
      t('online.eyebrow') +
      '</div><h1>' +
      t('online.title') +
      '</h1><p>' +
      t('online.text') +
      '</p><label class="name-label">' +
      t('online.name') +
      '<input id="playerName" maxlength="12" value="' +
      esc(playerName) +
      '" placeholder="' +
      t('online.name.placeholder') +
      '" autocomplete="off" spellcheck="false"></label><button class="play" id="createRoom">' +
      t('online.create') +
      '</button><div class="join-row"><input id="roomCode" maxlength="6" placeholder="' +
      t('online.code.placeholder') +
      '" aria-label="' +
      t('online.code') +
      '" autocomplete="off" autocapitalize="characters"><button class="btn" id="joinRoom">' +
      t('online.join') +
      '</button></div><p class="hint" id="onlineStatus">' +
      esc(msg || (!hosted ? t('online.noServer') : '')) +
      '</p><button class="btn" id="onlineBack">' +
      t('btn.back') +
      '</button>';
    $('createRoom').onclick = () => connect({ type: 'create', name: readName() });
    $('joinRoom').onclick = () => {
      const code = $input('roomCode').value.trim().toUpperCase();
      if (!/^[A-Z2-9]{6}$/.test(code)) {
        status(t('online.code.invalid'));
        return;
      }
      connect({ type: 'join', code, name: readName() });
    };
    $('playerName').onchange = readName;
    $('onlineBack').onclick = leave;
  }
  function open() {
    if (!ready) return;
    oldOptions = { ...options };
    renderEntry();
  }
  function restore() {
    if (oldOptions) Object.assign(options, oldOptions);
    oldOptions = null;
    leaveMatchMenu();
  }
  function leave() {
    leaving = true;
    cancelRetry();
    active = false;
    clearPrediction();
    if (ws) {
      send({ type: 'leave' });
      const s = ws;
      ws = null;
      s.close();
    }
    saveToken(null);
    room = null;
    restore();
    actions.forEach((a) => (a.bomb = a.laser = false));
    showMenu();
  }
  // Own names keep the cat next to them, so everyone finds their figure.
  const slotLabel = (i: number) => {
    const name = room!.names?.[i] || CATS[i];
    return name === CATS[i] ? name : name + ' · ' + CATS[i];
  };
  function renderLobby() {
    if (!room) return;
    setState('online-lobby');
    leaveMatchMenu();
    $('overlay').hidden = false;
    const host = room.host === id,
      humans = room.humans;
    const world = room.world || DEFAULT_WORLD;
    const rows = Array.from(
      { length: room.total },
      (_, i) =>
        '<div class="lobby-slot"><span>' +
        esc(slotLabel(i)) +
        '</span><span>' +
        (humans[i]
          ? humans[i].connected === false
            ? t('online.slot.reconnect')
            : humans[i].id === id
              ? t('hud.you')
              : t('online.slot.online')
          : 'CPU') +
        '</span></div>',
    ).join('');
    $('panel').innerHTML =
      '<div class="eyebrow">' +
      t('online.code') +
      '</div><h1 class="room-code">' +
      esc(room.code) +
      '</h1><button class="btn" id="copyCode">' +
      t('online.code.copy') +
      '</button><div class="lobby-slots">' +
      rows +
      '</div>' +
      (host
        ? '<div class="settings"><label>' +
          t('online.cats') +
          '<select id="onlineTotal">' +
          Array.from({ length: 5 - Math.max(2, humans.length) }, (_, i) => {
            const n = i + Math.max(2, humans.length);
            return '<option value="' + n + '">' + n + '</option>';
          }).join('') +
          '</select></label><label>' +
          t('online.cpu') +
          '<select id="onlineDifficulty">' +
          ['easy', 'normal', 'hard']
            .map((d) => '<option value="' + d + '">' + t('difficulty.' + d) + '</option>')
            .join('') +
          '</select></label></div><label class="world-label">' +
          t('online.arena') +
          '<select id="onlineWorld">' +
          worldSelectOptions(world, worldName) +
          '</select></label>' +
          rulesButton('onlineRules', room) +
          '<button class="play" id="onlineStart">' +
          t('menu.start') +
          '</button>'
        : '<p>' +
          esc(
            t('online.arenaIs', { world: worldName(validWorld(world) || world === 'random' ? world : DEFAULT_WORLD) }),
          ) +
          '</p><p>' +
          esc(t('rules.title') + ': ' + rulesSummary(room)) +
          '</p><p>' +
          t('online.waitHost') +
          '</p>') +
      '<p class="hint" id="onlineStatus"></p><button class="btn" id="onlineBack">' +
      t('online.leave') +
      '</button>';
    $('copyCode').onclick = () => {
      if (navigator.clipboard?.writeText)
        navigator.clipboard
          .writeText(room!.code)
          .then(() => status(t('online.code.copied')))
          .catch(() => status(t('online.code.show', { code: room!.code })));
      else status(t('online.code.show', { code: room!.code }));
    };
    $('onlineBack').onclick = leave;
    if (host) {
      $select('onlineTotal').value = String(room.total);
      $select('onlineDifficulty').value = room.difficulty;
      $select('onlineWorld').value = world;
      const config = () =>
        send({
          type: 'config',
          total: +$select('onlineTotal').value,
          difficulty: $select('onlineDifficulty').value as Difficulty,
          world: $select('onlineWorld').value,
        });
      $('onlineRules').onclick = () => openRules('online-lobby');
      $('onlineTotal').onchange = config;
      $('onlineDifficulty').onchange = config;
      $('onlineWorld').onchange = config;
      $('onlineStart').onclick = () => send({ type: 'start' });
      $button('onlineStart').disabled = humans.some((p) => p.connected === false);
    }
  }
  function result(s: { winner: Notice | string }) {
    leaveMatchMenu();
    $('overlay').hidden = false;
    const host = room?.host === id,
      share = meowShare?.markup() || { teaser: '', button: '' };
    $('panel').innerHTML =
      '<div class="eyebrow">' +
      t('online.result.eyebrow') +
      '</div><h1>' +
      esc(say(s.winner)) +
      '</h1><p>' +
      esc(t('online.room', { code: room?.code || '' })) +
      '</p>' +
      (host
        ? '<button class="play" id="onlineAgain">' + t('result.again') + '</button>'
        : '<p>' + t('online.waitHost') + '</p>') +
      share.teaser +
      '<p class="hint" id="onlineStatus"></p><div class="result-actions">' +
      share.button +
      '<button class="btn" id="onlineBack">' +
      t('online.leave') +
      '</button></div>';
    if (host) $('onlineAgain').onclick = () => send({ type: 'start' });
    $('onlineBack').onclick = leave;
    meowShare?.bind(() => result({ winner }));
  }
  // Use exactly the shared movement and collision logic; do not predict hits/drops.
  function stepPrediction(p: Player | null, dir: DirIndex | null) {
    if (p?.alive && !(game.players[slot]?.stun > 0)) movement(p, dir === null ? null : DIRS[dir], STEP);
  }
  function reconcile(ack: number) {
    const me = game.players[slot],
      before = pred && { x: pred.x + err.x, y: pred.y + err.y };
    pending = pending.filter((x) => x.seq > ack);
    if (!me?.alive) {
      pred = null;
      pending = [];
      err = { x: 0, y: 0 };
      return;
    }
    pred = { ...me, predictionLost: [] };
    for (const p of pending) stepPrediction(pred, p.dir);
    // Keep the drawn position where it was and let the difference fade; a jump of more than a tile is a real teleport.
    if (before) {
      const dx = before.x - pred.x,
        dy = before.y - pred.y;
      err = Math.abs(dx) + Math.abs(dy) > 1 ? { x: 0, y: 0 } : { x: dx, y: dy };
    }
  }
  // Snapshot times come from the server simulation; the least delayed snapshot defines the shared clock, so network jitter does not shake the playback.
  function record(s: Snapshot) {
    const t = s.sim * 1000;
    clock = Math.max(clock - CLOCK_DRIFT_MS, t - performance.now());
    const frame = { t, cats: s.players.map((p) => position(p)), dog: s.dog ? position(s.dog) : null };
    if (history.length && history.at(-1)!.t >= t) history[history.length - 1] = frame;
    else history.push(frame);
    if (history.length > 8) history.shift();
  }
  function sample(pick: (f: Frame) => Cell | null | undefined): Cell | null | undefined {
    if (!history.length) return null;
    const t = performance.now() + clock - INTERP_MS;
    let i = history.length - 1;
    while (i > 0 && history[i].t > t) i--;
    const a = history[i],
      b = history[Math.min(i + 1, history.length - 1)],
      pa = pick(a),
      pb = pick(b);
    if (!pa || !pb) return pb || pa;
    const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
    if (Math.abs(pb.x - pa.x) + Math.abs(pb.y - pa.y) > 1.5) return k < 1 ? pa : pb;
    return { x: pa.x + (pb.x - pa.x) * k, y: pa.y + (pb.y - pa.y) * k };
  }
  const placed = <T extends Mover>(p: T, v: Cell | null | undefined): T =>
    v ? { ...p, x: v.x, y: v.y, tx: v.x, ty: v.y } : p;
  function view(p: Player) {
    if (!active) return p;
    if (p.i === slot && pred && p.alive) return placed(pred, { x: pred.x + err.x, y: pred.y + err.y });
    return placed(
      p,
      sample((f) => f.cats[p.i]),
    );
  }
  function viewDog(d: Dog) {
    return active
      ? placed(
          d,
          sample((f) => f.dog),
        )
      : d;
  }
  // 'presence' is not part of the protocol in server/protocol.ts; no server sends it.
  function message(m: ServerMessage | { type: 'presence'; host: string }) {
    if (m.type === 'hello') {
      id = m.id;
      if (m.protocol !== PROTOCOL) {
        leaving = true;
        cancelRetry();
        active = false;
        clearPrediction();
        saveToken(null);
        const s = ws;
        ws = null;
        s?.close();
        room = null;
        restore();
        renderEntry(t('online.outdated'));
      }
      return;
    }
    if (m.type === 'session') {
      id = m.id;
      saveToken(m.token);
      return;
    }
    if (m.type === 'resumed') {
      id = m.id;
      cancelRetry();
      return;
    }
    if (m.type === 'resume_failed') {
      failResume(t('err.' + m.error));
      return;
    }
    if (m.type === 'error') {
      status(t('err.' + m.error));
      return;
    }
    if (m.type === 'room') {
      room = m;
      // The host has the game rules open: draw them again with what the server now holds.
      if (state === 'rules' && rulesReturn === 'online-lobby' && m.status === 'lobby' && m.host === id) {
        renderRules(rulesFocus);
        return;
      }
      if (m.status === 'lobby' || (!active && state !== 'reconnecting')) renderLobby();
      else if (state === 'ended') result({ winner });
      else if (state === 'playing' && m.humans.some((p) => p.connected === false))
        toast({ k: 'online.peerReconnect' }, 2);
      return;
    }
    if (m.type === 'presence') {
      if (room) room.host = m.host;
      return;
    }
    if (m.type === 'start') {
      slot = m.slot;
      active = true;
      clearPrediction();
      boardKey = '';
      game.particles = [];
      meowShare?.clear();
      keys.clear();
      keyOrder.length = 0;
      actions.forEach((a) => (a.bomb = a.laser = false));
      options.mode = 'versus';
      setActiveWorld(m.world || DEFAULT_WORLD);
      syncFlaps(room?.flaps !== false);
      setState('playing');
      leaveMatchMenu();
      $('overlay').hidden = true;
      sound('pick');
      return;
    }
    if (m.type === 'snapshot' && active) {
      const s = m.data,
        was = state;
      // Snapshot cats come without the fields only the CPU and the local rules use (see PlayerSnapshot).
      game.players = s.players as Player[];
      const k = JSON.stringify(s.board);
      if (k !== boardKey) {
        game.board = s.board;
        boardKey = k;
        game.backgroundDirty = true;
      }
      if (s.world && s.world !== activeWorld) setActiveWorld(s.world);
      game.bombs = s.bombs;
      game.flames = s.flames;
      game.items = s.items;
      game.furballs = s.furballs || [];
      game.laser = s.laser;
      game.dog = s.dog;
      game.remaining = s.remaining;
      game.sim = s.sim;
      setWinner(s.winner);
      setState(s.state);
      record(s);
      reconcile(Number.isSafeInteger(m.acks?.[slot]) ? m.acks[slot] : -1);
      for (const ev of m.events || []) {
        // The fanfare marks the end of a round; the short effect is left out when it plays.
        if (ev.type === 'sound') {
          if (ev.kind !== 'win' || !meowMusic?.fanfare()) sound(ev.kind, ev.level);
        } else if (ev.type === 'rumble') rumble(ev);
        else if (ev.type === 'toast') toast(ev.msg, ev.seconds);
        else if (ev.type === 'puff') puff(ev.x, ev.y, ev.color, ev.n);
      }
      if (state === 'ended' && was !== 'ended') {
        meowShare?.record({
          mode: 'versus',
          online: true,
          world: activeWorld,
          difficulty: room?.difficulty,
          players: s.players,
          winningTeam: s.winningTeam,
          text: s.winner,
          local: [slot],
        });
        result(s);
      }
      renderHUD();
    }
  }
  function tick(dirs: PadDirs, dt = STEP) {
    if (active) {
      const step = Math.min(0.1, Math.max(0, dt)),
        k = Math.exp(-step / SMOOTH_S);
      stepParticles(step);
      err.x *= k;
      err.y *= k;
    }
    if (!active || state !== 'playing' || ws?.readyState !== WebSocket.OPEN) return;
    const d = dirs[0] || keyboard(0) || touchDir(),
      dir = d ? (d.n as DirIndex) : null,
      a = actions[0];
    predAcc += Math.min(0.1, Math.max(0, dt));
    while (predAcc + 1e-9 >= STEP) {
      predAcc = Math.max(0, predAcc - STEP);
      const input: InputMessage = { type: 'input', seq: ++seq, dir, bomb: a.bomb, laser: a.laser };
      if (!send(input)) break;
      pending.push({ seq: input.seq, dir });
      if (pending.length > 120) pending.shift();
      if (!pred && game.players[slot]?.alive) pred = { ...game.players[slot], predictionLost: [] };
      stepPrediction(pred, dir);
      a.bomb = a.laser = false;
    }
    if (actions[1]) actions[1].bomb = actions[1].laser = false;
  }
  function neutral() {
    if (active) {
      send({ type: 'input', seq: ++seq, dir: null, bomb: false, laser: false });
      pending = [];
      pred = null;
      predAcc = 0;
      actions.forEach((a) => (a.bomb = a.laser = false));
    }
  }
  function autoResume() {
    if (!hosted) return;
    let saved;
    try {
      saved = sessionStorage.getItem(SESSION);
    } catch {}
    if (saved && /^[0-9a-f]{48}$/.test(saved)) {
      oldOptions = { ...options };
      token = saved;
      leaving = false;
      beginReconnect();
    }
  }
  const api = {
    open,
    leave,
    tick,
    lobby: renderLobby,
    rules: () => (room && room.host === id && room.status !== 'playing' ? room : null),
    config: (change: Omit<ConfigMessage, 'type'>) => send({ type: 'config', ...change }),
    neutral,
    autoResume,
    view,
    viewDog,
    predicted: (p: Player) => (pred?.i === p.i && p.alive ? pred : p),
    restart: () => {
      if (room?.host === id) send({ type: 'start' });
    },
    get active() {
      return active || reconnecting;
    },
    get connected() {
      return !!ws || reconnecting || state === 'online-menu' || state === 'online-lobby';
    },
    get slot() {
      return slot;
    },
  };
  window.meowOnline = api;
  return api;
})();

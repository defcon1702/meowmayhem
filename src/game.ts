import { meowOnline } from './online.ts';
import { meowShare } from './share.ts';
import { meowMusic } from './music.ts';
import type { Host, Notice, PadDirs } from '../shared/index.ts';
import {
  DEFAULT_WORLD,
  worldFlaps,
  validWorld,
  WORLD_IDS,
  clamp,
  createPlayer,
  resolveWorld,
  OX,
  TILE,
  OY,
  rand,
  STEP,
  NAMES,
  DIRS,
} from '../shared/index.ts';
import { sound, masterGain, SOUND_GAIN } from './audio.ts';
import { $ } from './dom.ts';
import { stopShake, canvas, draw, presentShake, shakeOffset, rumble, withoutPaintedClock, shake } from './draw.ts';
import { renderHUD } from './hud.ts';
import { t, worldName, worldShort, say, onLang } from './i18n.ts';
import { padSlots, padUsed, keys, keyOrder, usesKeyboard, gamepads, keyboard } from './input.ts';
import { touchDir, syncTouch } from './touch.ts';
import {
  showSetup,
  matchMenu,
  closeMatchMenu,
  openMatchMenu,
  renderPause,
  showMenu,
  menuKey,
  currentScreen,
  syncScreen,
  screenEnter,
} from './menu.ts';
import { recordRound, openRanking, ranking } from './ranking.ts';
import { game, options, makeBoard, actions, update, hooks, movement, place, castLaser } from './round.ts';
import {
  cancelCapture,
  cancelPadLearning,
  capturing,
  captureKey,
  padLearning,
  renderSettings,
} from './settings-panel.ts';
import { boundAction, settings, volume, onSettings } from './settings.ts';
import { applyLook, tailFrame, poseOf, lidFrame, earFrame, dogPose, cats, loadArt, art } from './sprites.ts';
import { PREVIEW_W, PREVIEW_H, drawWorldPreview, worldPreviewArt } from './world-art.ts';
export type Mode = 'solo' | 'coop' | 'versus';
// Every screen the page can be on; a running round is 'playing'.
export type State =
  | 'splash'
  | 'menu'
  | 'setup'
  | 'rules'
  | 'help'
  | 'settings'
  | 'leaderboard'
  | 'share'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'online-menu'
  | 'online-lobby'
  | 'reconnecting';
export const modeCounts: Record<Mode, number> = { solo: 3, coop: 2, versus: 2 };
export let activeWorld = DEFAULT_WORLD,
  flapsOn = true;
game.flaps = worldFlaps(activeWorld);
export function setActiveWorld(id: string) {
  const next = validWorld(id) ? id : DEFAULT_WORLD;
  if (next !== activeWorld) {
    activeWorld = next;
    game.flaps = flapsOn ? worldFlaps(next) : [];
    game.backgroundDirty = true;
  }
}
// Cat flaps can be switched off in the game rules; the arena then has none, in the rules and in the picture.
export function syncFlaps(on: boolean) {
  if (on === flapsOn) return;
  flapsOn = on;
  game.flaps = on ? worldFlaps(activeWorld) : [];
  game.backgroundDirty = true;
}
export function worldPicker(value: string): string {
  return (
    '<div class="world-label">' +
    t('menu.arena') +
    '</div><div class="world-picker">' +
    [...WORLD_IDS, 'random']
      .map(
        (id) =>
          '<button class="world-card ' +
          (id === value ? 'active' : '') +
          '" data-world="' +
          id +
          '" aria-pressed="' +
          (id === value) +
          '" aria-label="' +
          worldName(id) +
          '"><canvas width="' +
          PREVIEW_W +
          '" height="' +
          PREVIEW_H +
          '" data-preview="' +
          id +
          '"></canvas><span>' +
          (id === 'random' ? t('world.random') : worldShort(id)) +
          '</span></button>',
      )
      .join('') +
    '</div>'
  );
}
export function bindWorldPicker(panel: ParentNode, onSelect: (id: string) => void) {
  panel.querySelectorAll<HTMLElement>('[data-world]').forEach((b) => (b.onclick = () => onSelect(b.dataset.world!)));
  panel.querySelectorAll<HTMLCanvasElement>('[data-preview]').forEach((c) => drawWorldPreview(c, c.dataset.preview!));
}
export function chooseWorld(id: string) {
  if (id !== 'random' && !validWorld(id)) return;
  options.world = id;
  if (id !== 'random') setActiveWorld(id);
  showSetup();
}
let accumulator = 0;
export let state: State = 'menu',
  toastUntil = 0,
  winner: Notice | string = '',
  last = performance.now();
export let ready = false;
export function humans() {
  return options.mode === 'solo' ? 1 : 2;
}
export function cpuMin() {
  return options.mode === 'versus' ? 0 : 1;
}
export function cpuMax() {
  return 4 - humans();
}
export function setMode(mode: Mode) {
  modeCounts[options.mode as Mode] = options.cpu;
  options.mode = mode;
  options.cpu = clamp(modeCounts[mode], cpuMin(), cpuMax());
  showSetup();
}
// Empty arena behind the menus; also forgets which gamepad belonged to whom.
export function resetBoard() {
  accumulator = 0;
  stopShake();
  padSlots.fill(null);
  cancelCapture();
  game.players = Array.from({ length: humans() + options.cpu }, (_, i) =>
    createPlayer(i, i < humans(), options.mode === 'coop' ? (i < 2 ? 0 : 1) : i),
  );
  game.bombs = [];
  game.flames = [];
  game.items = [];
  game.particles = [];
  game.furballs = [];
  game.dog = null;
  game.laser = null;
  game.remaining = 150;
  makeBoard(false);
  renderHUD(true);
}
export function start() {
  if (meowOnline?.active) {
    meowOnline.restart();
    return;
  }
  if (!ready) return;
  meowShare?.clear();
  setActiveWorld(resolveWorld(options.world, activeWorld));
  syncFlaps(options.flaps !== false);
  accumulator = 0;
  game.players = Array.from({ length: humans() + options.cpu }, (_, i) =>
    createPlayer(i, i < humans(), options.mode === 'coop' ? (i < 2 ? 0 : 1) : i),
  );
  makeBoard();
  game.bombs = [];
  game.flames = [];
  game.items = [];
  game.particles = [];
  game.furballs = [];
  game.laser = null;
  game.dog = null;
  game.dogAt = 45;
  game.sim = 0;
  game.remaining = 150;
  game.nextBomb = 1;
  stopShake();
  padUsed.fill(false);
  state = 'playing';
  $('overlay').hidden = true;
  actions.forEach((a) => (a.bomb = a.laser = false));
  keys.clear();
  keyOrder.length = 0;
  sound('pick');
  renderHUD(true);
  toast({ k: options.mode === 'coop' ? 'start.coop' : 'start.go' }, 2);
}
// Particles are cosmetic and exist only in the browser; the server engine reports a puff as an event.
export function puff(x: number, y: number, color: string, n = 8) {
  for (let j = 0; j < n; j++) {
    let a = Math.random() * Math.PI * 2,
      s = 10 + Math.random() * 32;
    game.particles.push({
      x: OX + (x + 0.5) * TILE,
      y: OY + (y + 0.5) * TILE,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      t: 0.25 + Math.random() * 0.35,
      color,
      size: 1 + rand(3),
    });
  }
}
export function toast(s: Notice | string, seconds = 1.8) {
  $('toast').textContent = say(s);
  $('toast').hidden = false;
  toastUntil = performance.now() + seconds * 1000;
}
// Online the match cannot stop: the menu opens on top and the cat stands still.
export function pause(lost?: string | Event) {
  const note = typeof lost === 'string' ? lost : '';
  if (meowOnline?.active) {
    if (state === 'playing') {
      if (matchMenu) closeMatchMenu();
      else openMatchMenu(note);
    }
    return;
  }
  if (state === 'playing') {
    accumulator = 0;
    state = 'paused';
    keys.clear();
    keyOrder.length = 0;
    renderPause(note);
  } else if (state === 'paused') {
    accumulator = 0;
    state = 'playing';
    $('overlay').hidden = true;
    actions.forEach((a) => (a.bomb = a.laser = false));
  }
}
function finish(text: Notice, winningTeam: number | null = null) {
  if (state !== 'playing') return;
  recordRound(options.mode, winningTeam);
  meowShare?.record({
    mode: options.mode,
    online: false,
    world: activeWorld,
    difficulty: options.difficulty,
    players: game.players,
    winningTeam,
    text,
    local: game.players.filter((p) => p.human).map((p) => p.i),
  });
  state = 'ended';
  winner = text;
  renderResult();
  if (!meowMusic?.fanfare()) sound('win');
  renderHUD(true);
}
export function renderResult() {
  const text = say(winner),
    share = meowShare?.markup() || { teaser: '', button: '' };
  $('overlay').hidden = false;
  $('panel').innerHTML =
    '<div class="eyebrow">' +
    t('result.eyebrow') +
    '</div><h1>' +
    text +
    '</h1><p>' +
    (options.mode === 'coop' ? t('result.team') : t('result.quiet', { world: worldName(activeWorld) })) +
    '</p><button class="play" id="again">' +
    t('result.again') +
    '</button>' +
    share.teaser +
    '<div class="result-actions"><button class="btn" id="leaderboard">' +
    t('rank.title') +
    '</button>' +
    share.button +
    '<button class="btn" id="back">' +
    t('btn.toMenu') +
    '</button></div>';
  $('again').onclick = start;
  $('back').onclick = showMenu;
  $('leaderboard').onclick = openRanking;
  meowShare?.bind(renderResult);
}
$('pause').onclick = pause;
window.addEventListener('keydown', (e) => {
  // While a gamepad is being learned the keyboard only cancels.
  if (padLearning) {
    e.preventDefault();
    if (e.code === 'Escape') {
      cancelPadLearning();
      renderSettings();
    }
    return;
  }
  if (capturing) {
    captureKey(e);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (state !== 'playing' || matchMenu) {
    menuKey(e);
    return;
  }
  const bound = boundAction(e.code),
    pauseKey = e.code === 'Escape' || (e.code === 'KeyP' && !bound);
  if (bound || pauseKey) e.preventDefault();
  if (e.repeat) return;
  if (pauseKey) {
    pause();
    return;
  }
  if (!keys.has(e.code)) {
    keys.add(e.code);
    keyOrder.push(e.code);
  }
  if (bound && usesKeyboard(bound.player) && (bound.action === 'bomb' || bound.action === 'laser'))
    actions[bound.player][bound.action] = true;
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  let i = keyOrder.indexOf(e.code);
  if (i >= 0) keyOrder.splice(i, 1);
});
window.addEventListener('blur', () => {
  if (capturing || padLearning) {
    cancelCapture();
    renderSettings();
  }
  keys.clear();
  keyOrder.length = 0;
  if (meowOnline?.active) meowOnline.neutral();
  else if (state === 'playing') pause();
});
function refreshSettings() {
  applyLook();
  if (!settings.shake) {
    stopShake();
    canvas.style.transform = 'none';
  }
  if (masterGain) masterGain.gain.value = SOUND_GAIN * volume('sound');
  // A changed device is not a lost gamepad.
  padUsed.fill(false);
}
// The language can be changed in the main menu and in the settings; both are simply drawn again.
function refreshLanguage() {
  if (!ready) return;
  const s = currentScreen();
  if (s === 'menu') showMenu();
  else if (s === 'settings') renderSettings();
  renderHUD(true);
}
onSettings(refreshSettings);
onLang(refreshLanguage);
refreshSettings();
// Fixed 60 Hz simulation, inputs are sampled before stepping. No CSS zoom on a blast.
function runFixedSteps(dt: number, padDirs: PadDirs) {
  if (state !== 'playing') {
    accumulator = 0;
    return 0;
  }
  accumulator += clamp(dt, 0, 0.1);
  let steps = 0;
  while (accumulator + 1e-9 >= STEP && steps < 6 && state === 'playing') {
    accumulator = Math.max(0, accumulator - STEP);
    update(STEP, padDirs);
    steps++;
  }
  if (state !== 'playing') accumulator = 0;
  return steps;
}
export function frame(now: number) {
  const dt = clamp((now - last) / 1000, 0, 0.1);
  last = now;
  const d = gamepads();
  if (meowOnline?.active) meowOnline.tick(d, dt);
  else runFixedSteps(dt, d);
  if (performance.now() > toastUntil) $('toast').hidden = true;
  draw();
  presentShake(shakeOffset(dt));
  renderHUD();
  syncScreen();
  syncTouch(game.players[meowOnline?.active ? meowOnline.slot : 0], art);
  requestAnimationFrame(frame);
}
// Exposed diagnostics for automated local regression tests, no network or data collection.
// What the rules need from the page (see Host in shared/rules.ts). The functions are looked up at call time.
Object.assign(hooks, {
  sound: (kind, level) => sound(kind, level),
  rumble: (b) => rumble(b),
  puff: (x, y, color, n) => puff(x, y, color, n),
  toast: (msg, seconds) => toast(msg, seconds),
  finish: (msg, team) => finish(msg, team),
  keyboard: (i) => keyboard(i) || (i === 0 ? touchDir() : null),
} satisfies Host);
window.meowDebug = {
  screenEnter,
  worldPreviewArt,
  withoutPaintedClock,
  tailFrame,
  poseOf,
  lidFrame,
  earFrame,
  dogPose,
  ranking: () => JSON.parse(JSON.stringify(ranking)),
  spriteInfo: () =>
    cats.map((dirs, c) => ({
      name: NAMES[c],
      directions: dirs.map((s) => ({
        w: s.width,
        h: s.height,
        opaque: [...s.getContext('2d')!.getImageData(0, 0, s.width, s.height).data].filter(
          (v, i) => i % 4 === 3 && v > 0,
        ).length,
      })),
    })),
  snapshot: () => ({
    state,
    world: activeWorld,
    options: { ...options },
    players: game.players.map((p) => ({ ...p })),
    bombs: game.bombs.map((b) => ({ ...b })),
    flames: game.flames.map((f) => ({ ...f })),
    board: game.board.map((r) => [...r]),
    items: game.items.map((i) => ({ ...i })),
    remaining: game.remaining,
    sim: game.sim,
    dog: game.dog,
    laser: game.laser,
    shake,
    settings: JSON.parse(JSON.stringify(settings)),
  }),
  setMode,
  chooseWorld,
  start,
  pause,
  move: (i: number, d: number) => movement(game.players[i], DIRS[d], STEP),
  place: (i: number) => place(game.players[i]),
  setLaser: (i: number) => {
    game.players[i].laser = 1;
  },
  castLaser: (i: number) => castLaser(game.players[i]),
  advance: (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 60) && state === 'playing'; i++) update(1 / 60, []);
  },
  setHP: (i: number, hp: number) => {
    game.players[i].hp = hp;
    game.players[i].alive = hp > 0;
  },
};
loadArt().catch((e) => {
  $('panel').textContent = t('error.art') + ' ' + e.message;
  console.error(e);
});
// Other modules cannot assign to an imported binding; the screen and the winner change through these.
export function setState(v: State) {
  return (state = v);
}
export function setWinner(v: Notice | string) {
  return (winner = v);
}
// All graphics are decoded; rounds can be drawn from now on.
export function artLoaded() {
  ready = true;
}

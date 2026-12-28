// Drawing the arena, the cats and everything on the board, including screen shake.
import { meowOnline } from './online.ts';
import {
  clamp,
  dist,
  cell,
  TILE,
  DEFAULT_WORLD,
  W,
  H,
  OY,
  ROWS,
  OX,
  COLS,
  ROLL_SPEED,
  position,
  COLORS,
  ringPos,
  ghostAim,
  FUR_RANGE,
  rand,
} from '../shared/index.ts';
import { $canvas } from './dom.ts';
import { state, activeWorld, ready } from './game.ts';
import { playerPads, pads } from './input.ts';
import { game } from './round.ts';
import { settings } from './settings.ts';
import { calmMotion, poseOf, poseCasts, cats, imgs, art, dogPoses, dogPose } from './sprites.ts';
import type { Pic } from './sprites.ts';
import type { Bomb, Cell, Dog, Player } from '../shared/index.ts';
import { drawAlternateWorld } from './world-art.ts';
// What is sorted by depth and drawn standing on the board.
// Firefox's older rumble interface, which the DOM typings no longer carry.
interface LegacyPad extends Gamepad {
  hapticActuators?: { pulse?(strength: number, duration: number): Promise<unknown> }[];
}
type Drawable = (Player & { kind: 'cat' }) | (Dog & { kind: 'dog' });
export const canvas = $canvas('board'),
  ctx = canvas.getContext('2d', { alpha: false })!;
ctx.imageSmoothingEnabled = false;
const SHAKE_TIME = 0.25,
  SHAKE_PIXELS = 2;
export let shakeFrame: HTMLCanvasElement | null = null;
export let frameCache: HTMLCanvasElement | null = null,
  shake = 0,
  shakeStrength = 0;
// Shakes the screen and the gamepads for a blast at this cell.
export function rumble(b: Cell) {
  if (settings.shake) {
    shake = SHAKE_TIME;
    shakeStrength = SHAKE_PIXELS;
  }
  if (!settings.rumble) return;
  playerPads(pads()).forEach((pad, i) => {
    const p = game.players[meowOnline?.active ? meowOnline.slot : i];
    if (!pad || !p?.alive) return;
    const proximity = 1 - clamp(dist(cell(p), b) / 9, 0, 1),
      strength = 0.18 + 0.65 * proximity,
      duration = 110 + Math.round(100 * proximity);
    try {
      const a = pad.vibrationActuator;
      if (a?.playEffect)
        Promise.resolve(
          a.playEffect('dual-rumble', {
            startDelay: 0,
            duration,
            strongMagnitude: strength,
            weakMagnitude: Math.min(1, strength * 0.8 + 0.15),
          }),
        ).catch(() => {});
      else if ((pad as LegacyPad).hapticActuators?.[0]?.pulse)
        Promise.resolve((pad as LegacyPad).hapticActuators![0]!.pulse!(strength, duration)).catch(() => {});
    } catch (e) {}
  });
}
// A rolling yarn ball changes its cell at once in the rules; on screen it follows at rolling speed, offline and online alike.
const ballAt = new Map<number, Cell>();
let ballSeen = 0;
function ballPlace(b: Bomb, step: number) {
  let at = ballAt.get(b.id);
  if (!at || Math.abs(at.x - b.x) + Math.abs(at.y - b.y) > 2.5) {
    at = { x: b.x, y: b.y };
    ballAt.set(b.id, at);
  }
  for (const k of ['x', 'y'] as const) {
    const gap = b[k] - at[k];
    at[k] = Math.abs(gap) <= step ? b[k] : at[k] + Math.sign(gap) * step;
  }
  return { x: Math.round(at.x * TILE) / TILE, y: Math.round(at.y * TILE) / TILE };
}
// Two steps per tile while the dog walks, standing pose when it waits.
export const ITEM_ICONS = ['kick', 'catnip', 'mega'];
// Catnip curse above a cat's head: a small green spiral whose bright dot runs around.
const CURSE_SPIRAL = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [-1, 2],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [2, -1],
  [3, -1],
  [3, 0],
  [3, 1],
];
function drawCurse(x: number, y: number, time: number) {
  ctx.fillStyle = '#2a1512';
  ctx.fillRect(x - 4, y - 4, 10, 9);
  CURSE_SPIRAL.forEach(([a, b], k) => {
    ctx.fillStyle = (k + Math.floor(time * 10)) % 6 === 0 ? '#e9ffc9' : k % 2 ? '#5fae4a' : '#9fdc72';
    ctx.fillRect(x - 1 + a, y - 1 + b, 1, 1);
  });
}
function drawSprite(img: Pic | undefined, x: number, y: number, w: number, h = w) {
  if (!img) return;
  let s = Math.min(w / img.width, h / img.height),
    iw = Math.round(img.width * s),
    ih = Math.round(img.height * s);
  ctx.drawImage(img, Math.round(x + (w - iw) / 2), Math.round(y + h - ih), iw, ih);
}
function drawCat(p: Player, x: number, y: number) {
  const pose = settings.look === 'grid' && !calmMotion?.matches ? poseOf(p.i, performance.now()) : 0,
    img = pose ? poseCasts[pose][p.i][p.dir] : cats[p.i][p.dir],
    w = img.width,
    h = img.height;
  const sx = Math.round(x - w / 2),
    sy = Math.round(y + 12 - h);
  const paw = Math.min(2, h);
  // The body never bobs. Only alternating paws change by one native pixel.
  ctx.drawImage(img, 0, 0, w, h - paw, sx, sy, w, h - paw);
  const motion = state === 'playing' && (p.human ? p.moving : p.progress < 1),
    phase = Math.floor((p.human ? p.walk : p.progress) * 4) % 2,
    mid = Math.floor(w / 2);
  ctx.drawImage(img, 0, h - paw, mid, paw, sx, sy + h - paw - (motion && phase === 0 ? 1 : 0), mid, paw);
  ctx.drawImage(
    img,
    mid,
    h - paw,
    w - mid,
    paw,
    sx + mid,
    sy + h - paw - (motion && phase === 1 ? 1 : 0),
    w - mid,
    paw,
  );
}
// The garden painting carries a mock-up clock on its roof. Cover it with the roof next to it; the real clock lives in the HUD.
export function withoutPaintedClock(img: Pic): Pic {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d');
  if (!x) return img;
  x.imageSmoothingEnabled = false;
  x.drawImage(img, 0, 0);
  x.drawImage(img, 432, 112, 194, 40, 626, 112, 194, 40);
  x.drawImage(img, 636, 162, 174, 10, 636, 152, 174, 10);
  return c;
}
function drawFrame() {
  if (activeWorld !== DEFAULT_WORLD) {
    drawAlternateWorld(ctx, activeWorld, game.board, imgs.worlds?.[activeWorld], art, game.flaps);
    return;
  }
  ctx.fillStyle = '#422a47';
  ctx.fillRect(0, 0, W, H);
  const g = imgs.garden;
  ctx.drawImage(g, 0, 119, 1448, 106, 0, 0, W, OY);
  ctx.drawImage(g, 0, 998, 1448, 88, 0, OY + ROWS * TILE, W, H - (OY + ROWS * TILE));
  ctx.drawImage(g, 0, 225, 116, 773, 0, OY, OX, ROWS * TILE);
  ctx.drawImage(g, 1349, 225, 99, 773, OX + COLS * TILE, OY, W - OX - COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      let px = OX + x * TILE,
        py = OY + y * TILE;
      ctx.fillStyle = (x + y) % 2 ? '#8aa84e' : '#91ad50';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.drawImage(art.floor, (x * 5 + y * 3) % 9 === 0 ? 451 : 118, 64, 201, 198, px, py, TILE, TILE);
      if ((x + y) % 2) {
        ctx.fillStyle = '#524d2522';
        ctx.fillRect(px, py, TILE, TILE);
      }
      ctx.fillStyle = '#374d2730';
      ctx.fillRect(px, py + TILE - 1, TILE, 1);
      ctx.fillRect(px + TILE - 1, py, 1, TILE);
    }
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      let a = game.board[y][x];
      if (a) {
        let px = OX + x * TILE,
          py = OY + y * TILE;
        ctx.fillStyle = '#24302950';
        ctx.fillRect(px + 3, py + 27, 27, 4);
        drawSprite(a === 1 ? art.lantern : (x + y) % 3 === 0 ? art.planter : art.crate, px + 1, py - 2, 30, 32);
      }
    }
}
export function draw() {
  if (!ready) return;
  if (game.backgroundDirty || !frameCache) {
    drawFrame();
    if (frameCache) {
      const bc = frameCache.getContext('2d')!;
      bc.imageSmoothingEnabled = false;
      bc.drawImage(canvas, 0, 0);
    }
    game.backgroundDirty = false;
  } else ctx.drawImage(frameCache, 0, 0);
  for (let a of game.items) {
    let px = OX + a.x * TILE,
      py = OY + a.y * TILE;
    ctx.fillStyle = '#ffe6a43b';
    ctx.fillRect(px + 5, py + 5, 22, 23);
    drawSprite(art[a.type], px + 5, py + 5 + Math.round(Math.sin(a.age * 5) * 2), 22, 22);
    if (a.type === 'cap') {
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(px + 22, py + 4, 6, 2);
      ctx.fillRect(px + 24, py + 2, 2, 6);
    }
  }
  const ballNow = performance.now(),
    ballStep = Math.min(0.1, (ballNow - ballSeen) / 1000) * ROLL_SPEED;
  ballSeen = ballNow;
  for (const id of ballAt.keys()) if (!game.bombs.some((b) => b.id === id)) ballAt.delete(id);
  for (let b of game.bombs) {
    const at = ballPlace(b, ballStep);
    let px = OX + at.x * TILE,
      py = OY + at.y * TILE,
      sz = (b.mega ? 30 : 26) + Math.round(Math.sin(b.t * 14) * 2);
    ctx.fillStyle = '#3a2a3a50';
    ctx.fillRect(px + 5, py + 28, 22, 3);
    drawSprite(
      b.t < 0.7 && Math.floor(b.t * 16) % 2 === 0 ? art.charged : art.ball,
      px + (TILE - sz) / 2,
      py + (b.mega ? 31 : 29) - sz,
      sz,
      sz,
    );
    // A big ball is larger and throws four sparks that circle it.
    if (b.mega)
      for (let k = 0; k < 4; k++) {
        const a = (calmMotion?.matches ? 0 : b.t * 4) + (k * Math.PI) / 2,
          sx = Math.round(px + 16 + Math.cos(a) * 15),
          sy = Math.round(py + 15 + Math.sin(a) * 15);
        ctx.fillStyle = '#2a1512';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
        ctx.fillStyle = k % 2 ? '#fff3ac' : '#f7c93c';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
  }
  for (let f of game.flames) {
    let x = OX + f.x * TILE,
      y = OY + f.y * TILE,
      k = clamp(f.t / 0.55, 0, 1);
    ctx.fillStyle = 'rgba(255,131,180,' + (0.3 + k * 0.5) + ')';
    ctx.fillRect(x + 1, y + 1, 30, 30);
    ctx.fillStyle = '#ffe1a0';
    ctx.fillRect(x + 4, y + 13, 24, 6);
    ctx.fillRect(x + 13, y + 4, 6, 24);
    ctx.fillStyle = '#fff8e0';
    ctx.fillRect(x + 10, y + 10, 12, 12);
    if (f.center) {
      ctx.fillStyle = '#ff82ba';
      ctx.fillRect(x + 8, y + 8, 16, 16);
      ctx.fillStyle = '#fff1d2';
      ctx.fillRect(x + 11, y + 11, 10, 10);
    }
  }
  if (game.laser) {
    let x = OX + (game.laser.x + 0.5) * TILE,
      y = OY + (game.laser.y + 0.5) * TILE;
    ctx.fillStyle = '#ff00403b';
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = '#ff3658';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#fff5f5';
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  const online = meowOnline?.active ? meowOnline : null;
  const drawables: Drawable[] = game.players
    .filter((p) => p.alive)
    .map((p): Drawable => ({ ...(online ? online.view(p) : p), kind: 'cat' }));
  if (game.dog && game.dog.warning <= 0)
    drawables.push({ ...(online ? online.viewDog(game.dog) : game.dog), kind: 'dog' });
  drawables.sort((a, b) => position(a).y - position(b).y);
  for (let p of drawables) {
    const pos = position(p);
    let x = OX + (pos.x + 0.5) * TILE,
      y = OY + (pos.y + 0.5) * TILE;
    ctx.fillStyle = '#263a2d70';
    ctx.fillRect(Math.round(x - 10), Math.round(y + 11), 20, 3);
    if (p.kind === 'dog') {
      ctx.drawImage(dogPoses[dogPose(p)][p.dir], Math.round(x - 16), Math.round(y - 20));
      continue;
    }
    if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) continue;
    drawCat(p, x, y);
    if (p.stun > 0)
      for (let k = 0; k < 3; k++) {
        const a = game.sim * 9 + k * 2.094;
        ctx.fillStyle = k % 2 ? '#fff3a8' : '#ffd23e';
        ctx.fillRect(Math.round(x + Math.cos(a) * 9) - 1, Math.round(y - 22 + Math.sin(a) * 3) - 1, 3, 3);
      }
    if (p.curse && (p.curseT > 2 || calmMotion?.matches || Math.floor(p.curseT * 6) % 2 === 0))
      drawCurse(Math.round(x), Math.round(y - 25), calmMotion?.matches ? 0 : game.sim);
    ctx.fillStyle = COLORS[p.i];
    ctx.fillRect(Math.round(x - 7), Math.round(y + 14), 14, 2);
    if (p.human) {
      ctx.fillStyle = '#342a3e';
      ctx.fillRect(Math.round(x - 5), Math.round(y - 27), 10, 7);
      ctx.fillStyle = COLORS[p.i];
      ctx.font = '7px MeowPixel, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P' + (p.i + 1), Math.round(x), Math.round(y - 21));
    }
  }
  // Ghosts float on the rim, half transparent, looking into the arena; a small fur ball in front of them shows that one is ready to throw.
  for (const p of game.players) {
    const g = p.ghost;
    if (p.alive || !g) continue;
    const q = ringPos(g.s),
      a = ghostAim(g.s),
      x = OX + (q.x + 0.5) * TILE,
      y = OY + (q.y + 0.5) * TILE - Math.round(Math.abs(Math.sin(game.sim * 3 + p.i)) * 2),
      img = cats[p.i][a ? (a.dy > 0 ? 0 : a.dy < 0 ? 2 : a.dx > 0 ? 3 : 1) : 0];
    ctx.globalAlpha = 0.7;
    ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y + 12 - img.height));
    ctx.globalAlpha = 1;
    if (a && g.cool <= 0) {
      // In front of the cat and clear of its sprite, in the colours of the flying fur ball.
      const bx = Math.round(x + a.dx * 19),
        by = Math.round(a.dy > 0 ? y + 17 : a.dy < 0 ? y - 25 : y - 1);
      ctx.fillStyle = '#2a1512';
      ctx.fillRect(bx - 3, by - 4, 5, 7);
      ctx.fillRect(bx - 4, by - 3, 7, 5);
      ctx.fillStyle = '#d9b48a';
      ctx.fillRect(bx - 2, by - 3, 3, 5);
      ctx.fillRect(bx - 3, by - 2, 5, 3);
      ctx.fillStyle = '#f3dcc0';
      ctx.fillRect(bx - 2, by - 2, 2, 2);
      ctx.fillStyle = '#b98f66';
      ctx.fillRect(bx, by, 1, 1);
    }
  }
  for (const f of game.furballs) {
    const x = Math.round(OX + (f.x + f.dx * f.go + 0.5) * TILE),
      y = Math.round(OY + (f.y + f.dy * f.go + 0.5) * TILE),
      h = Math.round(Math.sin(Math.min(1, f.go / FUR_RANGE) * Math.PI) * 6);
    ctx.fillStyle = '#263a2d70';
    ctx.fillRect(x - 4, y + 8, 8, 3);
    ctx.fillStyle = '#2a1512';
    ctx.fillRect(x - 5, y - 6 - h, 10, 10);
    ctx.fillStyle = '#d9b48a';
    ctx.fillRect(x - 4, y - 5 - h, 8, 8);
    ctx.fillStyle = '#f3dcc0';
    ctx.fillRect(x - 3, y - 4 - h, 3, 3);
    ctx.fillStyle = '#b98f66';
    ctx.fillRect(x + 1, y - h, 2, 2);
  }
  for (let p of game.particles) {
    // Colour and size are optional in the rules' Particle; the page's puff() always sets both.
    ctx.fillStyle = p.color!;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size!, p.size!);
  }
  // scattered petals remain decorative, never obscure gameplay
  for (let i = 0; i < 5; i++) {
    let x = (i * 111 + game.sim * 7) % W,
      y = (i * 53 + game.sim * 13) % H;
    if (x < OX || x >= OX + COLS * TILE || y < OY || y >= OY + ROWS * TILE) {
      ctx.fillStyle = '#f9a5c5';
      ctx.fillRect(x | 0, y | 0, 3, 2);
    }
  }
}
export function shakeOffset(dt: number) {
  if (!settings.shake || shake <= 0) {
    stopShake();
    return { x: 0, y: 0 };
  }
  const amount = Math.round(shakeStrength);
  const v = { x: rand(amount * 2 + 1) - amount, y: rand(amount * 2 + 1) - amount };
  shake = Math.max(0, shake - dt);
  if (!shake) shakeStrength = 0;
  return v;
}
export function presentShake(offset: Cell) {
  if (!shakeFrame || (!offset.x && !offset.y)) return;
  const sc = shakeFrame.getContext('2d')!;
  sc.imageSmoothingEnabled = false;
  sc.drawImage(canvas, 0, 0);
  ctx.fillStyle = '#422a47';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(shakeFrame, offset.x, offset.y);
}
// Ends a running screen shake at once.
export function stopShake() {
  shake = 0;
  shakeStrength = 0;
}
// The two off-screen copies of the board: the cached background and the frame that is shifted while shaking.
export function createFrameBuffers() {
  frameCache = document.createElement('canvas');
  shakeFrame = document.createElement('canvas');
  frameCache.width = shakeFrame.width = W;
  frameCache.height = shakeFrame.height = H;
}

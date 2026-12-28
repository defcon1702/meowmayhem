// Cat and dog sprites: loading the sheets, cutting frames, and the small gestures (blink, tail, ear).
import { meowOnline } from './online.ts';
import { withoutPaintedClock, ITEM_ICONS, createFrameBuffers } from './draw.ts';
import { ready, artLoaded, frame, state } from './game.ts';
import { renderHUD } from './hud.ts';
import { drawFront, showSplash } from './menu.ts';
import { makeBoard } from './round.ts';
import { settings } from './settings.ts';
import type { Mover } from '../shared/index.ts';
// Anything the board draws from: a loaded sheet or a canvas cut from one.
export type Pic = HTMLImageElement | HTMLCanvasElement;
// Source rectangle in a sheet: x, y, width, height.
export type Rect = [number, number, number, number];
// One look of the four cats: cast[cat][direction].
export type Cast = HTMLCanvasElement[][];
// The sheets; loadArt() fills them before anything is drawn.
export interface Sheets {
  cats: HTMLImageElement;
  cats32: HTMLImageElement;
  dog: HTMLImageElement;
  items: HTMLImageElement;
  tiles: HTMLImageElement;
  garden: Pic;
  splash: HTMLImageElement;
  worlds?: Record<string, HTMLImageElement>;
}
// Obstacles and pickups by name, plus the floor sheet.
export type Art = Record<string, Pic>;
type Gesture = { kind: 'blink' | 'tail' | 'ear'; at: number; again: boolean };
export const imgs = {} as Sheets,
  cats: Cast = [],
  casts: Record<string, Cast> = {},
  art: Art = {},
  poseCasts: Cast[] = [],
  dogPoses: HTMLCanvasElement[][] = [];
const load = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    let i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = url;
  });
export function sprite(image: Pic, rect: Rect, threshold = 165, maxSize = 32) {
  const [x, y, w, h] = rect,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cctx = c.getContext('2d')!;
  cctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  let im = cctx.getImageData(0, 0, w, h),
    d = im.data,
    l = w,
    t = h,
    r = -1,
    b = -1;
  for (let yy = 0; yy < h; yy++)
    for (let xx = 0; xx < w; xx++) {
      let k = (yy * w + xx) * 4;
      if (d[k + 3] < threshold) d[k + 3] = 0;
      else {
        d[k + 3] = 255;
        l = Math.min(l, xx);
        r = Math.max(r, xx);
        t = Math.min(t, yy);
        b = Math.max(b, yy);
      }
    }
  cctx.putImageData(im, 0, 0);
  if (r < 0) return c;
  const res = document.createElement('canvas');
  const ratio = Math.min(maxSize / (r - l + 1), maxSize / (b - t + 1));
  res.width = Math.max(1, Math.round((r - l + 1) * ratio));
  res.height = Math.max(1, Math.round((b - t + 1) * ratio));
  const rc = res.getContext('2d')!;
  rc.imageSmoothingEnabled = false;
  rc.drawImage(c, l, t, r - l + 1, b - t + 1, 0, 0, res.width, res.height);
  return res;
}
// Cell of one cat (0-3) and direction (0-3) in the character sheet.
export function catRect(c: number, d: number): Rect {
  const xx = [0, 385, 725, 1045, 1456].map((v) => Math.round((v * imgs.cats.width) / 1456)),
    yy = [0, 305, 550, 801, 1088].map((v) => Math.round((v * imgs.cats.height) / 1088));
  return [xx[c], yy[d], xx[c + 1] - xx[c], yy[d + 1] - yy[d]];
}
// Grid cats are drawn at their final size: whole 32 px cells, no trimming and no scaling.
// The sheet holds one block of four cats per pose: rest, lids half, lids closed, tail left, tail right, ear flicked.
function gridCell(c: number, d: number, pose = 0) {
  const s = document.createElement('canvas');
  s.width = s.height = 32;
  s.getContext('2d')!.drawImage(imgs.cats32, (pose * 4 + c) * 32, d * 32, 32, 32, 0, 0, 32, 32);
  return s;
}
// Blinking, tail wagging and ear flicking are decoration: every cat has its own clock in this browser, nothing of it is part of the rules or the network.
// A cat does one of them at a time, so the sheet needs no mixed poses and the arena stays calm.
export const BLINK_MS = 210,
  calmMotion = (() => {
    try {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)') || null;
    } catch (e) {
      return null;
    }
  })();
export function lidFrame(ms: number) {
  return ms < 0 || ms >= BLINK_MS ? 0 : ms < 60 || ms >= 150 ? 1 : 2;
}
// Two swings of 130 ms per position; 1 is left, 2 is right.
const WAG_STEP = 130,
  WAG_SWINGS = [1, 0, 2, 0, 1, 0, 2, 0],
  WAG_MS = WAG_STEP * WAG_SWINGS.length;
export function tailFrame(ms: number) {
  return ms < 0 || ms >= WAG_MS ? 0 : WAG_SWINGS[Math.floor(ms / WAG_STEP)];
}
// Two flicks of 90 ms with a pause of 90 ms.
const EAR_STEP = 90,
  EAR_MS = EAR_STEP * 3;
export function earFrame(ms: number) {
  return ms < 0 || ms >= EAR_MS || Math.floor(ms / EAR_STEP) % 2 ? 0 : 1;
}
const GESTURE_MS = { blink: BLINK_MS, tail: WAG_MS, ear: EAR_MS },
  gestures = Array.from({ length: 4 }, (): Gesture => ({ kind: 'blink', at: 0, again: false }));
// Pose block of cat i at time now (ms). After a gesture the cat rests 1.8 to 4.2 s, then blinks (half of the time), wags or flicks an ear; now and then a second blink follows at once.
export function poseOf(i: number, now: number) {
  const g = gestures[i];
  if (now >= g.at + GESTURE_MS[g.kind]) {
    if (g.again) {
      g.again = false;
      g.at = now + 90;
    } else {
      const r = Math.random();
      g.kind = r < 0.5 ? 'blink' : r < 0.75 ? 'tail' : 'ear';
      g.at = now + 1800 + Math.random() * 2400;
      g.again = g.kind === 'blink' && Math.random() < 0.18;
    }
  }
  const ms = now - g.at;
  return g.kind === 'blink' ? lidFrame(ms) : g.kind === 'tail' ? [0, 3, 4][tailFrame(ms)] : earFrame(ms) * 5;
}
export function applyLook() {
  const cast = casts[settings.look];
  if (!cast || cats[0] === cast[0]) return;
  cats.splice(0, cats.length, ...cast);
  if (ready) renderHUD(true);
}
export async function loadArt() {
  [imgs.cats, imgs.cats32, imgs.dog, imgs.items, imgs.tiles, imgs.garden, imgs.splash] = await Promise.all(
    [ASSETS.cats, ASSETS.cats32, ASSETS.dog, ASSETS.items, ASSETS.tiles, ASSETS.garden, ASSETS.splash].map(load),
  );
  imgs.garden = withoutPaintedClock(imgs.garden);
  imgs.worlds = {};
  await Promise.all(
    Object.entries(ASSETS.worldImages || {}).map(async ([id, url]) => {
      imgs.worlds![id] = await load(url);
    }),
  );
  const cast = (cell: (c: number, d: number) => HTMLCanvasElement): Cast =>
    Array.from({ length: 4 }, (_, c) => Array.from({ length: 4 }, (_, d) => cell(c, d)));
  casts.grid = cast(gridCell);
  poseCasts.push(casts.grid);
  for (let pose = 1; pose < 6; pose++) poseCasts.push(cast((c, d) => gridCell(c, d, pose)));
  casts.classic = cast((c, d) => sprite(imgs.cats, catRect(c, d), 190, 30));
  applyLook();
  // The dog sheet holds three poses (standing, step A, step B) in columns and the four directions in rows.
  for (let pose = 0; pose < 3; pose++)
    dogPoses.push(
      Array.from({ length: 4 }, (_, d) => {
        const s = document.createElement('canvas');
        s.width = s.height = 32;
        s.getContext('2d')!.drawImage(imgs.dog, pose * 32, d * 32, 32, 32, 0, 0, 32, 32);
        return s;
      }),
    );
  // Longest side in game pixels, so that nothing but the pulsing yarn ball is scaled again while drawing.
  const ART_SIZE: Record<string, number> = { lantern: 32, planter: 30, crate: 30, ball: 28, charged: 28 };
  const boxes: Record<string, Rect> = {
    lantern: [805, 58, 172, 212],
    planter: [1125, 59, 208, 210],
    crate: [126, 333, 188, 190],
    rock: [440, 332, 222, 189],
    ball: [782, 343, 213, 181],
    charged: [1120, 300, 224, 230],
    range: [102, 575, 216, 190],
    fish: [450, 578, 201, 181],
    laser: [770, 596, 240, 161],
    speed: [1085, 597, 270, 154],
    box: [446, 833, 196, 185],
  };
  for (const [name, rect] of Object.entries(boxes)) art[name] = sprite(imgs.tiles, rect, 194, ART_SIZE[name] || 22);
  art.cap = sprite(imgs.tiles, boxes.ball, 194, 22);
  // The newer pickups come from tools/item_sprites.py: one row of 22 px icons.
  ITEM_ICONS.forEach((name, k) => {
    const s = document.createElement('canvas');
    s.width = s.height = 22;
    s.getContext('2d')!.drawImage(imgs.items, k * 22, 0, 22, 22, 0, 0, 22, 22);
    art[name] = s;
  });
  art.floor = imgs.tiles;
  createFrameBuffers();
  artLoaded();
  makeBoard(false);
  drawFront();
  showSplash();
  meowOnline?.autoResume();
  requestAnimationFrame(frame);
}
export function dogPose(d: Mover) {
  return state === 'playing' && d.progress < 1 ? (d.progress < 0.5 ? 1 : 2) : 0;
}

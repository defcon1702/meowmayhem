// Original pixel-art environment renderer. All coordinates are native pixels.
// Shared obstacle footprint and silhouettes ensure the same collision rules in every arena.
import { W, H, OY, OX, ROWS, TILE, COLS, worldFlaps, DEFAULT_WORLD, WORLD_IDS } from '../shared/index.ts';
import { imgs, art } from './sprites.ts';
import type { Art, Pic } from './sprites.ts';
import type { Cell } from '../shared/index.ts';
type Ctx = CanvasRenderingContext2D;
interface Palette {
  base: string;
  alt: string;
  line: string;
  light: string;
  shadow: string;
  wall: string;
  trim: string;
}
const ARENA_PALETTES: Record<string, Palette> = {
  'living-room': {
    base: '#bd895d',
    alt: '#d3a16f',
    line: '#9e704e',
    light: '#ebbf8c',
    shadow: '#6b413e',
    wall: '#ab6c75',
    trim: '#f1b8a2',
  },
  'vet-clinic': {
    base: '#a4d5d7',
    alt: '#c7e6df',
    line: '#79afb7',
    light: '#eef5e5',
    shadow: '#487381',
    wall: '#6e9aab',
    trim: '#d8ebdf',
  },
  'midnight-matsuri': {
    base: '#3d7892',
    alt: '#39708b',
    line: '#2b4e76',
    light: '#5997a4',
    shadow: '#212746',
    wall: '#493568',
    trim: '#ecb16b',
  },
  'mochi-workshop': {
    base: '#a9d8bd',
    alt: '#ffcab2',
    line: '#8cb5a2',
    light: '#eff2d4',
    shadow: '#714d57',
    wall: '#a66d63',
    trim: '#f5b2a1',
  },
};
function pixelRect(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function block(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  body: string,
  top: string,
  dark: string,
  edge: string,
  front = 7,
) {
  const r = (a: number, b: number, d: number, e: number, f: string) => pixelRect(c, x + a, y + b, d, e, f);
  r(2, 0, w - 4, h, dark);
  r(0, 2, w, h - 4, dark);
  r(2, 2, w - 4, h - 4, body);
  r(3, 2, w - 6, h - front - 2, top);
  r(3, 2, w - 6, 1, edge);
  r(2, 3, 1, h - 6, edge);
  r(3, h - front, w - 6, 1, dark);
  r(3, h - 3, w - 6, 1, body);
  r(w - 3, 3, 1, h - 6, dark);
}
function paw(c: Ctx, x: number, y: number, col: string) {
  for (const [a, b, w, h] of [
    [2, 0, 2, 2],
    [6, 0, 2, 2],
    [0, 2, 2, 2],
    [8, 2, 2, 2],
    [3, 3, 4, 1],
    [2, 4, 6, 2],
    [3, 6, 4, 1],
  ])
    pixelRect(c, x + a, y + b, w, h, col);
}
// Tufted cushion: a button with four creases, or a paw print instead.
function cushion(c: Ctx, x: number, y: number, body = '#c36682', light = '#efafad', dark = '#663d5c', print = '') {
  block(c, x, y, 24, 19, body, light, dark, '#ffe0c4', 5);
  if (print) {
    paw(c, x + 7, y + 4, print);
    return;
  }
  pixelRect(c, x + 11, y + 7, 2, 2, dark);
  for (const [a, b] of [
    [8, 4],
    [15, 4],
    [8, 11],
    [15, 11],
  ])
    pixelRect(c, x + a, y + b, 1, 1, body);
  for (const [a, b] of [
    [9, 5],
    [14, 5],
    [9, 10],
    [14, 10],
  ])
    pixelRect(c, x + a, y + b, 1, 1, body);
}
function boxArt(c: Ctx, x: number, y: number, body = '#bc854c', top = '#e4b772', dark = '#74503e') {
  block(c, x, y, 24, 23, body, top, dark, '#f8deb0', 8);
  pixelRect(c, x + 10, y + 2, 4, 13, '#f2dfb6');
  pixelRect(c, x + 10, y + 15, 4, 5, '#c79861');
  pixelRect(c, x + 4, y + 17, 5, 1, dark);
  pixelRect(c, x + 5, y + 19, 3, 1, dark);
}
// Drawn on 28 px and centred on the 32 px tile by drawAlternateWorld: the floor stays visible around every obstacle.
function obstacle(c: Ctx, id: string, type: number, x: number, y: number, variant = 0) {
  const r = (a: number, b: number, w: number, h: number, col: string) => pixelRect(c, x + a, y + b, w, h, col);
  r(2, 24, 24, 3, '#20192d55');
  if (id === 'living-room') {
    if (type === 1) {
      // upholstered scratching tower with a sisal post
      block(c, x + 2, y + 20, 24, 7, '#8f5d6b', '#b47a85', '#583749', '#f3bd9e', 3);
      r(10, 9, 8, 13, '#734a3d');
      r(11, 10, 6, 12, '#c69a62');
      for (let i = 11; i < 22; i += 3) r(11, i, 6, 1, '#986d49');
      block(c, x + 2, y + 1, 24, 13, '#8c556d', '#d09199', '#5d3b53', '#f0b9ab', 5);
      r(8, 5, 12, 3, '#e6a5a9');
    } else if (variant % 3 === 0) {
      cushion(c, x + 2, y + 7, '#ac637d', '#eb9da8', '#734359');
    } else if (variant % 3 === 1) {
      boxArt(c, x + 2, y + 4);
    } else {
      cushion(c, x + 2, y + 7, '#518f89', '#87b7aa', '#365f63', '#e3f4d3');
    }
  } else if (id === 'vet-clinic') {
    if (type === 1) {
      // bolted examination pedestal
      block(c, x + 3, y + 20, 22, 7, '#568492', '#7faab2', '#3b586c', '#b9d6d3', 3);
      r(10, 10, 8, 12, '#416c7e');
      r(12, 11, 4, 10, '#d7e5df');
      block(c, x + 1, y + 1, 26, 13, '#488c9b', '#a1d9d4', '#385c70', '#f0faf0', 4);
      r(5, 4, 18, 2, '#d3eee3');
    } else if (variant % 2 === 0) {
      // transport carrier
      block(c, x + 1, y + 3, 26, 24, '#7c9eac', '#aec7c9', '#415968', '#dae8dc', 9);
      r(9, 1, 10, 3, '#38596b');
      r(10, 2, 8, 2, '#d5e4d9');
      r(5, 11, 18, 12, '#354d60');
      r(7, 12, 14, 9, '#7297a1');
      for (let i = 8; i < 21; i += 3) r(i, 12, 1, 9, '#dce4dc');
      r(6, 15, 16, 1, '#395f73');
      r(14, 18, 2, 2, '#f8d08b');
    } else {
      block(c, x + 2, y + 5, 24, 21, '#b4d9cb', '#e6efe2', '#4a7881', '#fff9da', 7);
      r(12, 8, 4, 11, '#cc7886');
      r(8, 12, 12, 4, '#cc7886');
      r(5, 21, 18, 1, '#6a9ca0');
    }
  } else if (id === 'midnight-matsuri') {
    if (type === 1) {
      block(c, x + 1, y + 1, 26, 26, '#47417e', '#817cbb', '#27254b', '#aca0d7', 13);
      paw(c, x + 9, y + 16, '#dfbfbc');
    } else {
      block(c, x + 1, y + 4, 26, 23, '#a83648', '#d94d49', '#4f2846', '#ffc96f', 10);
      r(4, 8, 20, 3, '#ffd05e');
      r(12, 5, 4, 19, '#ffb84c');
      r(8, 3, 4, 4, '#ffda78');
      r(16, 3, 4, 4, '#ffda78');
      r(9, 7, 10, 2, '#965040');
    }
  } else {
    if (type === 1) {
      block(c, x + 3, y + 1, 22, 26, '#4e8d86', '#a8d7ba', '#315e65', '#e6f4cc', 10);
      r(6, 6, 16, 2, '#eaf6d8');
      r(8, 18, 12, 5, '#75b9a2');
      r(6, 23, 16, 1, '#c6e7c9');
    } else {
      block(c, x + 2, y + 10, 24, 17, '#b97d47', '#e5b26e', '#664344', '#f9dda5', 7);
      for (let i = 5; i < 24; i += 4) r(i, 16, 1, 8, '#ce965a');
      const dark = variant % 2 ? '#689b76' : '#b95d83',
        light = variant % 2 ? '#b9dba1' : '#f5afbf';
      for (const [a, b] of [
        [5, 8],
        [12, 5],
        [18, 8],
        [11, 11],
      ]) {
        r(a, b, 7, 6, dark);
        r(a + 1, b - 1, 5, 5, light);
        r(a + 2, b, 2, 1, '#fff0ce');
      }
      r(10, 17, 8, 2, '#a84f56');
      r(12, 18, 3, 7, '#dc746a');
    }
  }
}
function roomFrame(c: Ctx, id: string, p: Palette) {
  const r = (x: number, y: number, w: number, h: number, col: string) => pixelRect(c, x, y, w, h, col);
  r(0, 0, W, H, p.shadow);
  r(0, 0, W, OY - 4, p.wall);
  // Wallpaper paneling, wood or white skirting, and inset wall edges.
  for (let x = 0; x < W; x += 16) {
    r(x, 2, 8, 34, id === 'living-room' ? '#bc7f86' : '#86b4bd');
    r(x + 1, 2, 1, 33, '#ffffff22');
  }
  r(0, 36, W, 8, p.shadow);
  r(0, 36, W, 2, p.trim);
  r(0, 40, W, 2, '#ffffff28');
  r(0, OY, OX, ROWS * TILE, p.wall);
  r(OX + COLS * TILE, OY, OX, ROWS * TILE, p.wall);
  r(0, OY + ROWS * TILE, W, H - (OY + ROWS * TILE), p.shadow);
  for (let y = OY; y < OY + ROWS * TILE; y += 14) {
    r(3, y, 23, 11, p.wall);
    r(W - 26, y, 23, 11, p.wall);
    r(3, y + 1, 20, 1, p.trim);
    r(W - 26, y + 1, 20, 1, p.trim);
  }
  r(26, OY, 5, ROWS * TILE, p.trim);
  r(W - 31, OY, 5, ROWS * TILE, p.trim);
  // The furniture along the wall was laid out for a width of 428 and stays centred.
  const mid = (W - 428) / 2,
    floor = OY + ROWS * TILE,
    mr = (x: number, ...a: [number, number, number, string]) => r(x + mid, ...a),
    mb = (x: number, ...a: [number, number, number, string, string, string, string, number?]) =>
      block(c, x + mid, ...a);
  if (id === 'living-room') {
    // Window with curtains, framed paw portrait, sofa and shelving.
    mb(35, 3, 73, 30, '#92666d', '#f1c7b1', '#754655', '#ffdfb9', 5);
    mr(42, 8, 59, 19, '#a0c9cb');
    mr(46, 8, 2, 19, '#eef2dc');
    mr(69, 8, 2, 19, '#eef2dc');
    mr(42, 17, 59, 2, '#eef2dc');
    mr(42, 22, 59, 5, '#94b99c');
    for (let i = 0; i < 5; i++) {
      mr(35 + i * 2, 4, 2, 26, i % 2 ? '#a95b73' : '#e08a9c');
      mr(97 + i * 2, 4, 2, 26, i % 2 ? '#a95b73' : '#e08a9c');
    }
    mb(151, 1, 116, 36, '#985a71', '#cd8d93', '#663e54', '#f4beaa', 11);
    for (let i = 0; i < 3; i++) {
      mb(157 + i * 35, 6, 33, 23, '#a7657b', '#e2a2a3', '#885269', '#f5c2ae', 6);
    }
    mb(146, 14, 12, 21, '#a7657b', '#d995a0', '#663e54', '#f4beaa', 7);
    mb(261, 14, 12, 21, '#a7657b', '#d995a0', '#663e54', '#f4beaa', 7);
    mb(319, 2, 55, 34, '#936249', '#c99667', '#65443e', '#f2ca93', 5);
    for (let i = 0; i < 5; i++) mr(324 + i * 8, 6 + (i % 2) * 2, 6, 18, ['#a0b7a5', '#cb7382', '#d5aa64'][i % 3]);
    mr(322, 25, 48, 3, '#68483e');
    for (let y = 60; y < floor - 11; y += 65) {
      cushion(c, 3, y, '#b86a83', '#e5a0a9', '#75435c');
      boxArt(c, W - 27, y + 6);
    }
    for (let x = 36; x < W - 28; x += 22) {
      r(x, floor + 4, 18, 24, '#a96d83');
      r(x + 2, floor + 6, 14, 19, '#d5a39b');
      r(x + 5, floor + 10, 8, 10, '#f0c4a4');
    }
    r(15, floor + 1, W - 30, 3, '#f2c2a8');
  } else {
    // Reception desk, medicine cabinets and a prominent clinic cross.
    mb(30, 3, 76, 33, '#729ca7', '#d4e5e0', '#466674', '#eef8e8', 15);
    for (let i = 0; i < 4; i++) {
      mr(35 + i * 17, 7, 15, 13, '#b7d7d1');
      mr(37 + i * 17, 9, 4, 7, '#e5f1d9');
      mr(43 + i * 17, 11, 5, 5, '#b77f91');
    }
    mb(145, 5, 137, 33, '#729daa', '#c2e0d9', '#3a6477', '#f7f8e6', 16);
    mr(157, 7, 112, 7, '#e7f2dc');
    mr(196, 21, 35, 13, '#e2efe2');
    mr(211, 22, 5, 11, '#bd7187');
    mr(207, 25, 13, 5, '#bd7187');
    mb(321, 4, 78, 32, '#6e9ca8', '#d7e9dd', '#456978', '#f6f7df', 12);
    mr(329, 7, 62, 15, '#527c8e');
    mr(333, 9, 54, 10, '#b9ded7');
    mr(348, 11, 24, 6, '#eff3d9');
    for (let y = 61; y < floor - 6; y += 58) {
      block(c, 4, y, 23, 24, '#6293a2', '#b1d5d0', '#486b7a', '#ecf5dc', 8);
      r(10, y + 6, 10, 2, '#fff8df');
      block(c, W - 27, y, 23, 23, '#7da9b1', '#d2e8de', '#466674', '#f8f5db', 10);
      r(W - 17, y + 7, 3, 10, '#cb7a88');
      r(W - 20, y + 10, 9, 3, '#cb7a88');
    }
    for (let x = 34; x < W - 30; x += 26) {
      block(c, x, floor + 3, 24, 24, '#699ba6', '#bce0d4', '#486e7c', '#edf7e2', 8);
    }
  }
}
// Cat flap set into the floor: frame, swinging door with a paw print, two hinges. Sits inside the tile with air around it.
function flapArt(c: Ctx, px: number, py: number, p: Palette) {
  const r = (a: number, b: number, w: number, h: number, col: string) => pixelRect(c, px + a, py + b, w, h, col);
  r(6, 7, 20, 19, '#2a151240');
  r(5, 5, 22, 20, p.shadow);
  r(6, 6, 20, 18, p.trim);
  r(8, 8, 16, 15, p.shadow);
  r(9, 9, 14, 13, '#3b2a3f');
  r(9, 9, 14, 2, '#5a4560');
  r(10, 11, 12, 11, p.light);
  r(10, 20, 12, 2, p.line);
  r(11, 8, 3, 2, p.trim);
  r(18, 8, 3, 2, p.trim);
  paw(c, px + 11, py + 12, p.shadow);
}
export function drawAlternateWorld(
  c: Ctx,
  id: string,
  grid: number[][],
  img: Pic | null | undefined,
  art: Art,
  flapList: Cell[] = worldFlaps(id),
) {
  const p = ARENA_PALETTES[id];
  if (!p) return;
  c.imageSmoothingEnabled = false;
  const r = (x: number, y: number, w: number, h: number, col: string) => pixelRect(c, x, y, w, h, col);
  if (img) {
    const upper = id === 'midnight-matsuri' ? 119 : 120,
      top = id === 'midnight-matsuri' ? 224 : 234,
      bottom = id === 'midnight-matsuri' ? 987 : 1046,
      left = id === 'midnight-matsuri' ? 101 : 75,
      right = id === 'midnight-matsuri' ? 1345 : 1370;
    r(0, 0, W, H, p.shadow);
    c.drawImage(img, 0, upper, 1448, top - upper, 0, 0, W, OY);
    c.drawImage(img, 0, bottom, 1448, 1086 - bottom, 0, OY + ROWS * TILE, W, H - OY - ROWS * TILE);
    c.drawImage(img, 0, top, left, bottom - top, 0, OY, OX, ROWS * TILE);
    c.drawImage(img, right, top, 1448 - right, bottom - top, W - OX, OY, OX, ROWS * TILE);
  } else roomFrame(c, id, p);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const px = OX + x * TILE,
        py = OY + y * TILE,
        even = (x + y) % 2;
      r(px, py, TILE, TILE, even ? p.base : p.alt);
      if (id === 'living-room') {
        // staggered parquet, subtle grain
        for (let k = 0; k < 4; k++) {
          const a = py + k * 8;
          r(px, a + 7, TILE, 1, p.line);
          r(px + ((x * 13 + y * 7 + k * 11) % 28), a + 1, 1, 6, p.line);
          r(px + ((x * 7 + y * 13 + k * 5) % 21), a + 2, 8, 1, p.light);
        }
      } else if (id === 'midnight-matsuri') {
        if (img) c.drawImage(img, 321, 228, 86, 80, px, py, TILE, TILE);
        else
          for (let k = 0; k < 5; k++)
            r(px + ((x * 7 + y * 3 + k * 11) % 23), py + ((x * 3 + y * 9 + k * 7) % 23), 4, 3, p.light);
        if (even) r(px, py, TILE, TILE, '#242b5629');
      } else {
        r(px + 1, py + 1, TILE - 2, 1, '#ffffff45');
        r(px + 1, py + 1, 1, TILE - 2, '#ffffff3b');
        if (id === 'vet-clinic' && (x * 7 + y * 3) % 11 === 0) {
          r(px + 7, py + 7, 2, 2, '#ffffff60');
          r(px + 18, py + 19, 2, 2, '#ffffff60');
        }
      }
      r(px, py + TILE - 1, TILE, 1, p.line);
      r(px + TILE - 1, py, 1, TILE, p.line);
    }
  for (const f of flapList) flapArt(c, OX + f.x * TILE, OY + f.y * TILE, p);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (grid[y][x]) obstacle(c, id, grid[y][x], OX + x * TILE + 2, OY + y * TILE + 3, x + y * 3);
}
// Arena cards show a cut-out with the theme, not the whole arena. Values are the top left corner of a 3:2 window:
// in painting pixels (432 x 288) for the painted arenas, in game pixels (144 x 96) for the ones drawn above.
export const PREVIEW_W = 432,
  PREVIEW_H = 288,
  PREVIEW_CROP: Record<string, [number, number]> = {
    'koi-sakura': [0, 385],
    'living-room': [169, 0],
    'vet-clinic': [168, 0],
    'midnight-matsuri': [0, 330],
    'mochi-workshop': [196, 120],
  };
export function worldPreviewArt(id: string): [Pic, number, number, number, number] {
  const scene = id === DEFAULT_WORLD ? imgs.garden : imgs.worlds?.[id],
    [x, y] = PREVIEW_CROP[id];
  if (scene) return [scene, x, y, PREVIEW_W, PREVIEW_H];
  const temp = document.createElement('canvas');
  temp.width = W;
  temp.height = H;
  const grid = Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLS }, (_, x) => (x % 2 && y % 2 ? 1 : (x + y * 3) % 5 === 0 ? 2 : 0)),
  );
  drawAlternateWorld(temp.getContext('2d')!, id, grid, null, art);
  return [temp, x, y, PREVIEW_W / 3, PREVIEW_H / 3];
}
export function drawWorldPreview(canvas: HTMLCanvasElement, id: string) {
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  if (id !== 'random') {
    c.drawImage(...worldPreviewArt(id), 0, 0, PREVIEW_W, PREVIEW_H);
    return;
  }
  // Random: a strip of every arena behind the question mark.
  const strip = Math.ceil(PREVIEW_W / WORLD_IDS.length);
  WORLD_IDS.forEach((w, i) => {
    const [img, x, y, sw, sh] = worldPreviewArt(w),
      part = (strip / PREVIEW_W) * sw;
    c.drawImage(
      img,
      x + (sw - part) * (w === 'living-room' || w === 'vet-clinic' ? 0.5 : 0.12),
      y,
      part,
      sh,
      i * strip,
      0,
      strip,
      PREVIEW_H,
    );
  });
  pixelRect(c, 0, 0, PREVIEW_W, PREVIEW_H, '#2a163a8c');
  c.font = '192px MeowPixel, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#3a1d3c';
  c.fillText('?', PREVIEW_W / 2 + 12, PREVIEW_H / 2 + 12);
  c.fillStyle = '#ffdc91';
  c.fillText('?', PREVIEW_W / 2, PREVIEW_H / 2);
}

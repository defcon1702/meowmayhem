// Touch controls for the first local player: a stick that appears under the thumb on the left half of the screen,
// and two see-through buttons on the right.
import { DIRS, type Dir, type Player } from '../shared/index.ts';
import { $, $canvas } from './dom.ts';
import { actions } from './round.ts';
import type { Art } from './sprites.ts';

// Screen pixels: how far the thumb moves before a direction counts, and how far the knob travels.
const DEAD = 12,
  REACH = 40;
let finger: number | null = null,
  originX = 0,
  originY = 0,
  dir: Dir | null = null,
  iconsDrawn = false;
const playing = () => document.body.dataset.screen === 'playing';
function release() {
  finger = null;
  dir = null;
  $('stick').hidden = true;
}
// The direction the stick points to, or null.
export function touchDir(): Dir | null {
  return dir;
}
function place(x: number, y: number) {
  let dx = x - originX,
    dy = y - originY;
  const far = Math.hypot(dx, dy);
  // A thumb that wanders further than the stick reaches takes the stick along.
  if (far > REACH) {
    originX += (dx / far) * (far - REACH);
    originY += (dy / far) * (far - REACH);
    dx = x - originX;
    dy = y - originY;
  }
  dir =
    Math.max(Math.abs(dx), Math.abs(dy)) < DEAD
      ? null
      : Math.abs(dx) > Math.abs(dy)
        ? DIRS[dx < 0 ? 1 : 3]
        : DIRS[dy < 0 ? 2 : 0];
  const stick = $('stick');
  stick.style.left = Math.round(originX) + 'px';
  stick.style.top = Math.round(originY) + 'px';
  (stick.firstElementChild as HTMLElement).style.transform =
    'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
}
window.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType !== 'touch') return;
    document.body.dataset.touch = '1';
    if (!playing()) return;
    const button = (e.target as Element).closest?.('button');
    if (button?.id === 'touchBomb' || button?.id === 'touchLaser') {
      e.preventDefault();
      actions[0][button.id === 'touchBomb' ? 'bomb' : 'laser'] = true;
      button.classList.add('on');
      return;
    }
    if (button || finger !== null || e.clientX > innerWidth / 2) return;
    e.preventDefault();
    finger = e.pointerId;
    originX = e.clientX;
    originY = e.clientY;
    $('stick').hidden = false;
    place(e.clientX, e.clientY);
  },
  { passive: false },
);
window.addEventListener('pointermove', (e) => {
  if (e.pointerId === finger) place(e.clientX, e.clientY);
});
for (const type of ['pointerup', 'pointercancel'] as const)
  window.addEventListener(type, (e) => {
    if (e.pointerId === finger) release();
    for (const id of ['touchBomb', 'touchLaser']) $(id)?.classList.remove('on');
  });
// A long press must not open the browser's menu over the round.
window.addEventListener('contextmenu', (e) => {
  if (document.body.dataset.touch && playing()) e.preventDefault();
});
// Someone who reaches for the keyboard does not need the buttons.
window.addEventListener('keydown', () => {
  delete document.body.dataset.touch;
});
// Once per frame: a stick still held when the round stops lets go, the buttons get their pictures when the art is
// there, and the laser button shows only while the player has a charge.
export function syncTouch(me: Player | undefined, art: Art) {
  if (finger !== null && !playing()) release();
  if (!document.body.dataset.touch) return;
  if (!iconsDrawn && art.ball && art.laser) {
    iconsDrawn = true;
    for (const [id, pic] of [
      ['touchBomb', art.ball],
      ['touchLaser', art.laser],
    ] as const) {
      const c = $canvas(id + 'Icon'),
        x = c.getContext('2d')!;
      c.width = pic.width;
      c.height = pic.height;
      x.imageSmoothingEnabled = false;
      x.drawImage(pic, 0, 0);
    }
  }
  const laser = !(me?.alive && me.laser > 0);
  if ($('touchLaser').hidden !== laser) $('touchLaser').hidden = laser;
}

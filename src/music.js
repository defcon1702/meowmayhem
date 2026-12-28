// Independent, looped soundtrack: one embedded track per arena, played in menus and rounds.
import { activeWorld } from './game.js';
import { currentScreen, isFront, matchMenu } from './menu.js';
import { settings, volume, onSettings } from './settings.js';
// The soundtrack. Other modules import this; the window keeps a handle for tests.
export const meowMusic = (function () {
  const BASE = 0.37,
    track = new Audio();
  track.loop = true;
  track.preload = 'metadata';
  // Some systems (iPhone, iPad) keep the volume of audio elements fixed; the settings then offer a switch instead of a slider.
  track.volume = 0.5;
  const adjustable = track.volume === 0.5;
  let available = false,
    request = 0,
    source = '',
    prevAudible = false,
    prevWorld = '';
  // Quiet before the first key press, in a pause and after a round. The settings screen always plays, otherwise the volume could not be judged.
  const audible = () => {
    const s = currentScreen();
    return (
      ['playing', 'menu', 'setup', 'rules', 'settings', 'match', 'online-menu', 'online-lobby'].includes(s) ||
      ((s === 'help' || s === 'leaderboard') && (isFront() || !!matchMenu))
    );
  };
  const wanted = () => available && settings.music.on && audible();
  const sync = () => {
    const token = ++request;
    track.volume = Math.min(1, BASE * volume('music'));
    if (!wanted()) {
      track.pause();
      return;
    }
    if (!track.paused) return;
    try {
      const result = track.play();
      if (result?.catch)
        result.catch(() => {
          if (token === request) track.pause();
        });
    } catch (e) {}
  };
  track.addEventListener('error', () => {
    available = false;
  });
  const watch = () => {
    if (activeWorld !== prevWorld) {
      prevWorld = activeWorld;
      const url = ASSETS.worldMusic?.[activeWorld] || ASSETS.music;
      if (url && url !== source) {
        track.pause();
        source = url;
        track.src = url;
        available = true;
        sync();
      }
    }
    const now = audible();
    if (now !== prevAudible) {
      prevAudible = now;
      sync();
    }
    requestAnimationFrame(watch);
  };
  // Browsers allow sound only after a click or key press; a gamepad button may not count, so later input tries again.
  for (const type of ['pointerdown', 'keydown'])
    document.addEventListener(type, () => {
      if (wanted() && track.paused) sync();
    });
  window.addEventListener('pagehide', () => track.pause());
  onSettings(sync);
  requestAnimationFrame(watch);
  const api = { adjustable };
  window.meowMusic = api;
  return api;
})();

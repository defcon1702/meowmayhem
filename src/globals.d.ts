// What the page's modules find around them that TypeScript cannot see from the modules alone.

// The art and music, written into the page by build.mjs in a script of its own (see src/index.template.html).
declare const ASSETS: {
  cats: string;
  cats32: string;
  dog: string;
  items: string;
  tiles: string;
  garden: string;
  music: string;
  splash: string;
  site: string;
  worldMusic: Record<string, string>;
  worldImages: Record<string, string>;
  share: { logo: string; frames: Record<string, string> };
  [more: string]: unknown;
};

// Online, winner card and soundtrack also hang at the window, where tests and the browser console reach them.
// Modules import them instead.
interface Window {
  meowOnline?: typeof import('./online.js').meowOnline;
  meowShare?: typeof import('./share.js').meowShare;
  meowMusic?: typeof import('./music.js').meowMusic;
  meowDebug?: any;
  // Safari before 14.1.
  webkitAudioContext?: typeof AudioContext;
}

// Elements come out of getElementById and querySelector without their kind (input, canvas, select ...).
// Properties TypeScript does not know on a plain element are therefore let through; the ones it knows keep their types.
interface Element {
  [property: string]: any;
}

// What the page's modules find around them that TypeScript cannot see from the modules alone.

// The art and music, written into the page by build.mjs in a script of its own (see src/index.template.html).
declare const ASSETS: {
  cats: string;
  cats32: string;
  dog: string;
  items: string;
  tiles: string;
  garden: string;
  music: {
    // Loop points in seconds into the file; what lies before `start` is the intro.
    tracks: Record<string, { url: string; start: number; end: number }>;
    // One-shots; `seconds` is the musical length, without the ringing tail.
    jingles: Record<string, { url: string; seconds: number }>;
  };
  splash: string;
  site: string;
  worldImages: Record<string, string>;
  share: { logo: string; frames: Record<string, string> };
  [more: string]: unknown;
};

// Online, winner card and soundtrack also hang at the window, where tests and the browser console reach them.
// Modules import them instead.
interface Window {
  meowOnline?: typeof import('./online.ts').meowOnline;
  meowShare?: typeof import('./share.ts').meowShare;
  meowMusic?: typeof import('./music.ts').meowMusic;
  // A loose bag for tests and the console, on purpose: what hangs there changes with every test that needs to look inside.
  meowDebug?: any;
  // Safari before 14.1.
  webkitAudioContext?: typeof AudioContext;
}

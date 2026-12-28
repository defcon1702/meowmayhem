// Entry of the page. build.mjs bundles everything reachable from here into the one inline script.
import './i18n.ts';
import './settings.ts';
import './round.ts';
// game.js starts the page when it runs (settings, listeners, art). Importing it here, before anything that imports it back,
// makes sure every module it uses has run first.
import './game.ts';
import './online.ts';
import './share.ts';
import './music.ts';
import './pixel-ui.ts';

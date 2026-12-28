// Entry of the page. build.mjs bundles everything reachable from here into the one inline script.
import './i18n.js';
import './settings.js';
import './round.js';
// game.js starts the page when it runs (settings, listeners, art). Importing it here, before anything that imports it back,
// makes sure every module it uses has run first.
import './game.js';
import './online.js';
import './share.js';
import './music.js';
import './pixel-ui.js';

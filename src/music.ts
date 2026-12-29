// The soundtrack: one piece for the menus, one per arena with a short intro, a fanfare when a round ends and a signal
// when time runs out, after which the arena's piece plays faster.
import { audioContext } from './audio.ts';
import { activeWorld } from './game.ts';
import { currentScreen, isFront, matchMenu } from './menu.ts';
import { game } from './round.ts';
import { settings, volume, onSettings } from './settings.ts';
// The soundtrack. Other modules import this; the window keeps a handle for tests.
export const meowMusic = (function () {
  const BASE = 0.37,
    // Seconds left on the clock at which the signal sounds, and how much faster (and higher) the piece then plays.
    HURRY_AT = 30,
    HURRY_RATE = 1.12,
    FALLBACK = 'koi-sakura',
    tracks = ASSETS.music.tracks,
    jingles = ASSETS.music.jingles,
    buffers = new Map<string, AudioBuffer>(),
    pending = new Set<string>(),
    failed = new Set<string>();
  let ctx: AudioContext | null = null,
    out: GainNode | null = null,
    // The piece that sounds, where in its file it started and at which speed.
    source: AudioBufferSourceNode | null = null,
    playing = '',
    startedAt = 0,
    offset = 0,
    rate = 1,
    // Where a piece stopped, so a pause or a look at the settings picks it up again.
    held = { id: '', at: 0 },
    jingle: AudioBufferSourceNode | null = null,
    inRound = false,
    hurry = false,
    armed = false,
    last = '';
  // A data: address to the bytes behind it; fetching it would need a looser content security policy.
  const bytes = (url: string) => {
    const text = atob(url.slice(url.indexOf(',') + 1)),
      data = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) data[i] = text.charCodeAt(i);
    return data.buffer;
  };
  const load = (id: string, url: string) => {
    if (!ctx || buffers.has(id) || pending.has(id) || failed.has(id)) return;
    pending.add(id);
    ctx.decodeAudioData(bytes(url)).then(
      (buffer) => {
        pending.delete(id);
        // A decoded piece takes tens of megabytes: keep the menu's, the current arena's and the jingles.
        for (const other of buffers.keys())
          if (tracks[id] && tracks[other] && other !== 'menu' && id !== 'menu') buffers.delete(other);
        buffers.set(id, buffer);
        sync();
      },
      () => {
        pending.delete(id);
        failed.add(id);
      },
    );
  };
  // Where the sounding piece is in its file, folded back into the loop.
  const position = () => {
    const { start, end } = tracks[playing],
      at = offset + Math.max(0, ctx!.currentTime - startedAt) * rate;
    return at < end ? at : start + ((at - start) % (end - start));
  };
  const silence = (node: AudioBufferSourceNode | null) => {
    try {
      node?.stop();
    } catch (e) {}
    node?.disconnect();
  };
  const stopTrack = (hold: boolean) => {
    if (!source) return;
    held = hold ? { id: playing, at: position() } : { id: '', at: 0 };
    silence(source);
    source = null;
    playing = '';
  };
  const stopJingle = () => {
    silence(jingle);
    jingle = null;
  };
  // Starts a piece at `from` seconds into its file, `delay` seconds from now. It loops between its two loop points.
  const startTrack = (id: string, from: number, delay = 0) => {
    const node = ctx!.createBufferSource();
    node.buffer = buffers.get(id)!;
    node.loop = true;
    node.loopStart = tracks[id].start;
    node.loopEnd = tracks[id].end;
    node.playbackRate.value = rate;
    node.connect(out!);
    startedAt = ctx!.currentTime + delay;
    offset = from;
    node.start(startedAt, from);
    source = node;
    playing = id;
  };
  const playJingle = (id: string) => {
    stopJingle();
    const buffer = buffers.get(id);
    if (!buffer) return false;
    jingle = ctx!.createBufferSource();
    jingle.buffer = buffer;
    jingle.connect(out!);
    jingle.start();
    return true;
  };
  const worldTrack = () => (tracks[activeWorld] ? activeWorld : FALLBACK);
  // Quiet before the first key press, in a pause and after a round. The settings screen always plays, otherwise the volume could not be judged.
  const audible = () => {
    const s = currentScreen();
    return (
      !document.hidden &&
      (['playing', 'menu', 'setup', 'rules', 'settings', 'match', 'online-menu', 'online-lobby'].includes(s) ||
        ((s === 'help' || s === 'leaderboard') && (isFront() || !!matchMenu)))
    );
  };
  const ready = () => !!ctx && ctx.state === 'running' && settings.music.on;
  // Brings what sounds in line with the screen, the arena, the clock and the settings.
  function sync() {
    const s = currentScreen(),
      entered = s !== last;
    // Whether a round is under way decides between the arena's piece and the menu's; it outlasts a pause and the
    // screens opened from one.
    if (s === 'playing') {
      if (!inRound) {
        // A new round starts its piece from the intro, at normal speed.
        inRound = true;
        hurry = armed = false;
        rate = 1;
        stopTrack(false);
        held = { id: '', at: 0 };
      }
      if (game.remaining > HURRY_AT) armed = true;
    } else if (['splash', 'menu', 'setup', 'rules', 'online-menu', 'online-lobby', 'ended', 'share'].includes(s))
      inRound = false;
    if (!ready()) {
      if (ctx) {
        stopTrack(true);
        stopJingle();
      }
      last = s;
      return;
    }
    out!.gain.value = Math.min(1, BASE * volume('music'));
    for (const [id, j] of Object.entries(jingles)) load(id, j.url);
    if (entered && s === 'ended') {
      stopTrack(false);
      playJingle('fanfare');
    } else if (entered && last === 'ended') stopJingle();
    last = s;
    if (s === 'ended') return;
    const want = audible() ? (inRound ? worldTrack() : 'menu') : '';
    if (!want) {
      stopTrack(true);
      stopJingle();
      return;
    }
    load(want, tracks[want].url);
    // Time is running out: the piece stops, the signal sounds, then the piece comes back from the top of its loop, faster.
    if (s === 'playing' && armed && !hurry && game.remaining <= HURRY_AT && game.remaining > 0) {
      hurry = true;
      rate = HURRY_RATE;
      stopTrack(false);
      if (buffers.has(want)) startTrack(want, tracks[want].start, playJingle('hurry') ? jingles.hurry.seconds : 0);
      return;
    }
    if (playing === want) return;
    stopTrack(true);
    if (buffers.has(want)) startTrack(want, held.id === want ? held.at : 0);
  }
  // Browsers allow sound only after a click or key press; a gamepad button may not count, so later input tries again.
  for (const type of ['pointerdown', 'keydown'])
    document.addEventListener(type, () => {
      if (!ctx) {
        ctx = audioContext();
        if (!ctx) return;
        out = ctx.createGain();
        out.connect(ctx.destination);
        ctx.addEventListener('statechange', sync);
      } else if (ctx.state === 'suspended') ctx.resume();
      sync();
    });
  // A hidden tab gets no frames, so it is silenced from here.
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    stopTrack(true);
    stopJingle();
  });
  onSettings(sync);
  const watch = () => {
    sync();
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  const api = {
    // True when the end of a round is marked by the fanfare; the short effect is then left out.
    fanfare: () => ready() && buffers.has('fanfare'),
  };
  window.meowMusic = api;
  return api;
})();

// Ranking: wins and draws per mode, kept in the browser, and its screen.
// One local ranking per mode: Koop counts team wins, others count cats.
import { meowOnline } from './online.ts';
import { NAMES, COLORS } from '../shared/index.ts';
import { $, $all } from './dom.ts';
import { state, setState, renderResult } from './game.ts';
import type { Mode } from './game.ts';
import { t } from './i18n.ts';
import { showMenu } from './menu.ts';
import { options } from './round.ts';
const RANK_KEY = 'meow-mayhem.ranking.v1',
  RANK_MODES: Mode[] = ['solo', 'coop', 'versus'];
export type Ranking = Record<Mode, { wins: number[]; draws: number }>;
const emptyRanking = () =>
  Object.fromEntries(
    RANK_MODES.map((m) => [m, { wins: Array<number>(m === 'coop' ? 2 : 4).fill(0), draws: 0 }]),
  ) as Ranking;
// raw is any: stored text of unknown shape, read field by field and checked by num().
function normalizeRanking(raw: any) {
  const result = emptyRanking();
  const num = (n: unknown) =>
    Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) <= 1000000000 ? (n as number) : 0;
  for (const m of RANK_MODES) {
    const r = raw?.[m];
    result[m].wins = result[m].wins.map((_, i) => num(r?.wins?.[i]));
    result[m].draws = num(r?.draws);
  }
  return result;
}
export let ranking = emptyRanking(),
  rankingPersistent = false,
  rankMode: Mode = 'coop',
  rankReturn: 'menu' | 'ended' = 'menu';
try {
  const store = window.localStorage;
  ranking = normalizeRanking(JSON.parse(store.getItem(RANK_KEY) || 'null'));
  store.setItem(RANK_KEY, JSON.stringify(ranking));
  rankingPersistent = true;
} catch (e) {}
export function recordRound(mode: string, team: number | null) {
  if (!RANK_MODES.includes(mode as Mode)) return;
  const r = ranking[mode as Mode];
  if (team === null) r.draws++;
  else if (Number.isInteger(team) && team >= 0 && team < r.wins.length) r.wins[team]++;
  else return;
  try {
    window.localStorage.setItem(RANK_KEY, JSON.stringify(ranking));
    rankingPersistent = true;
  } catch (e) {
    rankingPersistent = false;
  }
}
function rankingRows(mode: Mode) {
  const names = mode === 'coop' ? [t('team.0'), t('team.1')] : NAMES;
  const roles =
    mode === 'coop'
      ? ['Cleo + Leo', 'CPU']
      : mode === 'solo'
        ? ['P1', 'CPU', 'CPU', 'CPU']
        : ['P1', 'P2', 'CPU', 'CPU'];
  return ranking[mode].wins
    .map((wins, i) => ({ i, name: names[i], role: roles[i], wins }))
    .sort((a, b) => b.wins - a.wins || a.i - b.i)
    .map((r, i, rows) => ({
      ...r,
      rank: i && r.wins === rows[i - 1].wins ? rows.findIndex((x) => x.wins === r.wins) + 1 : i + 1,
    }));
}
function rankTotal(mode: Mode) {
  const r = ranking[mode];
  return r.draws + r.wins.reduce((a, b) => a + b, 0);
}
export function openRanking() {
  if (meowOnline?.active) return;
  if (state !== 'menu' && state !== 'ended') return;
  rankReturn = state;
  rankMode = options.mode as Mode;
  setState('leaderboard');
  renderRanking();
}
export function closeRanking() {
  if (rankReturn === 'ended') {
    setState('ended');
    renderResult();
  } else showMenu();
}
function renderRanking() {
  $('overlay').hidden = false;
  const rows = rankingRows(rankMode)
    .map(
      (r) =>
        '<div class="rank-row"><span class="rank-num">' +
        r.rank +
        '.</span><span class="rank-color" style="background:' +
        COLORS[rankMode === 'coop' ? r.i * 2 : r.i] +
        '"></span><span class="rank-name">' +
        r.name +
        '<small>' +
        r.role +
        '</small></span><strong class="rank-wins">' +
        r.wins +
        '</strong></div>',
    )
    .join('');
  const r = ranking[rankMode];
  $('panel').innerHTML =
    '<div class="eyebrow">' +
    t('rank.eyebrow') +
    '</div><h1>' +
    t('rank.title') +
    '</h1><div class="rank-tabs">' +
    RANK_MODES.map(
      (m) =>
        '<button class="mode ' +
        (m === rankMode ? 'active' : '') +
        '" data-rank="' +
        m +
        '" aria-pressed="' +
        (m === rankMode) +
        '">' +
        t('mode.' + m) +
        '</button>',
    ).join('') +
    '</div><div class="rank-summary"><span>' +
    t('rank.rounds', { n: rankTotal(rankMode) }) +
    '</span><span>' +
    t('rank.draws', { n: r.draws }) +
    '</span></div><div class="rank-caption">' +
    t('rank.wins') +
    '</div><div class="rank-table">' +
    rows +
    '</div><p class="hint">' +
    t(rankingPersistent ? 'rank.saved' : 'rank.session') +
    ' · ' +
    t('rank.hint') +
    '</p><button class="play" id="rank-back">' +
    t('btn.back') +
    '</button>';
  $all($('panel'), '[data-rank]').forEach(
    (b) =>
      (b.onclick = () => {
        rankMode = b.dataset.rank as Mode;
        renderRanking();
      }),
  );
  $('rank-back').onclick = closeRanking;
}

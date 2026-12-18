/**
 * Ligue: endless ranked mode. Wins earn trophies, losses cost some; the
 * opponent's strength follows your trophy count, divisions can't be lost
 * once reached, and a trophy road pays out rewards along the way.
 */
import type { GameState, OpponentDef } from './types';
import { getState, update } from './state';
import { STAGES, setDynamicOpponents } from '../data/world';
import { hashString, mulberry32 } from '../data/players';
import { teamRating } from './progression';
import type { ChestKind } from './chests';

export interface Division { name: string; min: number; color: string; dark: string }
export const DIVISIONS: Division[] = [
  { name: 'Bronze', min: 0, color: '#E08A4F', dark: '#A65A2A' },
  { name: 'Argent', min: 300, color: '#B9C6CF', dark: '#6F7F8B' },
  { name: 'Or', min: 800, color: '#FFC93C', dark: '#C98F00' },
  { name: 'Platine', min: 1500, color: '#8FD3F4', dark: '#3E8FB8' },
  { name: 'Diamant', min: 2400, color: '#5AB8F0', dark: '#1C6E9E' },
  { name: 'Élite', min: 3500, color: '#2F9E44', dark: '#1F6E2F' },
  { name: 'Légende', min: 5000, color: '#FF6B4A', dark: '#B83A20' },
];

export type RoadReward = { kind: 'coins'; amount: number } | { kind: 'chest'; chest: ChestKind } | { kind: 'pack'; pack: string };
export interface Milestone { at: number; reward: RoadReward }

export const ROAD: Milestone[] = (() => {
  const steps: number[] = [];
  for (let t = 100; t <= 1000; t += 100) steps.push(t);
  for (let t = 1250; t <= 5000; t += 250) steps.push(t);
  for (let t = 5500; t <= 8000; t += 500) steps.push(t);
  const divMins = new Set(DIVISIONS.map((d) => d.min));
  return steps.map((at, i): Milestone => {
    if (divMins.has(at)) return { at, reward: { kind: 'chest', chest: at >= 2400 ? 'legend' : 'gold' } };
    if (i % 3 === 0) return { at, reward: { kind: 'pack', pack: at < 800 ? 'regional' : at < 3000 ? 'elite' : 'legend' } };
    if (i % 3 === 1) return { at, reward: { kind: 'coins', amount: Math.round((120 + at * 0.5) / 10) * 10 } };
    return { at, reward: { kind: 'chest', chest: at < 1500 ? 'silver' : 'gold' } };
  });
})();

export function leagueState(s: GameState = getState()): NonNullable<GameState['league']> {
  return s.league ?? { trophies: 0, best: 0, claimed: [], seed: 1, played: 0, wins: 0 };
}

export function leagueUnlocked(s: GameState = getState()): boolean {
  return (s.records['street-3']?.wins ?? 0) > 0;
}

export function divisionOf(trophies: number): Division {
  let d = DIVISIONS[0];
  for (const x of DIVISIONS) if (trophies >= x.min) d = x;
  return d;
}

export function nextDivision(trophies: number): Division | null {
  return DIVISIONS.find((d) => d.min > trophies) ?? null;
}

/** Typical opponent strength at a given trophy count. */
export function targetRating(trophies: number): number {
  return 16 + 76 * (1 - Math.exp(-trophies / 1700));
}

const PRE = ['Atlético', 'Racing', 'Union', 'Sporting', 'Olympique', 'Dynamo', 'Inter', 'Stade', 'Real', 'AS', 'FC', 'Rapid', 'Athletic', 'Juventud', 'United'];
const SUF = ['Béton', 'Rivière', 'Horizon', 'Comète', 'Faucons', 'Phare', 'Volcan', 'Tempête', 'Marée', 'Éclair', 'Colline', 'Port', 'Sommet', 'Orage', 'Corsaires', 'Lynx', 'Boréal', 'Canyon', 'Galaxie', 'Récif'];
const COLS: [number, number][] = [
  [0xe63946, 0xffffff], [0x1d3557, 0xf1faee], [0x2a9d8f, 0x264653], [0xf4a261, 0x222222], [0x6a994e, 0xf2e8cf],
  [0x003049, 0xfcbf49], [0xd62828, 0x003049], [0x5e60ce, 0xffffff], [0xffb703, 0x023047], [0x111111, 0xe9c46a],
  [0x0077b6, 0xcaf0f8], [0x9d0208, 0xffba08], [0x52b788, 0x081c15], [0xffffff, 0xc1121f],
];

/** Opponent ids carry everything needed to rebuild them: L-<seed>-<rating>. */
function buildOpponent(id: string): OpponentDef | undefined {
  const m = /^L-(\d+)-(\d+)$/.exec(id);
  if (!m) return undefined;
  const seed = Number(m[1]);
  const rating = Number(m[2]);
  const rng = mulberry32(hashString(id));
  let si = 0;
  STAGES.forEach((st, i) => { if (rating + 2 >= st.opponents[0].rating) si = i; });
  const st = STAGES[si];
  const [c1, c2] = COLS[Math.floor(rng() * COLS.length)];
  const name = `${PRE[Math.floor(rng() * PRE.length)]} ${SUF[(seed * 7 + Math.floor(rng() * SUF.length)) % SUF.length]}`;
  return {
    id, name, stageIndex: si, index: 0, rating, color: c1, color2: c2, boss: false, league: true,
    coins: Math.round(st.coinBase * 1.1), xp: Math.round(st.xpBase * 1.1), duration: st.opponents[0].duration,
  };
}
setDynamicOpponents(buildOpponent);

export function leagueOpponent(s: GameState = getState()): OpponentDef {
  const L = leagueState(s);
  const rng = mulberry32(hashString(`league${L.seed}${s.created}`));
  const rating = Math.max(12, Math.min(95, Math.round(targetRating(L.trophies) + (rng() - 0.5) * 7)));
  return buildOpponent(`L-${L.seed}-${rating}`)!;
}

export function trophyDelta(outcome: 'win' | 'draw' | 'loss', mine: number, theirs: number): number {
  const gap = theirs - mine;
  if (outcome === 'win') return 30 + Math.max(-10, Math.min(10, Math.round(gap * 0.8)));
  if (outcome === 'draw') return 3 + Math.max(0, Math.min(8, Math.round(gap / 2)));
  return -(18 - Math.max(-6, Math.min(6, Math.round(gap * 0.5))));
}

export interface LeagueOutcome { delta: number; trophies: number; division: Division; promoted: Division | null; roadReady: number }

/** Applies a league result to the state (inside an update). */
export function applyLeague(st: GameState, outcome: 'win' | 'draw' | 'loss', theirs: number): LeagueOutcome {
  const L = leagueState(st);
  const mine = teamRating();
  const before = divisionOf(L.best);
  const floor = divisionOf(L.trophies).min;
  const delta = trophyDelta(outcome, mine, theirs);
  const trophies = Math.max(floor, L.trophies + delta);
  const best = Math.max(L.best, trophies);
  st.league = { ...L, trophies, best, seed: L.seed + 1, played: L.played + 1, wins: L.wins + (outcome === 'win' ? 1 : 0) };
  const after = divisionOf(best);
  return {
    delta: trophies - L.trophies, trophies, division: divisionOf(trophies),
    promoted: after.min > before.min ? after : null,
    roadReady: roadReady(st).length,
  };
}

export function roadReady(s: GameState = getState()): Milestone[] {
  const L = leagueState(s);
  return ROAD.filter((m) => m.at <= L.best && !L.claimed.includes(m.at));
}

/** Marks a milestone as claimed; the caller hands out the reward. */
export function markClaimed(at: number): boolean {
  const L = leagueState();
  if (at > L.best || L.claimed.includes(at)) return false;
  update((st) => { const l = leagueState(st); st.league = { ...l, claimed: [...l.claimed, at] }; });
  return true;
}

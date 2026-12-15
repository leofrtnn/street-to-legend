/**
 * Daily challenges: three goals renewed every day, rewarded with coins,
 * plus a free scouting pack when all three are done.
 */
import type { GameState, Player } from './types';
import { getState, update } from './state';
import { hashString, mulberry32 } from '../data/players';
import { NATION_NAME, TACTICS, type Tactic } from './chemistry';

export type ChallengeKind = 'win' | 'margin' | 'clean' | 'tactic' | 'nation' | 'brace' | 'goals';

export interface Challenge {
  id: string;
  kind: ChallengeKind;
  label: string;
  goal: number;
  progress: number;
  reward: number;
  done: boolean;
  nation?: string;
  tactic?: Tactic;
}

export interface MatchFacts {
  outcome: 'win' | 'draw' | 'loss';
  gf: number;
  ga: number;
  tactic: Tactic;
  lineup: Player[];
  scorers: string[];
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function generate(s: GameState, day: string, baseCoins: number): Challenge[] {
  const rng = mulberry32(hashString(day + s.created));
  const reward = Math.max(40, Math.round((baseCoins * 0.8) / 10) * 10);
  const counts = new Map<string, number>();
  for (const p of s.squad) if (p.nation) counts.set(p.nation, (counts.get(p.nation) ?? 0) + 1);
  const nations = [...counts].filter(([, c]) => c >= 2).map(([n]) => n);
  const pool: ChallengeKind[] = ['win', 'margin', 'clean', 'tactic', 'brace', 'goals'];
  if (nations.length) pool.push('nation', 'nation');
  const kinds: ChallengeKind[] = [];
  while (kinds.length < 3) {
    const k = pool[Math.floor(rng() * pool.length)];
    if (!kinds.includes(k)) kinds.push(k);
  }
  return kinds.map((kind, i) => {
    const c: Challenge = { id: `${day}-${i}`, kind, label: '', goal: 1, progress: 0, reward, done: false };
    switch (kind) {
      case 'win': c.goal = 2 + Math.floor(rng() * 2); c.label = `Gagner ${c.goal} matchs`; break;
      case 'margin': c.label = 'Gagner avec 3 buts d\'écart'; c.reward = Math.round(reward * 1.3); break;
      case 'clean': c.label = 'Gagner sans encaisser de but'; break;
      case 'tactic': c.tactic = rng() < 0.5 ? 'attack' : 'defense'; c.label = `Gagner en tactique ${TACTICS[c.tactic].label.toLowerCase()}`; break;
      case 'nation': c.nation = nations[Math.floor(rng() * nations.length)]; c.label = `Gagner avec 2 titulaires de ${NATION_NAME[c.nation] ?? c.nation}`; c.reward = Math.round(reward * 1.2); break;
      case 'brace': c.label = 'Un de tes joueurs marque un doublé'; break;
      case 'goals': c.goal = 6 + Math.floor(rng() * 4); c.label = `Marquer ${c.goal} buts aujourd'hui`; break;
    }
    return c;
  });
}

/** Today's challenges, created on first access each day. */
export function todayChallenges(baseCoins: number): { list: Challenge[]; packClaimed: boolean } {
  const s = getState();
  const day = dayKey();
  if (!s.challenges || s.challenges.day !== day) {
    update((st) => { st.challenges = { day, list: generate(st, day, baseCoins), packClaimed: false }; });
  }
  const c = getState().challenges!;
  return { list: c.list, packClaimed: c.packClaimed };
}

export function allChallengesDone(): boolean {
  const c = getState().challenges;
  return !!c && c.day === dayKey() && c.list.every((x) => x.done);
}

/** Applies a finished match to today's challenges. Call inside an update. */
export function evaluateChallenges(st: GameState, f: MatchFacts): { label: string; reward: number }[] {
  const c = st.challenges;
  if (!c || c.day !== dayKey()) return [];
  const won = f.outcome === 'win';
  const completed: { label: string; reward: number }[] = [];
  for (const ch of c.list) {
    if (ch.done) continue;
    let inc = 0;
    switch (ch.kind) {
      case 'win': inc = won ? 1 : 0; break;
      case 'margin': inc = won && f.gf - f.ga >= 3 ? 1 : 0; break;
      case 'clean': inc = won && f.ga === 0 ? 1 : 0; break;
      case 'tactic': inc = won && f.tactic === ch.tactic ? 1 : 0; break;
      case 'nation': inc = won && f.lineup.filter((p) => p.nation === ch.nation).length >= 2 ? 1 : 0; break;
      case 'brace': inc = f.scorers.some((id) => f.scorers.filter((x) => x === id).length >= 2) ? 1 : 0; break;
      case 'goals': inc = f.gf; break;
    }
    if (!inc) continue;
    ch.progress = Math.min(ch.goal, ch.progress + inc);
    if (ch.progress >= ch.goal) {
      ch.done = true;
      st.coins += ch.reward;
      completed.push({ label: ch.label, reward: ch.reward });
    }
  }
  return completed;
}

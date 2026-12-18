/**
 * Match simulation: turns two line-ups into a full match story
 * (chances, saves, goals with scorer and assist, cards) and a final score.
 * Better teams win more often, but upsets stay possible.
 */
import type { Player } from './types';
import { playerOverall, type Rng } from '../data/players';
import { chemistry, TACTICS, type Tactic } from './chemistry';
import { talentMods } from './talents';

export type SimKind = 'goal' | 'save' | 'miss' | 'post' | 'card' | 'half' | 'end';

export interface SimEvent {
  minute: number;
  team: 0 | 1;
  kind: SimKind;
  player?: Player;
  assist?: Player;
}

export interface SimResult {
  goalsFor: number;
  goalsAgainst: number;
  scorers: string[]; // ids of own scorers
  events: SimEvent[];
  possession: number; // home share, 0..1
  shots: [number, number];
  mvp: Player | null;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

interface Side {
  players: Player[];
  attack: number;
  build: number;
  defense: number;
  keeper: number;
  overall: number;
}

function side(players: Player[]): Side {
  const by = (pos: string) => players.filter((p) => p.pos === pos);
  const outfield = players.filter((p) => p.pos !== 'GK');
  const gk = by('GK')[0];
  return {
    players,
    attack: avg(outfield.map((p) => p.stats.shot * (p.pos === 'ATT' ? 1.4 : p.pos === 'MID' ? 1 : 0.5) + p.stats.speed * 0.6)) / 1.5,
    build: avg(outfield.map((p) => p.stats.pass * 0.7 + p.stats.stamina * 0.3)),
    defense: avg(outfield.map((p) => p.stats.defense * (p.pos === 'DEF' ? 1.4 : p.pos === 'MID' ? 1 : 0.5) + p.stats.stamina * 0.3)) / 1.25,
    keeper: gk ? (gk.stats.defense * 0.6 + gk.stats.speed * 0.4) : 10,
    overall: avg(players.map(playerOverall)),
  };
}

function poisson(rng: Rng, lambda: number): number {
  const l = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do { k++; p *= rng(); } while (p > l && k < 12);
  return k - 1;
}

function weighted<T>(rng: Rng, items: T[], w: (t: T) => number): T {
  const ws = items.map((t) => Math.max(0.01, w(t)));
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

const SCORE_W: Record<string, number> = { ATT: 5, MID: 2.6, DEF: 0.8, GK: 0.02 };
const ASSIST_W: Record<string, number> = { ATT: 2.2, MID: 3.2, DEF: 1.2, GK: 0.15 };

export function simulateMatch(home: Player[], away: Player[], rng: Rng, tactic: Tactic = 'balanced'): SimResult {
  const H = side(home);
  H.overall += chemistry(home).bonus;
  const T = TACTICS[tactic];
  const A = side(away);
  const HT = talentMods(home);
  const AT = talentMods(away);
  H.overall += HT.overall;
  A.overall += AT.overall;
  // Overall gap drives the expected goals; the profile (attack vs defence,
  // passing, keeper) nudges it so upgrades of every stat matter.
  const gap = (H.overall - A.overall) / 10;
  const edge = (x: number, y: number) => (x - y) / Math.max(20, x + y);
  const lh = 1.42 * Math.exp(0.42 * gap + 0.9 * edge(H.attack, A.defense) - 0.5 * edge(A.keeper, H.attack));
  const la = 1.24 * Math.exp(-0.42 * gap + 0.9 * edge(A.attack, H.defense) - 0.5 * edge(H.keeper, A.attack));
  const goals: [number, number] = [
    poisson(rng, Math.min(lh * T.forMult * HT.forMult * AT.againstMult, 5.5)),
    poisson(rng, Math.min(la * T.againstMult * AT.forMult * HT.againstMult, 5.5)),
  ];
  const possession = Math.max(0.25, Math.min(0.75, 0.5 + 0.9 * edge(H.build, A.build) + gap * 0.04 + HT.possession - AT.possession));
  const mods = [HT, AT];

  const events: SimEvent[] = [];
  const usedMinutes = new Set<number>();
  const minute = () => {
    for (let k = 0; k < 40; k++) {
      const m = 1 + Math.floor(rng() * 90);
      if (!usedMinutes.has(m) && m !== 45) { usedMinutes.add(m); return m; }
    }
    return 1 + Math.floor(rng() * 90);
  };
  const sides = [H, A];
  const shots: [number, number] = [0, 0];

  for (const t of [0, 1] as const) {
    const s = sides[t];
    const opp = sides[1 - t];
    for (let g = 0; g < goals[t]; g++) {
      const scorer = weighted(rng, s.players, (p) => SCORE_W[p.pos] * (p.stats.shot + 10) * (mods[t].scorer.get(p) ?? 1));
      const mates = s.players.filter((p) => p !== scorer);
      const assist = rng() < 0.75 ? weighted(rng, mates, (p) => ASSIST_W[p.pos] * (p.stats.pass + 10) * (mods[t].assist.get(p) ?? 1)) : undefined;
      events.push({ minute: minute(), team: t, kind: 'goal', player: scorer, assist });
    }
    // Chances that did not go in: more for the stronger, more possessive side.
    const share = t === 0 ? possession : 1 - possession;
    const misses = 2 + Math.round(rng() * 2 + share * 4 + (t === 0 ? lh : la));
    const gk = opp.players.find((p) => p.pos === 'GK');
    for (let i = 0; i < misses; i++) {
      const shooter = weighted(rng, s.players, (p) => SCORE_W[p.pos] * (p.stats.shot + 10));
      const r = rng();
      if (r < 0.45 && gk) events.push({ minute: minute(), team: (1 - t) as 0 | 1, kind: 'save', player: gk, assist: shooter });
      else if (r < 0.55) events.push({ minute: minute(), team: t, kind: 'post', player: shooter });
      else events.push({ minute: minute(), team: t, kind: 'miss', player: shooter });
    }
    shots[t] = goals[t] + misses;
    if (rng() < 0.45) {
      const hard = weighted(rng, s.players.filter((p) => p.pos !== 'GK'), (p) => (p.pos === 'DEF' ? 3 : p.pos === 'MID' ? 2 : 1));
      events.push({ minute: minute(), team: t, kind: 'card', player: hard });
    }
  }
  events.push({ minute: 45, team: 0, kind: 'half' });
  events.push({ minute: 90, team: 0, kind: 'end' });
  // Stable order: by minute, half-time after events of minute 45 (none) and end last.
  events.sort((a, b) => a.minute - b.minute || (a.kind === 'end' ? 1 : b.kind === 'end' ? -1 : 0));

  const scorers = events.filter((e) => e.kind === 'goal' && e.team === 0).map((e) => e.player!.id);
  // Man of the match among our players: goals, assists, saves, rating.
  const score = new Map<Player, number>();
  for (const p of home) score.set(p, playerOverall(p) / 40);
  for (const e of events) {
    if (e.kind === 'goal' && e.team === 0) { score.set(e.player!, (score.get(e.player!) ?? 0) + 3); if (e.assist) score.set(e.assist, (score.get(e.assist) ?? 0) + 1.6); }
    if (e.kind === 'save' && e.team === 0) score.set(e.player!, (score.get(e.player!) ?? 0) + 0.9);
  }
  let mvp: Player | null = null;
  let best = -1;
  for (const [p, v] of score) if (v > best) { best = v; mvp = p; }

  return { goalsFor: goals[0], goalsAgainst: goals[1], scorers, events, possession, shots, mvp };
}

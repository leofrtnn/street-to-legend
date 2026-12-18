/**
 * Tournoi éclair: a 3-round knockout (quarter-final, semi-final, final)
 * against clubs slightly stronger each round. One free entry every few
 * hours, or pay coins. Draws go to penalties. Winning it pays a big chest.
 */
import type { GameState, OpponentDef } from './types';
import { getState, update } from './state';
import { STAGES, setDynamicOpponents } from '../data/world';
import { hashString, mulberry32 } from '../data/players';
import { currentStageIndex, teamRating } from './progression';
import type { ChestKind } from './chests';
import { awardChest } from './chests';

export const CUP_ROUNDS = ['Quart de finale', 'Demi-finale', 'Finale'];
export const CUP_FREE_HOURS = 6;
const ROUND_GAP = [0, 2, 4];

const CITIES = ['Marseille', 'Lisbonne', 'Naples', 'Séville', 'Porto', 'Lyon', 'Milan', 'Dortmund', 'Glasgow', 'Istanbul', 'Rio', 'Buenos Aires', 'Lagos', 'Dakar', 'Séoul', 'Mexico'];
const KINDS = ['Étoile', 'Racing', 'Club', 'Sporting', 'Athletic', 'Olympique', 'Dynamo', 'United'];
const COLS: [number, number][] = [[0x00a6fb, 0xffffff], [0xc1121f, 0xfdf0d5], [0x1b4332, 0xd8f3dc], [0xffbe0b, 0x3a0ca3], [0x111111, 0xf8f9fa], [0xff6b35, 0x004e89], [0x7b2cbf, 0xffffff], [0x06d6a0, 0x073b4c]];

export function cupState(s: GameState = getState()): NonNullable<GameState['cup']> {
  return s.cup ?? { run: 0, round: 0, active: false, nextFree: 0, titles: 0, entries: 0 };
}

export function cupUnlocked(s: GameState = getState()): boolean {
  return (s.records['street-3']?.wins ?? 0) > 0;
}

export function entryCost(): number {
  return STAGES[currentStageIndex()].coinBase * 2;
}

export function freeEntry(s: GameState = getState()): boolean {
  return cupState(s).nextFree <= Date.now();
}

/** Rewards for reaching each stage (eliminated in round i, or champion). */
export function cupPrize(round: number, champion: boolean): { coins: number; chest: ChestKind | null } {
  const base = STAGES[currentStageIndex()].coinBase;
  if (champion) return { coins: base * 5, chest: currentStageIndex() >= 3 ? 'legend' : 'gold' };
  return { coins: Math.round(base * [0.5, 1.2, 2.5][round]), chest: round === 2 ? 'silver' : null };
}

function build(id: string): OpponentDef | undefined {
  const m = /^C-(\d+)-(\d)-(\d+)$/.exec(id);
  if (!m) return undefined;
  const round = Number(m[2]);
  const rating = Number(m[3]);
  const rng = mulberry32(hashString(id));
  let si = 0;
  STAGES.forEach((st, i) => { if (rating + 2 >= st.opponents[0].rating) si = i; });
  const st = STAGES[si];
  const [c1, c2] = COLS[Math.floor(rng() * COLS.length)];
  return {
    id, name: `${KINDS[Math.floor(rng() * KINDS.length)]} ${CITIES[Math.floor(rng() * CITIES.length)]}`,
    stageIndex: si, index: round, rating, color: c1, color2: c2, boss: round === 2, cup: round,
    coins: Math.round(st.coinBase * (0.8 + round * 0.25)), xp: Math.round(st.xpBase * (1 + round * 0.2)), duration: st.opponents[0].duration,
  };
}
setDynamicOpponents(build);

export function cupOpponent(s: GameState = getState()): OpponentDef {
  const c = cupState(s);
  const mine = teamRating();
  const rng = mulberry32(hashString(`cup${c.run}-${c.round}${s.created}`));
  const rating = Math.max(12, Math.min(96, Math.round(mine + ROUND_GAP[c.round] + (rng() - 0.5) * 3)));
  return build(`C-${c.run}-${c.round}-${rating}`)!;
}

export function enterCup(): string | null {
  const s = getState();
  const c = cupState(s);
  if (c.active) return null;
  const free = freeEntry(s);
  const cost = entryCost();
  if (!free && s.coins < cost) return 'Pas assez de pièces';
  update((st) => {
    const cc = cupState(st);
    if (!free) st.coins -= cost;
    st.cup = { ...cc, run: cc.run + 1, round: 0, active: true, entries: cc.entries + 1, nextFree: free ? Date.now() + CUP_FREE_HOURS * 3600_000 : cc.nextFree };
  });
  return null;
}

export interface CupOutcome { round: number; advanced: boolean; penalties: boolean; champion: boolean; eliminated: boolean; prize: { coins: number; chest: ChestKind | null; chestGiven: boolean } | null }

/** Applies a cup match inside an update. */
export function applyCup(st: GameState, outcome: 'win' | 'draw' | 'loss', round: number, rng = Math.random): CupOutcome {
  const c = cupState(st);
  let penalties = false;
  let won = outcome === 'win';
  if (outcome === 'draw') { penalties = true; won = rng() < 0.5; }
  const res: CupOutcome = { round, advanced: false, penalties, champion: false, eliminated: false, prize: null };
  if (won && round < 2) {
    st.cup = { ...c, round: round + 1 };
    res.advanced = true;
    return res;
  }
  const champion = won && round === 2;
  const p = cupPrize(round, champion);
  st.coins += p.coins;
  const chestGiven = p.chest ? !!awardChest(st, false, p.chest) : false;
  if (p.chest && !chestGiven) st.coins += Math.round(p.coins * 0.5);
  st.cup = { ...c, active: false, round: 0, titles: c.titles + (champion ? 1 : 0) };
  if (champion) st.stats.trophies++;
  res.champion = champion;
  res.eliminated = !champion;
  res.prize = { coins: p.coins, chest: p.chest, chestGiven };
  return res;
}

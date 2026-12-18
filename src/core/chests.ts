/**
 * Reward chests: won after victories, stored in 4 slots, unlocked one at a
 * time with a timer (or right away for coins), then opened for coins, cards
 * and experience.
 */
import type { GameState, Player } from './types';
import { getState, update } from './state';
import { STAGES } from '../data/world';
import { currentStageIndex, recruit, MAX_SQUAD, sellValue, addPlayerXp } from './progression';

export type ChestKind = 'bronze' | 'silver' | 'gold' | 'legend';
export interface Chest { id: string; kind: ChestKind; unlockAt: number | null }

export const CHEST_SLOTS = 4;
export const CHESTS: Record<ChestKind, { label: string; minutes: number; color: string; dark: string; coins: number; cards: { pack: string; n: number }; xp: number }> = {
  bronze: { label: 'Coffre de bronze', minutes: 10, color: '#E08A4F', dark: '#A65A2A', coins: 0.8, cards: { pack: 'street', n: 1 }, xp: 0.6 },
  silver: { label: 'Coffre d\'argent', minutes: 60, color: '#B9C6CF', dark: '#7D8C97', coins: 1.8, cards: { pack: 'regional', n: 1 }, xp: 1.2 },
  gold: { label: 'Coffre en or', minutes: 180, color: '#FFC93C', dark: '#C98F00', coins: 4, cards: { pack: 'elite', n: 2 }, xp: 2.5 },
  legend: { label: 'Coffre légendaire', minutes: 480, color: '#FF6B4A', dark: '#B83A20', coins: 8, cards: { pack: 'legend', n: 2 }, xp: 5 },
};

export function chestSlots(s: GameState = getState()): (Chest | null)[] {
  const c = s.chests ?? [];
  return Array.from({ length: CHEST_SLOTS }, (_, i) => c[i] ?? null);
}

/** Rolls a chest after a win; null when every slot is taken. */
export function awardChest(st: GameState, boss: boolean, forced?: ChestKind): Chest | null {
  const slots = chestSlots(st);
  const free = slots.findIndex((c) => !c);
  if (free < 0) return null;
  const r = Math.random();
  const kind: ChestKind = forced ? forced : boss ? (r < 0.25 ? 'legend' : 'gold') : r < 0.02 ? 'legend' : r < 0.12 ? 'gold' : r < 0.4 ? 'silver' : 'bronze';
  const chest: Chest = { id: `c${Date.now().toString(36)}${Math.floor(r * 1000)}`, kind, unlockAt: null };
  slots[free] = chest;
  st.chests = slots;
  return chest;
}

export function isUnlocking(s: GameState = getState()): boolean {
  return chestSlots(s).some((c) => c && c.unlockAt !== null && c.unlockAt > Date.now());
}

export function chestState(c: Chest): 'locked' | 'unlocking' | 'ready' {
  if (c.unlockAt === null) return 'locked';
  return c.unlockAt <= Date.now() ? 'ready' : 'unlocking';
}

export function startUnlock(id: string): string | null {
  if (isUnlocking()) return 'Un coffre est déjà en cours d\'ouverture';
  update((st) => {
    const c = chestSlots(st).find((x) => x?.id === id);
    if (c && c.unlockAt === null) c.unlockAt = Date.now() + CHESTS[c.kind].minutes * 60_000;
  });
  return null;
}

/** Coins to skip the remaining time (or the whole timer if not started). */
export function skipCost(c: Chest): number {
  const ms = c.unlockAt === null ? CHESTS[c.kind].minutes * 60_000 : Math.max(0, c.unlockAt - Date.now());
  const mult = STAGES[currentStageIndex()].coinBase / 60;
  return Math.max(10, Math.ceil((ms / 60_000) * 1.5 * mult));
}

export interface ChestReward { coins: number; xp: number; cards: Player[]; converted: number }

export function openChest(id: string, pay = false): ChestReward | string {
  const s = getState();
  const c = chestSlots(s).find((x) => x?.id === id);
  if (!c) return 'Coffre introuvable';
  const ready = chestState(c) === 'ready';
  const cost = ready ? 0 : skipCost(c);
  if (!ready && !pay) return 'Coffre verrouillé';
  if (s.coins < cost) return 'Pas assez de pièces';
  const def = CHESTS[c.kind];
  const base = STAGES[currentStageIndex()].coinBase;
  const coins = Math.round(base * def.coins * (0.85 + Math.random() * 0.3));
  const xp = Math.round(STAGES[currentStageIndex()].xpBase * def.xp);
  update((st) => {
    st.coins -= cost;
    st.chests = chestSlots(st).map((x) => (x?.id === id ? null : x));
  });
  const cards: Player[] = [];
  let converted = 0;
  for (let i = 0; i < def.cards.n; i++) {
    if (getState().squad.length >= MAX_SQUAD) {
      // Full squad: the card turns into coins instead.
      const v = sellValue({ rarity: c.kind === 'legend' ? 'epic' : c.kind === 'gold' ? 'rare' : 'common', level: 1 } as Player) * 3;
      converted += v;
      continue;
    }
    const p = recruit(def.cards.pack, true, true);
    if (typeof p !== 'string') cards.push(p);
  }
  update((st) => {
    st.coins += coins + converted;
    for (const id2 of st.lineup) {
      const p = st.squad.find((x) => x.id === id2);
      if (p) addPlayerXp(p, xp);
    }
    st.stats.chests = (st.stats.chests ?? 0) + 1;
  });
  return { coins, xp, cards, converted };
}

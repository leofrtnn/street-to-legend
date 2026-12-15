import type { GameState, Player, Position } from './types';
import { createPlayer, mulberry32 } from '../data/players';
import { isReal, makeReal, pickReal, realize } from '../data/realPlayers';

const SAVE_KEY = 'street-to-legend/save';
const SAVE_VERSION = 1;

type Listener = (s: GameState) => void;
const listeners = new Set<Listener>();

let state: GameState | null = null;

export function hasSave(): boolean {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}

export function getState(): GameState {
  if (!state) throw new Error('No game loaded');
  return state;
}

export function isLoaded(): boolean {
  return state !== null;
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.squad)) return null;
    state = migrate(parsed);
    return state;
  } catch (e) {
    console.warn('Save corrupted, ignoring', e);
    return null;
  }
}

function migrate(s: GameState): GameState {
  // Fill in any field added after the first release.
  const fresh = blankState('Mon Club', 0x19e3ff, 0x0b1026);
  // Older saves used invented names: turn those cards into real footballers,
  // keeping their stats, position and progress.
  if (Array.isArray(s.squad)) {
    const rng = mulberry32(s.created || 1);
    const taken = new Set(s.squad.map((p) => p.name).filter(isReal));
    for (const p of s.squad) {
      if (isReal(p.name)) continue;
      const rp = pickReal(rng, p.rarity, p.pos, taken);
      if (rp && rp.pos === p.pos) { taken.add(rp.name); makeReal(p, rp, rng, false); }
    }
    s.album = Array.from(new Set([...(s.album ?? []), ...s.squad.map((p) => p.name).filter(isReal)]));
    if (s.market && Array.isArray(s.market.players) && s.market.players.some((p) => !isReal(p.name))) {
      s.market = { players: [], refreshedAt: 0 };
    }
  }
  return {
    ...fresh,
    ...s,
    stats: { ...fresh.stats, ...s.stats },
    settings: { ...fresh.settings, ...s.settings },
    market: s.market && Array.isArray(s.market.players) ? s.market : fresh.market,
    version: SAVE_VERSION,
  };
}

export function save(): void {
  if (!state) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Save failed', e);
  }
}

/** Apply a mutation, persist immediately and notify the UI. */
export function update(fn: (s: GameState) => void): void {
  const s = getState();
  fn(s);
  save();
  listeners.forEach((l) => l(s));
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function resetSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
  state = null;
}

function blankState(name: string, color: number, color2: number): GameState {
  return {
    version: SAVE_VERSION,
    created: Date.now(),
    club: { name, color, color2 },
    coins: 150,
    clubXp: 0,
    squad: [],
    lineup: [],
    records: {},
    stats: { wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, upgrades: 0, recruits: 0, trophies: 0 },
    claimedMissions: [],
    lastDaily: '',
    dailyStreak: 0,
    settings: { sound: true, vibration: true },
    nextId: 1,
    market: { players: [], refreshedAt: 0 },
  };
}

export function newGame(name: string, color: number, color2: number): GameState {
  const s = blankState(name, color, color2);
  const rng = mulberry32(Date.now() & 0xffffffff);
  const positions: Position[] = ['GK', 'DEF', 'DEF', 'MID', 'ATT'];
  const numbers = [1, 4, 5, 8, 9];
  // A weak starting team: between 18 and 26 on average.
  const taken = new Set<string>();
  s.squad = positions.map((pos, i) =>
    realize(createPlayer({ id: `p${s.nextId++}`, rng, rarity: 'common', pos, target: 19 + rng() * 6, number: numbers[i] }), rng, taken, true),
  );
  s.lineup = s.squad.map((p) => p.id);
  s.album = s.squad.map((p) => p.name);
  state = s;
  save();
  listeners.forEach((l) => l(s));
  return s;
}

export function findPlayer(id: string): Player | undefined {
  return getState().squad.find((p) => p.id === id);
}

export function lineupPlayers(): Player[] {
  const s = getState();
  return s.lineup.map((id) => s.squad.find((p) => p.id === id)).filter((p): p is Player => !!p);
}

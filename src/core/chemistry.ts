/**
 * Collective bonus: starters from the same nation play better together.
 * 2 compatriots +1, 3 → +2, 4 → +3, 5 → +5 (on the team power).
 */
import type { Player } from './types';

export interface Link { nation: string; count: number; bonus: number; players: Player[] }

const BONUS = [0, 0, 1, 2, 3, 5];

export function chemistry(players: Player[]): { bonus: number; links: Link[] } {
  const by = new Map<string, Player[]>();
  for (const p of players) {
    if (!p.nation) continue;
    by.set(p.nation, [...(by.get(p.nation) ?? []), p]);
  }
  const links: Link[] = [];
  for (const [nation, ps] of by) if (ps.length >= 2) links.push({ nation, count: ps.length, bonus: BONUS[Math.min(5, ps.length)], players: ps });
  links.sort((a, b) => b.count - a.count);
  return { bonus: Math.min(5, links.reduce((a, l) => a + l.bonus, 0)), links };
}

export const NATION_NAME: Record<string, string> = {
  FRA: 'France', ENG: 'Angleterre', ESP: 'Espagne', BRA: 'Brésil', ARG: 'Argentine', POR: 'Portugal', GER: 'Allemagne',
  NED: 'Pays-Bas', BEL: 'Belgique', ITA: 'Italie', MAR: 'Maroc', NOR: 'Norvège', EGY: 'Égypte', URU: 'Uruguay',
  CRO: 'Croatie', SWE: 'Suède', NGA: 'Nigeria', GEO: 'Géorgie', POL: 'Pologne', KOR: 'Corée du Sud', SVN: 'Slovénie',
  COL: 'Colombie', SRB: 'Serbie', DEN: 'Danemark', SEN: 'Sénégal', JPN: 'Japon', USA: 'États-Unis', CAN: 'Canada',
  GHA: 'Ghana', TUR: 'Turquie', SUI: 'Suisse', CMR: 'Cameroun', ECU: 'Équateur', BIH: 'Bosnie', CIV: 'Côte d\'Ivoire',
  GAB: 'Gabon', TUN: 'Tunisie', ALG: 'Algérie', CRC: 'Costa Rica',
};

export type Tactic = 'attack' | 'balanced' | 'defense';

export const TACTICS: Record<Tactic, { label: string; desc: string; forMult: number; againstMult: number }> = {
  attack: { label: 'Offensive', desc: 'Plus de buts marqués… et encaissés. Idéal pour viser 3 étoiles.', forMult: 1.3, againstMult: 1.22 },
  balanced: { label: 'Équilibrée', desc: 'Ni risque ni folie.', forMult: 1, againstMult: 1 },
  defense: { label: 'Défensive', desc: 'Bloc bas : peu de buts. Utile contre plus fort que toi.', forMult: 0.74, againstMult: 0.64 },
};

/**
 * Talents: every rare, epic or legendary real player has one signature
 * ability that weighs on simulated matches. Its strength grows with rarity.
 */
import type { Player, Position } from './types';
import { isReal } from '../data/realPlayers';
import { hashString } from '../data/players';

export type TalentId = 'finisher' | 'rocket' | 'maestro' | 'engine' | 'wall' | 'cat' | 'captain';

export interface TalentDef {
  id: TalentId;
  name: string;
  desc: string;
  color: string;
  pos: Position[];
}

export const TALENTS: Record<TalentId, TalentDef> = {
  finisher: { id: 'finisher', name: 'Finisseur', desc: 'Ton équipe marque plus, et il est souvent le buteur', color: '#FF6B4A', pos: ['ATT'] },
  rocket: { id: 'rocket', name: 'Flèche', desc: 'Sa vitesse crée plus d\'occasions de but', color: '#1C7FB8', pos: ['ATT', 'MID'] },
  maestro: { id: 'maestro', name: 'Meneur de jeu', desc: 'Plus de possession, plus de buts, beaucoup de passes décisives', color: '#2F9E44', pos: ['MID'] },
  engine: { id: 'engine', name: 'Infatigable', desc: 'Aide en attaque comme en défense', color: '#E0A500', pos: ['MID', 'DEF'] },
  wall: { id: 'wall', name: 'Le Mur', desc: 'Ton équipe encaisse moins de buts', color: '#0E3B2E', pos: ['DEF'] },
  cat: { id: 'cat', name: 'Réflexes félins', desc: 'Arrête plus de tirs : moins de buts encaissés', color: '#5E60CE', pos: ['GK'] },
  captain: { id: 'captain', name: 'Capitaine', desc: 'Toute l\'équipe joue mieux : puissance en plus', color: '#B83A20', pos: ['GK', 'DEF', 'MID', 'ATT'] },
};

/** Signature talents for the best-known players; the rest are derived from their name. */
const SIGNATURE: Record<string, TalentId> = {
  'Kylian Mbappé': 'rocket', 'Erling Haaland': 'finisher', 'Lamine Yamal': 'rocket', 'Jude Bellingham': 'engine',
  'Ousmane Dembélé': 'rocket', 'Vinícius Jr.': 'rocket', 'Mohamed Salah': 'finisher', 'Harry Kane': 'finisher',
  'Rodri': 'maestro', 'Pedri': 'maestro', 'Vitinha': 'maestro', 'Florian Wirtz': 'maestro', 'Jamal Musiala': 'rocket',
  'Kevin De Bruyne': 'maestro', 'Lionel Messi': 'maestro', 'Cristiano Ronaldo': 'finisher', 'Bukayo Saka': 'rocket',
  'Virgil van Dijk': 'captain', 'Achraf Hakimi': 'engine', 'William Saliba': 'wall', 'Thibaut Courtois': 'cat',
  'Gianluigi Donnarumma': 'cat', 'Alisson': 'cat', 'Lautaro Martínez': 'finisher', 'Robert Lewandowski': 'finisher',
  'Declan Rice': 'engine', 'Federico Valverde': 'engine', 'Bruno Fernandes': 'captain', 'Martin Ødegaard': 'captain',
  'Luka Modrić': 'maestro', 'Toni Kroos': 'maestro', 'N\'Golo Kanté': 'engine', 'Sergio Ramos': 'captain',
  'Marquinhos': 'captain', 'Antoine Griezmann': 'engine', 'Marcus Thuram': 'finisher', 'Mike Maignan': 'cat',
  'Manuel Neuer': 'cat', 'Jan Oblak': 'cat', 'Rúben Dias': 'wall', 'Antonio Rüdiger': 'wall', 'Kalidou Koulibaly': 'wall',
  'Victor Osimhen': 'finisher', 'Alexander Isak': 'finisher', 'Son Heung-min': 'rocket', 'Rafael Leão': 'rocket',
  'Nico Williams': 'rocket', 'Khvicha Kvaratskhelia': 'rocket', 'Joshua Kimmich': 'captain', 'Frenkie de Jong': 'maestro',
};

const STRENGTH = { common: 0, rare: 0.5, epic: 0.75, legendary: 1 } as const;

export function talentOf(p: Player): TalentDef | null {
  if (p.rarity === 'common' || !isReal(p.name)) return null;
  const sig = SIGNATURE[p.name];
  if (sig) return TALENTS[sig];
  const pool = Object.values(TALENTS).filter((t) => t.pos.includes(p.pos) && t.id !== 'captain');
  const h = hashString(p.name);
  // Roughly one in eight gets the captain's armband.
  if (h % 8 === 0) return TALENTS.captain;
  return pool[h % pool.length];
}

export function talentStrength(p: Player): number {
  return STRENGTH[p.rarity];
}

/** Talent effect, as a percentage, for display. */
export function talentPower(p: Player): string {
  const t = talentOf(p);
  if (!t) return '';
  const s = talentStrength(p);
  switch (t.id) {
    case 'finisher': return `+${Math.round(8 * s)} % de buts`;
    case 'rocket': return `+${Math.round(6 * s)} % de buts`;
    case 'maestro': return `+${Math.round(4 * s)} % de buts, +${Math.round(4 * s)} pts de possession`;
    case 'engine': return `+${Math.round(4 * s)} % de buts, −${Math.round(4 * s)} % encaissés`;
    case 'wall': return `−${Math.round(7 * s)} % de buts encaissés`;
    case 'cat': return `−${Math.round(8 * s)} % de buts encaissés`;
    case 'captain': return `+${String(Math.round(1.5 * s * 10) / 10).replace('.', ',')} de puissance d'équipe`;
  }
}

export interface TalentMods { forMult: number; againstMult: number; overall: number; possession: number; scorer: Map<Player, number>; assist: Map<Player, number> }

/** Combined effect of a line-up's talents. */
export function talentMods(players: Player[]): TalentMods {
  const m: TalentMods = { forMult: 1, againstMult: 1, overall: 0, possession: 0, scorer: new Map(), assist: new Map() };
  for (const p of players) {
    const t = talentOf(p);
    if (!t) continue;
    const s = talentStrength(p);
    switch (t.id) {
      case 'finisher': m.forMult *= 1 + 0.08 * s; m.scorer.set(p, 1 + 1.2 * s); break;
      case 'rocket': m.forMult *= 1 + 0.06 * s; m.scorer.set(p, 1 + 0.6 * s); break;
      case 'maestro': m.forMult *= 1 + 0.04 * s; m.possession += 0.04 * s; m.assist.set(p, 1 + 1.4 * s); break;
      case 'engine': m.forMult *= 1 + 0.04 * s; m.againstMult *= 1 - 0.04 * s; break;
      case 'wall': m.againstMult *= 1 - 0.07 * s; break;
      case 'cat': m.againstMult *= 1 - 0.08 * s; break;
      case 'captain': m.overall += 1.5 * s; break;
    }
  }
  return m;
}

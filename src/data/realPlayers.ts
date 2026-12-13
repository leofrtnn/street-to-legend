/**
 * Real footballers used for every card the player owns.
 * Look values feed the stylised portrait (see ui/art.ts):
 *   skin 0-5 (light → dark), hair style 0-9, hair colour 0-6, beard 0-4.
 * Hair styles: 0 short, 1 buzz, 2 afro, 3 curly top, 4 shaved, 5 bun,
 *   6 long, 7 swept back, 8 locks, 9 mohawk.
 * Hair colours: 0 black, 1 dark brown, 2 brown, 3 blond, 4 ginger, 5 grey, 6 bleached.
 * Beard: 0 none, 1 stubble, 2 short, 3 full, 4 goatee.
 * Within a rarity, players are listed from strongest to weakest.
 */
import type { Player, Position, Rarity } from '../core/types';
import { generateStats, playerOverall, RARITY_INFO, type Rng } from './players';

export interface RealPlayer {
  name: string;
  pos: Position;
  nation: string;
  rarity: Rarity;
  skin: number;
  hair: number;
  hairColor: number;
  beard: number;
}

type Row = [string, Position, string, number, number, number, number];

const LEGENDARY: Row[] = [
  ['Kylian Mbappé', 'ATT', 'FRA', 4, 1, 0, 0],
  ['Erling Haaland', 'ATT', 'NOR', 0, 5, 3, 0],
  ['Lamine Yamal', 'ATT', 'ESP', 3, 3, 0, 0],
  ['Jude Bellingham', 'MID', 'ENG', 3, 1, 0, 0],
  ['Ousmane Dembélé', 'ATT', 'FRA', 4, 1, 0, 0],
  ['Vinícius Jr.', 'ATT', 'BRA', 4, 3, 0, 0],
  ['Mohamed Salah', 'ATT', 'EGY', 3, 2, 0, 3],
  ['Harry Kane', 'ATT', 'ENG', 0, 7, 2, 0],
  ['Rodri', 'MID', 'ESP', 1, 0, 1, 1],
  ['Pedri', 'MID', 'ESP', 1, 0, 1, 0],
  ['Vitinha', 'MID', 'POR', 1, 0, 1, 0],
  ['Florian Wirtz', 'MID', 'GER', 0, 0, 2, 0],
  ['Jamal Musiala', 'MID', 'GER', 3, 1, 0, 0],
  ['Kevin De Bruyne', 'MID', 'BEL', 0, 0, 4, 1],
  ['Lionel Messi', 'ATT', 'ARG', 1, 0, 1, 3],
  ['Cristiano Ronaldo', 'ATT', 'POR', 2, 7, 0, 0],
  ['Bukayo Saka', 'ATT', 'ENG', 4, 1, 0, 0],
  ['Raphinha', 'ATT', 'BRA', 2, 3, 0, 0],
  ['Virgil van Dijk', 'DEF', 'NED', 3, 1, 0, 2],
  ['Achraf Hakimi', 'DEF', 'MAR', 2, 3, 0, 1],
  ['William Saliba', 'DEF', 'FRA', 4, 1, 0, 1],
  ['Thibaut Courtois', 'GK', 'BEL', 0, 0, 1, 1],
  ['Gianluigi Donnarumma', 'GK', 'ITA', 1, 0, 0, 2],
  ['Alisson', 'GK', 'BRA', 1, 0, 1, 3],
];

const EPIC: Row[] = [
  ['Lautaro Martínez', 'ATT', 'ARG', 1, 0, 0, 2],
  ['Michael Olise', 'ATT', 'FRA', 3, 1, 0, 0],
  ['Cole Palmer', 'MID', 'ENG', 0, 0, 4, 0],
  ['Declan Rice', 'MID', 'ENG', 0, 0, 2, 0],
  ['Federico Valverde', 'MID', 'URU', 1, 0, 1, 1],
  ['Bruno Fernandes', 'MID', 'POR', 1, 0, 1, 1],
  ['Martin Ødegaard', 'MID', 'NOR', 0, 0, 1, 1],
  ['Phil Foden', 'MID', 'ENG', 0, 1, 2, 0],
  ['Alexander Isak', 'ATT', 'SWE', 4, 3, 0, 0],
  ['Khvicha Kvaratskhelia', 'ATT', 'GEO', 0, 6, 1, 0],
  ['Julián Álvarez', 'ATT', 'ARG', 1, 0, 1, 0],
  ['Désiré Doué', 'ATT', 'FRA', 4, 1, 0, 0],
  ['Nico Williams', 'ATT', 'ESP', 4, 3, 0, 0],
  ['Rafael Leão', 'ATT', 'POR', 4, 3, 0, 1],
  ['Robert Lewandowski', 'ATT', 'POL', 0, 0, 2, 1],
  ['Victor Osimhen', 'ATT', 'NGA', 5, 9, 6, 0],
  ['Bradley Barcola', 'ATT', 'FRA', 4, 3, 0, 0],
  ['Son Heung-min', 'ATT', 'KOR', 1, 0, 0, 0],
  ['João Neves', 'MID', 'POR', 1, 0, 1, 0],
  ['Joshua Kimmich', 'MID', 'GER', 0, 7, 1, 0],
  ['Frenkie de Jong', 'MID', 'NED', 0, 7, 2, 0],
  ['Bernardo Silva', 'MID', 'POR', 1, 0, 1, 2],
  ['Aurélien Tchouaméni', 'MID', 'FRA', 4, 1, 0, 1],
  ['Nicolò Barella', 'MID', 'ITA', 1, 0, 1, 2],
  ['Luka Modrić', 'MID', 'CRO', 0, 6, 3, 0],
  ['Rúben Dias', 'DEF', 'POR', 1, 0, 0, 2],
  ['Nuno Mendes', 'DEF', 'POR', 4, 1, 0, 0],
  ['Joško Gvardiol', 'DEF', 'CRO', 0, 0, 2, 0],
  ['Pau Cubarsí', 'DEF', 'ESP', 0, 0, 1, 0],
  ['Antonio Rüdiger', 'DEF', 'GER', 4, 1, 0, 2],
  ['Alessandro Bastoni', 'DEF', 'ITA', 0, 0, 1, 1],
  ['Theo Hernández', 'DEF', 'FRA', 1, 7, 0, 2],
  ['Trent Alexander-Arnold', 'DEF', 'ENG', 2, 3, 0, 1],
  ['Marquinhos', 'DEF', 'BRA', 2, 0, 0, 1],
  ['Mike Maignan', 'GK', 'FRA', 4, 1, 0, 2],
  ['Marc-André ter Stegen', 'GK', 'GER', 0, 0, 3, 1],
  ['Jan Oblak', 'GK', 'SVN', 0, 0, 1, 2],
  ['Emiliano Martínez', 'GK', 'ARG', 1, 1, 0, 2],
];

const RARE: Row[] = [
  ['Viktor Gyökeres', 'ATT', 'SWE', 0, 0, 1, 1],
  ['Marcus Thuram', 'ATT', 'FRA', 4, 8, 0, 1],
  ['Antoine Griezmann', 'ATT', 'FRA', 0, 0, 3, 1],
  ['Rodrygo', 'ATT', 'BRA', 3, 1, 0, 0],
  ['Luis Díaz', 'ATT', 'COL', 2, 3, 0, 1],
  ['Kingsley Coman', 'ATT', 'FRA', 4, 1, 0, 0],
  ['Leroy Sané', 'ATT', 'GER', 4, 1, 0, 1],
  ['Kai Havertz', 'ATT', 'GER', 0, 0, 2, 0],
  ['Randal Kolo Muani', 'ATT', 'FRA', 4, 1, 0, 0],
  ['Gabriel Martinelli', 'ATT', 'BRA', 1, 0, 0, 0],
  ['Cody Gakpo', 'ATT', 'NED', 4, 1, 0, 0],
  ['Mohammed Kudus', 'ATT', 'GHA', 4, 3, 0, 0],
  ['Ademola Lookman', 'ATT', 'NGA', 4, 3, 0, 0],
  ['Darwin Núñez', 'ATT', 'URU', 2, 6, 0, 1],
  ['Dušan Vlahović', 'ATT', 'SRB', 0, 5, 1, 1],
  ['Benjamin Šeško', 'ATT', 'SVN', 0, 0, 1, 0],
  ['Rasmus Højlund', 'ATT', 'DEN', 0, 0, 3, 0],
  ['Sadio Mané', 'ATT', 'SEN', 5, 1, 0, 1],
  ['Youssef En-Nesyri', 'ATT', 'MAR', 2, 1, 0, 1],
  ['Takefusa Kubo', 'ATT', 'JPN', 1, 0, 0, 0],
  ['Kaoru Mitoma', 'ATT', 'JPN', 1, 0, 0, 0],
  ['Christian Pulisic', 'ATT', 'USA', 0, 0, 2, 0],
  ['Jonathan David', 'ATT', 'CAN', 4, 1, 0, 0],
  ['Mikel Oyarzabal', 'ATT', 'ESP', 0, 0, 1, 1],
  ['Eduardo Camavinga', 'MID', 'FRA', 4, 8, 0, 0],
  ['Warren Zaïre-Emery', 'MID', 'FRA', 4, 3, 0, 0],
  ['Xavi Simons', 'MID', 'NED', 3, 6, 0, 0],
  ['Enzo Fernández', 'MID', 'ARG', 1, 0, 1, 0],
  ['Alexis Mac Allister', 'MID', 'ARG', 0, 0, 4, 1],
  ['Moisés Caicedo', 'MID', 'ECU', 3, 1, 0, 0],
  ['Bruno Guimarães', 'MID', 'BRA', 1, 0, 0, 2],
  ['Dani Olmo', 'MID', 'ESP', 0, 0, 1, 0],
  ['Arda Güler', 'MID', 'TUR', 1, 0, 1, 0],
  ['Hakan Çalhanoğlu', 'MID', 'TUR', 1, 7, 1, 2],
  ['Adrien Rabiot', 'MID', 'FRA', 1, 5, 1, 1],
  ['Granit Xhaka', 'MID', 'SUI', 1, 7, 0, 2],
  ['Brahim Díaz', 'MID', 'MAR', 2, 0, 0, 1],
  ['Casemiro', 'MID', 'BRA', 2, 1, 0, 1],
  ['Jules Koundé', 'DEF', 'FRA', 4, 2, 0, 0],
  ['Ibrahima Konaté', 'DEF', 'FRA', 5, 1, 0, 2],
  ['Dayot Upamecano', 'DEF', 'FRA', 4, 1, 0, 0],
  ['Éder Militão', 'DEF', 'BRA', 2, 1, 0, 1],
  ['Cristian Romero', 'DEF', 'ARG', 1, 6, 0, 2],
  ['Ronald Araújo', 'DEF', 'URU', 2, 1, 0, 1],
  ['Kim Min-jae', 'DEF', 'KOR', 1, 0, 0, 0],
  ['Alphonso Davies', 'DEF', 'CAN', 5, 1, 0, 0],
  ['Álex Grimaldo', 'DEF', 'ESP', 1, 0, 1, 0],
  ['Micky van de Ven', 'DEF', 'NED', 0, 0, 2, 0],
  ['Denzel Dumfries', 'DEF', 'NED', 4, 1, 0, 2],
  ['Kalidou Koulibaly', 'DEF', 'SEN', 5, 1, 0, 2],
  ['David Raya', 'GK', 'ESP', 1, 0, 0, 1],
  ['Gregor Kobel', 'GK', 'SUI', 0, 0, 2, 1],
  ['Diogo Costa', 'GK', 'POR', 1, 0, 1, 1],
  ['Unai Simón', 'GK', 'ESP', 0, 0, 1, 2],
  ['Yassine Bounou', 'GK', 'MAR', 2, 4, 0, 2],
  ['Ederson', 'GK', 'BRA', 1, 4, 0, 2],
  ['Manuel Neuer', 'GK', 'GER', 0, 0, 3, 0],
  ['Yann Sommer', 'GK', 'SUI', 0, 0, 2, 1],
  ['André Onana', 'GK', 'CMR', 5, 1, 0, 0],
];

const COMMON: Row[] = [
  ['Paulo Dybala', 'ATT', 'ARG', 1, 0, 0, 1],
  ['Ángel Di María', 'ATT', 'ARG', 1, 0, 0, 0],
  ['Memphis Depay', 'ATT', 'NED', 3, 8, 0, 2],
  ['Hakim Ziyech', 'ATT', 'MAR', 2, 1, 0, 2],
  ['Ciro Immobile', 'ATT', 'ITA', 1, 0, 0, 2],
  ['Olivier Giroud', 'ATT', 'FRA', 0, 7, 1, 3],
  ['Alexandre Lacazette', 'ATT', 'FRA', 4, 1, 0, 2],
  ['Wissam Ben Yedder', 'ATT', 'FRA', 2, 1, 0, 1],
  ['Iago Aspas', 'ATT', 'ESP', 0, 0, 1, 1],
  ['Edin Džeko', 'ATT', 'BIH', 0, 0, 0, 1],
  ['Dries Mertens', 'ATT', 'BEL', 0, 0, 3, 1],
  ['Luis Suárez', 'ATT', 'URU', 1, 0, 0, 1],
  ['Edinson Cavani', 'ATT', 'URU', 1, 6, 0, 3],
  ['Jamie Vardy', 'ATT', 'ENG', 0, 0, 1, 1],
  ['Danny Welbeck', 'ATT', 'ENG', 4, 1, 0, 2],
  ['Wilfried Zaha', 'ATT', 'CIV', 4, 8, 0, 1],
  ['Sébastien Haller', 'ATT', 'CIV', 4, 1, 0, 2],
  ['Pierre-Emerick Aubameyang', 'ATT', 'GAB', 4, 9, 0, 2],
  ['Vincent Aboubakar', 'ATT', 'CMR', 5, 1, 0, 2],
  ['Jordan Ayew', 'ATT', 'GHA', 4, 1, 0, 1],
  ['Samuel Chukwueze', 'ATT', 'NGA', 5, 3, 0, 0],
  ['Wahbi Khazri', 'ATT', 'TUN', 2, 1, 0, 2],
  ['Florian Thauvin', 'ATT', 'FRA', 0, 7, 1, 1],
  ['Gaëtan Laborde', 'ATT', 'FRA', 0, 0, 1, 2],
  ['Thomas Müller', 'MID', 'GER', 0, 0, 2, 0],
  ['Christian Eriksen', 'MID', 'DEN', 0, 0, 3, 0],
  ['Marco Reus', 'MID', 'GER', 0, 7, 2, 1],
  ['Isco', 'MID', 'ESP', 1, 0, 0, 2],
  ['Sergio Busquets', 'MID', 'ESP', 0, 0, 0, 2],
  ['Nabil Fekir', 'MID', 'FRA', 2, 0, 0, 2],
  ['Dimitri Payet', 'MID', 'FRA', 3, 1, 0, 1],
  ['Téji Savanier', 'MID', 'FRA', 1, 0, 0, 2],
  ['Jordan Veretout', 'MID', 'FRA', 0, 0, 2, 1],
  ['Moussa Sissoko', 'MID', 'FRA', 5, 1, 0, 0],
  ['Axel Witsel', 'MID', 'BEL', 3, 2, 0, 1],
  ['Georginio Wijnaldum', 'MID', 'NED', 4, 8, 0, 1],
  ['Franck Kessié', 'MID', 'CIV', 5, 1, 0, 2],
  ['Thomas Partey', 'MID', 'GHA', 5, 4, 0, 2],
  ['Wilfred Ndidi', 'MID', 'NGA', 5, 1, 0, 0],
  ['Ismaël Bennacer', 'MID', 'ALG', 2, 0, 0, 2],
  ['Ellyes Skhiri', 'MID', 'TUN', 2, 0, 0, 2],
  ['Jordan Henderson', 'MID', 'ENG', 0, 0, 2, 1],
  ['Sergio Ramos', 'DEF', 'ESP', 1, 7, 1, 2],
  ['Thiago Silva', 'DEF', 'BRA', 2, 1, 0, 1],
  ['Mats Hummels', 'DEF', 'GER', 0, 0, 1, 2],
  ['Nicolás Otamendi', 'DEF', 'ARG', 1, 0, 0, 3],
  ['Jordi Alba', 'DEF', 'ESP', 1, 0, 0, 1],
  ['Jesús Navas', 'DEF', 'ESP', 1, 0, 0, 1],
  ['Kieran Trippier', 'DEF', 'ENG', 0, 4, 1, 2],
  ['Jan Vertonghen', 'DEF', 'BEL', 0, 4, 0, 2],
  ['Lucas Digne', 'DEF', 'FRA', 0, 0, 1, 1],
  ['Benjamin Pavard', 'DEF', 'FRA', 0, 3, 3, 0],
  ['Romain Saïss', 'DEF', 'MAR', 2, 4, 0, 3],
  ['Keylor Navas', 'GK', 'CRC', 2, 4, 0, 3],
  ['Wojciech Szczęsny', 'GK', 'POL', 0, 0, 1, 1],
  ['Kasper Schmeichel', 'GK', 'DEN', 0, 0, 3, 1],
  ['Jordan Pickford', 'GK', 'ENG', 0, 0, 2, 1],
  ['Hugo Lloris', 'GK', 'FRA', 0, 0, 1, 1],
  ['Steve Mandanda', 'GK', 'FRA', 4, 4, 0, 1],
];

const build = (rows: Row[], rarity: Rarity): RealPlayer[] =>
  rows.map(([name, pos, nation, skin, hair, hairColor, beard]) => ({ name, pos, nation, rarity, skin, hair, hairColor, beard }));

export const REAL_PLAYERS: RealPlayer[] = [
  ...build(LEGENDARY, 'legendary'),
  ...build(EPIC, 'epic'),
  ...build(RARE, 'rare'),
  ...build(COMMON, 'common'),
];

/** 0 for the best player of a rarity, 1 for the last listed. */
function rankOf(rp: RealPlayer): number {
  const same = REAL_PLAYERS.filter((x) => x.rarity === rp.rarity);
  return same.length > 1 ? same.indexOf(rp) / (same.length - 1) : 0;
}

/**
 * Picks a real footballer of the given rarity that the club does not own yet,
 * preferring the requested position. Returns null when the rarity is exhausted.
 */
export function pickReal(rng: Rng, rarity: Rarity, pos: Position | null, taken: Set<string>): RealPlayer | null {
  const free = REAL_PLAYERS.filter((x) => x.rarity === rarity && !taken.has(x.name));
  const samePos = pos ? free.filter((x) => x.pos === pos) : free;
  const pool = samePos.length ? samePos : free;
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Turns a generated card into a real footballer: name, nation, portrait and
 * position. Stats keep the same level but follow the player's position, and
 * stronger real players sit a little higher inside their rarity.
 */
export function makeReal(p: Player, rp: RealPlayer, rng: Rng, tierBias = true): Player {
  const info = RARITY_INFO[p.rarity];
  let target = playerOverall(p);
  if (tierBias) {
    // The real pecking order decides most of the rating, the draw (and the
    // stage bonus it contains) the rest.
    const byRank = info.min + (info.max - info.min) * (1 - rankOf(rp));
    target = byRank + (target - (info.min + info.max) / 2) * 0.35 + (rng() - 0.5) * 2;
  }
  target = Math.max(info.min - 8, Math.min(info.cap - 3, target));
  p.name = rp.name;
  p.nation = rp.nation;
  p.look = { skin: rp.skin, hair: rp.hair, hairColor: rp.hairColor, beard: rp.beard };
  if (p.pos !== rp.pos || tierBias) {
    p.pos = rp.pos;
    p.stats = generateStats(rng, target, rp.pos, info.cap);
  }
  return p;
}

/**
 * Real version of a card if one is still free, else the card unchanged.
 * `starter` keeps the card's (low) level and picks among the more modest
 * names of the rarity, for the opening squad.
 */
export function realize(p: Player, rng: Rng, taken: Set<string>, starter = false): Player {
  let blocked = taken;
  if (starter) {
    const same = REAL_PLAYERS.filter((x) => x.rarity === p.rarity);
    blocked = new Set([...taken, ...same.slice(0, Math.floor(same.length / 3)).map((x) => x.name)]);
  }
  const rp = pickReal(rng, p.rarity, p.pos, blocked) ?? pickReal(rng, p.rarity, p.pos, taken);
  if (!rp) return p;
  taken.add(rp.name);
  return makeReal(p, rp, rng, !starter);
}

export function isReal(name: string): boolean {
  return REAL_PLAYERS.some((x) => x.name === name);
}

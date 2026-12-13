/**
 * Original vector illustrations: footballer portraits,
 * club crests and scouting packs. Everything is generated as inline SVG,
 * deterministic per player so each card keeps its identity.
 */
import type { Player } from '../core/types';
import { hashString } from '../data/players';

export const INK = '#10291F';
const SKINS = ['#F5D3B8', '#EDBB94', '#D29B6E', '#B07548', '#87542F', '#5E3A22'];
const HAIRS = ['#1E1A17', '#4A2C17', '#8A5A2B', '#E0B65A', '#B33A1F', '#D8D2C8', '#F2E2A0'];
const GK_KITS = [['#FFC93C', '#10291F'], ['#8FD3F4', '#10291F'], ['#FF6B4A', '#FFFFFF'], ['#2F9E44', '#FFFFFF']];

let uid = 0;

export interface Kit { shirt: string; trim: string; shorts: string }

const f1 = (n: number) => +n.toFixed(1);

/**
 * Stylised head-and-shoulders portrait, built from the player's look
 * (skin, hair style, hair colour, beard) with small per-player variations
 * so that every card has its own face.
 */
export function playerArt(p: Player, kit: Kit): string {
  const h = hashString(p.id + p.name);
  const id = `pp${uid++}`;
  const skin = SKINS[p.look.skin % SKINS.length];
  const skinD = shadeHex(skin, -24);
  const hc = HAIRS[p.look.hairColor % HAIRS.length];
  const hcD = shadeHex(hc, -30);
  const isGK = p.pos === 'GK';
  const gk = GK_KITS[(h >>> 9) % GK_KITS.length];
  const shirt = isGK ? gk[0] : kit.shirt;
  const trim = isGK ? gk[1] : kit.trim;
  const pattern = isGK ? 0 : (h >>> 11) % 4; // plain, stripes, sash, hoops
  const vneck = ((h >>> 4) & 1) === 1;
  const style = p.look.hair % 10;
  const beard = p.look.beard ?? 0;

  const rx = 18.5 + ((h >>> 6) % 5) * 0.6; // face width
  const L = 50 - rx, R = 50 + rx;
  const chinY = 74 + ((h >>> 8) % 3) * 0.8;
  const jaw = 0.5 + ((h >>> 10) % 3) * 0.06;
  const facePath = `M${f1(L)} 48 C${f1(L)} 26 ${f1(R)} 26 ${f1(R)} 48 C${f1(R)} 62 ${f1(50 + rx * jaw)} ${chinY - 1} 50 ${chinY} C${f1(50 - rx * jaw)} ${chinY - 1} ${f1(L)} 62 ${f1(L)} 48Z`;

  // ---- Hair, split in a back layer (behind the head) and a front layer.
  let back = '';
  let front = '';
  const cap = (hairline: number, top: number, op = 1) =>
    `<path d="M${f1(L - 0.6)} 47 C${f1(L - 1.4)} ${top} ${f1(R + 1.4)} ${top} ${f1(R + 0.6)} 47 C${f1(R - 3)} ${hairline + 2} ${f1(R - 9)} ${hairline} 50 ${hairline} C${f1(L + 9)} ${hairline} ${f1(L + 3)} ${hairline + 2} ${f1(L - 0.6)} 47Z" fill="${hc}" ${op < 1 ? `opacity="${op}"` : `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`}/>`;
  const curls = (y: number, r: number) => {
    const xs: number[] = [];
    for (let x = L + 4; x <= R - 4 + 0.01; x += (R - L - 8) / 5) xs.push(x);
    const cs = xs.map((x, i) => [x, y + (i === 0 || i === xs.length - 1 ? 4 : i % 2 ? -1.2 : 0.6)]);
    return cs.map(([x, cy]) => `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${r + 1.6}" fill="${INK}"/>`).join('') +
      cs.map(([x, cy]) => `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${r}" fill="${hc}"/>`).join('');
  };
  switch (style) {
    case 0: front = cap(35, 21); break;
    case 1: front = cap(36, 24, 0.82); break;
    case 2:
      back = `<ellipse cx="50" cy="35" rx="${f1(rx + 10)}" ry="19" fill="${hc}" stroke="${INK}" stroke-width="1.8"/>`;
      front = cap(37, 24); break;
    case 3: front = cap(37, 25, 0.5) + curls(30, 5.2); break;
    case 4: front = cap(36, 25, 0.16); break;
    case 5:
      back = `<circle cx="50" cy="19" r="6.6" fill="${hc}" stroke="${INK}" stroke-width="1.6"/>`;
      front = cap(35, 22) + `<path d="M45 26 Q50 24 55 26" stroke="${hcD}" stroke-width="1.4" fill="none"/>`; break;
    case 6:
      back = `<path d="M${f1(L - 3)} 48 C${f1(L - 5)} 18 ${f1(R + 5)} 18 ${f1(R + 3)} 48 L${f1(R + 4)} 84 Q${f1(R - 1)} 88 ${f1(R - 4)} 82 L${f1(R - 4)} 58 L${f1(L + 4)} 58 L${f1(L + 4)} 82 Q${f1(L + 1)} 88 ${f1(L - 4)} 84Z" fill="${hc}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
      front = `<path d="M${f1(L - 0.6)} 52 C${f1(L - 2)} 20 ${f1(R + 2)} 20 ${f1(R + 0.6)} 52 C${f1(R - 2)} 40 ${f1(R - 9)} 34 52 33 C${f1(L + 12)} 36 ${f1(L + 3)} 41 ${f1(L - 0.6)} 52Z" fill="${hc}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`; break;
    case 7:
      front = `<path d="M${f1(L - 0.6)} 47 C${f1(L - 2)} 18 ${f1(50)} 12 ${f1(R - 1)} 20 C${f1(R + 3)} 26 ${f1(R + 1.4)} 38 ${f1(R + 0.6)} 47 C${f1(R - 3)} 37 ${f1(R - 9)} 34 50 34 C${f1(L + 9)} 34 ${f1(L + 3)} 37 ${f1(L - 0.6)} 47Z" fill="${hc}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M${f1(L + 6)} 30 Q50 19 ${f1(R - 4)} 23" stroke="${shadeHex(hc, 40)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.7"/>`; break;
    case 8: {
      const strands: string[] = [];
      for (let i = 0; i < 4; i++) {
        strands.push(`<path d="M${f1(L + 2 + i * 2)} ${34 + i * 2} Q${f1(L - 5 + i)} ${56 + i * 3} ${f1(L - 2 + i * 2.4)} ${74 + i * 2}" stroke="${INK}" stroke-width="5.8" fill="none" stroke-linecap="round"/>`);
        strands.push(`<path d="M${f1(R - 2 - i * 2)} ${34 + i * 2} Q${f1(R + 5 - i)} ${56 + i * 3} ${f1(R + 2 - i * 2.4)} ${74 + i * 2}" stroke="${INK}" stroke-width="5.8" fill="none" stroke-linecap="round"/>`);
      }
      back = strands.join('') + strands.join('').replace(new RegExp(`stroke="${INK}" stroke-width="5.8"`, 'g'), `stroke="${hc}" stroke-width="3.4"`);
      front = cap(36, 21) + `<path d="M${f1(L + 6)} 36 L${f1(L + 8)} 28 M50 35 L50 25 M${f1(R - 6)} 36 L${f1(R - 8)} 28" stroke="${hcD}" stroke-width="1.4" stroke-linecap="round"/>`; break;
    }
    default:
      front = cap(37, 25, 0.34) + `<path d="M44.5 37 C43 24 46.5 15 50 13 C53.5 15 57 24 55.5 37Z" fill="${hc}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }

  // ---- Face details.
  const eyeY = 52 + ((h >>> 12) % 3) * 0.6;
  const eyeDx = 7.6 + ((h >>> 14) % 3) * 0.5;
  const browCol = p.look.hairColor >= 3 ? shadeHex(hc, -60) : hcD;
  const browTilt = ((h >>> 15) % 3) - 1; // -1 friendly, 0 flat, 1 determined
  const eye = (x: number) => `<ellipse cx="${f1(x)}" cy="${f1(eyeY)}" rx="2.1" ry="2.7" fill="${INK}"/><circle cx="${f1(x + 0.7)}" cy="${f1(eyeY - 0.9)}" r="0.75" fill="#FFFFFF"/>`;
  const brow = (x: number, side: number) => `<path d="M${f1(x - 4 * side)} ${f1(eyeY - 5.6 + browTilt * 0.8)} Q${f1(x)} ${f1(eyeY - 7.6)} ${f1(x + 4 * side)} ${f1(eyeY - 6.2 - browTilt * 0.8)}" stroke="${browCol}" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
  const mouthKind = (h >>> 17) % 3;
  const my = chinY - 8.5;
  const mouth = mouthKind === 0
    ? `<path d="M45 ${f1(my - 0.5)} Q50 ${f1(my + 4)} 55 ${f1(my - 0.5)} Z" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`
    : mouthKind === 1
      ? `<path d="M45.5 ${f1(my)} Q50 ${f1(my + 3)} 54.5 ${f1(my)}" stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`
      : `<path d="M46.5 ${f1(my + 0.6)} Q50 ${f1(my + 1.8)} 53.5 ${f1(my + 0.2)}" stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  const nose = `<path d="M50.6 ${f1(eyeY + 1.5)} Q53.4 ${f1(eyeY + 7.5)} 50.4 ${f1(eyeY + 8.4)}" stroke="${skinD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const blush = p.look.skin <= 2 ? `<circle cx="${f1(50 - eyeDx - 2)}" cy="${f1(eyeY + 7)}" r="3.4" fill="#FF6B4A" opacity="0.16"/><circle cx="${f1(50 + eyeDx + 2)}" cy="${f1(eyeY + 7)}" r="3.4" fill="#FF6B4A" opacity="0.16"/>` : '';

  // ---- Beard.
  let beardSvg = '';
  const bottom = beard === 3 ? chinY + 5 : chinY + 0.6;
  const top = beard === 3 ? 46 : beard === 1 ? 58 : 54;
  const beardPath = `M${f1(L + 0.4)} ${top} C${f1(L + 0.8)} 66 ${f1(50 - rx * 0.55)} ${f1(bottom)} 50 ${f1(bottom)} C${f1(50 + rx * 0.55)} ${f1(bottom)} ${f1(R - 0.8)} 66 ${f1(R - 0.4)} ${top} C${f1(R - 4)} 61 ${f1(55)} ${f1(my - 3)} 50 ${f1(my - 3)} C45 ${f1(my - 3)} ${f1(L + 4)} 61 ${f1(L + 0.4)} ${top}Z`;
  const stache = `<path d="M44.2 ${f1(my - 1.4)} Q50 ${f1(my - 5)} 55.8 ${f1(my - 1.4)} Q50 ${f1(my - 2.6)} 44.2 ${f1(my - 1.4)}Z" fill="${hc}"/>`;
  if (beard === 1) beardSvg = `<path d="${beardPath}" fill="${hcD}" opacity="0.17"/>`;
  else if (beard === 2 || beard === 3) beardSvg = `<path d="${beardPath}" fill="${hc}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>${stache}`;
  else if (beard === 4) beardSvg = `<ellipse cx="50" cy="${f1(chinY - 2)}" rx="5.4" ry="3.6" fill="${hc}"/>${stache}`;
  const lips = beard >= 2 ? `<ellipse cx="50" cy="${f1(my + 0.8)}" rx="5.2" ry="2.4" fill="${skin}"/>` : '';

  // ---- Shirt.
  const shirtPath = 'M4 116 C6 97 20 89 37 86.5 L63 86.5 C80 89 94 97 96 116Z';
  let pat = '';
  if (pattern === 1) pat = `<rect x="43" y="80" width="14" height="40" fill="${trim}"/><rect x="15" y="80" width="10" height="40" fill="${trim}"/><rect x="75" y="80" width="10" height="40" fill="${trim}"/>`;
  else if (pattern === 2) pat = `<path d="M18 88 L32 86 L88 120 L70 120Z" fill="${trim}"/>`;
  else if (pattern === 3) pat = `<rect x="0" y="99" width="100" height="7" fill="${trim}"/><rect x="0" y="111" width="100" height="5" fill="${trim}"/>`;
  const collar = vneck
    ? `<path d="M39 86.5 L50 99 L61 86.5" fill="${skin}" stroke="${trim}" stroke-width="3.6" stroke-linejoin="round"/>`
    : `<path d="M39 86.5 Q50 96 61 86.5" fill="${skin}" stroke="${trim}" stroke-width="3.6"/>`;

  return `<svg viewBox="8 17 76 87" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" class="art">
    <circle cx="50" cy="58" r="40" fill="#FFFFFF" opacity="0.32"/>
    <clipPath id="${id}"><path d="${shirtPath}"/></clipPath>
    <path d="M41 64 L41 88 Q50 93 59 88 L59 64Z" fill="${skinD}" stroke="${INK}" stroke-width="1.8"/>
    <path d="${shirtPath}" fill="${shirt}"/>
    <g clip-path="url(#${id})">${pat}</g>
    <path d="${shirtPath}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    ${collar}
    <circle cx="67" cy="102" r="3.6" fill="${trim}" stroke="${INK}" stroke-width="1"/>
    ${back}
    <ellipse cx="${f1(L - 0.2)}" cy="54" rx="3.6" ry="5.4" fill="${skin}" stroke="${INK}" stroke-width="1.6"/>
    <ellipse cx="${f1(R + 0.2)}" cy="54" rx="3.6" ry="5.4" fill="${skin}" stroke="${INK}" stroke-width="1.6"/>
    <path d="${facePath}" fill="${skin}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    ${blush}
    ${beardSvg}
    ${front}
    ${brow(50 - eyeDx, -1)}${brow(50 + eyeDx, 1)}
    ${eye(50 - eyeDx)}${eye(50 + eyeDx)}
    ${nose}
    ${lips}
    ${mouth}
  </svg>`;
}

/** Face-only crop of the portrait, for compact lists and pickers. */
export function playerHead(p: Player, kit: Kit): string {
  return playerArt(p, kit).replace('viewBox="8 17 76 87" preserveAspectRatio="xMidYMax meet"', 'viewBox="20 16 60 62"');
}

export function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  const r = c((n >> 16) & 255), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function hexOf(n: number): string {
  return '#' + n.toString(16).padStart(6, '0');
}

export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? INK : '#FFFFFF';
}

export function initialsOf(name: string): string {
  const parts = name.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

/** Club shield with two colours and initials. */
export function crestSvg(name: string, c1: number, c2: number): string {
  const a = hexOf(c1), b = hexOf(c2);
  const id = `cr${uid++}`;
  const txt = readableOn(a);
  return `<svg viewBox="0 0 60 68" xmlns="http://www.w3.org/2000/svg" class="crest-svg">
    <clipPath id="${id}"><path d="M30 3 L55 11 V33 C55 50 43 60 30 65 C17 60 5 50 5 33 V11 Z"/></clipPath>
    <g clip-path="url(#${id})">
      <rect width="60" height="68" fill="${a}"/>
      <path d="M0 47 L60 31 V68 H0 Z" fill="${b}"/>
    </g>
    <path d="M30 3 L55 11 V33 C55 50 43 60 30 65 C17 60 5 50 5 33 V11 Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <text x="30" y="36" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-weight="800" font-style="italic" font-size="20" fill="${txt}" stroke="${a}" stroke-width="0.5">${initialsOf(name)}</text>
  </svg>`;
}

/** Foil scouting pack illustration. */
export function packSvg(color: string, label: string, tier: number): string {
  const id = `pk${uid++}`;
  const zig = Array.from({ length: 11 }, (_, i) => `${6 + i * 8.8},${i % 2 ? 9 : 4}`).join(' ');
  const zigB = Array.from({ length: 11 }, (_, i) => `${6 + i * 8.8},${i % 2 ? 133 : 138}`).join(' ');
  return `<svg viewBox="0 0 100 142" xmlns="http://www.w3.org/2000/svg" class="pack-svg">
    <defs><clipPath id="${id}"><polygon points="${zig} 94,9 94,133 ${zigB.split(' ').reverse().join(' ')} 6,133 6,9"/></clipPath></defs>
    <g clip-path="url(#${id})">
      <rect width="100" height="142" fill="${color}"/>
      <g opacity="0.22" stroke="#FFFFFF" stroke-width="7">${Array.from({ length: 9 }, (_, i) => `<line x1="${-40 + i * 22}" y1="150" x2="${30 + i * 22}" y2="-10"/>`).join('')}</g>
      <rect x="6" y="9" width="88" height="14" fill="${INK}" opacity="0.9"/>
      <rect x="6" y="119" width="88" height="14" fill="${INK}" opacity="0.9"/>
      <circle cx="50" cy="70" r="27" fill="#FFFFFF"/>
      <circle cx="50" cy="70" r="27" fill="none" stroke="${INK}" stroke-width="3"/>
      <g transform="translate(50 70)"><circle r="15" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/><path d="M0 -7 l6.6 4.8 -2.5 7.8 h-8.2 l-2.5 -7.8z" fill="${INK}"/></g>
      <text x="50" y="112" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-weight="800" font-style="italic" font-size="12" fill="${INK}">${label}</text>
      <g fill="#FFFFFF">${Array.from({ length: tier + 1 }, (_, i) => `<path transform="translate(${50 + (i - tier / 2) * 11} 16) scale(0.55)" d="M0 -8 L2.4 -2.5 8.4 -2.1 3.8 1.7 5.2 7.6 0 4.4 -5.2 7.6 -3.8 1.7 -8.4 -2.1 -2.4 -2.5Z"/>`).join('')}</g>
    </g>
    <polygon points="${zig} 94,9 94,133 ${zigB.split(' ').reverse().join(' ')} 6,133 6,9" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  </svg>`;
}

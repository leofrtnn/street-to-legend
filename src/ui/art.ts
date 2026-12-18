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

/** Treasure chest, closed or open (lid up, glow inside). */
export function chestSvg(color: string, dark: string, open = false, stars = 1): string {
  const id = `ch${uid++}`;
  const lid = open
    ? `<g transform="translate(0 -14) rotate(-24 14 34)">
        <path d="M10 34 Q10 16 50 16 Q90 16 90 34 Z" fill="${color}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M44 17 h12 v17 h-12z" fill="${dark}" stroke="${INK}" stroke-width="2.6"/></g>`
    : `<path d="M10 40 Q10 18 50 18 Q90 18 90 40 Z" fill="${color}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
       <path d="M18 34 Q20 24 50 24" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.45" stroke-linecap="round"/>
       <path d="M44 19 h12 v21 h-12z" fill="${dark}" stroke="${INK}" stroke-width="2.6"/>`;
  return `<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg" class="chest-svg">
    <ellipse cx="50" cy="86" rx="38" ry="5" fill="${INK}" opacity="0.15"/>
    ${open ? `<radialGradient id="${id}"><stop offset="0" stop-color="#FFF6C9"/><stop offset="1" stop-color="#FFC93C" stop-opacity="0"/></radialGradient>
      <ellipse cx="50" cy="38" rx="40" ry="26" fill="url(#${id})"/>` : ''}
    <path d="M10 40 H90 V76 Q90 82 84 82 H16 Q10 82 10 76 Z" fill="${color}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
    ${open ? `<path d="M14 40 H86 V48 H14Z" fill="#FFE27A" stroke="${INK}" stroke-width="2"/>` : ''}
    <path d="M10 52 H90" stroke="${dark}" stroke-width="5"/>
    <path d="M24 40 V82 M76 40 V82" stroke="${dark}" stroke-width="7"/>
    <path d="M24 40 V82 M76 40 V82" stroke="${INK}" stroke-width="1.2" opacity="0.35"/>
    ${open ? '' : `<rect x="41" y="44" width="18" height="18" rx="4" fill="#FFE27A" stroke="${INK}" stroke-width="2.6"/><circle cx="50" cy="52" r="2.6" fill="${INK}"/>`}
    ${lid}
    ${Array.from({ length: stars }, (_, i) => `<path transform="translate(${50 + (i - (stars - 1) / 2) * 13} 70) scale(0.42)" d="M0 -10 L3 -3 L10 -3 L4.5 1.5 L6.5 9 L0 4.5 L-6.5 9 L-4.5 1.5 L-10 -3 L-3 -3Z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4"/>`).join('')}
  </svg>`;
}

/**
 * Arena silhouettes for each competition, drawn in light tints so they sit
 * behind content on the green hero.
 */
export function arenaSvg(stage: number): string {
  const w = 'rgba(255,255,255,';
  const scenes = [
    // Quartier: city blocks with windows and a fence.
    `<g fill="${w}0.16)"><rect x="0" y="40" width="54" height="80"/><rect x="60" y="22" width="44" height="98"/><rect x="300" y="30" width="60" height="90"/><rect x="250" y="56" width="44" height="64"/><rect x="364" y="48" width="40" height="72"/></g>
     <g fill="${w}0.28)">${Array.from({ length: 18 }, (_, i) => `<rect x="${(i % 3) * 14 + 6 + (i > 8 ? 300 : 66)}" y="${Math.floor((i % 9) / 3) * 18 + (i > 8 ? 40 : 32)}" width="8" height="10" rx="1"/>`).join('')}</g>
     <path d="M0 108 H400" stroke="${w}0.3)" stroke-width="3"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 20} 96 V120" stroke="${w}0.22)" stroke-width="2"/>`).join('')}`,
    // Local: trees, small clubhouse and a scoreboard.
    `${[20, 70, 330, 380].map((x, i) => `<circle cx="${x}" cy="${62 - (i % 2) * 10}" r="${22 + (i % 2) * 6}" fill="${w}0.16)"/><rect x="${x - 3}" y="70" width="6" height="40" fill="${w}0.16)"/>`).join('')}
     <path d="M250 110 V70 L280 52 L310 70 V110Z" fill="${w}0.14)"/><rect x="120" y="44" width="70" height="34" rx="4" fill="${w}0.18)"/><text x="155" y="68" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="18" fill="${w}0.5)">0 - 0</text><path d="M150 78 V110 M160 78 V110" stroke="${w}0.18)" stroke-width="4"/>`,
    // Regional: small stands with a roof.
    `<path d="M0 120 V74 L60 56 H340 L400 74 V120Z" fill="${w}0.14)"/><path d="M40 56 L60 40 H340 L360 56Z" fill="${w}0.2)"/>
     ${Array.from({ length: 4 }, (_, r) => `<path d="M${10 + r * 8} ${80 + r * 10} H${390 - r * 8}" stroke="${w}0.18)" stroke-width="3"/>`).join('')}`,
    // National: big stadium bowl with floodlights.
    `<path d="M0 120 V60 Q200 6 400 60 V120Z" fill="${w}0.14)"/><path d="M20 120 V70 Q200 26 380 70 V120Z" fill="${w}0.1)"/>
     ${[30, 370].map((x) => `<path d="M${x} 110 V18" stroke="${w}0.3)" stroke-width="4"/><rect x="${x - 14}" y="6" width="28" height="16" rx="3" fill="${w}0.42)"/>`).join('')}
     ${Array.from({ length: 30 }, (_, i) => `<circle cx="${30 + i * 12}" cy="${78 - Math.sin((i / 29) * Math.PI) * 30}" r="2" fill="${w}0.3)"/>`).join('')}`,
    // Europe: night stadium, stars and beams.
    `${Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 53) % 400}" cy="${(i * 29) % 50 + 4}" r="${i % 3 ? 1.4 : 2.2}" fill="${w}0.6)"/>`).join('')}
     <path d="M40 0 L90 110 L120 110Z M360 0 L310 110 L280 110Z" fill="${w}0.08)"/>
     <path d="M0 120 V70 Q200 20 400 70 V120Z" fill="${w}0.16)"/>${[40, 360].map((x) => `<rect x="${x - 16}" y="0" width="32" height="12" rx="3" fill="${w}0.55)"/>`).join('')}`,
    // World: golden stadium with a trophy and fireworks.
    `<path d="M0 120 V64 Q200 10 400 64 V120Z" fill="${w}0.16)"/>
     <g transform="translate(200 48)" fill="rgba(255,201,60,0.7)"><path d="M-16 -30 H16 Q16 -6 0 2 Q-16 -6 -16 -30Z"/><rect x="-3" y="2" width="6" height="12"/><rect x="-11" y="14" width="22" height="6" rx="2"/></g>
     ${[[70, 30], [330, 26], [120, 12], [280, 10]].map(([x, y]) => Array.from({ length: 8 }, (_, k) => `<path d="M${x} ${y} l${Math.cos(k * 0.785) * 12} ${Math.sin(k * 0.785) * 12}" stroke="${w}0.5)" stroke-width="2.4" stroke-linecap="round"/>`).join('')).join('')}`,
  ];
  return `<svg class="arena" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">${scenes[Math.max(0, Math.min(5, stage))]}</svg>`;
}

/** League division badge: a shield in the division colours, with stars for rank. */
export function divisionBadge(color: string, dark: string, rank: number, size = 64): string {
  const stars = Math.max(0, Math.min(6, rank));
  const starPath = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="#fff" stroke="#10291F" stroke-width="1.6" stroke-linejoin="round"/>`;
  };
  const row = Array.from({ length: stars }, (_, i) => starPath(50 - (stars - 1) * 6.5 + i * 13, 106, 6)).join('');
  return `<svg class="div-badge" width="${size}" height="${Math.round(size * 1.14)}" viewBox="0 0 100 114" aria-hidden="true">
    <path d="M50 6 L86 18 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V18 Z" fill="${dark}" stroke="#10291F" stroke-width="4" stroke-linejoin="round" transform="translate(0 3)"/>
    <path d="M50 6 L86 18 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V18 Z" fill="${color}" stroke="#10291F" stroke-width="4" stroke-linejoin="round"/>
    <path d="M50 14 L78 23 V47 C78 66 66 77 50 84 Z" fill="#fff" opacity="0.22"/>
    <path d="M36 34 h28 v8 c0 9-6 15-14 15 s-14-6-14-15z M30 36 h6 v6 c-4 0-6-2-6-6z M70 36 h-6 v6 c4 0 6-2 6-6z" fill="#fff" stroke="#10291F" stroke-width="3" stroke-linejoin="round"/>
    <path d="M46 57 h8 v6 h6 v5 h-20 v-5 h6z" fill="#fff" stroke="#10291F" stroke-width="3" stroke-linejoin="round"/>
    ${row}
  </svg>`;
}

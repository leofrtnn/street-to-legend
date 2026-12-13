/**
 * Original vector illustrations: full-body footballers in dynamic poses,
 * club crests and scouting packs. Everything is generated as inline SVG,
 * deterministic per player so each card keeps its identity.
 */
import type { Player, Position } from '../core/types';
import { hashString } from '../data/players';

export const INK = '#10291F';
const SKINS = ['#F5D3B8', '#EDBB94', '#D29B6E', '#B07548', '#87542F', '#5E3A22'];
const HAIRS = ['#1E1A17', '#4A2C17', '#8A5A2B', '#E0B65A', '#B33A1F'];
const BOOTS = ['#FF6B4A', '#FFC93C', '#FFFFFF', '#2F9E44', '#1C7FB8', '#10291F'];
const GK_KITS = [['#FFC93C', '#10291F'], ['#8FD3F4', '#10291F'], ['#FF6B4A', '#FFFFFF'], ['#2F9E44', '#FFFFFF']];

type J = [number, number];
interface Pose {
  h: J; n: J; sl: J; sr: J; el: J; er: J; hl: J; hr: J; p: J; kl: J; kr: J; fl: J; fr: J;
  ball?: J; hipL?: J; hipR?: J; motion?: boolean;
}

const POSES: Record<string, Pose> = {
  strike: { h: [45, 22], n: [46, 31], sl: [38, 35], sr: [55, 34], el: [27, 43], er: [66, 40], hl: [20, 50], hr: [75, 35], p: [50, 63], kl: [43, 82], kr: [66, 75], fl: [39, 103], fr: [83, 80], ball: [90, 85], motion: true },
  sprint: { h: [58, 22], n: [55, 31], sl: [47, 35], sr: [61, 34], el: [38, 46], er: [70, 43], hl: [43, 57], hr: [75, 53], p: [49, 63], kl: [62, 79], kr: [37, 79], fl: [60, 102], fr: [23, 91], ball: [72, 104], motion: true },
  pass: { h: [47, 21], n: [48, 30], sl: [40, 34], sr: [56, 34], el: [32, 46], er: [65, 45], hl: [27, 56], hr: [71, 55], p: [50, 62], kl: [46, 83], kr: [61, 79], fl: [44, 103], fr: [74, 93], ball: [83, 98] },
  celebrate: { h: [50, 21], n: [50, 30], sl: [42, 34], sr: [58, 34], el: [32, 23], er: [68, 23], hl: [28, 11], hr: [72, 11], p: [50, 63], kl: [43, 83], kr: [58, 83], fl: [40, 103], fr: [62, 103] },
  slide: { h: [30, 50], n: [35, 58], sl: [30, 60], sr: [41, 61], el: [24, 73], er: [50, 70], hl: [20, 86], hr: [58, 76], p: [46, 85], hipL: [42, 84], hipR: [50, 88], kl: [58, 80], kr: [68, 96], fl: [63, 101], fr: [88, 101], ball: [94, 97], motion: true },
  block: { h: [50, 24], n: [50, 33], sl: [41, 37], sr: [59, 37], el: [31, 47], er: [69, 47], hl: [27, 58], hr: [73, 58], p: [50, 64], kl: [36, 80], kr: [64, 80], fl: [31, 103], fr: [69, 103] },
  keeper: { h: [50, 27], n: [50, 36], sl: [41, 39], sr: [59, 39], el: [30, 44], er: [70, 44], hl: [22, 35], hr: [78, 35], p: [50, 66], kl: [37, 81], kr: [63, 81], fl: [32, 103], fr: [68, 103] },
  dive: { h: [28, 43], n: [35, 47], sl: [33, 41], sr: [38, 53], el: [24, 33], er: [29, 47], hl: [17, 25], hr: [19, 37], p: [60, 61], hipL: [57, 58], hipR: [62, 65], kl: [74, 67], kr: [72, 78], fl: [88, 75], fr: [86, 89], ball: [14, 18], motion: true },
};

const POSE_BY_POS: Record<Position, string[]> = {
  GK: ['keeper', 'dive', 'keeper'],
  DEF: ['slide', 'block', 'pass'],
  MID: ['pass', 'sprint', 'celebrate'],
  ATT: ['strike', 'sprint', 'celebrate'],
};

const lerp = (a: J, b: J, t: number): J => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const seg = (a: J, b: J, color: string, w: number) =>
  `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
/** A limb segment drawn with an ink outline pass, for a sticker-like look. */
const limb = (a: J, b: J, color: string, w: number) => seg(a, b, INK, w + 2.6) + seg(a, b, color, w);

let uid = 0;

export interface Kit { shirt: string; trim: string; shorts: string }

export function playerArt(p: Player, kit: Kit): string {
  const h = hashString(p.id + p.name);
  const poses = POSE_BY_POS[p.pos];
  const pose = POSES[poses[h % poses.length]];
  const mirror = ((h >>> 3) & 1) === 1;
  const build = 0.9 + ((h >>> 5) % 4) * 0.08; // limb thickness
  const skin = SKINS[p.look.skin % SKINS.length];
  const hair = HAIRS[p.look.hairColor % HAIRS.length];
  const boot = BOOTS[(h >>> 7) % BOOTS.length];
  const isGK = p.pos === 'GK';
  const gk = GK_KITS[(h >>> 9) % GK_KITS.length];
  const shirt = isGK ? gk[0] : kit.shirt;
  const trim = isGK ? gk[1] : kit.trim;
  const shorts = isGK ? INK : kit.shorts;
  const sock = isGK ? gk[0] : kit.trim;
  const pattern = isGK ? 0 : (h >>> 11) % 4; // 0 plain, 1 stripe, 2 sash, 3 hoops
  const band = ((h >>> 13) % 5) === 0;
  const id = `pa${uid++}`;

  const hipL = pose.hipL ?? [pose.p[0] - 5.5, pose.p[1]];
  const hipR = pose.hipR ?? [pose.p[0] + 5.5, pose.p[1]];
  const W = (n: number) => +(n * build).toFixed(2);
  const fwd = pose.fr[0] >= pose.fl[0] ? 1 : -1;

  const leg = (hip: J, knee: J, foot: J, shade = false) => {
    const sk = shade ? shadeHex(skin, -14) : skin;
    const so = shade ? shadeHex(sock, -18) : sock;
    const b = shade ? shadeHex(boot, -18) : boot;
    const toe: J = [foot[0] + 4.2 * fwd, foot[1] + 0.6];
    return limb(hip, knee, sk, W(7.4)) + limb(knee, foot, sk, W(6.2)) +
      seg(lerp(knee, foot, 0.3), foot, so, W(6.6)) + limb(foot, toe, b, 4.6);
  };
  const arm = (sh: J, el: J, hand: J, shade = false) => {
    const sk = shade ? shadeHex(skin, -14) : skin;
    const sl = shade ? shadeHex(shirt, -16) : shirt;
    const glove = isGK ? (shade ? shadeHex(trim, -10) : trim) : sk;
    return limb(sh, el, sk, W(5.4)) + limb(el, hand, sk, W(5)) +
      seg(sh, lerp(sh, el, 0.6), sl, W(7.4)) +
      `<circle cx="${hand[0]}" cy="${hand[1]}" r="${isGK ? 3.9 : 2.9}" fill="${glove}" stroke="${INK}" stroke-width="1.3"/>`;
  };

  const torsoPts = [pose.sl, pose.sr, [hipR[0] + 1, hipR[1]], [hipL[0] - 1, hipL[1]]] as J[];
  const poly = torsoPts.map((q) => q.join(',')).join(' ');
  const midTop = lerp(pose.sl, pose.sr, 0.5);
  const midBot = lerp(hipL, hipR, 0.5);
  let pat = '';
  if (pattern === 1) pat = seg(midTop, midBot, trim, 4.2);
  else if (pattern === 2) pat = seg(pose.sl, hipR, trim, 4.6);
  else if (pattern === 3) pat = seg(lerp(pose.sl, hipL, 0.45), lerp(pose.sr, hipR, 0.45), trim, 4.4) + seg(lerp(pose.sl, hipL, 0.85), lerp(pose.sr, hipR, 0.85), trim, 3.4);

  const [hx, hy] = pose.h;
  const face = fwd;
  const hairStyle = p.look.hair % 6;
  let hairBack = '';
  let hairFront = '';
  switch (hairStyle) {
    case 0: hairFront = `<path d="M${hx - 7.6} ${hy - 0.5} a7.6 7.6 0 0 1 15.2 0 q-3 -3.4 -7.6 -3.4 q-4.6 0 -7.6 3.4z" fill="${hair}"/>`; break;
    case 1: hairFront = `<path d="M${hx - 7.4} ${hy - 1.5} a7.4 7.4 0 0 1 14.8 0 q-7.4 -2.6 -14.8 0z" fill="${hair}" opacity="0.85"/>`; break;
    case 2: hairBack = `<circle cx="${hx - face * 1.2}" cy="${hy - 2.6}" r="10.4" fill="${hair}" stroke="${INK}" stroke-width="1.3"/>`; break;
    case 3: hairFront = `<path d="M${hx - 2} ${hy - 12.5} h4 l-0.6 6 h-2.8z" fill="${hair}" stroke="${INK}" stroke-width="1"/>`; break;
    case 4: hairBack = `<path d="M${hx - face * 4} ${hy - 4} q${-face * 11} 3 ${-face * 9} 13" stroke="${hair}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`;
      hairFront = `<path d="M${hx - 7.6} ${hy - 0.5} a7.6 7.6 0 0 1 15.2 0 q-7.6 -4 -15.2 0z" fill="${hair}"/>`; break;
    default: break;
  }
  const head = `${hairBack}
    ${limb(pose.n, [hx, hy + 4], skin, 4.6)}
    <circle cx="${hx}" cy="${hy}" r="7.6" fill="${skin}" stroke="${INK}" stroke-width="1.6"/>
    ${hairFront}
    ${band ? `<path d="M${hx - 7.4} ${hy - 2.4} q7.4 -2.6 14.8 0" stroke="#FFFFFF" stroke-width="2.2" fill="none"/>` : ''}
    <circle cx="${hx + face * 4}" cy="${hy + 0.6}" r="1.05" fill="${INK}"/>
    <path d="M${hx + face * 2.2} ${hy + 4} q${face * 1.6} 0.9 ${face * 3} 0" stroke="${INK}" stroke-width="0.9" fill="none" stroke-linecap="round"/>`;

  const ball = pose.ball ? `<g transform="translate(${pose.ball[0]} ${pose.ball[1]})">
      <circle r="5.4" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>
      <path d="M0 -2.4 l2.3 1.7 -0.9 2.7 h-2.8 l-0.9 -2.7z" fill="${INK}"/></g>` : '';
  const motion = pose.motion ? `<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity="0.35">
      ${seg([pose.p[0] - fwd * 26, pose.p[1] - 6], [pose.p[0] - fwd * 38, pose.p[1] - 6], INK, 1.6)}
      ${seg([pose.p[0] - fwd * 22, pose.p[1] + 4], [pose.p[0] - fwd * 40, pose.p[1] + 4], INK, 1.6)}
      ${seg([pose.h[0] - fwd * 18, pose.h[1] + 2], [pose.h[0] - fwd * 28, pose.h[1] + 2], INK, 1.6)}</g>` : '';

  const body = `
    <ellipse cx="${(pose.fl[0] + pose.fr[0]) / 2}" cy="110" rx="26" ry="3.6" fill="${INK}" opacity="0.13"/>
    ${motion}
    ${arm(pose.sl, pose.el, pose.hl, true)}
    ${leg(hipL, pose.kl, pose.fl, true)}
    ${limb(hipL, lerp(hipL, pose.kl, 0.42), shadeHex(shorts, -12), W(9.4))}
    ${leg(hipR, pose.kr, pose.fr)}
    ${limb(hipR, lerp(hipR, pose.kr, 0.42), shorts, W(9.4))}
    <clipPath id="${id}"><polygon points="${poly}"/></clipPath>
    <polygon points="${poly}" fill="${shirt}" stroke="${INK}" stroke-width="${W(7.6) + 2.6}" stroke-linejoin="round"/>
    <polygon points="${poly}" fill="${shirt}" stroke="${shirt}" stroke-width="${W(7.6)}" stroke-linejoin="round"/>
    <g clip-path="url(#${id})">${pat}</g>
    ${seg(lerp(pose.sl, pose.n, 0.4), lerp(pose.sr, pose.n, 0.4), trim, 2)}
    ${arm(pose.sr, pose.er, pose.hr)}
    ${head}
    ${ball}`;
  return `<svg viewBox="0 0 100 115" xmlns="http://www.w3.org/2000/svg" class="art">
    <g ${mirror ? 'transform="translate(100 0) scale(-1 1)"' : ''}>${body}</g></svg>`;
}

/** Head-and-shoulders crop of the same illustration, for compact lists. */
export function playerHead(p: Player, kit: Kit): string {
  const svg = playerArt(p, kit);
  const h = hashString(p.id + p.name);
  const pose = POSES[POSE_BY_POS[p.pos][h % POSE_BY_POS[p.pos].length]];
  const mirror = ((h >>> 3) & 1) === 1;
  const cx = mirror ? 100 - pose.h[0] : pose.h[0];
  return svg.replace('viewBox="0 0 100 115"', `viewBox="${cx - 15} ${pose.h[1] - 15} 30 30"`);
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

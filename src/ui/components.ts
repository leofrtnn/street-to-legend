import { talentOf, type TalentId } from '../core/talents';
import type { Player, Rarity, StatKey } from '../core/types';
import { STAT_KEYS } from '../core/types';
import { POSITION_LABEL, RARITY_INFO, STAT_SHORT, playerOverall } from '../data/players';
import { getState } from '../core/state';
import { crestSvg, hexOf, playerArt, playerHead, type Kit } from './art';
import { sfx } from '../game/sound';

// ---------------- Text helpers ----------------
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function fmt(n: number): string {
  if (n >= 100000) return Math.round(n / 1000) + 'k';
  if (n >= 10000) return (n / 1000).toFixed(1).replace('.', ',') + 'k';
  return n.toLocaleString('fr-FR');
}

export function lastName(name: string): string {
  const parts = name.split(' ');
  if (parts.length > 1 && /^(Júnior|Jr\.?)$/.test(parts[parts.length - 1])) return name;
  if (name === 'Son Heung-min') return 'Son';
  if (name === 'Kim Min-jae') return 'Kim';
  return parts.length > 1 ? parts.slice(1).join(' ') : name;
}
export function firstName(name: string): string {
  return name.split(' ')[0];
}

// ---------------- Icons ----------------
const I = (d: string, fill = false) =>
  `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICON = {
  home: I('<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
  team: I('<path d="M8 3.5l4 2 4-2 4.5 3-2 4-2.5-1V20h-8V9.5l-2.5 1-2-4z"/>'),
  cards: I('<rect x="3.5" y="5.5" width="11" height="15" rx="2.5" transform="rotate(-8 9 13)"/><rect x="9.5" y="3.5" width="11" height="15" rx="2.5"/>'),
  path: I('<path d="M5 21V4"/><path d="M5 4h11l-2 3.5 2 3.5H5"/>'),
  gear: I('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  play: I('<path d="M7.5 4.5l12 7.5-12 7.5z"/>', true),
  bolt: I('<path d="M13.5 2L4.5 14h7l-1 8 9-12h-7z"/>', true),
  swap: I('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  lock: I('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  trophy: I('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11"/><path d="M12 13v4M8.5 20.5h7M10 17h4"/>'),
  gift: I('<rect x="4" y="10" width="16" height="10.5" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13.5"/><path d="M12 7C10 3 6.5 3.5 7 6c.3 1 2.5 1 5 1zM12 7c2-4 5.5-3.5 5-1-.3 1-2.5 1-5 1z"/>'),
  ball: I('<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" fill="currentColor"/>'),
  target: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>'),
  arrow: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  shield: I('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
};

const STAR_PATH = 'M12 2.5l2.9 6 6.6.7-5 4.5 1.4 6.5L12 16.9 6.1 20.2l1.4-6.5-5-4.5 6.6-.7z';
export function starSvg(on: boolean, delay = 0): string {
  return `<svg viewBox="0 0 24 24" style="animation-delay:${delay}s"><path d="${STAR_PATH}" fill="${on ? '#FFC93C' : '#E3DCCB'}" stroke="${on ? '#B98600' : '#CFC6B1'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
export function stars(n: number, max = 3): string {
  return `<span class="stars">${Array.from({ length: max }, (_, i) => starSvg(i < n)).join('')}</span>`;
}

export function coin(sm = false): string {
  return `<svg class="coin${sm ? ' sm' : ''}" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.5" fill="#FFC93C" stroke="#10291F" stroke-width="2"/><circle cx="13" cy="13" r="7" fill="none" stroke="#B98600" stroke-width="2"/><path d="M13 9.2v7.6" stroke="#B98600" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}
export function coins(n: number): string {
  return `${coin(true)}<span>${fmt(n)}</span>`;
}

/** Circular progress ring with a centred label. */
export function ring(ratio: number, label: string, color = '#2F9E44'): string {
  const r = 22, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, ratio));
  return `<svg class="ring" viewBox="0 0 52 52"><circle cx="26" cy="26" r="${r}" fill="none" stroke="#EDE6D6" stroke-width="6"/>
    <circle cx="26" cy="26" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}" transform="rotate(-90 26 26)" style="transition:stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)"/>
    <text x="26" y="31" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="800" font-size="15" fill="#10291F">${label}</text></svg>`;
}

// ---------------- Club ----------------
export function clubKit(): Kit {
  const s = getState();
  return kitFrom(s.club.color, s.club.color2);
}
export function kitFrom(c1: number, c2: number): Kit {
  const shirt = hexOf(c1);
  const trim = hexOf(c2);
  return { shirt, trim, shorts: c1 === 0xffffff || c1 > 0xdddddd ? trim : '#10291F' };
}
export function crest(name: string, c1: number, c2: number): string {
  return `<div class="crest">${crestSvg(name, c1, c2)}</div>`;
}
export function myCrest(): string {
  const s = getState();
  return crest(s.club.name, s.club.color, s.club.color2);
}

// ---------------- Cards ----------------
const GEMS: Record<Rarity, string> = {
  common: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.5" fill="#E9E0CB" stroke="#10291F" stroke-width="2"/></svg>',
  rare: '<svg viewBox="0 0 20 20"><path d="M10 3l6 7-6 7-6-7z" fill="#9ED8F5" stroke="#10291F" stroke-width="2" stroke-linejoin="round"/></svg>',
  epic: `<svg viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="#FF8463" stroke="#10291F" stroke-width="2" stroke-linejoin="round"/></svg>`,
  legendary: '<svg viewBox="0 0 20 20"><path d="M3 15l1-9 4 4 2-5 2 5 4-4 1 9z" fill="#FFCB3D" stroke="#10291F" stroke-width="2" stroke-linejoin="round"/></svg>',
};
export const RARITY_BG: Record<Rarity, string> = { common: '#E9E0CB', rare: '#9ED8F5', epic: '#FF8463', legendary: '#FFCB3D' };

export interface CardOpts {
  size?: 'sm' | 'md' | 'lg';
  stats?: boolean;
  tp?: boolean;
  tag?: string;
  attrs?: string;
  button?: boolean;
  kit?: Kit;
}

/** The collectible player card — the main visual object of the game. */
const TI: Record<TalentId, string> = {
  finisher: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5l3.3 2.4-1.3 3.9h-4l-1.3-3.9z" fill="currentColor" stroke="none"/>',
  rocket: '<path d="M13 3L5 14h6l-1 7 8-11h-6z" fill="currentColor"/>',
  maestro: '<path d="M4 17c3-9 11-11 16-9"/><path d="M15 4l5 4-5 4"/>',
  engine: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" fill="currentColor"/>',
  wall: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 9.7h17M3.5 14.3h17M9 5v4.7M15 5v4.7M12 9.7v4.6M7 14.3V19M17 14.3V19"/>',
  cat: '<path d="M7 20v-7.5a1.6 1.6 0 0 1 3.2 0V11V5.6a1.6 1.6 0 0 1 3.2 0V11V6.6a1.6 1.6 0 0 1 3.2 0V12V9a1.6 1.6 0 0 1 3.2 0v5c0 3.5-2.4 6-6 6z" fill="currentColor"/>',
  captain: '<path d="M16.5 8.2A5.5 5.5 0 1 0 16.5 15.8" stroke-width="3"/>',
};
export function talentIcon(id: TalentId): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${TI[id]}</svg>`;
}
export function talentChip(p: Player): string {
  const t = talentOf(p);
  if (!t) return '';
  return `<span class="tal-chip" style="--tc:${t.color}"><i>${talentIcon(t.id)}</i>${esc(t.name)}</span>`;
}

export function card(p: Player, o: CardOpts = {}): string {
  const tal = talentOf(p);
  const size = o.size ?? 'md';
  const tagName = o.button ? 'button' : 'div';
  const showStats = o.stats ?? size === 'lg';
  return `<${tagName} class="pc ${size} r-${p.rarity}" ${o.attrs ?? ''}>
    <div class="in">
      <div class="pat"></div>
      <div class="bignum">${p.number}</div>
      <div class="ovr"><b>${playerOverall(p)}</b><span>${p.pos}</span></div>
      <div class="gem">${GEMS[p.rarity]}</div>
      ${tal ? `<div class="tal" style="--tc:${tal.color}" title="${esc(tal.name)}">${talentIcon(tal.id)}</div>` : ''}
      <div class="art-wrap">${playerArt(p, o.kit ?? clubKit())}</div>
      <div class="band">
        <div class="nm">${esc(lastName(p.name))}</div>
        ${size !== 'sm' ? `<div class="sub"><span>${p.nation ? esc(p.nation) : esc(firstName(p.name))}</span><span>Niv ${p.level}</span></div>` : ''}
        ${showStats ? `<div class="stats">${STAT_KEYS.map((k) => `<div><b>${p.stats[k]}</b><small>${STAT_SHORT[k]}</small></div>`).join('')}</div>` : ''}
      </div>
    </div>
    ${o.tp && p.trainPoints > 0 ? `<span class="tp">+${p.trainPoints}</span>` : ''}
    ${o.tag ? `<span class="tag">${o.tag}</span>` : ''}
  </${tagName}>`;
}

export function head(p: Player, kit?: Kit): string {
  return `<div class="head" style="--bg:${RARITY_BG[p.rarity]}">${playerHead(p, kit ?? clubKit())}</div>`;
}

export function listRow(p: Player, right = '', attrs = ''): string {
  return `<button class="lrow" ${attrs}>
    ${head(p)}
    <div class="grow"><div class="lt">${esc(p.name)}</div><div class="ls">${RARITY_INFO[p.rarity].label} · ${POSITION_LABEL[p.pos]} · Niv ${p.level}</div></div>
    ${right}
    <div class="lo">${playerOverall(p)}</div>
  </button>`;
}

export const STAT_COLOR: Record<StatKey, string> = {
  speed: '#1C7FB8', shot: '#FF6B4A', pass: '#2F9E44', defense: '#0E3B2E', stamina: '#E0A500',
};

// ---------------- Feedback ----------------
export function haptic(ms = 8): void {
  try {
    if (getState().settings.vibration && navigator.vibrate) navigator.vibrate(ms);
  } catch { /* no state yet */ }
}

let toastRoot: HTMLElement | null = null;
export function toast(msg: string, kind: 'good' | 'bad' | '' = ''): void {
  if (!toastRoot) {
    toastRoot = document.createElement('div');
    toastRoot.className = 'toasts';
    document.body.appendChild(toastRoot);
  }
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = msg;
  toastRoot.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2300);
  setTimeout(() => t.remove(), 2650);
}

/** Bottom sheet (or centred dialog) with animated open/close. */
export function sheet(html: string, opts: { center?: boolean; onClose?: () => void; dismissable?: boolean } = {}): { el: HTMLElement; close: () => void } {
  const wrap = document.createElement('div');
  wrap.className = `sheet-wrap${opts.center ? ' center' : ''}`;
  wrap.innerHTML = `<div class="sheet">${opts.center ? '' : '<div class="grab"></div>'}${html}</div>`;
  document.body.appendChild(wrap);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.classList.add('closing');
    setTimeout(() => wrap.remove(), 220);
    opts.onClose?.();
  };
  if (opts.dismissable !== false) wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  return { el: wrap.querySelector('.sheet') as HTMLElement, close };
}

export function confirmDialog(title: string, text: string, okLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    let ok = false;
    const m = sheet(`<h2 class="t-title">${title}</h2><p class="t-body">${text}</p>
      <div class="row mt24"><button class="btn grow" data-close>Annuler</button><button class="btn coral grow" data-ok>${okLabel}</button></div>`,
    { center: true, onClose: () => resolve(ok) });
    m.el.querySelector('[data-ok]')!.addEventListener('click', () => { ok = true; m.close(); });
  });
}

/** Animated number change (used for coins, scores, totals). */
export function countUp(el: HTMLElement, from: number, to: number, dur = 700, format = fmt): void {
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = format(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Lightweight canvas confetti burst. */
export function confetti(count = 90, originY = 0.35): void {
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) { cv.remove(); return; }
  ctx.scale(dpr, dpr);
  const colors = ['#2F9E44', '#FF6B4A', '#FFC93C', '#8FD3F4', '#FFFFFF', '#0E3B2E'];
  const parts = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 60,
    y: innerHeight * originY,
    vx: (Math.random() - 0.5) * 13,
    vy: -Math.random() * 13 - 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  const frame = (t: number) => {
    const el = t - t0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.max(0, 1 - el / 2400);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
      ctx.restore();
    }
    if (el < 2400) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/** Coins burst out of an element and fly to the coin counter in the top bar. */
export function flyCoins(from: Element | null, count = 10): void {
  const target = document.querySelector('[data-h="coins"]');
  if (!from || !target || !('animate' in HTMLElement.prototype)) return;
  const fr = from.getBoundingClientRect();
  const tr = target.getBoundingClientRect();
  const x0 = fr.left + fr.width / 2, y0 = fr.top + fr.height / 2;
  const x1 = tr.left + 18, y1 = tr.top + tr.height / 2;
  for (let i = 0; i < count; i++) {
    const d = document.createElement('div');
    d.className = 'fly-coin';
    d.innerHTML = coin();
    d.style.left = `${x0 - 13}px`;
    d.style.top = `${y0 - 13}px`;
    document.body.appendChild(d);
    const a = Math.random() * Math.PI * 2;
    const r = 30 + Math.random() * 50;
    const jx = Math.cos(a) * r, jy = Math.sin(a) * r - 20;
    const anim = d.animate([
      { transform: 'translate(0,0) scale(0.4)', opacity: 0 },
      { transform: `translate(${jx}px,${jy}px) scale(1.15)`, opacity: 1, offset: 0.32 },
      { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(0.7)`, opacity: 1 },
    ], { duration: 760 + i * 25, delay: i * 38, easing: 'cubic-bezier(.55,0,.75,.35)', fill: 'both' });
    anim.onfinish = () => {
      d.remove();
      target.classList.remove('pop');
      void (target as HTMLElement).offsetWidth;
      target.classList.add('pop');
      if (i % 3 === 0) sfx.coin();
    };
  }
}

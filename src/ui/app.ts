import { getState, subscribe, update, resetSave } from '../core/state';
import { claimableCount, clubLevelInfo } from '../core/progression';
import { roadReady } from '../core/league';
import { ICON, coin, countUp, esc, fmt, haptic, myCrest, sheet, toast, confirmDialog } from './components';
import { sfx, setSoundEnabled } from '../game/sound';

export type Route =
  | { name: 'home' }
  | { name: 'team' }
  | { name: 'player'; id: string }
  | { name: 'training'; id?: string }
  | { name: 'collection'; tab?: 'cards' | 'album' | 'market' | 'packs' }
  | { name: 'progress'; tab?: 'path' | 'league' | 'goals' | 'rank'; focus?: string }
  | { name: 'onboarding' };

export interface ScreenCtx {
  root: HTMLElement;
  go: (r: Route) => void;
  back: () => void;
  refresh: () => void;
}

type ScreenFn = (ctx: ScreenCtx, route: Route) => void;
const screens: Record<string, ScreenFn> = {};
export function registerScreen(name: Route['name'], fn: ScreenFn): void {
  screens[name] = fn;
}

const TAB_OF: Record<Route['name'], string> = {
  home: 'home', team: 'team', player: 'team', training: 'team', collection: 'collection', progress: 'progress', onboarding: '',
};
const TABS: [string, string, string][] = [
  ['home', 'Accueil', ICON.home],
  ['team', 'Équipe', ICON.team],
  ['collection', 'Collection', ICON.cards],
  ['progress', 'Progression', ICON.path],
];

let current: Route = { name: 'home' };
const history: Route[] = [];
let appEl: HTMLElement;
const scrollMemo: Record<string, number> = {};
let shownCoins = -1;

export function initApp(el: HTMLElement): void {
  appEl = el;
  subscribe(() => updateHeader());
  // Visual + tactile feedback on every button press.
  document.addEventListener('pointerdown', (e) => {
    const b = (e.target as HTMLElement).closest('.btn, .tab, .pc, .lrow, .icon-btn');
    if (b) haptic(6);
  }, { passive: true });
}

export function go(r: Route, push = true): void {
  const prevEl = appEl.querySelector('.scr') as HTMLElement | null;
  if (prevEl) scrollMemo[current.name] = prevEl.scrollTop;
  const sameTab = TAB_OF[r.name] === TAB_OF[current.name];
  if (push && current.name !== 'onboarding') history.push(current);
  if (history.length > 30) history.shift();
  current = r;
  render(push && sameTab ? 'push' : 'tab');
}

export function goTab(r: Route): void {
  history.length = 0;
  go(r, false);
}

export function back(): void {
  current = history.pop() ?? { name: 'home' };
  render('pop', true);
}

export function refresh(): void {
  const prev = appEl.querySelector('.scr') as HTMLElement | null;
  render('none', false, prev?.scrollTop ?? 0);
}

function render(anim: 'push' | 'pop' | 'tab' | 'none', restore = false, keepTop?: number): void {
  const r = current;
  const chrome = r.name !== 'onboarding';
  const cls = anim === 'none' ? '' : `enter-${anim}`;
  appEl.innerHTML = `<div class="shell">
    ${chrome ? header() : ''}
    <div class="scr ${cls} ${chrome ? '' : 'bare'}"></div>
    ${chrome ? nav(TAB_OF[r.name]) : ''}
  </div>`;
  const root = appEl.querySelector('.scr') as HTMLElement;
  screens[r.name]?.({ root, go, back, refresh }, r);
  if (keepTop !== undefined) root.scrollTop = keepTop;
  else if (restore) root.scrollTop = scrollMemo[r.name] ?? 0;
  if (chrome) bindChrome();
}

function header(): string {
  const s = getState();
  const lvl = clubLevelInfo();
  shownCoins = s.coins;
  return `<header class="topbar">
    ${myCrest()}
    <div class="grow">
      <div class="club-name">${esc(s.club.name)}</div>
      <div class="club-lvl"><span data-h="lvl">Niveau ${lvl.level}</span><div class="bar"><i data-h="lvlbar" style="width:${(lvl.cur / lvl.need) * 100}%"></i></div></div>
    </div>
    <div class="coins" data-h="coins">${coin()}<span>${fmt(s.coins)}</span></div>
    <button class="icon-btn" data-settings aria-label="Réglages">${ICON.gear}</button>
  </header>`;
}

function updateHeader(): void {
  if (!appEl) return;
  const s = getState();
  const el = appEl.querySelector('[data-h="coins"]') as HTMLElement | null;
  if (el && s.coins !== shownCoins) {
    const span = el.querySelector('span') as HTMLElement;
    countUp(span, shownCoins, s.coins, 650);
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    shownCoins = s.coins;
  }
  const lvl = clubLevelInfo();
  const l = appEl.querySelector('[data-h="lvl"]');
  if (l) l.textContent = `Niveau ${lvl.level}`;
  const lb = appEl.querySelector('[data-h="lvlbar"]') as HTMLElement | null;
  if (lb) lb.style.width = `${(lvl.cur / lvl.need) * 100}%`;
  const dot = appEl.querySelector('[data-h="dot"]') as HTMLElement | null;
  const n = claimableCount() + roadReady().length;
  if (dot) { dot.textContent = String(n); dot.style.display = n > 0 ? '' : 'none'; }
}

function nav(active: string): string {
  const n = claimableCount() + roadReady().length;
  return `<nav class="nav">${TABS.map(([id, label, icon]) => `<button class="tab ${active === id ? 'on' : ''}" data-tab="${id}">
      ${icon}<span>${label}</span>
      ${id === 'progress' ? `<span class="dot" data-h="dot" style="${n > 0 ? '' : 'display:none'}">${n}</span>` : ''}
    </button>`).join('')}</nav>`;
}

function bindChrome(): void {
  appEl.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      sfx.click();
      goTab({ name: b.dataset.tab } as Route);
    }),
  );
  appEl.querySelector('[data-settings]')?.addEventListener('click', openSettings);
}

function openSettings(): void {
  sfx.click();
  const s = getState();
  const row = (k: 'sound' | 'vibration' | 'manualPlay', label: string) =>
    `<div class="row" style="justify-content:space-between;padding:14px 0;border-bottom:2px solid var(--line)"><b style="font-size:17px">${label}</b><button class="switch ${s.settings[k] ? 'on' : ''}" data-set="${k}" aria-label="${label}"></button></div>`;
  const m = sheet(`<h2 class="t-title">Réglages</h2>
    <div class="panel" style="padding:0 16px">${row('sound', 'Sons')}${row('vibration', 'Vibrations')}${row('manualPlay', 'Jouer les matchs moi-même')}</div>
    <p class="t-small mt12">La progression est sauvegardée automatiquement sur cet appareil après chaque action.</p>
    <button class="btn block mt16" data-reset style="color:var(--coral-d)">Recommencer une partie</button>
    <button class="btn grass block mt12" data-close>Fermer</button>`);
  m.el.querySelectorAll<HTMLElement>('[data-set]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = b.dataset.set as 'sound' | 'vibration' | 'manualPlay';
      update((st) => { st.settings[k] = !st.settings[k]; });
      b.classList.toggle('on', getState().settings[k]);
      if (k === 'sound') setSoundEnabled(getState().settings.sound);
    }),
  );
  m.el.querySelector('[data-reset]')!.addEventListener('click', async () => {
    m.close();
    const ok = await confirmDialog('Tout effacer ?', 'Ton club, tes cartes et ta progression seront définitivement supprimés.', 'Effacer');
    if (ok) {
      resetSave();
      history.length = 0;
      go({ name: 'onboarding' }, false);
      toast('Nouvelle partie');
    }
  });
}

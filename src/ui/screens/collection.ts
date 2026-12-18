import { registerScreen, type ScreenCtx } from '../app';
import { ICON, card, coin, coins, confetti, esc, sheet, toast, flyCoins } from '../components';
import { packSvg } from '../art';
import { getState } from '../../core/state';
import type { Player, Rarity } from '../../core/types';
import {
  PACKS, currentStageIndex, recruit, MAX_SQUAD, ensureMarket, marketPrice, marketRefreshCost, refreshMarketPaid,
  buyFromMarket, MARKET_REFRESH_MS, teamRating, ALBUM_STEPS, ALBUM_REWARDS, claimMission,
} from '../../core/progression';
import { REAL_PLAYERS, makeReal } from '../../data/realPlayers';
import { createPlayer, hashString, mulberry32 } from '../../data/players';
import { NATION_NAME } from '../../core/chemistry';
import { ring } from '../components';
import { RARITY_INFO, RARITY_ORDER, POSITION_LABEL, playerOverall } from '../../data/players';
import { STAGES } from '../../data/world';
import { sfx } from '../../game/sound';

let tab: 'cards' | 'album' | 'market' | 'packs' = 'cards';
let albumFilter: Rarity = 'legendary';
let filter: Rarity | 'all' = 'all';
let timer = 0;

const RC: Record<Rarity, string> = { common: '#E9E0CB', rare: '#9ED8F5', epic: '#FF8463', legendary: '#FFCB3D' };

function fmtTime(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

registerScreen('collection', (ctx, route) => {
  if (route.name === 'collection' && route.tab) tab = route.tab;
  clearInterval(timer);
  ensureMarket();
  const s = getState();
  ctx.root.innerHTML = `
    <div class="row" style="justify-content:space-between;align-items:flex-end"><h1 class="t-title">Collection</h1><span class="t-label" style="margin-bottom:16px">${s.squad.length}/${MAX_SQUAD} cartes</span></div>
    <div class="seg">
      <button class="${tab === 'cards' ? 'on' : ''}" data-t="cards">Cartes</button>
      <button class="${tab === 'album' ? 'on' : ''}" data-t="album">Album</button>
      <button class="${tab === 'market' ? 'on' : ''}" data-t="market">Mercato</button>
      <button class="${tab === 'packs' ? 'on' : ''}" data-t="packs">Packs</button>
    </div>
    <div data-body></div>`;
  const body = ctx.root.querySelector('[data-body]') as HTMLElement;
  if (tab === 'cards') cardsTab(body, ctx);
  else if (tab === 'album') albumTab(body, ctx);
  else if (tab === 'market') marketTab(body, ctx);
  else packsTab(body, ctx);
  ctx.root.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.t as typeof tab;
    sfx.click();
    ctx.refresh();
  }));
});

function cardsTab(el: HTMLElement, ctx: ScreenCtx): void {
  const s = getState();
  const counts = RARITY_ORDER.map((r) => s.squad.filter((p) => p.rarity === r).length);
  const list = s.squad.filter((p) => filter === 'all' || p.rarity === filter).sort((a, b) => playerOverall(b) - playerOverall(a));
  el.innerHTML = `
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:16px">
      <button class="chip ${filter === 'all' ? 'ink' : ''}" data-f="all">Toutes · ${s.squad.length}</button>
      ${RARITY_ORDER.map((r, i) => `<button class="chip ${filter === r ? 'ink' : ''}" data-f="${r}"><span class="rarity-dot" style="background:${RC[r]}"></span>${RARITY_INFO[r].label} · ${counts[i]}</button>`).join('')}
    </div>
    ${list.length ? `<div class="cards-grid stagger">${list.map((p) => card(p, { button: true, tp: true, attrs: `data-p="${p.id}"`, tag: s.lineup.includes(p.id) ? '<span class="chip grass" style="height:24px;font-size:13px">Titulaire</span>' : '' })).join('')}</div>`
    : `<div class="empty">Aucune carte ${RARITY_INFO[filter as Rarity]?.label.toLowerCase() ?? ''} pour l'instant.<br><button class="btn grass sm mt12" data-go-packs>Ouvrir un pack</button></div>`}`;
  el.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f as typeof filter; ctx.refresh(); }));
  el.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.addEventListener('click', () => ctx.go({ name: 'player', id: b.dataset.p! })));
  el.querySelector('[data-go-packs]')?.addEventListener('click', () => { tab = 'packs'; ctx.refresh(); });
}

function marketTab(el: HTMLElement, ctx: ScreenCtx): void {
  const s = getState();
  const rating = teamRating();
  const left = MARKET_REFRESH_MS - (Date.now() - s.market.refreshedAt);
  el.innerHTML = `
    <div class="panel row" style="margin-bottom:14px">
      <div class="grow"><div class="t-h2">Nouveaux joueurs</div><div class="t-small">dans <b data-timer>${fmtTime(left)}</b></div></div>
      <button class="btn sm ${s.coins >= marketRefreshCost() ? 'sky' : 'off'}" data-refresh>${ICON.swap} ${coin(true)} ${marketRefreshCost()}</button>
    </div>
    <div class="stagger">
    ${s.market.players.map((p) => {
      const price = marketPrice(p);
      const ovr = playerOverall(p);
      return `<div class="offer">
        ${card(p)}
        <div class="grow">
          <div class="t-h2">${esc(p.name)}</div>
          <div class="t-small mt8">${POSITION_LABEL[p.pos]} · plafond ${RARITY_INFO[p.rarity].cap}</div>
          <div class="mt8">${ovr > rating ? `<span class="chip grass">+${ovr - rating} sur ton équipe</span>` : '<span class="chip">À faire progresser</span>'}</div>
          <button class="btn sm block mt12 ${s.coins >= price ? 'sun' : 'off'}" data-buy="${p.id}">Recruter · ${coin(true)} ${price}</button>
        </div>
      </div>`;
    }).join('') || '<div class="empty">Tout le marché a été recruté. Reviens plus tard.</div>'}
    </div>`;
  const t = el.querySelector('[data-timer]') as HTMLElement;
  timer = window.setInterval(() => {
    if (!document.body.contains(t)) { clearInterval(timer); return; }
    const l = MARKET_REFRESH_MS - (Date.now() - getState().market.refreshedAt);
    if (l <= 0) { clearInterval(timer); ctx.refresh(); return; }
    t.textContent = fmtTime(l);
  }, 1000);
  el.querySelector('[data-refresh]')?.addEventListener('click', () => {
    const err = refreshMarketPaid();
    if (err) { sfx.error(); toast(err, 'bad'); return; }
    sfx.coin();
    ctx.refresh();
  });
  el.querySelectorAll<HTMLElement>('[data-buy]').forEach((b) => b.addEventListener('click', () => {
    const res = buyFromMarket(b.dataset.buy!);
    if (typeof res === 'string') { sfx.error(); toast(res, 'bad'); return; }
    reveal(res, '#FFC93C', ctx, true);
  }));
}

function packsTab(el: HTMLElement, ctx: ScreenCtx): void {
  const s = getState();
  const stage = currentStageIndex();
  el.innerHTML = `<div class="stagger">${PACKS.map((p, i) => {
    const locked = stage < p.stageReq;
    return `<div class="pack ${locked ? 'locked' : ''}">
      <div class="pack-art">${packSvg(p.color, p.name.split(' ')[0].toUpperCase(), i)}</div>
      <div class="grow">
        <div class="t-h2">${p.name}</div>
        <div class="t-small mt8">${p.desc}</div>
        <div class="odds">${RARITY_ORDER.filter((r) => p.odds[r] > 0).map((r) => `<span class="chip"><span class="rarity-dot" style="background:${RC[r]}"></span>${p.odds[r]}%</span>`).join('')}</div>
        ${locked ? `<button class="btn sm block off">${ICON.lock} ${STAGES[p.stageReq].name}</button>`
          : `<button class="btn sm block ${s.coins >= p.cost ? 'coral' : 'off'}" data-pack="${p.id}">Ouvrir · ${coin(true)} ${p.cost}</button>`}
      </div>
    </div>`;
  }).join('')}</div>
  <p class="t-small center mt12">Plafond des statistiques : Commun 60 · Rare 76 · Épique 90 · Légendaire 99</p>`;
  el.querySelectorAll<HTMLElement>('[data-pack]').forEach((b) => b.addEventListener('click', () => {
    const res = recruit(b.dataset.pack!);
    if (typeof res === 'string') { sfx.error(); toast(res, 'bad'); return; }
    const i = PACKS.findIndex((p) => p.id === b.dataset.pack);
    openPack(res, PACKS[i].color, i, ctx);
  }));
}

/** Pack opening: shake, burst, then the card flips in front of rotating rays. */
export function openPack(p: Player, color: string, tier: number, ctx: ScreenCtx): void {
  sfx.click();
  const m = sheet(`<div class="opening" data-stage><div class="pk">${packSvg(color, 'TOUCHE', tier)}</div></div>
    <p class="t-label center" data-hint>Ouverture…</p>`, { center: true, dismissable: false });
  const stageEl = m.el.querySelector('[data-stage]') as HTMLElement;
  const pk = stageEl.querySelector('.pk') as HTMLElement;
  setTimeout(() => {
    pk.classList.add('burst');
    sfx.kick();
    setTimeout(() => {
      m.close();
      reveal(p, color, ctx, false);
    }, 380);
  }, 950);
}

function reveal(p: Player, _color: string, ctx: ScreenCtx, bought: boolean): void {
  const info = RARITY_INFO[p.rarity];
  const tier = RARITY_ORDER.indexOf(p.rarity);
  const m = sheet(`<div class="opening" style="position:relative;overflow:hidden">
      <div class="rays" style="--rc:${RC[p.rarity]}"></div>
      <div class="flip"><div class="face back">${ICON.ball.replace('<svg', '<svg style="color:#FFC93C"')}</div><div class="face front">${card(p, { size: 'lg' })}</div></div>
    </div>
    <div class="center">
      <div class="t-label" style="color:${tier >= 2 ? 'var(--coral-d)' : 'var(--grass-d)'}">${bought ? 'Recrue signée' : info.label} !</div>
      <h2 class="t-title" style="margin:4px 0">${esc(p.name)}</h2>
      <div class="t-small">${POSITION_LABEL[p.pos]} · note ${playerOverall(p)} · plafond ${info.cap}</div>
    </div>
    <div class="row mt24"><button class="btn grow" data-close>Continuer</button><button class="btn grass grow" data-see>Voir la fiche</button></div>`,
  { center: true, onClose: () => ctx.refresh() });
  setTimeout(() => { sfx.reveal(tier); if (tier >= 1) confetti(tier >= 2 ? 120 : 60, 0.35); }, 650);
  m.el.querySelector('[data-see]')!.addEventListener('click', () => { m.close(); setTimeout(() => ctx.go({ name: 'player', id: p.id }), 30); });
  void coins;
}

const albumCache = new Map<string, Player>();
function albumPlayer(i: number): Player {
  const rp = REAL_PLAYERS[i];
  let p = albumCache.get(rp.name);
  if (!p) {
    const rng = mulberry32(hashString(rp.name));
    p = makeReal(createPlayer({ id: `alb${i}`, rng, rarity: rp.rarity, pos: rp.pos }), rp, rng);
    albumCache.set(rp.name, p);
  }
  return p;
}

function albumTab(el: HTMLElement, ctx: ScreenCtx): void {
  const s = getState();
  const found = new Set(s.album ?? []);
  const total = REAL_PLAYERS.length;
  const n = REAL_PLAYERS.filter((x) => found.has(x.name)).length;
  const stepIdx = ALBUM_STEPS.findIndex((g) => !s.claimedMissions.includes(`album-${g}`));
  const step = stepIdx >= 0 ? ALBUM_STEPS[stepIdx] : 0;
  const ready = step > 0 && n >= step;
  const list = REAL_PLAYERS.map((rp, i) => ({ rp, i })).filter(({ rp }) => rp.rarity === albumFilter);
  const own = new Map(s.squad.map((p) => [p.name, p]));
  el.innerHTML = `
    <div class="panel row" style="gap:14px">
      ${ring(n / total, String(n))}
      <div class="grow">
        <div class="t-h2">${n} / ${total} joueurs découverts</div>
        <div class="t-small">${step ? (ready ? `Palier de ${step} atteint !` : `Plus que <b>${step - n}</b> pour gagner ${coins(ALBUM_REWARDS[stepIdx])}`) : 'Album complet. Légendaire.'}</div>
      </div>
      ${ready ? `<button class="btn grass sm" data-album-claim="album-${step}">${coin(true)} ${ALBUM_REWARDS[stepIdx]}</button>` : ''}
    </div>
    <div class="album-bars">${RARITY_ORDER.slice().reverse().map((r) => {
      const all = REAL_PLAYERS.filter((x) => x.rarity === r);
      const got = all.filter((x) => found.has(x.name)).length;
      return `<button class="ab ${albumFilter === r ? 'on' : ''}" data-af="${r}"><span class="rarity-dot" style="background:${RC[r]}"></span><b>${RARITY_INFO[r].label}</b><span class="num">${got}/${all.length}</span><div class="bar"><i style="width:${(got / all.length) * 100}%"></i></div></button>`;
    }).join('')}</div>
    <div class="cards-grid album">${list.map(({ rp, i }) => {
      if (found.has(rp.name)) {
        const p = own.get(rp.name) ?? albumPlayer(i);
        return card(p, { tag: own.has(rp.name) ? '<span class="chip grass" style="height:24px;font-size:13px">Au club</span>' : '' });
      }
      const p = albumPlayer(i);
      return card({ ...p, name: '? ? ?', nation: rp.nation }, { attrs: `data-locked="${esc(NATION_NAME[rp.nation] ?? rp.nation)}"` }).replace('class="pc ', 'class="pc locked ');
    }).join('')}</div>
    <p class="t-small center mt16">Les joueurs se découvrent en les recrutant (packs ou Mercato).</p>`;
  el.querySelectorAll<HTMLElement>('[data-af]').forEach((b) => b.addEventListener('click', () => { albumFilter = b.dataset.af as Rarity; sfx.click(); ctx.refresh(); }));
  el.querySelector<HTMLElement>('[data-album-claim]')?.addEventListener('click', (e) => {
    const id = (e.currentTarget as HTMLElement).dataset.albumClaim!;
    const v = claimMission(id);
    if (v) { flyCoins(e.currentTarget as Element, 14); confetti(110, 0.3); toast(`+${v} pièces · palier d'album`, 'good'); ctx.refresh(); }
  });
}

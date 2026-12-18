import type { ScreenCtx } from './app';
import { goTab } from './app';
import { ICON, coin, crest, esc, myCrest, toast, flyCoins, confetti } from './components';
import { chestSvg, divisionBadge, packSvg } from './art';
import { getState, update } from '../core/state';
import { PACKS, recruit, teamRating } from '../core/progression';
import { CHESTS, awardChest } from '../core/chests';
import {
  DIVISIONS, ROAD, divisionOf, leagueOpponent, leagueState, leagueUnlocked, markClaimed, nextDivision, roadReady,
  trophyDelta, type Division, type Milestone,
} from '../core/league';
import { STAGES } from '../data/world';
import { sfx } from '../game/sound';
import { openPrematch } from './screens/prematch';
import { openPack } from './screens/collection';

export function badgeFor(d: Division, size = 64): string {
  return divisionBadge(d.color, d.dark, DIVISIONS.indexOf(d), size);
}

export const TROPHY = `<svg class="tro" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#FFC93C" stroke="#10291F" stroke-width="2" stroke-linejoin="round"/><path d="M7 5H3.5v1.5A3.5 3.5 0 0 0 7 10M17 5h3.5v1.5A3.5 3.5 0 0 1 17 10" fill="none" stroke="#10291F" stroke-width="2"/><path d="M10 13h4v4h3v3H7v-3h3z" fill="#FFC93C" stroke="#10291F" stroke-width="2" stroke-linejoin="round"/></svg>`;

function rewardLabel(m: Milestone): string {
  const r = m.reward;
  if (r.kind === 'coins') return `${r.amount} pièces`;
  if (r.kind === 'chest') return CHESTS[r.chest].label;
  return `Pack ${PACKS.find((p) => p.id === r.pack)!.name}`;
}

function rewardIcon(m: Milestone): string {
  const r = m.reward;
  if (r.kind === 'coins') return `<span class="ri coins">${coin()}</span>`;
  if (r.kind === 'chest') return `<span class="ri">${chestSvg(CHESTS[r.chest].color, CHESTS[r.chest].dark)}</span>`;
  const pk = PACKS.find((p) => p.id === r.pack)!;
  return `<span class="ri pk">${packSvg(pk.color, '', PACKS.indexOf(pk))}</span>`;
}

/** Compact entry on the home screen. */
export function leagueBanner(): string {
  const s = getState();
  if (!leagueUnlocked(s)) {
    return `<button class="league-banner locked" data-league>
      ${badgeFor(DIVISIONS[0], 52)}
      <div class="grow"><div class="t-label">Ligue · verrouillée</div><div class="lb-t">Bats le Roi du Bloc pour l'ouvrir</div></div>
      ${ICON.lock}</button>`;
  }
  const L = leagueState(s);
  const d = divisionOf(L.trophies);
  const ready = roadReady(s).length;
  return `<button class="league-banner" data-league style="--dc:${d.color}">
    ${badgeFor(d, 52)}
    <div class="grow"><div class="t-label">Ligue · ${esc(d.name)}</div><div class="lb-t">${TROPHY}<b>${L.trophies}</b> trophées</div></div>
    ${ready ? `<span class="chip sun">${ready} récompense${ready > 1 ? 's' : ''}</span>` : `<span class="chip coral">${ICON.play} Jouer</span>`}
  </button>`;
}

export function bindLeagueBanner(root: HTMLElement): void {
  root.querySelector('[data-league]')?.addEventListener('click', () => { sfx.click(); goTab({ name: 'progress', tab: 'league' }); });
}

export function renderLeagueTab(body: HTMLElement, ctx: ScreenCtx): void {
  const s = getState();
  if (!leagueUnlocked(s)) {
    body.innerHTML = `<div class="panel center league-locked">
      ${badgeFor(DIVISIONS[0], 96)}
      <h2 class="t-title mt8">La Ligue</h2>
      <p class="t-body">Affronte des clubs à ton niveau, gagne des trophées et monte de Bronze jusqu'à Légende. Chaque palier de trophées rapporte des coffres, des packs et des pièces.</p>
      <div class="chip coral mt16">${ICON.lock} Bats le boss du Quartier pour l'ouvrir</div>
    </div>`;
    return;
  }
  const L = leagueState(s);
  const d = divisionOf(L.trophies);
  const nd = nextDivision(L.trophies);
  const op = leagueOpponent(s);
  const mine = teamRating();
  const win = trophyDelta('win', mine, op.rating);
  const loss = trophyDelta('loss', mine, op.rating);
  const pct = nd ? ((L.trophies - d.min) / (nd.min - d.min)) * 100 : 100;
  const nextIdx = ROAD.findIndex((m) => m.at > L.best);

  body.innerHTML = `
    <section class="league-head" style="--dc:${d.color};--dd:${d.dark}">
      <div class="lh-badge">${badgeFor(d, 104)}</div>
      <div class="t-label" style="color:inherit;opacity:.75">Division</div>
      <div class="lh-div">${esc(d.name)}</div>
      <div class="lh-tro">${TROPHY}<span class="num">${L.trophies}</span></div>
      <div class="bar lh-bar"><i style="width:${pct}%"></i></div>
      <div class="t-small lh-sub">${nd ? `${nd.min - L.trophies} trophées avant ${esc(nd.name)}` : 'Division maximale atteinte'} · record ${L.best}</div>
      <div class="lh-stats"><span><b>${L.played}</b> matchs</span><span><b>${L.wins}</b> victoires</span></div>
    </section>

    <section class="panel league-next mt16">
      <div class="t-label">Prochain adversaire</div>
      <div class="ln-row">
        <div class="side">${myCrest()}<span class="num">${mine}</span></div>
        <div class="ln-mid"><b>${esc(op.name)}</b><span class="t-small">${esc(STAGES[op.stageIndex].name)}</span></div>
        <div class="side">${crest(op.name, op.color, op.color2)}<span class="num">${op.rating}</span></div>
      </div>
      <div class="row center-row" style="gap:8px;flex-wrap:wrap;justify-content:center">
        <span class="chip grass">${TROPHY} +${win} si victoire</span>
        <span class="chip coral">${TROPHY} ${loss} si défaite</span>
        <span class="chip">${coin(true)} ${op.coins}</span>
      </div>
      <button class="btn coral big block mt16" data-lplay>${ICON.play} Jouer en Ligue</button>
      <p class="t-small center mt8">Tu ne peux pas redescendre de division une fois atteinte.</p>
    </section>

    <div class="sec"><h2 class="t-h2">Route des trophées</h2><span class="t-label">${roadReady(s).length ? `${roadReady(s).length} à récupérer` : `${L.claimed.length}/${ROAD.length}`}</span></div>
    <div class="road">${ROAD.map((m, i) => {
      const claimed = L.claimed.includes(m.at);
      const ready = !claimed && m.at <= L.best;
      const div = DIVISIONS.find((x) => x.min === m.at);
      return `${i === nextIdx ? `<div class="road-you"><span>${TROPHY} ${L.best}</span></div>` : ''}
      <div class="road-step ${claimed ? 'claimed' : ready ? 'ready' : 'locked'} ${div ? 'gate' : ''}" ${i === nextIdx ? 'data-cur' : ''}>
        <div class="rs-at">${TROPHY}<b>${m.at}</b></div>
        <div class="rs-node"></div>
        <div class="rs-card">${rewardIcon(m)}<div class="grow"><div class="gt">${esc(rewardLabel(m))}</div>${div ? `<div class="gs">Division ${esc(div.name)}</div>` : ''}</div>
          ${claimed ? `<span class="ck">${ICON.check}</span>` : ready ? `<button class="btn sun sm" data-road="${m.at}">Prendre</button>` : ICON.lock.replace('<svg', '<svg style="width:18px;height:18px;color:var(--ink-3)"')}
        </div>
      </div>`;
    }).join('')}</div>`;

  body.querySelector('[data-lplay]')!.addEventListener('click', () => { sfx.click(); openPrematch(op.id); });
  body.querySelectorAll<HTMLElement>('[data-road]').forEach((b) => b.addEventListener('click', () => claimRoad(Number(b.dataset.road), b, ctx)));
  const cur = body.querySelector('[data-cur]') as HTMLElement | null;
  if (cur && roadReady(s).length === 0) requestAnimationFrame(() => { ctx.root.scrollTop = Math.max(0, cur.offsetTop - 260); });
}

function claimRoad(at: number, btn: HTMLElement, ctx: ScreenCtx): void {
  const m = ROAD.find((x) => x.at === at);
  if (!m || !markClaimed(at)) return;
  const r = m.reward;
  const base = STAGES[divisionStage()].coinBase;
  if (r.kind === 'coins') {
    update((st) => { st.coins += r.amount; });
    flyCoins(btn, 12);
    toast(`+${r.amount} pièces`, 'good');
    ctx.refresh();
    return;
  }
  if (r.kind === 'chest') {
    let got = false;
    update((st) => { got = !!awardChest(st, false, r.chest); });
    if (got) {
      sfx.win();
      confetti(60, 0.4);
      toast(`${CHESTS[r.chest].label} ajouté à tes coffres`, 'good');
    } else {
      const v = Math.round(base * CHESTS[r.chest].coins);
      update((st) => { st.coins += v; });
      flyCoins(btn, 12);
      toast(`Coffres pleins : +${v} pièces à la place`, 'good');
    }
    ctx.refresh();
    return;
  }
  const pk = PACKS.find((p) => p.id === r.pack)!;
  const p = recruit(pk.id, true, true);
  if (typeof p === 'string') {
    const v = Math.round(pk.cost * 0.6);
    update((st) => { st.coins += v; });
    flyCoins(btn, 12);
    toast(`Effectif complet : +${v} pièces à la place`, 'good');
    ctx.refresh();
    return;
  }
  openPack(p, pk.color, PACKS.indexOf(pk), ctx);
}

function divisionStage(): number {
  let si = 0;
  const t = 16 + 76 * (1 - Math.exp(-leagueState().best / 1700));
  STAGES.forEach((st, i) => { if (t + 2 >= st.opponents[0].rating) si = i; });
  return si;
}

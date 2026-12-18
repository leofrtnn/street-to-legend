import type { ScreenCtx } from './app';
import { ICON, coin, crest, esc, myCrest, sheet, toast } from './components';
import { chestSvg } from './art';
import { getState } from '../core/state';
import { teamRating } from '../core/progression';
import { CHESTS } from '../core/chests';
import { CUP_FREE_HOURS, CUP_ROUNDS, cupOpponent, cupPrize, cupState, cupUnlocked, enterCup, entryCost, freeEntry } from '../core/cup';
import { fmtLeft } from './chests';
import { sfx } from '../game/sound';
import { openPrematch } from './screens/prematch';

export const CUP_ICON = `<svg class="cup-ic" viewBox="0 0 48 48" aria-hidden="true">
  <path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="#FFC93C" stroke="#10291F" stroke-width="3" stroke-linejoin="round"/>
  <path d="M14 10H7v3a7 7 0 0 0 7 7M34 10h7v3a7 7 0 0 1-7 7" fill="none" stroke="#10291F" stroke-width="3"/>
  <path d="M19 9v9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
  <path d="M21 28h6v6h5v6H16v-6h5z" fill="#FFC93C" stroke="#10291F" stroke-width="3" stroke-linejoin="round"/>
</svg>`;

export function cupBanner(): string {
  const s = getState();
  if (!cupUnlocked(s)) return '';
  const c = cupState(s);
  const right = c.active
    ? `<span class="chip coral">${ICON.play} ${CUP_ROUNDS[c.round]}</span>`
    : freeEntry(s) ? '<span class="chip grass">Gratuit</span>'
      : `<span class="chip" data-cup-left>${fmtLeft(c.nextFree - Date.now())}</span>`;
  return `<button class="cup-banner" data-cup>
    ${CUP_ICON}
    <div class="grow"><div class="t-label">Tournoi éclair</div><div class="cb-t">${c.active ? 'Tournoi en cours' : '3 matchs, 1 gros coffre'}</div></div>
    ${right}
  </button>`;
}

export function bindCupBanner(root: HTMLElement, ctx: ScreenCtx): void {
  root.querySelector('[data-cup]')?.addEventListener('click', () => { sfx.click(); openCup(ctx); });
}

export function openCup(ctx: ScreenCtx): void {
  const s = getState();
  const c = cupState(s);
  const champ = cupPrize(2, true);
  const op = c.active ? cupOpponent(s) : null;
  const node = (i: number) => {
    const state = !c.active ? 'idle' : i < c.round ? 'done' : i === c.round ? 'cur' : 'next';
    const p = cupPrize(i, false);
    return `<div class="cup-node ${state}">
      <div class="cn-dot">${state === 'done' ? ICON.check : i + 1}</div>
      <div class="grow"><div class="gt">${CUP_ROUNDS[i]}</div><div class="gs">Éliminé ici : ${coin(true)} ${p.coins}${p.chest ? ` + ${CHESTS[p.chest].label.toLowerCase()}` : ''}</div></div>
      ${state === 'cur' ? '<span class="chip coral">À jouer</span>' : ''}
    </div>`;
  };
  const m = sheet(`
    <div class="cup-head">${CUP_ICON}<div><div class="t-label" style="color:var(--grass-d)">Tournoi éclair</div><h2 class="t-title">${c.active ? CUP_ROUNDS[c.round] : 'Élimination directe'}</h2></div></div>
    <p class="t-body">3 matchs contre des clubs de plus en plus forts. Une défaite et c'est fini. Match nul : tirs au but.</p>
    <div class="cup-path mt16">${[0, 1, 2].map(node).join('')}
      <div class="cup-node champ"><div class="cn-dot">${CUP_ICON}</div><div class="grow"><div class="gt">Vainqueur</div><div class="gs">${coin(true)} ${champ.coins} + ${CHESTS[champ.chest!].label.toLowerCase()}</div></div><div class="mini-chest">${chestSvg(CHESTS[champ.chest!].color, CHESTS[champ.chest!].dark)}</div></div>
    </div>
    ${op ? `<div class="panel mt16 cup-op"><div class="side">${myCrest()}<span class="num">${teamRating()}</span></div><div class="grow center"><div class="t-label">Adversaire</div><b>${esc(op.name)}</b></div><div class="side">${crest(op.name, op.color, op.color2)}<span class="num">${op.rating}</span></div></div>` : ''}
    <p class="t-small mt12">${c.titles ? `${c.titles} tournoi${c.titles > 1 ? 's' : ''} gagné${c.titles > 1 ? 's' : ''}` : 'Aucun tournoi gagné pour l\'instant'} · ${freeEntry(s) || c.active ? `entrée gratuite toutes les ${CUP_FREE_HOURS} h` : `prochaine entrée gratuite dans ${fmtLeft(c.nextFree - Date.now())}`}</p>
    <div class="sticky-actions"><button class="btn" data-close>Retour</button>
      ${c.active ? `<button class="btn coral big" data-cplay style="flex:2">${ICON.play} Jouer</button>`
        : freeEntry(s) ? `<button class="btn grass big" data-center style="flex:2">Entrer</button>`
          : `<button class="btn sun big" data-center style="flex:2">Entrer · ${coin(true)} ${entryCost()}</button>`}
    </div>`);
  m.el.querySelector('[data-cplay]')?.addEventListener('click', () => { m.close(); setTimeout(() => openPrematch(op!.id), 200); });
  m.el.querySelector('[data-center]')?.addEventListener('click', () => {
    const err = enterCup();
    if (err) { toast(err, 'bad'); return; }
    sfx.upgrade();
    m.close();
    ctx.refresh();
    setTimeout(() => openPrematch(cupOpponent().id), 220);
  });
}

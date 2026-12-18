import { CUP_ROUNDS, cupOpponent } from '../../core/cup';
import { CUP_ICON } from '../cup';
import { leagueOpponent } from '../../core/league';
import { TROPHY, badgeFor } from '../league';
import type { RewardSummary } from '../../core/progression';
import type { Player } from '../../core/types';
import { findPlayer } from '../../core/state';
import { nextOpponent, teamRating, TRAIN_POINTS_PER_LEVEL, upgradeOptions } from '../../core/progression';

import { getOpponent } from '../../data/world';
import { go, goTab } from '../app';
import { ICON, coin, confetti, countUp, crest, esc, head, myCrest, starSvg, sheet } from '../components';
import { CHESTS } from '../../core/chests';
import { chestSvg } from '../art';
import { sfx } from '../../game/sound';
import { playMatch } from '../match';

export function renderResult(opId: string, gf: number, ga: number, r: RewardSummary, mvp: Player | null = null): void {
  const op = getOpponent(opId)!;
  const cp = r.cup;
  const next = op.league ? leagueOpponent() : cp ? (cp.advanced ? cupOpponent() : op) : nextOpponent();
  const lg = r.league;
  const label = r.outcome === 'win' ? 'Victoire' : r.outcome === 'draw' ? 'Match nul' : 'Défaite';
  const canUpgrade = upgradeOptions().length;
  const el = document.createElement('div');
  el.className = 'result';
  el.innerHTML = `<div class="shell"><div class="scr bare">
    <div class="banner-top">
      <div class="outcome ${r.outcome}">${label}</div>
      <div class="scoreline">
        ${myCrest()}<span class="num" data-gf>0</span><span class="num" style="color:var(--ink-3)">–</span><span class="num" data-ga>0</span>${crest(op.name, op.color, op.color2)}
      </div>
      ${lg ? `<div class="tro-delta ${lg.delta >= 0 ? 'up' : 'down'}">${TROPHY}<span data-td>${lg.delta >= 0 ? '+' : ''}0</span></div>
      <div class="t-small">${esc(lg.division.name)} · <b data-tt>${lg.trophies - lg.delta}</b> trophées</div>`
      : cp ? `<div class="cup-stage ${cp.champion ? 'win' : cp.advanced ? 'up' : 'out'}">${CUP_ICON}<span>${cp.champion ? 'Vainqueur !' : cp.advanced ? `En ${CUP_ROUNDS[cp.round + 1].toLowerCase()}` : 'Éliminé'}</span></div>
      <div class="t-small">Tournoi éclair${cp.penalties ? ` · ${cp.advanced || cp.champion ? 'gagné' : 'perdu'} aux tirs au but` : ''}</div>`
      : `<div class="big-stars">${[0, 1, 2].map((i) => starSvg(i < r.stars, 0.5 + i * 0.22)).join('')}</div>
      <div class="t-small">${r.stars > 0 ? (r.newStars ? 'Nouveau record d\'étoiles' : '') : r.outcome === 'win' ? '' : 'Gagne pour décrocher des étoiles'}</div>`}
    </div>

    ${mvp && findPlayer(mvp.id) ? `<div class="panel row mvp-panel" style="margin-bottom:14px">${head(findPlayer(mvp.id)!)}<div class="grow"><div class="t-label">Homme du match</div><div class="t-h2">${esc(mvp.name)}</div></div>${ICON.trophy}</div>` : ''}
    <div class="panel">
      <div class="t-label" style="margin-bottom:4px">Récompenses</div>
      ${r.coinsBreakdown.map((b) => `<div class="reward-line"><span>${b.label}</span><b>${coin(true)} ${b.value}</b></div>`).join('') || '<div class="reward-line"><span>Match abandonné</span><b>0</b></div>'}
      <div class="reward-line"><span>XP par joueur</span><b style="color:var(--sky-d)">+${r.playerXp}</b></div>
      <div class="total">${coin()} <span data-total>+0</span></div>
    </div>

    ${cp ? (cp.champion ? `<div class="news sun cup-news">${CUP_ICON}<span><b>Vainqueur du tournoi éclair !</b><small>+${cp.prize!.coins} pièces${cp.prize!.chest ? ` · ${CHESTS[cp.prize!.chest].label}${cp.prize!.chestGiven ? '' : ' (coffres pleins : pièces à la place)'}` : ''}</small></span></div>`
      : cp.advanced ? `<div class="news grass">${ICON.arrow} <span>Qualifié pour la ${CUP_ROUNDS[cp.round + 1].toLowerCase()}${cp.penalties ? ' aux tirs au but' : ''} !<small>Continue pour remporter le tournoi</small></span></div>`
      : `<div class="news coral">${ICON.lock} <span>Éliminé en ${CUP_ROUNDS[cp.round].toLowerCase()}${cp.penalties ? ' aux tirs au but' : ''}<small>Prime : +${cp.prize!.coins} pièces${cp.prize!.chest ? ` · ${CHESTS[cp.prize!.chest].label}` : ''}</small></span></div>`) : ''}
    ${lg && lg.roadReady ? `<div class="news sun">${TROPHY} <span>${lg.roadReady} récompense${lg.roadReady > 1 ? 's' : ''} de la route des trophées<small>À récupérer dans Progression · Ligue</small></span></div>` : ''}
    ${r.chest ? `<div class="news chest-news" style="--cc:${CHESTS[r.chest].color}"><div class="mini-chest">${chestSvg(CHESTS[r.chest].color, CHESTS[r.chest].dark)}</div><span><b>${CHESTS[r.chest].label} gagné !</b><small>Débloque-le depuis l'accueil</small></span></div>`
      : r.chestsFull && r.outcome === 'win' ? `<div class="news">${ICON.lock} <span>Emplacements de coffres pleins<small>Ouvre un coffre pour en gagner d'autres</small></span></div>` : ''}
    ${r.challenges.map((c) => `<div class="news grass">${ICON.check} Défi réussi : ${esc(c.label)} · +${c.reward}</div>`).join('')}
    ${r.streak >= 2 ? `<div class="news coral">${ICON.bolt} ${r.streak} victoires de suite · bonus de série +${Math.min(r.streak - 1, 5) * 10} %</div>` : ''}
    ${r.trophy ? `<div class="news sun">${ICON.trophy} Trophée remporté : ${esc(r.trophy)}</div>` : ''}
    ${r.unlocked ? `<div class="news sky">${ICON.arrow} ${esc(r.unlocked)}</div>` : ''}
    ${r.levelUps.length === 1 ? `<div class="news grass">${ICON.bolt} ${esc(r.levelUps[0].name)} passe niveau ${r.levelUps[0].level} · +${TRAIN_POINTS_PER_LEVEL} pts</div>`
      : r.levelUps.length > 1 ? `<div class="news grass">${ICON.bolt} <span>${r.levelUps.length} joueurs montent de niveau · +${TRAIN_POINTS_PER_LEVEL} pts chacun<small>${r.levelUps.map((l) => esc(l.name.split(' ').slice(-1)[0])).join(', ')}</small></span></div>` : ''}

    <div class="col mt24">
      ${cp?.advanced
        ? `<button class="btn coral big block" data-next>${ICON.play} ${CUP_ROUNDS[cp.round + 1]}</button>`
        : cp ? `<button class="btn coral big block" data-home2>${ICON.home} Retour à l'accueil</button>`
        : op.league
        ? `<button class="btn coral big block" data-next>${ICON.play} Match de Ligue suivant</button>`
        : r.outcome === 'win' && next.id !== op.id
        ? `<button class="btn coral big block" data-next>${ICON.play} ${esc(next.name)}</button>`
        : `<button class="btn coral big block" data-retry>${ICON.play} Rejouer</button>`}
      <div class="row">
        <button class="btn grow ${canUpgrade ? 'grass' : ''}" data-train>${ICON.bolt} Améliorer${canUpgrade ? ` <span class="cnt">${canUpgrade}</span>` : ''}</button>
        <button class="btn grow" data-home>${ICON.home} Accueil</button>
      </div>
      <p class="t-small center">Puissance ${teamRating()} · Adversaire ${op.rating}</p>
    </div>
  </div></div>`;
  document.body.appendChild(el);

  setTimeout(() => {
    countUp(el.querySelector('[data-gf]') as HTMLElement, 0, gf, 500, String);
    countUp(el.querySelector('[data-ga]') as HTMLElement, 0, ga, 500, String);
  }, 250);
  setTimeout(() => {
    countUp(el.querySelector('[data-total]') as HTMLElement, 0, r.coins, 900, (n) => `+${n}`);
    if (r.coins > 0) setTimeout(() => sfx.coin(), 900);
  }, 700);
  if (cp?.champion) setTimeout(() => confetti(200, 0.5), 1200);
  if (r.outcome === 'win') {
    setTimeout(() => confetti(r.stars >= 3 ? 160 : 100, 0.25), 350);
    if (r.trophy) setTimeout(() => confetti(140, 0.5), 1400);
  }

  if (lg) {
    setTimeout(() => {
      countUp(el.querySelector('[data-td]') as HTMLElement, 0, lg.delta, 800, (n) => `${n >= 0 ? '+' : ''}${n}`);
      countUp(el.querySelector('[data-tt]') as HTMLElement, lg.trophies - lg.delta, lg.trophies, 800, String);
    }, 600);
  }
  const showPromo = () => {
    if (!lg?.promoted) return;
    const d = lg.promoted;
    setTimeout(() => {
      sfx.win();
      confetti(180, 0.3);
      sheet(`<div class="lvlup center promo">
        <div class="t-label" style="color:var(--grass-d)">Nouvelle division</div>
        <div class="promo-badge">${badgeFor(d, 150)}</div>
        <h2 class="t-title">${esc(d.name)} !</h2>
        <p class="t-body">Les adversaires sont plus forts, les récompenses aussi.</p>
        <button class="btn grass big block mt16" data-close>Continuer</button></div>`, { center: true });
    }, 250);
  };
  if (!r.clubLevel) setTimeout(showPromo, 1450);
  if (r.clubLevel) {
    const lv = r.clubLevel;
    setTimeout(() => {
      if (!el.isConnected) { showPromo(); return; }
      sfx.win();
      confetti(160, 0.3);
      const m = sheet(`<div class="lvlup center">
        <div class="t-label" style="color:var(--grass-d)">Club</div>
        <div class="lvl-badge"><span>${lv.level}</span></div>
        <h2 class="t-title">Niveau ${lv.level} !</h2>
        <p class="t-body">Ton club grandit. Récompense :</p>
        <div class="cer-item coins" style="justify-content:center">${coin()}<b>+${lv.reward}</b></div>
        <button class="btn grass big block mt16" data-close>Continuer</button></div>`, { center: true, onClose: showPromo });
      void m;
    }, 1700);
  }
  const close = () => el.remove();
  el.querySelector('[data-next]')?.addEventListener('click', () => { close(); playMatch(next.id); });
  el.querySelector('[data-retry]')?.addEventListener('click', () => { close(); playMatch(op.id); });
  el.querySelector('[data-train]')!.addEventListener('click', () => { close(); goTab({ name: 'home' }); go({ name: 'training' }); });
  el.querySelector('[data-home2]')?.addEventListener('click', () => { close(); goTab({ name: 'home' }); });
  el.querySelector('[data-home]')!.addEventListener('click', () => { close(); goTab({ name: 'home' }); });
}

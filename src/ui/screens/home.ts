import { cupBanner, bindCupBanner } from '../cup';
import { registerScreen } from '../app';
import { ICON, card, coin, coins, crest, esc, myCrest, ring, toast, confetti, flyCoins } from '../components';
import { chestRow, bindChests } from '../chests';
import { arenaSvg } from '../art';
import { getState, update } from '../../core/state';
import {
  claimDaily, claimMission, dailyAmount, dailyAvailable, nearestMissions, nextOpponent, teamRating, upgradeOptions,
} from '../../core/progression';
import { ALL_OPPONENTS, STAGES } from '../../data/world';
import { leagueOpponent, leagueState, divisionOf } from '../../core/league';
import { leagueBanner, bindLeagueBanner } from '../league';
import { chemistry } from '../../core/chemistry';
import { lineupPlayers } from '../../core/state';
import { sfx } from '../../game/sound';
import { openPrematch } from './prematch';
import { todayChallenges } from '../../core/challenges';
import { PACKS, recruit, rewardPackId } from '../../core/progression';
import { openPack } from './collection';

registerScreen('home', (ctx) => {
  const s = getState();
  const campaignDone = (s.records[ALL_OPPONENTS[ALL_OPPONENTS.length - 1].id]?.wins ?? 0) > 0;
  const op = campaignDone ? leagueOpponent() : nextOpponent();
  const stage = STAGES[op.stageIndex];
  const rating = teamRating();
  const chem = chemistry(lineupPlayers());
  const streak = s.streak ?? 0;
  const ch = todayChallenges(op.coins);
  const chDone = ch.list.filter((c) => c.done).length;
  const packId = rewardPackId();
  const pack = PACKS.find((p) => p.id === packId)!;
  const ups = upgradeOptions().slice(0, 6);
  const goals = nearestMissions(2);
  const gap = rating - op.rating;
  const verdict = gap >= 3 ? ['Favori', 'grass'] : gap >= -2 ? ['Serré', 'sky'] : gap >= -6 ? ['Difficile', 'sun'] : ['Très dur', 'coral'];
  const nextReward = op.coins + (op.league || s.records[op.id]?.wins ? 0 : op.coins);

  ctx.root.innerHTML = `<div class="stagger">
    <div class="power mt8">
      <div class="big">${rating}</div>
      <div class="grow"><div class="lbl">Puissance de l'équipe</div>
        <div class="t-small">${gap >= 0 ? `Au niveau du prochain adversaire` : `Encore <b>${-gap}</b> point${-gap > 1 ? 's' : ''} pour l'égaler`}${chem.bonus ? ` · dont <b>+${chem.bonus}</b> collectif` : ''}</div></div>
      <span class="chip ${verdict[1]}">${verdict[0]}</span>
    </div>

    <section class="hero mt16 st-${op.stageIndex}">
      ${arenaSvg(op.stageIndex)}<div class="stripes"></div>
      <div class="kicker"><span>${op.league ? `Ligue · ${esc(divisionOf(leagueState(s).trophies).name)}` : `${esc(stage.name)} · ${op.boss ? 'Boss' : `Match ${op.index + 1}/4`}`}</span><span>${streak >= 2 ? `<span class="streak">${streak} victoires de suite</span>` : ''}</span></div>
      <div class="vs">
        <div class="side">${myCrest()}<span class="num">${rating}</span><b>${esc(s.club.name)}</b></div>
        <div class="vs-mid">VS</div>
        <div class="side">${crest(op.name, op.color, op.color2)}<span class="num">${op.rating}</span><b>${esc(op.name)}</b></div>
      </div>
      <div class="rewards">
        <span class="chip">${coins(nextReward)}</span>
        <span class="chip sky">+${op.xp} XP</span>
        ${!op.league && !s.records[op.id]?.wins ? '<span class="chip sun">Bonus 1re victoire</span>' : ''}
        ${streak >= 1 ? `<span class="chip coral">Série +${Math.min(streak, 5) * 10} %</span>` : ''}
      </div>
      <button class="btn coral big block" data-play>${ICON.play} Jouer</button>
    </section>

    ${campaignDone ? '' : leagueBanner()}
    ${cupBanner()}

    <div class="sec"><h2 class="t-h2">Coffres</h2><span class="t-label">Gagne des matchs pour en obtenir</span></div>
    ${chestRow()}

    ${dailyAvailable() ? `<div class="daily">
      <svg class="gift" viewBox="0 0 48 48"><rect x="7" y="20" width="34" height="22" rx="4" fill="#FF6B4A" stroke="#10291F" stroke-width="3"/><rect x="4" y="13" width="40" height="9" rx="3" fill="#FF8463" stroke="#10291F" stroke-width="3"/><path d="M24 13v29" stroke="#10291F" stroke-width="3"/><path d="M24 13c-4-8-12-7-11-2 .5 2 5 2 11 2zM24 13c4-8 12-7 11-2-.5 2-5 2-11 2z" fill="#FFFFFF" stroke="#10291F" stroke-width="3" stroke-linejoin="round"/></svg>
      <div class="grow"><div class="t-h2">Bonus du jour</div><div class="t-small" style="color:var(--ink)">Jour ${Math.min(7, s.dailyStreak + 1)} de ta série · ${dailyAmount()} pièces</div></div>
      <button class="btn sm" data-daily>Prendre</button>
    </div>` : ''}

    <div class="sec"><h2 class="t-h2">Défis du jour</h2><span class="t-label">${chDone}/3</span></div>
    <div class="panel challenges">
      ${ch.list.map((c) => `<div class="chl ${c.done ? 'done' : ''}">
        <span class="ck">${c.done ? ICON.check : ''}</span>
        <div class="grow"><div class="gt">${esc(c.label)}</div>${c.goal > 1 ? `<div class="bar mt8"><i style="width:${(c.progress / c.goal) * 100}%"></i></div>` : ''}</div>
        <span class="chip ${c.done ? 'grass' : ''}">${c.done ? 'Gagné' : coins(c.reward)}</span>
      </div>`).join('')}
      <div class="chl-pack ${chDone === 3 && !ch.packClaimed ? 'ready' : ''}">
        <div class="mini-pack" style="--pc:${pack.color}"></div>
        <div class="grow"><div class="gt">${ch.packClaimed ? 'Pack du jour ouvert' : `Les 3 défis : pack ${esc(pack.name)} offert`}</div><div class="gs">${ch.packClaimed ? 'Reviens demain pour de nouveaux défis' : 'Nouveaux défis chaque jour'}</div></div>
        ${chDone === 3 && !ch.packClaimed ? '<button class="btn sun sm" data-free-pack>Ouvrir</button>' : ''}
      </div>
    </div>

    <div class="sec"><h2 class="t-h2">À améliorer</h2><button data-go-train>Entraînement</button></div>
    ${ups.length ? `<div class="up-strip">${ups.map(({ player, reason }) => `<button class="up-item" data-up="${player.id}">
        ${card(player, { size: 'sm', tp: true })}
        <span class="why">${reason === 'points' ? `${player.trainPoints} pts gratuits` : 'Améliorable'}</span>
      </button>`).join('')}</div>`
    : `<div class="panel row"><div class="grow t-body">Rien à améliorer pour l'instant. Joue un match pour gagner des pièces et de l'expérience.</div></div>`}

    <div class="sec"><h2 class="t-h2">Objectifs proches</h2><button data-go-goals>Tout voir</button></div>
    ${goals.map((m) => {
      const ready = m.progress >= m.goal;
      return `<div class="goal ${ready ? 'ready' : ''}">
        ${ring(m.progress / m.goal, ready ? '✓' : `${Math.round((m.progress / m.goal) * 100)}%`)}
        <div class="grow"><div class="gt">${m.label}</div><div class="gs">${m.progress} / ${m.goal}</div></div>
        ${ready ? `<button class="btn grass sm" data-claim="${m.id}">${coin(true)} ${m.reward}</button>` : `<span class="chip">${coins(m.reward)}</span>`}
      </div>`;
    }).join('') || '<div class="empty">Tous les objectifs sont accomplis.</div>'}
  </div>`;

  ctx.root.querySelector('[data-free-pack]')?.addEventListener('click', () => {
    const res = recruit(packId, true);
    if (typeof res === 'string') { toast(res, 'bad'); return; }
    update((st) => { if (st.challenges) st.challenges.packClaimed = true; });
    openPack(res, pack.color, PACKS.indexOf(pack), ctx);
  });
  bindChests(ctx.root, ctx);
  bindLeagueBanner(ctx.root);
  bindCupBanner(ctx.root, ctx);
  ctx.root.querySelector('[data-play]')!.addEventListener('click', () => { sfx.click(); openPrematch(op.id); });
  ctx.root.querySelector('[data-go-train]')!.addEventListener('click', () => ctx.go({ name: 'training' }));
  ctx.root.querySelector('[data-go-goals]')!.addEventListener('click', () => ctx.go({ name: 'progress', tab: 'goals' }));
  ctx.root.querySelectorAll<HTMLElement>('[data-up]').forEach((b) => b.addEventListener('click', () => ctx.go({ name: 'training', id: b.dataset.up })));
  ctx.root.querySelector('[data-daily]')?.addEventListener('click', () => {
    const btn = ctx.root.querySelector('[data-daily]');
    const n = claimDaily();
    if (!n) return;
    flyCoins(btn, 12);
    confetti(50, 0.4);
    toast(`+${n} pièces · bonus du jour`, 'good');
    ctx.refresh();
  });
  ctx.root.querySelectorAll<HTMLElement>('[data-claim]').forEach((b) => b.addEventListener('click', () => {
    const n = claimMission(b.dataset.claim!);
    if (!n) return;
    flyCoins(b, 10);
    confetti(40, 0.6);
    toast(`Objectif accompli · +${n} pièces`, 'good');
    ctx.refresh();
  }));
});

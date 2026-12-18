import { registerScreen } from '../app';
import { ICON, coin, coins, confetti, crest, esc, ring, stars, toast, flyCoins } from '../components';
import { getState } from '../../core/state';
import {
  allMissions, claimDaily, claimMission, clubLevelInfo, dailyAmount, dailyAvailable, isOpponentUnlocked, isStageUnlocked,
  nextOpponent, stageStars, teamRating, visibleMissions,
} from '../../core/progression';
import { RANKING_CLUBS, STAGES } from '../../data/world';
import { playerOverall } from '../../data/players';
import { sfx } from '../../game/sound';
import { openPrematch } from './prematch';
import { renderLeagueTab } from '../league';
import { roadReady } from '../../core/league';

let tab: 'path' | 'league' | 'goals' | 'rank' = 'path';
const STAGE_COLORS = ['#E9E0CB', '#BDE5A8', '#9ED8F5', '#FFCB3D', '#FF8463', '#2F9E44'];

registerScreen('progress', (ctx, route) => {
  if (route.name === 'progress' && route.tab) tab = route.tab;
  const s = getState();
  const readyGoals = visibleMissions().filter((m) => m.progress >= m.goal).length + (dailyAvailable() ? 1 : 0);
  ctx.root.innerHTML = `
    <h1 class="t-title">Progression</h1>
    <div class="seg seg4">
      <button class="${tab === 'path' ? 'on' : ''}" data-t="path">Parcours</button>
      <button class="${tab === 'league' ? 'on' : ''}" data-t="league">Ligue${roadReady().length ? `<i class="sb">${roadReady().length}</i>` : ''}</button>
      <button class="${tab === 'goals' ? 'on' : ''}" data-t="goals">Objectifs${readyGoals ? `<i class="sb">${readyGoals}</i>` : ''}</button>
      <button class="${tab === 'rank' ? 'on' : ''}" data-t="rank">Classement</button>
    </div>
    <div data-body></div>`;
  const body = ctx.root.querySelector('[data-body]') as HTMLElement;
  ctx.root.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t as typeof tab; sfx.click(); ctx.refresh(); }));

  if (tab === 'path') {
    const next = nextOpponent();
    body.innerHTML = STAGES.map((st) => {
      const open = isStageUnlocked(st.index);
      const ss = stageStars(st.index);
      const sc = STAGE_COLORS[st.index];
      return `<section class="stage ${open ? '' : 'locked'}" id="st-${st.id}">
        <div class="stage-top" style="--sc:${sc};color:${st.index === 5 ? '#fff' : 'var(--ink)'}">
          <div class="t-label" style="color:inherit;opacity:0.8">Étape ${st.index + 1}</div>
          <div class="t">${esc(st.name)}</div>
          <div class="s">${esc(st.subtitle)} · niveau ${st.opponents[0].rating} à ${st.opponents[3].rating}</div>
          <div class="meta">${open ? `<span class="chip" style="background:rgba(255,255,255,0.9);color:var(--ink)">★ ${ss.stars}/${ss.max}</span>` : `<span class="chip" style="background:rgba(255,255,255,0.9);color:var(--ink)">${ICON.lock}</span>`}</div>
        </div>
        <div class="path">${st.opponents.map((op) => {
          const unlocked = isOpponentUnlocked(op);
          const rec = s.records[op.id];
          return `<button class="node ${unlocked ? '' : 'locked'} ${op.id === next.id ? 'next' : ''}" data-op="${op.id}" ${unlocked ? '' : 'disabled'}>
            ${crest(op.name, op.color, op.color2)}
            <div class="grow"><div class="nt">${esc(op.name)}</div>
              <div class="ns"><span>Note ${op.rating}</span><span class="row" style="gap:4px">${coin(true)} ${op.coins}</span>${op.boss ? '<span class="chip coral" style="height:24px;font-size:13px">Boss</span>' : ''}</div></div>
            ${unlocked ? (rec?.wins ? stars(rec.stars) : op.id === next.id ? '<span class="chip coral">Jouer</span>' : stars(0)) : ICON.lock.replace('<svg', '<svg style="width:20px;height:20px;color:var(--ink-3)"')}
          </button>`;
        }).join('')}</div>
      </section>`;
    }).join('');
    body.querySelectorAll<HTMLElement>('[data-op]').forEach((b) => b.addEventListener('click', () => { sfx.click(); openPrematch(b.dataset.op!); }));
    const el = body.querySelector(`#st-${STAGES[next.stageIndex].id}`) as HTMLElement | null;
    if (el && next.stageIndex > 0 && !(route.name === 'progress' && route.tab)) requestAnimationFrame(() => { ctx.root.scrollTop = el.offsetTop - 12; });
  }

  if (tab === 'league') renderLeagueTab(body, ctx);

  if (tab === 'goals') {
    const done = s.claimedMissions.length;
    const total = allMissions().length;
    const missions = visibleMissions().sort((a, b) => b.progress / b.goal - a.progress / a.goal);
    body.innerHTML = `
      <div class="panel row" style="margin-bottom:14px">${ring(done / total, `${done}`)}<div class="grow"><div class="t-h2">${done} objectifs accomplis</div><div class="t-small">sur ${total} au total · chaque palier débloque le suivant</div></div></div>
      ${dailyAvailable() ? `<div class="goal ready">${ring(1, '✓')}<div class="grow"><div class="gt">Bonus du jour</div><div class="gs">Série : jour ${Math.min(7, s.dailyStreak + 1)}</div></div><button class="btn grass sm" data-daily>${coin(true)} ${dailyAmount()}</button></div>` : ''}
      <div class="stagger">${missions.map((m) => {
        const ready = m.progress >= m.goal;
        return `<div class="goal ${ready ? 'ready' : ''}">${ring(m.progress / m.goal, ready ? '✓' : `${Math.round((m.progress / m.goal) * 100)}%`)}
          <div class="grow"><div class="gt">${m.label}</div><div class="gs">${m.progress} / ${m.goal}</div></div>
          ${ready ? `<button class="btn grass sm" data-claim="${m.id}">${coin(true)} ${m.reward}</button>` : `<span class="chip">${coins(m.reward)}</span>`}</div>`;
      }).join('')}</div>`;
    body.querySelector('[data-daily]')?.addEventListener('click', () => {
      const btn = body.querySelector('[data-daily]');
      const n = claimDaily();
      if (n) { flyCoins(btn, 12); confetti(50, 0.4); toast(`+${n} pièces`, 'good'); ctx.refresh(); }
    });
    body.querySelectorAll<HTMLElement>('[data-claim]').forEach((b) => b.addEventListener('click', () => {
      const n = claimMission(b.dataset.claim!);
      if (n) { flyCoins(b, 10); confetti(40, 0.5); toast(`Objectif accompli · +${n} pièces`, 'good'); ctx.refresh(); }
    }));
  }

  if (tab === 'rank') {
    const rating = teamRating();
    const table = [...RANKING_CLUBS.map((c) => ({ ...c, me: false })), { name: s.club.name, rating, me: true }]
      .sort((a, b) => b.rating - a.rating || (a.me ? -1 : 1));
    const myRank = table.findIndex((c) => c.me) + 1;
    const above = table[myRank - 2];
    const played = s.stats.wins + s.stats.draws + s.stats.losses;
    const best = [...s.squad].sort((a, b) => b.goals - a.goals)[0];
    const top = [...s.squad].sort((a, b) => playerOverall(b) - playerOverall(a))[0];
    body.innerHTML = `
      <div class="hero" style="padding:18px"><div class="stripes"></div>
        <div class="row" style="position:relative;gap:16px"><div class="num" style="font-size:72px;font-style:italic;line-height:0.85">#${myRank}</div>
        <div class="grow"><div class="t-h2" style="color:#fff">Classement mondial</div><div style="font-weight:600;font-size:15px;margin-top:4px">${above ? `Encore ${Math.max(1, above.rating - rating + 1)} pt${above.rating - rating + 1 > 1 ? 's' : ''} pour doubler ${esc(above.name)}` : 'Meilleure équipe du monde !'}</div></div></div>
      </div>
      <div class="kpis mt16">
        <div class="kpi"><b style="color:var(--grass)">${s.stats.wins}</b><small>Victoires</small></div>
        <div class="kpi"><b>${s.stats.draws}</b><small>Nuls</small></div>
        <div class="kpi"><b style="color:var(--coral)">${s.stats.losses}</b><small>Défaites</small></div>
        <div class="kpi"><b>${s.stats.goalsFor}</b><small>Buts</small></div>
        <div class="kpi"><b style="color:var(--sun-d)">${s.stats.trophies}</b><small>Trophées</small></div>
        <div class="kpi"><b>${clubLevelInfo().level}</b><small>Niv. club</small></div>
      </div>
      <div class="panel mt12" style="padding:4px 16px">
        <div class="reward-line"><span>Meilleur buteur</span><b>${best && best.goals > 0 ? `${esc(best.name)} · ${best.goals}` : '—'}</b></div>
        <div class="reward-line"><span>Meilleure carte</span><b>${top ? `${esc(top.name)} · ${playerOverall(top)}` : '—'}</b></div>
        <div class="reward-line"><span>Taux de victoire</span><b>${played ? Math.round((s.stats.wins / played) * 100) : 0} %</b></div>
      </div>
      <div class="sec"><h2 class="t-h2">Top mondial</h2></div>
      ${table.map((c, i) => `<div class="rank ${c.me ? 'me' : ''} ${i < 3 ? 'top' : ''}" ${c.me ? 'data-me' : ''}>
        <div class="pos">${i + 1}</div><div class="rn grow">${esc(c.name)}${c.me ? ' · toi' : ''}</div><div class="rr">${c.rating}</div></div>`).join('')}`;
  }
});

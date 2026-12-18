import { CUP_ROUNDS } from '../../core/cup';
import { talentOf } from '../../core/talents';
import { talentChip } from '../components';
import { divisionOf, leagueState, trophyDelta } from '../../core/league';
import { TROPHY } from '../league';
import { ICON, coins, crest, esc, myCrest, sheet } from '../components';
import { getState, lineupPlayers } from '../../core/state';
import { teamRating } from '../../core/progression';
import { STAGES, getOpponent, opponentSquad, LINEUP_SLOTS } from '../../data/world';
import { playerOverall } from '../../data/players';
import { playMatch } from '../match';
import { TACTICS, chemistry, NATION_NAME, type Tactic } from '../../core/chemistry';
import { update } from '../../core/state';
import { sfx } from '../../game/sound';

export function openPrematch(opId: string): void {
  const op = getOpponent(opId);
  if (!op) return;
  const s = getState();
  const stage = STAGES[op.stageIndex];
  const mine = lineupPlayers();
  const theirs = opponentSquad(op);
  const rating = teamRating();
  const firstWin = !op.league && op.cup === undefined && !s.records[op.id]?.wins;
  const rookie = s.stats.wins + s.stats.draws + s.stats.losses < 2;

  const m = sheet(`
    <div class="t-label" style="color:var(--grass-d)">${op.cup !== undefined ? `Tournoi éclair · ${CUP_ROUNDS[op.cup]}` : op.league ? `Ligue · ${esc(divisionOf(leagueState(s).trophies).name)}` : `${esc(stage.name)}${op.boss ? ' · Boss' : ''}`}</div>
    <h2 class="t-title">${esc(op.name)}</h2>
    <div class="duel">
      <div class="side">${myCrest()}<span class="num">${rating}</span></div>
      <div class="vs">VS</div>
      <div class="side">${crest(op.name, op.color, op.color2)}<span class="num">${op.rating}</span></div>
    </div>
    <div class="panel" style="padding:4px 14px">
      ${LINEUP_SLOTS.map((pos, i) => {
        const a = mine[i], b = theirs[i];
        const oa = a ? playerOverall(a) : 0, ob = playerOverall(b);
        return `<div class="compare">
          <div class="l"><span class="num" style="color:${oa >= ob ? 'var(--grass)' : 'var(--coral)'}">${oa}</span><span>${a ? esc(a.name.split(' ').slice(-1)[0]) : '—'}</span></div>
          <span class="chip" style="justify-self:center">${pos}</span>
          <div class="r"><span>${esc(b.name.split(' ').slice(-1)[0])}</span><span class="num">${ob}</span></div>
        </div>`;
      }).join('')}
    </div>
    ${chemLine(mine)}
    ${mine.some((x) => talentOf(x)) ? `<div class="talents-row mt8">${mine.map((x) => talentChip(x)).join('')}</div>` : ''}
    ${s.settings.manualPlay ? '' : `<div class="t-label mt16" style="margin-bottom:8px">Tactique</div>
    <div class="seg tactics">${(Object.keys(TACTICS) as Tactic[]).map((t) => `<button data-tac="${t}" class="${(s.tactic ?? 'balanced') === t ? 'on' : ''}">${TACTICS[t].label}</button>`).join('')}</div>
    <p class="t-small mt8" data-tac-desc>${TACTICS[s.tactic ?? 'balanced'].desc}</p>`}
    <div class="row mt16" style="flex-wrap:wrap;gap:8px">
      <span class="chip">${coins(op.coins)} victoire</span>
      ${firstWin ? `<span class="chip sun">+${op.coins} 1re victoire</span>` : ''}
      <span class="chip sky">+${op.xp} XP</span>
      ${op.league ? `<span class="chip grass">${TROPHY} +${trophyDelta('win', rating, op.rating)}</span><span class="chip coral">${TROPHY} ${trophyDelta('loss', rating, op.rating)}</span>` : ''}
    </div>
    ${rookie && s.settings.manualPlay ? `<div class="panel mt16"><div class="t-label" style="margin-bottom:10px">Commandes</div><div class="howto">
      <span class="k" style="background:var(--paper-2)">Pouce gauche</span><span>Glisse pour courir</span>
      <span class="k" style="background:var(--coral);color:#fff">Tir</span><span>Frappe. Oriente le pouce pour viser un côté.</span>
      <span class="k" style="background:var(--grass);color:#fff">Passe</span><span>Vers le coéquipier entouré de bleu</span>
      <span class="k" style="background:var(--paper-2)">Sans ballon</span><span>Tacle et Changer de joueur</span>
    </div></div>` : op.cup !== undefined ? `<p class="t-small mt12">Élimination directe : en cas de match nul, tirs au but.</p>` : op.league ? `<p class="t-small mt12">Victoire : des trophées et un coffre. Défaite : quelques trophées en moins.</p>` : `<p class="t-small mt12">Gagne par 1, 2 ou 3 buts d'écart pour 1 à 3 étoiles.</p>`}
    <div class="sticky-actions"><button class="btn" data-close>Retour</button><button class="btn coral big" data-kickoff style="flex:2">${ICON.play} ${s.settings.manualPlay ? 'Coup d\'envoi' : 'Jouer'}</button></div>
  `);
  m.el.querySelectorAll<HTMLElement>('[data-tac]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.tac as Tactic;
    update((st) => { st.tactic = t; });
    sfx.click();
    m.el.querySelectorAll('[data-tac]').forEach((x) => x.classList.toggle('on', x === b));
    (m.el.querySelector('[data-tac-desc]') as HTMLElement).textContent = TACTICS[t].desc;
  }));
  m.el.querySelector('[data-kickoff]')!.addEventListener('click', () => {
    m.close();
    setTimeout(() => playMatch(op.id), 200);
  });
}

export function chemLine(players: Parameters<typeof chemistry>[0]): string {
  const c = chemistry(players);
  if (!c.links.length) return `<p class="t-small mt12">Aligne au moins 2 joueurs d'un même pays pour un bonus collectif.</p>`;
  return `<div class="chem mt12">${c.links.map((l) => `<span class="chip grass">${esc(NATION_NAME[l.nation] ?? l.nation)} ×${l.count} · +${l.bonus}</span>`).join('')}</div>`;
}

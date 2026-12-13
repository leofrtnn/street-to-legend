import { ICON, coins, crest, esc, myCrest, sheet } from '../components';
import { getState, lineupPlayers } from '../../core/state';
import { teamRating } from '../../core/progression';
import { STAGES, getOpponent, opponentSquad, LINEUP_SLOTS } from '../../data/world';
import { playerOverall } from '../../data/players';
import { playMatch } from '../match';

export function openPrematch(opId: string): void {
  const op = getOpponent(opId);
  if (!op) return;
  const s = getState();
  const stage = STAGES[op.stageIndex];
  const mine = lineupPlayers();
  const theirs = opponentSquad(op);
  const rating = teamRating();
  const firstWin = !s.records[op.id]?.wins;
  const rookie = s.stats.wins + s.stats.draws + s.stats.losses < 2;

  const m = sheet(`
    <div class="t-label" style="color:var(--grass-d)">${esc(stage.name)}${op.boss ? ' · Boss' : ''}</div>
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
    <div class="row mt16" style="flex-wrap:wrap;gap:8px">
      <span class="chip">${coins(op.coins)} victoire</span>
      ${firstWin ? `<span class="chip sun">+${op.coins} 1re victoire</span>` : ''}
      <span class="chip sky">+${op.xp} XP</span>
    </div>
    ${rookie && s.settings.manualPlay ? `<div class="panel mt16"><div class="t-label" style="margin-bottom:10px">Commandes</div><div class="howto">
      <span class="k" style="background:var(--paper-2)">Pouce gauche</span><span>Glisse pour courir</span>
      <span class="k" style="background:var(--coral);color:#fff">Tir</span><span>Frappe. Oriente le pouce pour viser un côté.</span>
      <span class="k" style="background:var(--grass);color:#fff">Passe</span><span>Vers le coéquipier entouré de bleu</span>
      <span class="k" style="background:var(--paper-2)">Sans ballon</span><span>Tacle et Changer de joueur</span>
    </div></div>` : `<p class="t-small mt12">Gagne par 1, 2 ou 3 buts d'écart pour 1 à 3 étoiles.</p>`}
    <div class="sticky-actions"><button class="btn" data-close>Retour</button><button class="btn coral big" data-kickoff style="flex:2">${ICON.play} ${s.settings.manualPlay ? 'Coup d\'envoi' : 'Lancer le match'}</button></div>
  `);
  m.el.querySelector('[data-kickoff]')!.addEventListener('click', () => {
    m.close();
    setTimeout(() => playMatch(op.id), 200);
  });
}

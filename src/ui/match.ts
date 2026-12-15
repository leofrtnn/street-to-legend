import { getState, lineupPlayers } from '../core/state';
import { applyMatchResult, type RewardSummary } from '../core/progression';
import { STAGES, getOpponent, opponentSquad } from '../data/world';
import { startMatch } from '../game/launch';
import { sfx } from '../game/sound';
import { go } from './app';
import { esc, sheet } from './components';
import { initialsOf as initials } from './art';
import { renderResult } from './screens/result';
import { simulateMatch } from '../core/simulate';
import { mulberry32 } from '../data/players';
import { runSimulation } from './sim';
import type { Player } from '../core/types';

let active: { pause: (v: boolean) => void; destroy: () => void } | null = null;
let pauseModal: { close: () => void } | null = null;

export function playMatch(opId: string): void {
  const op = getOpponent(opId);
  if (!op) return;
  const s = getState();
  if (!s.settings.manualPlay) {
    const result = simulateMatch(lineupPlayers(), opponentSquad(op), mulberry32((Date.now() ^ (s.nextId * 2654435761)) >>> 0), s.tactic ?? 'balanced');
    runSimulation(op, result, () => {
      const summary = applyMatchResult({ opponentId: op.id, goalsFor: result.goalsFor, goalsAgainst: result.goalsAgainst, scorers: result.scorers, forfeit: false, tactic: s.tactic ?? 'balanced' });
      showResult(opId, result.goalsFor, result.goalsAgainst, summary, result.mvp);
    });
    return;
  }
  const stage = STAGES[op.stageIndex];
  const root = document.getElementById('game-root')!;
  const app = document.getElementById('app')!;
  root.classList.add('on');
  app.style.visibility = 'hidden';
  const short = (n: string) => initials(n).slice(0, 3);

  const finish = (r: { goalsFor: number; goalsAgainst: number; scorers: string[] }, forfeit: boolean) => {
    const summary = applyMatchResult({ opponentId: op.id, goalsFor: r.goalsFor, goalsAgainst: r.goalsAgainst, scorers: r.scorers, forfeit });
    cleanup();
    showResult(opId, r.goalsFor, r.goalsAgainst, summary);
  };

  const cleanup = () => {
    document.removeEventListener('visibilitychange', onVis);
    pauseModal?.close();
    pauseModal = null;
    active?.destroy();
    active = null;
    root.classList.remove('on');
    app.style.visibility = '';
  };

  const openPause = () => {
    if (pauseModal || !active) return;
    active.pause(true);
    const m = sheet(`<div class="center"><h2 class="t-title">Pause</h2>
      <p class="t-body">${esc(s.club.name)} contre ${esc(op.name)}</p></div>
      <div class="panel mt16"><div class="howto">
        <span class="k" style="background:var(--coral);color:#fff">Tir</span><span>Avec le ballon : frappe. Sans : tacle.</span>
        <span class="k" style="background:var(--grass);color:#fff">Passe</span><span>Avec le ballon : passe. Sans : changer de joueur.</span>
      </div></div>
      <button class="btn grass big block mt16" data-resume>Reprendre</button>
      <button class="btn block mt12" data-quit style="color:var(--coral-d)">Abandonner (défaite)</button>`, { center: true, dismissable: false });
    pauseModal = m;
    m.el.querySelector('[data-resume]')!.addEventListener('click', () => { m.close(); pauseModal = null; active?.pause(false); });
    m.el.querySelector('[data-quit]')!.addEventListener('click', () => {
      m.close(); pauseModal = null;
      finish({ goalsFor: 0, goalsAgainst: 3, scorers: [] }, true);
    });
  };

  const onVis = () => { if (document.hidden) openPause(); };
  document.addEventListener('visibilitychange', onVis);

  active = startMatch(root, {
    home: { name: s.club.name, short: short(s.club.name), color: s.club.color, color2: s.club.color2, players: lineupPlayers() },
    away: { name: op.name, short: short(op.name), color: op.color, color2: op.color2, players: opponentSquad(op) },
    pitch: stage.pitch,
    // ?fast in the URL shortens matches (handy for testing).
    duration: new URLSearchParams(location.search).has('fast') ? 20 : op.duration,
    stageIndex: op.stageIndex,
    vibration: s.settings.vibration,
    onEnd: (r) => finish(r, false),
    onPause: openPause,
  });
}

function showResult(opId: string, gf: number, ga: number, summary: RewardSummary, mvp: Player | null = null): void {
  go({ name: 'home' }, false);
  renderResult(opId, gf, ga, summary, mvp);
  if (summary.outcome === 'win') sfx.win(); else if (summary.outcome === 'loss') sfx.lose();
}

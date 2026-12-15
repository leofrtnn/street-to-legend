/**
 * Animated match simulation screen: live score, clock, a mini pitch where the
 * ball follows the action, and a commentary feed. Speed can be changed and the
 * rest of the match skipped.
 */
import type { Player } from '../core/types';
import type { SimEvent, SimResult } from '../core/simulate';
import type { OpponentDef } from '../core/types';
import { getState } from '../core/state';
import { STAGES } from '../data/world';
import { sfx } from '../game/sound';
import { ICON, crest, esc, haptic, head, lastName, myCrest } from './components';

const BASE_SECONDS = 26; // real seconds for 90 minutes at x1

function line(e: SimEvent, score: [number, number], ours: boolean): { icon: string; cls: string; text: string } {
  const n = (p?: Player) => (p ? esc(lastName(p.name)) : '');
  switch (e.kind) {
    case 'goal': return {
      icon: ours && e.player ? head(e.player) : ICON.ball, cls: ours ? 'goal-us' : 'goal-them',
      text: `<b>BUT ! ${n(e.player)}</b> ${score[0]} - ${score[1]}${e.assist ? `<small>Passe décisive : ${n(e.assist)}</small>` : ''}`,
    };
    case 'save': return { icon: ICON.shield, cls: ours ? 'us' : 'them', text: `Arrêt de <b>${n(e.player)}</b> devant ${n(e.assist)}` };
    case 'post': return { icon: ICON.target, cls: ours ? 'us' : 'them', text: `Sur le poteau ! <b>${n(e.player)}</b> n'est pas loin` };
    case 'miss': {
      const v = ['frappe à côté', 'tire au-dessus', 'manque le cadre', 'voit sa frappe contrée'];
      return { icon: ICON.target, cls: ours ? 'us' : 'them', text: `<b>${n(e.player)}</b> ${v[(e.minute + (e.player?.name.length ?? 0)) % v.length]}` };
    }
    case 'card': return { icon: '<i class="ycard"></i>', cls: ours ? 'us' : 'them', text: `Carton jaune pour <b>${n(e.player)}</b>` };
    case 'half': return { icon: ICON.arrow, cls: 'neutral', text: `<b>Mi-temps</b> ${score[0]} - ${score[1]}` };
    default: return { icon: ICON.check, cls: 'neutral', text: `<b>Coup de sifflet final</b> ${score[0]} - ${score[1]}` };
  }
}

export function runSimulation(op: OpponentDef, r: SimResult, onDone: () => void): void {
  const s = getState();
  const stage = STAGES[op.stageIndex];
  let speed = 2;
  let minute = 0;
  let idx = 0;
  let hold = 0;
  let ended = false;
  const score: [number, number] = [0, 0];
  const pos = r.possession;

  const el = document.createElement('div');
  el.className = 'sim';
  el.innerHTML = `<div class="shell"><div class="scr bare">
    <div class="t-label center" style="color:var(--grass-d)">${esc(stage.name)}${op.boss ? ' · Boss' : ''}</div>
    <div class="sim-board">
      <div class="side">${myCrest()}<span>${esc(s.club.name)}</span></div>
      <div class="mid"><div class="sc num"><span data-s0>0</span><i>-</i><span data-s1>0</span></div><div class="clock" data-clock>0'</div></div>
      <div class="side">${crest(op.name, op.color, op.color2)}<span>${esc(op.name)}</span></div>
    </div>
    <div class="bar sim-time"><i data-time style="width:0%"></i></div>
    <div class="sim-pitch">
      <div class="half-line"></div><div class="circle"></div><div class="box l"></div><div class="box r"></div>
      <div class="ball" data-ball></div>
      <div class="flash" data-flash></div>
    </div>
    <div class="sim-stats">
      <div class="row"><b class="num">${Math.round(pos * 100)}%</b><span class="t-label grow center">Possession</span><b class="num">${Math.round((1 - pos) * 100)}%</b></div>
      <div class="poss"><i style="width:${pos * 100}%"></i></div>
      <div class="row mt8"><b class="num" data-sh0>0</b><span class="t-label grow center">Tirs</span><b class="num" data-sh1>0</b></div>
    </div>
    <div class="feed" data-feed></div>
    <div class="sticky-actions">
      <button class="btn" data-speed>Vitesse x2</button>
      <button class="btn coral" data-skip style="flex:1.4">Passer à la fin</button>
    </div>
  </div></div>`;
  document.body.appendChild(el);

  const $ = (q: string) => el.querySelector(q) as HTMLElement;
  const ball = $('[data-ball]');
  const flash = $('[data-flash]');
  const feed = $('[data-feed]');
  const shots: [number, number] = [0, 0];
  let bx = 50, by = 50, tx = 50, ty = 50;
  let wander = 0;

  const push = (e: SimEvent, animate: boolean) => {
    if (e.kind === 'goal') score[e.team]++;
    if (e.kind === 'goal' || e.kind === 'miss' || e.kind === 'post') shots[e.team]++;
    if (e.kind === 'save') shots[(1 - e.team) as 0 | 1]++;
    const attacking = e.kind === 'save' ? 1 - e.team : e.team;
    const ours = e.kind === 'save' ? e.team === 0 : attacking === 0;
    const l = line(e, score, ours);
    const row = document.createElement('div');
    row.className = `ev ${l.cls}${animate ? ' in' : ''}`;
    row.innerHTML = `<span class="min num">${e.minute}'</span><span class="ico">${l.icon}</span><span class="tx">${l.text}</span>`;
    feed.prepend(row);
    $('[data-s0]').textContent = String(score[0]);
    $('[data-s1]').textContent = String(score[1]);
    $('[data-sh0]').textContent = String(shots[0]);
    $('[data-sh1]').textContent = String(shots[1]);
    if (e.kind === 'goal' || e.kind === 'save' || e.kind === 'miss' || e.kind === 'post') {
      tx = attacking === 0 ? (e.kind === 'goal' ? 97 : 90) : (e.kind === 'goal' ? 3 : 10);
      ty = e.kind === 'miss' ? (e.minute % 2 ? 22 : 78) : 50;
    }
    if (!animate) return;
    if (e.kind === 'goal') {
      hold = 1.3;
      flash.textContent = ours ? 'BUT !' : 'BUT…';
      flash.className = `flash on ${ours ? 'us' : 'them'}`;
      const sc = $(`[data-s${e.team}]`);
      sc.classList.remove('pop'); void sc.offsetWidth; sc.classList.add('pop');
      ours ? sfx.goal() : sfx.conceded();
      haptic(ours ? 40 : 15);
    } else if (e.kind === 'save') { hold = 0.35; sfx.save(); }
    else if (e.kind === 'post' || e.kind === 'miss') { hold = 0.3; sfx.kick(); }
    else if (e.kind === 'half') { hold = 0.8; sfx.whistle(); tx = 50; ty = 50; }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    while (idx < r.events.length) push(r.events[idx++], false);
    minute = 90;
    $('[data-clock]').textContent = 'Fin';
    ($('[data-time]')).style.width = '100%';
    sfx.whistle();
    if (r.mvp) {
      const row = document.createElement('div');
      row.className = 'ev mvp in';
      row.innerHTML = `<span class="min num">★</span><span class="ico">${ICON.trophy}</span><span class="tx">Homme du match : <b>${esc(r.mvp.name)}</b></span>`;
      feed.prepend(row);
    }
    const skip = $('[data-skip]');
    skip.textContent = 'Voir le résultat';
    skip.classList.add('grass');
    skip.classList.remove('coral');
    ($('[data-speed]')).style.display = 'none';
    autoTimer = window.setTimeout(close, 2600);
  };
  let autoTimer = 0;
  const close = () => {
    clearTimeout(autoTimer);
    cancelAnimationFrame(raf);
    el.remove();
    onDone();
  };

  $('[data-speed]').addEventListener('click', () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    $('[data-speed]').textContent = `Vitesse x${speed}`;
    sfx.click();
  });
  $('[data-skip]').addEventListener('click', () => { if (ended) close(); else finish(); });

  sfx.whistle();
  let last = performance.now();
  let raf = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!ended) {
      if (hold > 0) {
        hold -= dt * Math.min(speed, 2);
        if (hold <= 0) flash.className = 'flash';
      } else {
        minute = Math.min(90, minute + dt * speed * (90 / BASE_SECONDS));
        while (idx < r.events.length && r.events[idx].minute <= minute && hold <= 0) push(r.events[idx++], true);
        $('[data-clock]').textContent = `${Math.floor(minute)}'`;
        ($('[data-time]')).style.width = `${(minute / 90) * 100}%`;
        if (idx >= r.events.length && minute >= 90) finish();
      }
      // Ball drifts around midfield between highlights, leaning to the side with the ball.
      wander -= dt;
      if (wander <= 0 && hold <= 0) {
        wander = 0.5 + Math.random() * 0.6;
        const lean = Math.random() < pos ? 1 : -1;
        tx = 50 + lean * (8 + Math.random() * 28);
        ty = 18 + Math.random() * 64;
      }
      const k = 1 - Math.pow(0.02, dt);
      bx += (tx - bx) * k;
      by += (ty - by) * k;
      ball.style.left = `${bx}%`;
      ball.style.top = `${by}%`;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

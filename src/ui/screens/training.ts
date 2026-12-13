import { registerScreen } from '../app';
import { ICON, STAT_COLOR, card, coin, esc, head, toast, confetti } from '../components';
import { getState } from '../../core/state';
import { canUpgrade, upgradeWithCoins, upgradeWithPoint, teamRating } from '../../core/progression';
import { RARITY_INFO, STAT_LABEL, playerOverall, upgradeCost } from '../../data/players';
import { STAT_KEYS, type StatKey } from '../../core/types';
import { sfx } from '../../game/sound';

const HELP: Record<StatKey, string> = {
  speed: 'Course et accélération',
  shot: 'Puissance et précision des tirs',
  pass: 'Vitesse et précision des passes',
  defense: 'Tacles, interceptions, arrêts',
  stamina: 'Résistance à la fatigue',
};

let selected: string | null = null;

registerScreen('training', (ctx, route) => {
  const s0 = getState();
  if (route.name === 'training' && route.id) selected = route.id;
  if (!selected || !s0.squad.some((p) => p.id === selected)) {
    selected = (s0.squad.find((p) => p.trainPoints > 0) ?? s0.squad.find((p) => s0.lineup.includes(p.id)) ?? s0.squad[0]).id;
  }
  let flashKey: StatKey | null = null;

  const draw = () => {
    const s = getState();
    const order = [...s.squad].sort((a, b) => (s.lineup.includes(b.id) ? 1 : 0) - (s.lineup.includes(a.id) ? 1 : 0));
    const p = s.squad.find((x) => x.id === selected)!;
    const info = RARITY_INFO[p.rarity];
    const stripLeft = (ctx.root.querySelector('.picker') as HTMLElement | null)?.scrollLeft ?? 0;
    const top = ctx.root.scrollTop;
    ctx.root.innerHTML = `
      <div class="row mt8"><button class="icon-btn" data-back>${ICON.back}</button><h1 class="t-title grow" style="margin:0">Entraînement</h1></div>
      <div class="picker mt12">${order.map((x) => `<button class="pick ${x.id === p.id ? 'on' : ''}" data-sel="${x.id}">
        ${head(x)}${x.trainPoints > 0 ? `<span class="badge">${x.trainPoints}</span>` : ''}<small>${esc(x.name.split(' ').slice(-1)[0])}</small></button>`).join('')}</div>

      <div class="row mt8" style="align-items:flex-end;gap:16px">
        ${card(p, { size: 'md' })}
        <div class="grow">
          <div class="t-label">Note générale</div>
          <div class="num" data-ovr style="font-size:70px;font-style:italic;line-height:0.85">${playerOverall(p)}</div>
          <div class="t-small mt8">Plafond ${info.cap} · ${info.label}</div>
          <div class="t-small">Puissance d'équipe : <b>${teamRating()}</b></div>
          ${p.trainPoints > 0 ? `<span class="chip grass mt8">${ICON.bolt} ${p.trainPoints} point${p.trainPoints > 1 ? 's' : ''} gratuit${p.trainPoints > 1 ? 's' : ''}</span>` : ''}
        </div>
      </div>

      <div class="panel mt16" style="padding:2px 16px">
        ${STAT_KEYS.map((k) => {
          const v = p.stats[k];
          const capped = !canUpgrade(p, k);
          const cost = upgradeCost(v);
          return `<div class="stat ${flashKey === k ? 'flash' : ''}">
            <div class="sh"><div><div class="sn">${STAT_LABEL[k]}</div><div class="sd">${HELP[k]}</div></div><span class="sv">${v}<small> / ${info.cap}</small></span></div>
            <div class="bar"><i style="width:${v}%;background:${STAT_COLOR[k]};animation:none"></i><em style="left:${info.cap}%"></em></div>
            <div class="acts">${capped ? '<button class="btn sm off">Plafond atteint</button>' : `
              ${p.trainPoints > 0 ? `<button class="btn sm grass" data-pt="${k}">${ICON.plus} Point</button>` : ''}
              <button class="btn sm ${s.coins >= cost ? 'sun' : 'off'}" data-coin="${k}">${ICON.plus} ${coin(true)} ${cost}</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
      ${p.rarity !== 'legendary' ? '<p class="t-small mt12 center">Les cartes plus rares montent plus haut. Trouve-les dans ta Collection.</p>' : ''}
    `;
    const picker = ctx.root.querySelector('.picker') as HTMLElement;
    picker.scrollLeft = stripLeft;
    ctx.root.scrollTop = top;
    flashKey = null;

    ctx.root.querySelector('[data-back]')!.addEventListener('click', () => ctx.back());
    ctx.root.querySelectorAll<HTMLElement>('[data-sel]').forEach((b) => b.addEventListener('click', () => { selected = b.dataset.sel!; sfx.click(); draw(); }));
    const after = (k: StatKey, before: number) => {
      sfx.upgrade();
      flashKey = k;
      draw();
      const pl = getState().squad.find((x) => x.id === selected)!;
      if (playerOverall(pl) > before) {
        const o = ctx.root.querySelector('[data-ovr]') as HTMLElement;
        o.classList.add('pop');
        confetti(26, 0.3);
        toast(`${esc(pl.name)} passe à ${playerOverall(pl)}`, 'good');
      }
    };
    ctx.root.querySelectorAll<HTMLElement>('[data-coin]').forEach((b) => b.addEventListener('click', () => {
      const before = playerOverall(p);
      if (upgradeWithCoins(p.id, b.dataset.coin as StatKey)) after(b.dataset.coin as StatKey, before);
      else { sfx.error(); toast('Pas assez de pièces', 'bad'); }
    }));
    ctx.root.querySelectorAll<HTMLElement>('[data-pt]').forEach((b) => b.addEventListener('click', () => {
      const before = playerOverall(p);
      if (upgradeWithPoint(p.id, b.dataset.pt as StatKey)) after(b.dataset.pt as StatKey, before);
    }));
  };
  draw();
});

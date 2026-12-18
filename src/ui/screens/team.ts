import { talentOf, talentPower } from '../../core/talents';
import { talentIcon } from '../components';
import { registerScreen } from '../app';
import { ICON, STAT_COLOR, card, coins, confirmDialog, esc, listRow, sheet, toast } from '../components';
import { getState, findPlayer } from '../../core/state';
import { autoLineup, releasePlayer, sellValue, setLineupSlot, teamRating, MAX_SQUAD, recycleValue, recyclePlayer } from '../../core/progression';
import { LINEUP_SLOTS } from '../../data/world';
import { POSITION_LABEL, RARITY_INFO, STAT_LABEL, playerOverall, xpForLevel, MAX_LEVEL } from '../../data/players';
import { STAT_KEYS } from '../../core/types';
import { sfx } from '../../game/sound';
import { chemLine } from './prematch';
import { lineupPlayers } from '../../core/state';

const SLOT_POS: [number, number][] = [[50, 84], [22, 58], [78, 58], [50, 50], [50, 17]];

registerScreen('team', (ctx) => {
  const s = getState();
  const bench = s.squad.filter((p) => !s.lineup.includes(p.id)).sort((a, b) => playerOverall(b) - playerOverall(a));
  ctx.root.innerHTML = `
    <div class="row" style="justify-content:space-between;align-items:flex-end">
      <h1 class="t-title">Équipe</h1>
      <div style="text-align:right;margin-bottom:14px"><div class="num" style="font-size:40px;font-style:italic;line-height:0.85">${teamRating()}</div><div class="t-label">Puissance</div></div>
    </div>
    <div class="pitch"><div class="lines"></div><div class="box t"></div><div class="box b"></div>
      ${s.lineup.map((id, i) => {
        const p = findPlayer(id)!;
        const [x, y] = SLOT_POS[i];
        const off = p.pos !== LINEUP_SLOTS[i];
        return `<div class="slot" style="left:${x}%;top:${y}%">
          ${card(p, { size: 'sm', button: true, tp: true, attrs: `data-slot="${i}"`, tag: off ? `<span class="chip sun" style="height:24px;font-size:13px">Poste ${LINEUP_SLOTS[i]}</span>` : '' })}
        </div>`;
      }).join('')}
    </div>
    <div class="row mt12">
      <button class="btn grow" data-auto>${ICON.swap} Onze auto</button>
      <button class="btn grass grow" data-train>${ICON.bolt} Entraîner</button>
    </div>
    <div class="sec"><h2 class="t-h2">Collectif</h2><span class="t-label">Même pays = bonus</span></div>
    <div class="panel" style="padding:14px">${chemLine(lineupPlayers()).replace(' mt12', '').replace('t-small mt12', 't-small')}</div>
    <p class="t-small mt8">Touche un titulaire pour le remplacer. « Onze auto » tient compte des connexions.</p>

    <div class="sec"><h2 class="t-h2">Remplaçants</h2><span class="t-label">${s.squad.length}/${MAX_SQUAD}</span></div>
    ${bench.length ? `<div class="bench">${bench.map((p) => card(p, { size: 'md', button: true, tp: true, attrs: `data-p="${p.id}"` })).join('')}</div>`
    : `<div class="panel row"><div class="grow t-body">Aucun remplaçant. Recrute des joueurs dans ta collection.</div><button class="btn sm grass" data-recruit>Recruter</button></div>`}
  `;
  ctx.root.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.addEventListener('click', () => { sfx.click(); ctx.go({ name: 'player', id: b.dataset.p! }); }));
  ctx.root.querySelectorAll<HTMLElement>('[data-slot]').forEach((b) => b.addEventListener('click', () => { sfx.click(); slotSheet(Number(b.dataset.slot), ctx); }));
  ctx.root.querySelector('[data-auto]')!.addEventListener('click', () => { autoLineup(); sfx.upgrade(); toast('Meilleur onze aligné', 'good'); ctx.refresh(); });
  ctx.root.querySelector('[data-train]')!.addEventListener('click', () => ctx.go({ name: 'training' }));
  ctx.root.querySelector('[data-recruit]')?.addEventListener('click', () => ctx.go({ name: 'collection', tab: 'market' }));
});

function slotSheet(slot: number, ctx: { refresh: () => void; go: (r: never) => void }): void {
  const s = getState();
  const cur = findPlayer(s.lineup[slot])!;
  const want = LINEUP_SLOTS[slot];
  const options = s.squad.filter((p) => p.id !== cur.id)
    .sort((a, b) => (b.pos === want ? 1 : 0) - (a.pos === want ? 1 : 0) || playerOverall(b) - playerOverall(a));
  const m = sheet(`<div class="t-label">Poste : ${POSITION_LABEL[want]}</div><h2 class="t-title">${esc(cur.name)}</h2>
    <button class="btn block" data-see>Voir la fiche</button>
    <div class="sec"><h2 class="t-h2">Remplacer par</h2></div>
    ${options.map((p) => listRow(p, s.lineup.includes(p.id) ? '<span class="chip">Échange</span>' : p.pos === want ? '<span class="chip grass">Idéal</span>' : '', `data-pick="${p.id}"`)).join('') || '<div class="empty">Aucun autre joueur.</div>'}`);
  m.el.querySelector('[data-see]')!.addEventListener('click', () => { m.close(); (ctx.go as (r: unknown) => void)({ name: 'player', id: cur.id }); });
  m.el.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    setLineupSlot(slot, b.dataset.pick!);
    sfx.click();
    m.close();
    ctx.refresh();
  }));
}

registerScreen('player', (ctx, route) => {
  if (route.name !== 'player') return;
  const p = findPlayer(route.id);
  if (!p) { ctx.back(); return; }
  const s = getState();
  const info = RARITY_INFO[p.rarity];
  const slot = s.lineup.indexOf(p.id);
  const need = xpForLevel(p.level);
  const maxed = p.level >= MAX_LEVEL;
  const tal = talentOf(p);
  ctx.root.innerHTML = `
    <div class="row mt8"><button class="icon-btn" data-back>${ICON.back}</button><div class="t-label grow">${info.label} · ${POSITION_LABEL[p.pos]}</div>${slot >= 0 ? '<span class="chip grass">Titulaire</span>' : ''}</div>
    <div class="center mt16" style="display:flex;justify-content:center">${card(p, { size: 'lg', tp: true })}</div>

    ${tal ? `<div class="panel mt24 talent-panel" style="--tc:${tal.color}"><div class="big-ic">${talentIcon(tal.id)}</div>
      <div class="grow"><div class="t-label">Talent</div><div class="t-h2">${esc(tal.name)}</div><div class="t-small">${esc(tal.desc)} · <b>${talentPower(p)}</b>${slot < 0 ? ' · actif seulement s\'il est titulaire' : ''}</div></div></div>`
      : p.rarity === 'common' ? `<p class="t-small center mt16">Les joueurs rares, épiques et légendaires ont un talent qui pèse sur les matchs.</p>` : ''}

    <div class="panel mt24">
      <div class="row" style="justify-content:space-between"><span class="t-h2">Niveau ${p.level}</span><span class="t-small">${maxed ? 'Niveau max' : `${p.xp} / ${need} XP`}</span></div>
      <div class="bar mt8"><i style="width:${maxed ? 100 : (p.xp / need) * 100}%;background:var(--sky-d)"></i></div>
      <div class="kpis mt16">
        <div class="kpi"><b>${p.matches}</b><small>Matchs</small></div>
        <div class="kpi"><b>${p.goals}</b><small>Buts</small></div>
        <div class="kpi"><b>${info.cap}</b><small>Plafond</small></div>
      </div>
    </div>

    <div class="sec"><h2 class="t-h2">Statistiques</h2></div>
    <div class="panel" style="padding:4px 16px">
      ${STAT_KEYS.map((k) => `<div class="stat"><div class="sh"><span class="sn">${STAT_LABEL[k]}</span><span class="sv">${p.stats[k]}<small> / ${info.cap}</small></span></div>
        <div class="bar"><i style="width:${p.stats[k]}%;background:${STAT_COLOR[k]}"></i><em style="left:${info.cap}%"></em></div></div>`).join('')}
    </div>

    <button class="btn coral big block mt24" data-upgrade>${ICON.bolt} Améliorer${p.trainPoints > 0 ? ` · ${p.trainPoints} pts` : ''}</button>
    <div class="row mt12">
      <button class="btn grow" data-lineup>${slot >= 0 ? 'Changer de poste' : 'Titulariser'}</button>
      <button class="btn grow ${slot >= 0 ? 'off' : ''}" data-release>Libérer · ${coins(sellValue(p))}</button>
    </div>
    ${slot < 0 ? `<button class="btn sky block mt12" data-recycle>${ICON.bolt} Recycler en expérience · +${recycleValue(p)} XP</button>
    <p class="t-small mt8">Le joueur quitte le club et donne son expérience à un coéquipier de ton choix.</p>` : ''}
  `;
  ctx.root.querySelector('[data-back]')!.addEventListener('click', () => ctx.back());
  ctx.root.querySelector('[data-upgrade]')!.addEventListener('click', () => ctx.go({ name: 'training', id: p.id }));
  ctx.root.querySelector('[data-lineup]')!.addEventListener('click', () => {
    const m = sheet(`<h2 class="t-title">Choisir un poste</h2>${LINEUP_SLOTS.map((pos, i) => {
      const occ = findPlayer(getState().lineup[i])!;
      return listRow(occ, pos === p.pos ? '<span class="chip grass">Idéal</span>' : `<span class="chip">${pos}</span>`, `data-s="${i}"`);
    }).join('')}<p class="t-small">Le joueur choisi prend la place de celui que tu touches.</p>`);
    m.el.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.addEventListener('click', () => {
      setLineupSlot(Number(b.dataset.s), p.id);
      m.close();
      toast(`${esc(p.name)} est titulaire`, 'good');
      ctx.refresh();
    }));
  });
  ctx.root.querySelector('[data-recycle]')?.addEventListener('click', () => {
    const xp = recycleValue(p);
    const st = getState();
    const targets = st.squad.filter((x) => x.id !== p.id && x.level < MAX_LEVEL)
      .sort((a, b) => (st.lineup.includes(b.id) ? 1 : 0) - (st.lineup.includes(a.id) ? 1 : 0) || playerOverall(b) - playerOverall(a));
    const m = sheet(`<h2 class="t-title">Donner +${xp} XP à…</h2>
      ${targets.map((t) => listRow(t, `<span class="chip ${st.lineup.includes(t.id) ? 'grass' : ''}">${st.lineup.includes(t.id) ? 'Titulaire' : `Niv ${t.level}`}</span>`, `data-tg="${t.id}"`)).join('')}
      <p class="t-small">${esc(p.name)} quittera le club.</p>`);
    m.el.querySelectorAll<HTMLElement>('[data-tg]').forEach((b) => b.addEventListener('click', () => {
      const res = recyclePlayer(p.id, b.dataset.tg!);
      m.close();
      if (typeof res === 'string') { toast(res, 'bad'); return; }
      const t = findPlayer(b.dataset.tg!)!;
      sfx.upgrade();
      toast(`${esc(t.name)} : +${res.xp} XP${res.levels ? ` · +${res.levels} niveau${res.levels > 1 ? 'x' : ''}` : ''}`, 'good');
      ctx.go({ name: 'player', id: t.id });
    }));
  });
  ctx.root.querySelector('[data-release]')!.addEventListener('click', async () => {
    const ok = await confirmDialog('Libérer ce joueur ?', `${esc(p.name)} quittera le club. Tu récupères ${sellValue(p)} pièces.`, 'Libérer');
    if (!ok) return;
    const err = releasePlayer(p.id);
    if (err) { toast(err, 'bad'); return; }
    sfx.coin();
    toast(`${esc(p.name)} a quitté le club`);
    ctx.back();
  });
});

/** Chest slots row (home) and the chest opening ceremony. */
import { CHESTS, chestSlots, chestState, isUnlocking, openChest, skipCost, startUnlock, type Chest } from '../core/chests';
import { getState } from '../core/state';
import { chestSvg } from './art';
import { ICON, card, coin, confetti, countUp, esc, flyCoins, haptic, sheet, toast } from './components';
import { sfx } from '../game/sound';
import type { ScreenCtx } from './app';

const STARS = { bronze: 1, silver: 2, gold: 3, legend: 4 } as const;

export function fmtLeft(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')}`;
  if (m > 0) return `${m} min ${String(s).padStart(2, '0')}`;
  return `${s} s`;
}

function slotHtml(c: Chest | null, i: number, busy: boolean): string {
  if (!c) return `<div class="cslot empty"><span>Emplacement libre</span></div>`;
  const def = CHESTS[c.kind];
  const st = chestState(c);
  const label = st === 'ready' ? 'Ouvrir !' : st === 'unlocking' ? `<span data-left="${c.id}">${fmtLeft(c.unlockAt! - Date.now())}</span>` : busy ? `${def.minutes >= 60 ? `${def.minutes / 60} h` : `${def.minutes} min`}` : 'Débloquer';
  return `<button class="cslot ${st} k-${c.kind}" data-chest="${c.id}" style="--cc:${def.color};animation-delay:${i * 0.05}s">
    <div class="cart">${chestSvg(def.color, def.dark, false, STARS[c.kind])}</div>
    <span class="cl">${label}</span>
  </button>`;
}

export function chestRow(): string {
  const busy = isUnlocking();
  return `<div class="cslots">${chestSlots().map((c, i) => slotHtml(c, i, busy)).join('')}</div>`;
}

let ticker = 0;
export function bindChests(root: HTMLElement, ctx: ScreenCtx): void {
  clearInterval(ticker);
  ticker = window.setInterval(() => {
    if (!root.isConnected) { clearInterval(ticker); return; }
    let refresh = false;
    root.querySelectorAll<HTMLElement>('[data-left]').forEach((el) => {
      const c = chestSlots().find((x) => x?.id === el.dataset.left);
      if (!c || c.unlockAt === null) return;
      const left = c.unlockAt - Date.now();
      if (left <= 0) refresh = true; else el.textContent = fmtLeft(left);
    });
    if (refresh) ctx.refresh();
  }, 1000);
  root.querySelectorAll<HTMLElement>('[data-chest]').forEach((b) => b.addEventListener('click', () => {
    const c = chestSlots().find((x) => x?.id === b.dataset.chest);
    if (!c) return;
    sfx.click();
    if (chestState(c) === 'ready') ceremony(c, false, ctx);
    else chestSheet(c, ctx);
  }));
}

function chestSheet(c: Chest, ctx: ScreenCtx): void {
  const def = CHESTS[c.kind];
  const st = chestState(c);
  const busy = isUnlocking();
  const cost = skipCost(c);
  const m = sheet(`<div class="center">
      <div class="chest-big bob">${chestSvg(def.color, def.dark, false, STARS[c.kind])}</div>
      <h2 class="t-title">${def.label}</h2>
      <p class="t-body">${st === 'unlocking' ? `Ouverture dans <b>${fmtLeft(c.unlockAt! - Date.now())}</b>` : `Se débloque en <b>${fmtLeft(def.minutes * 60_000)}</b>`}</p>
    </div>
    <div class="panel mt16 contents">
      <div class="row"><span class="grow">Pièces</span><b>${coin(true)} beaucoup</b></div>
      <div class="row"><span class="grow">Cartes</span><b>${def.cards.n} joueur${def.cards.n > 1 ? 's' : ''}${c.kind === 'legend' ? ' épique ou légendaire' : c.kind === 'gold' ? ' rare ou mieux' : ''}</b></div>
      <div class="row"><span class="grow">Expérience</span><b>tout le onze</b></div>
    </div>
    <div class="col mt16">
      ${st === 'locked' && !busy ? `<button class="btn grass big block" data-start>${ICON.play} Lancer le déblocage</button>` : ''}
      ${st === 'locked' && busy ? `<p class="t-small center">Un autre coffre est déjà en cours d'ouverture.</p>` : ''}
      <button class="btn sun block ${getState().coins < cost ? 'off' : ''}" data-skip>Ouvrir maintenant · ${coin(true)} ${cost}</button>
    </div>`, { center: true });
  m.el.querySelector('[data-start]')?.addEventListener('click', () => {
    const err = startUnlock(c.id);
    m.close();
    if (err) toast(err, 'bad'); else { sfx.upgrade(); ctx.refresh(); }
  });
  m.el.querySelector('[data-skip]')!.addEventListener('click', () => {
    if (getState().coins < cost) { toast('Pas assez de pièces', 'bad'); sfx.error(); return; }
    m.close();
    setTimeout(() => ceremony(c, true, ctx), 180);
  });
}

/** Tap-to-open ceremony: the chest shakes, bursts, then rewards pop out one by one. */
function ceremony(c: Chest, pay: boolean, ctx: ScreenCtx): void {
  const def = CHESTS[c.kind];
  const res = openChest(c.id, pay);
  if (typeof res === 'string') { toast(res, 'bad'); return; }
  const el = document.createElement('div');
  el.className = `ceremony k-${c.kind}`;
  el.innerHTML = `<div class="rays" style="--rc:${def.color}"></div>
    <div class="cer-title">${def.label}</div>
    <div class="cer-chest" data-chest-art>${chestSvg(def.color, def.dark, false, STARS[c.kind])}</div>
    <div class="cer-hint" data-hint>Touche pour ouvrir</div>
    <div class="cer-rewards" data-rw></div>
    <button class="btn grass big cer-btn" data-done style="display:none">Super !</button>`;
  document.body.appendChild(el);
  const art = el.querySelector('[data-chest-art]') as HTMLElement;
  const rw = el.querySelector('[data-rw]') as HTMLElement;
  let step = 0;
  const steps: (() => void)[] = [];
  steps.push(() => {
    art.classList.add('opening-now');
    sfx.kick();
    haptic(30);
    setTimeout(() => {
      art.innerHTML = chestSvg(def.color, def.dark, true, STARS[c.kind]);
      art.classList.remove('opening-now');
      art.classList.add('opened');
      el.classList.add('lit');
      sfx.reveal(c.kind === 'legend' ? 3 : c.kind === 'gold' ? 2 : 1);
      confetti(c.kind === 'bronze' ? 60 : 140, 0.35);
      next();
    }, 520);
  });
  steps.push(() => {
    const row = document.createElement('div');
    row.className = 'cer-item coins';
    row.innerHTML = `${coin()}<b data-n>0</b>`;
    rw.appendChild(row);
    countUp(row.querySelector('[data-n]') as HTMLElement, 0, res.coins + res.converted, 700, (n) => `+${n}`);
    setTimeout(() => flyCoins(row, 12), 300);
    if (res.converted) {
      const note = document.createElement('div');
      note.className = 't-small center';
      note.textContent = `Effectif complet : cartes converties en pièces`;
      rw.appendChild(note);
    }
  });
  steps.push(() => {
    const row = document.createElement('div');
    row.className = 'cer-item xp';
    row.innerHTML = `${ICON.bolt}<b>+${res.xp} XP</b><span>pour tout le onze</span>`;
    rw.appendChild(row);
    sfx.upgrade();
  });
  for (const p of res.cards) {
    steps.push(() => {
      let wrapCards = rw.querySelector('.cer-cards') as HTMLElement | null;
      if (!wrapCards) { wrapCards = document.createElement('div'); wrapCards.className = 'cer-cards'; rw.appendChild(wrapCards); }
      const row = document.createElement('div');
      row.className = 'cer-card';
      row.innerHTML = card(p, { size: 'md' }) + `<div class="cer-name">${esc(p.name)}</div>`;
      wrapCards.appendChild(row);
      sfx.reveal(['common', 'rare', 'epic', 'legendary'].indexOf(p.rarity));
      if (p.rarity === 'legendary' || p.rarity === 'epic') confetti(100, 0.45);
    });
  }
  const next = () => {
    if (step >= steps.length) {
      (el.querySelector('[data-hint]') as HTMLElement).style.display = 'none';
      (el.querySelector('[data-done]') as HTMLElement).style.display = '';
      return;
    }
    steps[step++]();
    (el.querySelector('[data-hint]') as HTMLElement).textContent = step >= steps.length ? '' : 'Touche pour continuer';
  };
  el.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-done]')) { el.classList.add('closing'); setTimeout(() => { el.remove(); ctx.refresh(); }, 220); return; }
    if (step === 0 || !art.classList.contains('opening-now')) next();
  });
  // Opening the chest on tap; auto-start for impatient fingers after a moment.
  art.classList.add('shake');
}

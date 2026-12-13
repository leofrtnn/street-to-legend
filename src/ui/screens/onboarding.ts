import { registerScreen } from '../app';
import { card, esc, toast, confetti, kitFrom } from '../components';
import { crestSvg, hexOf } from '../art';
import { newGame } from '../../core/state';
import { createPlayer, mulberry32 } from '../../data/players';
import { REAL_PLAYERS, makeReal } from '../../data/realPlayers';
import { sfx } from '../../game/sound';

const COLORS: [number, number][] = [
  [0x2f9e44, 0xffffff], [0xff6b4a, 0xffffff], [0x8fd3f4, 0x10291f], [0xffc93c, 0x10291f], [0x0e3b2e, 0xffc93c], [0xffffff, 0xff6b4a],
  [0x1c7fb8, 0xffffff], [0xe63946, 0xffc93c], [0x10291f, 0x8fd3f4], [0xf4a261, 0x0e3b2e], [0x7b5cd6, 0xffffff], [0xffffff, 0x2f9e44],
];

registerScreen('onboarding', (ctx) => {
  let sel = 0;
  let name = '';
  const rng = mulberry32(42);
  const demo = ['Jude Bellingham', 'Kylian Mbappé', 'Erling Haaland'].map((n, i) => {
    const rp = REAL_PLAYERS.find((x) => x.name === n)!;
    return makeReal(createPlayer({ id: `demo${i}`, rng, rarity: rp.rarity, pos: rp.pos }), rp, rng);
  });

  const draw = () => {
    const [c1, c2] = COLORS[sel];
    const kit = kitFrom(c1, c2);
    ctx.root.innerHTML = `<div class="onb">
      <div class="wordmark"><div class="w1">STREET TO</div><div class="w2">LEGE<span>N</span>D</div></div>
      <div class="onb-art">${demo.map((p) => `<div class="fig">${card(p, { size: 'md', kit })}</div>`).join('')}</div>
      <p class="t-body center" style="margin-bottom:22px">Du city stade à la Coupe du monde.<br>Monte ton club, collectionne tes joueurs.</p>
      <div class="panel">
        <div class="row" style="gap:14px;align-items:flex-end">
          <div style="width:62px;height:70px;flex:none" data-crest>${crestSvg(name || 'FC Bitume', c1, c2)}</div>
          <div class="field grow"><label class="t-label">Nom du club</label><input maxlength="20" placeholder="FC BITUME" data-name value="${esc(name)}"></div>
        </div>
        <div class="t-label mt16" style="margin-bottom:8px">Couleurs du maillot</div>
        <div class="swatches">${COLORS.map(([a, b], i) => `<button data-c="${i}" class="${i === sel ? 'on' : ''}" aria-label="Couleur ${i + 1}"><span style="background:${hexOf(a)}"></span><span style="background:${hexOf(b)}"></span></button>`).join('')}</div>
        <button class="btn coral big block mt24" data-start>Créer mon club</button>
      </div>
    </div>`;
    const input = ctx.root.querySelector('[data-name]') as HTMLInputElement;
    input.addEventListener('input', () => {
      name = input.value;
      (ctx.root.querySelector('[data-crest]') as HTMLElement).innerHTML = crestSvg(name.trim() || 'FC Bitume', c1, c2);
    });
    ctx.root.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => b.addEventListener('click', () => {
      sel = Number(b.dataset.c);
      sfx.click();
      const top = ctx.root.scrollTop;
      draw();
      ctx.root.scrollTop = top;
    }));
    ctx.root.querySelector('[data-start]')!.addEventListener('click', () => {
      const clubName = name.trim() || 'FC Bitume';
      newGame(clubName, c1, c2);
      sfx.win();
      confetti(120, 0.4);
      toast('Bienvenue au quartier. Ton équipe t\'attend.', 'good');
      ctx.go({ name: 'home' });
    });
  };
  draw();
});

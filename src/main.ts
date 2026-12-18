import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/800-italic.css';
import '@fontsource/barlow-condensed/900-italic.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import './ui/styles.css';
import { initApp, go } from './ui/app';
import './ui/screens/onboarding';
import './ui/screens/home';
import './ui/screens/team';
import './ui/screens/training';
import './ui/screens/collection';
import './ui/screens/progress';
import { load, getState } from './core/state';
import { setSoundEnabled } from './game/sound';

const app = document.getElementById('app')!;
initApp(app);

const saved = load();
if (saved) {
  setSoundEnabled(getState().settings.sound);
  go({ name: 'home' }, false);
} else {
  go({ name: 'onboarding' }, false);
}

// Prevent pinch-zoom / double-tap zoom on iOS Safari.
document.addEventListener('gesturestart', (e) => e.preventDefault());

// Warm up the fonts used by the match canvas (Phaser text needs them loaded before drawing).
if (document.fonts && document.fonts.load) {
  ['800 20px "Barlow Condensed"', 'italic 900 20px "Barlow Condensed"', 'italic 800 20px "Barlow Condensed"', '700 20px "Barlow Condensed"'].forEach((f) => {
    document.fonts.load(f).catch(() => undefined);
  });
}

// Splash: shown at least ~1 s, then fades once the fonts are ready.
const splash = document.getElementById('splash');
if (splash) {
  const t0 = performance.now();
  const hide = () => {
    const wait = Math.max(0, 1050 - (performance.now() - t0));
    setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 500); }, wait);
  };
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(hide, hide);
}

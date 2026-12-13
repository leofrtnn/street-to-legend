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

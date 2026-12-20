import { registerSW } from 'virtual:pwa-register';
import './style.css';
import { locale, t } from './i18n';
import { savesSettled } from './storage/db';
import { h } from './ui/dom';
import { listenForInstall } from './ui/install';
import { playView, type View } from './ui/play';
import { settingsView } from './ui/settings';
import { statsView } from './ui/stats';
import { keepScreenOn } from './ui/wake-lock';

const ROUTES = ['play', 'stats', 'settings'] as const;
type Route = (typeof ROUTES)[number];

const app = document.querySelector<HTMLElement>('#app')!;
let view: View | undefined;
let updateReady = false;

const updateApp = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateReady = true;
  },
  onRegisteredSW(_url, registration) {
    // An installed app can stay open for days, so look for updates whenever it is reopened.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => undefined);
    });
  },
});

// Update unnoticed while the app is in the background.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void applyUpdate();
});

/** Activates a waiting update, which reloads the page. Never interrupts a round or a save. */
async function applyUpdate(): Promise<void> {
  if (!updateReady) return;
  await savesSettled();
  if (!updateReady || document.body.classList.contains('running')) return;
  updateReady = false;
  void updateApp(true);
}

function currentRoute(): Route {
  const name = location.hash.replace(/^#\/?/, '');
  return ROUTES.find((route) => route === name) ?? 'play';
}

function setRunning(running: boolean): void {
  document.body.classList.toggle('running', running);
  keepScreenOn(running);
}

function render(): void {
  view?.destroy?.();
  const route = currentRoute();
  document.documentElement.lang = locale();
  if (route === 'play') view = playView(setRunning);
  else if (route === 'stats') view = statsView();
  else view = settingsView(render);
  app.replaceChildren(
    h('header', {},
      h('span', { class: 'brand' }, 'Stone Recall'),
      h('nav', {}, ...ROUTES.map((name) =>
        h('a', { href: `#/${name}`, 'aria-current': name === route && 'page' }, t(name))))),
    h('main', {}, view.element),
  );
}

listenForInstall();
window.addEventListener('hashchange', () => {
  render();
  void applyUpdate();
});
render();

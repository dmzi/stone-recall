import { INSTALL_HINT_AFTER_ROUNDS } from '../config';
import { t } from '../i18n';
import { countRounds } from '../storage/db';
import { h } from './dom';

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const DISMISSED_KEY = 'stone-recall:install-dismissed';
let promptEvent: InstallPromptEvent | undefined;

export function listenForInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    promptEvent = event as InstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => (promptEvent = undefined));
}

function isDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return true;
  }
}

/** A hint, or null if it does not apply: too early, dismissed, installed or unsupported. */
export async function installHint(): Promise<HTMLElement | null> {
  const isIos = /iPhone|iPad/.test(navigator.userAgent);
  if (matchMedia('(display-mode: standalone)').matches || isDismissed() || (!promptEvent && !isIos)) return null;
  if ((await countRounds()) < INSTALL_HINT_AFTER_ROUNDS) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    hint.remove();
  };
  const install = async () => {
    hint.remove();
    await promptEvent?.prompt();
    promptEvent = undefined;
  };
  const hint = h('aside', { class: 'card hint' },
    h('p', {}, t(promptEvent ? 'installHint' : 'installIos')),
    h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: dismiss }, t('dismiss')),
      promptEvent && h('button', { type: 'button', class: 'primary', onclick: install }, t('install')),
    ),
  );
  return hint;
}

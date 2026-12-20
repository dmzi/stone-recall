/** Keeps the screen on while wanted. Browsers without support simply ignore it. */
let wanted = false;
let lock: WakeLockSentinel | undefined;

async function acquire(): Promise<void> {
  if (!wanted || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
  try {
    const acquired = await navigator.wakeLock?.request('screen');
    if (wanted) lock = acquired;
    else await acquired?.release();
  } catch {
    // Refused, for example in battery saver mode.
  }
}

export function keepScreenOn(on: boolean): void {
  wanted = on;
  if (on) void acquire();
  else {
    void lock?.release().catch(() => undefined);
    lock = undefined;
  }
}

// The browser drops the lock whenever the app goes to the background.
document.addEventListener('visibilitychange', () => void acquire());

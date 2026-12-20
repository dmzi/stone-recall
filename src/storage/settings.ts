import { BOARD_SIZES, DEFAULTS, MEMORIZE_STEPS, STONE_RANGES, type BoardSize } from '../config';
import { LANGUAGE_CODES, type LanguageCode } from '../i18n/languages';

export type Language = 'auto' | LanguageCode;

export interface Settings {
  boardSize: BoardSize;
  /** Each round picks a random number of stones from minStones to maxStones. */
  minStones: number;
  maxStones: number;
  memorizeSeconds: number;
  language: Language;
}

const KEY = 'stone-recall:settings';

function clamp(value: unknown, range: { min: number; max: number }, fallback: number): number {
  const number = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(range.max, Math.max(range.min, number));
}

function nearestStep(value: unknown): number {
  const wanted = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULTS.memorizeSeconds;
  return MEMORIZE_STEPS.reduce((best, step) => (Math.abs(step - wanted) < Math.abs(best - wanted) ? step : best));
}

/** Turns anything, including outdated or damaged data, into valid settings. */
export function normalizeSettings(raw: unknown): Settings {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  const boardSize = BOARD_SIZES.find((size) => size === input.boardSize) ?? DEFAULTS.boardSize;
  const range = STONE_RANGES[boardSize];
  const minStones = clamp(input.minStones, range, DEFAULTS.minStones);
  return {
    boardSize,
    minStones,
    maxStones: clamp(input.maxStones, { min: minStones, max: range.max }, DEFAULTS.maxStones),
    memorizeSeconds: nearestStep(input.memorizeSeconds),
    language: LANGUAGE_CODES.find((code) => code === input.language) ?? 'auto',
  };
}

function load(): Settings {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return normalizeSettings(null);
  }
}

let current = load();

export const getSettings = (): Settings => current;

export function updateSettings(change: Partial<Settings>): Settings {
  current = normalizeSettings({ ...current, ...change });
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage blocked: settings still apply until the page is closed.
  }
  return current;
}

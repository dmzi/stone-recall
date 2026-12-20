import { getSettings } from '../storage/settings';
import { de } from './de';
import { en, type Messages } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { ja } from './ja';
import { ko } from './ko';
import { matchLanguage, type LanguageCode } from './languages';
import { pl } from './pl';
import { pt } from './pt';
import { ru } from './ru';
import { zhHans } from './zh-Hans';
import { zhHant } from './zh-Hant';

export const MESSAGES: Record<LanguageCode, Messages> = {
  de, en, es, fr, it, pl, pt, ru, ko, ja, 'zh-Hans': zhHans, 'zh-Hant': zhHant,
};

export function locale(): LanguageCode {
  const { language } = getSettings();
  if (language !== 'auto') return language;
  return matchLanguage(navigator.languages);
}

export function t(key: keyof Messages, values: Record<string, string | number> = {}): string {
  const text = MESSAGES[locale()][key];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

export const formatPercent = (value: number): string =>
  new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 0 }).format(value);

/** Whole seconds, with minutes from 60 on: "45 s", "2 min", "1 min 30 s". */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes && t('minutes', { n: minutes }), (rest || !minutes) && t('seconds', { n: rest })]
    .filter(Boolean)
    .join(' ');
}

/** Like formatDuration, but with tenths below one minute. */
export function formatMilliseconds(ms: number): string {
  if (ms >= 59_950) return formatDuration(Math.round(ms / 1000));
  const tenths = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  return t('seconds', { n: new Intl.NumberFormat(locale(), tenths).format(ms / 1000) });
}

export const formatDate = (ms: number): string =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'short', timeStyle: 'short' }).format(ms);

export const formatRange = (min: number, max: number): string => (min === max ? String(min) : `${min}–${max}`);

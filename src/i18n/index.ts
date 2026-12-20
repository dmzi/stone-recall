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

export const formatSeconds = (ms: number): string =>
  t('seconds', {
    n: new Intl.NumberFormat(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000),
  });

export const formatDate = (ms: number): string =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'short', timeStyle: 'short' }).format(ms);

export const formatRange = (min: number, max: number): string => (min === max ? String(min) : `${min}–${max}`);

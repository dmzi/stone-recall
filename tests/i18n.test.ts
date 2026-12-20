import { expect, it } from 'vitest';
import { MESSAGES } from '../src/i18n';
import { en } from '../src/i18n/en';
import { LANGUAGE_CODES, matchLanguage } from '../src/i18n/languages';

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

it.each(LANGUAGE_CODES)('%s has every text with the right placeholders', (code) => {
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    expect(MESSAGES[code][key].trim(), key).not.toBe('');
    expect(placeholders(MESSAGES[code][key]), key).toEqual(placeholders(en[key]));
  }
});

it('picks the best language from the browser preferences', () => {
  expect(matchLanguage(['de-AT'])).toBe('de');
  expect(matchLanguage(['sv-SE', 'pt-BR', 'en'])).toBe('pt');
  expect(matchLanguage(['zh-CN'])).toBe('zh-Hans');
  expect(matchLanguage(['zh-TW'])).toBe('zh-Hant');
  expect(matchLanguage(['zh-HK'])).toBe('zh-Hant');
  expect(matchLanguage(['sv-SE', 'not a tag'])).toBe('en');
  expect(matchLanguage([])).toBe('en');
});

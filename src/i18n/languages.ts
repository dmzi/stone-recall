/**
 * Every supported language with its name in that language, as shown in the settings.
 * To add one: add it here, create its message file and register that in index.ts.
 */
export const LANGUAGES = {
  de: 'Deutsch',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  pl: 'Polski',
  pt: 'Português',
  ru: 'Русский',
  ko: '한국어',
  ja: '日本語',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
} as const;

export type LanguageCode = keyof typeof LANGUAGES;

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as LanguageCode[];

/** Language and usual script, e.g. "zh-TW" becomes "zh-Hant". */
function languageAndScript(tag: string): string | undefined {
  try {
    const { language, script } = new Intl.Locale(tag).maximize();
    return `${language}-${script}`;
  } catch {
    return undefined;
  }
}

/** First supported language from a list of preferences, otherwise English. */
export function matchLanguage(preferences: readonly string[]): LanguageCode {
  for (const preference of preferences) {
    const wanted = languageAndScript(preference);
    const code = wanted && LANGUAGE_CODES.find((known) => languageAndScript(known) === wanted);
    if (code) return code;
  }
  return 'en';
}

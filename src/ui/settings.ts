import { BOARD_SIZES, MEMORIZE_STEPS, STONE_RANGES } from '../config';
import { formatDuration, formatRange, t } from '../i18n';
import { LANGUAGE_CODES, LANGUAGES } from '../i18n/languages';
import { getSettings, updateSettings, type Language } from '../storage/settings';
import { h } from './dom';
import { rangeSlider } from './range-slider';
import type { View } from './play';

function dropdown<T extends string | number>(
  label: string,
  options: { value: T; label: string; lang?: string }[],
  selected: T,
  onSelect: (value: T) => void,
): HTMLElement {
  const select = h('select', { onchange: () => onSelect(options[select.selectedIndex]!.value) },
    ...options.map(({ value, label: text, lang }) => h('option', { value, lang, selected: value === selected }, text)));
  return h('label', { class: 'card select' }, h('span', {}, label), select);
}

function slider(
  label: string,
  range: { min: number; max: number },
  value: number,
  format: (value: number) => string,
  onInput: (value: number) => void,
): HTMLElement {
  const output = h('output', {}, format(value));
  const input = h('input', {
    type: 'range', min: range.min, max: range.max, value, 'aria-valuetext': format(value),
    oninput: () => {
      const next = Number(input.value);
      output.textContent = format(next);
      input.setAttribute('aria-valuetext', format(next));
      onInput(next);
    },
  });
  return h('label', { class: 'card slider' }, h('span', {}, label, output), input);
}

export function settingsView(onLanguageChange: () => void): View {
  const root = h('section', { class: 'page' });

  function stones(): HTMLElement {
    const { boardSize, minStones, maxStones } = getSettings();
    return rangeSlider(t('stoneCount'), STONE_RANGES[boardSize], [minStones, maxStones], formatRange, (min, max) =>
      updateSettings({ minStones: min, maxStones: max }));
  }

  const { boardSize, memorizeSeconds, language } = getSettings();
  let stoneSlider = stones();
  root.append(
    h('h1', {}, t('settings')),
    dropdown(t('boardSize'), BOARD_SIZES.map((n) => ({ value: n, label: `${n}×${n}` })), boardSize, (n) => {
      updateSettings({ boardSize: n });
      const next = stones();
      stoneSlider.replaceWith(next);
      stoneSlider = next;
    }),
    stoneSlider,
    slider(t('memorizeTime'), { min: 0, max: MEMORIZE_STEPS.length - 1 }, MEMORIZE_STEPS.indexOf(memorizeSeconds),
      (step) => formatDuration(MEMORIZE_STEPS[step]!),
      (step) => updateSettings({ memorizeSeconds: MEMORIZE_STEPS[step]! })),
    dropdown<Language>(t('language'), [
      { value: 'auto', label: t('automatic') },
      ...LANGUAGE_CODES.map((code) => ({ value: code, label: LANGUAGES[code], lang: code })),
    ], language, (value) => {
      updateSettings({ language: value });
      onLanguageChange();
    }),
    h('p', { class: 'muted' }, t('localOnly')),
    h('p', { class: 'muted' }, t('version', { version: __APP_VERSION__ })),
  );
  return { element: root };
}

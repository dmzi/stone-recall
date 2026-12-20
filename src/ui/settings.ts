import { BOARD_SIZES, MEMORIZE_SECONDS, STONE_RANGES } from '../config';
import { formatRange, t } from '../i18n';
import { LANGUAGE_CODES, LANGUAGES } from '../i18n/languages';
import { getSettings, updateSettings, type Language } from '../storage/settings';
import { h } from './dom';
import { rangeSlider } from './range-slider';
import type { View } from './play';

function choice<T extends number>(
  legend: string,
  options: { value: T; label: string }[],
  selected: T,
  onSelect: (value: T) => void,
): HTMLElement {
  return h('fieldset', { class: 'card' },
    h('legend', {}, legend),
    h('div', { class: 'segments' },
      ...options.map(({ value, label }) =>
        h('label', {},
          h('input', { type: 'radio', name: legend, checked: value === selected, onchange: () => onSelect(value) }),
          h('span', {}, label)))),
  );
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
  const languageSelect = h('select', {
    onchange: () => {
      updateSettings({ language: languageSelect.value as Language });
      onLanguageChange();
    },
  },
    h('option', { value: 'auto', selected: language === 'auto' }, t('automatic')),
    ...LANGUAGE_CODES.map((code) =>
      h('option', { value: code, lang: code, selected: code === language }, LANGUAGES[code])));
  root.append(
    h('h1', {}, t('settings')),
    choice(t('boardSize'), BOARD_SIZES.map((n) => ({ value: n, label: `${n}×${n}` })), boardSize, (n) => {
      updateSettings({ boardSize: n });
      const next = stones();
      stoneSlider.replaceWith(next);
      stoneSlider = next;
    }),
    stoneSlider,
    slider(t('memorizeTime'), MEMORIZE_SECONDS, memorizeSeconds, (n) => t('seconds', { n }),
      (n) => updateSettings({ memorizeSeconds: n })),
    h('label', { class: 'card select' }, h('span', {}, t('language')), languageSelect),
    h('p', { class: 'muted' }, t('localOnly')),
    h('p', { class: 'muted' }, t('version', { version: __APP_VERSION__ })),
  );
  return { element: root };
}

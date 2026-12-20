import type { RoundRecord } from '../game/round';
import { computeStats } from '../game/stats';
import { formatDate, formatDuration, formatMilliseconds, formatPercent, t } from '../i18n';
import { loadRounds } from '../storage/db';
import { h } from './dom';
import type { View } from './play';

const LATEST = 10;

const config = (r: { boardSize: number; stoneCount: number; memorizeMs: number }) =>
  t('configLine', { size: r.boardSize, stones: r.stoneCount, time: formatDuration(r.memorizeMs / 1000) });

function content(rounds: RoundRecord[]): HTMLElement[] {
  if (!rounds.length) return [h('p', { class: 'muted' }, t('noRounds'))];
  const { total, streak, retries, byConfig } = computeStats(rounds);
  const tile = (label: string, value: string) => h('div', { class: 'card tile' }, h('dt', {}, label), h('dd', {}, value));
  return [
    h('dl', { class: 'tiles' },
      tile(t('rounds'), String(total.rounds)),
      tile(t('solvedRate'), formatPercent(total.rounds ? total.solved / total.rounds : 0)),
      tile(t('stoneAccuracy'), formatPercent(total.stoneAccuracy)),
      tile(t('averageTime'), formatMilliseconds(total.averageAnswerMs)),
      tile(t('streak'), String(streak)),
    ),
    h('p', { class: 'muted' }, t('retriesNote', { n: retries })),
    h('h2', {}, t('bySetting')),
    h('table', {},
      h('thead', {}, h('tr', {},
        h('th', { scope: 'col' }, t('setting')),
        h('th', { scope: 'col' }, t('rounds')),
        h('th', { scope: 'col' }, t('solvedRate')))),
      h('tbody', {}, ...byConfig.map((c) => h('tr', {},
        h('td', {}, config(c)),
        h('td', {}, String(c.rounds)),
        h('td', {}, formatPercent(c.solved / c.rounds)))))),
    h('h2', {}, t('latest')),
    h('ul', { class: 'latest' }, ...rounds.slice(-LATEST).reverse().map((r) =>
      h('li', { class: 'card' },
        h('span', {}, config(r), h('small', { class: 'muted' },
          formatDate(r.startedAt) + (r.attempt > 1 ? ` · ${t('retryTag')}` : ''))),
        h('b', { class: r.solved ? 'good' : '' }, r.solved ? t('solved') : `${r.correct}/${r.stoneCount}`)))),
  ];
}

export function statsView(): View {
  const body = h('div', { class: 'page' });
  loadRounds().then(
    (rounds) => body.replaceChildren(...content(rounds)),
    (error: unknown) => {
      console.error(error);
      body.replaceChildren(h('p', { class: 'card', role: 'alert' }, t('loadFailed')));
    },
  );
  return { element: h('section', { class: 'page' }, h('h1', {}, t('stats')), body) };
}

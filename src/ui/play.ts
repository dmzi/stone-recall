import { SIDE_BY_SIDE_UP_TO_SIZE } from '../config';
import type { PointResult } from '../game/evaluate';
import { generatePosition } from '../game/generate';
import { countStones, emptyPosition, randomInt, type Color, type Position } from '../game/position';
import { finishRound, tapPoint } from '../game/round';
import { formatDuration, formatRange, t } from '../i18n';
import { saveRound } from '../storage/db';
import { getSettings } from '../storage/settings';
import { createBoard } from './board';
import { h } from './dom';
import { installHint } from './install';

interface Setup {
  boardSize: number;
  memorizeMs: number;
  position: Position;
  attempt: number;
}

export interface View {
  element: HTMLElement;
  /** Called when the player leaves the page. An unfinished round is dropped. */
  destroy?(): void;
}

let askedForPersistence = false;

export function playView(setRunning: (running: boolean) => void): View {
  const root = h('section', { class: 'play' });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let color: Color = 'B';

  function newSetup(): Setup {
    const { boardSize, minStones, maxStones, memorizeSeconds } = getSettings();
    return {
      boardSize,
      memorizeMs: memorizeSeconds * 1000,
      position: generatePosition(boardSize, randomInt(minStones, maxStones)),
      attempt: 1,
    };
  }

  function showIdle(): void {
    const { boardSize, minStones, maxStones, memorizeSeconds } = getSettings();
    const stones = formatRange(minStones, maxStones);
    const start = h('button', { type: 'button', class: 'primary', onclick: () => memorize(newSetup()) }, t('start'));
    root.replaceChildren(
      h('div', { class: 'status' },
        h('p', {}, t('intro')),
        h('p', { class: 'muted' }, t('configLine', { size: boardSize, stones, time: formatDuration(memorizeSeconds) })),
      ),
      createBoard({ size: boardSize, position: emptyPosition(boardSize) }).element,
      h('div', { class: 'actions' }, start),
    );
  }

  function memorize(setup: Setup): void {
    setRunning(true);
    const startedAt = Date.now();
    const begin = performance.now();
    const proceed = () => {
      clearTimeout(timer);
      recall(setup, startedAt, Math.min(performance.now() - begin, setup.memorizeMs));
    };
    const fill = h('div', { class: 'fill' });
    const ready = h('button', { type: 'button', class: 'primary', onclick: proceed }, t('ready'));
    root.replaceChildren(
      h('div', { class: 'status' },
        h('h1', {}, t('memorize')),
        h('div', { class: 'bar', role: 'img', 'aria-label': t('timeLeft') }, fill),
      ),
      createBoard({ size: setup.boardSize, position: setup.position }).element,
      h('div', { class: 'actions' }, ready),
    );
    fill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: setup.memorizeMs,
      fill: 'forwards',
    });
    timer = setTimeout(proceed, setup.memorizeMs);
  }

  /** Answer and original, side by side or, on large boards, one at a time in the same place. */
  function compare(setup: Setup, answer: Position, points: PointResult[]): HTMLElement {
    const boards = [
      { name: t('yourAnswer'), position: answer, points },
      { name: t('original'), position: setup.position },
    ].map(({ name, ...options }) => ({
      name,
      element: createBoard({ size: setup.boardSize, label: name, ...options }).element,
    }));
    if (setup.boardSize <= SIDE_BY_SIDE_UP_TO_SIZE) {
      return h('div', { class: 'compare' },
        ...boards.map(({ name, element }) => h('figure', {}, element, h('figcaption', {}, name))));
    }
    const place = h('div', {});
    const tabs = boards.map(({ name, element }) => {
      const button = h('button', { type: 'button', class: 'choice', onclick: () => show(element) }, name);
      return { button, element };
    });
    function show(element: SVGSVGElement): void {
      place.replaceChildren(element);
      for (const tab of tabs) tab.button.setAttribute('aria-pressed', String(tab.element === element));
    }
    show(boards[0]!.element);
    return h('div', { class: 'compare-large' }, place, h('div', { class: 'choices' }, ...tabs.map((tab) => tab.button)));
  }

  function recall(setup: Setup, startedAt: number, memorizeUsedMs: number): void {
    const begin = performance.now();
    const total = countStones(setup.position);
    let answer = emptyPosition(setup.boardSize);
    const counter = h('p', { class: 'muted', 'aria-live': 'polite' });
    const showCount = () => (counter.textContent = t('placed', { placed: countStones(answer), total }));
    showCount();

    const board = createBoard({
      size: setup.boardSize,
      position: answer,
      onTap(index) {
        answer = tapPoint(answer, index, color);
        board.update(answer);
        showCount();
      },
    });

    const colorButton = (value: Color, name: string) => {
      const button = h('button', { type: 'button', class: 'choice', onclick: () => choose(value) },
        h('span', { class: `swatch ${value === 'B' ? 'black' : 'white'}` }), name);
      return { value, button };
    };
    const colors = [colorButton('B', t('black')), colorButton('W', t('white'))];
    function choose(value: Color): void {
      color = value;
      for (const entry of colors) entry.button.setAttribute('aria-pressed', String(entry.value === value));
    }
    choose('B');

    const done = () => {
      const { record, evaluation } = finishRound({
        startedAt,
        boardSize: setup.boardSize,
        memorizeMs: setup.memorizeMs,
        memorizeUsedMs,
        position: setup.position,
        answer,
        answerMs: performance.now() - begin,
        attempt: setup.attempt,
        appVersion: __APP_VERSION__,
      });
      const notice = h('div', {});
      const { correct, missing, wrongColor, extra, solved, points } = evaluation;
      const legend = [
        ['good', t('correct'), correct],
        ['missing', t('missing'), missing],
        ['bad', t('wrongColor'), wrongColor],
        ['bad', t('extra'), extra],
      ] as const;
      const next = h('button', { type: 'button', class: 'primary', onclick: () => memorize(newSetup()) }, t('next'));
      root.replaceChildren(
        h('div', { class: 'status', role: 'status' },
          h('h1', { class: solved ? 'good' : '' }, solved ? t('solved') : t('notSolved', { correct, total })),
        ),
        compare(setup, answer, points),
        h('ul', { class: 'legend' },
          ...legend.map(([kind, name, count]) => h('li', { class: kind }, h('b', {}, String(count)), ` ${name}`))),
        h('div', { class: 'actions' },
          h('button', { type: 'button', onclick: () => memorize({ ...setup, attempt: setup.attempt + 1 }) }, t('retry')),
          next),
        notice,
      );
      setRunning(false);
      next.focus({ preventScroll: true });

      saveRound(record).then(
        async () => {
          if (!askedForPersistence) {
            askedForPersistence = true;
            void navigator.storage?.persist?.().catch(() => undefined);
          }
          const hint = await installHint();
          if (hint) notice.append(hint);
        },
        (error: unknown) => {
          console.error(error);
          notice.append(h('p', { class: 'card', role: 'alert' }, t('saveFailed')));
        },
      );
    };

    root.replaceChildren(
      h('div', { class: 'status' }, h('h1', {}, t('rebuild')), counter),
      board.element,
      h('div', { class: 'choices', role: 'group', 'aria-label': t('stoneColor') }, ...colors.map((c) => c.button)),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'primary', onclick: done }, t('done'))),
    );
  }

  showIdle();
  return {
    element: root,
    destroy() {
      clearTimeout(timer);
      setRunning(false);
    },
  };
}

import type { PointResult } from '../game/evaluate';
import { cellAt, type Position } from '../game/position';
import { t } from '../i18n';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const MARGIN = 62;
const RADIUS = 46;

/** Star points as [column, row], counted from 0. */
const STAR_POINTS: Record<number, [number, number][]> = {
  9: [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]],
  13: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]],
};
/** Go coordinates leave out the letter I. */
const COLUMNS = 'ABCDEFGHJKLMNOPQRST';

function s(tag: string, attributes: Record<string, string | number>, parent: Element): SVGElement {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  parent.append(element);
  return element;
}

export interface BoardOptions {
  size: number;
  position: Position;
  label?: string;
  /** Marks each point with its result. */
  points?: PointResult[];
  onTap?: (index: number) => void;
}

export interface Board {
  element: SVGSVGElement;
  update(position: Position): void;
}

export function createBoard({ size, position, label, points, onTap }: BoardOptions): Board {
  const extent = (size - 1) * CELL + 2 * MARGIN;
  const last = extent - MARGIN;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${extent} ${extent}`);
  svg.setAttribute('class', size > 6 ? 'board large' : 'board');
  svg.setAttribute('role', onTap ? 'group' : 'img');
  svg.setAttribute('aria-label', label ?? t('board'));
  s('rect', { class: 'wood', width: extent, height: extent, rx: 14 }, svg);
  for (let i = 0; i < size; i++) {
    const at = MARGIN + i * CELL;
    const edge = i === 0 || i === size - 1 ? 'line edge' : 'line';
    s('line', { class: edge, x1: MARGIN, x2: last, y1: at, y2: at }, svg);
    s('line', { class: edge, y1: MARGIN, y2: last, x1: at, x2: at }, svg);
  }
  for (const [x, y] of STAR_POINTS[size] ?? []) {
    s('circle', { class: 'star', cx: MARGIN + x * CELL, cy: MARGIN + y * CELL, r: 11 }, svg);
  }

  const center = (index: number) => ({
    cx: MARGIN + (index % size) * CELL,
    cy: MARGIN + Math.floor(index / size) * CELL,
  });
  const stones = s('g', {}, svg);
  const marks = s('g', {}, svg);
  const targets: SVGElement[] = [];

  function update(next: Position): void {
    stones.replaceChildren();
    for (let i = 0; i < next.length; i++) {
      const cell = cellAt(next, i);
      if (cell !== '.') {
        s('circle', { class: cell === 'B' ? 'stone black' : 'stone white', ...center(i), r: RADIUS }, stones);
      }
      const name = `${COLUMNS.charAt(i % size)}${size - Math.floor(i / size)}`;
      const state = cell === 'B' ? t('black') : cell === 'W' ? t('white') : t('empty');
      targets[i]?.setAttribute('aria-label', `${name}, ${state}`);
    }
  }

  points?.forEach((point, i) => {
    const { cx, cy } = center(i);
    if (point === 'correct') {
      s('path', { class: 'mark good', d: `M${cx - 18} ${cy + 1}l12 13 24 -27` }, marks);
    } else if (point === 'missing') {
      s('circle', { class: 'mark missing', cx, cy, r: 36 }, marks);
    } else if (point === 'extra' || point === 'wrongColor') {
      s('path', { class: 'mark bad', d: `M${cx - 18} ${cy - 18}l36 36m0 -36l-36 36` }, marks);
    }
  });

  if (onTap) {
    for (let i = 0; i < size * size; i++) {
      const { cx, cy } = center(i);
      const target = s(
        'rect',
        { class: 'target', x: cx - CELL / 2, y: cy - CELL / 2, width: CELL, height: CELL, rx: 12, role: 'button', tabindex: 0 },
        svg,
      );
      target.addEventListener('click', () => onTap(i));
      target.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onTap(i);
      });
      targets.push(target);
    }
  }
  update(position);
  return { element: svg, update };
}

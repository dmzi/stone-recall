import { MIN_COLOR_SHARE } from '../config';

export type Cell = '.' | 'B' | 'W';
export type Color = 'B' | 'W';

/** Row by row from the top left, one character per point, e.g. "..B.W....". */
export type Position = string;

export type Rng = () => number;

export const emptyPosition = (size: number): Position => '.'.repeat(size * size);

export const cellAt = (position: Position, index: number): Cell => position.charAt(index) as Cell;

export function withCell(position: Position, index: number, cell: Cell): Position {
  return position.slice(0, index) + cell + position.slice(index + 1);
}

export const countStones = (position: Position): number => position.replaceAll('.', '').length;

export function neighbors(index: number, size: number): number[] {
  const x = index % size;
  const result: number[] = [];
  if (x > 0) result.push(index - 1);
  if (x < size - 1) result.push(index + 1);
  if (index >= size) result.push(index - size);
  if (index < size * (size - 1)) result.push(index + size);
  return result;
}

/** True if every group has at least one liberty, as the rules of Go require. */
export function isLegal(position: Position, size: number): boolean {
  const seen = new Set<number>();
  for (let start = 0; start < position.length; start++) {
    const color = cellAt(position, start);
    if (color === '.' || seen.has(start)) continue;
    seen.add(start);
    const queue = [start];
    let hasLiberty = false;
    for (let point = queue.pop(); point !== undefined; point = queue.pop()) {
      for (const next of neighbors(point, size)) {
        const cell = cellAt(position, next);
        if (cell === '.') hasLiberty = true;
        else if (cell === color && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    if (!hasLiberty) return false;
  }
  return true;
}

/** Random whole number from min to max, both included. */
export const randomInt = (min: number, max: number, rng: Rng = Math.random): number =>
  min + Math.floor(rng() * (max - min + 1));

/** Lowest and highest number of black stones for a total. */
export function blackRange(stoneCount: number): { min: number; max: number } {
  const min = Math.min(Math.ceil(stoneCount * MIN_COLOR_SHARE), Math.floor(stoneCount / 2));
  return { min, max: stoneCount - min };
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

const MAX_ATTEMPTS = 20_000;

/** Random legal position. Illegal ones are discarded, so all legal ones stay equally likely. */
export function generatePosition(size: number, stoneCount: number, rng: Rng = Math.random): Position {
  const { min, max } = blackRange(stoneCount);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const black = randomInt(min, max, rng);
    const cells = Array.from({ length: size * size }, (_, i): Cell =>
      i < black ? 'B' : i < stoneCount ? 'W' : '.',
    );
    const position = shuffle(cells, rng).join('');
    if (isLegal(position, size)) return position;
  }
  throw new Error(`No legal position found for ${size}x${size} with ${stoneCount} stones`);
}

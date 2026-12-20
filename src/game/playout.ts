import { blackRange, neighbors, type Cell, type Color, type Position, type Rng } from './position';

/**
 * Plays a quick game against itself until the wanted number of stones is on the board.
 * Moves are drawn at random, weighted by simple rules of thumb. The result is no strong
 * play, but it has corners, contact fights and groups like a real game.
 */

const other = (color: Color): Color => (color === 'B' ? 'W' : 'B');

function groupAt(cells: Cell[], start: number, size: number): { stones: number[]; liberties: number } {
  const color = cells[start];
  const seen = new Set([start]);
  const liberties = new Set<number>();
  const stones = [start];
  for (const point of stones) {
    for (const next of neighbors(point, size)) {
      if (cells[next] === '.') liberties.add(next);
      else if (cells[next] === color && !seen.has(next)) {
        seen.add(next);
        stones.push(next);
      }
    }
  }
  return { stones, liberties: liberties.size };
}

interface Move {
  point: number;
  cells: Cell[];
  captured: number[];
  /** Liberties and size of the group the new stone belongs to. */
  liberties: number;
  groupSize: number;
}

/** The board after a move, or null if the move is suicide. */
function play(before: Cell[], point: number, color: Color, size: number): Move | null {
  const cells = [...before];
  cells[point] = color;
  const captured: number[] = [];
  for (const next of neighbors(point, size)) {
    if (cells[next] !== other(color)) continue;
    const group = groupAt(cells, next, size);
    if (group.liberties > 0) continue;
    for (const stone of group.stones) cells[stone] = '.';
    captured.push(...group.stones);
  }
  const { stones, liberties } = groupAt(cells, point, size);
  return liberties ? { point, cells, captured, liberties, groupSize: stones.length } : null;
}

const distance = (a: number, b: number, size: number): number =>
  Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size));

/** Distance to the nearest edge for both directions, smaller one first. 1 is the first line. */
function lines(point: number, size: number): [number, number] {
  const x = point % size;
  const y = Math.floor(point / size);
  const a = Math.min(x, size - 1 - x) + 1;
  const b = Math.min(y, size - 1 - y) + 1;
  return a < b ? [a, b] : [b, a];
}

/** Opening: corners first, then sides, on the third line or higher and away from other stones. */
function openingWeight(point: number, stones: number[], size: number): number {
  const [low, high] = lines(point, size);
  if (low < 3) return 0;
  const area = high <= 4 ? 8 : low <= 4 ? 1 : 0.4;
  const nearest = Math.min(size, ...stones.map((stone) => distance(stone, point, size)));
  return area * (nearest >= 5 ? 1 : nearest >= 3 ? 0.25 : 0.02);
}

/** Looks at the eight points around a move and at one-point jumps. */
function shapeWeight(cells: Cell[], point: number, color: Color, size: number): number {
  const x = point % size;
  const y = Math.floor(point / size);
  const at = (dx: number, dy: number): Cell | undefined =>
    x + dx < 0 || x + dx >= size || y + dy < 0 || y + dy >= size ? undefined : cells[(y + dy) * size + x + dx];
  let own = 0;
  let opponent = 0;
  let diagonal = 0;
  let cut = 0;
  let jump = 0;
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    const direct = at(dx, dy);
    if (direct === color) own++;
    else if (direct === other(color)) opponent++;
    else if (direct === '.' && at(2 * dx, 2 * dy) === color) jump++;
    // The diagonal next to this side, with the two points that connect it.
    const side = at(-dy, dx);
    if (at(dx - dy, dy + dx) === color) {
      if (direct === '.' && side === '.') diagonal++;
      else if (direct === other(color) || side === other(color)) cut++;
    }
  }
  const edges = neighbors(point, size).length;
  if (own === edges) return 0; // would fill an own eye
  let weight = 1;
  if (cut) weight *= 2.5; // hane or connection against the opponent
  else if (diagonal) weight *= 1.8;
  if (jump) weight *= 1.7;
  if (opponent && !own && !cut) weight *= 0.7;
  if (own === 1) weight *= opponent ? 1.6 : 0.8;
  if (own >= 2) weight *= opponent ? 0.7 : 0.12; // heavy shapes without need
  return weight;
}

function moveWeight(before: Cell[], move: Move, color: Color, stones: number[], last: number, size: number): number {
  const { point } = move;
  const [low] = lines(point, size);
  const near = neighbors(point, size);
  const nearest = Math.min(size, ...stones.map((stone) => distance(stone, point, size)));
  const toLast = distance(point, last, size);

  let weight = shapeWeight(before, point, color, size);
  if (low === 1) weight *= near.some((n) => before[n] !== '.') ? 0.06 : 0.002;
  else if (low === 2) weight *= nearest <= 2 ? 0.45 : 0.03;
  weight *= toLast <= 2 ? 7 : toLast <= 4 ? 2.5 : 1;
  if (nearest > 4) weight *= 0.6;

  if (move.captured.length) weight *= 6 + 4 * move.captured.length;
  if (move.liberties === 1) weight *= move.captured.length ? 0.5 : 0.01;
  else if (move.liberties === 2) weight *= 0.5;

  const checked = new Set<number>();
  for (const next of near) {
    if (before[next] === '.' || checked.has(next)) continue;
    const group = groupAt(before, next, size);
    for (const stone of group.stones) checked.add(stone);
    if (before[next] === color) {
      if (group.liberties === 1 && move.liberties >= 3) weight *= 8; // rescue
    } else if (group.liberties === 2) weight *= 2; // atari
  }
  return weight;
}

function pick(weights: number[], rng: Rng): number {
  let rest = rng() * weights.reduce((sum, weight) => sum + weight, 0);
  return weights.findIndex((weight) => weight > 0 && (rest -= weight) < 0);
}

/** One game up to the wanted number of stones, or null if it got stuck. */
function tryGame(size: number, stoneCount: number, rng: Rng): Position | null {
  const openingMoves = size >= 13 ? 8 : 4;
  let cells: Cell[] = Array.from({ length: size * size }, () => '.');
  let color: Color = 'B';
  let last = -1;
  let ko = -1;
  for (let turn = 0; turn < stoneCount * 3; turn++) {
    const stones = cells.flatMap((cell, i) => (cell === '.' ? [] : [i]));
    const moves: Move[] = [];
    const weights: number[] = [];
    for (let point = 0; point < cells.length; point++) {
      if (cells[point] !== '.' || point === ko) continue;
      const move = play(cells, point, color, size);
      if (!move) continue;
      moves.push(move);
      weights.push(
        turn < openingMoves
          ? openingWeight(point, stones, size)
          : moveWeight(cells, move, color, stones, last, size),
      );
    }
    const move = moves[pick(weights, rng)];
    if (!move) return null;
    cells = move.cells;
    last = move.point;
    ko = move.captured.length === 1 && move.groupSize === 1 && move.liberties === 1 ? move.captured[0]! : -1;
    color = other(color);
    if (stones.length + 1 - move.captured.length === stoneCount) return cells.join('');
  }
  return null;
}

const MAX_GAMES = 500;

export function playOut(size: number, stoneCount: number, rng: Rng): Position {
  const { min, max } = blackRange(stoneCount);
  for (let game = 0; game < MAX_GAMES; game++) {
    const position = tryGame(size, stoneCount, rng);
    if (!position) continue;
    const black = position.split('B').length - 1;
    if (black >= min && black <= max) return position;
  }
  throw new Error(`No game reached ${stoneCount} stones on ${size}x${size}`);
}

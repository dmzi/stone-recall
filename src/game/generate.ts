import { GAME_LIKE_FROM_SIZE } from '../config';
import { playOut } from './playout';
import { blackRange, isLegal, randomInt, type Cell, type Position, type Rng } from './position';

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

const MAX_ATTEMPTS = 20_000;

/** Evenly scattered stones. Illegal positions are discarded, so all legal ones stay equally likely. */
function scatterStones(size: number, stoneCount: number, rng: Rng): Position {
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

/** Small boards get scattered stones, larger ones a position from a simulated game. */
export function generatePosition(size: number, stoneCount: number, rng: Rng = Math.random): Position {
  return size >= GAME_LIKE_FROM_SIZE ? playOut(size, stoneCount, rng) : scatterStones(size, stoneCount, rng);
}

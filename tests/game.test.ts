import { describe, expect, it } from 'vitest';
import { BOARD_SIZES, STONE_RANGES } from '../src/config';
import { evaluate } from '../src/game/evaluate';
import { generatePosition } from '../src/game/generate';
import { blackRange, countStones, isLegal } from '../src/game/position';
import { finishRound, tapPoint, type RoundRecord } from '../src/game/round';
import { computeStats } from '../src/game/stats';

/** Seeded generator, so failures can be reproduced. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

describe('legality', () => {
  it('rejects a captured stone in the corner', () => {
    expect(isLegal('BW..W...........', 4)).toBe(false);
  });
  it('accepts a group with a shared liberty', () => {
    expect(isLegal('BBW.WW..........', 4)).toBe(false);
    expect(isLegal('BBW.W...........', 4)).toBe(true);
  });
  it('does not connect across the board edge', () => {
    // D4 is captured. A3 is the next point in the string but not a neighbour.
    expect(isLegal('..WBB..W........', 4)).toBe(false);
  });
});

describe('colour split', () => {
  it('keeps at least 40 % per colour where possible', () => {
    expect(blackRange(3)).toEqual({ min: 1, max: 2 });
    expect(blackRange(4)).toEqual({ min: 2, max: 2 });
    expect(blackRange(10)).toEqual({ min: 4, max: 6 });
  });
});

describe('generator', () => {
  for (const size of BOARD_SIZES) {
    const { min, max } = STONE_RANGES[size];
    it(`creates valid positions on ${size}x${size} for every stone count`, () => {
      const rng = seeded(size);
      for (let stones = min; stones <= max; stones++) {
        for (let i = 0; i < (size < 9 ? 50 : 4); i++) {
          const position = generatePosition(size, stones, rng);
          const black = position.split('B').length - 1;
          expect(position).toHaveLength(size * size);
          expect(countStones(position)).toBe(stones);
          expect(isLegal(position, size)).toBe(true);
          expect(black).toBeGreaterThanOrEqual(blackRange(stones).min);
          expect(black).toBeLessThanOrEqual(blackRange(stones).max);
        }
      }
    });
  }
});

describe('round', () => {
  it('places, recolours and removes stones', () => {
    expect(tapPoint('....', 1, 'B')).toBe('.B..');
    expect(tapPoint('.B..', 1, 'W')).toBe('.W..');
    expect(tapPoint('.W..', 1, 'W')).toBe('....');
  });
  it('tells all kinds of mistakes apart', () => {
    expect(evaluate('BWB.', 'BB.W')).toEqual({
      points: ['correct', 'wrongColor', 'missing', 'extra'],
      correct: 1, wrongColor: 1, missing: 1, extra: 1, solved: false,
    });
    expect(evaluate('BW..', 'BW..').solved).toBe(true);
  });
});

function round(change: Partial<RoundRecord> = {}): RoundRecord {
  const { record } = finishRound({
    startedAt: 1, boardSize: 4, memorizeMs: 10_000, memorizeUsedMs: 10_000, position: 'BW..............',
    answer: 'BW..............', answerMs: 2000, attempt: 1, appVersion: 'test',
  });
  return { ...record, ...change };
}

describe('statistics', () => {
  it('handles no rounds', () => {
    expect(computeStats([])).toMatchObject({ total: { rounds: 0, stoneAccuracy: 0 }, streak: 0, byConfig: [] });
  });
  it('leaves out retries and counts the streak', () => {
    const stats = computeStats([
      round({ solved: false, correct: 0 }), round(), round({ solved: false, attempt: 2 }), round({ memorizeMs: 5000 }),
    ]);
    expect(stats.total).toEqual({ rounds: 3, solved: 2, stoneAccuracy: 4 / 6, averageAnswerMs: 2000 });
    expect(stats.streak).toBe(2);
    expect(stats.retries).toBe(1);
    expect(stats.byConfig.map((c) => [c.memorizeMs, c.rounds])).toEqual([[5000, 1], [10_000, 2]]);
  });
});

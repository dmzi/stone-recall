import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { finishRound } from '../src/game/round';
import { countRounds, loadRounds, saveRound } from '../src/storage/db';
import { normalizeSettings } from '../src/storage/settings';

it('stores rounds and returns them from oldest to newest', async () => {
  for (const startedAt of [20, 10]) {
    const { record } = finishRound({
      startedAt, boardSize: 4, memorizeMs: 1000, memorizeUsedMs: 999.6, position: 'BW..............',
      answer: 'B...............', answerMs: 1234.5, attempt: 1, appVersion: 'test',
    });
    await saveRound(record);
  }
  const rounds = await loadRounds();
  expect(await countRounds()).toBe(2);
  expect(rounds.map((r) => r.startedAt)).toEqual([10, 20]);
  expect(rounds[0]).toMatchObject({ stoneCount: 2, correct: 1, missing: 1, solved: false, memorizeUsedMs: 1000 });
});

it('repairs invalid settings', () => {
  const defaults = { boardSize: 5, minStones: 4, maxStones: 4, memorizeSeconds: 10, language: 'auto' };
  expect(normalizeSettings(null)).toEqual(defaults);
  expect(normalizeSettings({ boardSize: 7, minStones: 'x', memorizeSeconds: NaN, language: 'xx' })).toEqual(defaults);
  expect(normalizeSettings({ boardSize: 4, minStones: 6, maxStones: 18, memorizeSeconds: 99 }))
    .toMatchObject({ boardSize: 4, minStones: 6, maxStones: 11, memorizeSeconds: 90 });
  expect(normalizeSettings({ memorizeSeconds: 0 }).memorizeSeconds).toBe(1);
  expect(normalizeSettings({ memorizeSeconds: 9999 }).memorizeSeconds).toBe(300);
  expect(normalizeSettings({ minStones: 9, maxStones: 5 })).toMatchObject({ minStones: 9, maxStones: 9 });
});

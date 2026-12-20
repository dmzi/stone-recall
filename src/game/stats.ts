import type { RoundRecord } from './round';

export interface Summary {
  rounds: number;
  solved: number;
  /** Correct stones divided by all shown stones. */
  stoneAccuracy: number;
  averageAnswerMs: number;
}

export interface ConfigSummary extends Summary {
  boardSize: number;
  stoneCount: number;
  memorizeMs: number;
}

export interface Stats {
  total: Summary;
  /** Solved rounds in a row, counted back from the latest one. */
  streak: number;
  retries: number;
  byConfig: ConfigSummary[];
}

function summarize(rounds: RoundRecord[]): Summary {
  const sum = (pick: (r: RoundRecord) => number) => rounds.reduce((total, r) => total + pick(r), 0);
  const stones = sum((r) => r.stoneCount);
  return {
    rounds: rounds.length,
    solved: sum((r) => (r.solved ? 1 : 0)),
    stoneAccuracy: stones ? sum((r) => r.correct) / stones : 0,
    averageAnswerMs: rounds.length ? sum((r) => r.answerMs) / rounds.length : 0,
  };
}

/** Expects rounds from oldest to newest. Retries are counted but do not affect the results. */
export function computeStats(all: RoundRecord[]): Stats {
  const rounds = all.filter((r) => r.attempt === 1);
  const groups = new Map<string, RoundRecord[]>();
  for (const round of rounds) {
    const key = `${round.boardSize}/${round.stoneCount}/${round.memorizeMs}`;
    const group = groups.get(key);
    if (group) group.push(round);
    else groups.set(key, [round]);
  }
  const lastFailure = rounds.findLastIndex((r) => !r.solved);
  return {
    total: summarize(rounds),
    streak: rounds.length - 1 - lastFailure,
    retries: all.length - rounds.length,
    byConfig: [...groups.values()]
      .map((group) => {
        const { boardSize, stoneCount, memorizeMs } = group[0]!;
        return { boardSize, stoneCount, memorizeMs, ...summarize(group) };
      })
      .sort((a, b) => a.boardSize - b.boardSize || a.stoneCount - b.stoneCount || a.memorizeMs - b.memorizeMs),
  };
}

import { evaluate, type Evaluation } from './evaluate';
import { cellAt, countStones, withCell, type Color, type Position } from './position';

/** One finished round as stored in the database. */
export interface RoundRecord {
  id?: number;
  /** Start of the memorizing phase, ms since 1970. */
  startedAt: number;
  boardSize: number;
  stoneCount: number;
  /** Configured memorizing time. */
  memorizeMs: number;
  /** Time actually used, shorter if the player continued early. */
  memorizeUsedMs: number;
  position: Position;
  answer: Position;
  correct: number;
  missing: number;
  wrongColor: number;
  extra: number;
  solved: boolean;
  /** From clearing the board to "Done". */
  answerMs: number;
  /** 1 for a new position, 2 and up for retries right afterwards. */
  attempt: number;
  appVersion: string;
}

export interface RoundInput {
  startedAt: number;
  boardSize: number;
  memorizeMs: number;
  memorizeUsedMs: number;
  position: Position;
  answer: Position;
  answerMs: number;
  attempt: number;
  appVersion: string;
}

/** Tapping an equal stone removes it, anything else becomes the chosen colour. */
export function tapPoint(answer: Position, index: number, color: Color): Position {
  return withCell(answer, index, cellAt(answer, index) === color ? '.' : color);
}

export function finishRound(input: RoundInput): { record: RoundRecord; evaluation: Evaluation } {
  const evaluation = evaluate(input.position, input.answer);
  const { correct, missing, wrongColor, extra, solved } = evaluation;
  return {
    evaluation,
    record: {
      ...input,
      memorizeUsedMs: Math.round(input.memorizeUsedMs),
      answerMs: Math.round(input.answerMs),
      stoneCount: countStones(input.position),
      correct, missing, wrongColor, extra, solved,
    },
  };
}

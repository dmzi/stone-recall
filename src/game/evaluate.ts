import { cellAt, type Position } from './position';

export type PointResult = 'empty' | 'correct' | 'missing' | 'wrongColor' | 'extra';

export interface Evaluation {
  points: PointResult[];
  correct: number;
  missing: number;
  wrongColor: number;
  extra: number;
  solved: boolean;
}

export function evaluate(position: Position, answer: Position): Evaluation {
  const result: Evaluation = { points: [], correct: 0, missing: 0, wrongColor: 0, extra: 0, solved: false };
  for (let i = 0; i < position.length; i++) {
    const expected = cellAt(position, i);
    const given = cellAt(answer, i);
    let point: PointResult;
    if (expected === given) point = expected === '.' ? 'empty' : 'correct';
    else if (given === '.') point = 'missing';
    else if (expected === '.') point = 'extra';
    else point = 'wrongColor';
    result.points.push(point);
    if (point !== 'empty') result[point]++;
  }
  result.solved = position === answer;
  return result;
}

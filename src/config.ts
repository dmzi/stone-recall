export const BOARD_SIZES = [4, 5, 6, 9, 13] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];

/** Allowed number of stones for each board size. */
export const STONE_RANGES: Record<BoardSize, { min: number; max: number }> = {
  4: { min: 3, max: 11 },
  5: { min: 4, max: 18 },
  6: { min: 4, max: 26 },
  9: { min: 4, max: 40 },
  13: { min: 4, max: 60 },
};

/** From this size on, positions come from a simulated game instead of pure chance. */
export const GAME_LIKE_FROM_SIZE = 9;

/** Up to this size the result shows answer and original side by side, above it one at a time. */
export const SIDE_BY_SIDE_UP_TO_SIZE = 6;

/** Selectable memorizing times in seconds: every second up to 60, then half minutes up to 5 minutes. */
export const MEMORIZE_STEPS: readonly number[] = [
  ...Array.from({ length: 60 }, (_, i) => i + 1),
  ...Array.from({ length: 8 }, (_, i) => 90 + i * 30),
];

/** Smallest share of the stones that each colour gets. */
export const MIN_COLOR_SHARE = 0.4;

export const DEFAULTS = { boardSize: 5 as BoardSize, minStones: 4, maxStones: 4, memorizeSeconds: 10 };

/** The install hint appears once this many rounds have been played. */
export const INSTALL_HINT_AFTER_ROUNDS = 5;

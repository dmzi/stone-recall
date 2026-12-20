export const BOARD_SIZES = [4, 5, 6] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];

/** Allowed number of stones for each board size. */
export const STONE_RANGES: Record<BoardSize, { min: number; max: number }> = {
  4: { min: 3, max: 11 },
  5: { min: 4, max: 18 },
  6: { min: 4, max: 26 },
};

export const MEMORIZE_SECONDS = { min: 1, max: 60 } as const;

/** Smallest share of the stones that each colour gets. */
export const MIN_COLOR_SHARE = 0.4;

export const DEFAULTS = { boardSize: 5 as BoardSize, minStones: 4, maxStones: 4, memorizeSeconds: 10 };

/** The install hint appears once this many rounds have been played. */
export const INSTALL_HINT_AFTER_ROUNDS = 5;

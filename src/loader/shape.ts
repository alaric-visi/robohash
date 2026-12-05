/**
 * The "RH" monogram as a 9×7 block grid, ported from the original loader.
 * Pure data so it can be tested without WebGL.
 */

export const COLS = 9;
export const ROWS = 7;

export interface Cell {
  readonly r: number;
  readonly c: number;
  readonly inR: boolean;
  readonly inH: boolean;
  /** Cells shared by both letters are drawn as accent "joints". */
  readonly shared: boolean;
}

const key = (r: number, c: number): number => r * COLS + c;

export function buildCells(): Cell[] {
  const R = new Set<number>();
  const H = new Set<number>();

  for (let r = 0; r < ROWS; r++) R.add(key(r, 0));
  for (let c = 1; c <= 4; c++) R.add(key(0, c));
  R.add(key(1, 4));
  R.add(key(2, 4));
  for (let c = 1; c <= 4; c++) R.add(key(3, c));
  R.add(key(4, 2));
  R.add(key(5, 3));
  R.add(key(6, 4));

  for (let r = 0; r < ROWS; r++) {
    H.add(key(r, 4));
    H.add(key(r, 8));
  }
  for (let c = 5; c <= 7; c++) H.add(key(3, c));

  const cells: Cell[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const inR = R.has(key(r, c));
      const inH = H.has(key(r, c));
      if (inR || inH) cells.push({ r, c, inR, inH, shared: inR && inH });
    }
  }

  // Build order: R first, then the shared spine, then H; left to right, top to bottom.
  const group = (cell: Cell): number => (cell.shared ? 1 : cell.inR ? 0 : 2);
  return cells.sort((a, b) => group(a) - group(b) || a.c - b.c || a.r - b.r);
}

export interface Timing {
  readonly inStagger: number;
  readonly inDuration: number;
  readonly hold: number;
  readonly outStagger: number;
  readonly outDuration: number;
  readonly gap: number;
}

export function timing(reducedMotion: boolean): Timing {
  return {
    inStagger: 0.032,
    inDuration: 0.72,
    hold: reducedMotion ? 6 : 1.55,
    outStagger: 0.016,
    outDuration: 0.5,
    gap: 0.35,
  };
}

export function cycleLength(n: number, t: Timing): { inEnd: number; holdEnd: number; cycle: number } {
  const inEnd = (n - 1) * t.inStagger + t.inDuration;
  const holdEnd = inEnd + t.hold;
  const cycle = holdEnd + (n - 1) * t.outStagger + t.outDuration + t.gap;
  return { inEnd, holdEnd, cycle };
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const outCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
export const inCubic = (t: number): number => t * t * t;
export const outBack = (t: number): number => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

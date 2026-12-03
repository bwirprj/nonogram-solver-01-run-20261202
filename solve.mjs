// My own support code for this entry. Two small pieces I wrote here:
//   1. a deterministic line-solve budget splitter, so every puzzle gets a fixed
//      share of work and neither the wall clock nor the machine decides output;
//   2. a thin solver wrapper that validates the grid before it is written.
//
// The heavy line solving and DFS live in the kit-derived nonogram.mjs, which I
// left byte-for-byte as the kit ships it. This file only plans and checks.

import { EMPTY, FILLED, UNKNOWN, lineClue, search } from './nonogram.mjs';

// Total line solves allowed for one run of ten puzzles. Fixed on purpose: a
// clock cap would give different grids on two runs of the same input.
const TOTAL_LINE_SOLVES = 2000000;

/**
 * Split a fixed work budget across puzzles by cell count, largest first.
 * Returns one integer budget per puzzle, summing to at most `total`. The
 * allocation depends only on the puzzle dimensions, never on elapsed time.
 */
export function allocateBudgets(puzzles, total = TOTAL_LINE_SOLVES) {
  const order = puzzles.map((p, index) => ({ index, cells: p.width * p.height }));
  order.sort((a, b) => b.cells - a.cells || a.index - b.index);
  const weight = order.reduce((sum, e) => sum + e.cells, 0);
  const budgets = new Array(puzzles.length).fill(0);
  let left = total;
  for (let k = 0; k < order.length; k++) {
    const entry = order[k];
    if (k === order.length - 1) {
      budgets[entry.index] = left;
      break;
    }
    const share = Math.floor((total * entry.cells) / weight);
    budgets[entry.index] = share;
    left -= share;
  }
  return budgets;
}

/** True when every row and column of a grid matches its clue exactly. */
export function gridMatches(puzzle, grid) {
  const { width: W, height: H, rows, cols } = puzzle;
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) {
    const line = grid.subarray(y * W, (y + 1) * W);
    if (!same(lineClue(line), rows[y])) return false;
  }
  for (let x = 0; x < W; x++) {
    const line = [];
    for (let y = 0; y < H; y++) line.push(grid[y * W + x]);
    if (!same(lineClue(line), cols[x])) return false;
  }
  return true;
}

/**
 * Solve one puzzle within `budget` line solves. Unknown cells in a partial
 * result are written as empty so the output is still a valid grid, though it
 * will not match the clues. Returns {grid, solved, work}.
 */
export function solveWithBudget(puzzle, budget) {
  const result = search(puzzle, { limit: 1, budget, probing: true });
  if (result.solutions.length) {
    const grid = result.solutions[0];
    return { grid, solved: gridMatches(puzzle, grid), work: result.work };
  }
  // No solution found in budget: emit the all-empty grid as a valid fallback.
  return { grid: new Int8Array(puzzle.width * puzzle.height).fill(EMPTY), solved: false, work: result.work };
}

// Exported for tests only; never used to vary a run.
export const CELL_VALUES = { UNKNOWN, FILLED, EMPTY };

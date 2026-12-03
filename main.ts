// Deterministic nonogram solver. Line solving to a fixed point, full probing at
// each node, then depth-first search on the most constrained line's first cell.
// Budget is a fixed line-solve count, never the clock, so both runs agree byte
// for byte. No wall clock, environment value, network or file outside the repo.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPuzzle, gridText } from './puzzle.mjs';
import { search } from './nonogram.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const LINE_BUDGET = 200000;

for (const id of readdirSync(I).sort()) {
  const puzzle = readPuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8'));
  const result = search(puzzle, { limit: 1, budget: LINE_BUDGET, probing: true });
  const grid = result.solutions.length ? result.solutions[0] : new Int8Array(puzzle.width * puzzle.height);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), gridText(puzzle, grid));
}

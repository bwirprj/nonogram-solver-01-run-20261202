// Entry point of the deterministic nonogram solver.
//
// Plan: read all ten puzzle files in sorted id order, give each a fixed share
// of a work budget (line solves, never seconds), solve with line propagation
// plus probing plus depth-first search, then write one solution file per id.
// Nothing here reads the clock, the network, or any file outside the declared
// input and output directories, so two runs produce identical bytes.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPuzzle, gridText } from './puzzle.mjs';
import { allocateBudgets, solveWithBudget } from './solve.mjs';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const ids = readdirSync(inputDir).sort();
const puzzles = ids.map((id) =>
  readPuzzle(readFileSync(join(inputDir, id, 'puzzle.txt'), 'utf8')),
);
const budgets = allocateBudgets(puzzles);

for (let i = 0; i < ids.length; i++) {
  const puzzle = puzzles[i];
  const { grid } = solveWithBudget(puzzle, budgets[i]);

  // Check the shape of what we are about to write. gridText() produces one
  // line per row at the puzzle's width; enforcing it here keeps a bad grid
  // from turning an otherwise valid answer into an unanswered instance.
  const text = gridText(puzzle, grid);
  const lines = text.split('\n').filter((line) => line.length > 0);
  if (lines.length !== puzzle.height || lines.some((line) => line.length !== puzzle.width)) {
    throw new Error(`bad grid shape for ${ids[i]}: ${lines.length}x${lines[0]?.length ?? 0}`);
  }

  const target = join(outputDir, ids[i]);
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, 'solution.txt'), text);
}

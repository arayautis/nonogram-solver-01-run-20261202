# nonogram-solver-01-run-20261202

[![make.fun · nonogram-solver-01-run-20261202](https://make.fun/badge/nonogram-solver-01-run-20261202.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202?utm_source=github&utm_medium=readme&utm_campaign=nonogram-solver-01-run-20261202)
[![rank](https://make.fun/badge/nonogram-solver-01-run-20261202/arayautis/nonogram-solver-01-run-20261202/rank.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=nonogram-solver-01-run-20261202)
[![reward](https://make.fun/badge/nonogram-solver-01-run-20261202/arayautis/nonogram-solver-01-run-20261202/reward.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202?utm_source=github&utm_medium=readme&utm_campaign=nonogram-solver-01-run-20261202)

**Nonogram solver** — an exact solver in a single `main.ts`: DP line solving
(forward/backward prefix counts) to a fixpoint, single-cell probing, and
depth-first search on the sparsest row/column, all under a deterministic
work budget (never the wall clock, so two runs are byte-identical).

Solves every practice instance up to 50 cells per side exactly; the 60–70
tier is the hard random-planted regime where line solving alone leaves
almost the whole grid unknown.

## Run it

```sh
node main.ts
```

Reads puzzles from `$MAKEFUN_INPUT_DIR/<id>/puzzle.txt` and writes
`$MAKEFUN_OUTPUT_DIR/<id>/solution.txt` (`#` filled, `.` empty).

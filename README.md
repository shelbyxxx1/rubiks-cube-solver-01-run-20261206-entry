# Sixfold Cube

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shelbyxxx1/rubiks-cube-solver-01-run-20261206-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shelbyxxx1/rubiks-cube-solver-01-run-20261206-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

Original, dependency-free Kociemba-family two-phase solver, written fresh for this run. Six views combine three subgroup axes with normal/inverse (NISS) searches. Total-length deepening and shortening passes share the best verified solution. Opposite-face symmetry removes equivalent branches.

All coordinate move tables and single/paired admissible BFS pruning tables are generated at startup. Sixteen-way symmetry reduces a depth-eight subgroup table and a complete corner-distance table. An original WebAssembly phase-one kernel is generated from JavaScript at startup and checked against its JavaScript implementation. No binary or table is shipped.

Searches use deterministic node budgets, never a clock. Shortening includes longer phase-one paths and one/two-move NISS pre-turns. Every answer is replayed through both the cubie model and an independent geometric 54-facelet applier; startup tests check move semantics, inverses, and rotation conjugation.

Run `node main.ts` on Node 22.18+; input defaults to `/input`, output to `/output`. Override paths with `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`. One execution solves `i001` through `i010`. No installation, network, or precomputed data is needed.

## Local Validation

Practice score: **762,806**, with lengths `19, 19, 19, 19, 18, 16, 19, 18, 17, 16`. Direct runs on Node 24 take 15.203 s and 14.591 s and write identical bytes. The kit's process grader reproduces the score and deterministic output. This exceeds the measured house baseline of 585,405, but does **not** reach the requested 830,000 target.

Thirty fresh 16–18-move scrambles all pass the kit checker: mean 17.4 moves, median 18, maximum 20, maximum per-cube solve time 1.147 s excluding startup. No written solution fails verification; peak measured RSS is 422,836 KiB.

Node limits per view/search: 40,000 for initial total-length deepening; 150,000 and 900,000 for shortening; 70,000 for single pre-turns; 12,000 for double pre-turns. The longer-phase shortening pass divides its limit between depths 13 and 14. The ordinary worst-case allowance is about 17.2 million generated phase-one/phase-two nodes per cube, plus runtime table generation. A first-solution fallback uses 20-million-node attempts at maximum length 22, increasing deterministically only if necessary.

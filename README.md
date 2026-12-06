# Sixfold Cube

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shelbyxxx1/rubiks-cube-solver-01-run-20261206-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shelbyxxx1/rubiks-cube-solver-01-run-20261206-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

Original, dependency-free Kociemba-family two-phase solver, written fresh for this run. Six views combine three subgroup axes with normal/inverse (NISS) searches. Total-length deepening and shortening passes share the best verified solution. Opposite-face symmetry removes equivalent branches.

All coordinate move tables and single/paired admissible BFS pruning tables are generated at startup. Sixteen-way symmetry reduces a depth-eight subgroup table and a complete corner-distance table. An original WebAssembly phase-one kernel is generated from JavaScript at startup and checked against its JavaScript implementation. No binary or table is shipped.

Searches use deterministic node budgets, never a clock. Shortening includes longer phase-one paths and one/two-move NISS pre-turns. Every answer is replayed through both the cubie model and an independent geometric 54-facelet applier; startup tests check move semantics, inverses, and rotation conjugation.

Run `node main.ts` on Node 22.18+; input defaults to `/input`, output to `/output`. Override paths with `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`. One execution solves `i001` through `i010`. No installation, network, or precomputed data is needed.

## Local Validation

Practice score from the kit scorer: **768,500**, with lengths `19, 19, 18, 19, 18, 16, 19, 18, 17, 16` (mean 17.9). Final direct runs on Node 24.22.1 take **15.134 s and 15.364 s**. `diff -r` confirms identical output directories; both runs write zero stdout/stderr bytes. This exceeds the house baseline of 585,405, but does **not** reach the requested 830,000 target. The inherited clean checkpoint scores the same but takes 29.026 s in the restoration check; the final budget allocation retains its score with substantially less work.

Thirty fresh 16–18-move scrambles, drawn with the kit generator and seed `3063265073`, all pass both the kit checker and its independent cube replay: **30/30 solved (100%)**, mean **17.8** moves, median **18**, maximum **20**, maximum per-cube solve time **1.206 s** excluding startup. Startup takes 5.131 s in that validation process; peak measured RSS is 396,828 KiB.

Hardcoded node limits: **200,000 shared per cube** for initial total-length deepening; **100,000 and 1,200,000 per view/search** for two shortening passes; **70,000** for each single pre-turn trial; **12,000** for each double pre-turn trial. Shortening allows phase-one depth 17; the second pass starts at depth 13. Single pre-turn trials cover depths 9–14 and double trials depths 10–15. The ordinary allowance is about **17.46 million generated nodes per cube**, plus startup table generation. A first-solution fallback retains maximum length 22 and 20-million-node attempts, increasing deterministically only if necessary. Only the input/output directory overrides read the environment; the solver reads no clock.

## Bottleneck Investigation

An offline probe on i002 exhausts all six views through phase-one depth 14 without a solution of at most 17 moves, then finds a dual-verified **16-move** solution at phase-one depth **15** after **184,233,283 nodes**. Only **15** nodes are phase-two work. Thus both the former depth cap and the cost of reaching deeper phase-one paths block shortening; phase-two pruning and the JavaScript handoff are not the dominant cost. The WebAssembly kernel is retained after an equal-work comparison measured 15.4 ms versus 33.0 ms for JavaScript.

The interrupted joint-pattern-table experiment is rejected: startup alone takes 46.9 s and sampled RSS exceeds 512 MiB. The clean checkpoint is restored before testing three bounded budget allocations. The retained allocation preserves 768,500 at roughly half the inherited run time; the other allocations and capped triple pre-turn trials do not improve the score. Widening the depth range alone does not fund enough deep phase-one coverage to reach 830,000 within the requested wall budget. No practice answers, scrambles, generated tables, or instance-specific decisions are embedded in the solver.

# Undervisited Radar

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![rank](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/firehorse20/undervisited-radar/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![reward](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)

Ranks the eligible Roblox games (under 25,000 visits) most likely to reach
100,000 visits within the 30 days after a snapshot. `main.ts` (Node 22,
stdlib only, deterministic) reads the snapshot from `MAKEFUN_INPUT_DIR`
(default `/input`) and writes `{"ranked": [...]}` to `MAKEFUN_OUTPUT_DIR`
(default `/output`).

## Heuristic

1. **Winsorize** each game's 14 daily counts at 2.5× its median, so a
   one-day spike cannot fake growth; fit a log-linear slope on the
   winsorized series (days since release only).
2. **Shrink the slope** for games with few active days — a 3-point slope is
   mostly noise — and cap it at 0.16/day.
3. **Project 30 days** forward from the last-3-day level at that slope and
   score by how far visits + projection get toward 100,000, times a mild
   quality multiplier (favorites share, session length) and a decay factor
   for games already off their recent peak.
4. **Week calibration:** count the games above the bar. A no-breakout week
   has ~1 candidate, quiet weeks 2–3, normal 5–7, viral 10+. With fewer
   than 2 candidates (and no standout above 2.0) the answer is empty;
   tiny snapshots (fewer than 20 eligible games) skip the gate.

## Dev results (kit checker / grade-local, all 13 pass — 100 points)

| case | score | bar | case | score | bar |
|------|-------|-----|------|-------|-----|
| ex1  | 1.000 | 1.0 | p07  | 0.548 | 0.4 |
| p01  | 0.613 | 0.4 | p08  | 0.794 | 0.4 |
| p02  | 0.613 | 0.4 | p09  | 0.577 | 0.4 |
| p03  | 0.765 | 0.4 | p10  | 1.000 | 0.4 |
| p04  | 0.616 | 0.4 | p11  | 1.000 | 0.4 |
| p05  | 0.637 | 0.4 | p12  | 1.000 | 0.4 |
| p06  | 0.617 | 0.4 |      |       |     |

Runs in ~0.15 s per case (cap 2 s) and reproduces byte for byte.

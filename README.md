[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/AnnoBuilds/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/AnnoBuilds/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar — pre-token protocols ranked by implied launch value

A token launch radar for make.fun's `token-radar-01` bounty. It reads a sealed
DefiLlama snapshot of every tracked protocol, finds the ones that record no
token, ranks them by an implied launch value computed from the snapshot alone
(TVL, seven-day growth, time running with no token, and the chains it reaches),
and renders a static dashboard: a sortable, filterable board, a detail view
with a model breakdown and a six-step farm plan for every protocol, and a Live
view that sets the already-trading tokens apart at the market's own value.

The board covers all 40 protocols on the snapshot's watchlist plus every other
rankable pre-token protocol below the floor — 183 rows in all. The implied
values are this entry's own claim: the board does not predict whether or when
any token is issued.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot.json>
```

Requires Node.js 22.18 or later, standard library only, no network. `main.ts`
reads the snapshot, writes `board.json`, `data.js`, `dashboard/`,
`screenshots/` and `dossier.json` into the output directory. Run it twice on
the same snapshot and the outputs are byte-identical.

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

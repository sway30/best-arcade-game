# Phase Relay

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sway30/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sway30/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Defend a beacon from incoming signals. Sweep the orbital rail, flip the shield to the incoming phase, and catch the signal as it crosses the rail. Hold a chain to build a multiplier, or spend a full charge to clear the field before a miss reaches the beacon.

## Play

Open `game/index.html` in a desktop browser. It works offline and needs no install or build. For local HTTP, run `node serve.ts` and open `http://localhost:8080`.

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Start or play again | Enter | Start run / Play again |
| Orbit | Left / Right or A / D | Point around the arena |
| Flip phase | X | Left click in the arena |
| Discharge | Space | Right click in the arena |
| Pause or resume | P or Escape | Pause / Resume |
| Restart immediately | R | Restart run on the pause screen |
| Toggle sound | M | Sound button |

Mint signals are diamonds. Coral signals are triangles. A catch earns 100 points, or 160 for a centered catch. Every three consecutive catches adds one to the multiplier, up to ×5. Four catches charge a discharge, worth 50 points per signal cleared. A hit costs one integrity and breaks the chain. Every third wave restores one integrity if the beacon is damaged.

## Validate the bounty output

Use Node.js 22.18 or later.

```sh
MAKEFUN_OUTPUT_DIR=/tmp/phase-relay-output node main.ts
```

The packager defaults to `/output`. It copies `game/` and the four original Chromium captures under `screenshots/`, then writes `dossier.json` using Make.fun's vendored library.

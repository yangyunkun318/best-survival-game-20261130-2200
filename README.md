[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/yangyunkun318/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/yangyunkun318/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwood — Survive the Long Night

A top-down 2D survival game that runs entirely offline in a desktop browser. You wake in a meadow with an axe, an empty stomach, and a day of light ahead of you. Chop wood, mine stone, and pick berries while the sun is up — because when night falls, grey wolves come out of the trees, and the only thing they fear is the light of a campfire you built yourself. Hunger drains faster in the dark, a lit fire heals you, berries cook into filling meals at the flames, and every wall you raise is one more thing between you and the pack. How many nights can you last?

## How to play

- **Move:** WASD or arrow keys
- **Gather / chop / mine:** click a tree, rock, bush, or grass tuft near you — or hold **E** / **Space** next to it
- **Attack wolves:** click a wolf near you, or press **Space**
- **Build:** press **1 / 2 / 3** to pick Campfire, Wood Wall, or Shelter, then **B** to place it in front of you (costs wood and stone)
- **Eat:** **Q** eats a berry (or a cooked meal if you have one)
- **Cook:** **C** near a lit campfire turns 2 berries into 1 roast meal
- **Pause:** **P** · **Restart after game over:** **R** · **Start:** click or press Enter

Survival tips: a campfire's glow keeps wolves from lunging at you — build one before the first dusk. Walls block wolves entirely. Standing by the fire (or resting in a shelter) slowly restores health. Berries keep you alive, but cooked meals restore far more hunger.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files (HTML + ES modules + canvas-drawn art + WebAudio synth sounds). `main.ts` hands the game in by copying `game/` and `screenshots/` to `/output` and writing `dossier.json` (Node 22).

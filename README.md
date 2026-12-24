# Lantern Isles — The Skyward Route

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sofiwindi84/lantern-isles-skyward-route/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sofiwindi84/lantern-isles-skyward-route/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Bounty: https://make.fun/bounty/best-open-world-game-20261224-0000

An original open world game in plain canvas: you are the new lantern
keeper of a floating archipelago of eight isles joined by plank bridges —
the skyward route. The whole world is open from the first step.

## The quest

1. Gather 6 sky crystals from the far edges of the isles.
2. Carry their light east and relight the Ember Lighthouse.
3. Ring the bell beneath the crescent arch of the Moon Shrine.
4. Come home along the route to Keeper Wren at the Harbor of Kites.

Then keep wandering: Crystal Grove, Glass Falls, the Windmill of Tides,
the Star Observatory and the Singing Meadow all wait off the route.

## The living world

- Islanders wander their home isles and greet you as you pass.
- Sky koi swim slow ribbons around the islands; birds cross the sky,
  butterflies loop over the flower beds, pollen rides the west wind and
  turns to fireflies after dark.
- A full day cycle — dawn, midday, dusk, night — with the lighthouse
  beam sweeping the cloud sea once it is relit, and your own lantern
  carrying a warm pool of light through the dark.
- A chart of the isles in the corner shows the route, the remaining
  crystals, your objective and where you stand; an arrow above the
  keeper always points down the route.

## Controls

- **WASD / arrow keys** — walk (the keeper leans into her stride)
- **Shift** — hurry
- **Click** — set a travel beacon; the keeper walks there
- **Touch drag** — steer
- **E** — tend the light (lighthouse door, shrine bell, Keeper Wren)
- **M** — show or hide the chart · **R** — rest at the harbor

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
```

No build step, no network requests, no libraries — every file the game
loads lives under `game/`. Photo spots for screenshots: `?shot=1` to
`?shot=4` stage the keeper at four places along the route.

## Layout

- `game/src/world.js` — islands, bridges, landmarks, walkable ground
- `game/src/actors.js` — islanders, sky koi, birds, weather of motes
- `game/src/render.js` — sky, islands, buildings, keeper, lantern glow
- `game/src/hud.js` — quest card, chart of the isles, objective arrow
- `game/src/main.js` — input, movement, the quest, the day cycle
- `main.ts` — hands the game, screenshots and dossier to the grader

MIT licensed. Built for the make.fun open world game bounty above.

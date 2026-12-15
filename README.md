# Twin Lanterns

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/nimble-ibis-68/twin-lanterns/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/nimble-ibis-68/twin-lanterns/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A spot-the-difference game about pairs of pictures that are *almost* the
same. Two lanterns hang over every scene — the original and its twin — and
somewhere between them seven small things have changed: a cat has vanished,
a sail has changed colour, the moon has thinned to a crescent. Find them
all before the timer runs out.

## How to play

- **Click or tap** either picture where the two differ. A gold ring marks
  the spot on both pictures, and the counter at the top tracks how many
  differences remain.
- **Wrong guesses** cost 5 seconds and a strike (three clean strikes are
  the difference between two stars and three).
- **Combos:** find differences within 6 seconds of each other to build a
  streak worth +25 extra points per step, on top of 100 per find.
- **Hints:** three per scene. A hint pulses a ring around one hiding place
  but costs 150 points.
- **Time bonus:** every second left on the clock is worth 10 points, so
  fast eyes beat careful ones.
- **Stars:** finish a scene for one star, finish with at most two strikes
  for two, and finish flawlessly with time to spare for three. Stars and
  best scores are saved between visits, and each scene unlocks the next.

### Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Mark a difference on either picture |
| Arrow keys or WASD | Move the crosshair (shown on both pictures) |
| Enter / Space | Mark at the crosshair |
| H | Use a hint |
| P / Esc | Pause |
| M | Mute |
| 1–5 | Pick a scene on the title screen |

## The five scenes

1. **Lantern Festival Street** — a night market strung with paper lanterns.
2. **Harbor at Dusk** — a lighthouse, two boats and the last of the sun.
3. **Garden Morning** — apples, a birdhouse and one restless rabbit.
4. **Market at Noon** — stalls, bunting and a very patient cat.
5. **Observatory Night** — snow, starlight and a listening dish.

Each scene hides seven differences of varied kinds: missing objects,
extra objects, colour changes, moved items, size changes and small
symbol swaps.

## Design notes

- **Everything is procedural.** There are no image or audio assets. Each
  scene is a painter function in `game/src/scenes.js` that draws the
  picture from a shared description; the twin is the same painter run with
  a set of difference flags switched on, so the two pictures are identical
  except exactly where a difference says otherwise. Background decoration
  (stars, cobbles, wave sparkles, snowfall) comes from a seeded RNG that
  both pictures consume identically, and idle animation (swaying lanterns,
  bobbing boats, twinkling stars) runs on a shared clock so motion never
  reads as a difference.
- **Sound is synthesized** with WebAudio in `game/src/audio.js` — plucked
  pentatonic chimes that climb with your combo, a low thud for misses, a
  sparkle for hints, and little fanfares for wins and stars.
- **No build step, no network.** Plain HTML, CSS and ES modules. Open
  `game/index.html` in a browser, or run `node serve.ts` and visit
  http://localhost:8080. Portrait windows stack the pictures vertically;
  the layout is fully responsive and devicePixelRatio-aware.
- **Screenshot states** for the store page are built in:
  `?shot=cover`, `?shot=play`, `?shot=win` and `?shot=title` set up
  deterministic scenes (see `shots.json`).
- `main.ts` packages the entry: it copies `game/` and `screenshots/` to
  the output directory and writes the `dossier.json` summary. Try it with
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Project layout

```
game/index.html      page shell (full-screen canvas)
game/src/main.js     game state, input, HUD, screens, screenshot setups
game/src/scenes.js   the five hand-designed scenes and their differences
game/src/art.js      procedural drawing helpers (lanterns, cats, boats…)
game/src/audio.js    synthesized WebAudio sound effects
screenshots/         store screenshots (first by name is the cover)
shots.json           which ?shot= state each screenshot captures
serve.ts             tiny static server for local play
main.ts              packaging: copies game/ + screenshots/, writes dossier
vendor/              the make.fun dossier library
```

## License

MIT — see `LICENSE`.

# Baraat Bawaal

A free 3D wedding race for the browser, in Hindi. Grab the varmala, dodge the chappals, reach the mandap first.

**Play: https://baraat-bawaal.pages.dev** (phone, tablet or laptop)

- Six riders, each with their own jokes, and three routes with side roads and roadblocks
- You steer everything yourself: miss a turn and you hit the footpath
- A live map, a race timer and a different last line at the end
- Unfiltered 18+ talk can be switched off before you play (Family mode)

## Screenshots

![Racing through the old city, chasing the varmala](docs/screenshots/race.jpg)

| Pick your way at a road split | Squeeze past a roadblock |
|---|---|
| ![Marine Drive splitting three ways, with the choices under the map](docs/screenshots/fork.jpg) | ![A police barricade closing half of the highway](docs/screenshots/roadblock.jpg) |

| The result, with a new line each time | On a phone |
|---|---|
| ![The end screen with places and times](docs/screenshots/result.jpg) | <img src="docs/screenshots/phone.jpg" width="240" alt="The game on a phone with touch controls"> |

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5260.

| Command | What it does |
|---|---|
| `npm test` | Plays whole races without graphics (`node test/balance.mjs 10 gali` for one route) |
| `node test/steer.mjs` | Checks that nothing turns by itself and every side road can be taken |
| `npm run build` | Builds the site into `dist` |
| `npm run voices` | Makes spoken lines that have no file yet (free Edge voices; needs Python, `edge-tts`, `imageio-ffmpeg`, `praat-parselmouth`) |
| `npm run deploy` | Publishes to Cloudflare Pages |

## Change it

- `src/config.js`: riders, routes, pickups, signboards
- `src/lines.json`: every spoken line. Lines starting with `u_` or `x_` are the Unfiltered set
- `src/sim.js`: the rules. `src/world.js` and `src/models.js`: everything you see
- The chai button stays hidden until you copy `.env.example` to `.env.local` and fill it in

Built with Three.js and Vite. All art, music and lines are made for this game; there are no film clips, real brands or copies of real people's voices.

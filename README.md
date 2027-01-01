# Baraat Bawaal

A free 3D wedding game for the browser, in Hindi. Race to the mandap, or walk around the neighbourhood and stop the wedding from falling apart.

**Play: https://baraat-bawaal.pages.dev** (phone, tablet or laptop)

**Race**

- Six riders, each with their own jokes, and three routes with side roads and roadblocks
- You steer everything yourself: miss a turn and you hit the footpath
- A live map, a race timer and a different last line at the end

**Shaadi ki Kahani (story mode)**

- The wedding manager has run away, so you walk around Bawaal Nagar and save the day
- Seven stories: missing laddoos, an offended Phupha ji, a runaway horse, a power cut, a dance battle, stolen shoes, and a last race to the mandap
- Your replies change the family's izzat and your shagun, and the wedding has three endings
- Ten envelopes are hidden around the neighbourhood

Unfiltered 18+ talk can be switched off before you play either one (Family mode).

## Screenshots

![Racing through the old city, chasing the varmala](docs/screenshots/race.jpg)

| Pick your way at a road split | Walk around the neighbourhood |
|---|---|
| ![The sea road at night with a choice of ways under the map](docs/screenshots/fork.jpg) | ![Walking towards the big tree at sunset](docs/screenshots/story-mohalla.jpg) |

| Calm down Phupha ji | Dance on the beat |
|---|---|
| ![Phupha ji complaining about his stool](docs/screenshots/story-phupha.jpg) | ![The dance battle on the wedding stage](docs/screenshots/story-dance.jpg) |

| The race on a phone | The story on a phone |
|---|---|
| <img src="docs/screenshots/phone.jpg" width="240" alt="The race on a phone with touch controls"> | <img src="docs/screenshots/story-phone.jpg" width="240" alt="Story mode on a phone with a touch stick"> |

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
- `src/story.js`: the seven stories, and `src/story-lines.json`: what people say in them
- `src/sim.js`: the race rules. `src/world.js`, `src/nagar.js`, `src/nature.js` and `src/models.js`: everything you see
- The chai button stays hidden until you copy `.env.example` to `.env.local` and fill it in

Built with Three.js and Vite. All art, music and lines are made for this game; there are no film clips, real brands or copies of real people's voices.

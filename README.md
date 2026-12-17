# No Escape, Just Beats

A desktop first-person escape game in development. Phase 01 is a technical demo. A yellow ball falls onto a test floor beside a procedural speaker and record. The panel reports renderer, physics, state, frame rate and asset status. There are no controls or sounds yet.

## Run locally

Use Node.js 24 and npm 11 (tested with 24.22.1 and 11.19.1) and a desktop browser with WebGL 2 enabled. From the project root in the WebStorm terminal run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173/ or the local address printed by Vite. Reload to see the drop again. Switching tabs suspends simulation. Stop Vite with Ctrl+C.

## Verify and build

```sh
npm test
npm run build
npm run preview
```

Tests use the Node test runner. Vite writes a deployable static site into `dist/`. Open the preview URL printed in the terminal. The initial JavaScript bundle exceeds Vite's 500 kB advisory threshold because it includes Three.js and the Rapier compatibility build with embedded WebAssembly.

For a browser check, watch the ball settle and FPS update. Resize the window, switch tabs and return. The scene should stay framed and continue without a time jump. Development code also exposes `game.restart()` through `await import('/src/main.js')` in the browser console.

## Technology and layout

Vanilla JavaScript ES modules, HTML, CSS, native DOM events and Vite. Three.js renders the scene. Rapier simulates physics at 60 Hz. The audio foundation uses Three.js and Web Audio. Barlow Condensed is packaged locally via Fontsource.

- `index.html`, `src/main.js` and `src/styles/` provide the page and startup code.
- `src/core/` coordinates rendering, state, simulation, events, assets and audio.
- `src/config/` holds game and graphics settings. World dimensions are in meters.
- `src/world/environments/` contains the temporary scene. `src/ui/` updates the overlay and `src/utils/` contains resource cleanup.
- `public/assets/` reserves models, textures, audio, images, fonts and animation directories.
- `test/` contains foundation tests. Other empty source directories reserve space for later systems.
- `docs/` contains the [design](docs/GAME_DESIGN.md), [progress](docs/DEVELOPMENT_PROGRESS.md), [event register](docs/DOM_EVENTS.md) and [credits](docs/ASSET_CREDITS.md).

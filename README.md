# No Escape, Just Beats

A desktop first-person escape game in development. Development build 0.2.0 opens on the interactive Phase 02 menu. PLAY leads to a temporary preview. The studio speaker and record are procedural. There is no playable level or soundtrack yet.

## Run locally

Use Node.js 24 and npm 11 (tested with 24.22.1 and 11.19.1) and a desktop browser with WebGL 2 enabled. From the project root in the WebStorm terminal run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173/ or the local address printed by Vite. Switching tabs suspends simulation. Stop Vite with Ctrl+C.

## Verify and build

```sh
npm test
npm run build
npm run preview
```

Tests use the Node test runner. Vite writes a deployable static site into `dist/`. Open the preview URL printed in the terminal. The initial JavaScript bundle exceeds Vite's 500 kB advisory threshold because it includes Three.js and the Rapier compatibility build with embedded WebAssembly.

## Try the menu

- Use the pointer or Up and Down to navigate. Enter or Space activates the focused button. Use Tab and Shift+Tab for forms. Escape backs out of submenus or cancels exit. The browser may handle Escape first in fullscreen.
- PLAY fades into the preview. Return to Main Menu restores navigation. EXIT offers Stay or a session-ended screen that pauses rendering. Return to Menu resumes the session.
- Settings apply immediately and persist in local storage when available. Fullscreen follows the browser. The initial reduced motion setting follows the OS. Sensitivity and inversion are saved for the future controller.
- In the development server, F3 toggles diagnostics and the original physics demonstration. The separate FPS counter is available under Settings.
- Controls shows planned bindings. Achievements starts at 0/8. Credits lists current attributions.

## Technology and layout

Vanilla JavaScript ES modules, HTML, CSS, native DOM events and Vite. Three.js renders the scene. Rapier uses a fixed 60 Hz step during the debug demonstration. The audio foundation uses Three.js and Web Audio. Barlow Condensed is packaged locally via Fontsource.

- `index.html`, `src/main.js` and `src/styles/` provide the page and startup code.
- `src/core/` coordinates rendering, state, simulation, events, assets and audio.
- `src/config/` holds game and graphics settings. World dimensions are in meters.
- `src/world/environments/` contains the studio scene. `src/ui/` handles menus and diagnostics, `src/systems/` manages preferences and `src/utils/` contains storage and resource cleanup.
- `public/assets/` reserves models, textures, audio, images, fonts and animation directories.
- `test/` contains foundation and menu state tests. Other empty source directories reserve space for later systems.
- `docs/` contains the [design](docs/GAME_DESIGN.md), [progress](docs/DEVELOPMENT_PROGRESS.md), [event register](docs/DOM_EVENTS.md) and [credits](docs/ASSET_CREDITS.md).

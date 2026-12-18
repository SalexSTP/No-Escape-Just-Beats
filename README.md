# No Escape, Just Beats

Development build 0.3.2 of a desktop first-person escape comedy. Start a new run as Boy or Girl, or continue a saved run in the Player Testing Room. This temporary space demonstrates movement, collisions, object interaction and inventory. The final escape sequence and soundtrack are future work.

## Run locally

Use Node.js 24 and npm 11 (tested with 24.22.1 and 11.19.1) and a desktop browser with WebGL 2 and Pointer Lock available. From the project root in the WebStorm terminal run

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

## Play and verify the testing room

1. Choose **New Game**, pick **Boy** or **Girl**, then choose **Start New Run** and **Click to Begin**. This second gesture lets the browser capture the mouse after loading. If permission is denied, allow pointer lock and choose Resume.
2. Move with WASD, turn with the mouse, hold Shift to sprint or C to crouch. Walk up the stairs to the left. Try the low opening under the chevron on the right, releasing C halfway through. The capsule stays short until clear.
3. Approach the central door. Within two meters, aim at the leaf until the crosshair turns yellow. Press E or left-click. Step into the swing path while closing to check that the door waits.
4. Look down at the table on the right. Right-click the note to inspect it. Close returns to play through mouse capture. Use E or left-click on the cassette. Tab opens the four-slot inventory. Tab inside menus moves focus normally.
5. Press P to pause without requesting a fullscreen exit. Try Settings → Controls for mouse sensitivity and inversion, or Graphics for reduced motion and FPS. Resume requests mouse capture. Switching tabs or leaving the window also pauses active play.
6. Choose **Save & Main Menu**. The studio shows the room, character and last save time. Reload and select **Continue Run** → **Click to Begin**. Verify your view, the door and the cassette in the inventory.
7. A confirmed **Restart** resets the room and inventory for the same character. **New Game** asks before replacing an existing run. Cancel or go back from character selection to keep your save. Replacement happens only after you start the new run and the room loads successfully.

Both characters stand 1.25 m tall with eyes at 1.15 m. Crouching lowers the capsule to 0.80 m and the eyes to 0.70 m. Both use a 0.20 m radius.

## Local saves

One active run is saved in `nejb.save.activeRun` on start, on pickup, when the door starts or finishes moving, every 15 seconds of active play, on pause and before returning to the studio. Hiding or leaving the page also triggers a save where possible. Settings and achievements remain separate.

Use the same browser profile and origin, including the port. Private browsing, clearing site data, storage restrictions or a full quota can prevent recovery. A forced shutdown may skip the last save. If saving fails, the game warns you before leaving without saving. A damaged or incompatible save disables Continue Run. You can still start a new game. See the [save format and recovery rules](docs/GAME_DESIGN.md#active-run-format).

Use P for pause in fullscreen. Escape also pauses or releases the pointer, and the browser may exit fullscreen. Settings → Graphics reflects the actual fullscreen state. Select Fullscreen there to restore it explicitly. The saved preference never starts an automatic request.

Gameplay uses physical key codes and ignores commands modified by Ctrl, Meta or Alt. System and browser shortcuts still apply. In menus, Tab moves focus normally.

Space and wheel actions are reserved for future mechanisms. There is no jump, countdown, enemy or achievement progression in the room. The optional FPS display remains available in Graphics.

## Technology and layout

Vanilla JavaScript ES modules, HTML, CSS, native DOM events and Vite. Three.js renders the scene. Rapier uses a fixed 60 Hz step for the character controller. The audio foundation uses Three.js and Web Audio. Barlow Condensed is packaged locally via Fontsource.

- `index.html`, `src/main.js` and `src/styles/` provide the page and startup code.
- `src/core/` coordinates rendering, state, simulation, events, assets and audio.
- `src/config/` holds game and graphics settings. World dimensions are in meters.
- `src/player/` handles input, view and the capsule. `src/interactions/` handles ray queries and doors. `src/inventory/` stores session items.
- `src/world/environments/` contains the studio and Player Testing Room. `src/ui/` handles menus, HUD and the FPS counter, `src/systems/` manages preferences and run saves and `src/utils/` contains storage and resource cleanup.
- `public/assets/` reserves models, textures, audio, images, fonts and animation directories.
- `test/` contains foundation, menu, movement, collision, interaction and save tests. Other empty source directories reserve space for later systems.
- `docs/` contains the [design](docs/GAME_DESIGN.md), [progress](docs/DEVELOPMENT_PROGRESS.md), [event register](docs/DOM_EVENTS.md) and [credits](docs/ASSET_CREDITS.md).

# No Escape, Just Beats

Development build 0.7.1-1d of a desktop first-person escape comedy. Chapter I opens in Mr. X’s 7 × 6 × 2.6 m residential basement. Solve [ten interconnected puzzles](docs/BASEMENT_PUZZLES.md) in any order their clues permit. You have three minutes from the moment you gain control. Restore power at the fuse panel to operate the radio, amplifier, UV switch and keypad. Three incorrect codes start a 30-second flood countdown. It appears in red below the yellow basement countdown. Both run simultaneously. Use E on each red valve and tap Space twice per wheel in the green zone to stop it. A second flood runs against both deadlines. Reading, inventory and devices consume active time. Pause and hidden tabs freeze them.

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

## Explore Chapter I

1. Choose **New Game**, pick **Boy** or **Girl**, then choose **Start New Run** and **Click to Begin**. This second gesture lets the browser capture the mouse after loading. If permission is denied, allow pointer lock and choose Resume.
2. Move with WASD, turn with the mouse, hold Shift to sprint or C to crouch. A full stamina bar allows eight seconds of sprinting. After exhaustion, sprinting resumes at 20%.
3. Face the record logo at spawn. Visit the fuse bench on the left and the radio on the right. Turn around for the toys, storage cabinet and security door. The [layout and object register](docs/GAME_DESIGN.md#basement-object-register) describe the coordinates and stations.
4. Aim within two meters and press E. Inspect the physical notes, swap pieces, turn knobs and use the keypad directly. Use Close to return from a solved device and recapture the mouse. Tab opens your inventory. Click a slot to equip its item, then use E on a compatible target.
5. Press P to pause without requesting a fullscreen exit. Try Settings → Controls for mouse sensitivity and inversion, or Graphics for reduced motion and FPS. Resume requests mouse capture. Switching tabs or leaving the window also pauses active play.
6. Choose **Save & Main Menu**. The studio shows the room, character and last save time. Reload and select **Continue Run** → **Click to Begin**. Verify your position, view, equipped item, puzzle progress and door state.
7. A confirmed **Restart** resets the room and inventory for the same character with a fresh layout and a full clock. **New Game** asks before replacing an existing run. Cancel or go back from character selection to keep your save. Replacement happens only after you start the new run and the room loads successfully.

8. After entering the correct code, back away from the swing of the door. Press E on the door and walk through before either clock expires. The first crossing records the escape and freezes both deadlines. Follow the service passage upstairs. Use E to open the wooden door into the utility room. E opens and closes the same steel door from either side. You can return downstairs at any time. Stair B at the north end of the hall and stair A near the front exit each lead upstairs. Exploration is untimed.
9. **Try Again** after either failure keeps your character and generates new puzzles. Only a physical escape unlocks **Speedrunner** (within 90 active seconds) or **Swimming Lessons** (during a flood).

Both characters stand 1.25 m tall with eyes at 1.15 m. Crouching lowers the capsule to 0.80 m and the eyes to 0.70 m. Both use a 0.20 m radius.

## Local saves

One active run is saved in `nejb.save.activeRun` silently on start, every five active seconds (every second during a flood), on pause and before returning to the studio. Hiding or leaving the page also triggers a save where possible. Settings and achievements remain separate. Schema 9 checkpoints stamina, puzzle changes, items, device closures and both clocks. Schema 6 saves keep elapsed time and the flood deadline, with at most 180 seconds left on the main clock. Untimed schema 4 and 5 saves receive full initial time budgets. The saved clock stays frozen while the game is closed or waiting for mouse capture. Failure clears the active slot. Escape replaces it with a unified checkpoint containing your floor, pose, door positions and unchanged grace allowance. The most recent successful handoff is kept separately in nejb.chapter1.escaped. Older saves require a new game. An incompatible slot stays intact until a new run is successfully saved.

Use the same browser profile and origin, including the port. Private browsing, clearing site data, storage restrictions or a full quota can prevent recovery. A forced shutdown may skip the last save. If saving fails, the game warns you before leaving without saving. A damaged or incompatible save disables Continue Run. You can still start a new game. See the [save format and recovery rules](docs/GAME_DESIGN.md#active-run-format).

## Browser controls

Use P for pause in fullscreen. Escape also pauses or releases the pointer, and the browser may exit fullscreen. Settings → Graphics reflects the actual fullscreen state. Select Fullscreen there to restore it explicitly. The saved preference never starts an automatic request.

Gameplay uses physical key codes and ignores commands modified by Ctrl, Meta or Alt. System and browser shortcuts still apply. In menus, Tab moves focus normally.

Inventory contains only owned objects. Click the selected item again to put it away. No journal records digits or calculates the exit code. Revisit the physical clues as needed. Solving the fuses restores warm room lighting and supplies the permanently plugged-in UV lamp. Use E separately on the inspection plate and rocker switch.

Left-click a paper fragment for one clockwise quarter turn. Drag to place it. Drag around the radio knob or winding key to turn it. The FM dial covers 87.5–108.0 MHz in 0.1 MHz steps. Keep the receiver steady for 1.5 seconds to lock a station. Drag the mirror horizontally or the lock wheels vertically. The optional FPS display remains available in Graphics.

## Technology and layout

Vanilla JavaScript ES modules, HTML, CSS, native DOM events and Vite. Three.js renders the scene. Rapier uses a fixed 60 Hz step for the character controller. Three.js and Web Audio mix positional effects, music and ambience. Audio settings include mute, separate volume sliders and optional final-ten-second ticking. See the [audio manifest](docs/AUDIO_MANIFEST.md) for all effects and the supplied Basement Frequency track. Barlow Condensed is packaged locally via Fontsource.

- `index.html`, `src/main.js` and `src/styles/` provide the page and startup code.
- `src/core/` coordinates rendering, state, simulation, events, assets and audio.
- `src/config/` holds game and graphics settings. World dimensions are in meters.
- `src/player/` handles input, view and the capsule. `src/interactions/` handles ray queries and doors. `src/inventory/` stores session items.
- `src/world/environments/` contains the studio and the old controller test fixture. `src/world/basement/` builds Chapter I, procedural materials, furniture, lights and collision geometry. `src/world/house/` builds the two residential floors, furnishings and stairs. `src/ui/` handles menus, HUD and the FPS counter, `src/systems/` manages preferences and run saves and `src/utils/` contains storage and resource cleanup.
- `src/puzzles/` generates and validates runs and enforces puzzle rules. PuzzleWorld updates the existing scene. PuzzleUI handles close-ups and physical paper assembly. EquippedItemSystem moves each original model between its world mount and the foreground grip.
- `public/assets/` reserves models, textures, audio, images, fonts and animation directories.
- `test/` contains foundation, menu, movement, collision, interaction, save and randomized puzzle tests. Other empty source directories reserve space for later systems.
- `docs/` contains the [design](docs/GAME_DESIGN.md), [progress](docs/DEVELOPMENT_PROGRESS.md), [event register](docs/DOM_EVENTS.md) and [credits](docs/ASSET_CREDITS.md).

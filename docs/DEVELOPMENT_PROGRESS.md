# Development progress · 0.3.2

## Phase 01 · Foundation

Vite, native modules, Three.js rendering, studio geometry, Rapier physics, Web Audio preparation, asset loaders, state, event cleanup and a single animation loop.

## Phase 02 · Main menu and UI

- Reused the studio with gentle camera movement, parallax, vinyl rotation, moving speaker cone and animated lights. The normal menu leaves physics idle. Hidden tabs and ended sessions suspend the loop.
- Added six menu actions, keyboard navigation, native focus-managed exit confirmation, reduced motion and a guarded fade transition. Return paths reuse the existing renderer and loop.
- Added validated local settings, volume routing, mute, FPS counter, resolution scale, shadow sizes, fullscreen handling and mouse preferences. Low, medium and high select 60%, 80% and 100% render scale with 512, 1024 and 2048 shadow maps respectively.
- Added the bindings list, eight persistent achievement flags and credits. The sound hooks accept future decoded buffers. No music or sound effects are shipped.
- Node tests cover the original foundation, settings validation, storage failure, state restoration and session suspension. See the DOM event register for current coverage.

## Phase 02.1 · Menu refinements

- Added thin charcoal scrollbars with muted gray thumbs and yellow hover feedback. Tightened Settings and Controls spacing on shorter screens. Overflow remains scrollable.

## Phase 02.2 · Diagnostics

The optional FPS counter runs independently under Settings → Graphics. Renderer checks, console error logging and the internal physics demo remain available for debugging.

## Phase 03 · Player Testing Room

- Added a first-person camera and Rapier kinematic capsule with acceleration, gravity, sliding, sprint, crouch clearance, stairs, reduced motion and movement metadata.
- Added a removable testing room, interactive hinged door, readable note, one demo cassette, four inventory slots, a contextual HUD and a placeholder for clues.
- Added gesture-based Pointer Lock, pause and resume, reused Settings and Controls, session restart and a return path to the studio. The original loop, FPS setting and achievement data are retained.
- Automated tests exercise movement, camera settings, ground contact, stairs, walls, furniture, the passage, door obstruction, ray occlusion and pickup. See the README for browser checks.

## Phase 03.1 · Controller corrections

- Cut the wall back to the outside of the frame and joined the two jambs below the header. Kept shadows enabled and aligned the hinge and collision shape.
- Switched hold-to-crouch to C and primary pause to P. The browser controls Escape and can leave fullscreen. The fullscreen preference persists independently of the current checkbox state.
- Restricted mouse look to active pointer lock, reset inputs and frame timing on interruptions, interpolated fixed-step positions and eliminated idle drift on settled flat ground. Physical mouse spikes were not reproduced in automated browser tests.

## Phase 03.2 · Player scale, character choice and run saves

- Changed standing and crouching heights to 1.25 and 0.80 m, eye heights to 1.15 and 0.70 m and radius to 0.20 m. The existing 1.18 m passage still requires crouching. Furniture, room and studio framing are unchanged.
- Added per-run Boy and Girl selection with shared movement and placeholder portraits. New Game and Restart require confirmation when replacing progress. Continue Run shows the saved room, character and time.
- Added a versioned active slot independent of preferences and achievements. Autosaves cover start, pickup, door motion, active play intervals, pause, return to menu and page lifecycle events. Restore validates the capsule after rebuilding the room and falls back to the rug when blocked.
- Added tests for save validation, failures, restored state and collision safety. See the [design notes](GAME_DESIGN.md#active-run-format) for the schema and the [README](../README.md#local-saves) for browser storage limits.

## Remaining work

Character models, avatar animations, mirrors, final basement and house, puzzles, gameplay timers, flooding, AI, spatial audio and footstep sounds, real clues and inventory content, special actions, wheel-operated mechanisms, achievement conditions, final assets, cutscenes and endings remain future work. The initial bundle still includes the full Rapier compatibility build.

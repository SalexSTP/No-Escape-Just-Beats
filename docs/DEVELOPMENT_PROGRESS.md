# Development progress · 0.7.1-1d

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

## Phase 04 · Chapter I — The Basement

- Replaced the playable test room with a 7 × 6 × 2.6 m residential basement. The old room remains a controller test fixture.
- Built four stations, an original record emblem and prints, central curled rug, locked metal exit, plumbing and alarm. The [object register](GAME_DESIGN.md#basement-object-register) documents 38 roots including six cartons and five inaccessible objects.
- Added shared procedural PBR materials, printed details, instanced decorations, one cached shadow map, contact shadows and static Rapier collision geometry.
- Added basement run schema version 2. Legacy room saves show an explanation. Settings, achievements and the silent save policy remain independent of chapter logic.
- Added reachability, movement, exit collision and save compatibility tests. No new native DOM event types were necessary.

## Phase 05 · Basement puzzles

- Linked the four puzzle chains, loose rug and security keypad to existing station roots. The collision-aware door leads to a temporary completion screen.
- Added close-up devices, a Tab clue journal, two physical pickups, synthesized sound cues and synchronized world animations. Reduced motion settles moving parts immediately.
- Added schema 3 with per-run solutions, progress, failure counts, pose restoration and a new-game notice for old development saves. The third failed complete code emits a single event. Further attempts remain possible.
- Added randomized logic tests across 1,000 layouts. See [puzzle guide](BASEMENT_PUZZLES.md) for reproduction steps and [event register](DOM_EVENTS.md) for native input.

## Phase 05.2 · Physical interactions

Device inspection uses the basement meshes and a separate camera. Players read notes in place, equip real inventory items and manually install batteries and the winding key. The fixed red lamp reveals paper, the independent FM receiver requires stable tuning and the keypad latches a visible alarm. Schema 5 stores item locations, equipment and device state. See [station guide](BASEMENT_PUZZLES.md).

The journal and automatic clue tracking are removed. E handles world interactions. Paper fragments and number wheels are movable Three.js meshes. The FM dial uses 0.1 MHz steps, with 1.5 seconds of uninterrupted reception. The mirror reflects the physical clue. The third complete wrong attempt triggers the alarm once, even before any puzzles have been solved.

The test suite covers 1,000 randomized layouts, all 204 FM targets, manual equipment, visibility, alarm persistence, collision checks and Continue Run. The five-minute target still needs timed playtesting.

The v0.5.2 pass replaces portable UV equipment with a fixed emitter, a battery compartment and paired cylindrical cells. Selected fuses move forward and blocks rise 7.3 cm. Swaps commit after placement. The key rides on the drawer floor behind a folding front. The radio has separate inset frequency and waveform windows. Schema 4 runs migrate on load.

## Phase 05.3 · Environmental props and collisions

- Moved the blank UV paper to the lower electrical bench and replaced the drawer with a hinged key cabinet. Shelf panels and the moving door have collision geometry.
- Expanded the saved carton layout to 6–10 physical cartons, with 1–4 per color. Existing slot indices and schema 5 remain compatible.
- Added fixed fuse clips and ceramic mounts, a low-profile animated rocker and a hollow glazed mug with curved lettering.
- Regression tests check 100 physical layouts against the padlock counts, shelf movement in three modes, door clearance and paper reach at both eye heights.

## Phase 05.3.1 · Device corrections

Corrected the UV rocker markings, clockwise paper turns and drag handling. The cabinet mirror now reflects a permanent reversed card through framed glass on a rotating stand. The save format and generated puzzle targets are unchanged.

## Phase 05.4 · Basement graphics

Reworked security hardware, shelf toys, workbench equipment, the cast radiator and audio details. The material library separates painted finishes from directional brushed metals and maps wood along long furniture members. Decorative parts share geometry, use instancing or merge by material. Moving and interactive meshes remain independent. Rendering retains the existing reflection texture, resolution scale and shadow presets. Save schema 5 remains unchanged.

See [asset credits and replacement briefs](ASSET_CREDITS.md) for the procedural art inventory.

## Phase 05.4.1 · Environmental weathering

Added localized moisture and paint damage around the risers, vent, light well and corners, floor traffic marks, and ceiling stains at pipe supports. Weathering uses a separate seed and is baked when the room is built. Static slabs are batched by surface and prop finishes are cached by material and treatment. No extra rendering pass or saved data is required.

The radio bench and music box keep their original finishes. Tests check material isolation, wall and slab UVs, and the original carton palette across randomized layouts.

## Phase 06 · Timed escape

The five-minute clock and one-shot 30-second flood share an active time source. Added the dual HUD, bounded water shader, emergency illumination, underwater fog, two failure screens and the Chapter I result. Physical crossing records the house grace period and awards eligible basement achievements. Schema 6 restores both clocks and keeps the chapter handoff separate from active runs. See [deadline and save rules](GAME_DESIGN.md#basement-deadlines-and-escape).

## Phase 06.1 · Gameplay and electricity

The basement now allows 180 seconds. Escaping within 90 active seconds earns Speedrunner. New unlocks queue below the FPS display. Fuses restore room lighting and supply the fixed lamp through its wall plug. The keypad LEDs track incorrect submissions and successful access independently of mains power. Schema 7 migrates older runs and removes battery state.

## Phase 06.2 · Immersive basement audio

The shared Web Audio mixer plays local effects and ambience. Session bindings follow footsteps, device changes, the radio, flood and chapter lifecycle. The [asset manifest](AUDIO_MANIFEST.md) describes the optional radio file and verification steps.

## Phase 06.3 · Audio, movement and visual polish

Recorded footsteps, flood water and FM interference replace earlier effects. Solved devices wait for explicit closure. The mirror retains its planar reflection in a cast swivel stand. Schema 8 persists sprint stamina, recovery delay and exhaustion.

## Phase 06.3.1 · Sound pack and HUD

Integrated Sound Pack v1, including the full radio track, randomized footsteps, keypad cues and a single flood loop. The stamina bar is centered at the bottom.

## Phase 06.4 · Flood recovery and electricity

The fuse panel now supplies the music bench and exit lock. Two emergency valves provide one recovery per run. Schema 9 preserves their positions, water depth, drainage and suspended time. Water slows movement by depth. The sound mix uses the supplied recordings and retains Basement Frequency. Recovery unlocks Not a Plumber.

## Phase 07.1 · House exploration

Physical basement escape saves a playable house checkpoint. Enter House opens the furnished two-story home with two independent staircases, a gallery and three hinged room doors. Continue Run restores both floors and stair positions. The recorded grace allowance stays frozen. House audio, pursuit, puzzles and endings remain future work.

## Phase 07.1.1 · House blockout

Replaced the gallery layout with the two supplied plans. The house uses aligned switchback stairs, framed window openings, a utility entrance sharing the basement steel door model and six reserved wardrobe sites. Furniture is provisional. No pursuit, hiding or house puzzle logic is active.

## Phase 07.1.1a · Unified residence

Replaced the chapter screen and separate house session with a physical return route through the utility stair. A single player and physics world span all floors. Visibility groups and floor lighting follow the player. Layout 3 checkpoints include the frozen escape result, world position and ten moving doors.

## Phase 07.1.1b · Architectural cleanup

Closed the utility window and added a two-sided wooden service door on a level landing. Reworked the return walls, baseboards, frame joints and stair rails. Continuous floor surfaces share a common wood grain scale across doorways.

## Phase 07.1.1c · Stairwell and wardrobe fixes

Aligned the upper stairwell returns with the slab edges and moved the east kitchen window clear of the refrigerator. Both basement cabinet leaves rotate around their hinge pins at full width. The Stock Check list stays pinned to the left leaf during opening and after Continue Run.

## Phase 07.1.1d · Doors, wardrobe and seamless rendering

Profiling traced every freeze to one cause. Three.js builds each shader for an exact light count, so lights becoming visible recompiled the whole view. The steel door and basement stairs were two cases. Restoring power, opening the wardrobe, flooding and diving were others. PrepareResidence now queues every reachable light set in parallel and draws each once behind the loading fade. The flood lamp and fog stay in the light set at zero strength, and house lamps switch as one group per level.

Rebuilt the storage wardrobe with framed and fielded panels, mitred mouldings, brass hinges and pulls, and its own aged timber maps. Its leaves have moving colliders and wait ajar for the player. The front exit is a locked hinged door with its own collider. A door blocked by a character can be reversed with E, and InteractiveDoor.step accepts any number of character colliders.

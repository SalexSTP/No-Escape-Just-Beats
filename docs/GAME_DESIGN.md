# Game design

No Escape, Just Beats is planned as a desktop first-person puzzle and stealth comedy. A fictional music producer, Mr. X, patrols a two-story suburban house at night. Warm, readable rooms with occasional purple and blue accents should support comic timing and visual clues. Interface colors are black, white and yellow.

## Planned progression

1. Escape a locked basement within three minutes by solving ten interconnected puzzles. Three incorrect submissions start a second, 30-second deadline.
2. Explore the house during a grace period, investigate clues and avoid Mr. X during the hunt. Collect four key fragments and uncover the final access code.
3. Escape through the front door. Future systems include musical distractions, achievements, cinematics and multiple endings.

## Current scope · Phase 07.1.1d

Mr. X maintains the music bench, radio, records, posters and music box. Their clean finishes contrast with scratched utility enamel, worn toys, faded fabric and moisture around the plumbing. Wear stays off clues, displays and the removable fuses. Carton wear follows the folds and edges while preserving each puzzle color.

Chapter I is a 7 m wide, 6 m deep, 2.6 m tall concrete basement with 0.20 m perimeter walls. One world unit equals a meter. The floor center is (0, 0, 0). East is +X, up is +Y and north is −Z. The rug spans 2.5 × 1.8 m. Both characters spawn on it at (0, 0, 0.38) plus the 0.01 m collision margin, facing north.

| Location | Center X, Z in meters | Landmarks |
| --- | --- | --- |
| Northwest | −1.99, −2.57 | Fuse bench, task lamp, tool board |
| Northeast | 1.99, −2.57 | Receiver, tape deck, record award |
| Southwest | −1.98, 2.64 | Low toy shelf and moon print |
| Southeast | 2.11, 2.57 | Double cabinet and brass padlock |
| South | 0, 3 | Locked metal door, keypad, flood warning |
| West and east | −3.5 and 3.5, near 0 | Pipe valves and drain opposite a cool light well |

## Basement object register

The physical interaction targets and their progression are described in [Basement puzzles](BASEMENT_PUZZLES.md). The existing studio and four basement stations share one renderer. Device close-ups use a temporary perspective camera. The player retains the original camera and capsule. The equipped item follows a character-specific right-hand attachment. Each clue is read at its physical source. The inventory never archives clues or computes a code for the player.

Tab opens the physical inventory. Selecting a slot equips or stows one item and requests mouse capture. EquippedItemSystem moves the original mesh to a foreground scene and renders it after the room with the same renderer. Grip movement follows walking speed and stops with reduced motion. E applies only the selected object to a compatible target. The red desk lamp contains a fixed UV emitter. The window provides cold ambient light until the fuse panel restores the overhead and wall lamps. The same circuit powers the permanently plugged-in UV lamp, which stays off until switched on. The same fuses enable the radio, amplifier meters and electronic exit lock. No other puzzle is required for fuse access. The UV digit requires illumination of the placed paper.

The FM dial accepts circular drags. Its integer scale runs from 875 to 1080 in tenths of a MHz. Exact reception for 1.5 seconds produces a stable signal. Tuning and paper assembly are independent, and both are required at the exit.

The storage wardrobe opens on two hinged leaves. LeafCollider moves a Rapier box with each one, and both wait at the first body in their swing. A run saved inside that swing resumes with the wardrobe shut and opens it once the space is clear.

The toy cabinet has a fixed floor and a hinged door. The door samples its swing against the player capsule and waits for clearance. Its Rapier collider follows the leaf. The key stays on the floor and becomes selectable only at full opening. The blank UV paper retains its original inventory ID for save compatibility and now starts on the lower electrical bench shelf.

## Rendering and collisions

Shaders depend on the number of visible lights. Add a light only to an existing set, or add its new combination to the stages in PrepareResidence. A test walks every floor and rejects unprepared sets.

BasementEnvironment composes the station builders with BuildKit. Seeded canvas maps supply color and bump variation for concrete, steel, wood and fibers. Printed artwork, signs and the patterned rug are drawn locally. Standard materials share maps and the existing studio environment provides reflections. Warm ceiling and task lighting, a cool high window and hemisphere fill keep the corners readable. A single spotlight uses a cached PCF shadow map at 512, 1024 or 2048 pixels according to the graphics preset. Moving parts invalidate the shadow map. The UV spot adds a localized glow without another shadow map. Contact shading is decorative and ignores rays.

Static siblings with identical geometry and materials are instanced where possible. Each PlaySession owns its scene, textures, instanced buffers, shadow map, interactions and Rapier world. The studio retains ownership of its reflection texture. Simplified cuboids cover floor, ceiling, walls, posts, benches, cartons, radiator, plumbing, shelving and cabinet. The south wall stops at the frame. The 1.01 × 2.11 m leaf uses InteractiveDoor's own collider. Small clutter uses visible geometry for occlusion without extra obstacles underfoot.

## How to explain the controller

1. **Capture and context.** The menu fades through LOADING to READY. Click to Begin asks the browser for pointer lock on the canvas. Only a successful pointerlockchange enters BASEMENT or HOUSE. Inventory, device views and pause clear held keys, stop movement and release the pointer. P pauses and releases pointer lock. Escape is a secondary pause or release mechanism and may also exit browser fullscreen. Blur, a hidden tab, a fullscreen change or an unexpected unlock pause active play. Close and Resume use a fresh gesture. A rejected request leaves an actionable pause screen. PUZZLE keeps the chapter active. Crossing the steel threshold changes the chapter state in place and preserves pointer lock.
2. **Look.** PlayerInput forwards physical key codes and relative mouse movement. PlayerController converts mouse pixels to yaw and pitch using sensitivity, applies inversion and clamps pitch to ±85°. Each mouse event already represents a displacement, so it needs no frame-time multiplier. YXZ rotation keeps roll at zero. Only the focused, locked canvas in active play accepts mouse input. Invalid numbers and samples older than the current lock are discarded. Each valid event updates the view immediately, without a speed cap.
3. **Move.** GameLoop accumulates bounded frame time and calls the active session at 60 Hz. Each frame runs at most six fixed steps. Pause and scene changes clear the accumulator. Hold C to crouch or Shift to sprint. Normalize the WASD vector before rotating it by yaw. Velocity approaches the target at 28 m/s². Standing, sprinting and crouching target 2.5, 4.2 and 1.2 m/s respectively. Gravity acts along negative Y. Grounded sprint movement consumes 100 stamina in eight seconds. After one second without sprinting, full regeneration takes six seconds. Exhaustion blocks sprinting until 20 points return. Only active movement simulation advances stamina. Schema 9 stores value, delay and exhaustion. Older runs start with a full bar.
4. **Collide.** PlayerPhysics asks Rapier's kinematic character controller for a safe displacement before moving a standalone capsule. Collision groups separate player and scenery. Slide, a 0.21 m automatic step, 0.23 m ground snap and 45° slope limits support stairs and walls. The capsule radius is 0.20 m. Its total height changes from 1.25 to 0.80 m by shifting its center above the same foot position. Rapier takes half the cylindrical length, so `height / 2 - radius` gives 0.425 m standing and 0.20 m crouching. Both rounded caps count toward total height. On flat static ground, the controller waits for a stable contact and zero horizontal velocity before skipping idle corrections. A standing shape query excludes the player and prevents standing without overhead clearance.
5. **See and hear.** Camera eye heights are 1.15 and 0.70 m above the feet. The renderer blends the previous and current fixed positions by the remaining fraction of a step. Only physics writes the capsule position. Both samples start together on spawn and resume. Step smoothing, bob and a 75° to 80° sprint FOV affect only the view. Reduced motion suppresses those effects. PlayerController.motion exposes actual speed, stance, ground contact, surface, step count and elapsed time since the last step. Steps use surface-specific recordings. The radio mixes FM hiss and conversation while tuning. A single descending keypad warning accompanies the red warning light.
6. **Interact.** A Three.js ray travels two meters from the center of the view. The nearest visible mesh blocks everything behind it. Walking up its parent chain maps nested geometry to a registered root. A disabled or unregistered first hit offers no action. The first hit must be within the target radius and pass its visibility, enabled and optional accessibility checks. E activates the first enabled world target.
7. **Reset.** PlaySession owns the temporary scene, input listeners, separate Rapier world and inventory. Confirmed Restart releases them and creates a fresh session with a new ID, randomized layout and the same character. Save & Main Menu writes a snapshot before releasing them and returning to the studio. Both paths use the original renderer and animation loop. The permanent settings store and achievement flags live outside this session.

## Characters and future rendering

New Game opens a choice of Boy or Girl after confirmation if a valid run exists. The choice becomes part of the run only on Start New Run. Both definitions in `src/config/characters.js` share `playerConfig`, including movement speeds. The portraits are temporary interface artwork. The studio camera keeps its own framing.

The planned paths are `public/assets/models/characters/player-boy.glb` and `public/assets/models/characters/player-girl.glb`. Neither is requested yet. Each definition reserves an audio profile, idle, walk, run, crouch and hand animation mappings, and shadow and mirror flags. A future animation mixer can use the controller's motion data and follow the interpolated feet. The Rapier capsule remains independent of the model.

For mirrors, assign the future body and each descendant mesh to layer 1. Keep the primary camera on layer 0 and enable both layers on the reflection camera. Let the shadow pass include the body and enable shadow casting on its meshes. Render first-person hands separately so they can be excluded from reflections. The inspection mirror uses a 768 × 768 planar reflection on rectangular glass. The reversed card is mounted on the inside of a shelf rail at the point where the reflected viewing ray meets it at the generated angle. Alignment within two degrees records completion. The paper remains fixed throughout. Mechanism views exclude their separate clue on layer 3. No player body or arm models are loaded.

## Basement deadlines and escape

ChapterClock samples monotonic time in integer milliseconds. It is independent of GameLoop’s capped physics steps. Timing starts on the first successful mouse capture. Intentional releases for inventory, paper, puzzles and keypad entry leave it running, as does a moving door. A real pause or suspension freezes both deadlines. On return, hidden device views resume their clocks and paused gameplay waits for capture. The yellow basement countdown stays visible during active play. A smaller red countdown appears directly below it only during flooding.

The basement budget is 180 seconds. Each third complete wrong entry after a reset triggers a 30-second emergency. Both deadlines advance together during every flood, including valve interactions. Each successful Space press on a valve closes it by 45 degrees and reduces inflow by seven percentage points without extending the deadline. The fourth hit earns Not a Plumber, resets keypad attempts, cancels only the flood deadline and drains the room over ten active seconds. A second flood backflows through the grate, keeps both valves shut and advances both clocks. An overdue frame stops at the earlier deadline. Exact ties resolve to TIME'S UP. FLOODED and TIME'S UP use the same guarded transition through black. Both freeze input and simulation and provide a fresh retry or the main menu.

Unrestricted water rises at 0.056 m/s up to 1.68 m. Movement scales continuously from full dry speed to a minimum of 25% at chest height for the current stance. The existing renderer shades a transparent rippled mesh with the room lights and environment map. The surface ignores raycasts, never touches Rapier and becomes clearer in close-ups. The camera gets a blue-green fog below water. Reduced motion freezes ripples and the emergency light pulse. The initial Low grid uses fewer vertices. Preset resolution and shadows still apply. The physical red warning light stays on during each emergency. Incoming water and rising ambience share a separate channel. Submersion applies a gentle low-pass filter to the room mix. See the [audio manifest](AUDIO_MANIFEST.md) for playback and restore rules.

The keypad checks all ten puzzles including its own code entry. It releases the bolt. The player must press E on the door and physically cross the open threshold at Z ≥ 2.92 m and |X| < 0.32 m. Only that crossing grants Speedrunner for elapsed time at or below 90 seconds or Swimming Lessons for escaping during a flood. Achievement flags are independent and each unlock event fires once. Chapter completion leaves the overall game unfinished.

## Active run format

Schema 9 stores stamina, the run identity, character, player pose, inventory IDs, device state and exit door in nejb.save.activeRun. Puzzle state includes the equipped ID, key installation, UV power and paper placement. Saves validate item ownership, prerequisites and the alarm flag. Continue rebuilds room geometry before checking the saved pose. See [Basement puzzles](BASEMENT_PUZZLES.md).

The clock snapshot contains started, elapsed, remaining and floodRemaining in seconds. A null floodRemaining means no inflow. Schema 9 stores water height, drain milliseconds and both valve hit counts. Previously suspended milliseconds in older saves are retained only to validate the saved balance. Two hits on each valve permanently consume recovery. Older flooded saves keep their remaining time and start with zero hits. For older saves with solved radio or keypad attempts, migration restores the fuses to their generated solution so powered progress remains usable. The puzzle flag and attempt count must agree. Continue loads the same deadlines, water level, lighting, door pose and puzzle layout. No wall-clock time is deducted offline. The active slot updates on changes, pause, suspension, every five active seconds and every second during flooding. Schema 4 and 5 runs keep their progress and start with 180 seconds and a concurrent 30-second flood if already alarmed. Schema 6 migration caps remaining time at 180 seconds and preserves elapsed time and flood time. The optional legacyBudget field records elapsed plus capped remaining seconds for subsequent clock validation. Migration removes obsolete battery ownership, equipment and installation flags. Fuse completion determines mains power. Earlier versions require a new run.

Failure removes the active run. A successful crossing stores the versioned nejb.chapter1.escaped handoff with the run ID, character, completed puzzle state, door, inventory, elapsed and remaining seconds, flood status and grace. Grace equals remaining basement seconds plus 60. Later failures leave the last handoff intact. The same crossing writes an active schema 9 house checkpoint. Continue Run restores the character, floor, position, camera angles, crouch, stamina, door angles and swing targets. The completed puzzle state and escape times remain frozen. The two mandatory items have already been installed.

## House exploration

The basement floor is world Y = 0. The ground floor center is (−4.2, 3, 2.72), with the upper floor at Y = 5.85. One Three.js scene and one Rapier world hold all three levels. A concrete passage beyond the original steel leaf leads east to an enclosed switchback stair. Its return flight ends on a level landing at the wooden utility door. The door swings into the room and opens with E from either side. Both directions use the same colliders, including when retracing the route after escape.

The first outward crossing freezes the clocks, records grace and awards eligible achievements. The water stays at its last depth inside the basement. Its resistance and underwater effect end at the room boundary. Basement Frequency fades on exit and plays again on return. Revisiting the room cannot restart the clocks or award a second escape. The front exit remains locked.

The 16 × 13 m footprint follows the supplied ground and upper plans. The 2.8 m nominal hall runs north to south, between the living and dining rooms on the west and the kitchen and laundry on the east. Upstairs the same walls separate the main and guest bedrooms from the toy room and bathroom. Nine interior doors and a wide living-to-dining passage serve both floors.

Stair A climbs east then returns west. B climbs north then returns south. Each has a level turn and inclined collision surfaces beneath visible treads. Floor spacing is 2.85 m with 2.65 m clear height. The hall-side stair openings serve the appropriate flight at each level. The H1–H6 cabinet volumes reserve future hiding locations. Framed glazing looks onto a neutral background.

Schema 9 layout 3 saves world poses and door swings. Layout 2 positions are translated once from house coordinates. Earlier gallery checkpoints relocate to the utility entry or upper hall on the same floor with reset house doors. Escape results and character progress carry over.

The service door adds a saved swing angle and target. Earlier checkpoints on the service ramp retain their clearance above the revised slope. A checkpoint in the old opening starts with the door open. Each residential floor uses a single oak surface with cutouts for the two stair wells on the upper floor.

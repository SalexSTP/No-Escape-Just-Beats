# Game design

No Escape, Just Beats is planned as a desktop first-person puzzle and stealth comedy. A fictional music producer, Mr. X, patrols a modern two-story house at night. Warm, readable rooms with occasional purple and blue accents should support comic timing and visual clues. Interface colors are black, white and yellow.

## Planned progression

1. Escape a locked basement within five minutes by solving ten interconnected puzzles. Later work will cover randomization, timers and flooding.
2. Explore the house during a grace period, investigate clues and avoid Mr. X during the hunt. Collect four key fragments and uncover the final access code.
3. Escape through the front door. Future systems include spatial sound, musical distractions, inventory, achievements, cinematics and multiple endings.

## Current scope · Phase 03.2

The animated studio menu leads to a 12 × 10 m Player Testing Room with a 2.8 m ceiling. The rug marks the spawn. The player faces a hinged door, a table with a note and demo cassette, a staircase on the left and a low passage under the chevron on the right. The secondary room holds a cabinet and window. The environment is disposable practice geometry. Progression and achievement conditions are inactive.

## How to explain the controller

1. **Capture and context.** The menu fades through LOADING to READY. Click to Begin asks the browser for pointer lock on the canvas. Only a successful pointerlockchange enters TEST_ROOM. Inventory, inspection and pause clear held keys, stop movement and release the pointer. P pauses and releases pointer lock. Escape is a secondary pause or release mechanism and may also exit browser fullscreen. Blur, a hidden tab, a fullscreen change or an unexpected unlock pause active play. Close and Resume use a fresh gesture. A rejected request leaves an actionable pause screen. PUZZLE and CUTSCENE are reserved state names.
2. **Look.** PlayerInput forwards physical key codes and relative mouse movement. PlayerController converts mouse pixels to yaw and pitch using sensitivity, applies inversion and clamps pitch to ±85°. Each mouse event already represents a displacement, so it needs no frame-time multiplier. YXZ rotation keeps roll at zero. Only the focused, locked canvas in active play accepts mouse input. Invalid numbers and samples older than the current lock are discarded. Each valid event updates the view immediately, without a speed cap.
3. **Move.** GameLoop accumulates bounded frame time and calls the active session at 60 Hz. Each frame runs at most six fixed steps. Pause and scene changes clear the accumulator. Hold C to crouch or Shift to sprint. Normalize the WASD vector before rotating it by yaw. Velocity approaches the target at 28 m/s². Standing, sprinting and crouching target 2.5, 4.2 and 1.2 m/s respectively. Gravity acts along negative Y.
4. **Collide.** PlayerPhysics asks Rapier's kinematic character controller for a safe displacement before moving a standalone capsule. Collision groups separate player and scenery. Slide, a 0.21 m automatic step, 0.23 m ground snap and 45° slope limits support stairs and walls. The capsule radius is 0.20 m. Its total height changes from 1.25 to 0.80 m by shifting its center above the same foot position. Rapier takes half the cylindrical length, so `height / 2 - radius` gives 0.425 m standing and 0.20 m crouching. Both rounded caps count toward total height. On flat static ground, the controller waits for a stable contact and zero horizontal velocity before skipping idle corrections. A standing shape query excludes the player and prevents standing under the 1.18 m passage.
5. **See and hear.** Camera eye heights are 1.15 and 0.70 m above the feet. The renderer blends the previous and current fixed positions by the remaining fraction of a step. Only physics writes the capsule position. Both samples start together on spawn and resume. Step smoothing, bob and a 75° to 80° sprint FOV affect only the view. Reduced motion suppresses those effects. PlayerController.motion exposes actual speed, stance, ground contact, surface, step count and elapsed time since the last step. No audio assets are loaded.
6. **Interact.** A Three.js ray travels two meters from the center of the view. The nearest visible mesh blocks everything behind it. Walking up its parent chain maps nested geometry to a registered root. A disabled or unregistered first hit offers no action. The door frame fills a separate rough opening, leaving a 1.50 × 2.20 m clear passage. The slab pivots about its rear edge. The hinged leaf checks small increments of its next swing against the capsule, then commits the visual pivot and collider together. The door waits when blocked.
7. **Reset.** PlaySession owns the temporary scene, input listeners, separate Rapier world and inventory. Confirmed Restart releases them and creates a fresh session with the same run ID, creation time and character. Save & Main Menu writes a snapshot before releasing them and returning to the studio. Both paths use the original renderer and animation loop. The permanent settings store and achievement flags live outside this session.

## Characters and future rendering

New Game opens a choice of Boy or Girl after confirmation if a valid run exists. The choice becomes part of the run only on Start New Run. Both definitions in `src/config/characters.js` share `playerConfig`, including movement speeds. The portraits are temporary interface artwork. The studio camera keeps its own framing.

The planned paths are `public/assets/models/characters/player-boy.glb` and `public/assets/models/characters/player-girl.glb`. Neither is requested yet. Each definition reserves an audio profile, idle, walk, run, crouch and hand animation mappings, and shadow and mirror flags. A future animation mixer can use the controller's motion data and follow the interpolated feet. The Rapier capsule remains independent of the model.

For mirrors, assign the future body and each descendant mesh to layer 1. Keep the primary camera on layer 0 and enable both layers on the reflection camera. Let the shadow pass include the body and enable shadow casting on its meshes. Render first-person hands separately so they can be excluded from reflections. No body, hand or reflection pass runs today.

## Active run format

`src/systems/SaveManager.js` stores a single JSON record in localStorage under `nejb.save.activeRun`. Version 1 contains only plain data.

| Field | Meaning |
| --- | --- |
| `version`, `id`, `state` | Schema version 1, random 128-bit run ID in hex, and `active` |
| `characterId`, `environment` | `boy` or `girl` and `player-testing-room` |
| `createdAt`, `savedAt` | Creation and last snapshot times in Unix milliseconds |
| `player` | Authoritative feet position in meters (x, y, z), yaw and pitch in radians, and a crouching flag |
| `inventory` | Item IDs. Presence of `demo-tape` also removes the cassette from the room |
| `doors` | `studio-door` angle and targetAngle in radians, including a swing in progress |

PlaySession saves after a successful start or restart, on pickup, at both ends of a door movement, after 15 active seconds since the last save, on pause and before leaving the room. Hiding the document and pagehide trigger best-effort saves. Writes skip incomplete loading states. A single setItem replaces the slot after validation and a check for changes by another tab. Storage errors leave the last stored snapshot in place. Simultaneous tabs can still race. The slot is local to one browser profile and origin.

Continue Run validates the record again before building the room. Restore the door and inventory first, then step Rapier so its spatial queries include the current door. Check the stance capsule against room bounds, solid geometry and support within the 0.23 m snap distance. An unsafe position returns the player to the spawn rug at (0, 0, 3.6), plus the 0.01 m collision margin, with the initial view. Inventory, door and character survive. A fresh input handler and matching interpolation samples prevent stale movement. Click to Begin requests pointer lock.

An unknown version or invalid record shows a warning. Starting a new run can replace it. The completion hook can clear a matching slot on victory or game over. Future schema versions should migrate supported records explicitly. Preserve generated puzzle solutions and their seed, puzzle progress, failed code attempts, flooding, key fragments, notes, exit code, Mr. X state and position, more doors, music distractions and Easter eggs only when those systems exist. Store chapter timers as remaining durations and resume from those values without subtracting time spent away.

# Phase 01 · Project foundation

## Implemented

- Vite entry point, local dependencies, shared settings and reserved asset and source directories.
- Game startup, error display, cleanup and session restart. BOOT → LOADING → DEVELOPMENT with reversible PAUSED on visibility changes. Future states are names only.
- Responsive WebGL 2 rendering with sRGB output, ACES, PCF shadows, environment reflections and standard materials. Camera eye height is 1.45 m and one unit represents one meter.
- One animation loop with clamped delta, fixed Rapier steps, a static floor and dynamic sphere. The decorative speaker and record have no colliders.
- HTML diagnostics, event cleanup, GLTF and texture loading helpers with promise caching and progress. Failed loads return null, log the failure and allow a retry.
- Audio volume and mute controls in code, with a gesture-gated listener and positional effect factory. No interaction is bound to audio.
- Automated checks via npm test. See the README for browser checks.

## Deferred

Final menu, movement, player collisions, rooms, gameplay interaction, puzzles, randomization, flooding, timers, enemy AI, house phases, inventory, audio playback, final assets, achievements, cutscenes, endings, optional post-processing and the remaining DOM event requirements are future work.

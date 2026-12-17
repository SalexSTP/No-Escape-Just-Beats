# Development progress · 0.2.0

## Phase 01 · Foundation

Vite, native modules, Three.js rendering, studio geometry, Rapier physics, Web Audio preparation, asset loaders, state, event cleanup and a single animation loop. The original sphere and diagnostics are available through F3 on the development server.

## Phase 02 · Main menu and UI

- Reused the studio with gentle camera movement, parallax, vinyl rotation, moving speaker cone and animated lights. The normal menu leaves physics idle. Hidden tabs and ended sessions suspend the loop.
- Added six menu actions, keyboard navigation, native focus-managed exit confirmation, reduced motion and a guarded fade into a preview. Return paths reuse the existing renderer and loop.
- Added validated local settings, volume routing, mute, FPS counter, resolution scale, shadow sizes, fullscreen handling and future mouse preferences. Low, medium and high select 60%, 80% and 100% render scale with 512, 1024 and 2048 shadow maps respectively.
- Added the bindings list, eight persistent achievement flags and credits. The sound hooks accept future decoded buffers. No music or sound effects are shipped.
- Node tests cover the original foundation, settings validation, storage failure, state restoration and session suspension. The DOM event register describes twelve event types.

## Remaining work

Playable basement and house, movement, player collisions, timed puzzles, flooding, enemy AI, inventory, distractions, actual achievement conditions, licensed game assets, sound playback content, cutscenes and endings remain future work. The initial bundle still includes the full Rapier compatibility build.

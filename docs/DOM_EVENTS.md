# Native DOM events

Phase 01 uses two native event types. The completed assignment requires at least twelve types across at least four categories.

| Event | Target | Registration | Purpose |
| --- | --- | --- | --- |
| resize | window | Game.initialize in src/core/Game.js | Resize drawing buffer, update pixel ratio, projection and test scene framing. |
| visibilitychange | document | Game.initialize in src/core/Game.js | Pause when hidden and resume with a fresh frame timestamp and FPS sample. |

EventManager.listen forwards the listener and options to addEventListener. It returns an unsubscribe function. Game.dispose removes registered listeners with removeEventListener. The original Event object and native propagation behavior are preserved.

Future UI and gameplay interactions will demonstrate target and currentTarget, capturing, bubbling, delegation, preventDefault, stopPropagation and combined interactions where needed. These are not counted as additional event types.

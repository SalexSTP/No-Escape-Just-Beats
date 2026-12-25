# Native DOM events · Phase 07.1.1d

| Location | Native events | Purpose |
| --- | --- | --- |
| Game.initialize, window and document | resize, visibilitychange, pagehide, pageshow, freeze, resume | Resize the drawing buffer, suspend hidden frames and save on interruption. |
| MenuManager constructor, document, menu and dialog | click, keydown, cancel | Capture trusted audio gestures, delegate bubbling menu actions, navigate with the keyboard and dismiss confirmations. Dialog content uses stopPropagation to protect the backdrop. |
| MenuManager constructor, buttons, window and scroll panels | pointerenter, pointerleave, pointermove, blur | Focus styling, studio parallax and native scrollbar feedback. |
| SettingsMenu and character picker | input, change, fullscreenchange | Apply slider values, select settings or a character and synchronize browser fullscreen. |
| PlaySession, document capture | keydown, click, pointerdown, pointermove, pointerup, wheel | Check elapsed time before processing interaction input after a long frame. |
| PlayerInput constructor, document | pointerlockchange, pointerlockerror, mousemove, keydown, keyup, contextmenu, fullscreenchange | Gate movement and look on capture, use E for world actions, suppress the playing context menu and clear interrupted input. |
| PlayerInput, canvas and window | dragstart, blur | Prevent canvas drag and release active movement. |
| PuzzleUI constructor, instrument | pointerdown, pointermove, pointerup, lostpointercapture, pointercancel | Raycast physical parts, capture drags, wind, tune, align and swap parts. Primary pointer release rotates a scrap once clockwise. Moving five CSS pixels starts a drag and suppresses rotation even if the pointer returns to its starting point. Cancel clears transient gestures. |
| PuzzleUI constructor, slots and instrument | click, wheel | Select or unequip a physical item and adjust mirror or lock wheels. Non-passive wheel handling prevents scrolling on an adjusted device. |
| PuzzleUI constructor, document and window | keydown, visibilitychange, blur | Handle keypad numbers, editing and Enter. During a valve close-up, a non-repeating Space press attempts one timing hit. Clear pointer capture on interruption. |

EventManager tracks removal on session disposal. Delegated handlers resolve event.target.closest. Hover and scroll handlers use event.currentTarget. Menu and inventory keep normal keyboard focus. Device inputs run with movement and mouse look suspended. Click, double-click and contextmenu never open world devices. The radio ignores wheel events. PuzzleManager dispatches separate application CustomEvents for persistence and the one-shot alarm. They are distinct from the native events above.

The viewport publishes basement-audio with a type and optional value for flow, rising, underwater and end. The document publishes achievement-unlocked with the new achievement ID after successful storage. The notification queue listens for this event and emits basement-audio on the viewport with type achievement-unlocked and the id when each card appears. Reading stored achievements emits neither event. Cards ignore pointer input and reduced motion disables the slides and countdown animation.

The session binds PuzzleManager mechanism, item-collected, puzzle-solved, wrong-code and puzzle-closed events to BasementAudio. Actual movement and successful animation updates trigger footsteps and hinges. Trusted menu clicks unlock Web Audio. Pausing suspends the context, and session disposal releases voices and listeners.

The viewport emits movement-noise once per grounded stride with gait, material, speed and position before sample selection or volume controls. Completed devices wait for explicit closure. Puzzle updates and audio callbacks never request pointer lock.

Crossing the basement threshold keeps the existing pointer lock and input session. E toggles the steel door, wooden service door and nine interior doors through the existing interaction manager. No new document listeners are needed.

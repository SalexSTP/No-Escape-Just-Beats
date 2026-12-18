# Native DOM events · Phase 04

The application registers 20 distinct native event types through EventManager.listen. It forwards options to addEventListener and keeps removal functions for disposal. Menu navigation reuses the same listeners. PlayerInput owns a second EventManager for one room session and disposes it on restart or return to the studio. Locations below refer to src/core/Game.js, src/ui/MenuManager.js, src/ui/SettingsMenu.js and src/player/PlayerInput.js.

| Type | Category | Registration and target | Purpose |
| --- | --- | --- | --- |
| click | Activation | MenuManager constructor, document (capture), #menu, dialog and article. PlayerInput constructor, document | Prepare audio on trusted clicks, delegate menu actions including New Game, Start New Run, Continue Run, Save & Main Menu and confirmations, distinguish backdrop clicks and inspect the visible basement object on a locked left click. |
| keydown | Keyboard | MenuManager and PlayerInput constructors, document | Navigate menus with arrows and Escape, skipping hidden Continue Run. Character radios keep native keyboard behavior. In play, use WASD, Shift to sprint and C to crouch. Use E to inspect an accessible prop, Tab for inventory, P for pause and Escape for secondary pause or pointer release. Space routes a future special action. Repeats never trigger another use. |
| keyup | Keyboard | PlayerInput constructor, document | Remove released codes even after the modifier state changes. |
| mousemove | Mouse | PlayerInput constructor, document | Convert finite movementX and movementY to yaw and pitch only in focused play with the current pointer lock. |
| dragstart | Drag | PlayerInput constructor, canvas | Cancel native dragging only during active play. |
| contextmenu | Mouse | PlayerInput constructor, document | Suppress the context menu only during locked play and inspect the nearest supported target. |
| wheel | Wheel | PlayerInput constructor, document, non-passive | Forward the scroll direction to an optional adjustment callback. Suppress default scrolling only when handled. No current prop uses it. |
| pointerlockchange | Pointer Lock | PlayerInput constructor, document | Confirm capture before enabling input or pause on loss. |
| pointerlockerror | Pointer Lock | PlayerInput constructor, document | Keep the player paused, display recovery advice and allow an explicit retry. |
| pointerenter | Pointer | MenuManager constructor, each main button | Highlight the button and request a future hover cue. |
| pointerleave | Pointer | MenuManager constructor, buttons, document element and Firefox panels | Clear button or scrollbar hover and recenter the camera on document exit. |
| pointermove | Pointer | MenuManager constructor, window and Firefox panels | Update the home parallax target and highlight the native scrollbar thumb in Firefox. |
| blur | Focus | MenuManager and PlayerInput constructors, window | Recenter menu parallax and clear input by pausing active gameplay on focus loss. |
| input | Form | SettingsMenu constructor, #preferences | Apply slider values and update percentages continuously. |
| change | Form | SettingsMenu constructor, #preferences and MenuManager constructor, #characters | Apply checkboxes, select options and fullscreen requests. A bubbling radio change enables Start New Run once a character is selected. |
| resize | Window | Game.initialize, window | Update the drawing buffer, studio projection, framing and player camera aspect. |
| fullscreenchange | Fullscreen | SettingsMenu and PlayerInput constructors, document | Sync the checkbox with document.fullscreenElement and clear active input. Pause on an unexpected change. The saved preference stays separate. |
| visibilitychange | Page lifecycle | Game.initialize, document | Silently save the loaded basement run, pause active play and suspend the loop while hidden. Restart rendering with a fresh timestamp on return. Gameplay still requires Resume. |
| pagehide | Page lifecycle | Game.initialize, window | Attempt a final synchronous save of a loaded run when navigating away or closing the page. Browsers can skip this event on forced termination. |
| cancel | Dialog | MenuManager constructor, dialog | Dismiss Exit, New Game, Restart or leave-without-saving confirmations without accepting them. |

## Basement interaction path

Phase 04 reuses the existing listeners. PlayerInput routes E and left click to use and right click to inspect. PlaySession asks InteractionManager for the first visible surface under the crosshair. An enabled registered root in range can open the inspection panel through GameplayHUD. A closed door or cabinet blocks objects behind it. The concealed notes, key, UV clue and mirror have no active interaction. Decorative objects and keypad buttons have no individual DOM listeners. Closing the panel requests pointer lock from that click.

## Propagation and defaults

The document captures clicks before the dialog handles them. Audio initialization is skipped until buffers exist and requires a trusted gesture. A click on a nested SVG bubbles to #menu, where event.target.closest finds the action button. Pointer handlers use event.currentTarget to style the registered button.

The dialog article calls stopPropagation so clicks inside never reach the backdrop handler. The cancel listener calls preventDefault to finish the closing animation before closing the native dialog. Arrow keys suppress scrolling on the main and pause menus. Tab and Space prevent default behavior only in locked gameplay. Sliders and selects keep native keyboard behavior.

The controller ignores Ctrl, Alt and Meta modified keydown commands. Repeat events do not toggle pause, trigger interactions or reopen inventory. A pointer lock request is issued only from the Begin, Resume or Close action. P releases the pointer without calling exitFullscreen. Browser-controlled Escape and system shortcuts cannot be guaranteed to reach the game. Fullscreen is requested on the document root so the canvas and UI stay together. The game never retries fullscreen on its own.

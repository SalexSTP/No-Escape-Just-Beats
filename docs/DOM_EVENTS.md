# Native DOM events · Phase 02

The application registers 12 distinct native event types through EventManager.listen. It forwards options to addEventListener and keeps removal functions for disposal. Repeated navigation reuses the same listeners.

| Type | Category | Registration and target | Purpose |
| --- | --- | --- | --- |
| click | Activation | MenuManager constructor, document (capture), #menu, dialog and article | Prepare trusted audio selection, delegate actions, distinguish dialog contents from backdrop. |
| keydown | Keyboard | MenuManager constructor, document | Navigate with arrows, return with Escape and toggle F3 diagnostics in development. |
| pointerenter | Pointer | MenuManager constructor, each main button | Highlight the button and request a future hover cue. |
| pointerleave | Pointer | MenuManager constructor, buttons and document element | Clear hover or recenter the camera when leaving the document. |
| pointermove | Pointer | MenuManager constructor, window | Update the parallax target on the home screen. |
| blur | Focus | MenuManager constructor, window | Clear camera offset when another window takes focus. |
| input | Form | SettingsMenu constructor, #preferences | Apply slider values and update percentages continuously. |
| change | Form | SettingsMenu constructor, #preferences | Apply checkboxes, select options and fullscreen requests. |
| resize | Window | Game.initialize, window | Update the drawing buffer, camera projection and framing. |
| fullscreenchange | Fullscreen | SettingsMenu constructor, document | Reflect browser entry or exit in the fullscreen checkbox. |
| visibilitychange | Page lifecycle | Game.initialize, document | Pause the loop in hidden tabs and resume from a fresh timestamp. |
| cancel | Dialog | MenuManager constructor, dialog | Route Escape through the animated Stay path. |

## Propagation and defaults

The document captures clicks before the dialog handles them. Audio initialization is skipped until buffers exist and requires a trusted gesture. A click on a nested SVG bubbles to #menu, where event.target.closest finds the action button. Pointer handlers use event.currentTarget to style the registered button.

The dialog article calls stopPropagation so clicks inside never reach the backdrop handler. The cancel listener calls preventDefault to finish the closing animation before closing the native dialog. Arrow keys suppress scrolling only on the main menu. F3 suppresses browser search only during development. Sliders and selects keep native keyboard behavior.

# Basement audio · Phase 06.2

The game discovers WAVs in `src/assets/audio/` at build time. Add or replace files there and rebuild. The shipped effects are original OpenAI Sound generations for this project, edited offline to mono 48 kHz, 16-bit PCM. The edits trim silence, normalize levels, soften cut points and crossfade the ambience loop boundaries. No third-party recordings are included. See [asset credits](ASSET_CREDITS.md).

## Music

**Missing** · `basement-frequency.wav` · Music channel · Supply an authorized original instrumental deep-house track titled *Basement Frequency*, ideally a seamless PCM WAV loop at 44.1 or 48 kHz with no padding. Record creator, permission and attribution before distribution. The game expects a single loop at the radio. An absent file leaves that channel silent. A saved solved radio starts the loop from the beginning on Continue. Pausing retains the current playback position. Escape fades it over 1.5 seconds.

## Sound effects and ambience

Every file in this table uses WAV PCM. The three ambience beds loop. All other effects play once per action or movement increment.

| File | Sound or use | Integration |
| --- | --- | --- |
| `digit.wav` | Single short high electronic keypad beep. | Connected · Sound Effects |
| `clear.wav` | Single soft low electronic keypad blip. | Connected · Sound Effects |
| `denied.wav` | A short error buzzer of a security keypad. | Connected · Sound Effects |
| `granted.wav` | A quick bright electronic confirmation chirp from a keypad. | Connected · Sound Effects |
| `tuned.wav` | A radio tuning clicks into focus with a short squelch. | Connected · Sound Effects |
| `award.wav` | Soft polished bright notification ping with a short shimmering decay. | Connected · Sound Effects |
| `tick.wav` | One quiet clock tick. | Connected · Sound Effects |
| `fuse.wav` | Small fuse pulled free from spring clips with light click. | Connected · Sound Effects |
| `snap.wav` | Single metallic snap of a fuse into its holder. | Connected · Sound Effects |
| `relay.wav` | Chunky electrical relay clack. | Connected · Sound Effects |
| `hum.wav` | Brief electrical transformer startup hum. | Connected · Sound Effects |
| `switch.wav` | Small rocker switch click. | Connected · Sound Effects |
| `wheel.wav` | Single combination lock wheel detent click. | Connected · Sound Effects |
| `unlock.wav` | Padlock shackle snapping open. | Connected · Sound Effects |
| `pivot.wav` | A metal pivot squeaks briefly while turning. | Connected · Sound Effects |
| `lift.wav` | Small wooden block picked up from shelf. | Connected · Sound Effects |
| `slide.wav` | Short scrape of wooden block sliding on a shelf. | Connected · Sound Effects |
| `place.wav` | Wooden block clunks on wood. | Connected · Sound Effects |
| `cabinet.wav` | Small wooden cabinet hinge creaking open. | Connected · Sound Effects |
| `key.wav` | Metal key jingles briefly. | Connected · Sound Effects |
| `insert.wav` | Key pushed into metal lock. | Connected · Sound Effects |
| `wind.wav` | Brief burst of mechanical clockwork ratchet clicks. | Connected · Sound Effects |
| `lid.wav` | Spring loaded small wooden box lid opens with clack. | Connected · Sound Effects |
| `paper.wav` | One sheet of paper picked up rustling. | Connected · Sound Effects |
| `turn.wav` | Single paper page turning rustle. | Connected · Sound Effects |
| `lay.wav` | Thin paper slides and flutters as laid flat. | Connected · Sound Effects |
| `equip.wav` | Soft fabric pocket handling sound. | Connected · Sound Effects |
| `bolt.wav` | Heavy steel door deadbolt retracting. | Connected · Sound Effects |
| `door.wav` | Heavy metal hinges groan while swinging open. | Connected · Sound Effects |
| `wardrobe.wav` | Wooden wardrobe door creaks open. | Connected · Sound Effects |
| `close.wav` | Wooden cupboard creaks shut with muffled thud. | Included for reverse hinge motion. The existing wardrobe only opens. |
| `alarm.wav` | Short urgent electronic emergency siren. | Connected · Sound Effects |
| `concrete.wav` | One single sneaker footstep on gritty concrete. | Connected · Sound Effects |
| `rug.wav` | One single muffled shoe footstep on soft carpet. | Connected · Sound Effects |
| `splash.wav` | One single shoe stepping into shallow water with splash. | Connected · Sound Effects |
| `concrete2.wav` | Alternate concrete step. | Connected · Sound Effects |
| `rug2.wav` | Alternate carpet step. | Connected · Sound Effects |
| `splash2.wav` | Alternate splash. | Connected · Sound Effects |
| `static.wav` | Radio interference, attenuated near the station. | Connected · Ambience |
| `water.wav` | Incoming water throughout the flood. | Connected · Ambience |
| `rise.wav` | Water ambience increasing with flood height. | Connected · Ambience |

## Playback and checks

- Trusted menu gestures unlock Web Audio. The mixer caches decoded buffers, ignores absent or invalid files and drops late one-shots. Pending loops start only while still requested. Master volume and mute affect all three channels.
- The active camera carries the listener. Radio, relay, alarm and exit sounds use world positions. Collision-resolved grounded steps select the rug inside its 2.5 × 1.8 m footprint, concrete elsewhere and splashes above foot height. Speed changes cadence and level.
- The final ten seconds tick is opt-in. The timer, saved puzzle state and flood level remain the sources of truth. No audio clocks or playback positions enter the save.
- Check static at several frequencies, solve the receiver, walk to the far wall, trigger the alarm, pause, resume, reload and continue. Compare music and ambience settings independently. Verify low-pass filtering below water, immediate silence on failure, and a single music fade on escape. Repeat with the track absent.

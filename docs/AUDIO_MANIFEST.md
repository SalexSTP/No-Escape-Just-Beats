# Basement audio · Phase 06.4

Vite discovers WAVs recursively under `src/assets/audio/`. Five supplied Sound Pack v1 WAVs remain. The 24 dry footstep excerpts are separate 48 kHz PCM16 field and studio recordings. The [pack manifest](../src/assets/audio/manifest.json) records paths relative to `src/assets/`, durations and levels. Retained splash and conversation clips are 24 kHz. See [asset credits](ASSET_CREDITS.md).

## Music

`music/basement_frequency.wav` is the supplied 60-second stereo instrumental. Successful tuning fades interference and starts one positional music loop. Close leaves it running. Pause retains playback position, Continue restarts a solved radio, escape fades over 1.5 seconds and failure stops playback.

## Sound effects and ambience

Every file in this table uses WAV PCM. All five ambience files loop. All other effects play once per action or movement increment.

| File | Sound or use | Integration |
| --- | --- | --- |
| `sfx/keypad_digit.wav` | Single short high electronic keypad beep. | Connected · Sound Effects |
| `clear.wav` | Single soft low electronic keypad blip. | Connected · Sound Effects |
| `sfx/keypad_denied.wav` | Regular denial on incorrect complete entries outside the flood threshold. | Connected · Sound Effects |
| `sfx/keypad_warning.wav` | Single 1.69 s descending warning on flood activation. | Connected · Sound Effects |
| `sfx/valve_turn.wav` | Metal spindle turning for one 45° stroke. | Connected · Sound Effects |
| `sfx/valve_stop.wav` | Mechanical seat click at full closure. | Connected · Sound Effects |
| `granted.wav` | A quick bright electronic confirmation chirp from a keypad. | Connected · Sound Effects |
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
| `sfx/footstep_concrete_01.wav` through `06.wav` | Six concrete walking and crouching variants. | Connected · Sound Effects |
| `sfx/footstep_carpet_01.wav` through `06.wav` | Six carpet walking and crouching variants. | Connected · Sound Effects |
| `splash.wav` | One single shoe stepping into shallow water with splash. | Connected · Sound Effects |
| `splash2.wav` | Alternate splash. | Connected · Sound Effects |
| `splash3.wav` | Third puddle step. | Connected · Sound Effects |
| `station1.wav` | Filtered conversation, low FM band. | Connected · Ambience |
| `station2.wav` | Filtered conversation, middle FM band. | Connected · Ambience |
| `station3.wav` | Filtered conversation, high FM band. | Connected · Ambience |
| `sfx/radio_static_loop.wav` | Radio interference, attenuated near the station. | Connected · Ambience |
| `sfx/footstep_concrete_run_01.wav` through `06.wav` | Six concrete sprint contacts. | Connected · Sound Effects |
| `sfx/footstep_carpet_run_01.wav` through `06.wav` | Six carpet sprint contacts. | Connected · Sound Effects |
| `sfx/flood_water_loop.wav` | Water ambience increasing with flood height. | Connected · Ambience |

The three fictional broadcasts use different excerpts of recorded conversation mixed with FM hiss. Only the generated target can solve the radio.

## Playback and checks

- Trusted menu gestures unlock Web Audio. The mixer caches decoded buffers, ignores absent or invalid files and drops late one-shots. Pending loops start only while still requested. Master volume and mute affect all three channels.
- The active camera carries the listener. Radio, relay and exit sounds use world positions. Collision-resolved grounded steps select the rug inside its 2.5 × 1.8 m footprint, concrete elsewhere and splashes above foot height. Distance controls cadence. The initial crouch, walk and sprint gains in BasementAudio are 0.06, 0.28 and 0.48. Each footfall randomly excludes the last variation on that surface and preserves the source pitch. Dry concrete and carpet steps bypass the room low-pass filter and follow the effects volume. The next stride fades the previous tail over 12 ms. The third failure triggers the warning alone at the keypad. Each wheel emits its own turn and stop sounds. One water loop follows depth, valve closure and slow changes in gain and filter cutoff. Closing both valves fades it over 800 ms. No separate drain recording is available.
- The final ten seconds tick is opt-in. The timer, saved puzzle state and flood level remain the sources of truth. No audio clocks or playback positions enter the save.
- Check static at several frequencies, solve the receiver, walk to the far wall, trigger the alarm, pause, resume, reload and continue. Compare music and ambience settings independently. Verify low-pass filtering below water, immediate silence on failure, and a single music fade on escape. Repeat with the track absent.

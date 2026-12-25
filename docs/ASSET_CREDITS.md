# Asset credits

- The development scene is generated from Three.js primitives, RoundedBoxGeometry and the Three.js RoomEnvironment helper (Three.js authors, MIT). The interface icons are inline SVG paths created for this demo.
- Barlow Condensed ExtraBold Italic, copyright 2017 The Barlow Project Authors. Distributed via @fontsource/barlow-condensed under the [SIL Open Font License 1.1](../public/assets/fonts/Barlow-LICENSE.txt).

## Phase 04 basement

All basement geometry, printed designs and texture patterns are generated locally in `src/world/basement/`. Materials.js draws seeded concrete, fiber, wood and brushed metal variation. Architecture.js, Music.js, Toys.js and ExitAndRug.js draw the record emblem, poster, award, moon print and woven rug. BuildKit.js uses the installed Three.js geometry utilities and system fonts for labels. Three.js is distributed under the MIT license. No third-party artwork, model downloads, music or additional asset licenses were introduced.

## Phase 05.4 · Basement art

Original procedural work in this repository uses Three.js (MIT), including LatheGeometry, ExtrudeGeometry, TubeGeometry and BufferGeometryUtils. The existing RoomEnvironment reflection texture is shared with the basement. No downloaded meshes, scans, HDR images or third-party texture packs were used.

- ShelfToys.js builds the plush patterns, bow, paw pads, die-cast car bodies, curved glazing and stacker.
- ExitAndRug.js and Architecture.js build the folded steel door channels, hinges, curved pull and cast radiator.
- Electrical.js, Workbench.js and Music.js build the task light, mains plug, tool grips, drawers, wound reel, radio hardware and meter artwork.
- Materials.js generates the enamel, brushed stock, cast finish, wood grain and textile patterns. BuildKit.js aligns timber grain and combines static decorative meshes.

### Phase 05.4.1 · Weathering

Weathering.js generates the damp concrete, mineral traces, worn green paint, floor scuffs, ceiling stains, prop finishes and rug wear from original seeded canvas drawings. A 2048 × 1024 wall atlas spans the room. The floor uses a 1024 square map and the ceiling a 512 square map. Separate UV coordinates preserve the concrete pore texture. Color maps use sRGB and the reduced roughness masks use linear values. No external images, mesh downloads or new licenses were added.

### Future asset replacements

| Priority | Current art | Replacement brief |
| --- | --- | --- |
| 1 | ShelfToys.js teddy, left of red car | Authored seated plush with sewn gussets, compressed haunches, embroidered face and short-pile fabric normals. Keep the 0.29 m height and shelf contact. |
| 2 | ShelfToys.js cars | Two die-cast shells around 0.31 m long with molded underbodies, recessed cabin glazing and tread. Keep the red and yellow finishes and current wheel contacts. |
| 3 | Architecture.js radiator | Cast sections with integral return passages, fittings and baked occlusion, within the existing 1.23 × 0.74 × 0.24 m collider. |
| 4 | Workbench and cabinet surfaces | Seamless licensed oak, walnut and worn enamel scans with matched roughness and normal maps at measured scale. |

Keep registered root IDs, child pivots and collision volumes stable when replacing art.

For each future asset, record the local filename, creator, source URL, license and version, required attribution, permission evidence if applicable and any modifications before distribution.

## Phase 06.2 · Basement sound

The [audio manifest](AUDIO_MANIFEST.md) lists the original effects and ambience created for this project with OpenAI Sound. No third-party sample library was used. Generated output is subject to the applicable OpenAI terms.

## Phase 06.3 · Freesound recordings

All files below are local edits of Freesound HQ previews. Edits include excerpt selection, mono conversion, filtering, fades, level adjustment, 24 kHz resampling and loop crossfades where applicable.

| Files | Creator and source | License |
| --- | --- | --- |
| splash, splash2, splash3 | jerome_moinet · [Walking in water puddle](https://freesound.org/people/jerome_moinet/sounds/102678/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| station1, station2, station3 | soundofsong · [bustling conversation loop](https://freesound.org/people/soundofsong/sounds/650612/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

## Phase 06.3.1 · Sound Pack v1

The project owner supplied the [17 WAV files](../src/assets/audio/manifest.json) in No_Escape_Just_Beats_Sound_Pack_v1.zip. The included README credits generation to Sound followed by trimming and level adjustments, including the original instrumental Basement Frequency. The music, water and keypad files remain unmodified. The dry footsteps were replaced as detailed below. The separate WAV is identical and the MP3 is unused.

## Dry footstep recordings

Each bank uses six individual contacts from a Freesound HQ preview. Edits include mono conversion to 48 kHz PCM16, trimming, short boundary fades, low-frequency rumble reduction and gain matching. Timing and pitch are unchanged. The audio manifest identifies the start and duration of each excerpt.

| Bank | Creator and recording | License |
| --- | --- | --- |
| Concrete walking | SecureSubset · [Footsteps - Stone, Rock, Concrete, Cement](https://freesound.org/people/SecureSubset/sounds/813622/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Carpet walking | Sheyvan · [Steps: Sneakers on Carpet 3](https://freesound.org/people/Sheyvan/sounds/520706/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Concrete sprinting | AlexMurphy53 · [Footsteps - sneakers on concrete (running)](https://freesound.org/people/AlexMurphy53/sounds/580432/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Carpet sprinting | taure · [run carpet.wav](https://freesound.org/people/taure/sounds/575318/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

Keep the AlexMurphy53 credit, source, license and modification notice with redistributed copies. The CC0 credits are voluntary.

## Emergency effects

OpenAI Sound generated the original keypad warning and valve foley for this game. The warning was trimmed, retimed and given a descending tail. The turn and stop use separate excerpts from one recording with short fades and level adjustments. All three are local mono 48 kHz WAV files.

## Phase 07.1.1 · House

The architecture follows the supplied NEJB_floor_01_ground.png and NEJB_floor_02_upper.png concept plans. Original blockout meshes reuse the project material kit and security door model. No exterior images, third-party furniture or audio were added.

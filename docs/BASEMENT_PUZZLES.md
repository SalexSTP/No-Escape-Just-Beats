# Chapter I · Phase 05.3

Development build 0.5.3 has no clue journal or automatic code display. Each New Game samples four digits, a permutation of their symbols, fuse and block layouts, scrap rotations and positions, mirror angle, carton counts and FM settings. Restart retains the configuration. Continue restores it with the player and inventory. The code is a string and can begin with zero.

| Station | Physical operation | Evidence |
| --- | --- | --- |
| Fuse panel | Read the three colored swatches on the adjacent wall diagram. Select two fuses or drag between them. | Green supply indicator |
| UV station | Collect batteries, equip and insert at the lamp base. Collect paper between the spool and green drawers on the lower electrical workbench shelf, equip and place on the inspection plate. Operate the red rocker after restoring power. The depressed end shows I for on or O for off. | Lightning digit printed on the illuminated sheet |
| Torn paper | Left-click a scrap for one clockwise quarter turn. Holding the button has no effect. Drag it to the matching position on the paper backing. | Assembled sheet with the frequency |
| Radio | Drag in circles around the knob. Targets use integer tenths from 876 to 1079. The dial covers 875 to 1080. Hold the exact setting for 1.5 seconds. | Note digit in the receiver display and a clean waveform |
| Toy blocks | Read the separate shelf note. Swap the blocks and physically pick up the exposed key. | Open hinged compartment |
| Music box | Equip the key and insert it at the socket with E. Wind three clockwise turns. | Star digit under the lid |
| Cabinet | Read the stock sheet, count the visible cartons and adjust three wheels by dragging or scrolling. | Cabinet opens |
| Mirror | Drag the inspection mirror sideways or scroll to adjust its angle. | Reflection of a reversed paper fixed behind the shelf rail |
| Rug | Use E on the raised corner and inspect the exposed sheet. | Four-symbol sequence |
| Exit | Submit four digits using physical buttons or keyboard. Open the unlocked door and cross the threshold. | Security display and temporary completion screen |

Use E for world targets. The inventory holds physical items. Selecting an item equips it and returns to play. EquippedItemSystem moves its original model to a character-specific right-hand attachment. Select the same slot again to stow it. A compatible application consumes the selected item. Return to each physical clue to read it again.

Each new run samples 6–10 cartons with 1–4 per color. The total differs from the previous saved run when available. The lock reads red, blue and yellow counts from the same color array used to build the room. Placement indices persist alongside the colors. Restart and Continue reuse both arrays.

## Persistence and events

Schema 5 records configuration, solved IDs, physical inventory and equipped ID, installation of batteries and key, paper placement, power, tuning, mechanical positions, wrong attempts, flood flag and door pose. Batteries, paper and key start in the room, move to the inventory on E, then leave it when installed or placed. The UV completion flag survives switching off the beam. The marking reappears when the lamp lights the sheet again. Schema 4 saves migrate automatically. The obsolete flashlight is removed and portable power switches off. Installed cells, placed paper, bench power and other progress persist. Earlier schemas require New Game. The close-up camera, pointer gestures and radio dwell time are transient.

PuzzleManager publishes puzzle-opened, puzzle-closed, puzzle-solved, item-collected, wrong-code, flood-threshold, exit-unlocked and change. Every complete wrong entry counts. Three failures latch the alarm and publish flood-threshold once. An incomplete entry or premature correct entry costs nothing. Continue restores the red lens and security display from the flag. Future chapter timing can use PlaySession.chapterActive across puzzle interactions.

## Manual verification

Start a fresh run and submit three complete wrong codes. Close the device and reload. Check the physical alarm and attempt count in the saved slot. Experiment with the radio before assembling the paper. Interrupt exact tuning and return for the full dwell. Follow each station above, testing incompatible items before installation. Check the base switch before and after restoring power. Revisit the physical clues after saving and continuing. Compare the view before and after each close-up. Open the door with the completed sequence and walk through.

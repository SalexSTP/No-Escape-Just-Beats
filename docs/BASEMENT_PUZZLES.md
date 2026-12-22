# Chapter I · Phase 05.1

Development build 0.5.1 has no clue journal or automatic code display. Each New Game samples four digits, a permutation of their symbols, fuse and block layouts, scrap rotations and positions, mirror angle, carton counts and FM settings. Restart retains the configuration. Continue restores it with the player and inventory. The code is a string and can begin with zero.

| Station | Physical operation | Evidence |
| --- | --- | --- |
| Fuse panel | Read the adjacent wall diagram separately. Select two fuses or drag between them. | Green supply indicator |
| UV station | Collect batteries, equip and insert at the flashlight cap. Collect paper at the toy shelf, equip and place on the inspection plate. Operate the dock switch after restoring power. | Lightning digit printed on the illuminated sheet |
| Torn paper | Click a scrap to rotate by a quarter turn. Drag it to the matching position on the paper backing. | Assembled sheet with the frequency |
| Radio | Drag in circles around the knob. Targets use integer tenths from 876 to 1079. The dial covers 875 to 1080. Hold the exact setting for 1.5 seconds. | Note digit in the receiver display and a clean waveform |
| Toy blocks | Read the separate shelf note. Swap the blocks and physically pick up the exposed key. | Open drawer |
| Music box | Equip the key and insert it at the socket with E. Wind three clockwise turns. | Star digit under the lid |
| Cabinet | Read the stock sheet, count the visible cartons and adjust three wheels by dragging or scrolling. | Cabinet opens |
| Mirror | Drag the inspection mirror sideways or scroll to adjust its angle. | Eye digit on the mirror face |
| Rug | Use E on the raised corner and inspect the exposed sheet. | Four-symbol sequence |
| Exit | Submit four digits using physical buttons or keyboard. Open the unlocked door and cross the threshold. | Security display and temporary completion screen |

Use E for world targets. The inventory holds physical items. Selecting an item equips it and returns to play. EquippedItemSystem moves its original model to a character-specific right-hand attachment. Select the same slot again to stow it. A compatible application consumes the selected item. Docking returns the flashlight to the bench. Left click toggles the equipped flashlight. Return to each physical clue to read it again.

## Persistence and events

Schema 4 records configuration, solved IDs, physical inventory and equipped ID, installation of batteries and key, paper placement, power, tuning, mechanical positions, wrong attempts, flood flag and door pose. Inventory membership places the flashlight in the pack or grip. Otherwise it is docked. Batteries, paper and key start in the room, move to the inventory on E, then leave it when installed or placed. The UV completion flag survives switching off the beam. The marking reappears when the dock lights the sheet again. Earlier schemas require New Game. The close-up camera, pointer gestures and radio dwell time are transient.

PuzzleManager publishes puzzle-opened, puzzle-closed, puzzle-solved, item-collected, wrong-code, flood-threshold, exit-unlocked and change. Every complete wrong entry counts. Three failures latch the alarm and publish flood-threshold once. An incomplete entry or premature correct entry costs nothing. Continue restores the red lens and security display from the flag. Future chapter timing can use PlaySession.chapterActive across puzzle interactions.

## Manual verification

Start a fresh run and submit three complete wrong codes. Close the device and reload. Check the physical alarm and attempt count in the saved slot. Experiment with the radio before assembling the paper. Interrupt exact tuning and return for the full dwell. Follow each station above, testing incompatible items before installation. Dock and retrieve the flashlight. Revisit the physical clues after saving and continuing. Compare the view before and after each close-up. Open the door with the completed sequence and walk through.

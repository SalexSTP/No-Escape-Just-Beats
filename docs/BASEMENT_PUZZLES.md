# Chapter I · Phase 06.4

Development build 0.6.4 has no clue journal or automatic code display. Each New Game samples four digits, a permutation of their symbols, fuse and block layouts, scrap rotations and positions, mirror angle, carton counts and FM settings. Restart and Try Again generate fresh layouts. Continue restores it with the player and inventory. The code is a string and can begin with zero.

| Station | Physical operation | Evidence |
| --- | --- | --- |
| Fuse panel | Read the three colored swatches on the adjacent wall diagram. Select two fuses or drag between them. | Green supply indicator, warm room lights and power to the UV switch, radio, amplifier and keypad |
| UV station | Collect paper between the spool and green drawers on the lower electrical workbench shelf, equip and place on the inspection plate. Operate the red rocker after restoring power. The depressed end shows I for on or O for off. | Lightning digit printed on the illuminated sheet |
| Torn paper | Left-click a scrap for one clockwise quarter turn. Holding the button has no effect. Drag it to the matching position on the paper backing. | Assembled sheet with the frequency |
| Radio | Drag in circles around the knob. Targets use integer tenths from 876 to 1079. The dial covers 875 to 1080. Hold the exact setting for 1.5 seconds. | Note digit in the receiver display and a clean waveform |
| Toy blocks | Read the separate shelf note. Swap the blocks and physically pick up the exposed key. | Open hinged compartment |
| Music box | Equip the key and insert it at the socket with E. Wind three clockwise turns. | Star digit under the lid |
| Cabinet | Read the stock sheet, count the visible cartons and adjust three wheels by dragging or scrolling. | Cabinet opens |
| Mirror | Drag the inspection mirror sideways or scroll to adjust its angle. | Reflection of a reversed paper fixed behind the shelf rail |
| Rug | Use E on the raised corner and inspect the exposed sheet. | Four-symbol sequence |
| Exit | Submit four digits using physical buttons or keyboard. Open the unlocked door and cross the threshold. | Security display and temporary completion screen |

Use E for world targets. The inventory holds physical items. Selecting an item equips it and returns to play. EquippedItemSystem moves its original model to a character-specific right-hand attachment. Select the same slot again to stow it. A compatible application consumes the selected item. Return to each physical clue to read it again.

Each new run samples 6–10 cartons with 1–4 per color. The total differs from the previous saved run when available. The lock reads red, blue and yellow counts from the same color array used to build the room. Placement indices persist alongside the colors. Continue reuses both arrays.

## Persistence and events

Schema 9 records stamina, active time, remaining seconds, timer start state, remaining flood time, configuration, solved IDs, physical inventory and equipped ID, key insertion, paper placement, power, tuning, mechanical positions, wrong attempts, flood flag and door pose. Paper and key start in the room, move to the inventory on E, then leave it when installed or placed. The UV completion flag survives switching off the beam. The marking reappears when the lamp lights the sheet again. Schema 4 and 5 saves migrate with full initial time budgets. The obsolete flashlight is removed and portable power switches off. Schema 6 runs retain elapsed time and flood time, with remaining basement time capped at 180 seconds. Obsolete batteries are discarded. Placed paper and lamp switch state persist. Earlier schemas require New Game. The close-up camera, pointer gestures and radio dwell time are transient.

PuzzleManager publishes puzzle-opened, puzzle-closed, puzzle-solved, item-collected, wrong-code, flood-threshold, exit-unlocked and change. The three dark keypad LEDs light red from left to right with each complete incorrect entry. Digits and CLEAR leave them unchanged. Unlocking turns all three green, even during a flood. Three failures latch the alarm and publish flood-threshold once. An incomplete entry or premature correct entry costs nothing. Continue restores the red lens and security display from the flag. Each 30-second emergency runs alongside the main countdown. Use E on either west wall valve and press Space when the pointer crosses green. Two hits per wheel close the pair. Misses and leaving the close-up retain progress. Recovery clears attempts and hides the red flood countdown. The yellow basement countdown continues through drainage. The next flood bypasses the closed valves. More wrong codes never extend it. An exact tie goes to the basement deadline. Reading, inventory, puzzle solving and door movement count as active play. The earlier deadline must still be in the future when the player crosses the door.

## Manual verification

Start a fresh run, solve the fuses and submit three complete wrong codes. Close the device and reload. Check the physical alarm and attempt count in the saved slot. Use a separate fresh run to experiment with the radio before assembling the paper. Interrupt exact tuning and return for the full dwell. Follow each station above, testing incompatible items before installation. Check the base switch before and after restoring power. Revisit the physical clues after saving and continuing. Compare the view before and after each close-up. Open the door with the completed sequence and walk through.

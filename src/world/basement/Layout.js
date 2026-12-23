export const roomId = 'basement'
export const roomName = 'Chapter I — The Basement'
export const doorId = 'basement.exit.door'
export const spawn = { x: 0, y: 0, z: 0.38 }
export const bounds = { halfWidth: 3.5, halfDepth: 3, maxFeet: 0.05 }

// Slot positions in meters from the room center. North is -Z, east is +X.
// Append only. Saved runs refer to these positions by index.
export const boxSlots = [
  [-3.18, 0, -1.23], [-3.18, 0.39, -1.23], [-3.16, 0, -0.7],
  [3.18, 0, 0.5], [3.18, 0, 1.03], [3.18, 0.39, 1.03],
  [-3.16, 0, 1.13], [3.18, 0, -1.2],
  [3.18, 0, -0.63], [3.18, 0, -0.065],
]
export const boxColors = ['red', 'blue', 'yellow', 'blue', 'yellow', 'red']

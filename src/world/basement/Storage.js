import { boxSlots, boxColors } from './Layout.js'
import { front } from './BuildKit.js'

export function storage(scene, south, k, cartons = boxColors, placements) {
  const { group, material, box, cylinder, ring, label, register, brass, iron, steel, black, oak, walnut } = k
  const root = group(south, [-2.114, 0, 0.428])
  register(root, 'storage.cabinet', 'Locked cabinet', 'Both doors are secured with a combination padlock.', 'cabinet')
  k.collider(root, [1.672, 2.062, 0.737], [0, 1.031, 0.026])
  k.contact(root, 2.66, 1.28, [0, 0.003, 0.138])
  const wood = material('wood', 0x966041)
  box(root, [1.53, 1.836, 0.055], [0, 1.061, -0.317], walnut)
  for (const y of [0.151, 0.603, 1.057, 1.51, 1.965]) box(root, [1.517, 0.047, 0.601], [0, y, 0.005], oak)
  for (const y of [0.123, 2.014]) box(root, [1.692, 0.089, 0.776], [0, y, 0.02], walnut, 0.015)
  for (const side of [-1, 1]) {
    const x = side * 0.789
    box(root, [0.081, 1.842, 0.655], [x, 1.074, -0.012], wood, 0.007)
    for (const z of [-0.275, 0.283]) box(root, [0.112, 0.09, 0.112], [x * 0.92, 0.045, z], walnut, 0.009)
    k.contact(root, 0.47, 0.48, [x * 0.92, 0.002, 0.283])
    const door = group(root, [side * 0.779, 0, 0.337])
    door.name = side === 1 ? 'rightLeaf' : 'leftLeaf'
    const dx = -0.389 * side
    box(door, [0.772, 1.791, 0.06], [dx, 1.073, 0], wood, 0.008)
    for (const y of [0.607, 1.511]) {
      box(door, [0.63, 0.777, 0.024], [dx, y, 0.038], walnut, 0.009)
      box(door, [0.564, 0.712, 0.029], [dx, y, 0.051], wood, 0.012)
    }
    for (const y of [0.372, 1.063, 1.78]) {
      box(door, [0.121, 0.093, 0.015], [-side * 0.014, y, 0.036], brass, 0.005)
      cylinder(door, 0.014, 0.14, [0, y, 0.054], brass)
    }
    const handle = -0.709 * side
    for (const y of [1.227, 1.398]) cylinder(door, 0.018, 0.072, [handle, y, 0.079], brass, front)
    cylinder(door, 0.014, 0.205, [handle, 1.311, 0.12], brass)
  }
  const hasp = box(root, [0.319, 0.074, 0.036], [0, 1.051, 0.399], iron, 0.006)
  hasp.name = 'hasp'
  const lock = group(root, [0, 0.943, 0.46])
  register(lock, 'storage.padlock', 'Combination padlock', 'A heavy brass lock with three mechanical number wheels.', 'lock')
  ring(lock, 0.065, 0.012, [0, 0.067, 0], steel, null, Math.PI)
  for (const x of [-0.065,0.065]) cylinder(lock,0.012,0.029,[x,0.057,0],steel)
  box(hasp,[0.037,0.022,0.087],[0,0.009,0.044],steel,0.004)
  box(lock, [0.202, 0.143, 0.082], [0, -0.006, 0], brass, 0.019)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.054
    box(lock,[0.049,0.093,0.009],[x,0,0.042],black,0.003)
    const wheel = group(lock,[x,0,0.012])
    wheel.name = 'wheel' + (i + 2)
    for (let digit = 0; digit < 10; digit++) {
      const angle = digit * Math.PI / 5
      const facet = group(wheel,[0,-0.052*Math.sin(angle),0.052*Math.cos(angle)],[angle,0,0])
      box(facet,[0.043,0.033,0.006],[0,0,0],iron,0.001)
      label(facet,0.04,0.031,[0,0,0.0035],String(digit),'#24221e','#ffefcc')
    }
  }
  for (const x of [-0.09,0.09]) box(lock,[0.014,0.004,0.004],[x,0,0.042],black)
  const note = label(root, 0.273, 0.272, [-0.365, 1.359, 0.406], 'STOCK CHECK\nRed boxes\nBlue boxes\nYellow boxes', '#efd89b', '#302825', [0, 0, -0.095])
  register(note, 'storage.countingNote', 'Stock check', 'The packing list mentions red, blue and yellow cartons. The quantities are blank.', 'note')
  const pin = cylinder(root, 0.014, 0.015, [-0.355, 1.477, 0.41], iron, front)
  root.getObjectByName('leftLeaf').attach(note)
  root.getObjectByName('leftLeaf').attach(pin)
  const mirror = group(root, [0.283, 1.288, 0.117])
  register(mirror, 'storage.mirror', 'Inspection mirror', 'A small mirror on a swivel.', 'tool', false)
  cylinder(mirror, 0.129, 0.017, [0, 0, 0], material('glass', 0xabc4cc), front)
  ring(mirror, 0.131, 0.011, [0, 0, 0], steel)
  cylinder(mirror, 0.016, 0.12, [0, -0.157, 0], iron)
  const clue = box(root, [0.314, 0.255, 0.003], [-0.275, 1.279, -0.286], material('paper', 0xf0d4a0))
  register(clue, 'storage.reversedClue', 'Reversed writing', 'A sheet on the back of the cabinet.', 'clue', false)

  const colors = { red: 0xc23427, yellow: 0xffbb27, blue: 0x276bb7 }
  const tape = material('cardboard', 0xd5b179)
  for (const [i, color] of cartons.entries()) {
    const slot = boxSlots[placements?.[i] ?? i]
    const carton = group(scene, slot, [0, slot[0] < 0 ? Math.PI / 2 : -Math.PI / 2, 0])
    const paper = material('cardboard', colors[color])
    k.solid(carton, [0.47, 0.375, 0.486], [0, 0.1875, 0], paper, 0.008)
    for (const x of [-0.117, 0.117]) box(carton, [0.23, 0.011, 0.481], [x, 0.379, 0], paper, 0.003)
    box(carton, [0.072, 0.003, 0.49], [0, 0.386, 0], tape)
    box(carton, [0.072, 0.133, 0.005], [0, 0.32, 0.244], tape)
    label(carton, 0.174, 0.084, [-0.11, 0.139, 0.244], '↑↑   FRAGILE\nSTUDIO ESSENTIALS')
    label(carton, 0.082, 0.042, [0.123, 0.241, 0.245], 'MR. X', '#212025', '#eee2bc')
    if (!slot[1]) k.contact(carton, 0.85, 0.89, [0, 0.002, 0])
  }
}

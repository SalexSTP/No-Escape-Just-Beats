import { front } from './BuildKit.js'

export function workbench(north, k, x, music = false) {
  const { group, box, cylinder, oak, iron, walnut, steel, collider, contact } = k
  const root = group(north, [x, 0.85, 0.43])
  const legs = music ? walnut : iron
  box(root, [2.26, 0.087, 0.776], [0, -0.0435, 0], oak, 0.014)
  box(root, [2.185, 0.126, 0.065], [0, -0.142, 0.319], legs, 0.006)
  for (const side of [-1, 1]) {
    const x = side * 1.024
    for (const z of [-0.29, 0.29]) {
      box(root, [0.082, 0.764, 0.082], [x, -0.469, z], legs, 0.008)
      contact(root, 0.41, 0.39, [x, -0.847, z])
      box(root, [0.095, 0.05, 0.095], [x, -0.825, z], iron, 0.004)
    }
    for (const dx of [0, -0.1]) cylinder(root, 0.012, 0.009, [x + dx * side, -0.14, 0.354], steel, front)
    box(root, [0.087, 0.07, 0.58], [x, -0.699, 0], legs)
  }
  box(root, [1.966, 0.058, 0.591], [0, -0.675, 0], walnut, 0.004)
  collider(root, [2.26, 0.85, 0.776], [0, -0.425, 0])
  contact(root, 3.05, 1.23, [0, -0.847, 0.05])
  // Record sleeves in a low slatted crate, or a spool of insulated wire.
  if (music) {
    for (let i = -7; i <= 7; i++) {
      const color = [0x345268, 0x9f4b39, 0xb38a5f, 0xbdb9a2][(i + 7) % 4]
      box(root, [0.023, 0.322, 0.318], [i * 0.028, -0.484, 0.047], k.material('paper', color), 0.002)
    }
    for (const y of [-0.598, -0.51]) box(root, [0.53, 0.073, 0.025], [0, y, 0.221], oak, 0.004)
    for (const x of [-0.24, 0.24]) box(root, [0.04, 0.194, 0.373], [x, -0.548, 0.02], walnut)
    k.label(root, 0.246, 0.086, [0, -0.549, 0.235], 'B-SIDES', '#d6c6a9')
  } else {
    for (const y of [-0.632, -0.33]) cylinder(root, 0.217, 0.028, [-0.579, y, 0], oak)
    for (let i = 0; i < 13; i++) k.ring(root, 0.155, 0.012, [-0.579, -0.606 + 0.021 * i, 0], k.red, [-Math.PI / 2, 0, 0])
    cylinder(root, 0.15, 0.275, [-0.579, -0.48, 0], iron)
  }
  return root
}

import { tape, doorId } from '../../config/testingRoom.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { solidGroup } from '../../player/PlayerPhysics.js'
import { InteractiveDoor } from '../../interactions/InteractiveDoor.js'

export const spawn = { x: 0, y: 0, z: 3.6 }
const note = { name: 'Welcome to the Player Testing Room', description: 'If you can read this, congratulations. Mr. X still thinks his next song will go platinum.' }

// A shared procedural grain keeps the temporary oak surfaces asset-free.
function oakGrain() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const curve = y + 3 * Math.sin(x * 0.02 + y * 0.07) + Math.sin(x * 0.06)
      const grain = 232 + 9 * Math.sin(curve * 0.54) + 6 * Math.sin(curve * 2.3) + 6 * Math.sin(y * 71 + x * 0.21)
      pixels.set([grain, grain, grain, 255], (y * size + x) * 4)
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function createTestingRoom(scene, world, interactions, actions) {
  const materials = new Map()
  const plaster = 0xcac1b2, oak = 0x915837, dark = 0x24232a, brass = 0xd79c40
  const ivory = 0xf6eaca, teal = 0x2d5558
  function material(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({
      color, roughness: color === brass ? 0.3 : 0.74, metalness: color === brass ? 0.55 : 0,
    }))
    return materials.get(color)
  }

  function box(parent, size, pos, color, radius = 0) {
    const geometry = radius ? new RoundedBoxGeometry(...size, 2, radius) : new T.BoxGeometry(...size)
    const mesh = new T.Mesh(geometry, material(color))
    mesh.position.set(...pos)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function collider(size, pos, surface = 'wood') {
    const shape = RAPIER.ColliderDesc.cuboid(...size.map(v => v / 2))
    const solid = world.createCollider(shape.setTranslation(...pos).setCollisionGroups(solidGroup))
    solid.userData = { surface }
    return solid
  }

  function solid(size, pos, color, radius) {
    collider(size, pos)
    return box(scene, size, pos, color, radius)
  }

  function group(parent, pos) {
    const root = new T.Group()
    root.position.set(...pos)
    parent.add(root)
    return root
  }

  function disc(parent, radius, pos, color) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, 0.008, 48), material(color))
    mesh.position.set(...pos)
    parent.add(mesh)
    return mesh
  }

  // Oak boards share one continuous collision surface.
  const grain = oakGrain()
  const boards = [0x885735, 0x976441, 0x89593c, 0x9b6946, 0x93603e]
  for (const color of [...boards, oak, 0x784327]) material(color).map = grain
  const ground = collider([12, 0.2, 10], [0, -0.1, 0])
  ground.userData.surfaceAt = ({ x, z }) => Math.abs(x) < 1.7 && Math.abs(z - 3.58) < 0.95 ? 'rug' : 'wood'
  for (let i = 0; i < 40; i++) {
    const plank = box(scene, [12, 0.08, 0.249], [0, -0.04, -4.875 + i * 0.25],
      boards[i % boards.length])
    plank.castShadow = false
  }
  solid([12, 0.15, 10], [0, 2.875, 0], ivory).castShadow = false
  for (const sign of [-1, 1]) {
    solid([12, 2.8, 0.2], [0, 1.4, sign * 5.1], plaster)
    solid([0.2, 2.8, 10], [sign * 6.1, 1.4, 0], plaster)
    box(scene, [11.92, 0.11, 0.04], [0, 0.055, sign * 4.98], dark)
    box(scene, [0.04, 0.11, 10], [sign * 5.98, 0.055, 0], dark)
  }

  // Cut the plaster to the outside of the frame. Only the jambs and header
  // form the reveal of the clear 1.50 × 2.20 m opening.
  const halfOpening = 0.75, openingHeight = 2.2, trim = 0.08, frameDepth = 0.26
  const outer = halfOpening + trim
  const lintelHeight = 2.8 - openingHeight - trim
  for (const [left, right] of [[-6, -outer], [outer, 2.6], [4.2, 6]]) {
    solid([right - left, 2.8, 0.2], [(left + right) / 2, 1.4, -0.6], plaster)
  }
  solid([outer * 2, lintelHeight, 0.2], [0, 2.8 - lintelHeight / 2, -0.6], plaster)
  for (const sign of [-1, 1]) {
    const x = sign * (halfOpening + trim / 2)
    solid([trim, openingHeight, frameDepth], [x, openingHeight / 2, -0.6], dark)
  }
  solid([outer * 2, trim, frameDepth], [0, openingHeight + trim / 2, -0.6], dark)

  solid([1.6, 1.62, 1.8], [3.4, 1.99, -1.4], teal)
  for (const x of [2.54, 4.26]) solid([0.12, 2.8, 1.6], [x, 1.4, -1.5], plaster)
  box(scene, [1.6, 0.05, 0.04], [3.4, 1.22, -0.478], brass)
  for (const x of [3.27, 3.53]) {
    box(scene, [0.32, 0.055, 0.02], [x, 1.65, -0.486], ivory).rotation.z = x < 3.4 ? -0.55 : 0.55
  }

  for (let i = 0; i < 12; i++) {
    box(scene, [0.07, 2.8, 0.05], [1.32 + i * 0.105, 1.4, -0.47], oak)
  }
  // Hinge at the rear edge so the swinging leaf clears the inner jamb.
  const pivot = group(scene, [-0.74, 0, -0.64])
  const leaf = group(pivot, [0, 0, 0.04])
  box(leaf, [1.48, 2.18, 0.08], [0.74, 1.09, 0], 0x784327, 0.012)
  for (const side of [-1, 1]) {
    for (let i = 1; i < 6; i++) box(leaf, [1.47, 0.009, 0.006], [0.74, i * 0.363, side * 0.041], 0x452817)
    box(leaf, [0.09, 0.24, 0.03], [1.32, 1.04, side * 0.055], dark)
    box(leaf, [0.2, 0.035, 0.085], [1.25, 1.07, side * 0.1], brass, 0.01)
  }
  const door = new InteractiveDoor(world, pivot, 1.48, 2.18, 0.08, interactions, doorId)

  // Six 15 cm risers and a guarded landing.
  for (let i = 0; i < 6; i++) {
    const height = 0.15 * (i + 1), z = 3 - 0.3 * i
    solid([1.9, height, 0.3], [-4.5, height / 2, z], oak)
    box(scene, [1.89, 0.023, 0.02], [-4.5, height - 0.025, z + 0.15], brass)
  }
  solid([1.9, 0.9, 1.84], [-4.5, 0.45, 0.43], oak)
  for (const x of [-5.42, -3.58]) {
    for (let i = 0; i < 10; i++) {
      const z = -0.38 + i * 0.36
      const base = Math.min(0.9, Math.max(0, (3.15 - z) / 2))
      box(scene, [0.04, 1.02, 0.04], [x, base + 0.46, z], dark)
    }
    box(scene, [0.075, 0.07, 1.85], [x, 1.86, 0.43], dark, 0.012)
    box(scene, [0.075, 0.07, 2.02], [x, 1.41, 2.25], dark, 0.012).rotation.x = Math.atan(0.5)
    collider([0.085, 1.86, 3.66], [x, 0.93, 1.33])
  }

  // Upholstered sofa and framed geometric print.
  solid([2.32, 0.39, 0.91], [-2.08, 0.245, 0.16], teal, 0.09)
  for (const x of [-3.15, -1.01]) solid([0.2, 0.62, 0.94], [x, 0.35, 0.16], teal, 0.07)
  for (const x of [-2.56, -1.6]) {
    box(scene, [0.94, 0.16, 0.7], [x, 0.46, 0.26], 0x467072, 0.075)
    solid([0.96, 0.65, 0.23], [x, 0.67, -0.19], teal, 0.07)
  }
  box(scene, [0.42, 0.42, 0.19], [-2.77, 0.72, 0.06], brass, 0.09).rotation.z = 0.2
  box(scene, [1.74, 1.17, 0.06], [-2.08, 1.85, -0.46], dark)
  box(scene, [1.65, 1.08, 0.015], [-2.08, 1.85, -0.42], ivory)
  disc(scene, 0.38, [-2.33, 1.88, -0.398], 0xd36c37).rotation.x = Math.PI / 2
  for (let i = 0; i < 6; i++) {
    box(scene, [0.052, 0.7, 0.01], [-2 + i * 0.095, 1.84, -0.38], teal).rotation.z = -0.27
  }

  // Table, stationery and a yellow cassette with two reels.
  solid([2, 0.09, 0.94], [1.87, 0.76, 1.47], oak, 0.025)
  for (const x of [1, 2.74]) for (const z of [1.11, 1.83]) {
    solid([0.085, 0.73, 0.085], [x, 0.365, z], dark)
  }
  const paper = group(scene, [1.41, 0.813, 1.62])
  paper.rotation.y = 0.18
  box(paper, [0.32, 0.009, 0.4], [0, 0, 0], 0xfff9df)
  for (let i = 0; i < 7; i++) {
    box(paper, [i % 3 === 0 ? 0.16 : 0.23, 0.002, i ? 0.006 : 0.02],
      [i % 3 === 0 ? -0.035 : 0, 0.006, -0.13 + i * 0.037], dark)
  }
  const read = () => actions.inspect(note)
  interactions.register(paper, { id: 'welcome', name: 'Welcome note', type: 'note', prompt: 'Read note', use: read, inspect: read })
  const cassette = group(scene, [2.22, 0.835, 1.59])
  cassette.rotation.y = -0.29
  box(cassette, [0.29, 0.052, 0.18], [0, 0, 0], 0xffbf00, 0.009)
  box(cassette, [0.235, 0.004, 0.093], [0, 0.027, -0.01], dark)
  for (const x of [-0.062, 0.062]) {
    disc(cassette, 0.034, [x, 0.032, -0.01], ivory)
    disc(cassette, 0.015, [x, 0.036, -0.01], dark)
  }
  const pickup = interactions.register(cassette, {
    id: tape.id, name: tape.name, type: 'item', prompt: 'Pick up cassette',
    inspect: () => actions.inspect(tape),
    use: () => {
      if (!actions.collect(tape)) return
      pickup.enabled = cassette.visible = false
    },
  })

  // Cabinet and a recessed midnight-blue window in the second room.
  solid([3.2, 1.02, 0.66], [-2.4, 0.51, -4.58], dark, 0.02)
  for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 0.8
    box(scene, [0.78, 0.91, 0.04], [x, 0.51, -4.24], oak)
    box(scene, [0.22, 0.028, 0.05], [x, 0.85, -4.2], brass)
  }
  box(scene, [3.6, 1.65, 0.1], [1.95, 1.63, -4.92], dark)
  for (const x of [1.08, 2.82]) box(scene, [1.65, 1.51, 0.05], [x, 1.63, -4.85], 0x243761)
  const windowLight = new T.PointLight(0x7d94fa, 6, 4)
  windowLight.position.set(1.95, 1.9, -4.55)
  scene.add(windowLight)
  const rug = box(scene, [3.4, 0.012, 1.9], [0, 0.006, 3.58], 0x51474a)
  rug.castShadow = false
  for (const x of [-1.57, 1.57]) box(scene, [0.035, 0.004, 1.9], [x, 0.014, 3.58], brass)
  for (const x of [-0.11, 0.11]) {
    box(scene, [0.27, 0.004, 0.045], [x, 0.016, spawn.z], brass).rotation.y = x < 0 ? 0.55 : -0.55
  }
  scene.add(new T.HemisphereLight(0xfff5e1, 0xb9a797, 0.97))
  const key = new T.SpotLight(0xffdda8, 38, 12, 1.34, 0.65)
  key.position.set(0, 2.68, 2)
  key.target.position.set(0, 0, 0.9)
  key.castShadow = true
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.0003
  key.shadow.radius = 3
  scene.add(key, key.target)
  for (const [x, z, color] of [[-3.8, 1.6, 0xffd69a], [3.5, 2.1, 0xffdda8], [0, -3.45, 0xffd490]]) {
    const light = new T.PointLight(color, 9, 7)
    light.position.set(x, 2.35, z)
    scene.add(light)
    box(scene, [1.5, 0.055, 0.24], [x, 2.76, z], dark)
    box(scene, [1.4, 0.018, 0.18], [x, 2.723, z], 0xffedc4).material.emissive.setHex(0xffe6ae)
  }
  scene.updateMatrixWorld(true)
  return {
    door, key,
    restoreInventory(items, inventory) {
      if (items.includes(tape.id)) {
        inventory.add(tape)
        pickup.enabled = cassette.visible = false
      }
    },
  }
}

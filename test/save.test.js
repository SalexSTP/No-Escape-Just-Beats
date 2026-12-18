import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { SaveManager, saveKey, newRun, snapshot, validSave } from '../src/systems/SaveManager.js'
import { characters } from '../src/config/characters.js'
import { doorId, tape } from '../src/config/testingRoom.js'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { createTestingRoom, spawn } from '../src/world/environments/PlayerTestingRoom.js'
import { InteractionManager } from '../src/interactions/InteractionManager.js'
import { Inventory } from '../src/inventory/Inventory.js'
import { disposeTree } from '../src/utils/dispose.js'

function storage() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
}

async function setup(t, saved) {
  const scene = new Scene()
  const physics = new PhysicsManager()
  await physics.init()
  const player = new PlayerController(physics.world, spawn, { values: { sensitivity: 50 } })
  const inventory = new Inventory()
  const interactions = new InteractionManager(scene, player.camera)
  const room = createTestingRoom(scene, physics.world, interactions, { collect: item => inventory.add(item) })
  t.after(() => {
    player.physics.dispose()
    physics.dispose()
    disposeTree(scene)
  })
  if (saved) {
    room.door.restore(saved.doors[doorId])
    room.restoreInventory(saved.inventory, inventory)
  }
  physics.step()
  if (saved) assert.ok(player.restore(saved.player))
  return { run: saved ?? newRun('girl'), player, inventory, room, interactions }
}

test('character definitions share the physical size and capsule ends are counted once', async t => {
  const { player } = await setup(t)
  const p = player.physics
  assert.equal(characters.girl.dimensions, characters.boy.dimensions)
  assert.equal(p.feet.y, 0.01)
  for (const [low, height, eye] of [[false, 1.25, 1.15], [true, 0.8, 0.7], [false, 1.25, 1.15]]) {
    p.changeStance(low)
    assert.equal(p.crouching, low)
    const radius = p.collider.radius()
    assert.ok(Math.abs(radius - 0.2) < 1e-6)
    assert.ok(Math.abs(2 * (radius + p.collider.halfHeight()) - height) < 1e-6)
    assert.ok(Math.abs(p.collider.translation().y - height / 2 - p.feet.y) < 1e-6)
    assert.equal(p.stance.eye, eye)
  }
})

test('inventory, mid-swing door, crouched pose and orientation survive a new world', async t => {
  const first = await setup(t)
  first.inventory.add(tape)
  first.room.door.target.use()
  first.room.door.step(1 / 60, first.player.physics.collider)
  first.player.look(450, 160)
  assert.ok(first.player.physics.restore({ x: 3.4, y: 0.01, z: -1.5 }, true))
  const memory = storage()
  const manager = new SaveManager(() => memory)
  assert.deepEqual(manager.read(), {})
  assert.ok(manager.write(snapshot(first)))
  const data = manager.read().run
  assert.equal(data.characterId, 'girl')
  assert.deepEqual(data.inventory, [tape.id])
  const restored = await setup(t, data)
  const { room, player, inventory } = restored
  assert.deepEqual(player.previousFeet, first.player.physics.feet)
  assert.equal(player.camera.position.y, 0.71)
  assert.equal(player.yaw, first.player.yaw)
  assert.equal(player.pitch, first.player.pitch)
  assert.deepEqual(inventory.slots, first.inventory.slots)
  const [mesh, target] = [...restored.interactions.targets].find(([, entry]) => entry.id === tape.id)
  assert.ok(!target.enabled && !mesh.visible)
  assert.equal(room.door.angle, first.room.door.angle)
  assert.deepEqual(room.door.collider.translation(), first.room.door.collider.translation())
  assert.ok(!room.door.target.enabled)
  for (let i = 0; i < 60; i++) room.door.step(1 / 60, player.physics.collider)
  assert.equal(room.door.angle, Math.PI / 2)
  assert.ok(room.door.target.enabled)
})

test('unsafe save positions leave a fresh player on the spawn rug', async t => {
  const { player } = await setup(t)
  for (const [x, y, z] of [[50, 0, 0], [0, -4, 1], [0, 0.77, 3], [0, 0.01, -0.6],
    [1.87, 0.01, 1.47], [3.4, 0.01, -1.5], [-2, 0.01, 0.16], [1.6, 0.01, -0.6]]) {
    assert.equal(player.restore({ position: { x, y, z }, crouching: false, yaw: 2, pitch: 0 }), false)
    assert.deepEqual(player.physics.feet.toArray(), [0, 0.01, 3.6])
  }
  assert.ok(player.physics.restore({ x: -4.5, y: 0.91, z: 0.3 }, false))
})

test('reject corrupt and incompatible data, preserve a valid slot on write failure', async t => {
  const memory = storage()
  const manager = new SaveManager(() => memory)
  const valid = snapshot(await setup(t))
  for (const malformed of ['{', 'null', '[]', '{"version":0}']) {
    memory.setItem(saveKey, malformed)
    assert.ok(manager.read().message)
    assert.equal(memory.getItem(saveKey), malformed)
  }
  assert.ok(manager.write(valid))
  for (const bad of [{ version: 2 }, { environment: 'unknown' }, { state: 'completed' },
    { characterId: 'constructor' }, { inventory: [tape.id, tape.id] }, { doors: {} },
    { player: { ...valid.player, pitch: NaN } }]) {
    assert.equal(validSave({ ...valid, ...bad }), false)
    assert.equal(manager.write({ ...valid, ...bad }), false)
  }
  memory.setItem = () => { throw new Error('quota') }
  assert.equal(manager.write({ ...valid, characterId: 'boy' }), false)
  assert.deepEqual(manager.read().run, valid)
  const blocked = new SaveManager(() => { throw new Error('disabled') })
  assert.ok(blocked.read().message)
  assert.equal(blocked.write(valid), false)
})

test('stale sessions and completion cannot overwrite a different run or settings', async t => {
  const memory = storage()
  memory.setItem('nejb.settings.v1', 'prefs')
  memory.setItem('nejb.achievements.v1', 'flags')
  const manager = new SaveManager(() => memory)
  manager.read()
  const data = snapshot(await setup(t))
  assert.ok(manager.write(data))
  const newer = { ...data, id: newRun('boy').id }
  memory.setItem(saveKey, JSON.stringify(newer))
  assert.equal(manager.write(data), false)
  assert.equal(manager.clearCompleted(data.id), false)
  assert.deepEqual(manager.read().run, newer)
  assert.ok(manager.clearCompleted(newer.id))
  assert.equal(memory.getItem(saveKey), null)
  assert.equal(memory.getItem('nejb.settings.v1'), 'prefs')
  assert.equal(memory.getItem('nejb.achievements.v1'), 'flags')
})

import { PuzzleManager } from '../src/puzzles/PuzzleManager.js'
import { PuzzleWorld } from '../src/world/basement/PuzzleWorld.js'
import { initialState, items, countBoxes, accessCode } from '../src/puzzles/Generation.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { SaveManager, saveKey, newRun, snapshot, validSave } from '../src/systems/SaveManager.js'
import { characters } from '../src/config/characters.js'
import { doorId, spawn, bounds } from '../src/world/basement/Layout.js'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { createBasement } from '../src/world/basement/BasementEnvironment.js'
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
  const puzzles = new PuzzleManager(saved?.puzzles ?? initialState(), inventory)
  const room = createBasement(scene, physics.world, interactions, () => {}, puzzles.state.config)
  for (const item of Object.values(items)) {
    if (saved?.inventory.includes(item.id)) inventory.add(item)
  }
  const session = { scene, puzzles, run: saved ?? newRun('girl'), player, inventory, room, interactions }
  session.world = new PuzzleWorld(session, saved?.doors[doorId])
  puzzles.addEventListener('change', () => session.world.sync())
  t.after(() => {
    player.physics.dispose()
    physics.dispose()
    disposeTree(scene)
  })
  physics.step()
  if (saved) assert.ok(player.restore(saved.player, bounds))
  return session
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

test('basement save restores crouched pose and orientation with the exit still locked', async t => {
  const first = await setup(t)
  first.player.look(450, 160)
  assert.ok(first.player.physics.restore({ x: 1.4, y: 0.01, z: -1.5 }, true, bounds))
  const memory = storage()
  const manager = new SaveManager(() => memory)
  assert.deepEqual(manager.read(), {})
  assert.ok(manager.write(snapshot(first)))
  const data = manager.read().run
  assert.equal(data.version, 4)
  assert.equal(data.environment, 'basement')
  assert.equal(data.characterId, 'girl')
  assert.deepEqual(data.inventory, [])
  assert.deepEqual(data.doors[doorId], { locked: true, angle: 0, targetAngle: 0 })
  const { room, player } = await setup(t, data)
  assert.deepEqual(player.previousFeet, first.player.physics.feet)
  assert.equal(player.camera.position.y, 0.71)
  assert.equal(player.yaw, first.player.yaw)
  assert.equal(player.pitch, first.player.pitch)
  assert.equal(room.door.angle, 0)
  assert.equal(room.door.locked, true)
})

test('old room records are left intact and cannot be continued', () => {
  const memory = storage()
  const legacy = JSON.stringify({ version: 1, environment: 'player-testing-room', inventory: ['demo-tape'] })
  memory.setItem(saveKey, legacy)
  const { run, message } = new SaveManager(() => memory).read()
  assert.equal(run, undefined)
  assert.match(message, /Testing Room.*New Game/)
  assert.equal(memory.getItem(saveKey), legacy)
})

test('Phase 04 has no solutions and requires a new run without replacing the slot', () => {
  const memory = storage()
  const legacy = JSON.stringify({ version: 2, environment: 'basement', inventory: [] })
  memory.setItem(saveKey, legacy)
  const { run, message } = new SaveManager(() => memory).read()
  assert.equal(run, undefined)
  assert.match(message, /Phase 04.*New Game/)
  assert.equal(memory.getItem(saveKey), legacy)
})

test('unsafe save positions leave a fresh player on the basement rug', async t => {
  const { player } = await setup(t)
  for (const [x, y, z] of [[4, 0.01, 0], [0, -4, 1], [0, 0.77, 1], [0, 0.01, 2.98],
    [1.87, 0.01, -2.47], [-2, 0.01, 2.6], [2, 0.01, 2.6], [-3.15, 0.01, -1.2]]) {
    assert.equal(player.restore({ position: { x, y, z }, crouching: false, yaw: 2, pitch: 0 }, bounds), false)
    assert.deepEqual(player.physics.feet.toArray(), [0, 0.01, spawn.z])
  }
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
  for (const bad of [{ version: 5 }, { environment: 'unknown' }, { state: 'completed' },
    { characterId: 'constructor' }, { inventory: ['demo-tape'] }, { doors: {} }, { doors: { [doorId]: { locked: false } } },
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

test('unlocked checkpoint restores physical props, inventory and the swung door without replaying rewards', async t => {
  const first = await setup(t)
  const { puzzles: p, room, world } = first
  const s = p.state, c = s.config
  assert.equal(world.targets.get('storage.mirror').enabled, false)
  assert.equal(world.key.visible, false)
  for (let id = 1; id <= 10; id++) {
    assert.ok(p.open(id))
    if (id === 1 || id === 5) {
      const row = id === 1 ? 'fuses' : 'toys'
      c[row].forEach((value, i) => p.swap(i, s[row].indexOf(value)))
    }
    if (id === 2) {
      for (const [item,field] of [['paper','placed'],['batteries','installed']]) {
        p.collect(item); p.equip(items[item].id); p.consume(item,field)
      }
      p.toggle()
    }
    if (id === 3) {
      for (const part of s.paper) {
        for (let n = part.rotation; n < 4; n++) p.paper(part.id, 'rotate')
        p.paper(part.id, 'place', part.id)
      }
    }
    if (id === 4) {p.adjust(c.fm - s.radio);p.advance(1.6)}
    if (id === 6) {
      p.collect('key')
      p.equip(items.key.id);p.consume('key','inserted');p.wind(6*Math.PI)
    }
    if (id === 7) countBoxes(c.boxes).forEach((v, i) => p.adjust(v, i))
    if (id === 8) p.adjust(c.mirror - s.mirror)
    if (id === 9) p.lift()
    if (id === 10) p.submit(accessCode(c))
    assert.ok(p.solved(id))
    p.close()
  }
  room.door.open()
  for (let i = 0; i < 60; i++) room.door.step(1 / 60, first.player.physics.collider)
  const memory = storage()
  const saves = new SaveManager(() => memory)
  saves.read()
  assert.ok(saves.write(snapshot(first)))
  const restored = await setup(t, saves.read().run)
  assert.deepEqual(restored.puzzles.state, s)
  assert.ok(restored.puzzles.state.installed && restored.puzzles.state.inserted)
  const view = restored.world
  assert.equal(view.root('electrical.uvLamp').visible, true)
  assert.equal(view.ink.visible, true)
  assert.equal(view.sheet.visible, true)
  assert.equal(view.key.visible, false)
  assert.equal(view.insertedKey.visible, true)
  assert.ok(view.root('toys.musicBox').getObjectByName('lid').rotation.x < -1)
  assert.equal(view.targets.get('storage.mirror').enabled, true)
  assert.equal(view.targets.get('center.sequenceNote').enabled, true)
  assert.equal(restored.room.door.locked, false)
  assert.equal(restored.room.door.angle, Math.PI / 2)
})

test('Continue keeps the only flashlight, switch state and manually selected item', async t => {
  const { EquippedItemSystem } = await import('../src/inventory/EquippedItemSystem.js')
  function attach(session) {
    session.active = true
    session.game = { settings: { values: { reduced:true } } }
    session.character = characters.girl
    session.held = new EquippedItemSystem(session)
    const update = () => {
      session.held.update(0)
      session.world.update(0)
    }
    update()
    return update
  }
  const first = await setup(t)
  const update = attach(first)
  const { puzzles:p, world:w } = first
  const use = id => w.targets.get('electrical.'+id).use()
  use('batteries')
  use('cap')
  assert.ok(p.has('batteries') && !p.state.installed)
  p.equip(items.batteries.id)
  update()
  use('cap')
  update()
  assert.ok(p.state.installed && !p.has('batteries'))
  p.toggle()
  assert.equal(p.state.power,false)
  p.open(1)
  p.state.config.fuses.forEach((v,i) => p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  use('uvLamp')
  p.equip(items.lamp.id)
  update()
  p.toggle()
  update()
  assert.ok(w.light.intensity > 0)
  assert.equal(first.scene.getObjectByName(items.lamp.id),undefined)
  const saved = snapshot(first)
  assert.ok(validSave(saved))
  first.held.dispose()
  const next = await setup(t, saved)
  const refresh = attach(next)
  const q = next.puzzles
  assert.equal(next.held.model, next.world.root('electrical.uvLamp'))
  assert.ok(q.state.power && next.world.light.intensity > 0)
  q.collect('paper')
  q.equip(items.paper.id)
  refresh()
  assert.equal(next.world.light.intensity,0)
  next.world.targets.get('electrical.dock').use()
  assert.ok(q.has('lamp') && q.has('paper'))
  next.world.targets.get('electrical.tray').use()
  refresh()
  assert.ok(q.state.placed && !q.solved(2))
  q.equip(items.lamp.id)
  refresh()
  q.toggle()
  refresh()
  assert.ok(!q.solved(2) && !next.world.ink.visible)
  next.world.targets.get('electrical.dock').use()
  refresh()
  assert.ok(!next.held.model && !q.has('lamp') && !q.state.power)
  next.world.targets.get('electrical.switch').use()
  refresh()
  assert.ok(q.solved(2) && next.world.ink.visible)
  assert.equal(next.scene.getObjectsByProperty('name',items.lamp.id).length,1)
  next.held.dispose()
})

test('alarm latches before any puzzle is completed and survives device close and save', async t => {
  const first = await setup(t)
  const p = first.puzzles
  let alarms = 0
  const listen = manager => manager.addEventListener('flood-threshold', () => alarms++)
  listen(p)
  p.open(10)
  const code = accessCode(p.state.config)
  const wrong = code === '1111' ? '2222' : '1111'
  p.submit(code)
  p.submit('123')
  assert.equal(p.state.attempts,0)
  for (let i=1; i<=3; i++) {
    p.submit(wrong)
    assert.equal(p.state.attempts,i)
    assert.equal(alarms,Number(i===3))
  }
  p.close()
  const data = snapshot(first)
  assert.ok(validSave(data))
  const next = await setup(t, data)
  assert.ok(next.scene.getObjectByName('alarmLens').material.emissive.getHex())
  listen(next.puzzles)
  next.puzzles.open(10)
  next.puzzles.submit(wrong)
  assert.equal(alarms,1)
  assert.equal(next.puzzles.state.attempts,4)
  assert.ok(next.room.door.locked)
})

test('cabinet face, rug center and all generated carton fronts are inert', async t => {
  const { interactions, player, world, puzzles } = await setup(t)
  const { boxSlots } = await import('../src/world/basement/Layout.js')
  const aim = (from, to) => {
    player.camera.position.set(...from)
    player.camera.lookAt(...to)
    return interactions.find()?.id
  }
  assert.equal(aim([2.57,1.16,1.4],[2.57,0.83,2.2]),undefined)
  assert.equal(aim([2.11,1.16,1.4],[2.114,0.943,2.112]),'basement.storage.padlock')
  assert.equal(aim([0,1.16,0.4],[0,0,0]),undefined)
  assert.equal(aim([1,1.16,0],[1.13,0.027,0.79]),'basement.center.rug')
  assert.ok(!interactions.targets.has(world.root('storage.cabinet')))
  for (const index of puzzles.state.config.placements) {
    const [x,y,z] = boxSlots[index]
    assert.equal(aim([2.12*Math.sign(x),0.71,z],[x,y+0.18,z]),undefined)
    const front = interactions.ray.intersectObjects(interactions.scene.children,true)[0]
    assert.ok(Math.abs(front.point.x) > 2.85 && Math.abs(front.point.x) < 3)
  }
})

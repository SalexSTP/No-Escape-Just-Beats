import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3 } from 'three'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { InteractionManager } from '../src/interactions/InteractionManager.js'
import { createBasement } from '../src/world/basement/BasementEnvironment.js'
import { spawn, bounds, boxColors } from '../src/world/basement/Layout.js'
import { disposeTree } from '../src/utils/dispose.js'

async function setup(t) {
  const scene = new Scene()
  const physics = new PhysicsManager()
  await physics.init()
  const player = new PlayerController(physics.world, spawn, { values: { sensitivity: 50 } })
  const ray = new InteractionManager(scene, player.camera)
  const seen = []
  const room = createBasement(scene, physics.world, ray, item => seen.push(item))
  physics.step()
  const targets = new Map([...ray.targets.values()].map(target => [target.id.slice(9), target]))
  function walk(code, steps, crouch = false) {
    const keys = new Set([code, 'ShiftLeft'])
    if (crouch) keys.add('KeyC')
    for (let i = 0; i < steps; i++) {
      player.fixedUpdate(1 / 60, keys)
      physics.step()
    }
    player.update(1 / 60)
  }
  t.after(() => {
    player.physics.dispose()
    physics.dispose()
    disposeTree(scene)
    assert.equal(physics.world, null)
  })
  return { room, targets, ray, seen, player, walk }
}

test('every visible station target is reachable from a collision-free child eye position', async t => {
  const { player, targets, ray } = await setup(t)
  const required = {
    electrical: 'panel fuse.red fuse.blue fuse.yellow diagram uvLamp cap dock switch tray batteries',
    music: 'radio radio.tuningDial note.fragment1 note.fragment2 note.fragment3',
    toys: 'block1 block2 block3 block4 blockSlots sequenceNote hiddenCompartment windingKey musicBox blankPaper',
    storage: 'cabinet padlock countingNote mirror reversedClue',
    center: 'rug sequenceNote',
    exit: 'door keypad display statusLights',
  }
  const ids = Object.entries(required).flatMap(([zone, names]) => names.split(' ').map(name => zone + '.' + name))
  assert.deepEqual([...targets.keys()].sort(), ids.sort())
  const hidden = ['center.sequenceNote', 'toys.windingKey', 'storage.mirror', 'storage.reversedClue']
  const missed = []
  for (const [id, target] of targets) {
    assert.equal(target.enabled, !hidden.includes(id), id)
    const center = new Box3().setFromObject(target.root).getCenter(new Vector3())
    // Aim at the exposed panel instead of the fuse, padlock or antenna at its center.
    if (id === 'electrical.panel') center.y += 0.29
    if (id === 'storage.cabinet') center.x += 0.44
    if (id === 'music.radio') center.set(1.51, 1.048, -2.44)
    if (id === 'storage.box.1') center.x = -2.94
    if (id === 'storage.box.5') center.x = 2.94
    const side = id.includes('box.')
    const x = side ? Math.sign(center.x) * 2.12 : center.x
    const z = side ? center.z : id.startsWith('center') ? 0.63 : Math.sign(center.z) * 1.52
    assert.ok(player.physics.restore({ x, y: 0.01, z }, false, bounds), id)
    player.camera.position.set(x, 1.16, z)
    player.camera.lookAt(center)
    if (!target.enabled) assert.notEqual(ray.find(), target, id)
    else if (ray.find() !== target) {
      let reachable=false
      for(const dx of [-.38,0,.38])for(const dy of [.71,1.16])for(const dz of [1.32,1.66,1.92]){
        player.camera.position.set(x+dx,dy,Math.sign(center.z)*dz)
        player.camera.lookAt(center)
        if(ray.find()===target)reachable=true
      }
      if(!reachable)missed.push([id,ray.find()?.id])
    }
  }
  assert.deepEqual(missed, [])
})

test('cross the rug, inspect the exit and sprint against the locked door', async t => {
  const { player, room, seen, ray, walk } = await setup(t)
  const feet = player.physics.feet
  walk('KeyS', 19)
  player.camera.lookAt(0, 1.16, 3)
  assert.ok(ray.perform('use'))
  assert.match(seen[0].description, /locked/)
  walk('KeyS', 70)
  assert.equal(room.door.angle, 0)
  assert.ok(feet.z > 2.7 && feet.z < 2.81)
  walk('KeyW', 130)
  assert.ok(feet.z < -2.47 && feet.z > -2.63)
  assert.ok(player.physics.grounded)
})

test('crouch and walk to both benches, shelf and cabinet, staying clear of furniture', async t => {
  const { player, walk } = await setup(t)
  for (const side of [-1, 1]) {
    player.stop()
    player.yaw = player.pitch = 0
    assert.ok(player.physics.restore({ x: side * 2, y: 0.01, z: 0 }, false, bounds))
    walk('KeyW', 150, true)
    assert.ok(player.physics.crouching)
    assert.ok(player.physics.feet.z < -1.9 && player.physics.feet.z > -2.02, JSON.stringify(player.physics.feet))
    walk('KeyS', 105)
    assert.ok(!player.physics.crouching)
    assert.ok(player.physics.feet.z > 1.9 && player.physics.feet.z < 2.17, JSON.stringify(player.physics.feet))
    assert.ok(player.physics.grounded)
    const start = player.physics.feet.clone()
    walk(null, 30)
    for (let i = 0; i < 80; i++) player.look(125, i % 2 ? 80 : -80)
    assert.ok(start.distanceTo(player.physics.feet) < 0.01)
  }
})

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
    electrical: 'panel fuse.red fuse.blue fuse.yellow diagram switch tray',
    music: 'radio radio.tuningDial note.fragment1 note.fragment2 note.fragment3',
    toys: 'block1 block2 block3 block4 blockSlots sequenceNote hiddenCompartment windingKey musicBox blankPaper',
    storage: 'cabinet padlock countingNote mirror reversedClue',
    center: 'rug sequenceNote',
    water: 'valve0 valve1',
    exit: 'door keypad display statusLights',
  }
  const ids = Object.entries(required).flatMap(([zone, names]) => names.split(' ').map(name => zone + '.' + name))
  assert.deepEqual([...targets.keys()].sort(), ids.sort())
  const hidden = ['water.valve0','water.valve1','center.sequenceNote', 'toys.windingKey', 'storage.mirror', 'storage.reversedClue']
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
    const side = id.includes('box.') || id.startsWith('water.')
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

test('basement meshes retain finite render attributes and valid triangle indices after batching', async t => {
  const { ray } = await setup(t)
  const checked = new Set()
  ray.scene.traverse(part => {
    if (!part.isMesh || checked.has(part.geometry)) return
    const { attributes, index } = part.geometry
    checked.add(part.geometry)
    for (const name of ['position','normal','uv']) {
      const attribute = attributes[name]
      assert.equal(attribute.count,attributes.position.count,name)
      assert.ok(attribute.array.every(Number.isFinite),name)
    }
    assert.equal((index ?? attributes.position).count % 3,0)
    if (index) assert.ok(index.array.every(i=>i<attributes.position.count))
  })
  assert.ok(checked.size > 0)
})

test('weathering stays on utility surfaces and leaves protected finishes clean', async t => {
  const { room, ray, targets } = await setup(t)
  const { kit } = room
  const timber = kit.worn(kit.oak,'timber')
  assert.notEqual(timber,kit.oak)
  assert.equal(kit.worn(kit.oak,'timber'),timber)
  assert.ok(timber.roughness > kit.oak.roughness)
  const radio = targets.get('music.radio').root
  for (const root of [radio.parent,targets.get('toys.musicBox').root,
    ...['red','blue','yellow'].map(color=>targets.get('electrical.fuse.'+color).root)]) {
    root.traverse(part=>{
      if (part.isMesh) assert.ok(!part.material.name.startsWith('worn.'),part.name)
    })
  }
  const surfaces = new Set()
  ray.scene.traverse(part=>{
    if (!part.isMesh || !['walls','floor','ceiling'].includes(part.material.name)) return
    surfaces.add(part.material.name)
    const {position,uv1} = part.geometry.attributes
    assert.equal(position.count,uv1.count)
    assert.ok(uv1.array.every(n=>n>=0 && n<=1))
  })
  assert.equal(surfaces.size,3)
})

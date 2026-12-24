import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3, Group, Mesh, BoxGeometry } from 'three'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { InteractionManager } from '../src/interactions/InteractionManager.js'
import { Inventory } from '../src/inventory/Inventory.js'
import { createTestingRoom } from '../src/world/environments/PlayerTestingRoom.js'
import { disposeTree } from '../src/utils/dispose.js'

const dt = 1 / 60
const near = (value, expected, tolerance = 0.02) =>
  assert.ok(Math.abs(value - expected) < tolerance, value + ' should be close to ' + expected)

async function setup(t, x = 0, z = 3.6, y = 0) {
  const physics = new PhysicsManager()
  await physics.init()
  const scene = new Scene()
  const settings = { values: { sensitivity: 50, invert: false, reduced: false } }
  const player = new PlayerController(physics.world, { x, y, z }, settings)
  const ray = new InteractionManager(scene, player.camera)
  const inventory = new Inventory()
  const inspected = []
  const room = createTestingRoom(scene, physics.world, ray, {
    inspect: item => inspected.push(item), collect: item => inventory.add(item),
  })
  physics.step()
  t.after(() => {
    player.physics.dispose()
    physics.dispose()
    disposeTree(scene)
  })

  function step(frames, ...codes) {
    const keys = new Set(codes)
    for (let i = 0; i < frames; i++) {
      player.fixedUpdate(dt, keys)
      room.door.step(dt, player.physics.collider)
      physics.step()
      player.update(dt)
    }
  }
  return { player, feet: player.physics.feet, step, settings, scene, ray, inventory, inspected, door: room.door }
}

test('cardinal, diagonal and yaw-relative movement respect speed limits', async t => {
  const { player, feet, step } = await setup(t)
  step(4)
  assert.equal(player.motion.floor, 'rug')
  for (const [code, axis, sign] of [['KeyW','z',-1], ['KeyS','z',1], ['KeyA','x',-1], ['KeyD','x',1]]) {
    const start = feet.clone()
    step(16, code)
    near(player.motion.speed, 2.5)
    assert.ok((feet[axis] - start[axis]) * sign > 0.4)
    step(10)
  }
  step(15, 'KeyW', 'KeyD')
  near(player.motion.speed, 2.5)
  step(10)
  const start = feet.x
  player.look(Math.PI / 0.004, 0)
  step(16, 'KeyW')
  assert.ok(feet.x - start > 0.4)
  assert.ok(player.motion.stepCount > 0)
})

test('camera sensitivity, pitch limits, sprint FOV and reduced motion', async t => {
  const { player, settings, step } = await setup(t)
  settings.values.sensitivity = 75
  settings.values.invert = true
  player.look(100, 50)
  near(player.yaw, -0.3)
  near(player.pitch, 0.15)
  player.look(-100, 10000)
  near(player.pitch, Math.PI * 85 / 180)
  step(30, 'KeyW', 'ShiftLeft')
  near(player.motion.speed, 4.2)
  near(player.camera.fov, 80, 0.1)
  settings.values.reduced = true
  step(1, 'KeyW', 'ShiftLeft')
  assert.equal(player.camera.fov, 75)
  near(player.camera.position.y - player.physics.feet.y, 1.15)
  step(15, 'KeyC', 'ShiftLeft', 'KeyW')
  near(player.motion.speed, 1.2)
  assert.equal(player.motion.sprinting, false)
  near(player.camera.position.y - player.physics.feet.y, 0.70)
})

test('standing blocked at passage, capsule shrinks, stays low until clear', async t => {
  const { player, feet, step } = await setup(t, 3.4, 1)
  step(80, 'KeyW')
  assert.ok(feet.z > -0.4)
  const footY = feet.y
  step(65, 'KeyC', 'KeyW')
  near(feet.y, footY)
  assert.ok(feet.z < -1)
  step(20)
  assert.ok(player.physics.crouching)
  near(player.physics.collider.halfHeight(), 0.20)
  step(110, 'KeyW')
  assert.ok(!player.physics.crouching)
  near(player.physics.collider.halfHeight(), 0.425)
  assert.ok(feet.z < -2.6 && feet.z > -4.81)
})

test('gravity, stairs, landing guard, descent and wall sliding', async t => {
  const { player, feet, step } = await setup(t, -4.5, 4.2, 0.55)
  step(5)
  assert.ok(!player.motion.grounded && feet.y < 0.55)
  step(40)
  near(feet.y, 0.01)
  assert.equal(player.motion.grounded, true)
  step(105, 'KeyW')
  near(feet.y, 0.91)
  step(45, 'KeyD')
  assert.ok(feet.x < -3.82)
  step(140, 'KeyS')
  near(feet.y, 0.01)
  near(feet.z, 4.79)
  const start = feet.x
  step(30, 'KeyS', 'KeyD')
  assert.ok(feet.x > start + 0.4)
  near(feet.z, 4.79)
})

test('closed door blocks sprint, open door allows passage and obstruction stops closing', async t => {
  const { door, feet, step, ray } = await setup(t)
  assert.equal(ray.find(), null)
  step(80, 'KeyW', 'ShiftLeft')
  near(feet.z, -0.35)
  assert.equal(ray.find().id, 'studio-door')
  ray.perform('use')
  assert.equal(ray.perform('use'), false)
  step(60)
  near(door.angle, Math.PI / 2)
  near(door.collider.translation().x, -0.70)
  step(12, 'KeyW')
  step(10)
  assert.ok(feet.z < -0.6)
  door.target.use()
  step(60)
  assert.ok(door.angle > 0)
  step(60, 'KeyS')
  step(40)
  near(door.angle, 0)
})

test('table collision, inspection and one-time pickup', async t => {
  const { player, feet, step, ray, inventory, inspected } = await setup(t, 1.6, 3)
  step(60, 'KeyW')
  near(feet.z, 2.15)
  player.camera.lookAt(1.41, 0.82, 1.62)
  assert.equal(ray.perform('inspect'), true)
  assert.match(inspected[0].name, /Testing Room/)
  player.camera.lookAt(2.22, 0.84, 1.59)
  assert.equal(ray.perform('use'), true)
  assert.equal(ray.perform('use'), false)
  assert.equal(inventory.slots.length, 4)
  assert.equal(inventory.slots[0].id, 'demo-tape')
  assert.equal(inventory.add(inventory.slots[0]), false)
})

test('nearest mesh occludes nested targets and reach is limited to two meters', async t => {
  const { scene, ray, player } = await setup(t)
  const root = new Group()
  const box = () => new Mesh(new BoxGeometry(0.1, 0.1, 0.1))
  root.add(box())
  root.position.copy(player.camera.position)
  root.position.z -= 2.1
  scene.add(root)
  const target = ray.register(root, { id: 'nested', type: 'test', name: 'Test' })
  scene.updateMatrixWorld()
  assert.equal(ray.find(), null)
  root.position.z += 0.2
  scene.updateMatrixWorld()
  assert.equal(ray.find(), target)
  const blocker = box()
  blocker.position.copy(root.position).add(new Vector3(0, 0, 0.5))
  scene.add(blocker)
  scene.updateMatrixWorld()
  assert.equal(ray.find(), null)
  blocker.visible = false
  assert.equal(ray.find(), target)
  target.enabled = false
  assert.equal(ray.find(), null)
})

test('mouse look leaves a settled capsule stationary, including non-finite events', async t => {
  const { player, feet, step, settings } = await setup(t)
  step(10)
  const start = feet.clone()
  const collider = player.physics.collider
  const center = collider.translation()
  for (let i = 0; i < 1800; i++) {
    settings.values.reduced = i < 900
    player.look(Math.sin(i) * 90, Math.cos(i) * 27)
    step(1)
    assert.equal(player.camera.rotation.z, 0)
    assert.equal(feet.x, start.x)
    assert.equal(feet.z, start.z)
    assert.equal(player.camera.position.x, start.x)
    assert.equal(player.camera.position.z, start.z)
  }
  assert.equal(player.physics.collider, collider)
  assert.deepEqual(collider.translation(), center)
  const { yaw, pitch } = player
  player.look(NaN, 4)
  player.look(12, Infinity)
  assert.equal(player.pitch, pitch)
  assert.equal(player.yaw, yaw)
  player.look(1800, 0)
  near(player.yaw, yaw - 3.6)
})

test('interpolation renders between fixed samples without writing back into physics', async t => {
  for (const rate of [30, 60, 130, 240]) {
    const { player, feet, step } = await setup(t)
    let remainder = 0
    let previousZ = feet.z
    for (let frame = 0; frame < rate; frame++) {
      remainder += 60
      while (remainder >= rate) {
        step(1, 'ShiftLeft', 'KeyW')
        remainder -= rate
      }
      const current = feet.clone()
      player.update(1 / rate, remainder / rate)
      const z = player.camera.position.z
      assert.ok(Math.abs(previousZ - z) <= 4.21 / rate)
      near(z, player.previousFeet.z + (feet.z - player.previousFeet.z) * remainder / rate, 1e-8)
      assert.deepEqual(feet, current)
      previousZ = z
    }
    player.stop()
    player.update(0, 0)
    assert.equal(player.camera.position.z, feet.z)
  }
})

test('both jambs and header fill a separate opening and the moving door clears the jambs', async t => {
  const { scene, door, step } = await setup(t)
  const sizes = scene.children.filter(m => m.geometry?.parameters?.depth === 0.26)
  assert.equal(sizes.length, 3)
  for (const frame of sizes) {
    assert.ok(frame.castShadow && frame.receiveShadow)
    const bounds = new Box3().setFromObject(frame)
    for (const other of scene.children) {
      if (other === frame || !other.isMesh || other.position.z !== -0.6) continue
      const overlap = bounds.clone().intersect(new Box3().setFromObject(other)).getSize(new Vector3())
      assert.ok(Math.min(overlap.x, overlap.y, overlap.z) < 1e-6)
    }
  }
  for (let cycle = 0; cycle < 6; cycle++) {
    door.target.use()
    for (let i = 0; i < 45; i++) {
      step(1)
      const leaf = new Box3().setFromObject(door.pivot.children[0].children[0])
      assert.ok(leaf.min.x > -0.75 && leaf.max.x < 0.75)
      const center = leaf.getCenter(new Vector3())
      near(center.x, door.collider.translation().x, 1e-5)
      near(center.z, door.collider.translation().z, 1e-5)
    }
    near(door.angle, cycle % 2 ? 0 : Math.PI / 2)
  }
})

test('stamina duration, regen delay and exhaustion threshold are frame independent', async ()=>{
  const { Stamina } = await import('../src/player/Stamina.js')
  for (const hz of [30,60,144]) {
    const pool = new Stamina()
    for (let i=0;i<hz*8;i++) pool.update(1/hz,true)
    assert.deepEqual(pool.snapshot(),{value:0,delay:1,exhausted:true})
    pool.update(1,false)
    assert.equal(pool.value,0)
    pool.update(1.19,false)
    assert.equal(pool.exhausted,true)
    pool.update(.01,false)
    assert.equal(pool.exhausted,false)
    near(pool.value,20)
    pool.update(4.8,false)
    assert.equal(pool.value,100)
  }
})

test('wall collision, stationary shift and crouching cannot drain stamina',async t=>{
  const {player,step}=await setup(t,3.4,1)
  step(40,'ShiftLeft')
  assert.equal(player.stamina.value,100)
  step(70,'ShiftLeft','KeyW')
  const before=player.stamina.value, count=player.motion.stepCount
  assert.ok(before<100)
  step(50,'ShiftLeft','KeyW')
  assert.ok(player.stamina.value>=before)
  assert.equal(player.motion.stepCount,count)
  step(10,'KeyS','ShiftLeft','KeyC')
  assert.ok(!player.motion.sprinting && player.stamina.value>=before)
})

test('water resistance interpolates with depth and scales with stance',async()=>{
  const {waterSpeed}=await import('../src/player/PlayerController.js')
  for (const height of [0.8,1.3]) {
    for(const [ratio,speed] of [[-1,1],[0,1],[0.08,0.9],[0.19,0.8],[0.3,0.7],[0.55,0.45],[0.75,0.25],[2,0.25]]) {
      assert.ok(Math.abs(waterSpeed(height*ratio,height)-speed)<1e-8)
    }
  }
})

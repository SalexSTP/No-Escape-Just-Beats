import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FogExp2, Scene, Vector3 } from 'three'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { InteractionManager } from '../src/interactions/InteractionManager.js'
import { createBasement } from '../src/world/basement/BasementEnvironment.js'
import { connectResidence } from '../src/world/house/Residence.js'
import { stages } from '../src/world/house/PrepareResidence.js'
import { origin, worldBounds } from '../src/world/house/Layout.js'
import { initialState } from '../src/puzzles/Generation.js'
import { disposeTree } from '../src/utils/dispose.js'

async function setup(t) {
  const scene = new Scene(), physics = new PhysicsManager()
  await physics.init()
  const player = new PlayerController(physics.world,{x:0,y:0,z:0.38},{values:{reduced:true}})
  const interactions = new InteractionManager(scene,player.camera)
  const room = createBasement(scene,physics.world,interactions,undefined,initialState().config)
  const residence = connectResidence({scene,physics,interactions,room})
  scene.updateMatrixWorld(true)
  physics.step()
  t.after(() => { player.physics.dispose(); physics.dispose(); disposeTree(scene) })
  const { feet, collider } = player.physics
  return { scene, physics, player, room, residence, feet, collider,
    start(x,z,y = 0,low = false) {
      player.stop()
      assert.ok(player.physics.restore({x,y:y+0.01,z},low,worldBounds),[x,y,z].join())
      physics.step()
    },
    // Walk along a world direction for a number of fixed steps.
    push(dx,dz,mode,frames = 70) {
      player.yaw = Math.atan2(-dx,-dz)
      const keys = new Set(['KeyW',mode])
      for (let i=0;i<frames;i++) { player.fixedUpdate(1/60,keys); physics.step() }
    },
  }
}

test('every relative import in the game resolves to a file',() => {
  const root = fileURLToPath(new URL('../src/',import.meta.url))
  for (const file of readdirSync(root,{recursive:true}).filter(name => name.endsWith('.js'))) {
    const path = join(root,file)
    for (const [,target] of readFileSync(path,'utf8').matchAll(/from '(\.[^']+)'/g)) {
      assert.ok(existsSync(join(dirname(path),target)),file+' → '+target)
    }
  }
})

test('every hinged door is solid closed, ajar and open at each gait',async t => {
  const { room, residence, physics, player, push, feet } = await setup(t)
  const { house } = residence
  assert.equal(house.leaves.length,11)
  for (const door of [room.door,...house.leaves]) {
    const swing = door === house.front ? [0,0.5] : [0,0.4,0.8,1.2,Math.PI/2]
    for (const angle of swing) {
      door.applyAngle(angle)
      physics.step()
      // The collider is centered on the drawn leaf, whatever the angle.
      const middle = door.pivot.localToWorld(new Vector3(door.offset.x/door.pivot.scale.x,door.offset.y,door.offset.z))
      assert.ok(middle.distanceTo(new Vector3().copy(door.collider.translation())) < 0.001,door.target.id+angle)
      const normal = new Vector3(0,0,1).applyQuaternion(door.collider.rotation())
      const floor = door.hinge.y < 1 ? 0 : door.hinge.y < 4 ? origin.y : origin.y+2.85
      let tested = 0
      for (const side of [-1,1]) for (const mode of ['','ShiftLeft','KeyC']) {
        const spot = middle.clone().addScaledVector(normal,side*0.3)
        // Skip the side taken by a frame, wall or the unbuilt exterior.
        player.stop()
        if (!player.physics.restore({x:spot.x,y:floor+0.01,z:spot.z},false,worldBounds)) continue
        physics.step()
        push(-side*normal.x,-side*normal.z,mode,25)
        const depth = feet.clone().sub(middle).setY(0).dot(normal)*side
        const along = Math.abs(feet.clone().sub(middle).setY(0).dot(new Vector3(-normal.z,0,normal.x)))
        if (along < door.offset.x) assert.ok(depth > 0.2,door.target.id+' '+angle+' '+mode+' '+depth)
        tested++
      }
      assert.ok(tested || door !== room.door,door.target.id)
      if (!angle) assert.ok(tested >= 3,door.target.id)
    }
    door.applyAngle(0)
  }
})

test('a blocked door waits without pushing and can be sent back',async t => {
  const { residence, start, physics, feet, collider } = await setup(t)
  const door = residence.house.doors.get('utility')
  const run = (n,...others) => { for (let i=0;i<n;i++) { door.step(1/60,collider,...others); physics.step() } }
  door.target.use()
  run(60)
  assert.equal(door.angle,Math.PI/2)
  start(origin.x+1.4,origin.z+1.85,origin.y)
  const before = feet.clone()
  door.target.use()
  assert.equal(door.target.enabled,false)
  run(90)
  assert.ok(door.angle > 0.2 && door.blocked && door.target.enabled)
  assert.equal(door.target.prompt,'Open door')
  assert.deepEqual(feet,before)
  door.target.use()
  run(90)
  assert.equal(door.angle,Math.PI/2)
  assert.equal(door.target.prompt,'Close door')
  // Another character blocks the same leaf.
  start(origin.x-1,origin.z+1.85,origin.y)
  door.target.use()
  run(5,{ intersectsShape:() => true })
  assert.equal(door.angle,Math.PI/2)
  run(60)
  assert.equal(door.angle,0)
})

test('wardrobe leaves block, wait for the player and follow the drawn hinge',async t => {
  const { room, physics, start, push, feet, collider } = await setup(t)
  const { turn, leaves } = room.wardrobe
  for (const mode of ['','ShiftLeft','KeyC']) {
    start(1.72,1.5)
    push(0,1,mode)
    assert.ok(feet.z > 1.9 && feet.z < 2.02,mode+feet.z)
  }
  start(1.72,1.72)
  let t1 = 0
  while (t1 < 1 && turn(Math.min(1,t1+0.03),[collider])) t1 = Math.min(1,t1+0.03)
  assert.ok(t1 > 0 && t1 < 0.6,'ajar at '+t1)
  start(2.11,0.9)
  assert.ok(turn(1,[collider]))
  physics.step()
  for (const [i,{hinge,collider:body}] of leaves.entries()) {
    hinge.updateMatrixWorld()
    const drawn = hinge.localToWorld(new Vector3(i ? -0.389 : 0.389,1.073,-0.0185))
    assert.ok(drawn.distanceTo(new Vector3().copy(body.translation())) < 0.001)
  }
  // Between the leaves the player reaches the shelves but cannot leave sideways.
  for (const mode of ['','ShiftLeft','KeyC']) for (const dx of [-1,1]) {
    start(2.11,1.8)
    push(dx,0,mode)
    assert.ok(Math.abs(feet.x-2.11) < 0.62,mode+feet.x)
  }
  start(2.11,1.5)
  push(0,1,'')
  assert.ok(feet.z > 1.9 && feet.z < 2.1)
})

test('light sets match the ones prepared while loading, on every route',async t => {
  const { scene, room, residence } = await setup(t)
  scene.fog = new FogExp2(0,0)
  const signature = () => {
    const seen = {}
    scene.traverseVisible(part => {
      if (part.isLight) seen[part.type+(part.castShadow ? '*' : '')] = (seen[part.type+(part.castShadow ? '*' : '')] ?? 0)+1
    })
    return JSON.stringify(Object.entries(seen).sort())
  }
  const prepared = new Set()
  for (const { at:[x,y,z], open, power } of stages) {
    room.setPower(power)
    residence.update({x,y,z},open)
    prepared.add(signature())
  }
  assert.ok(prepared.size <= stages.length)
  room.door.restore({angle:Math.PI/2,targetAngle:Math.PI/2})
  const route = [[0,0,0],[0,0,4.25],[3.6,0,4.25],[3.7,0,4.25],[7.2,1.51,4.25],[7.2,1.51,5.63],[3.8,3.01,5.63],
    [-4.2,3.01,4.57],[-4.2,3.01,-0.5],[-4.9,4.4,-3],[-3.5,5.86,0.6],[-4.2,5.86,8.39]]
  for (const path of [route,[...route].reverse()]) for (let i=1;i<path.length;i++) for (let n=0;n<=40;n++) {
    const [x,y,z] = path[i].map((v,j) => path[i-1][j]+(v-path[i-1][j])*n/40)
    residence.update({x,y,z})
    assert.ok(prepared.has(signature()),JSON.stringify([x,y,z])+signature())
  }
})

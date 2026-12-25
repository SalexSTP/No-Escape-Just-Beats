import { connectResidence } from '../src/world/house/Residence.js'
import { ChapterClock } from '../src/systems/ChapterClock.js'
import { PuzzleManager } from '../src/puzzles/PuzzleManager.js'
import { PuzzleWorld } from '../src/world/basement/PuzzleWorld.js'
import { initialState, items, countBoxes, accessCode } from '../src/puzzles/Generation.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { SaveManager, saveKey, chapterKey, newRun, snapshot, validSave } from '../src/systems/SaveManager.js'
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
  const session = { physics, scene, puzzles, run: saved ?? newRun('girl'), player, inventory, room, interactions }
  session.clock = new ChapterClock(saved?.clock)
  puzzles.addEventListener('flood-threshold',()=>session.clock.flood())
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
  assert.equal(data.version,9)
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
  for (const bad of [{ version: 10 }, { environment: 'unknown' }, { state: 'completed' },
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
  assert.deepEqual(new SaveManager(() => memory).completedOrder(),newer.puzzles.config.order)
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
  const mechanisms = [
    'electrical.panel','electrical.fuse.red','electrical.fuse.blue','electrical.fuse.yellow',
    'music.note.fragment1','music.note.fragment2','music.note.fragment3','music.radio','music.radio.tuningDial',
    'toys.blockSlots','toys.block1','toys.block2','toys.block3','toys.block4','toys.musicBox','toys.socket',
    'storage.padlock','storage.mirror','center.rug','exit.keypad','exit.display','exit.statusLights',
  ]
  for (const id of mechanisms) assert.equal(world.targets.get(id).enabled,!/^music.radio|^exit|^storage.mirror/.test(id),id)
  const checkCompleted = session => {
    assert.deepEqual(lenses(session),[0x62ff91,0x62ff91,0x62ff91])
    assert.equal(session.room.key.visible,true)
    const w = session.world
    for (const id of mechanisms) assert.equal(w.targets.get(id).enabled,false,id)
    for (const id of ['electrical.diagram','electrical.switch','electrical.tray','toys.sequenceNote',
      'storage.countingNote','center.sequenceNote','exit.door']) assert.ok(w.targets.get(id).enabled,id)
    const views = []
    session.openDevice = (id,root) => views.push([id,root])
    for (const surface of [w.sheet,w.fm,w.star,w.reflection]) session.interactions.targets.get(surface).use()
    assert.deepEqual(views, [w.sheet,w.root('music.radio'),w.root('toys.musicBox'),w.root('storage.mirror')].map(root=>[0,root]))
  }
  const wires = []
  world.root('electrical.panel').traverse(part => {
    if (part.geometry?.type === 'TubeGeometry') wires.push(part.material)
  })
  assert.equal(wires.length,6)
  assert.ok(wires.every(material=>material === room.kit.black))
  const aimFuse = session => {
    const camera = session.player.camera
    const center = session.world.root('electrical.fuse.red').getWorldPosition(camera.position.clone())
    camera.position.copy(center).z += 0.6
    camera.lookAt(center)
    return session.interactions.find()?.id
  }
  assert.equal(aimFuse(first),'basement.electrical.fuse.red')
  for (let id = 1; id <= 10; id++) {
    assert.ok(p.open(id))
    if (id === 1 || id === 5) {
      const row = id === 1 ? 'fuses' : 'toys'
      c[row].forEach((value, i) => p.swap(i, s[row].indexOf(value)))
    }
    if (id === 2) {
      p.collect('paper')
      p.equip(items.paper.id)
      p.consume('paper','placed')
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
    assert.equal(p.open(id),false)
    if (id === 1) assert.equal(aimFuse(first),undefined)
    if ([5,6,7,9,10].includes(id)) world.pose(id,1)
    if (id === 5) assert.ok(world.targets.get('toys.windingKey').enabled)
    if (id === 7) assert.ok(world.targets.get('storage.mirror').enabled)
  }
  checkCompleted(first)
  room.door.open()
  for (let i = 0; i < 60; i++) room.door.step(1 / 60, first.player.physics.collider)
  const memory = storage()
  const saves = new SaveManager(() => memory)
  saves.read()
  assert.ok(saves.write(snapshot(first)))
  const restored = await setup(t, saves.read().run)
  assert.deepEqual(restored.puzzles.state, s)
  assert.ok(restored.puzzles.state.inserted)
  const view = restored.world
  assert.equal(view.emitter.visible, true)
  assert.equal(view.ink.visible, true)
  assert.equal(view.sheet.visible, true)
  assert.equal(view.key.visible, false)
  assert.equal(view.insertedKey.visible, true)
  assert.ok(view.root('toys.musicBox').getObjectByName('lid').rotation.x < -1)
  checkCompleted(restored)
  const note = view.orderText
  const order = [...c.order]
  restored.openDevice = (id,root) => {
    assert.equal(id,0)
    assert.equal(root,view.root('center.sequenceNote'))
  }
  for (let i=0;i<3;i++) view.targets.get('center.sequenceNote').use()
  assert.equal(view.orderText,note)
  assert.deepEqual(restored.puzzles.state.config.order,order)
  assert.equal(aimFuse(restored),undefined)
  assert.equal(view.targets.get('center.sequenceNote').enabled, true)
  assert.equal(restored.room.door.locked, false)
  assert.equal(restored.room.door.angle, Math.PI / 2)
  restored.clock.resume()
  const escape=restored.clock.escape()
  restored.residence=connectResidence(restored)
  restored.escape=escape
  assert.ok(saves.finish(snapshot(restored),escape))
  const transition=JSON.parse(memory.getItem(chapterKey))
  assert.equal(transition.next,'house')
  assert.equal(transition.basementComplete,true)
  assert.equal(transition.grace,escape.grace)
  assert.deepEqual(transition.puzzles,s)

  assert.equal(saves.read().run.layout,3)
  const checkpoint=saves.read().run
  assert.equal(checkpoint.floor,0)
  assert.deepEqual(checkpoint.escape,escape)
  const bedroom={angle:0.61,targetAngle:Math.PI/2}
  restored.player.physics.feet.set(-4.2,5.86,4.12)
  restored.residence.house.doors.get('bedroom').restore(bedroom)
  assert.ok(saves.write(snapshot(restored)))
  const upstairs=new SaveManager(()=>memory).read().run
  assert.equal(upstairs.floor,2)
  assert.deepEqual(upstairs.player.position,{x:-4.2,y:5.86,z:4.12})
  assert.deepEqual(upstairs.puzzles,s)
  assert.deepEqual(upstairs.escape,escape)
  assert.deepEqual(upstairs.doors.bedroom,bedroom)
  assert.deepEqual(upstairs.doors.service,{angle:0,targetAngle:0})
  const previousDoors={...upstairs.doors}
  delete previousDoors.service
  for(const [x,y,angle] of [[3.71,3.01,Math.PI/2],[4.12,2.83222,0]]){
    const player={...upstairs.player,position:{x,y,z:5.63}}
    memory.setItem(saveKey,JSON.stringify({...upstairs,doors:previousDoors,floor:x>4?0:1,player}))
    const migrated=new SaveManager(()=>memory).read().run
    assert.equal(migrated.doors.service.angle,angle)
    assert.equal(migrated.floor,1)
    assert.ok(Math.abs(migrated.player.position.y-3.01)<0.001)
  }
  const older={...upstairs,layout:2,player:{...upstairs.player,position:{x:0,y:2.86,z:1.4}}}
  memory.setItem(saveKey,JSON.stringify(older))
  const translated=new SaveManager(()=>memory).read().run
  assert.deepEqual(translated.player.position,{x:-4.2,y:3+2.86,z:4.12})
  assert.deepEqual(translated.doors.bedroom,bedroom)
  for(const floor of [1,2]){
    const previous={...upstairs,layout:undefined,floor,doors:{...upstairs.doors,storage:bedroom}}
    memory.setItem(saveKey,JSON.stringify(previous))
    const migrated=new SaveManager(()=>memory).read().run
    assert.deepEqual(migrated.escape,escape)
    assert.equal(migrated.floor,floor)
    assert.equal(migrated.player.position.x,floor===1?7.18-4.2:-4.2)
    assert.equal(migrated.doors.storage,undefined)
    assert.equal(migrated.doors.bedroom.angle,0)
  }
  assert.equal(validSave({...upstairs,floor:1}),false)
  assert.equal(validSave({...upstairs,escape:{...escape,grace:0}}),false)
  assert.equal(validSave({...upstairs,doors:{...upstairs.doors,bedroom:{...bedroom,angle:4}}}),false)
})

test('Fixed lamp requires mains power and manually placed paper', async t => {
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
  assert.equal(first.room.key.visible,false)
  assert.ok(!w.targets.has('electrical.cap') && !w.targets.has('electrical.batteries'))
  use('switch')
  assert.equal(p.state.power,false)
  p.open(1)
  p.state.config.fuses.forEach((v,i) => p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  assert.ok(first.room.key.visible && !p.state.power)
  use('switch')
  update()
  assert.ok(w.light.intensity > 0 && !p.solved(2))
  p.collect('paper')
  use('tray')
  assert.ok(!p.state.placed)
  p.equip(items.paper.id)
  update()
  use('tray')
  update()
  assert.ok(p.solved(2) && w.ink.visible)
  assert.ok(!first.held.model)
  const saved = snapshot(first)
  assert.ok(validSave(saved))
  first.held.dispose()
  const next = await setup(t,saved)
  assert.ok(next.world.ink.visible && next.world.light.intensity > 0)
  next.world.targets.get('electrical.switch').use()
  assert.equal(next.world.light.intensity,0)
  assert.ok(!next.world.ink.visible && next.puzzles.solved(2))
})

function lenses(session) {
  const materials = [-1,0,1].map(n => session.scene.getObjectByName('status'+n).material)
  assert.equal(new Set(materials).size,3)
  return materials.map(m => m.emissive.getHex())
}

test('schema 6 caps long runs, keeps shorter deadlines and removes obsolete equipment', async t => {
  const base = snapshot(await setup(t))
  const memory = storage()
  const saves = new SaveManager(()=>memory)
  const id = 'basement.electrical.batteries'
  for (const elapsed of [0,45.123,120,250.765,299.999]) {
    const clock = { started:elapsed>0, elapsed, remaining:300-elapsed, floodRemaining:null }
    const puzzles = {...base.puzzles, equipped:id, installed:false}
    memory.setItem(saveKey,JSON.stringify({...base, version:6, puzzles, clock, inventory:[id]}))
    const {run} = saves.read()
    assert.deepEqual(run.inventory,[])
    assert.equal(run.puzzles.equipped,null)
    assert.ok(!('installed' in run.puzzles))
    assert.deepEqual(run.puzzles.config,base.puzzles.config)
    const timer = new ChapterClock(run.clock)
    assert.equal(timer.elapsed,elapsed)
    assert.equal(timer.remaining,Math.min(180,Math.round(clock.remaining*1000)/1000))
    run.clock = timer.snapshot()
    assert.ok(saves.write(run))
    assert.deepEqual(saves.read().run.clock,run.clock)
  }
})

test('alarm requires fuse power and survives device close and save', async t => {
  const first = await setup(t)
  const p = first.puzzles
  let alarms = 0
  let now=0
  first.clock.now=()=>now
  first.clock.resume()
  const listen = manager => manager.addEventListener('flood-threshold', () => alarms++)
  listen(p)
  assert.equal(p.open(10),false)
  assert.equal(p.open(4),false)
  assert.equal(first.world.fm.visible,false)
  p.open(1)
  p.state.config.fuses.forEach((v,i)=>p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  assert.equal(first.world.fm.visible,true)
  p.open(10)
  const code = accessCode(p.state.config)
  const wrong = code === '1111' ? '2222' : '1111'
  p.submit(code)
  p.submit('123')
  assert.deepEqual(lenses(first),[0,0,0])
  assert.equal(p.state.attempts,0)
  for (let i=1; i<=3; i++) {
    p.submit(wrong)
    assert.equal(p.state.attempts,i)
    assert.deepEqual(lenses(first),[1,2,3].map(n=>n<=i ? 0xff2416 : 0))
    assert.equal(alarms,Number(i===3))
  }
  p.close()
  now=11250
  first.clock.tick()
  const data = snapshot(first)
  assert.ok(validSave(data))
  const next = await setup(t, data)
  assert.deepEqual(lenses(next),lenses(first))
  assert.equal(next.room.key.visible,true)
  assert.equal(next.clock.floodRemaining,18.75)
  assert.equal(next.clock.remaining,168.75)
  const memory=storage()
  memory.setItem(saveKey,JSON.stringify({...data,version:6,clock:{...data.clock,recovery:undefined,remaining:288.75}}))
  const timed = new SaveManager(()=>memory).read().run
  assert.equal(timed.clock.floodRemaining,18.75)
  assert.equal(timed.clock.remaining,180)
  const legacy={...data,version:5}
  delete legacy.clock
  memory.setItem(saveKey,JSON.stringify(legacy))
  const saves=new SaveManager(()=>memory)
  const migrated=saves.read().run
  assert.deepEqual(migrated.clock,{started:false,remaining:180,elapsed:0,floodRemaining:30,recovery:{hits:[0,0],height:0,drainMs:0}})
  assert.deepEqual(migrated.puzzles,data.puzzles)
  assert.ok(saves.finish(migrated,null))
  assert.equal(saves.read().run,undefined)
  assert.equal(memory.getItem(chapterKey),null)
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

test('schema 4 retires portable UV equipment and keeps unrelated puzzle and item progress', async t => {
  const first = await setup(t)
  const p = first.puzzles
  p.open(1)
  p.state.config.fuses.forEach((v,i) => p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  p.collect('paper')
  p.toggle()
  const saved = snapshot(first)
  saved.version = 4
  saved.puzzles.equipped = 'basement.electrical.uvLamp'
  saved.inventory.push(saved.puzzles.equipped)
  const memory = storage()
  memory.setItem(saveKey,JSON.stringify(saved))
  const saves = new SaveManager(()=>memory)
  const {run} = saves.read()
  assert.equal(run.version,9)
  assert.deepEqual(run.inventory,[items.paper.id])
  assert.equal(run.puzzles.equipped,null)
  assert.ok(!run.puzzles.power && !('installed' in run.puzzles))
  assert.deepEqual(run.puzzles.solved,[1])
  assert.deepEqual(run.puzzles.config,saved.puzzles.config)
  assert.ok(saves.write(run))
})

test('row lifts are temporary, swaps commit on landing and the key stays on the cabinet floor', async t => {
  const { PuzzleUI } = await import('../src/ui/PuzzleUI.js')
  const session = await setup(t)
  session.game = { settings: { values: { reduced:false } } }
  const { puzzles:p, world:w } = session
  const ui = Object.assign(Object.create(PuzzleUI.prototype), {session,p})
  assert.deepEqual(w.fuseOrder.map(part=>part.name),p.state.config.fuses.map(color=>'diagram.'+color))
  for (const id of [1,5]) {
    ui.id = id
    p.open(id)
    const row = id === 1 ? p.state.fuses : p.state.toys
    const original = [...row]
    const part = ui.rowPart(0)
    const rest = part.position.clone()
    ui.select(0)
    ui.animateRow(0.2)
    assert.ok(part.position.y > rest.y)
    if (id === 1) assert.ok(part.position.z > rest.z)
    else assert.ok(Math.abs(part.position.y-rest.y-0.073)<1e-6)
    ui.select(null)
    ui.animateRow(0.2)
    assert.ok(part.position.equals(rest))
    ui.place(0,2)
    ui.animateRow(0.17)
    assert.deepEqual(row,original)
    ui.animateRow(0.18)
    assert.equal(row[2],original[0])
    const target = id === 1 ? p.state.config.fuses : p.state.config.toys
    session.game.settings.values.reduced = true
    target.forEach((v,i)=>{ if (row[i] !== v) ui.place(i,row.indexOf(v)) })
    assert.ok(p.solved(id))
    session.game.settings.values.reduced = false
    p.close()
  }
  const cabinet = w.root('toys.hiddenCompartment')
  for (const progress of [0,0.2,0.5,0.95,1]) {
    w.pose(5,progress)
    const pos = cabinet.worldToLocal(w.key.getWorldPosition(cabinet.position.clone()))
    assert.ok(Math.abs(pos.y-0.0372)<1e-6 && Math.abs(pos.z-0.158)<1e-6)
    assert.equal(w.targets.get('toys.windingKey').enabled,progress===1)
  }
  session.scene.updateMatrixWorld(true)
  session.player.camera.position.set(-2.49,1.16,1.73)
  session.player.camera.lookAt(w.key.getWorldPosition(cabinet.position.clone()))
  assert.equal(session.interactions.find()?.id,items.key.id)
})

test('100 generated rooms match physical carton colors, placement, collider counts and lock', async () => {
  const { generate, countBoxes } = await import('../src/puzzles/Generation.js')
  const { boxSlots } = await import('../src/world/basement/Layout.js')
  const { createKit } = await import('../src/world/basement/BuildKit.js')
  const { storage } = await import('../src/world/basement/Storage.js')
  const physics = new PhysicsManager()
  await physics.init()
  let seed = 907, previous
  const totals = new Set()
  const palette = [0xc23427,0x276bb7,0xffbb27]
  try {
    for (let i=0; i<100; i++) {
      const c = generate(()=> (seed = seed*16807%2147483647)/2147483647,undefined,previous)
      const scene = new Scene()
      const ray = new InteractionManager(scene)
      const world = physics.fork()
      try {
        const kit = createKit(world.world,ray)
        storage(scene,kit.group(scene),kit,c.boxes,c.placements)
        const cartons = scene.children.filter(obj=>obj.name.startsWith('carton.'))
        assert.notEqual(cartons.length,previous)
        previous = cartons.length
        totals.add(previous)
        assert.equal(world.world.colliders.len(),3+cartons.length)
        const counts = [0,0,0]
        for (const [j,carton] of cartons.entries()) {
          assert.ok(carton.visible && !ray.targets.has(carton))
          assert.deepEqual(carton.position.toArray(),boxSlots[c.placements[j]])
          const index = palette.indexOf(carton.children[0].material.color.getHex())
          assert.ok(index>=0)
          counts[index]++
          for (const other of cartons.slice(0,j)) {
            const delta = other.position.clone().sub(carton.position)
            assert.ok(Math.abs(delta.x)>=0.486 || Math.abs(delta.z)>=0.47 || Math.abs(delta.y)>=0.39)
          }
        }
        assert.ok(counts.every(n=>n>=1 && n<=4))
        assert.deepEqual(counts,countBoxes(c.boxes))
      } finally {
        disposeTree(scene)
        world.dispose()
      }
    }
    assert.deepEqual([...totals].sort((a,b)=>a-b),[6,7,8,9,10])
  } finally { physics.dispose() }
})

test('shelf blocks walking, sprint and crouch, hinge waits for clearance and blocks passage', async t => {
  const { player, room, physics, world, interactions, scene } = await setup(t)
  const { openTo, doorBody, leaf } = room.keyCabinet
  const body = player.physics
  const start = (x,z,low=false) => {
    player.stop()
    assert.ok(body.restore({x,y:0.01,z},low,bounds))
    physics.step()
  }
  function move(...codes) {
    const keys = new Set(codes)
    for (let i=0;i<110;i++) {
      player.fixedUpdate(1/60,keys)
      physics.step()
    }
  }
  for (const x of [-1.12,-1.96,-2.49,-2.78]) {
    for (const mode of ['ShiftLeft','KeyC','']) {
      start(x,0.6)
      move('KeyS',mode)
      assert.ok(body.feet.z < 2.17 && body.feet.z > 1.99,JSON.stringify(body.feet))
    }
  }
  start(-2.51,2.01)
  assert.equal(openTo(1,body.collider),false)
  assert.equal(leaf.parent.rotation.y,0)
  player.camera.position.set(-2.51,0.71,1.56)
  player.camera.lookAt(world.key.getWorldPosition(player.camera.position.clone()))
  assert.notEqual(interactions.find()?.id,items.key.id)
  start(-1.35,1.86)
  assert.ok(openTo(1,body.collider))
  scene.updateMatrixWorld(true)
  physics.step()
  assert.ok(Math.abs(doorBody.translation().x-leaf.getWorldPosition(player.camera.position.clone()).x)<0.006)
  move('KeyA','ShiftLeft')
  assert.ok(body.feet.x > -2.02 && body.feet.x < -1.88)
})

test('one blank shelf paper is reachable standing and crouched, then requires manual placement', async t => {
  const { player, scene, interactions, puzzles, world } = await setup(t)
  const paper = world.root('toys.blankPaper')
  assert.equal(scene.getObjectsByProperty('name',items.paper.id).length,1)
  for (const low of [false,true]) {
    assert.ok(player.physics.restore({x:-2.17,y:0.01,z:-1.4},low,bounds))
    player.camera.position.set(-2.17,low?0.71:1.16,-1.4)
    player.camera.lookAt(paper.getWorldPosition(player.camera.position.clone()))
    assert.equal(interactions.find()?.id,items.paper.id)
  }
  assert.ok(interactions.perform('use'))
  assert.ok(!paper.visible && puzzles.has('paper'))
  world.targets.get('electrical.tray').use()
  assert.ok(!world.paper.visible)
  puzzles.equip(items.paper.id)
  world.targets.get('electrical.tray').use()
  assert.ok(world.paper.visible && !world.ink.visible && !puzzles.has('paper'))
})

test('rocker depresses the marked end and retains both marks through a power cycle', async t => {
  const session = await setup(t)
  session.game = { settings: { values: { reduced:false } } }
  const { world, puzzles:p } = session
  const rocker = world.root('electrical.switch')
  const height = mark => rocker.getObjectByName('rocker.'+mark).getWorldPosition(session.player.camera.position.clone()).y
  assert.ok(height('O') < height('I'))
  p.open(1)
  p.state.config.fuses.forEach((v,i)=>p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  for (const mark of ['I','O']) {
    world.targets.get('electrical.switch').use()
    world.update(0.2)
    assert.equal(p.state.power,mark==='I')
    assert.ok(height(mark)<height(mark==='I'?'O':'I'))
  }
})

test('paper turns clockwise through all four states and restores without replaying motion', async t => {
  const session = await setup(t)
  const { world, puzzles:p } = session
  session.game = { settings: { values: { reduced:false } } }
  p.open(3)
  for (const piece of p.state.paper) {
    const mesh = world.scraps[piece.id]
    const initial = piece.rotation
    const center = mesh.position.clone()
    for (let i=1;i<=4;i++) {
      const start = mesh.rotation.z
      p.paper(piece.id,'rotate')
      world.update(0.075)
      assert.ok(Math.abs(mesh.rotation.z-start+Math.PI/4)<1e-6)
      world.update(0.075)
      assert.equal(piece.rotation,(initial+i)%4)
      assert.equal(mesh.rotation.z,-piece.rotation*Math.PI/2)
      assert.ok(mesh.position.equals(center))
    }
    while (piece.rotation) p.paper(piece.id,'rotate')
    world.update(0.2)
    assert.ok(p.paper(piece.id,'place',piece.id))
  }
  assert.ok(p.solved(3))
  const restored = await setup(t,snapshot(session))
  assert.ok(restored.world.sheet.visible)
  assert.equal(restored.world.turns.size,0)
  assert.equal(restored.puzzles.state.config.fm,p.state.config.fm)
})

test('wardrobe leaves rotate rigidly about the brass pins and carry the stock list through Continue', async t => {
  const session = await setup(t)
  const {world,puzzles:p} = session
  session.game = {settings:{values:{reduced:false}}}
  const note = world.root('storage.countingNote')
  const local = note.position.clone()
  const check = (w,progress) => {
    const [left,right] = w.leaves
    const list = w.root('storage.countingNote')
    assert.equal(list.parent,left)
    assert.deepEqual(list.position,local)
    for (const [side,hinge] of [[-1,left],[1,right]]) {
      assert.ok(hinge.visible)
      assert.equal(hinge.position.z,0.391)
      assert.equal(hinge.scale.x,1)
      assert.ok(Math.abs(hinge.rotation.y-side*1.46*progress)<1e-6)
      const panel = hinge.children[0]
      assert.equal(panel.position.z,-0.054)
      assert.ok(panel.visible && panel.children[0].visible)
    }
  }
  check(world,0)
  assert.ok(world.root('storage.padlock').visible)
  p.open(7)
  countBoxes(p.state.config.boxes).forEach((value,i)=>p.adjust(value,i))
  p.close()
  assert.ok(p.solved(7))
  assert.equal(world.root('storage.padlock').visible,false)
  world.update(0.25)
  check(world,0.4625)
  world.update(0.35)
  check(world,1)
  assert.ok(world.targets.get('storage.mirror').enabled)
  check((await setup(t,snapshot(session))).world,1)
})

test('a run saved inside the swing resumes with the wardrobe shut, then opens when clear', async t => {
  const session = await setup(t)
  const { puzzles:p, player } = session
  p.open(7)
  countBoxes(p.state.config.boxes).forEach((value,i)=>p.adjust(value,i))
  p.close()
  assert.ok(player.physics.restore({x:1.42,y:0.01,z:1.8},false,bounds))
  const saved = snapshot(session)
  const { world, physics, room, player:other } = await setup(t,{ ...saved, player:{ ...saved.player, position:{x:0,y:0.01,z:0.38} } })
  world.session.game = {settings:{values:{reduced:false}}}
  assert.ok(world.reflection.visible)
  world.settle({x:0.5,y:0.01,z:0.4},1.25)
  assert.equal(world.leaves[1].rotation.y,1.46)
  world.settle(saved.player.position,1.25)
  physics.step()
  assert.equal(world.leaves[1].rotation.y,0)
  assert.equal(world.reflection.visible,false)
  assert.ok(other.physics.restore(saved.player.position,false,bounds))
  physics.step()
  for (let i=0;i<60;i++) world.update(1/60)
  assert.ok(world.leaves[1].rotation.y < 1.46 && !world.targets.get('storage.mirror').enabled)
  assert.ok(other.physics.restore({x:0,y:0.01,z:0.38},false,bounds))
  physics.step()
  for (let i=0;i<60;i++) world.update(1/60)
  assert.equal(room.wardrobe.leaves[1].hinge.rotation.y,1.46)
  assert.ok(world.targets.get('storage.mirror').enabled)
})

test('the reversed paper stays mounted while the mirror rotates and after Continue', async t => {
  const session = await setup(t)
  const { world, puzzles:p } = session
  const card = world.root('storage.reversedClue')
  const position = card.position.clone()
  assert.ok(card.visible && card.children[0].visible && card.children[0].scale.x < 0)
  assert.equal(world.reflection.visible,false)
  p.open(7)
  countBoxes(p.state.config.boxes).forEach((value,i)=>p.adjust(value,i))
  p.close()
  world.pose(7,1)
  p.open(8)
  const target = p.state.config.mirror
  for (const angle of [target-12,target-5,target]) {
    p.adjust(angle-p.state.mirror)
    assert.equal(p.solved(8),angle===target)
    assert.ok(world.reflection.visible && card.visible && card.children[0].visible)
    assert.deepEqual(card.position,position)
  }
  const restored = await setup(t,snapshot(session))
  assert.deepEqual(restored.world.root('storage.reversedClue').position,position)
  assert.ok(restored.world.reflection.visible)
  assert.equal(restored.puzzles.state.mirror,target)
})

test('stamina and exhaustion survive successive saves, older checkpoints start full',async t=>{
  const session=await setup(t)
  session.player.stamina.update(8,true)
  session.player.stamina.update(0.35,false)
  const data=snapshot(session)
  assert.ok(validSave(data))
  const restored=await setup(t,data)
  assert.deepEqual(restored.player.stamina.snapshot(),{value:0,delay:0.65,exhausted:true})
  const memory=storage()
  delete data.player.stamina
  assert.ok(!validSave(data))
  memory.setItem(saveKey,JSON.stringify({...data,version:7}))
  const {run}=new SaveManager(()=>memory).read()
  assert.equal(run.player.stamina.value,100)
  assert.deepEqual(run.clock,data.clock)
})

test('bench leads clear the rear wall, tabletop and amplifier housing',async t=>{
  const {scene}=await setup(t)
  const loom=scene.getObjectByName('benchWiring')
  const clipped={wall:0,table:0,amp:0}
  for(const mesh of loom.children){
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      if(z < -0.43001) clipped.wall++
      if(z > -0.388 && y<0 && y > -0.087) clipped.table++
      if(x>0.164 && x<0.968 && y>0.005 && y<0.255 && z > -0.3304 && z < 0.08) clipped.amp++
    }
  }
  assert.deepEqual(clipped,{wall:0,table:0,amp:0})
})

test('valve poses, powered indicators and one recovery survive saves and a second emergency',async t=>{
  const first=await setup(t)
  let ms=0
  first.clock.now=()=>ms
  first.clock.resume()
  const p=first.puzzles, c=p.state.config
  for (const id of ['meterL','meterR','waveform']) assert.equal(first.scene.getObjectByName(id).visible,false)
  p.open(1)
  c.fuses.forEach((v,i)=>p.swap(i,p.state.fuses.indexOf(v)))
  p.close()
  for (const id of ['meterL','meterR','waveform']) assert.equal(first.scene.getObjectByName(id).visible,true)
  const trigger=manager=>{
    manager.open(10)
    for(let i=0;i<3;i++) manager.submit(accessCode(c)==='0000'?'1111':'0000')
    manager.close()
  }
  trigger(p)
  assert.ok(first.world.valves.every(v=>v.enabled))
  ms=792
  assert.ok(first.clock.attempt(0))
  const data=snapshot(first)
  assert.ok(validSave(data))
  const second=await setup(t,data)
  assert.equal(second.world.valves[0].root.rotation.z,-Math.PI/4)
  second.clock.now=()=>ms
  second.clock.resume()
  for(const [time,index] of [[1892,0],[2585,1],[2948,1]]){
    ms=time
    assert.ok(second.clock.attempt(index))
  }
  second.puzzles.recover()
  assert.deepEqual(lenses(second),[0,0,0])
  const drained=snapshot(second)
  assert.ok(validSave(drained))
  const restored=await setup(t,drained)
  assert.equal(restored.clock.height,second.clock.height)
  trigger(restored.puzzles)
  assert.ok(restored.world.valves.every(v=>!v.enabled && v.root.rotation.z===-Math.PI/2))
  assert.equal(restored.clock.recoverable,false)
  assert.ok(validSave(snapshot(restored)))
})

test('only moving valves sound once per hit and seat once per wheel',async t=>{
  const session=await setup(t)
  const {world,clock}=session
  const events=[]
  session.sound={valve:(root,closed)=>events.push([root.userData.valve,closed])}
  let ms=0
  clock.now=()=>ms
  clock.resume()
  clock.flood()
  world.sync()
  assert.equal(clock.attempt(0),false)
  world.update(0.25)
  assert.deepEqual(events,[])
  for(const [time,index] of [[792,0],[1892,0],[2585,1],[2948,1]]){
    ms=time
    assert.ok(clock.attempt(index))
    world.sync()
    const before=events.length
    world.update(0)
    assert.equal(events.length,before)
    world.update(0.04)
    world.update(0.04)
    assert.equal(events.length,before+1)
    world.update(0.1)
    world.sync(true)
    world.update(0.25)
  }
  assert.deepEqual(events,[[0,false],[0,false],[0,true],[1,false],[1,false],[1,true]])
})

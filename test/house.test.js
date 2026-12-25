import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { PlayerController } from '../src/player/PlayerController.js'
import { InteractionManager } from '../src/interactions/InteractionManager.js'
import { createHouse } from '../src/world/house/House.js'
import { spawn, bounds, rooms, wardrobes, storey } from '../src/world/house/Layout.js'
import { disposeTree } from '../src/utils/dispose.js'

async function setup(t){
  const scene=new Scene()
  const physics=new PhysicsManager()
  await physics.init()
  const player=new PlayerController(physics.world,spawn,{values:{reduced:true}})
  const ray=new InteractionManager(scene,player.camera)
  const room=createHouse(scene,physics.world,ray)
  const feet=player.physics.feet
  scene.updateMatrixWorld(true)
  physics.step()
  t.after(()=>{player.physics.dispose();physics.dispose();disposeTree(scene)})
  function start(x,z,y=0,crouching=false){
    player.stop()
    assert.ok(player.restore({position:{x,y:y+0.01,z},yaw:0,pitch:0,crouching,stamina:player.stamina.snapshot()},bounds),[x,y,z].join(','))
    physics.step()
  }
  function move(keys,frames=1){
    const held=new Set(keys)
    for(let i=0;i<frames;i++){
      player.fixedUpdate(1/60,held)
      physics.step()
      player.update(1/60)
    }
  }
  return {scene,physics,player,room,feet,start,move,ray}
}

function walk(move,feet,axis,dest,gait=[],player){
  const dir=Math.sign(dest-feet[axis])
  const key=axis==='x'?(dir>0?'KeyD':'KeyA'):(dir>0?'KeyS':'KeyW')
  for(let n=0;n<550 && dir*(dest-feet[axis])>0.035;n++){
    const before=player?.camera.position.y
    move([key,...gait])
    if(player) assert.ok(Math.abs(before-player.camera.position.y)<0.1,JSON.stringify({before,feet}))
  }
  assert.ok(Math.abs(feet[axis]-dest)<0.09,JSON.stringify({axis,dest,feet}))
}

test('complete two-storey loop in either direction at every gait with mid-flight reload',async t=>{
  const {start,move,feet,player}=await setup(t)
  const loop=[[0,-2],[-0.69,-2],[-0.69,-4],[-0.69,-5.75],[0.69,-5.75],[0.69,-2],
    [0,-2],[0,5.67],[6.79,5.67],[6.79,4.27],[0,4.27],[0,-2]]
  for(const gait of [[],['ShiftLeft'],['KeyC']]) for(const dir of [1,-1]){
    const crouch=gait.includes('KeyC')
    start(0,-2,0,crouch)
    for(const [x,z] of dir>0?loop:[...loop].reverse()){
      for(const [axis,dest] of [['x',x],['z',z]]){
        if(Math.abs(feet[axis]-dest)>0.1) walk(move,feet,axis,dest,gait,player)
      }
      if(z===-4) start(feet.x,feet.z,feet.y-0.01,crouch)
      if(z===5.67 && x===0) assert.ok(Math.abs(feet.y-storey)<0.05)
    }
    assert.ok(feet.y<0.05)
    assert.ok(Math.abs(player.camera.position.y-feet.y-(crouch?0.7:1.15))<0.01)
  }
})

test('all hinged doors can be approached, opened, passed and closed',async t=>{
  const {start,move,feet,player,room,ray,physics}=await setup(t)
  for(const {id,x,y,z} of rooms){
    const long=id==='laundry'
    const axis=long?'z':'x'
    const dir=long?1:Math.sign(x)
    const plane=long?z:x
    const reset=()=>start(long?x:x-dir*1.03,long?z-1.03:z,y)
    reset()
    const door=room.doors.get(id)
    move([long?'KeyS':dir>0?'KeyD':'KeyA'],40)
    assert.ok(dir*(feet[axis]-plane)<-0.17,id)
    player.camera.rotation.y=long?Math.PI:-dir*Math.PI/2
    player.camera.updateMatrixWorld()
    assert.equal(ray.find()?.id,'house.'+id)
    assert.ok(ray.perform('use'))
    function animate(){
      for(let i=0;i<50;i++){door.step(1/60,player.physics.collider);physics.step()}
    }
    animate()
    assert.equal(door.angle,Math.PI/2,id)
    walk(move,feet,axis,plane+dir*1.56)
    walk(move,feet,axis,plane-dir*1.03)
    door.target.use()
    animate()
    assert.equal(door.angle,0,id)
  }
})

test('open dining passage, wardrobe approaches, glazing, security threshold and front exit',async t=>{
  const {start,move,feet,room}=await setup(t)
  for(const size of [512,1024,2048]) room.setShadowSize(size)
  for(const [,x,z,y,,angle] of wardrobes) start(x+Math.sin(angle),z+Math.cos(angle),y)
  start(-4.84,-1.7)
  walk(move,feet,'z',0.66)
  for(const [x,z,y,key,axis,max] of [
    [0,5,0,'KeyS','z',6.2],
    [6,-3,storey,'KeyD','x',7.7],[-4.37,5,storey,'KeyS','z',6.18],
  ]){
    start(x,z,y)
    move([key,'ShiftLeft'],68)
    assert.ok(feet[axis]<max && feet[axis]>max-0.22,JSON.stringify(feet))
  }
})

test('unbroken route from the basement through the utility stair and both storeys, then back',async t=>{
  const {createBasement}=await import('../src/world/basement/BasementEnvironment.js')
  const {connectResidence}=await import('../src/world/house/Residence.js')
  const {worldBounds}=await import('../src/world/house/Layout.js')
  const {initialState}=await import('../src/puzzles/Generation.js')
  const scene=new Scene(), physics=new PhysicsManager()
  await physics.init()
  const player=new PlayerController(physics.world,{x:0,y:0,z:0.38},{values:{reduced:true}})
  const interactions=new InteractionManager(scene,player.camera)
  const room=createBasement(scene,physics.world,interactions,undefined,initialState().config)
  const residence=connectResidence({scene,physics,interactions,room})
  const {feet}=player.physics
  t.after(()=>{player.physics.dispose();physics.dispose();disposeTree(scene)})
  const open={angle:Math.PI/2,targetAngle:Math.PI/2}
  room.door.restore(open)
  const utility=residence.house.doors.get('utility')
  utility.restore(open)
  const service=residence.house.doors.get('service')
  assert.equal(service.angle,0)
  physics.step()
  const move=keys=>{
    player.fixedUpdate(1/60,new Set(keys))
    physics.step()
    player.update(1/60)
    residence.update(feet)
  }
  // Approach in the stair lane, stop against the shut leaf, then use E
  // on the real mesh from each side. The hinge moves west into the room.
  const operate=(x,z,expected)=>{
    player.camera.lookAt(x,4.12,z)
    player.camera.updateMatrixWorld()
    assert.equal(interactions.find()?.id,'house.service')
    assert.ok(interactions.perform('use'))
    for(let i=0;i<55;i++){
      service.step(1/60,player.physics.collider)
      physics.step()
    }
    assert.equal(service.angle,expected)
  }
  for(const [axis,dest] of [['z',4.25],['x',7.2],['z',5.63]]) walk(move,feet,axis,dest)
  for(let i=0;i<130;i++)move(['KeyA'])
  assert.ok(feet.x>3.89 && feet.x<3.96)
  operate(3.68,5.58,Math.PI/2)
  assert.ok(service.collider.translation().x<3.2)
  walk(move,feet,'x',2.03)
  operate(2.94,6.08,0)
  operate(3.68,5.58,Math.PI/2)
  walk(move,feet,'x',4.17)
  operate(2.94,6.08,0)
  operate(3.68,5.58,Math.PI/2)
  walk(move,feet,'x',7.2)
  walk(move,feet,'z',4.25)
  walk(move,feet,'x',0)
  walk(move,feet,'z',0.38)
  const route=[[0,0.38],[0,4.25],[5,4.25],[7.2,4.25],[7.2,5.63],[1.6,5.63],
    [1.6,4.57],[-4.2,4.57],[-4.2,0.6],[-4.89,0.6],[-4.89,-3.04],[-3.51,-3.04],
    [-3.51,0.6],[-4.2,0.6],[-4.2,8.39],[2.6,8.39],[2.6,6.99],[-4.2,6.99],
    [-4.2,4.57],[1.6,4.57],[1.6,5.63],[7.2,5.63],[7.2,4.25],[0,4.25],[0,0.38]]
  for(const gait of [[],['ShiftLeft'],['KeyC']]){
    move(gait)
    for(const [x,z] of route){
      for(const [axis,dest] of [['x',x],['z',z]]){
        if(Math.abs(feet[axis]-dest)>0.1) walk(move,feet,axis,dest,gait,player)
      }
      if(x===5) assert.ok(player.restore({position:feet.clone(),yaw:0,pitch:0,
        crouching:player.physics.crouching,stamina:player.stamina.snapshot()},worldBounds))
      if(z===8.39 && x<0) assert.ok(Math.abs(feet.y-5.86)<0.05)
      if(z===4.57) assert.ok(Math.abs(feet.y-3.01)<0.05)
    }
    assert.ok(feet.y<0.05 && residence.cellar.visible)
  }
})

test('continuous utility wall, uninterrupted trim and a common floor UV grid around stair cuts',async t=>{
  const {scene}=await setup(t)
  function cast(x,y,z,dx,dy,length){
    const ray=new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,0),0,length)
    return ray.intersectObjects(scene.children,true)[0]
  }
  // Start between the wardrobe and wall. The upper bathroom keeps its pane.
  for(const z of [0.54,1.04,1.53,2.1]){
    const wall=cast(7.78,1.43,z,1,0,0.3)
    const board=cast(7.78,0.05,z,1,0,0.3)
    assert.ok(Math.abs(wall.point.x-7.84)<0.0001)
    assert.ok(Math.abs(board.point.x-7.822)<0.0001)
  }
  assert.equal(cast(7.78,storey+1.43,1.04,1,0,0.3).object.material.transparent,true)
  for(const y of [0,storey]){
    for(const x of [-1.34,-1.32,1.32,1.34,1.39,1.41,1.54]){
      const z=x<0?-1.03:-0.99
      const floor=cast(x,y+0.009,z,0,-1,0.02)
      assert.ok(Math.abs(floor.point.y-y)<0.0001)
      assert.ok(Math.abs(floor.uv.x-(x/2.7+0.5))<0.0001)
      assert.ok(Math.abs(floor.uv.y-(z/1.34+0.5))<0.0001)
    }
  }
  for(const [x,z] of [[-0.7,-4],[0.7,-4],[4,4.2],[4,5.6]]){
    assert.equal(cast(x,storey+0.02,z,0,-1,0.05),undefined)
  }
})

test('hall walls and center dividers share one edge across the ceiling line',async t=>{
  const {scene}=await setup(t)
  for(const [x,z,dx,dz] of [[0.4,4.97,1,0],[0,-1.8,0,-1]]){
    for(const y of [0.05,1.5,storey-0.201,storey-0.199]){
      for(const across of [0,0.07,0.5]){
        const start=new Vector3(x-dz*across,y,z+dx*across)
        const ray=new Raycaster(start,new Vector3(dx,0,dz))
        const face=ray.intersectObjects(scene.children,true)[0]
        const expected=y<0.11?0.982:1
        assert.ok(Math.abs(face.distance-expected)<0.0001,JSON.stringify({x,z,across,y,distance:face.distance}))
      }
    }
  }
})

test('upper returns meet the slab face without projecting into either stairwell',async t=>{
  const {scene}=await setup(t)
  for(const [x,z,dx,dz] of [[2.4,4.27,-1,0],[-0.69,-3.8,0,1]]){
    for(const offset of [-0.199,-0.1,-0.001,0.001,0.2,1.9]){
      const ray=new Raycaster(new Vector3(x,storey+offset,z),new Vector3(dx,0,dz))
      const face=ray.intersectObjects(scene.children,true)[0]
      assert.ok(Math.abs(face.distance-1)<0.0001,JSON.stringify({x,z,offset,distance:face.distance}))
    }
  }
})

test('east kitchen glass clears the refrigerator and only the ground opening moves',async t=>{
  const {scene}=await setup(t)
  function glass(x,y,z,dx=1,dz=0){
    const ray=new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz))
    return ray.intersectObjects(scene.children,true)[0].object.material.transparent
  }
  assert.equal(glass(7.78,1.4,-4.24),false)
  for(const z of [-2.8,-1.96,-1.12]) assert.ok(glass(5.5,1.4,z))
  assert.ok(glass(7.78,storey+1.4,-3.73))
  assert.ok(glass(3.48,1.4,-5,0,-1))
})

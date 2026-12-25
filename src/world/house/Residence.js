import { Color, Group, HemisphereLight, MathUtils, PointLight } from 'three'
import { createHouse, upperStart } from './House.js'
import { staircase } from './Stairs.js'
import { link, origin } from './Layout.js'

// The underground run turns east beyond the steel threshold. Both flights
// occupy an enclosed well beside the existing east wall, clear of the slab.
function servicePassage(root,k){
  const plaster=k.material('paint',0xb7b09c)
  const concrete=k.material('concrete',0x96948a)
  function wall(x,z,w,d,h=2.8){
    k.solid(root,[w,h,d],[x,h/2,z],plaster)
  }
  k.solid(root,[1.28,0.16,0.41],[0,-0.08,3.405],concrete)
  k.solid(root,[4.44,0.16,1.28],[1.58,-0.08,4.25],concrete)
  // The slab underside is at 2.8 m. Cap the 20 cm above the old lintel.
  k.box(root,[1.28,0.2,0.14],[0,2.7,3.13],plaster)
  wall(-0.71,4.045,0.14,1.69)
  wall(0.71,3.405,0.14,0.41)
  wall(2.29,3.54,3.02,0.14)
  wall(1.51,4.96,4.58,0.14)
  for(const sign of [-1,1]){
    wall(sign*0.615,3.26,0.23,0.12,2.2)
    wall(5.85,link.z+sign*1.4,4.1,0.14,5.65)
  }
  wall(7.97,link.z,0.14,2.94,5.65)
  k.solid(root,[4.1,0.16,2.94],[5.85,5.73,link.z],plaster)
  staircase(root,{...k,plaster},link)
  k.batchProp(root)
}

export function connectResidence(session,saved){
  const {scene,physics,interactions,room}=session
  const cellar=new Group(), passage=new Group(), home=new Group()
  cellar.add(...scene.children)
  home.position.copy(origin)
  scene.add(cellar,passage,home)
  const sky=new Color(0x9eb6c4)
  servicePassage(passage,room.kit)
  const house=createHouse(home,physics.world,interactions,saved?.doors)
  const fill=new HemisphereLight(0xffead0,0x897562,0)
  // Outside the culled group. Their visibility changes only between light sets.
  const service=new Group()
  service.add(fill)
  const stairLight=new PointLight(0xffddb5,3.4,2.9)
  stairLight.position.set(6.7,3.87,4.94)
  service.add(stairLight)
  const landingLight=new PointLight(0xffdfb8,1.8,1.95)
  landingLight.position.set(1.7,2.28,4.26)
  service.add(landingLight)
  scene.add(service)
  const resize=room.setShadowSize
  room.setShadowSize=size=>{resize(size);house.setShadowSize(size)}
  scene.updateMatrixWorld(true)
  return {house,cellar,passage,home,
    update({x,y,z},doorOpen=room.door.angle>0){
      // Solid corners occlude the rooms before they leave the render list.
      const weight=MathUtils.smoothstep(y,0.1,origin.y-0.1)
      cellar.visible=y<0.25 && x<3.65
      passage.visible=(doorOpen || z>2.91 || y>0.1) && y<origin.y+0.2
      // The ground floor slab is also the ceiling of the service passage.
      home.visible=passage.visible || y>0.1
      const localY=y-origin.y
      service.visible=home.visible && localY<upperStart
      scene.background=home.visible ? sky : null
      fill.intensity=cellar.visible ? 0 : 0.46*(1-weight)
      house.update(localY,weight,!cellar.visible)
    },
  }
}

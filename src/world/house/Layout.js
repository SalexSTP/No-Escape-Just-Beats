export const houseId = 'house'
export const houseName = 'Chapter II — The House'
export const storey = 2.85
export const bounds = {halfWidth:8,halfDepth:6.5,maxFeet:storey+0.12}
export const spawn = {x:7.18,y:0.01,z:2.91}
// Basement-local coordinates remain world coordinates for clues, audio and water.
export const origin = {x:-4.2,y:3,z:2.72}
export const worldBounds = {halfWidth:12.2,halfDepth:9.22,maxFeet:origin.y+storey+0.12}
export const floorAt = y => y >= origin.y+storey-0.04 ? 2 : y >= origin.y-0.04 ? 1 : 0
export const link = {id:'utility',topLanding:0.54,x:3.8,z:4.94,yaw:-Math.PI/2,run:2.7,span:2.66,depth:4.1,rise:origin.y/2}

// Plan origin at the building center. North is -Z. Doors face into their rooms.
export const hall = 1.4
export const split = -0.2
export const width = 1.15
export const rooms = [
  {id:'living',x:-hall,z:-1.02,y:0},
  {id:'kitchen',x:hall,z:-1.02,y:0},
  {id:'dining',x:-hall,z:2.73,y:0},
  {id:'utility',x:hall,z:1.85,y:0},
  {id:'laundry',x:5.16,z:split,y:0},
  {id:'bedroom',x:-hall,z:-1.02,y:storey},
  {id:'toys',x:hall,z:-1.02,y:storey},
  {id:'guest',x:-hall,z:2.73,y:storey},
  {id:'bathroom',x:hall,z:1.85,y:storey},
]
export const stairs = [
  {id:'A',x:1.4,z:4.97,yaw:-Math.PI/2,run:4.7,span:2.74,depth:6.44},
  {id:'B',x:0,z:-2.8,yaw:0,run:2.4,span:2.66,depth:3.54},
]
export const serviceDoor={id:'service',x:7.92,z:2.87,y:0}
export const houseDoors=[...rooms,serviceDoor]

// Preserve the old ramp clearance and avoid spawning inside the new door.
export function upgradeServiceLanding(player){
  const pos=player.position
  const distance=link.x+link.run-pos.x
  if(distance>0 && distance<link.run && pos.z>link.z+0.05 &&
      pos.z<link.z+link.span/2 && pos.y>=link.rise){
    const slope=distance/(link.run-link.topLanding)
    pos.y+=link.rise*(Math.min(1,slope)-distance/link.run)
  }
  const inDoor=Math.abs(pos.x-origin.x-serviceDoor.x)<0.31 &&
    Math.abs(pos.z-origin.z-serviceDoor.z)<0.65 && pos.y>origin.y-0.35
  const angle=inDoor ? Math.PI/2 : 0
  return {angle,targetAngle:angle}
}
// ID, footprint center, floor, cabinet width, yaw. Keep a clear approach in front.
export const wardrobes = [
  ['H1',-7.35,-1.09,0,1.15,Math.PI/2],
  ['H2',-7.28,5.83,0,1.22,Math.PI],
  ['H3',7.05,0.42,0,1.34,0],
  ['H4',-7.35,-1.17,storey,1.38,Math.PI/2],
  ['H5',7.02,-5.85,storey,1.38,0],
  ['H6',-7.14,5.83,storey,1.38,Math.PI],
]

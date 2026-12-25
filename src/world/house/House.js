import * as T from 'three'
import { createKit, front, halfPi } from '../basement/BuildKit.js'
import { InteractiveDoor } from '../../interactions/InteractiveDoor.js'
import { rooms, houseDoors, stairs, storey, width, split, hall } from './Layout.js'
import { baseboards, slabs } from './Finishes.js'
import { perimeter } from './Windows.js'
import { staircase } from './Stairs.js'
import { furnish } from './Interiors.js'

function leaf(k,pivot,wood,exterior=false) {
  const {box,cylinder,brass,black}=k
  box(pivot,[1.09,exterior?2.16:2.13,0.054],[0.55,exterior?1.09:1.08,0.027],wood,0.006)
  for(const sign of [-1,1]){
    const z=0.027+sign*0.03
    for(const y of [0.56,1.59]){
      for(const dx of [-0.43,0.43]) box(pivot,[0.022,0.876,0.015],[0.55+dx,y,z],wood,0.005)
      for(const dy of [-0.44,0.44]) box(pivot,[0.88,0.02,0.015],[0.55,y+dy,z],wood,0.004)
    }
    cylinder(pivot,0.042,0.02,[0.994,0.961,z],brass,front)
    cylinder(pivot,0.014,0.06,[0.994,0.961,z+sign*0.029],black,front)
    box(pivot,[0.142,0.024,0.03],[0.94,0.961,z+sign*0.059],brass,0.011)
    if(exterior){
      cylinder(pivot,0.043,0.027,[0.994,1.136,z],brass,front)
      box(pivot,[0.007,0.027,0.032],[0.994,1.136,z],black)
    }
  }
  for(const y of [0.24,1.06,1.92]) cylinder(pivot,0.013,0.1,[0,y,0.004],brass)
}


function warning(k,pivot){
  const sign=k.group(pivot,[0.55,1.48,0],[0,Math.PI,0])
  k.box(sign,[0.79,0.207,0.009],[0,0,0.0045],k.iron,0.003)
  const face=k.ink('service.warning',768,192,(c,w,h,random)=>{
    c.fillStyle='#e3d2a9'
    c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle='#79271b'
    c.lineWidth=7
    c.strokeRect(12,12,w-24,h-24)
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='900 87px Arial'
    c.fillText('DO NOT ENTER',w/2,h/2+3,w-90)
    for(let i=0;i<1100;i++){
      c.fillStyle=random()<0.5?'#4c291e40':'#fff1c977'
      c.fillRect(w*random(),h*random(),2+random()*5,1.5)
    }
  })
  k.plane(sign,0.782,0.2,[0,0,0.0092],face)
  for(const x of [-0.356,0.356]) k.screw(sign,x,0,0.0095,0.01)
}

const height=storey-0.2
// Upstairs lamps join halfway up a flight and the lower ones leave near the top.
export const upperStart=0.65
const lowerEnd=storey-0.65
const head=2.22

function partition(k,root,x,z,vertical,start,end,openings){
  const wall=k.group(root,[x,0,z],[0,vertical?-halfPi:0,0])
  function span(a,b){
    const mid=(a+b)/2
    k.solid(wall,[b-a,height,0.14],[mid,height/2,0],k.plaster)
  }
  for(const [center,clear=width] of openings){
    const edge=(clear+0.1)/2
    span(start,center-edge)
    k.solid(wall,[clear+0.1,height-head,0.14],[center,(height+head)/2,0],k.plaster)
    for(const sign of [-1,1]){
      k.box(wall,[0.05,2.17,0.18],[center+sign*(clear+0.05)/2,1.085,0],k.walnut)
    }
    k.box(wall,[clear+0.1,0.05,0.18],[center,2.195,0],k.walnut)
    if(clear===width){
      // Narrow stops on the pull side cover the clearance around a closed leaf.
      const offset=vertical?(x<0?-0.048:0.048):-0.048
      for(const sign of [-1,1]) k.box(wall,[0.04,2.14,0.028],[center+sign*0.555,1.07,offset],k.walnut)
      k.box(wall,[clear,0.03,0.028],[center,2.155,offset],k.walnut)
    }
    start=center+edge
  }
  span(start,end)
}

function exits(k,root){
  const {group,box}=k
  const hall=group(root,[0,0,6.42])
  for(const sign of [-1,1]) k.solid(hall,[0.09,2.18,0.18],[sign*0.595,1.09,0],k.walnut)
  k.solid(hall,[1.28,0.04,0.18],[0,2.2,0],k.walnut)
  const pad=group(hall,[0.84,1.24,-0.037],[0,Math.PI,0])
  box(pad,[0.185,0.33,0.11],[0,0,0],k.iron,0.02)
  k.label(pad,0.145,0.048,[0,0.11,0.056],'LOCKED','#141917','#ffa067')
  Array.from('123456789*0#').forEach((v,i)=>{
    const x=(i%3-1)*0.051,y=0.046-Math.floor(i/3)*0.053
    box(pad,[0.043,0.043,0.014],[x,y,0.06],k.black,0.006)
    k.label(pad,0.029,0.029,[x,y,0.0675],v,'#222225','#eee9d9')
  })

  // This opening is close to the south wall. The wider hinge jamb keeps
  // the handle clear of the return wall throughout the inward swing.
  const landing=group(root,[7.92,0,2.87],[0,halfPi,0])
  for(const [x,w] of [[-0.555,0.07],[0.535,0.03]]){
    k.solid(landing,[w,2.15,0.19],[x,1.075,0],k.walnut)
    box(landing,[0.024,2.13,0.025],[Math.sign(x)*0.508,1.065,-0.013],k.walnut)
  }
  box(landing,[1.14,0.05,0.19],[-0.02,2.175,0],k.walnut)
  box(landing,[1.04,0.02,0.025],[0,2.14,-0.013],k.walnut)
}

export function createHouse(scene,world,interactions,saved={}){
  const k=createKit(world,interactions)
  k.plaster=new T.MeshStandardMaterial({color:0xe1d7bc,roughness:0.91})
  k.green=k.material('paint',0x28463f)
  const levels=[]
  const shell=k.group(scene)
  slabs(shell,k)
  for(const y of [0,storey]){
    const root=k.group(shell,[0,y,0])
    perimeter(shell,k,y)
    baseboards(root,k,y)
    for(const x of [-hall,hall]){
      const openings=rooms.filter(r=>r.x===x && r.y===y).map(r=>[r.z])
      partition(k,root,x,0,true,-6.34,x<0?6.34:3.6,openings)
    }
    partition(k,root,0,split,false,-7.84,-hall-0.07,y?[]:[[-4.8,1.6]])
    partition(k,root,0,split,false,hall+0.07,7.84,y?[]:[[5.16]])
    partition(k,root,0,3.53,false,hall+0.07,7.84,[])
    const furniture=k.group(scene,[0,y,0])
    furnish(furniture,k,y)
    k.batchProp(furniture)
    levels.push({root:furniture,lights:[],doors:[]})
  }
  for(const stair of stairs) staircase(shell,k,stair)
  exits(k,shell)
  k.batchProp(shell)
  const doors=new Map()
  for(const {id,x,y,z} of houseDoors){
    const service=id==='service'
    const yaw=service?halfPi:id==='laundry'?Math.PI:-Math.sign(x)*halfPi
    const half=service?0.51:0.55
    const inset=service?0.081:0.027
    const pivot=k.group(scene,[x-Math.cos(yaw)*half-Math.sin(yaw)*inset,y,z+Math.sin(yaw)*half-Math.cos(yaw)*inset])
    const finish=service?k.worn(k.material('wood',0x59311f),'timber'):k.walnut
    leaf(k,pivot,finish)
    if(service){
      pivot.scale.x=half/0.55
      warning(k,pivot)
    }
    k.batchProp(pivot)
    const door=new InteractiveDoor(world,pivot,2*half,2.15,0.054,interactions,'house.'+id,yaw)
    door.clearance.halfExtents.z=0.031
    if(saved[id])door.restore(saved[id])
    doors.set(id,door)
    levels[y?1:0].doors.push(pivot)
  }
  // The front exit has the same moving collider as every other door. It stays
  // locked, and outside the saved doors, until the ending needs it.
  const pivot=k.group(scene,[-0.55,0,6.393])
  leaf(k,pivot,k.green,true)
  k.batchProp(pivot)
  const front=new InteractiveDoor(world,pivot,1.1,2.17,0.054,interactions,'house.front')
  front.locked=true
  const swing=front.target.use
  front.target.prompt='Locked door'
  front.target.use=()=>{if(!front.locked) swing()}
  levels[0].doors.push(pivot)
  const ambient=new T.HemisphereLight(0xfff1de,0xc0ad96,1.22)
  scene.add(ambient)
  const lamps=[]
  for(const y of [0,storey]){
    for(const [x,z] of [[-4.6,-3.3],[4.6,-3.3],[-4.6,3],[4.6,1.7],[0,1.15]]){
      const color=x?0xffdda8:0xe6ecff
      k.cylinder(scene,0.194,0.05,[x,y+height-0.025,z],k.glow(color))
      const light=new T.SpotLight(color,10,4.9,1.27,0.62,1.8)
      light.position.set(x,y+height-0.25,z)
      levels[y?1:0].lights.push([light,10])
      light.target.position.set(x,y,z)
      scene.add(light,light.target)
    }
    const key=new T.SpotLight(0xffeed9,10,5,1.13,0.7,1.7)
    key.position.set(-4.6,y+2.55,-3.3)
    key.target.position.set(-4.6,y,-3.3)
    key.castShadow=true
    key.shadow.autoUpdate=false
    key.shadow.normalBias=0.012
    scene.add(key,key.target)
    levels[y?1:0].lights.push([key,10])
    lamps.push(key)
  }
  return {doors,shell,front,leaves:[...doors.values(),front],
    refreshShadows(){for(const key of lamps) key.shadow.needsUpdate=true},
    // Lamps switch as a set per level. Fading only changes their intensity.
    update(localY,weight,lit=true){
      ambient.intensity=1.22*weight
      const upper=T.MathUtils.smoothstep(localY,upperStart,lowerEnd)
      for(const [index,level] of levels.entries()){
        const strength=weight*(index?upper:1-upper)
        const visible=index?localY>0.15:localY<storey-0.15 && localY> -2.05
        const on=lit && (index?localY>=upperStart:localY<lowerEnd)
        level.root.visible=visible
        for(const leaf of level.doors) leaf.visible=visible
        for(const [light,power] of level.lights){
          light.visible=on
          light.intensity=strength*power
        }
      }
    },
    setShadowSize(size){
      for(const key of lamps){
        const resolution=Math.min(size,1024)
        if(key.shadow.mapSize.x!==resolution){
          key.shadow.map?.dispose()
          key.shadow.map=null
          key.shadow.mapSize.setScalar(resolution)
        }
        key.shadow.needsUpdate=true
      }
    },
  }
}

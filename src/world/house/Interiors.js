import { wardrobes } from './Layout.js'
import { front } from '../basement/BuildKit.js'

// Temporary volumes only. Keep the wardrobe approach side (+Z locally) free.
export function furnish(root,k,y){
  const {group,solid,box,oak,walnut,cream,iron,black,green}=k
  for(const [id,x,z,floor,w,yaw] of wardrobes){
    if(floor!==y) continue
    const cabinet=group(root,[x,0,z],[0,yaw,0])
    cabinet.name=id
    solid(cabinet,[w,2.1,0.77],[0,1.05,0],walnut,0.015)
    for(const side of [-1,1]){
      box(cabinet,[w/2-0.034,1.97,0.025],[side*w/4,1.06,0.397],green,0.006)
      box(cabinet,[0.024,0.18,0.03],[side*0.058,1,0.425],k.brass)
    }
  }
  function block(x,z,w,d,h,mat=walnut){
    solid(root,[w,h,d],[x,h/2,z],mat,0.016)
  }
  function table(x,z,w,d,h){
    k.collider(root,[w,h,d],[x,h/2,z])
    box(root,[w,0.065,d],[x,h-0.0325,z],oak,0.008)
    for(const i of [-1,1]) for(const j of [-1,1])
      box(root,[0.08,h-0.065,0.08],[x+i*(w/2-0.08),(h-0.065)/2,z+j*(d/2-0.08)],walnut)
  }
  if(!y){
    block(-5.54,-5.43,3.54,0.96,0.48,green)
    box(root,[3.54,0.48,0.21],[-5.54,0.72,-5.805],green,0.048)
    block(-6.95,-2.61,0.96,1.22,0.56,green)
    table(-5.02,-3.86,1.62,0.82,0.43)
    block(-1.81,-4.04,0.49,2.26,0.55)
    box(root,[0.09,0.91,1.72],[-1.78,1.005,-4.04],black)
    table(-4.65,2.35,2.92,1.46,0.77)
    for(const x of [-5.62,-3.68]) for(const z of [1.32,3.38]) block(x,z,0.48,0.46,0.48,green)
    block(4.68,-5.92,5.55,0.73,0.9,cream)
    box(root,[1.12,0.023,0.49],[3.77,0.91,-5.88],iron)
    block(4.3,-3.49,2.15,0.92,0.91,oak)
    block(7.21,-4.24,0.91,1.09,1.87,cream)
    for(const x of [2.22,3.32]){
      block(x,0.4,1,0.86,0.97,cream)
      k.cylinder(root,0.296,0.044,[x,0.5,0.847],iron,front)
    }
    return
  }
  for(const [x,z] of [[-6.49,-4.69],[-6.27,2.05]]){
    block(x,z,2.12,2.52,0.39)
    box(root,[2.1,0.22,2.5],[x,0.5,z],cream,0.055)
    box(root,[1.74,0.14,0.51],[x,0.68,z-0.87],cream,0.045)
  }
  table(-3.23,-5.74,2.61,0.82,0.77)
  block(-3.23,-4.71,0.55,0.51,0.49,green)
  block(-2.39,5.69,1.35,0.79,1.03)
  block(3.66,-5.86,3.86,0.67,0.82,oak)
  block(5.41,-1.47,2.1,0.82,0.61,green)
  block(2.48,0.35,1.53,0.74,0.87,cream)
  block(6.52,1.14,1.51,1.98,0.57,cream)
  block(2.26,2.94,0.83,0.58,0.53,cream)
}

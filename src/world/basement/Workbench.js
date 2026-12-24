import * as T from 'three'
import { front } from './BuildKit.js'

export function workbench(north, k, x, music = false) {
  const { group, box, cylinder, steel, collider, contact } = k
  const oak = music ? k.oak : k.worn(k.oak,'bench')
  const walnut = music ? k.walnut : k.worn(k.walnut,'timber')
  const iron = music ? k.iron : k.worn(k.iron,'enamel')
  const root = group(north, [x, 0.85, 0.43])
  const legs = music ? walnut : iron
  box(root, [2.26, 0.087, 0.776], [0, -0.0435, 0], oak, 0.014)
  box(root, [2.185, 0.126, 0.065], [0, -0.142, 0.319], legs, 0.006)
  for (const side of [-1, 1]) {
    const x = side * 1.024
    for (const z of [-0.29, 0.29]) {
      box(root, [0.082, 0.764, 0.082], [x, -0.469, z], legs, 0.008)
      contact(root, 0.41, 0.39, [x, -0.847, z])
      box(root, [0.095, 0.05, 0.095], [x, -0.825, z], iron, 0.004)
    }
    for (const dx of [0, -0.1]) cylinder(root, 0.012, 0.009, [x + dx * side, -0.14, 0.354], steel, front)
    box(root, [0.087, 0.07, 0.58], [x, -0.699, 0], legs)
  }
  box(root, [1.966, 0.058, 0.591], [0, -0.675, 0], walnut, 0.004)
  collider(root, [2.26, 0.85, 0.776], [0, -0.425, 0])
  contact(root, 3.05, 1.23, [0, -0.847, 0.05])
  // Record sleeves in a low slatted crate, or a spool of insulated wire.
  if (music) {
    for (let i = -7; i <= 7; i++) {
      const color = [0x345268, 0x9f4b39, 0xb38a5f, 0xbdb9a2][(i + 7) % 4]
      box(root, [0.023, 0.322, 0.318], [i * 0.028, -0.484, 0.047], k.material('paper', color), 0.002)
    }
    for (const y of [-0.598, -0.51]) box(root, [0.53, 0.073, 0.025], [0, y, 0.221], oak, 0.004)
    for (const x of [-0.24, 0.24]) box(root, [0.04, 0.194, 0.373], [x, -0.548, 0.02], walnut)
    k.label(root, 0.246, 0.086, [0, -0.549, 0.235], 'B-SIDES', '#d6c6a9')
  } else {
    const reel = group(root,[-0.579,-0.646,0])
    contact(root,0.61,0.61,[-0.579,-0.645,0])
    const flange = [[0.048,0],[0.211,0],[0.217,0.005],[0.217,0.023],[0.211,0.028],
      [0.048,0.028],[0.043,0.023],[0.043,0.005],[0.048,0]]
    for (const y of [0,0.302]) k.turned(reel,flange,[0,y,0],oak,null,40)
    k.turned(reel,[[0.044,0.028],[0.144,0.028],[0.144,0.302],[0.044,0.302],[0.044,0.028]],
      [0,0,0],walnut)
    k.turned(reel,[[0.043,0.325],[0.061,0.33],[0.061,0.332],[0.04,0.332],[0.04,0.313],[0.043,0.313]],
      [0,0,0],iron)
    const turns = 12
    const points = Array.from({length:turns*24+1},(_,i)=>{
      const a=i*Math.PI/12
      return new T.Vector3(0.155*Math.cos(a),0.0385+i*0.253/(turns*24),0.155*Math.sin(a))
    })
    k.mesh(reel,new T.TubeGeometry(new T.CatmullRomCurve3(points),turns*32,0.0105,7),
      k.material('rubber',0xb44032),[0,0,0])
    for (let i=0;i<6;i++) {
      const a = i*Math.PI/3
      cylinder(reel,0.008,0.004,[0.113*Math.cos(a),0.331,0.113*Math.sin(a)],steel)
    }
    k.batchProp(reel)
  }
  return root
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { front } from './BuildKit.js'
import { agedTimber } from './Weathering.js'
import { LeafCollider } from '../../interactions/LeafCollider.js'

// Collect finished parts, then emit one mesh per material for each moving body.
function assembly(k, parent, name) {
  const parts = new Map()
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), scale = new T.Vector3(1,1,1)
  return {
    add(geometry, material, [x,y,z] = [0,0,0], rotation = [0,0,0]) {
      const part = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      part.applyMatrix4(matrix.compose(new T.Vector3(x,y,z),turn.setFromEuler(euler.set(...rotation)),scale))
      if (!part.attributes.color) {
        part.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(part.attributes.position.count*3).fill(1),3))
      }
      if (!parts.has(material)) parts.set(material,[])
      parts.get(material).push(part)
    },
    finish() {
      for (const [material,list] of parts) {
        const mesh = k.mesh(parent,mergeGeometries(list),material,[0,0,0])
        mesh.name = name
        for (const part of list) part.dispose()
      }
    },
  }
}

function buffers() {
  const position = [], normal = [], uv = [], color = []
  return {
    // Four corners in counterclockwise order, each [position, uv, shade].
    quad(...corners) {
      const [a,b,c] = corners.map(([point]) => new T.Vector3(...point))
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      for (const i of [0,1,2,0,2,3]) {
        const [point,map,shade] = corners[i]
        position.push(...point)
        normal.push(n.x,n.y,n.z)
        uv.push(...map)
        color.push(shade,shade*0.985,shade*0.96)
      }
    },
    geometry() {
      const geo = new T.BufferGeometry()
      for (const [id,data,size] of [['position',position,3],['normal',normal,3],['uv',uv,2],['color',color,3]]) {
        geo.setAttribute(id,new T.Float32BufferAttribute(data,size))
      }
      return geo
    },
  }
}

export function wardrobe(root, k) {
  let seed = 4931
  const random = () => (seed = seed*16807%2147483647)/2147483647
  const timber = agedTimber(), brass = k.worn(k.brass,'pipe'), { black, iron } = k

  // A sawn board along its longest side. The planed arris is uneven and rubbed
  // pale where hands and boxes have caught it. Grain always follows the length.
  function board(size, bevel = 0.004, tone = 1) {
    const axis = size.indexOf(Math.max(...size))
    const [a,b] = axis === 0 ? [size[1],size[2]] : axis === 1 ? [size[0],size[2]] : [size[1],size[0]]
    const length = size[axis], rings = Math.max(1,Math.ceil(length/0.09))
    const out = buffers(), offset = [random(),random()], shade = tone*(0.9+random()*0.2)
    const ring = i => {
      const c = bevel*(0.65+random()*0.9), y = a/2, z = b/2
      const rub = shade*(random()<0.4 ? 1.75 : 1.15+random()*0.35)
      const outline = [[-y+c,z],[y-c,z],[y,z-c],[y,-z+c],[y-c,-z],[-y+c,-z],[-y,-z+c],[-y,z-c]]
      let run = 0
      const across = outline.map(([p,q],j) => {
        const [u,v] = outline[(j+1)%8]
        const start = run
        run += Math.hypot(u-p,v-q)
        return [start,run]
      })
      return { x:length*(i/rings-0.5), outline, across, rub }
    }
    const map = (x,v) => [offset[0]+x/1.05, offset[1]+v/0.52]
    let last = ring(0)
    const cap = (r,sign) => {
      const points = r.outline.map(([y,z]) => [[r.x,y,z],map(y,z),shade*0.72])
      const order = sign > 0 ? points : points.reverse()
      for (let i=1;i<7;i+=2) out.quad(order[0],order[i],order[i+1],order[(i+2)%8])
    }
    cap(last,1)
    for (let i=1;i<=rings;i++) {
      const next = ring(i)
      for (let j=0;j<8;j++) {
        const m = (j+1)%8, worn = j%2
        const corner = (r,index,end) => [[r.x,...r.outline[index]],map(r.x,r.across[j][end]),worn ? r.rub : shade]
        out.quad(corner(last,j,0),corner(next,j,0),corner(next,m,1),corner(last,m,1))
      }
      last = next
    }
    cap(last,-1)
    const geo = out.geometry()
    if (axis === 1) geo.rotateZ(Math.PI/2)
    if (axis === 2) geo.rotateY(-Math.PI/2)
    return geo
  }

  // Raised and fielded panel with mitred slopes, facing +Z.
  function field(w, h, depth) {
    const out = buffers(), offset = [random(),random()], tone = 0.95+random()*0.14
    const steps = [[0,0,0.52],[0.012,0,0.62],[0.05,depth*0.72,0.9],[0.052,depth,1.45],[0.06,depth,1]]
    const at = ([inset,z,shade],x,y) => {
      const px = x*(w/2-inset), py = y*(h/2-inset)
      return [[px,py,z],[offset[0]+py/1.05,offset[1]+px/0.52],shade*tone]
    }
    for (let i=1;i<steps.length;i++) {
      const outer = steps[i-1], inner = steps[i]
      for (const [ax,ay,bx,by] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]) {
        out.quad(at(outer,ax,ay),at(outer,bx,by),at(inner,bx,by),at(inner,ax,ay))
      }
    }
    const flat = steps.at(-1)
    out.quad(at(flat,-1,-1),at(flat,1,-1),at(flat,1,1),at(flat,-1,1))
    return out.geometry()
  }

  // Sweep a moulding around both sides and the front with true mitres.
  function moulding(profile, hw, back, face) {
    const out = buffers(), offset = random()
    const corners = o => [[-hw-o,back],[-hw-o,face+o],[hw+o,face+o],[hw+o,back]]
    let run = 0
    for (let i=1;i<profile.length;i++) {
      const [o1,y1] = profile[i-1], [o2,y2] = profile[i]
      const step = Math.hypot(o2-o1,y2-y1), low = corners(o1), high = corners(o2)
      // Dust stays in hollows, while projecting lips are rubbed.
      const tone = o => 0.72+o*9
      for (let s=0;s<3;s++) {
        const start = s*0.37, length = s === 1 ? 2*hw : face-back
        const point = ([x,z],y,end,v,o) => [[x,y,z],[offset+start+end*length/1.05,v/0.52],tone(o)]
        out.quad(point(low[s],y1,0,run,o1),point(low[s+1],y1,1,run,o1),
          point(high[s+1],y2,1,run+step,o2),point(high[s],y2,0,run+step,o2))
      }
      run += step
    }
    return out.geometry()
  }

  const carcass = assembly(k,root,'carcass')
  const wood = (parts,size,at,bevel,tone,rotation) => parts.add(board(size,bevel,tone),timber,at,rotation)
  const metal = (parts,geometry,at,rotation,mat = brass) => parts.add(geometry,mat,at,rotation)
  const cylinder = (radius,length,segments = 16) => new T.CylinderGeometry(radius,radius,length,segments)
  const plate = (w,h,d) => new T.BoxGeometry(w,h,d)
  function screw(parts,x,y,z,r = 0.0036) {
    metal(parts,new T.SphereGeometry(r,10,5,0,Math.PI*2,0,Math.PI/2).scale(1,0.45,1),[x,y,z],front)
    metal(parts,plate(r*1.5,r*0.32,0.0004),[x,y,z+r*0.45],[0,0,random()*3],black)
  }

  // Carcass. Shelf tops, the clue rail and the outer envelope are unchanged.
  for (let i=0;i<5;i++) wood(carcass,[0.302,1.83,0.018],[(i-2)*0.3045,1.061,-0.317-(i%2)*0.003],0.004,0.62)
  for (const y of [0.151,0.603,1.057,1.51,1.965]) wood(carcass,[1.51,0.03,0.6],[0,y+0.0085,0.005],0.003,0.78)
  wood(carcass,[1.49,0.161,0.026],[0,1.406,0.23],0.002,0.8)
  for (const side of [-1,1]) {
    const x = side*0.789
    for (const [z,depth] of [[-0.291,0.082],[0.296,0.074]]) wood(carcass,[0.076,1.806,depth],[x,1.069,z],0.005)
    // The face stile closes the reveal beside each hinge.
    wood(carcass,[0.036,1.8,0.05],[side*0.807,1.069,0.359],0.004)
    for (const [y,h] of [[0.232,0.12],[1.057,0.1],[1.915,0.11]]) wood(carcass,[0.058,h,0.51],[x,y,0.003],0.003)
    wood(carcass,[0.028,1.68,0.51],[side*0.775,1.069,0.003],0,0.72)
    for (const [y,h] of [[0.649,0.71],[1.483,0.75]]) {
      carcass.add(field(0.51,h,0.017),timber,[side*0.79,y,0.003],[0,side*Math.PI/2,0])
    }
  }
  carcass.add(moulding([[0,1.962],[0.005,1.962],[0.007,1.976],[0.012,1.982],[0.013,1.99],[0.017,2.004],
    [0.026,2.018],[0.036,2.025],[0.039,2.027],[0.04,2.033],[0.045,2.036],[0.046,2.052],[0.041,2.058],[0,2.059]],
  0.8,-0.348,0.362),timber)
  wood(carcass,[1.6,0.052,0.71],[0,2.03,0.007],0.002,0.75)
  carcass.add(moulding([[0,0.076],[0.02,0.076],[0.024,0.08],[0.024,0.133],[0.021,0.139],[0.012,0.147],
    [0.008,0.158],[0.003,0.163],[0,0.166]],0.804,-0.342,0.378),timber)
  wood(carcass,[1.6,0.05,0.7],[0,0.105,0.012],0.002,0.7)
  const foot = new T.LatheGeometry([[0,0],[0.031,0],[0.036,0.006],[0.05,0.022],[0.054,0.04],[0.049,0.057],
    [0.036,0.067],[0.033,0.071],[0.042,0.074],[0.043,0.083],[0,0.083]].map(point => new T.Vector2(...point)),28)
  for (const x of [-0.752,0.752]) for (const z of [-0.275,0.312]) carcass.add(foot,timber,[x,0,z])

  const leaves = [-1,1].map(side => {
    const hinge = k.group(root,[side*0.779,0,0.391])
    hinge.name = side === 1 ? 'rightLeaf' : 'leftLeaf'
    const door = k.group(hinge,[0,0,-0.054])
    const parts = assembly(k,door,'door')
    const dx = -0.389*side, face = 0.0655
    // Mortised stiles and rails surround loose panels set below the face.
    for (const x of [-0.342,0.342]) wood(parts,[0.088,1.791,0.0575],[dx+x,1.073,0.0368],0.0045)
    for (const [y,h] of [[0.241,0.126],[1.059,0.116],[1.914,0.108]]) wood(parts,[0.6,h,0.0535],[dx,y,0.0368],0.0035)
    for (const [low,high] of [[0.304,1.001],[1.117,1.86]]) {
      const y = (low+high)/2, h = high-low
      wood(parts,[0.606,h+0.012,0.018],[dx,y,0.032],0.001,0.75)
      parts.add(field(0.596,h,0.017),timber,[dx,y,0.0415])
      // A narrow bead catches the light around the recess.
      for (const s of [-1,1]) {
        wood(parts,[0.009,h,0.014],[dx+s*0.2945,y,0.053],0.0035,1.15)
        wood(parts,[0.58,0.009,0.014],[dx,y+s*(h/2-0.0045),0.053],0.0035,1.15)
      }
    }
    for (const y of [0.372,1.063,1.78]) {
      for (let i=-2;i<=2;i++) metal(i%2 ? carcass : parts,cylinder(0.0085,0.0205),
        i%2 ? [side*0.779,y+i*0.0215,0.391] : [0,y+i*0.0215,0.054])
      for (const s of [-1,1]) metal(parts,new T.SphereGeometry(0.0075,14,10),[0,y+s*0.0585,0.054])
      metal(parts,plate(0.036,0.106,0.0024),[-side*0.026,y,face+0.0009])
      for (const dy of [-0.036,0,0.036]) screw(parts,-side*0.029,y+dy,face+0.002)
      metal(carcass,plate(0.022,0.106,0.0024),[side*0.8,y,0.3848])
      for (const dy of [-0.036,0.036]) screw(carcass,side*0.803,y+dy,0.386,0.003)
    }
    // Pierced backplate, two turned posts and a drop pull with a cast grip.
    const x = -0.731*side, y = 1.311
    const shape = new T.Shape()
    shape.moveTo(0,-0.097)
    shape.bezierCurveTo(0.009,-0.085,0.024,-0.088,0.021,-0.068)
    shape.bezierCurveTo(0.013,-0.045,0.021,-0.02,0.021,0)
    shape.bezierCurveTo(0.021,0.02,0.013,0.045,0.021,0.068)
    shape.bezierCurveTo(0.024,0.088,0.009,0.085,0,0.097)
    shape.bezierCurveTo(-0.009,0.085,-0.024,0.088,-0.021,0.068)
    shape.bezierCurveTo(-0.013,0.045,-0.021,0.02,-0.021,0)
    shape.bezierCurveTo(-0.021,-0.02,-0.013,-0.045,-0.021,-0.068)
    shape.bezierCurveTo(-0.024,-0.088,-0.009,-0.085,0,-0.097)
    metal(parts,new T.ExtrudeGeometry(shape,{depth:0.0014,bevelSize:0.0009,bevelThickness:0.0009,bevelSegments:2,curveSegments:9}),
      [x,y,face])
    for (const s of [-1,1]) {
      metal(parts,new T.LatheGeometry([[0,0],[0.0095,0],[0.0095,0.002],[0.005,0.005],[0.0046,0.017],[0.0074,0.021],
        [0.0074,0.026],[0.004,0.029],[0,0.029]].map(point => new T.Vector2(...point)),18),[x,y+s*0.047,face+0.002],front)
      screw(parts,x,y+s*0.079,face+0.0024,0.0028)
    }
    const bail = new T.CatmullRomCurve3([[0,0.047,0.024],[0,0.04,0.034],[0,0.021,0.041],[0,0,0.043],
      [0,-0.021,0.041],[0,-0.04,0.034],[0,-0.047,0.024]].map(point => new T.Vector3(...point)))
    metal(parts,new T.TubeGeometry(bail,28,0.0042,9),[x,y,face])
    metal(parts,new T.SphereGeometry(0.0069,16,12).scale(1,2.6,1),[x,y,face+0.043])
    metal(parts,cylinder(0.0032,0.0012),[x,y+0.007,face+0.0026],front,black)
    metal(parts,plate(0.0032,0.012,0.0012),[x,y,face+0.0026],undefined,iron)
    parts.finish()
    // The closed face matches the former carcass front to within a centimeter.
    return new LeafCollider(k.world,hinge,[0.772,1.791,0.065],[dx,1.073,-0.0185])
  })
  carcass.finish()
  k.collider(root,[1.672,2.062,0.677],[0,1.031,-0.004])
  return { leaves,
    // Advance both leaves together in short arcs and stop at the first body.
    turn(progress, bodies = []) {
      const start = leaves[1].hinge.rotation.y, end = 1.46*progress
      const steps = Math.max(1,Math.ceil(Math.abs(end-start)/0.02))
      for (let i=1;i<=steps;i++) {
        const angle = start+(end-start)*i/steps
        if (bodies.length && leaves.some((leaf,n) => leaf.blocked(n ? angle : -angle,bodies))) return false
      }
      leaves.forEach((leaf,n) => leaf.apply(n ? end : -end))
      return true
    },
  }
}

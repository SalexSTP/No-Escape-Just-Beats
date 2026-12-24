import * as T from 'three'
import { flat, front } from './BuildKit.js'

// Cross-sections of a sewn pattern, in millimetres. Offset each section
// along the depth axis to put the weight on the haunches and curve the paws.
function plush(k, parent, sections, pos, mat, rot) {
  const shape = new T.CatmullRomCurve3(sections.map(([r,y,z])=>new T.Vector3(r,y,z)))
  const points = shape.getPoints(sections.length*2)
  const geo = new T.LatheGeometry(points.map(p=>new T.Vector2(p.x,p.y)),24)
  const v = geo.attributes.position
  for (let i=0;i<v.count;i++) {
    const p = points[i%points.length]
    v.setZ(i,v.getZ(i)*0.82+p.z)
  }
  geo.computeVertexNormals()
  return k.mesh(parent,geo,mat,pos,rot)
}

function teddy(shelf,k) {
  const {group,material,oval,cord,ring} = k
  const bear = group(shelf,[-0.789,0.118,0.08],[0,-0.09,0])
  bear.scale.setScalar(0.001)
  const fur = k.worn(material('plush',0xb1784e),'plush'), biscuit = k.worn(material('plush',0xf3cb98),'plush')
  const seam = material('fabric',0x77412b), thread = material('fabric',0x3e241a)
  plush(k,bear,[[0,0,0],[61,6,0],[84,36,0],[83,74,6],[67,123,3],[56,150,0],
    [76,163,6],[95,191,9],[96,228,7],[78,260,5],[43,278,3],[0,283,3]],[0,0,0],fur)
  oval(bear,[48,57,15],[0,78,59],biscuit,[-0.16,0,0])
  const head = group(bear,[0,202,9],[0,0,-0.065])
  for (const sign of [-1,1]) {
    const ear = group(head,[sign*73,53,0],[0,sign*0.32,0])
    oval(ear,[35,35,20],[0,0,0],fur)
    oval(ear,[23,24,7],[0,0,15],biscuit)
    ring(ear,25,5,[0,0,15],fur)
    const eye = [sign*36,18,72]
    oval(head,[9,10,7],eye,material('glass',0x241811))
    oval(head,[2,2,1],[eye[0]-2,21,78],k.cream)
    const arm = group(bear,[sign*67,139,3],[-0.64,0,sign*0.39])
    plush(k,arm,[[0,-107,10],[24,-98,10],[31,-76,4],[28,-43,0],[32,-10,0],[25,8,1],[0,17,1]],[0,0,0],fur)
    const leg = group(bear,[sign*56,43,43],[1.37,sign*0.2,0])
    plush(k,leg,[[0,-45,0],[42,-20,0],[43,17,0],[39,54,1],[44,85,0],[37,103,0],[0,111,0]],[0,0,0],fur)
    oval(leg,[33,7,30],[0,106,0],biscuit)
    ring(leg,33,1.3,[0,105,0],seam,flat)
    cord(head,[[sign*14,78,8],[sign*22,73,30],[sign*50,51,48],[sign*63,21,60],[sign*67,-8,57],[sign*55,-35,53]],1.15,seam)
  }
  oval(head,[52,34,27],[0,-15,75],biscuit)
  plush(k,head,[[0,-11,0],[12,-4,0],[16,5,0],[12,10,0],[0,11,0]],[0,-5,100],thread)
  cord(head,[[0,-11,102],[0,-23,102],[-8,-27,100],[-16,-24,99]],1.4,thread)
  cord(head,[[0,-23,102],[8,-27,100],[16,-24,99]],1.4,thread)
  const scarf = material('fabric',0x923729)
  ring(bear,57,8,[0,150,0],scarf,flat)
  for(const sign of [-1,1]) oval(bear,[21,13,7],[sign*17,147,62],scarf,[0,0,sign*0.22])
  oval(bear,[10,11,9],[0,147,67],scarf)
}

function car(shelf,k,i) {
  const {group,mesh,box,cylinder,ring,turned,material,steel,black} = k
  const body = group(shelf,[-0.336+i*0.438,0.118,0.099],[0,0.20,0])
  body.scale.setScalar(0.001)
  const paint = k.worn(material('paint',i ? 0xf3af22 : 0xd33828),'toy')
  const tint = material('glass',0x375364)
  const outline = new T.Shape()
  outline.moveTo(-145,37)
  outline.quadraticCurveTo(-157,93,-131,101)
  outline.lineTo(-93,106)
  outline.bezierCurveTo(-62,149,-54,156,-27,157)
  outline.lineTo(22,157)
  outline.bezierCurveTo(45,157,48,145,85,109)
  outline.quadraticCurveTo(151,105,151,82)
  outline.lineTo(150,37)
  for (const x of [91,-91]) {
    outline.lineTo(x+46,37)
    outline.lineTo(x+46,42)
    outline.absarc(x,42,46,0,Math.PI,false)
    outline.lineTo(x-46,37)
  }
  outline.closePath()
  const shell = new T.ExtrudeGeometry(outline,{depth:116,bevelThickness:6,bevelSize:4,bevelSegments:3,curveSegments:8})
  const {position,uv} = shell.attributes
  for(let n=0;n<position.count;n++) {
    uv.setXY(n,(position.getX(n)+160)/320,(position.getY(n)-30)/134)
  }
  mesh(body,shell,paint,[0,0,-58])
  for (const sign of [-1,1]) {
    for(const points of [[[-80,109],[-52,144],[-42,148],[-16,148],[-16,109]],
      [[-7,109],[-7,148],[25,148],[35,144],[72,109]]]) {
      const window = new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
      mesh(body,new T.ExtrudeGeometry(window,{depth:1,bevelSize:1,bevelThickness:1,bevelSegments:1}),tint,[0,0,sign*64-0.5])
    }
    box(body,[17,4,3],[7,99,sign*65],steel,1)
    box(body,[10,14,132],[sign*151,50,0],steel,4)
    for (const x of [-91,91]) {
      const wheel = group(body,[x,39,sign*53],sign<0?[0,Math.PI,0]:null)
      turned(wheel,[[0,-16],[33,-16],[38,-12],[39,-8],[39,9],[37,14],[32,16],[22,16],[20,13],[0,13]],[0,0,0],black,front)
      cylinder(wheel,21,5,[0,0,15],steel,front)
      ring(wheel,15,2,[0,0,18],k.iron)
      cylinder(wheel,8,5,[0,0,19],paint,front)
    }
    cylinder(body,10,7,[151,78,sign*41],k.cream,[0,0,-Math.PI/2])
    box(body,[7,18,14],[-150,78,sign*46],material('plastic',0x971f18),3)
  }
  // Match the glass to the same Bezier roof lines as the die-cast shell.
  for (const [sign,points] of [[-1,[[-93,106],[-62,149],[-54,156],[-27,157]]],
    [1,[[22,157],[45,157],[48,145],[85,109]]]]) {
    const curve = new T.CubicBezierCurve(...points.map(([x,y])=>new T.Vector2(x,y)))
    const vertices = [], faces = []
    for (let n=0;n<=8;n++) {
      const t = 0.075+0.094*n
      const tangent = curve.getTangent(t)
      const p = curve.getPoint(t).addScaledVector(new T.Vector2(-tangent.y,tangent.x),4.6)
      const width = 52 + sign*(n-4)*0.6
      vertices.push(p.x,p.y,-width,p.x,p.y,width)
      const a = n*2
      if (n) faces.push(a-2,a-1,a,a,a-1,a+1)
    }
    const glass = new T.BufferGeometry()
    glass.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    glass.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(36),2))
    glass.setIndex(faces)
    glass.computeVertexNormals()
    mesh(body,glass,tint,[0,0,0])
  }
  box(body,[5,16,50],[153,74,0],black,2)
}

export function shelfToys(shelf,k,colors) {
  const decor = k.group(shelf)
  for (const x of [-0.789,-0.336,0.102,0.655]) k.contact(shelf,0.46,0.33,[x,0.119,0.107])
  teddy(decor,k)
  car(decor,k,0)
  car(decor,k,1)
  const stack = k.group(decor,[0.655,0.118,0.05])
  k.turned(stack,[[0,0],[0.123,0],[0.134,0.006],[0.135,0.019],[0.13,0.026],[0.022,0.026],
    [0.018,0.263],[0.015,0.271],[0,0.275]],[0,0,0],k.worn(k.oak,'timber'))
  colors.forEach((mat,i)=>{
    const r = 0.129-0.02*i
    k.turned(stack,[[0.025,0.005],[0.032,0],[r-0.024,0],[r-0.01,0.004],[r-0.002,0.014],[r,0.026],
      [r-0.002,0.038],[r-0.01,0.048],[r-0.024,0.052],[0.032,0.052],[0.025,0.047],[0.025,0.005]],
      [0,0.026+i*0.052,0],k.worn(mat,'toy'))
  })
  k.batchProp(decor)
}

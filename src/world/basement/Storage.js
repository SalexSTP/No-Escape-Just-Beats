import { Shape, ExtrudeGeometry } from 'three'
import { boxSlots, boxColors } from './Layout.js'
import { front, flat } from './BuildKit.js'

export function storage(scene, south, k, cartons = boxColors, placements) {
  const { group, material, box, cylinder, ring, label, register, brass, iron, steel, black } = k
  const oak = k.worn(k.oak,'timber'), walnut = k.worn(k.walnut,'timber')
  const root = group(south, [-2.114, 0, 0.428])
  register(root, 'storage.cabinet', 'Locked cabinet', 'Both doors are secured with a combination padlock.', 'cabinet')
  k.collider(root, [1.672, 2.062, 0.737], [0, 1.031, 0.026])
  k.contact(root, 2.66, 1.28, [0, 0.003, 0.138])
  const wood = k.worn(material('wood', 0x966041),'timber')
  box(root, [1.53, 1.836, 0.055], [0, 1.061, -0.317], walnut)
  for (const y of [0.151, 0.603, 1.057, 1.51, 1.965]) box(root, [1.517, 0.047, 0.601], [0, y, 0.005], oak)
  for (const y of [0.123, 2.014]) box(root, [1.692, 0.089, 0.776], [0, y, 0.02], walnut, 0.015)
  for (const side of [-1, 1]) {
    const x = side * 0.789
    box(root, [0.081, 1.842, 0.655], [x, 1.074, -0.012], wood, 0.007)
    for (const z of [-0.275, 0.283]) box(root, [0.112, 0.09, 0.112], [x * 0.92, 0.045, z], walnut, 0.009)
    k.contact(root, 0.47, 0.48, [x * 0.92, 0.002, 0.283])
    const door = group(root, [side * 0.779, 0, 0.337])
    door.name = side === 1 ? 'rightLeaf' : 'leftLeaf'
    const dx = -0.389 * side
    box(door, [0.772, 1.791, 0.06], [dx, 1.073, 0], wood, 0.008)
    for (const y of [0.607, 1.511]) {
      box(door, [0.63, 0.777, 0.024], [dx, y, 0.038], walnut, 0.009)
      box(door, [0.564, 0.712, 0.029], [dx, y, 0.051], wood, 0.012)
    }
    for (const y of [0.372, 1.063, 1.78]) {
      box(door, [0.121, 0.093, 0.015], [-side * 0.014, y, 0.036], brass, 0.005)
      cylinder(door, 0.014, 0.14, [0, y, 0.054], brass)
    }
    const handle = -0.709 * side
    for (const y of [1.227, 1.398]) cylinder(door, 0.018, 0.072, [handle, y, 0.079], brass, front)
    cylinder(door, 0.014, 0.205, [handle, 1.311, 0.12], brass)
  }
  const hasp = box(root, [0.319, 0.074, 0.036], [0, 1.051, 0.399], iron, 0.006)
  hasp.name = 'hasp'
  const lock = group(root, [0, 0.943, 0.46])
  register(lock, 'storage.padlock', 'Combination padlock', 'A heavy brass lock with three mechanical number wheels.', 'lock')
  ring(lock, 0.065, 0.012, [0, 0.067, 0], steel, null, Math.PI)
  for (const x of [-0.065,0.065]) cylinder(lock,0.012,0.029,[x,0.057,0],steel)
  box(hasp,[0.037,0.022,0.087],[0,0.009,0.044],steel,0.004)
  box(lock, [0.202, 0.143, 0.082], [0, -0.006, 0], brass, 0.019)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.054
    box(lock,[0.049,0.093,0.009],[x,0,0.042],black,0.003)
    const wheel = group(lock,[x,0,0.012])
    wheel.name = 'wheel' + (i + 2)
    for (let digit = 0; digit < 10; digit++) {
      const angle = digit * Math.PI / 5
      const facet = group(wheel,[0,-0.052*Math.sin(angle),0.052*Math.cos(angle)],[angle,0,0])
      box(facet,[0.043,0.033,0.006],[0,0,0],iron,0.001)
      label(facet,0.04,0.031,[0,0,0.0035],String(digit),'#24221e','#ffefcc')
    }
  }
  for (const x of [-0.09,0.09]) box(lock,[0.014,0.004,0.004],[x,0,0.042],black)
  const note = label(root, 0.273, 0.272, [-0.365, 1.359, 0.406], 'STOCK CHECK\nRed boxes\nBlue boxes\nYellow boxes', '#efd89b', '#302825', [0, 0, -0.095])
  register(note, 'storage.countingNote', 'Stock check', 'The packing list mentions red, blue and yellow cartons. The quantities are blank.', 'note')
  const pin = cylinder(root, 0.014, 0.015, [-0.355, 1.477, 0.41], iron, front)
  root.getObjectByName('leftLeaf').attach(note)
  root.getObjectByName('leftLeaf').attach(pin)
  // A weighted oval foot and a continuous cast cradle around the vertical swivel.
  const stand = group(root,[0.05,1.0805,-0.103])
  const patina = k.worn(material('steel',0x7b7870),'pipe')
  const agedBrass = k.worn(brass,'pipe')
  k.contact(stand,0.36,0.24,[0,0.0007,0])
  k.turned(stand,[[0,0],[0.107,0],[0.115,0.003],[0.119,0.008],[0.118,0.012],
    [0.114,0.015],[0.104,0.016],[0.1,0.02],[0.088,0.023],[0.048,0.026],
    [0.034,0.03],[0,0.03]],[0,0,0],patina,null,48).scale.z = 0.65
  ring(stand,0.115,0.0016,[0,0.014,0],agedBrass,flat).scale.y = 0.65
  k.turned(stand,[[0,0.029],[0.033,0.029],[0.03,0.035],[0.022,0.038],
    [0.017,0.045],[0,0.045]],[0,0,0],agedBrass)
  const mirror = group(stand,[0,0.1665,0])
  register(mirror,'storage.mirror','Inspection mirror','','tool',false)
  const casting = new Shape()
  casting.moveTo(-0.19,0)
  casting.quadraticCurveTo(-0.19,0.019,-0.176,0.007)
  casting.lineTo(-0.176,-0.084)
  casting.quadraticCurveTo(-0.176,-0.105,-0.155,-0.105)
  casting.lineTo(0.155,-0.105)
  casting.quadraticCurveTo(0.176,-0.105,0.176,-0.084)
  casting.lineTo(0.176,0.007)
  casting.quadraticCurveTo(0.19,0.019,0.19,0)
  casting.lineTo(0.19,-0.081)
  casting.quadraticCurveTo(0.19,-0.118,0.151,-0.118)
  casting.quadraticCurveTo(0,-0.124,-0.151,-0.118)
  casting.quadraticCurveTo(-0.19,-0.118,-0.19,-0.081)
  casting.closePath()
  const cast = (parent,outline,depth,z,finish,bevel) => {
    const geo = new ExtrudeGeometry(outline,{depth,curveSegments:18,bevelSegments:3,
      bevelSize:bevel,bevelThickness:bevel})
    k.mesh(parent,geo,finish,[0,0,z])
  }
  cast(mirror,casting,0.019,-0.0095,patina,0.0016)
  const frame = group(mirror,[0,0,0],[-0.18,0,0])
  frame.name = 'mirrorFrame'
  const outline = (x,y,r) => {
    const s = new Shape()
    s.moveTo(-x+r,-y)
    s.lineTo(x-r,-y); s.quadraticCurveTo(x,-y,x,-y+r)
    s.lineTo(x,y-r); s.quadraticCurveTo(x,y,x-r,y)
    s.lineTo(-x+r,y); s.quadraticCurveTo(-x,y,-x,y-r)
    s.lineTo(-x,-y+r); s.quadraticCurveTo(-x,-y,-x+r,-y)
    return s
  }
  const rim = outline(0.17,0.096,0.009)
  rim.holes.push(outline(0.162,0.0885,0.005))
  cast(frame,rim,0.012,-0.009,steel,0.0012)
  box(frame,[0.335,0.186,0.005],[0,0,-0.0125],patina,0.002)
  box(frame,[0.324,0.177,0.007],[0,0,-0.0038],material('glass',0x80969c),0.002)
  for (const sign of [-1,1]) {
    const hinge = group(mirror,[sign*0.17,0,0],[0,0,-sign*Math.PI/2])
    k.turned(hinge,[[0,0],[0.008,0],[0.008,0.02],[0.013,0.022],[0.013,0.025],
      [0.011,0.028],[0.007,0.029],[0,0.029]],[0,0,0],agedBrass)
    cylinder(hinge,0.005,0.001,[0,0.029,0],iron)
    box(hinge,[0.008,0.0006,0.001],[0,0.0296,0],black)
    k.screw(mirror,sign*0.183,0,0.011,0.0045)
  }
  // The printed face is against the back of the front rail, facing into the cabinet.
  box(root,[1.49,0.161,0.026],[0,1.406,0.23],walnut,0.003)
  const clue = box(root,[0.18,0.076,0.002],[0,1.4,0.216],material('paper',0xecd5a2))
  register(clue,'storage.reversedClue','Paper','','clue',false)

  const colors = { red: 0xc23427, yellow: 0xffbb27, blue: 0x276bb7 }
  const tape = material('cardboard', 0xd5b179)
  for (const [i, color] of cartons.entries()) {
    const slot = boxSlots[placements?.[i] ?? i]
    const carton = group(scene, slot, [0, slot[0] < 0 ? Math.PI / 2 : -Math.PI / 2, 0])
    carton.name = 'carton.' + color
    const paper = k.worn(material('cardboard', colors[color]),'carton')
    k.solid(carton, [0.47, 0.375, 0.486], [0, 0.1875, 0], paper, 0.008)
    for (const x of [-0.117, 0.117]) box(carton, [0.23, 0.011, 0.481], [x, 0.379, 0], paper, 0.003)
    box(carton, [0.072, 0.003, 0.49], [0, 0.386, 0], tape)
    box(carton, [0.072, 0.133, 0.005], [0, 0.32, 0.244], tape)
    label(carton, 0.174, 0.084, [-0.11, 0.139, 0.244], '↑↑   FRAGILE\nSTUDIO ESSENTIALS','#dbc5a1','#544236')
    label(carton, 0.082, 0.042, [0.123, 0.241, 0.245], 'MR. X', '#393432', '#deceaa')
    if (!slot[1]) k.contact(carton, 0.85, 0.89, [0, 0.002, 0])
  }
}

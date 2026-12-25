import { fray } from './Weathering.js'
import * as T from 'three'
import { InteractiveDoor } from '../../interactions/InteractiveDoor.js'
import { doorId } from './Layout.js'
import { flat, front } from './BuildKit.js'

function securityLeaf(pivot, south, k) {
  const { box, cylinder, iron, steel, black, label, material, group } = k
  const leaf = group(pivot, [0.505, 0, 0.0425], [0, Math.PI, 0])
  box(leaf, [1.01, 2.11, 0.085], [0, 1.055, 0], k.worn(material('paint', 0x4d6265),'door'), 0.009)
  const { screw, turned, cord } = k
  const enamel = material('paint',0x405156)
  for (const x of [-0.498,0.498]) box(leaf,[0.012,2.1,0.012],[x,1.055,0.043],black,0.003)
  // Folded steel channels with rolled shoulders and bolted hinge straps.
  const profile = new T.Shape()
  profile.moveTo(-0.049,0)
  for (const [y,z] of [[-0.049,0.007],[-0.037,0.007],[-0.028,0.024],[0.028,0.024],
    [0.037,0.007],[0.049,0.007],[0.049,0],[-0.049,0]]) profile.lineTo(y,z)
  const channel = new T.ExtrudeGeometry(profile,{depth:0.968,bevelEnabled:false})
  channel.rotateX(Math.PI/2).rotateZ(Math.PI/2)
  for (const y of [0.14, 0.77, 1.97]) {
    k.mesh(leaf,channel,enamel,[-0.484,y,0.0423])
    for (const x of [-0.427,-0.305,0.305]) {
      cylinder(leaf,0.018,0.003,[x,y,0.067],iron,front)
      screw(leaf,x,y,0.0685,0.013)
    }
    box(leaf,[0.154,0.116,0.019],[0.415,y,0.075],steel,0.006)
    for (const x of [0.359,0.456]) for (const dy of [-0.035,0.035]) screw(leaf,x,y+dy,0.0845,0.009)
    for (const i of [-1,0,1]) {
      turned(leaf,[[0,-0.03],[0.023,-0.03],[0.026,-0.027],[0.026,0.027],[0.023,0.03],[0,0.03]],
        [0.497,y+i*0.063,0.079],i ? steel : iron,null,16)
    }
    box(south,[0.069,0.057,0.014],[0.541,y+0.005,0.058],iron,0.004)
    screw(south,0.558,y+0.005,0.065,0.009)
    cylinder(leaf,0.016,0.194,[0.497,y,0.079],steel)
  }
  for (const x of [-0.42,0.42]) box(leaf,[0.055,0.53,0.014],[x,0.455,0.049],enamel,0.004)
  box(south,[0.069,0.102,0.027],[-0.549,1.015,0.066],iron,0.005)
  for (const y of [0.977,1.053]) screw(south,-0.548,y,0.0795,0.007)
  const lock = group(leaf,[-0.39,1.07,0.042])
  box(lock,[0.194,0.402,0.014],[0,0,0.006],black,0.006)
  box(lock,[0.182,0.389,0.062],[0,0,0.041],iron,0.012)
  box(lock,[0.159,0.365,0.008],[0,0,0.075],steel,0.004)
  for (const x of [-0.061,0.061]) for (const y of [-0.162,0.162]) screw(lock,x,y,0.079,0.008)
  for (const y of [-0.113,0.113]) {
    turned(lock,[[0,0],[0.037,0],[0.037,0.006],[0.033,0.01],[0.024,0.012],[0.023,0.023],[0,0.023]],
      [0,y,0.078],iron,front)
  }
  cord(lock,[[0,-0.113,0.094],[0,-0.113,0.126],[0,-0.103,0.147],[0,-0.081,0.156],
    [0,0,0.156],[0,0.081,0.156],[0,0.103,0.147],[0,0.113,0.126],[0,0.113,0.094]],0.018,steel)
  // The passage side shares the handle assembly and through-bolted rails.
  const pull=lock.clone()
  pull.rotation.y=Math.PI
  pull.position.z=-0.042
  leaf.add(pull)
  for(const y of [0.14,0.77,1.97]){
    const rail=group(leaf,[0,y,-0.0423],[0,Math.PI,0])
    k.mesh(rail,channel,enamel,[-0.484,0,0])
    for(const x of [-0.427,-0.305,0.305,0.427]) screw(rail,x,0,0.024,0.013)
  }
  box(leaf,[0.052,0.079,0.049],[-0.502,1.01,0.066],iron,0.006)
  box(leaf, [0.74, 0.31, 0.015], [0, 1.594, 0.049], black, 0.004)
  label(leaf, 0.71, 0.097, [0, 1.682, 0.058], 'WARNING', '#ffbe28')
  label(leaf, 0.71, 0.156, [0, 1.552, 0.058], 'THREE FAILED ATTEMPTS WILL\nACTIVATE THE FLOOD SYSTEM.')
  box(leaf, [0.174, 0.046, 0.044], [-0.472, 1.01, 0.081], steel, 0.003).name = 'bolt'
}

export function securityDoor(scene, south, k, world, interactions, inspect) {
  const { box, solid, cylinder, iron, steel, black, label, material, group, register } = k
  for (const sign of [-1, 1]) solid(south, [0.08, 2.12, 0.245], [sign * 0.55, 1.06, -0.07], iron, 0.006)
  solid(south, [1.18, 0.08, 0.245], [0, 2.16, -0.07], iron, 0.006)
  // InteractiveDoor's pivot is in world space. Decorate the north face in local coordinates.
  const pivot = group(scene, [-0.505, 0.005, 2.98])
  pivot.name = doorId
  const door = new InteractiveDoor(world, pivot, 1.01, 2.11, 0.085, interactions, doorId)
  door.locked = true
  door.open = door.target.use
  const description = 'The door is locked.'
  const show = () => inspect?.({ name: 'Security door', description })
  Object.assign(door.target, {
    name: 'Security door', description, prompt: 'Inspect locked door', puzzle: 'exit',
    use: show, inspect: show, inspectable: true,
  })
  securityLeaf(pivot, south, k)
  const { screw } = k
  // Flush sill through the existing opening. The passage continues at Z = 3.2.
  solid(south, [1.18, 0.15, 0.2], [0, -0.075, -0.1], iron)
  const pad = group(south, [-0.803, 1.18, 0.05])
  register(pad, 'exit.keypad', 'Security keypad', 'Ten digits and two function keys. This panel controls the basement lock.', 'keypad')
  box(pad, [0.285, 0.465, 0.087], [0, 0, 0], iron, 0.019)
  box(pad, [0.254, 0.423, 0.012], [0, 0, 0.048], steel, 0.004)
  box(pad,[0.225,0.077,0.005],[0,0.151,0.053],black,0.002)
  for (const x of [-0.119,0.119]) for (const y of [-0.201,0.201]) screw(pad,x,y,0.054,0.005)
  const display = label(pad, 0.212, 0.064, [0, 0.151, 0.056], 'LOCKED', '#171714', '#ffaf45')
  register(display, 'exit.display', 'Keypad display', 'LOCKED. No entry has been made.', 'display')
  const indicators = group(pad, [0, 0.091, 0.055])
  register(indicators, 'exit.statusLights', 'Lock indicators', '', 'indicator')
  box(indicators, [0.207, 0.029, 0.006], [0, 0, 0], black)
  for (let i = -1; i <= 1; i++) {
    const lens = material('plastic',0x222522).clone()
    cylinder(indicators, 0.01, 0.007, [i * 0.07, 0, 0.005], lens, front).name = 'status' + i
  }
  for (const [i, key] of ['1','2','3','4','5','6','7','8','9','CLEAR','0','ENTER'].entries()) {
    const x = (i % 3 - 1) * 0.077, y = 0.033 - Math.floor(i / 3) * 0.067
    const button = group(pad, [x, y, 0.064])
    button.name = 'key-' + key
    box(button, [0.071, 0.059, 0.026], [0, 0, 0], black, 0.006)
    label(button, 0.065, 0.048, [0, 0, 0.014], key, '#222227', key === 'ENTER' ? '#9dffc1' : key === 'CLEAR' ? '#ff8b67' : '#ffffff')
  }
  cylinder(south, 0.012, 0.86, [-0.81, 1.84, 0.026], steel)
  box(south, [0.25, 0.22, 0.094], [-0.81, 1.92, 0.05], iron, 0.01)
  k.ring(south,0.081,0.008,[-0.81,1.92,0.099],steel)
  for (const dx of [-0.095,0.095]) for (const dy of [-0.085,0.085]) screw(south,-0.81+dx,1.92+dy,0.097)
  k.oval(south, [0.076, 0.079, 0.062], [-0.81, 1.92, 0.095], material('glass', 0xd01d11)).name = 'alarmLens'
  box(south, [0.286, 0.08, 0.016], [-0.81, 1.755, 0.043], black, 0.004)
  label(south, 0.277, 0.074, [-0.81, 1.755, 0.052], 'FLOOD ALARM', '#ad3022', '#ffffff')
  return door
}

function weave(ctx, w, h, random) {
  ctx.fillStyle = '#7b3326'
  ctx.fillRect(0, 0, w, h)
  const gold = '#c49a61', dark = '#223940', red = '#9b4832'
  function diamond(x, y, radius, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x - radius, y)
    ctx.lineTo(x, y + radius)
    ctx.lineTo(x + radius, y)
    ctx.lineTo(x, y - radius)
    ctx.fill()
  }
  for (const [i, color] of [gold, red, dark, dark, gold, dark, red].entries()) {
    ctx.strokeStyle = color
    ctx.lineWidth = i === 2 ? 40 : 7
    const a = i * 14 + 11
    ctx.strokeRect(a, a, w - 2 * a, h - 2 * a)
  }
  for (let x = 56; x < w - 30; x += 38) for (const y of [47, h - 47]) diamond(x, y, 13, gold)
  for (let y = 85; y < h - 60; y += 38) for (const x of [47, w - 47]) diamond(x, y, 13, gold)
  for (let x = 119; x < w - 105; x += 36) for (let y = 129; y < h - 110; y += 36) diamond(x, y, 7, '#ac6243')
  for (const x of [w / 2 - 270, w / 2, w / 2 + 270]) {
    const scale = x === w / 2 ? 1 : 0.56
    for (const [i, r] of [211, 198, 180, 155, 144, 116, 95, 78, 64, 32, 25].entries()) {
      diamond(x, h / 2, r * scale, [gold, dark, red, gold, dark][i % 5])
    }
    for (let i = -3; i <= 3; i++) for (const sign of [-1, 1]) {
      diamond(x + i * 50 * scale, h / 2 + sign * (217 - Math.abs(i * 50)) * scale, scale * 19, gold)
    }
  }
  ctx.fillStyle = '#25171733'
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)
  for (let i = 0; i < 80000; i++) {
    ctx.fillStyle = random() < 0.5 ? '#200e0a40' : '#ffecc62f'
    ctx.fillRect(random() * w, random() * h, 1, random() * 5)
  }
  fray(ctx,w,h)
}

export function rug(scene, k) {
  const mat = k.ink('woven', 1024, 736, weave)
  mat.side = T.DoubleSide
  mat.roughness = 1
  mat.bumpMap = mat.map
  mat.bumpScale = 0.002
  const geo = new T.PlaneGeometry(2.5, 1.8, 60, 42)
  const pos = geo.attributes.position
  const cloth = k.mesh(scene, geo, mat, [0, 0.012, 0], flat)
  cloth.castShadow = false
  k.register(cloth, 'center.rug', 'Worn rug', 'One corner curls up. Someone has moved this rug recently.', 'fabric')
  const initial = pos.array.slice()
  // Keep the original vertices so future lifts never accumulate displacement.
  function liftCorner(height) {
    for (let i = 0; i < pos.count; i++) {
      const x = initial[i * 3], y = initial[i * 3 + 1]
      const curl = Math.max(0, (x - y - 1.78) / 0.37)
      pos.setXYZ(i, x - height * curl ** 2 + Math.sin(y * 31) * 0.003, y + height * curl ** 2 + Math.sin(x * 35) * 0.004, height * curl ** 2)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  liftCorner(0.078)
  const note = k.box(scene, [0.18, 0.002, 0.117], [1.107, 0.004, 0.795], k.material('paper', 0xffe6ae))
  k.register(note, 'center.sequenceNote', 'Folded note', 'A folded page under the rug.', 'note', false)
  return liftCorner
}

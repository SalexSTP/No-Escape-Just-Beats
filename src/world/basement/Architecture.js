import { masonryKit } from './Weathering.js'
import * as T from 'three'
import { front, halfPi, sideways } from './BuildKit.js'

export function architecture(scene, k) {
  const { group, material, box, solid, cylinder, ring, collider, steel, iron, black, red, glow, contact } = k
  const concrete = material('concrete', 0xbeb9ac)
  const surface = masonryKit(concrete)
  const trim = material('paint', 0x354449)
  const copper = k.worn(material('rust', 0xad673f),'pipe')
  const north = group(scene, [0, 0, -3])
  const south = group(scene, [0, 0, 3], [0, Math.PI, 0])
  const east = group(scene, [3.5, 0, 0], [0, -halfPi, 0])
  const west = group(scene, [-3.5, 0, 0], [0, halfPi, 0])
  const floor = group(scene)
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
    surface(box(floor, [7 / 3 - 0.003, 0.16, 1.997], [x * 7 / 3, -0.08, z * 2], concrete, 0.002),'floor')
  }
  k.batchProp(floor)
  box(scene, [7, 0.02, 6], [0, -0.015, 0], black)
  collider(scene, [7, 0.2, 6], [0, -0.1, 0], {
    surfaceAt: p => Math.abs(p.x) < 1.25 && Math.abs(p.z) < 0.9 ? 'rug' : 'concrete',
  })
  surface(solid(scene, [7, 0.2, 6], [0, 2.7, 0], concrete),'ceiling')
  function wall(parent, x, length) {
    collider(parent, [length, 2.6, 0.2], [x, 1.3, -0.1])
    const slabs = group(parent)
    const offset = parent===north || parent===south ? 3.5 : 10
    const row = parent===south || parent===west ? 1 : 0
    const count = Math.ceil(length / 1.52), width = length / count
    box(parent, [length, 2.6, 0.04], [x, 1.3, -0.18], trim)
    for (let i = 0; i < count; i++) {
      const px = x - length / 2 + (i + 0.5) * width
      surface(box(slabs,[width-0.003,1.65,0.16],[px,1.775,-0.08],concrete,0.002),'walls',offset,row)
      surface(box(slabs,[width-0.003,0.95,0.16],[px,0.475,-0.08],concrete,0.002),'walls',offset,row)
      for (const sign of [-1, 1]) for (const y of [0.27, 1.13, 2.15]) {
        cylinder(parent, 0.013, 0.003, [px + sign * (width / 2 - 0.13), y, 0.001], trim, front)
      }
    }
    k.batchProp(slabs)
    box(parent, [length - 0.055, 0.025, 0.009], [x, 0.97, 0.005], copper)
    box(parent, [length - 0.055, 0.115, 0.045], [x, 0.058, 0.022], trim, 0.005)
    contact(parent, length * 1.45, 0.62, [x, 0.002, 0.06])
  }
  wall(north, 0, 7)
  wall(east, 0, 6)
  wall(west, 0, 6)
  for (const sign of [-1, 1]) wall(south, sign * 2.045, 2.91)
  surface(solid(south, [1.18, 0.4, 0.2], [0, 2.4, -0.1], concrete),'walls',3.5,1)
  for (const z of [-1.6, 1.6]) {
    box(scene, [7, 0.15, 0.18], [0, 2.525, z], concrete, 0.008)
    for (const x of [-3.41, 3.41]) solid(scene, [0.18, 2.45, 0.18], [x, 1.225, z], concrete)
  }
  const pipeSteel = k.worn(steel,'pipe'), valve = k.worn(red,'pipe')
  for (const x of [-2.98, -2.78, 3.16]) {
    const radius = x === -2.98 ? 0.068 : 0.043
    cylinder(scene, radius, 6, [x, 2.34, 0], x === -2.98 ? valve : pipeSteel, front)
    for (const z of [-2.7, -1.6, -0.35, 1.6, 2.74]) {
      cylinder(scene, radius + 0.015, 0.07, [x, 2.34, z], iron, front)
      for (const end of [-0.026,0.026]) cylinder(scene,radius+0.018,0.008,[x,2.34,z+end],steel,front)
      box(scene, [0.04, 0.21, 0.04], [x, 2.49, z], iron)
    }
  }
  for (const wall of [north, south]) {
    for (const y of [2.28, 2.36]) cylinder(wall, 0.016, 7, [0, y, 0.038], pipeSteel, sideways)
    for (let x = -3; x <= 3; x++) box(wall, [0.032, 0.17, 0.062], [x, 2.32, 0.034], iron, 0.006)
  }
  // Twin water risers with flanges and hand wheels.
  for (const x of [-0.46, -0.18]) {
    cylinder(west, 0.048, 2.6, [x, 1.3, 0.1], copper)
    for (const y of [0.18, 0.73, 1.21, 2.26]) cylinder(west, 0.069, 0.075, [x, y, 0.1], iron)
    const y = x === -0.46 ? 0.96 : 1.48
    cylinder(west, 0.032, 0.16, [x, y, 0.165], steel, front)
    const wheel = group(west,[x,y,0.235])
    const index = x === -0.46 ? 0 : 1
    wheel.userData.valve = index
    k.register(wheel,'water.valve'+index,'Valve','','valve',false)
    ring(wheel,0.103,0.013,[0,0,0],valve)
    cylinder(wheel,0.024,0.026,[0,0,0.012],valve,front)
    box(wheel,[0.012,0.029,0.004],[0,0.102,0.013],k.cream,0.002)
    box(west,[0.014,0.044,0.009],[x+0.132,y,0.202],steel,0.003)
    box(west,[0.12,0.015,0.009],[x+0.075,y,0.202],steel,0.003)
    for (let i = 0; i < 3; i++) box(wheel, [0.2, 0.013, 0.013], [0,0,0], valve, 0.004, [0, 0, i * Math.PI / 3])
  }
  collider(west, [0.55, 1.9, 0.24], [-0.32, 0.95, 0.12])
  cylinder(scene, 0.18, 0.006, [-2.66, 0.001, 0.47], steel)
  cylinder(scene, 0.151, 0.005, [-2.66, 0.003, 0.47], black)
  ring(scene,0.174,0.004,[-2.66,0.004,0.47],iron,[halfPi,0,0])
  for (const side of [-1,1]) {
    cylinder(scene,0.006,0.002,[-2.66+side*0.163,0.005,0.47],iron)
    box(scene,[0.008,0.001,0.0015],[-2.66+side*0.163,0.006,0.47],black)
  }
  for (let i = -5; i <= 5; i++) {
    box(scene, [2 * Math.sqrt(0.023 - (i * 0.026) ** 2), 0.006, 0.011], [-2.66, 0.007, 0.47 + i * 0.026], steel)
  }
  // Water-service enamel placard and an analog pressure gauge.
  k.label(west, 0.613, 0.139, [-0.38, 1.998, 0.17], '⚠   WATER SUPPLY', '#d99932')
  box(west, [0.631, 0.16, 0.037], [-0.38, 1.998, 0.15], iron, 0.005)
  cylinder(west, 0.127, 0.097, [-0.46, 1.464, 0.162], iron, front)
  cylinder(west, 0.108, 0.016, [-0.46, 1.464, 0.211], k.cream, front)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.386
    box(west, [0.006, 0.018, 0.004], [-0.46 - 0.088 * Math.sin(a), 1.464 + 0.088 * Math.cos(a), 0.22], iron, 0, [0, 0, a])
  }
  box(west, [0.011, 0.098, 0.005], [-0.442, 1.491, 0.225], red, 0, [0, 0, -0.62])
  // Slatted vent and a cool, high frosted light well.
  box(west, [1.05, 0.45, 0.07], [0.73, 1.99, 0.04], iron, 0.012)
  for (let i = -4; i <= 4; i++) box(west, [0.97, 0.018, 0.05], [0.73, 1.99 + i * 0.044, 0.082], steel, 0.003, [0.53, 0, 0])
  box(east, [1.92, 0.61, 0.103], [0, 1.98, 0.055], trim, 0.01)
  box(east, [1.78, 0.47, 0.02], [0, 1.98, 0.11], glow(0x9baecb))
  for (let i = -3; i <= 3; i++) box(east, [0.025, 0.5, 0.038], [i * 0.25, 1.98, 0.13], iron)
  for (let i = -2; i <= 2; i++) box(east, [1.82, 0.014, 0.06], [0, 1.98 + i * 0.082, 0.145], trim, 0.003, [0.45, 0, 0])

  // Original wall emblem above a cast iron radiator.
  const logo = k.ink('record', 768, 768, ctx => {
    ctx.translate(384, 384)
    function circle(r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    circle(383, '#241f21')
    for (let r = 370; r > 179; r -= 6) {
      circle(r, '#454046')
      circle(r - 2, '#19181e')
    }
    circle(175, '#df642d')
    ctx.textAlign = 'center'
    ctx.font = 'italic 900 190px Arial'
    ctx.fillStyle = '#ffdf93'
    ctx.fillText('MR. X', -10, 25, 590)
    ctx.font = 'bold 60px Arial'
    ctx.fillText('R E C O R D S', 0, 110)
  })
  cylinder(north, 0.61, 0.05, [0, 1.545, 0.04], iron, front)
  k.plane(north, 1.205, 1.205, [0, 1.545, 0.066], logo)
  contact(north, 1.66, 1.12, [0, 0.39, 0.004], [0, 0, 0])
  castRadiator(north,k,copper)
  collider(north, [1.23, 0.74, 0.24], [0, 0.37, 0.12])
  return { north, south, east, west }
}

function castRadiator(north,k,copper) {
  const {group,material,turned,cylinder,ring,contact,brass,iron} = k
  const body = group(north,[0,0,0.127])
  const enamel = k.worn(material('cast',0xe1d4b8),'cast')
  const column = [[0,0.1],[0.021,0.104],[0.034,0.119],[0.036,0.142],[0.036,0.173],
    [0.033,0.187],[0.03,0.192],[0.03,0.199],[0.026,0.207],[0.023,0.26],[0.023,0.56],
    [0.026,0.618],[0.03,0.624],[0.03,0.631],[0.036,0.65],[0.036,0.686],[0.032,0.708],
    [0.02,0.723],[0,0.728]]
  for (let i=-6;i<=6;i++) {
    const x=i*0.082
    for (const z of [-0.044,0.044]) turned(body,column,[x,0,z],enamel,null,12)
    for (const y of [0.156,0.671]) {
      const shoulder = cylinder(body,0.036,0.09,[x,y,0],enamel,front)
      shoulder.scale.z = 1.53
      cylinder(body,0.046,0.065,[x,y,0],enamel,sideways)
    }
  }
  for (const y of [0.156,0.671]) {
    cylinder(body,0.037,1.08,[0,y,0],enamel,sideways)
    for (const sign of [-1,1]) {
      turned(body,[[0,-0.015],[0.041,-0.015],[0.042,0],[0.034,0.006],[0.031,0.015],[0,0.015]],
        [sign*0.55,y,0],enamel,[0,0,-sign*Math.PI/2],12)
    }
  }
  for (const x of [-0.41,0.41]) {
    for (const z of [-0.044,0.044]) turned(body,[[0,0],[0.039,0],[0.038,0.014],[0.026,0.022],
      [0.018,0.063],[0.026,0.107],[0.028,0.13]],[x,0,z],enamel,null,12)
    contact(north,0.34,0.4,[x,0.002,0.137])
  }
  for (const side of [-1,1]) {
    const x=side*0.581
    cylinder(body,0.017,0.153,[x,0.077,0],copper)
    cylinder(body,0.031,0.064,[x,0.156,0],brass,sideways)
    cylinder(body,0.04,0.013,[x,0.007,0],iron)
  }
  cylinder(body,0.013,0.087,[0.581,0.208,0],brass)
  ring(body,0.042,0.007,[0.581,0.25,0],k.worn(k.red,'pipe'),[-Math.PI/2,0,0])
  for (const angle of [0,Math.PI/2]) k.box(body,[0.082,0.008,0.009],[0.581,0.25,0],k.red,0,[0,angle,0])
  // Identical sections stay as siblings for the room instancing pass.
}

export function lights(scene, k) {
  const { box, cylinder, iron, glow } = k
  const ambient = new T.HemisphereLight(0xffeddb, 0x75657b, 0.46)
  scene.add(ambient)
  const circuits = []
  const diffusers = []
  function fixture(mesh) {
    diffusers.push({ mesh, lit: mesh.material })
  }
  function point(color, pos, output, range, mains = true) {
    const light = new T.PointLight(color, output, range)
    light.position.set(...pos)
    scene.add(light)
    if (mains) circuits.push(light)
  }
  // Static room. Re-render the single shadow map only when quality changes.
  const key = new T.SpotLight(0xffd49a, 16, 8, 1.33, 0.32, 2)
  key.position.set(0.1, 2.31, 0.15)
  key.castShadow = true
  key.shadow.camera.near = 0.12
  key.shadow.normalBias = 0.008
  key.shadow.bias = -0.00015
  key.shadow.radius = 3
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  scene.add(key, key.target)
  cylinder(scene, 0.09, 0.13, [0, 2.535, 0], iron)
  cylinder(scene, 0.334, 0.115, [0, 2.443, 0], iron, null, 0.17)
  fixture(cylinder(scene, 0.315, 0.03, [0, 2.375, 0], glow(0xffedbc)))
  point(0xffbc75, [-1.54, 1.337, -2.385], 1.05, 2.85)
  point(0x8db7ff, [2.8, 1.85, -0.3], 5.2, 4.6, false)
  point(0xffb873, [0, 2.04, 2.34], 3.6, 3.7)
  point(0xffcd86, [0, 2.04, -2.22], 2.8, 3.1)
  for (const z of [-2.78, 2.78]) {
    box(scene, [0.86, 0.075, 0.22], [0, 2.24, z], iron, 0.024)
    fixture(box(scene, [0.77, 0.039, 0.17], [0, 2.184, z], glow(0xffedbd), 0.015))
  }
  circuits.push(key)
  const unlit = k.material('plastic',0x999b98)
  const reflection = scene.environmentIntensity
  let powered
  function setPower(on) {
    if (powered === on) return
    powered = on
    for (const light of circuits) light.visible = on
    for (const {mesh,lit} of diffusers) mesh.material = on ? lit : unlit
    ambient.color.setHex(on ? 0xffeddb : 0xb2cfff)
    ambient.groundColor.setHex(on ? 0x75657b : 0x647591)
    ambient.intensity = on ? 0.46 : 0.39
    scene.environmentIntensity = on ? reflection : reflection * 0.55
    key.shadow.needsUpdate = true
  }
  setPower(false)
  return { key, setPower }
}

import * as T from 'three'
import { flat, front, halfPi, sideways } from './BuildKit.js'
import { workbench } from './Workbench.js'

export function music(north, k) {
  const { group, box, cylinder, oval, ring, material, mesh, plane, contact, label, cord, register,
    steel, black, iron, cream, walnut, brass } = k
  const desk = workbench(north, k, 1.99, true)
  const radio = group(desk, [-0.337, 0.024, -0.02], [0, 0.1, 0])
  register(radio, 'music.radio', 'Old FM radio', 'A battered portable receiver. A sticker claims it belongs to the world’s next biggest DJ.', 'radio')
  const shell = material('paint', 0x9c3620)
  contact(desk, 0.94, 0.44, [-0.337, 0.002, -0.02])
  for (const x of [-0.254, 0.254]) {
    box(radio, [0.085, 0.044, 0.123], [x, -0.002, 0], black, 0.008)
    box(radio, [0.024, 0.19, 0.041], [x, 0.416, -0.045], steel, 0.009)
  }
  box(radio, [0.535, 0.042, 0.049], [0, 0.502, -0.045], black, 0.014)
  box(radio, [0.689, 0.37, 0.202], [0, 0.185, 0], shell, 0.027)
  box(radio, [0.655, 0.334, 0.024], [0, 0.185, 0.104], cream, 0.013)
  cylinder(radio, 0.144, 0.022, [-0.152, 0.184, 0.119], black, front)
  ring(radio, 0.145, 0.008, [-0.152, 0.184, 0.132], brass)
  for (let i = -10; i <= 10; i++) {
    box(radio, [0.005, Math.sqrt(0.0195 - (i * 0.013) ** 2) * 2, 0.005], [-0.152 + i * 0.013, 0.184, 0.133], iron)
  }
  const screen = group(radio, [0.158, 0.281, 0.121])
  screen.name = 'fmScale'
  box(screen, [0.286, 0.087, 0.012], [0, 0, 0], black, 0.005)
  label(screen, 0.262, 0.037, [0, 0.019, 0.007], 'FM     88    92    96    100    104    108', '#3c2a1e', '#ffde8a')
  for (let i = -18; i <= 18; i++) box(screen, [0.0016, i % 3 ? 0.01 : 0.021, 0.002], [i * 0.007, -0.014, 0.007], brass)
  const scope = group(radio,[0.078,0.156,0.121])
  box(scope,[0.119,0.077,0.012],[0,0,0],black,0.005)
  label(scope,0.105,0.061,[0,0,0.0065],'~','#18261c','#aecf9f').name = 'waveform'
  const dial = group(radio, [0.229, 0.157, 0.131])
  register(dial, 'music.radio.tuningDial', 'Tuning dial', 'A ribbed dial under the FM scale. The radio is quiet.', 'dial')
  k.turned(dial,[[0,-0.016],[0.067,-0.016],[0.068,-0.01],[0.068,0.026],
    [0.065,0.031],[0,0.031]],[0,0,0],iron,front,40)
  for (let n=0;n<40;n++) {
    const a=n*Math.PI/20
    box(dial,[0.004,0.003,0.032],[0.068*Math.sin(a),0.068*Math.cos(a),0.009],black,0,[0,0,-a])
  }
  ring(dial,0.055,0.0016,[0,0,0.041],brass)
  cylinder(dial, 0.058, 0.015, [0, 0, 0.033], steel, front)
  box(dial, [0.005, 0.031, 0.004], [0, 0.039, 0.041], black)
  label(radio, 0.294, 0.042, [0.156, 0.057, 0.118], "PROPERTY OF THE WORLD'S NEXT BIGGEST DJ.", '#f7be44')
  const antenna = group(radio, [-0.283, 0.354, -0.06], [0, 0, 0.4])
  cylinder(antenna, 0.007, 0.767, [0, 0.382, 0], steel, null, 0.003)
  oval(antenna, [0.009, 0.011, 0.009], [0, 0.764, 0], black)
  // Adjacent strips share the same tear profile. UVs follow the paper through rotations.
  const tear = (edge, j) => edge === 0 || edge === 3 ? 0 : Math.sin(j * 7.9 + edge) * 0.006
  const lines = ['My music', 'deserves its', 'own station.']
  for (let i = 0; i < 3; i++) {
    const shape = new T.Shape()
    for (let j = 0; j <= 24; j++) {
      const x = -0.08 + tear(i, j), y = j * 0.007 - 0.084
      if (j) shape.lineTo(x, y)
      else shape.moveTo(x, y)
    }
    for (let j = 24; j >= 0; j--) shape.lineTo(0.08 + tear(i + 1, j), j * 0.007 - 0.084)
    const geo = new T.ShapeGeometry(shape)
    const { position, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, position.getX(j) / 0.176 + 0.5, position.getY(j) / 0.168 + 0.5)
    }
    const ink = k.ink('scrap' + i, 384, 368, (ctx, w, h, random) => {
      ctx.fillStyle = '#edd7aa'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#62390e1a'
      for (let j = 0; j < 14000; j++) ctx.fillRect(random()*w, random()*h, 1, 3)
      ctx.fillStyle = '#37291c'
      ctx.font = 'italic bold 51px Georgia'
      ctx.textAlign = 'center'
      ctx.fillText(lines[i], w/2, 114, 298)
      for (let j = 0; j < 5; j++) ctx.fillRect(0, 181 + j*14, w, 2)
      for (let j = 0; j < 3; j++) {
        const y = 230 - (i+j)%4 * 14
        ctx.beginPath()
        ctx.ellipse(82+j*108,y,13,9,-0.5,0,Math.PI*2)
        ctx.fill()
        ctx.fillRect(91+j*108,y-54,4,54)
      }
    })
    const scrap = group(desk, [-0.967 + i*0.194, 0.005, 0.279], flat)
    geo.computeBoundingBox()
    const center = geo.boundingBox.getCenter(new T.Vector3())
    geo.translate(-center.x,-center.y,0)
    scrap.userData.seamOffset = center.x
    mesh(scrap, geo, ink, [0,0,0])
    register(scrap, 'music.note.fragment' + (i+1), 'Torn paper', '', 'fragment')
  }
  contact(desk, 0.21, 0.183, [-0.879, 0.002, 0.066])
  contact(desk, 1.12, 0.69, [0.566, 0.002, -0.125])
  contact(desk, 0.51, 0.21, [0.343, 0.002, 0.234])
  const deck = group(desk, [0.566, 0, -0.125])
  box(deck, [0.804, 0.251, 0.411], [0, 0.13, 0], walnut, 0.012)
  box(deck, [0.747, 0.202, 0.02], [0, 0.13, 0.207], steel, 0.006)
  const meters = []
  for (const x of [-0.138, 0.138]) {
    cylinder(deck, 0.116, 0.02, [x, 0.269, 0], black)
    cylinder(deck, 0.098, 0.009, [x, 0.281, 0], brass)
    for (let j = 0; j < 3; j++) cylinder(deck, 0.023, 0.006, [x + 0.06 * Math.sin(j * 2.094), 0.287, 0.06 * Math.cos(j * 2.094)], iron)
    cylinder(deck,0.016,0.016,[x,0.291,0],steel)
    box(deck,[0.142,0.084,0.007],[x,0.158,0.219],iron,0.003)
    const meter = k.ink('meter',512,256,(ctx,w,h)=>{
      ctx.fillStyle='#ffdf9e'
      ctx.fillRect(0,0,w,h)
      ctx.translate(w/2,286)
      for (let n=-12;n<=12;n++) {
        ctx.save()
        ctx.rotate(n*0.069)
        ctx.fillStyle=n>6 ? '#a82f1a' : '#2b2114'
        ctx.fillRect(-2,-239,4,n%3 ? 14 : 32)
        ctx.restore()
      }
      ctx.fillStyle='#25190f'
      ctx.font='bold 45px Arial'
      ctx.textAlign='center'
      ctx.fillText('VU',0,-105)
      ctx.rotate(-0.49)
      ctx.fillRect(-3,-221,6,221)
    })
    meters.push([x,meter])
  }
  for (let i = -3; i <= 3; i++) cylinder(deck, 0.018, 0.022, [i * 0.068, 0.079, 0.226], black, front)
  for (const x of [-0.289, 0.289]) cylinder(deck, 0.043, 0.045, [x, 0.139, 0.239], iron, front)
  k.batchProp(deck)
  for (const [x,meter] of meters) {
    plane(deck,0.129,0.069,[x,0.158,0.223],meter).name = x < 0 ? 'meterL' : 'meterR'
  }
  // Lay the padded headband on its side with metal yokes and separate ear cushions.
  ring(desk, 0.138, 0.014, [0.343, 0.068, 0.226], black, flat, Math.PI)
  ring(desk, 0.153, 0.004, [0.343, 0.068, 0.226], steel, flat, Math.PI)
  for (const sign of [-1, 1]) {
    const x = 0.343 + sign * 0.135
    const ear = group(desk, [x, 0.068, 0.251], [0, sign * 0.36, 0])
    k.turned(ear,[[0,-0.022],[0.057,-0.022],[0.064,-0.015],[0.064,0.012],[0.061,0.019],[0.05,0.024],[0,0.024]],
      [0,0,0],iron,[0,0,-sign*halfPi])
    cylinder(ear,0.047,0.005,[-sign*0.022,0,0],material('fabric',0x342c28),sideways)
    cylinder(ear, 0.053, 0.009, [sign * 0.023, 0, 0], steel, sideways)
    ring(ear, 0.052, 0.016, [-sign * 0.028, 0, 0], black, [0, halfPi, 0])
    ring(ear, 0.061, 0.004, [sign * 0.02, 0, 0], brass, [0, halfPi, 0])
  }
  // Back rail sits above the table, leaving the narrow wall gap for the speaker pair.
  const loom = group(desk)
  loom.name = 'benchWiring'
  box(loom,[0.164,0.098,0.024],[-0.86,0.292,-0.418],cream,0.009)
  box(loom,[0.408,0.078,0.041],[-0.421,0.18,-0.409],iron,0.008)
  function socket(x,y,z,plug) {
    cylinder(loom,0.029,0.005,[x,y,z],cream,front)
    ring(loom,0.026,0.002,[x,y,z+0.003],steel)
    if (plug) {
      cylinder(loom,0.023,0.034,[x,y,z+0.019],black,front)
      cylinder(loom,0.009,0.023,[x,y,z+0.047],black,front)
    } else for (const dx of [-0.009,0.009]) cylinder(loom,0.003,0.002,[x+dx,y,z+0.003],black,front)
  }
  socket(-0.9,0.292,-0.405,false)
  socket(-0.82,0.292,-0.405,true)
  for (const x of [-0.55,-0.465,-0.38,-0.295]) socket(x,0.18,-0.388,x===-0.465 || x===-0.295)
  cord(loom,[[-0.82,0.292,-0.349],[-0.81,0.18,-0.317],[-0.734,0.118,-0.356],[-0.663,0.18,-0.404],[-0.622,0.18,-0.408]],0.006)
  // Receiver rear socket transformed into bench coordinates with the cabinet yaw.
  const jack = new T.Vector3(-0.16,0.064,-0.112).applyQuaternion(radio.quaternion).add(radio.position)
  cylinder(loom,0.012,0.031,jack.toArray(),black,[halfPi,0.1,0])
  cord(loom,[[-0.465,0.18,-0.332],[-0.469,0.151,-0.283],[-0.54,0.036,-0.21],jack.toArray()],0.005)
  cylinder(loom,0.013,0.031,[0.248,0.13,-0.346],black,front)
  cord(loom,[[-0.295,0.18,-0.332],[-0.26,0.121,-0.253],[-0.06,0.013,-0.28],[0.06,0.0096,-0.284],[0.13,0.039,-0.36],[0.246,0.118,-0.372],[0.248,0.13,-0.351]],0.005)
  for (const sign of [-1,1]) {
    const x = 0.6+sign*0.08
    cylinder(loom,0.009,0.025,[x,0.11,-0.343],brass,front)
    cylinder(loom,0.009,0.02,[sign*0.66,-0.36,-0.182],brass,front)
    cord(loom,[[x,0.11,-0.35],[x,0.104,-0.388],[x,0.058,-0.404],
      [x,-0.107,-0.404],[sign*0.66,-0.419,-0.297],[sign*0.66,-0.36,-0.189]],0.0035)
  }
  ring(loom,0.01,0.003,[0.77,0.072,0.094],brass)
  cylinder(loom,0.008,0.043,[0.77,0.072,0.113],black,front)
  cord(loom,[[0.505,0.048,0.24],[0.55,0.0096,0.284],[0.732,0.0096,0.327],
    [0.801,0.009,0.24],[0.77,0.066,0.155],[0.77,0.072,0.13]],0.004)
  k.batchProp(loom)
  for (const x of [-0.66, 0.66]) {
    const speaker = group(desk, [x, -0.408, 0])
    box(speaker, [0.319, 0.474, 0.35], [0, 0, 0], black, 0.014)
    k.turned(speaker,[[0.119,0],[0.119,0.018],[0.114,0.026],[0.094,0.026],[0.05,0.001],[0,0]],
      [0,-0.068,0.176],material('fabric',0x393638),front)
    ring(speaker,0.102,0.009,[0,-0.068,0.201],black)
    ring(speaker,0.117,0.003,[0,-0.068,0.2],brass)
    cylinder(speaker, 0.06, 0.024, [0, 0.124, 0.18], iron, front)
    oval(speaker, [0.046, 0.046, 0.024], [0, -0.068, 0.198], black)
  }
  const mug = group(desk, [-0.879, 0, 0.066])
  // Continuous glazed profile from the foot over the rolled lip to the inside floor.
  const profile = [[0,0],[0.052,0],[0.057,0.002],[0.06,0.006],[0.061,0.012],
    [0.061,0.145],[0.0605,0.147],[0.059,0.149],[0.057,0.1495],[0.055,0.149],
    [0.0535,0.147],[0.053,0.145],[0.053,0.018],[0.052,0.014],[0.048,0.011],[0,0.011]]
  const cup = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64)
  const uv = cup.attributes.uv
  for (let i=0; i<uv.count; i++) {
    const row = i % profile.length
    uv.setY(i,row <= 5 ? profile[row][1]/0.1495 : 1)
  }
  const glaze = k.ink('dj-mug',1024,400,(ctx,w,h)=>{
    ctx.fillStyle = '#fff6e3'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle = '#282325'
    ctx.font = '900 76px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('DJ #1',w/2,208,225)
  })
  glaze.roughness = 0.24
  mesh(mug,cup,glaze,[0,0,0],[0,Math.PI,0])
  const handle = material('ceramic',0xfff6e3)
  handle.roughness = 0.24
  cord(mug,[[-0.058,0.119,0],[-0.09,0.118,0],[-0.105,0.092,0],
    [-0.098,0.059,0],[-0.058,0.034,0]],0.009,handle)
  // Homemade gold record and original gig poster.
  for (const [i, title] of ['ONE PLAY', 'NIGHT SHIFT'].entries()) {
    const frame = group(desk, [-0.058 + 0.819 * i, 0.924, -0.396])
    box(frame, [0.671, 0.85, 0.044], [0, 0, 0], iron, 0.008)
    const poster = k.ink(title, 512, 640, ctx => {
      ctx.fillStyle = i ? '#202034' : '#cda369'
      ctx.fillRect(0, 0, 512, 640)
      ctx.fillStyle = i ? '#eb5c34' : '#251f1d'
      ctx.fillRect(21, 21, 470, 598)
      ctx.fillStyle = i ? '#ffdb95' : '#f7c470'
      ctx.textAlign = 'center'
      ctx.font = 'italic 900 78px Arial'
      ctx.fillText(title, 256, i ? 111 : 519, 412)
      ctx.font = 'bold 26px Arial'
      ctx.fillText(i ? 'MR. X   /   LIVE IN THE CELLAR' : 'CERTIFIED BY MOM', 256, 569)
      if (i) {
        ctx.beginPath()
        ctx.arc(256, 337, 174, 0, Math.PI * 2)
        ctx.fill()
        for (let j = 0; j < 12; j++) {
          ctx.fillStyle = j > 6 ? '#282035' : '#ec5a31'
          ctx.fillRect(16, 286 + j * 21, 480, 2 + j * 1.45)
        }
      }
    })
    plane(frame, 0.62, 0.795, [0, 0, 0.024], poster)
    if (!i) {
      cylinder(frame, 0.218, 0.023, [0, 0.103, 0.038], brass, front)
      for (let j = 1; j <= 5; j++) ring(frame, 0.08 + j * 0.025, 0.002, [0, 0.103, 0.05], brass)
      cylinder(frame, 0.073, 0.006, [0, 0.103, 0.052], shell, front)
    }
  }
}

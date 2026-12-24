import { CylinderGeometry } from 'three'
import { front, flat } from './BuildKit.js'

import { workbench } from './Workbench.js'

export function electrical(north, k) {
  const { group, material, box, cylinder, contact, cord, label, register, ring, iron, steel, red, glow, black, cream, brass } = k
  const desk = workbench(north, k, -1.99)
  contact(desk, 0.83, 0.561, [-0.76, 0.002, -0.04])
  contact(desk, 0.48, 0.44, [0.18, 0.002, -0.132])
  contact(desk, 0.38, 0.33, [0.928, 0.002, -0.028])
  // Keep the original pickup ID so existing inventories still resolve this mesh.
  const blank = box(desk,[0.20,0.003,0.14],[-0.183,-0.6445,0.135],material('paper',0xf3ebcd))
  blank.rotation.y = -0.085
  register(blank,'toys.blankPaper','Paper','','item')
  const green = k.worn(material('paint', 0x486454),'enamel')
  const panel = group(desk, [-0.44, 0.627, -0.289])
  register(panel, 'electrical.panel', 'Electrical fuse panel', '“Fixed it myself. Probably safe.” The handwriting matches the repair bill.', 'panel')
  box(panel, [0.78, 0.822, 0.156], [0, 0, 0], green, 0.024)
  box(panel, [0.704, 0.735, 0.018], [0, 0, 0.08], k.worn(iron,'enamel'), 0.012)
  for (const x of [-0.351, 0.351]) for (const y of [-0.374, 0.374]) cylinder(panel, 0.011, 0.012, [x, y, 0.079], steel, front)
  label(panel, 0.59, 0.083, [0, -0.294, 0.091], 'FIXED IT MYSELF. PROBABLY SAFE.', '#ffcc51')
  label(panel, 0.47, 0.071, [-0.056, 0.287, 0.091], '⚡   MAIN  SUPPLY', '#d2cbb9')
  cylinder(panel, 0.022, 0.027, [0.26, 0.286, 0.096], glow(0xff5020), front).name = 'powerLED'
  const colors = { red, blue: material('plastic', 0x286bdf), yellow: material('plastic', 0xffc936) }
  for (const [i, color] of Object.keys(colors).entries()) {
    const x = (i - 1) * 0.205
    const slot = group(panel, [x, 0, 0.093])
    slot.name = 'socket.' + color
    box(slot, [0.143, 0.379, 0.03], [0, 0, 0], black, 0.01)
    for (const side of [-1, 1]) {
      const base = group(slot,[0,side*0.132,0.015])
      box(base,[0.129,0.103,0.023],[0,0,0.011],cream,0.006)
      box(base,[0.095,0.049,0.005],[0,-side*0.021,0.024],iron,0.002)
      for (const sign of [-1,1]) {
        const screwX = sign*0.045
        cylinder(base,0.008,0.005,[screwX,side*0.031,0.025],steel,front)
        box(base,[0.011,0.002,0.001],[screwX,side*0.031,0.0276],black,0,[0,0,sign*0.5])
        box(base,[0.006,0.036,0.042],[sign*0.042,-side*0.021,0.047],steel,0.002)
        box(base,[0.006,0.036,0.015],[sign*0.045,-side*0.021,0.073],brass,0.002,[0,sign*0.45,0])
      }
      box(base,[0.055,0.007,0.044],[0,side*0.008,0.046],brass,0.002)
      cord(slot, [[0, side * 0.14, 0.024], [0.044, side * 0.189, 0.046], [0.071, side * 0.219, 0]], 0.007, black)
    }
    const fuse = group(slot, [0, 0, 0.078])
    cylinder(fuse, 0.038, 0.18, [0, 0, 0], colors[color])
    for (const y of [-0.11, 0.11]) cylinder(fuse, 0.039, 0.051, [0, y, 0], brass)
    register(fuse, 'electrical.fuse.' + color, color[0].toUpperCase() + color.slice(1) + ' fuse', 'A ceramic cartridge held between two brass contacts.', 'fuse')
    cylinder(desk, 0.018, 0.405, [-0.44 + x, 1.235, -0.35], steel)
  }
  const peg = group(desk, [0.435, 0.56, -0.367])
  box(peg, [0.88, 0.68, 0.041], [0, 0, 0], k.worn(k.walnut,'timber'), 0.007)
  for (let x = -8; x <= 8; x++) for (let y = -6; y <= 6; y++) {
    cylinder(peg, 0.005, 0.003, [x * 0.049, y * 0.049, 0.021], black, front)
  }
  const sheet = group(peg, [-0.201, 0.015, 0.03], [0, 0, 0.067])
  box(sheet, [0.327, 0.442, 0.005], [0, 0, 0], k.material('paper', 0xf5ebca))
  label(sheet, 0.274, 0.05, [0, 0.166, 0.004], 'CIRCUIT   /   SERVICE')
  for (let i = -1; i <= 1; i++) {
    box(sheet, [0.005, 0.21, 0.002], [i * 0.085, 0, 0.004], iron)
    box(sheet, [0.047, 0.04, 0.002], [i * 0.085, 0, 0.006], black)
    box(sheet, [0.25, 0.005, 0.002], [0, 0.109 * i - 0.005, 0.008], iron)
  }
  cylinder(sheet, 0.012, 0.014, [0, 0.207, 0.009], red, front)
  register(sheet, 'electrical.diagram', 'Wiring diagram', 'Three parallel lines run to the fuse panel. A coffee ring covers the signature.', 'note')
  const rack = group(peg)
  for (let i=0;i<3;i++) {
    const x=0.067+i*0.122, length=0.2+i*0.033
    const grip = i===1 ? black : k.worn(red,'enamel')
    k.turned(rack,[[0,-0.207],[0.019,-0.206],[0.028,-0.199],[0.031,-0.186],[0.03,-0.118],
      [0.025,-0.091],[0.02,-0.077],[0.021,-0.068],[0.029,-0.063],[0.029,-0.055],[0.016,-0.05],[0,-0.05]],
      [x,0,0.061],grip)
    for (let n=0;n<8;n++) {
      const a=n*Math.PI/4
      box(rack,[0.008,0.069,0.004],[x+Math.sin(a)*0.03,-0.154,0.061+Math.cos(a)*0.03],
        i===1 ? iron : black,0.002,[0,a,0])
    }
    cylinder(rack,0.015,0.017,[x,-0.049,0.061],steel)
    cylinder(rack,0.007,length,[x,length/2-0.041,0.061],k.worn(steel,'pipe'))
    box(rack,[0.017,0.02,0.005],[x,length-0.034,0.061],iron,0.001)
    box(rack,[0.051,0.033,0.01],[x,0.11,0.025],iron,0.003)
    cord(rack,[[x-0.017,0.11,0.025],[x-0.013,0.11,0.066],[x,0.11,0.074],
      [x+0.013,0.11,0.066],[x+0.017,0.11,0.025]],0.004,steel)
  }
  k.batchProp(rack)
  for (const x of [-0.76,0.59]) {
    const y = x<0 ? 0 : -0.646
    const unit = group(desk,[x,y,-0.04])
    if (y) contact(desk,0.73,0.5,[x,y+0.001,-0.04])
    box(unit,[0.516,0.198,0.312],[0,0.099,-0.004],green,0.01)
    box(unit,[0.496,0.17,0.008],[0,0.099,0.154],black,0.003)
    for (const sign of [-1,1]) {
      box(unit,[0.51,0.014,0.019],[0,0.099+sign*0.09,0.158],green,0.004)
      for (const dx of [-0.24,0.24]) k.screw(unit,dx,0.099+sign*0.09,0.1675,0.004)
    }
    for (let i=-1;i<=1;i++) {
      const px=i*0.165
      box(unit,[0.159,0.157,0.009],[px,0.099,0.162],green,0.004)
      box(unit,[0.095,0.035,0.005],[px,0.12,0.168],iron,0.002)
      box(unit,[0.084,0.023,0.002],[px,0.12,0.171],cream,0.001)
      cord(unit,[[px-0.043,0.073,0.166],[px-0.043,0.073,0.187],[px-0.035,0.073,0.194],
        [px+0.035,0.073,0.194],[px+0.043,0.073,0.187],[px+0.043,0.073,0.166]],0.005,steel)
      for (const dx of [-0.043,0.043]) cylinder(unit,0.01,0.005,[px+dx,0.073,0.168],brass,front)
    }
    k.batchProp(unit)
  }
  for (let i = 0; i < 4; i++) ring(desk, 0.147 + i * 0.006, 0.009, [0.18, 0.009 + i * 0.014, -0.132], black, flat)
  const cells = group(desk, [-0.32, 0.014, 0.255])
  register(cells, 'electrical.batteries', 'Batteries', '', 'item')
  const wrap = material('plastic', 0x18202d)
  const stripe = new CylinderGeometry(0.01418,0.01418,0.046,12,1,true,Math.PI-0.8,1.6)
  const print = k.ink('cell-print',256,512,(ctx,w,h)=>{
    ctx.fillStyle = '#ece4ca'
    ctx.textAlign = 'center'
    ctx.font = 'bold 123px Arial'
    ctx.fillText('+',w/2,112)
    ctx.fillRect(69,h-71,118,17)
    // The positive end points toward the viewer both on the bench and in hand.
    ctx.translate(w/2,h/2)
    ctx.rotate(Math.PI)
    ctx.font = 'bold 88px Arial'
    ctx.fillText('AA',0,30)
  })
  for (const x of [-0.016, 0.016]) {
    const cell = group(cells, [x, 0, 0], front)
    cylinder(cell, 0.014, 0.064, [0, 0, 0], wrap)
    cylinder(cell, 0.014, 0.014, [0, 0.039, 0], brass)
    cylinder(cell, 0.0136, 0.002, [0, -0.033, 0], steel)
    k.turned(cell,[[0,0.046],[0.0138,0.046],[0.0132,0.048],[0.008,0.048],[0.007,0.047],
      [0.005,0.047],[0.005,0.051],[0.004,0.052],[0,0.052]],[0,0,0],steel,null,20)
    ring(cell,0.007,0.0007,[0,0.0477,0],black,flat)
    ring(cell, 0.0139, 0.00055, [0, -0.026, 0], brass, flat)
    k.mesh(cell,stripe,print,[0,0.003,0])
  }
  const cap = group(desk,[0.928,0.029,0.011])
  register(cap,'electrical.cap','Battery compartment','','socket')
  box(cap,[0.113,0.009,0.068],[0,0.004,0],black,0.004)
  box(cap,[0.107,0.006,0.062],[0,0.010,0],iron,0.002)
  label(cap,0.074,0.029,[0,0.0132,0],'2 × AA','#303536','#e7d9b7',flat)
  for (const x of [-0.046,0.046]) cylinder(cap,0.004,0.002,[x,0.014,0],steel)
  const toggle = group(desk,[0.866,0.041,-0.054])
  box(desk,[0.046,0.007,0.061],[0.866,0.038,-0.054],iron,0.003)
  box(desk,[0.039,0.003,0.054],[0.866,0.041,-0.054],black,0.001)
  box(toggle,[0.033,0.011,0.047],[0,0.003,0],red,0.003)
  // Face the print towards the front edge of the bench (local +Z).
  for (const [mark,z] of [['I',-0.011],['O',0.011]]) {
    label(toggle,0.022,0.018,[0,0.0087,z],mark,'#00000000','#fff5dc',flat).name = 'rocker.' + mark
  }
  register(toggle,'electrical.switch','Switch','','switch')
  const tray = box(desk,[0.35,0.016,0.24],[0.39,0.012,0.18],iron,0.006)
  register(tray,'electrical.tray','Inspection plate','','surface')
  const base = [0.928,0,-0.028]
  k.turned(desk,[[0,0],[0.102,0],[0.111,0.005],[0.111,0.014],[0.106,0.026],
    [0.099,0.033],[0.089,0.036],[0,0.036]],base,k.worn(iron,'enamel'),null,40)
  ring(desk,0.108,0.003,[0.928,0.006,-0.028],black,flat)
  k.turned(desk,[[0,0],[0.031,0],[0.029,0.014],[0.021,0.019],[0.019,0.045],[0,0.045]],
    [0.95,0.033,-0.088],steel)
  cord(desk,[[0.95,0.065,-0.088],[0.957,0.39,-0.09],[0.921,0.625,-0.073],
    [0.819,0.743,-0.046],[0.736,0.778,-0.036],[0.654,0.774,-0.043]],0.017,iron)
  const shade = group(desk,[0.62,0.686,-0.015],[-0.31,0,-0.37])
  k.turned(shade,[[0.144,-0.087],[0.149,-0.084],[0.147,-0.075],[0.134,-0.06],[0.112,-0.022],
    [0.101,0.021],[0.093,0.046],[0.077,0.067],[0.054,0.078],[0.039,0.081],[0.039,0.093],
    [0,0.093],[0,0.072],[0.052,0.071],[0.073,0.06],[0.094,0.019],[0.105,-0.024],
    [0.127,-0.064],[0.141,-0.083],[0.144,-0.087]],[0,0,0],k.worn(red,'enamel'),null,40)
  cylinder(shade,0.028,0.022,[0,0.098,0],iron)
  k.turned(shade,[[0,-0.028],[0.091,-0.028],[0.106,-0.05],[0.129,-0.077],[0.141,-0.084]],
    [0,0,0],steel,null,36)
  ring(shade,0.143,0.004,[0,-0.086,0],red,flat)
  cylinder(shade,0.103,0.046,[0,-0.067,0],iron)
  cylinder(shade,0.098,0.007,[0,-0.093,0],material('glass',0x563779)).name = 'uvLens'
  ring(shade,0.102,0.005,[0,-0.092,0],steel,flat)
  for (const r of [0.045,0.078]) ring(shade,r,0.0015,[0,-0.097,0],material('glass',0x976ac8),flat)
}

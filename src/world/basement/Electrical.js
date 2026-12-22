import { front, sideways, flat } from './BuildKit.js'

import { workbench } from './Workbench.js'

export function electrical(north, k) {
  const { group, material, box, cylinder, contact, cord, label, register, ring, iron, steel, red, glow, black, cream, brass } = k
  const desk = workbench(north, k, -1.99)
  contact(desk, 0.83, 0.561, [-0.76, 0.002, -0.04])
  contact(desk, 0.48, 0.44, [0.18, 0.002, -0.132])
  contact(desk, 0.38, 0.33, [0.928, 0.002, -0.028])
  const green = material('paint', 0x486454)
  const panel = group(desk, [-0.44, 0.627, -0.289])
  register(panel, 'electrical.panel', 'Electrical fuse panel', '“Fixed it myself. Probably safe.” The handwriting matches the repair bill.', 'panel')
  box(panel, [0.78, 0.822, 0.156], [0, 0, 0], green, 0.024)
  box(panel, [0.704, 0.735, 0.018], [0, 0, 0.08], iron, 0.012)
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
      cylinder(slot, 0.044, 0.063, [0, side * 0.136, 0.042], cream, front)
      cord(slot, [[0, side * 0.14, 0.024], [0.044, side * 0.189, 0.046], [0.071, side * 0.219, 0]], 0.007, colors[color])
    }
    const fuse = group(slot, [0, 0, 0.078])
    cylinder(fuse, 0.038, 0.18, [0, 0, 0], colors[color])
    for (const y of [-0.11, 0.11]) cylinder(fuse, 0.039, 0.051, [0, y, 0], brass)
    register(fuse, 'electrical.fuse.' + color, color[0].toUpperCase() + color.slice(1) + ' fuse', 'A ceramic cartridge held between two brass contacts.', 'fuse')
    cylinder(desk, 0.018, 0.405, [-0.44 + x, 1.235, -0.35], steel)
  }
  const peg = group(desk, [0.435, 0.56, -0.367])
  box(peg, [0.88, 0.68, 0.041], [0, 0, 0], k.walnut, 0.007)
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
  for (let i = 0; i < 3; i++) {
    const x = 0.067 + i * 0.122
    cylinder(peg, 0.012, 0.25 + 0.055 * i, [x, 0.025, 0.061], steel)
    cylinder(peg, 0.031, 0.157, [x, -0.129, 0.061], i === 1 ? black : red, null, 0.023)
    box(peg, [0.068, 0.014, 0.065], [x, 0.11, 0.048], steel)
  }
  const lamp = group(desk, [0.53, 0.468, 0.099], [0, 0, -1.94])
  register(lamp, 'electrical.uvLamp', 'UV inspection lamp', 'The dark lens is marked UV. The lamp is switched off.', 'tool')
  cylinder(lamp, 0.034, 0.226, [-0.034, 0, 0], black, sideways)
  for (let i = 0; i < 6; i++) cylinder(lamp, 0.037, 0.01, [-0.121 + 0.026 * i, 0, 0], iron, sideways)
  cylinder(lamp, 0.053, 0.087, [0.105, 0, 0], iron, sideways)
  cylinder(lamp, 0.041, 0.008, [0.151, 0, 0], material('glass', 0x865cff), sideways).name = 'uvLens'
  label(lamp, 0.05, 0.031, [0.061, 0, 0.054], 'UV')
  for (const x of [-0.76, 0.59]) {
    const y = x < 0 ? 0 : -0.646
    box(desk, [0.516, 0.198, 0.32], [x, y + 0.099, -0.04], green, 0.012)
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 0.169
      box(desk, [0.157, 0.154, 0.022], [px, y + 0.1, 0.122], iron, 0.004)
      cylinder(desk, 0.018, 0.028, [px, y + 0.11, 0.146], brass, front)
    }
  }
  for (let i = 0; i < 4; i++) ring(desk, 0.147 + i * 0.006, 0.009, [0.18, 0.009 + i * 0.014, -0.132], black, flat)
  const cells = group(desk, [-0.32, 0.018, 0.255])
  register(cells, 'electrical.batteries', 'Batteries', '', 'item')
  for (const x of [-0.023, 0.023]) {
    cylinder(cells, 0.017, 0.085, [x, 0, 0], black, front)
    cylinder(cells, 0.017, 0.023, [x, 0, 0.031], brass, front)
  }
  const cap = box(lamp, [0.097,0.054,0.015], [-0.045,0.004,0.044], iron, 0.003)
  register(cap,'electrical.cap','Battery compartment','','socket')
  label(cap,0.081,0.032,[0,0,0.008],'+  AA  −','#343334','#edcb88')
  const dock = group(desk,[0.58,0.60,0.099],[0,0,-0.37])
  cylinder(dock,0.071,0.064,[0,0,0],iron)
  cylinder(dock,0.045,0.005,[0,-0.033,0],black)
  ring(dock,0.047,0.005,[0,-0.036,0],brass,flat)
  register(dock,'electrical.dock','Lamp holder','','socket')
  const toggle = box(desk,[0.06,0.033,0.045],[0.92,0.052,0.045],red,0.005)
  register(toggle,'electrical.switch','Switch','','switch')
  const tray = box(desk,[0.35,0.016,0.24],[0.39,0.012,0.18],iron,0.006)
  register(tray,'electrical.tray','Inspection plate','','surface')
  cylinder(desk, 0.111, 0.036, [0.928, 0.018, -0.028], iron)
  cord(desk, [[0.928, 0.035, -0.028], [0.95, 0.53, -0.063], [0.86, 0.73, -0.073], [0.65, 0.74, -0.015]], 0.019, iron)
  cylinder(desk, 0.148, 0.17, [0.62, 0.686, -0.015], red, [0, 0, -0.46], 0.063)
}

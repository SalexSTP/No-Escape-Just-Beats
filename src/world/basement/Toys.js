import { flat, front, sideways } from './BuildKit.js'

export function toys(south, k) {
  const { group, material, box, ring, cylinder, oval, register, contact, label, brass, black, cream, red, steel, oak, walnut } = k
  const shelf = group(south, [1.977, 0, 0.364])
  k.collider(shelf, [2.236, 0.831, 0.59], [0, 0.416, 0])
  contact(shelf, 3.04, 1.17, [0, 0.002, 0.064])
  for (const x of [-1.063, 1.063]) {
    contact(shelf, 0.434, 1.02, [x, 0.002, 0.046])
    box(shelf, [0.087, 0.79, 0.546], [x, 0.395, 0], oak, 0.012)
    for (const y of [0.098, 0.447, 0.732]) cylinder(shelf, 0.011, 0.007, [x, y, 0.274], brass, front)
  }
  box(shelf, [2.03, 0.714, 0.045], [0, 0.43, -0.246], walnut)
  for (const y of [0.092, 0.444]) box(shelf, [2.046, 0.052, 0.531], [0, y, 0.026], oak, 0.006)
  box(shelf, [2.236, 0.054, 0.59], [0, 0.804, 0], oak, 0.012)
  const colors = [0x347989, 0xcb4838, 0xe9b030, 0x699661].map(c => material('wood', c))
  const slots = group(shelf, [-0.411, 0.475, 0.108])
  register(slots, 'toys.blockSlots', 'Wooden inlays', 'Four square outlines are worn into the shelf.', 'slots')
  box(slots, [1.078, 0.048, 0.314], [0, 0.021, 0], walnut, 0.005)
  for (let i = 0; i < 4; i++) {
    const x = i * 0.265
    box(slots, [0.217, 0.006, 0.219], [x - 0.397, 0.046, 0], black, 0.003)
    const block = group(shelf, [x - 0.858, 0.927, 0.068], [0, Math.sin(i + 1) * 0.19, 0])
    box(block, [0.192, 0.192, 0.192], [0, 0, 0], colors[i], 0.015)
    label(block, 0.138, 0.138, [0, 0, 0.097], ['▲','●','◆','■'][i], '#ffeac2', '#342520')
    contact(shelf, 0.383, 0.36, [x - 0.858, 0.832, 0.068]).name = 'blockShadow' + i
    register(block, 'toys.block' + (i + 1), 'Wooden toy block', 'A painted block with a geometric symbol stamped into the wood.', 'block')
  }
  const blank = box(shelf,[0.20,0.003,0.14],[0.362,0.124,0.205],k.material('paper',0xf3ebcd))
  register(blank,'toys.blankPaper','Paper','','item')
  const drawer = group(shelf, [0.57, 0.615, 0.22])
  register(drawer, 'toys.hiddenCompartment', 'Recessed drawer', 'A fine seam follows the wood grain. The drawer will not budge.', 'compartment')
  box(drawer, [0.823, 0.289, 0.049], [0, 0, 0.038], walnut, 0.006)
  box(drawer, [0.76, 0.242, 0.012], [0, 0, 0.066], oak, 0.003)
  for (const x of [0.178, 0.976]) box(shelf, [0.05, 0.3, 0.418], [x, 0.624, -0.012], walnut)
  box(drawer, [0.747, 0.023, 0.29], [0, -0.124, -0.112], walnut, 0.004)
  const key = group(drawer, [0, -0.111, -0.169])
  ring(key, 0.042, 0.009, [0, 0, 0], brass, flat)
  cylinder(key, 0.012, 0.096, [0.089, 0, 0], brass, sideways)
  key.visible = false
  register(key, 'toys.windingKey', 'Winding key', 'A tiny brass key.', 'key', false)
  contact(shelf, 0.815, 0.507, [0.565, 0.832, 0.013])
  const musicBox = group(shelf, [0.565, 0.831, 0.013], [0, -0.16, 0])
  register(musicBox, 'toys.musicBox', 'Wooden music box', '“My first remix.” A little brass socket is missing its winding key.', 'musicBox')
  box(musicBox, [0.471, 0.236, 0.319], [0, 0.119, 0], walnut, 0.018)
  for (const y of [0.036, 0.209]) box(musicBox, [0.477, 0.012, 0.325], [0, y, 0], brass, 0.004)
  const lid = group(musicBox, [0, 0.24, -0.16])
  lid.name = 'lid'
  box(lid, [0.491, 0.076, 0.351], [0, 0.038, 0.16], oak, 0.018)
  box(lid, [0.391, 0.009, 0.256], [0, 0.078, 0.16], walnut, 0.004)
  const socket = group(musicBox, [0, 0.086, 0.161])
  socket.name = 'winder'
  cylinder(socket, 0.042, 0.024, [0, 0, 0], brass, front)
  box(socket, [0.025, 0.025, 0.003], [0, 0, 0.013], black)
  label(musicBox, 0.336, 0.052, [0, 0.16, 0.161], 'MY FIRST REMIX.', '#c49856')
  const note = label(south, 0.29, 0.334, [1.708, 1.326, 0.004], 'TOY SHELF\n──────\nPut them back\nwhen done!', '#f9e589', '#342a20', [0, 0, -0.105])
  register(note, 'toys.sequenceNote', 'Toy shelf note', '“Put them back when done!” There are faint pencil marks on the paper.', 'note')
  cylinder(south, 0.017, 0.012, [1.721, 1.47, 0.011], red, front)
  // Soft toy with sewn muzzle, inner ears and contrasting paw pads.
  for (const x of [-0.789, -0.336, 0.102, 0.655]) contact(shelf, 0.467, 0.33, [x, 0.12, 0.107])
  const bear = group(shelf, [-0.789, 0.119, 0.106])
  const fur = material('fabric', 0xb07549), soft = material('fabric', 0xffd69a)
  oval(bear, [0.092, 0.109, 0.071], [0, 0.107, 0], fur)
  oval(bear, [0.102, 0.088, 0.081], [0, 0.219, 0.012], fur)
  for (const sign of [-1, 1]) {
    oval(bear, [0.036, 0.036, 0.026], [sign * 0.076, 0.263, 0.012], soft)
    oval(bear, [0.043, 0.065, 0.047], [sign * 0.089, 0.109, 0.038], fur)
    oval(bear, [0.05, 0.045, 0.065], [sign * 0.056, 0.044, 0.069], soft)
    oval(bear, [0.009, 0.01, 0.009], [sign * 0.034, 0.236, 0.088], black)
  }
  oval(bear, [0.052, 0.034, 0.023], [0, 0.194, 0.086], soft)
  oval(bear, [0.017, 0.011, 0.012], [0, 0.205, 0.107], black)
  for (let i = 0; i < 2; i++) {
    const car = group(shelf, [-0.336 + i * 0.438, 0.118, 0.099], [0, 0.169, 0])
    box(car, [0.297, 0.074, 0.134], [0, 0.079, 0], colors[i + 1], 0.024)
    box(car, [0.146, 0.07, 0.123], [0.008, 0.134, 0], cream, 0.021)
    for (const x of [-0.119, 0.119]) cylinder(car, 0.011, 0.009, [x, 0.085, 0.067], brass, front)
    for (const x of [-0.09, 0.09]) for (const z of [-0.069, 0.069]) {
      cylinder(car, 0.046, 0.03, [x, 0.046, z], black, front)
      cylinder(car, 0.02, 0.033, [x, 0.046, z], steel, front)
    }
  }
  for (let i = 0; i < 4; i++) ring(shelf, 0.107 - 0.018 * i, 0.033, [0.655, 0.152 + i * 0.065, 0.05], colors[i], flat)
  // Framed star print above the toys.
  const print = k.ink('moon', 512, 512, (ctx, w, h, random) => {
    ctx.fillStyle = '#172d44'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 78; i++) {
      ctx.fillStyle = '#edca84'
      ctx.fillRect(random() * w, random() * h, 5, 5)
    }
    for (const [x, y, color] of [[255, 246, '#f2b541'], [313, 201, '#172d44']]) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, 154, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.font = 'bold 34px Arial'
    ctx.fillStyle = '#fff0d9'
    ctx.fillText('PAST MY BEDTIME', 92, 459)
  })
  box(south, [0.786, 0.786, 0.045], [2.591, 1.672, 0.026], oak, 0.005)
  k.plane(south, 0.716, 0.716, [2.591, 1.672, 0.05], print)
}

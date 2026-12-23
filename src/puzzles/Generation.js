import { boxSlots } from '../world/basement/Layout.js'

export const colors = ['red', 'blue', 'yellow']
export const blocks = ['▲', '●', '◆', '■']
export const symbols = ['Lightning', 'Musical note', 'Star', 'Eye']
export const glyphs = ['⚡︎', '♫', '★', '👁︎']
export const parts = [0, 1, 2]
export const four = [0, 1, 2, 3]
export const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])
export const frequency = value => (value / 10).toFixed(1)
export const accessCode = config => config.order.map(index => config.digits[index]).join('')
export const countBoxes = boxes => colors.map(color => boxes.filter(box => box === color).length)
export const items = {
  key: { id: 'basement.toys.windingKey', name: 'Winding Key' },
  batteries: { id: 'basement.electrical.batteries', name: 'Batteries' },
  paper: { id: 'basement.toys.blankPaper', name: 'Paper' },
}

export const sequenceText = config => config.order.map(index => glyphs[index]).join(' ')

// A four-element Fisher–Yates shuffle has 4 × 3 × 2 equally likely paths.
// Decode one uniform draw into the three swap indices. Path 23 swaps each
// element with itself, so exclude only that path when starting from a prior order.
function symbolOrder(int, previous) {
  const order = [...(previous ?? four)]
  let path = int(previous ? 23 : 24)
  for (let i = order.length - 1; i > 0; i--) {
    const j = path % (i + 1)
    path = Math.floor(path / (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function generate(random = Math.random, previousFrequency, previousTotal, previousOrder) {
  const int = n => Math.floor(random() * n)
  function shuffle(list) {
    const copy = [...list]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(i + 1)
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }
  function different(target) {
    const start = shuffle(target)
    if (same(start, target)) start.push(start.shift())
    return start
  }
  const fuses = shuffle(colors)
  const toys = shuffle(four)
  // Keep each stacked pair intact. Vary which free floor spots receive the other cartons.
  const boxes = [...colors]
  const totals = Array.from({ length: boxSlots.length - 5 }, (_, i) => i + 6)
    .filter(n => n !== previousTotal)
  const total = totals[int(totals.length)]
  while (boxes.length < total) {
    const available = colors.filter((_, i) => countBoxes(boxes)[i] < 4)
    boxes.push(available[int(available.length)])
  }
  const mirror = int(51) - 25
  let fm = 876 + int(204)
  if (fm === previousFrequency) fm = 876 + (fm - 875 + int(203)) % 204
  return {
    digits: four.map(() => int(10)), order: symbolOrder(int, previousOrder),
    fuses, fuseStart: different(fuses), toys, toyStart: different(toys),
    paper: shuffle(parts).map((slot, id) => ({ slot, rotation: 1 + int(3), id })),
    fm, radioStart: fm + (fm > 950 ? -1 : 1) * (8 + int(13)),
    boxes: shuffle(boxes), placements: [0, 1, 3, 4, 5, ...shuffle([2, 6, 7, 8, 9]).slice(0, total - 5)],
    mirror, mirrorStart: mirror > 0 ? -40 : 40,
  }
}

export function initialState(config = generate()) {
  return {
    config, solved: [], equipped: null, installed: false, inserted: false, placed: false, power: false, fuses: [...config.fuseStart], toys: [...config.toyStart],
    paper: config.paper.map(piece => ({ ...piece, snapped: false })),
    radio: config.radioStart, mirror: config.mirrorStart, wheels: [0, 0, 0],
    wound: 0, attempts: 0, floodTriggered: false,
  }
}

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
  lamp: { id: 'basement.electrical.uvLamp', name: 'UV Flashlight' },
  key: { id: 'basement.toys.windingKey', name: 'Winding Key' },
  batteries: { id: 'basement.electrical.batteries', name: 'Batteries' },
  paper: { id: 'basement.toys.blankPaper', name: 'Paper' },
}

export function generate(random = Math.random, previousFrequency) {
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
  const total = 6 + int(boxSlots.length - 5)
  while (boxes.length < total) {
    const available = colors.filter((_, i) => countBoxes(boxes)[i] < 4)
    boxes.push(available[int(available.length)])
  }
  const mirror = int(51) - 25
  let fm = 876 + int(204)
  if (fm === previousFrequency) fm = 876 + (fm - 875 + int(203)) % 204
  return {
    digits: four.map(() => int(10)), order: shuffle(four),
    fuses, fuseStart: different(fuses), toys, toyStart: different(toys),
    paper: shuffle(parts).map((slot, id) => ({ slot, rotation: 1 + int(3), id })),
    fm, radioStart: fm + (fm > 950 ? -1 : 1) * (8 + int(13)),
    boxes: shuffle(boxes), placements: [0, 1, 3, 4, 5, ...shuffle([2, 6, 7]).slice(0, total - 5)],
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

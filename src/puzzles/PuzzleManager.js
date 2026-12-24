import { accessCode, countBoxes, items, same } from './Generation.js'

export const puzzles = [
  { id: 1, name: 'Fuse panel', requires: [] },
  { id: 2, name: 'UV inspection', requires: [1] },
  { id: 3, name: 'Torn sheet music', requires: [] },
  { id: 4, name: 'FM receiver', requires: [1] },
  { id: 5, name: 'Wooden blocks', requires: [] },
  { id: 6, name: 'My first remix', requires: [5] },
  { id: 7, name: 'Cabinet lock', requires: [] },
  { id: 8, name: 'Inspection mirror', requires: [7] },
  { id: 9, name: 'Loose corner', requires: [] },
  { id: 10, name: 'Security keypad', requires: [1,2,3,4,5,6,7,8,9] },
]

const clamp = (n, low, high) => Math.min(high, Math.max(low, n))

// The stored arrays and counters are the committed state. Pointer gestures live in the UI.
export class PuzzleManager extends EventTarget {
  current = null
  scan = 0

  constructor(state, inventory) {
    super()
    this.state = state
    this.inventory = inventory
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail: { id: this.current, ...detail } }))
  }

  has(item) {
    return this.inventory.slots.some(entry => entry?.id === items[item].id)
  }

  solved(id) {
    return this.state.solved.includes(id)
  }

  ready(id) {
    const puzzle = puzzles[id - 1]
    return puzzle.requires.every(key => this.solved(key))
  }

  open(id) {
    if ((id === 4 || id === 10) && !this.solved(1)) return false
    if (this.current || !puzzles[id - 1] || this.solved(id) || (id === 8 && !this.ready(8))) return false
    this.current = id
    this.emit('puzzle-opened')
    return true
  }

  close() {
    if (!this.current) return
    this.scan = 0
    this.emit('puzzle-closed')
    this.current = null
  }

  equip(id) {
    if (!this.inventory.slots.some(item => item?.id === id)) return
    this.state.equipped = this.state.equipped === id ? null : id
    this.emit('mechanism',{sound:'equip'})
    this.emit('change')
  }

  consume(item, field) {
    if (this.state.equipped !== items[item].id || !this.has(item)) return false
    this.inventory.slots[this.inventory.slots.findIndex(slot => slot?.id === items[item].id)] = null
    this.state.equipped = null
    if (field) this.state[field] = true
    this.emit('mechanism',{sound:item === 'paper' ? 'lay' : 'insert'})
    this.commit()
    return true
  }

  collect(item) {
    const s = this.state
    if ((item === 'key' && (!this.solved(5) || s.inserted)) || (item === 'paper' && s.placed) ||
      !this.inventory.add(items[item])) return false
    this.emit('item-collected', { item: items[item] })
    this.commit()
    return true
  }

  toggle() {
    if (!this.solved(1)) return
    this.state.power = !this.state.power
    this.commit()
    return true
  }

  // All solutions, including prerequisites, are checked here before emitting once.
  check() {
    const s = this.state, c = s.config, id = this.current
    if (!this.solved(2) && s.power && s.placed) {
      s.solved.push(2)
      this.emit('puzzle-solved', { id: 2 })
    }
    if (!id || this.solved(id) || !this.ready(id)) return
    const complete = {
      1: () => same(s.fuses, c.fuses),
      2: () => false,
      3: () => s.paper.every(piece => piece.snapped),
      4: () => this.scan >= 1.5 && s.radio === c.fm,
      5: () => same(s.toys, c.toys),
      6: () => s.wound >= 1,
      7: () => same(s.wheels, countBoxes(c.boxes)),
      8: () => Math.abs(s.mirror - c.mirror) <= 2,
      9: () => this.lifting,
      10: () => this.granted,
    }
    if (!complete[id]()) return
    s.solved.push(id)
    this.emit('puzzle-solved')
    if (id === 10) this.emit('exit-unlocked')
  }

  commit() {
    this.check()
    this.emit('change')
  }

  swap(a, b) {
    const id = this.current
    if (![1, 5].includes(id) || this.solved(id)) return
    const row = id === 1 ? this.state.fuses : this.state.toys
    if (!Object.hasOwn(row, a) || !Object.hasOwn(row, b) || a === b) return
    ;[row[a], row[b]] = [row[b], row[a]]
    this.emit('mechanism',{sound:id === 1 ? 'snap' : 'place'})
    this.commit()
  }

  paper(index, action, slot) {
    const piece = this.state.paper[index]
    if (this.current !== 3 || this.solved(3) || !piece || piece.snapped) return false
    if (action === 'rotate') piece.rotation = (piece.rotation + 1) % 4
    else if (action === 'place' && slot === index && !piece.rotation) piece.snapped = true
    else return false
    this.emit('mechanism',{sound:action === 'rotate' ? 'turn' : 'lay'})
    this.commit()
    return true
  }

  adjust(delta, wheel = 0) {
    const s = this.state, id = this.current
    if (!id || !Number.isInteger(delta) || !this.ready(id) || this.solved(id)) return
    if (id === 4) {
      this.scan = 0
      s.radio = clamp(s.radio + delta, 875, 1080)
    }
    else if (id === 7 && [0,1,2].includes(wheel)) {
      const next = ((s.wheels[wheel] + delta) % 10 + 10) % 10
      if (next !== s.wheels[wheel]) this.emit('mechanism',{sound:'wheel',wheel})
      s.wheels[wheel] = next
    } else if (id === 8) {
      const next = clamp(s.mirror + delta, -45, 45)
      if (next !== s.mirror) this.emit('mechanism',{sound:'pivot'})
      s.mirror = next
    }
    else return
    this.commit()
  }

  advance(seconds) {
    if (this.current !== 4 || this.solved(4) || this.state.radio !== this.state.config.fm) return
    this.scan += seconds
    if (this.scan >= 1.5) this.commit()
  }

  wind(radians) {
    if (!Number.isFinite(radians) || this.current !== 6 || !this.state.inserted || this.solved(6) || radians <= 0) return
    const previous = this.state.wound
    this.state.wound = Math.min(1, previous + radians / (6 * Math.PI))
    if (Math.floor(previous*36) !== Math.floor(this.state.wound*36)) this.emit('mechanism',{sound:'wind'})
    this.commit()
  }

  lift() {
    if (this.current !== 9 || this.solved(9)) return
    this.lifting = true
    this.commit()
  }

  recover() {
    this.state.floodTriggered = false
    this.state.attempts = 0
    this.emit('change')
  }

  submit(code) {
    if (this.current !== 10 || !this.solved(1) || this.solved(10)) return ''
    if (!/^\d{4}$/.test(code)) return 'Enter four digits.'
    if (code === accessCode(this.state.config)) {
      if (!this.ready(10)) return 'LOCKED'
      this.granted = true
      this.commit()
      return 'Access granted'
    }
    const s = this.state
    s.attempts++
    this.emit('wrong-code', { attempts: s.attempts })
    if (!s.floodTriggered && s.attempts >= 3) {
      s.floodTriggered = true
      this.emit('flood-threshold', { attempts: s.attempts })
    }
    this.emit('change')
    return s.floodTriggered ? 'FLOOD ALARM' : 'DENIED'
  }
}

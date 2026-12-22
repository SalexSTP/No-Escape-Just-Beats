import { boxSlots } from '../world/basement/Layout.js'
import { colors, countBoxes, four, items, parts, same } from './Generation.js'
import { puzzles } from './PuzzleManager.js'

const range = (n, low, high) => Number.isInteger(n) && n >= low && n <= high
const subset = (a, all) => Array.isArray(a) && new Set(a).size === a.length && a.every(x => all.includes(x))
const permutation = (a, all) => subset(a, all) && a.length === all.length
const digits = (a, n) => Array.isArray(a) && a.length === n && a.every(x => range(x, 0, 9))

function validConfig(c) {
  if (!c || !digits(c.digits, 4) || !permutation(c.order, four)) return false
  if (!permutation(c.fuses, colors) || !permutation(c.fuseStart, colors) || same(c.fuses, c.fuseStart)) return false
  if (!permutation(c.toys, four) || !permutation(c.toyStart, four) || same(c.toys, c.toyStart)) return false
  if (!Array.isArray(c.paper) || !permutation(c.paper.map(v => v?.slot), parts) ||
    !c.paper.every((p, i) => p.id === i && range(p.rotation, 1, 3))) return false
  if (!range(c.fm, 876, 1079) || !range(c.radioStart, 875, 1080) || c.radioStart === c.fm) return false
  if (!range(c.mirror, -25, 25) || !range(c.mirrorStart, -45, 45) || Math.abs(c.mirrorStart - c.mirror) <= 2) return false
  return Array.isArray(c.boxes) && range(c.boxes.length, 6, boxSlots.length) &&
    subset(c.placements, [...boxSlots.keys()]) && c.placements.length === c.boxes.length &&
    [0, 1, 3, 4, 5].every(slot => c.placements.includes(slot)) &&
    c.boxes.every(x => colors.includes(x)) && countBoxes(c.boxes).every(n => range(n, 1, 4))
}

export function validPuzzles(s, inventory, door) {
  if (!validConfig(s?.config) || !subset(s.solved, puzzles.map(p => p.id))) return false
  if (!subset(inventory, Object.values(items).map(item => item.id))) return false
  const done = id => s.solved.includes(id)
  const has = key => inventory.includes(items[key].id)
  if (![s.power,s.installed,s.inserted,s.placed].every(v => typeof v === 'boolean')) return false
  if (s.equipped !== null && !inventory.includes(s.equipped)) return false
  if (has('batteries') && s.installed || has('paper') && s.placed || has('key') && s.inserted) return false
  if ((has('key') || s.inserted) && !done(5) || s.power && (!done(1) || !s.installed)) return false
  if (s.power && (has('lamp') ? s.equipped !== items.lamp.id : s.placed && !done(2))) return false
  if (done(2) && (!s.placed || !s.installed) || done(6) && !s.inserted) return false
  for (const puzzle of puzzles) if (done(puzzle.id) && !puzzle.requires.every(done)) return false
  const c = s.config
  if (!permutation(s.fuses, colors) || done(1) !== same(s.fuses, c.fuses) ||
    !permutation(s.toys, four) || done(5) !== same(s.toys, c.toys)) return false
  if (!Array.isArray(s.paper) || s.paper.length !== 3 || !s.paper.every((p, i) =>
    p?.id === i && p.slot === c.paper[i].slot && range(p.rotation, 0, 3) &&
    typeof p.snapped === 'boolean' && (!p.snapped || !p.rotation)) ||
    done(3) !== s.paper.every(p => p.snapped)) return false
  if (!range(s.radio, 875, 1080) || done(4) && s.radio !== c.fm) return false
  if (!Number.isFinite(s.wound) || s.wound < 0 || s.wound > 1 || done(6) !== (s.wound === 1) ||
    (s.wound && !s.inserted)) return false
  if (!digits(s.wheels, 3) || done(7) !== same(s.wheels, countBoxes(c.boxes)) ||
    !range(s.mirror, -45, 45) || done(8) !== (Math.abs(s.mirror - c.mirror) <= 2) ||
    (!done(7) && s.mirror !== c.mirrorStart)) return false
  if (!range(s.attempts, 0, Number.MAX_SAFE_INTEGER) || s.floodTriggered !== (s.attempts >= 3)) return false
  return door?.locked === !done(10) && Number.isFinite(door.angle) &&
    door.angle >= 0 && door.angle <= Math.PI / 2 && [0, Math.PI / 2].includes(door.targetAngle) &&
    (!door.locked || (!door.angle && !door.targetAngle))
}

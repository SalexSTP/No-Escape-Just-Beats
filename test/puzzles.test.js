import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, initialState, accessCode, sequenceText, countBoxes, items, same } from '../src/puzzles/Generation.js'
import { validPuzzles } from '../src/puzzles/Validation.js'
import { PuzzleManager } from '../src/puzzles/PuzzleManager.js'
import { Inventory } from '../src/inventory/Inventory.js'

function arrange(p, row, goal) {
  goal.forEach((value, i) => {
    if (row[i] !== value) p.swap(i, row.indexOf(value))
  })
}

function check(p) {
  const door = { locked: !p.solved(10), angle: 0, targetAngle: 0 }
  const ids = p.inventory.slots.filter(Boolean).map(item => item.id)
  assert.ok(validPuzzles(JSON.parse(JSON.stringify(p.state)), ids, door))
}

test('every rug order prints only symbols, validates its code and has 23 equally likely successors', () => {
  const paths = (count, previous) => Array.from({length:count}, (_,i) =>
    generate(() => (i + 0.5) / count, undefined, undefined, previous))
  const all = paths(24)
  const orders = new Set(all.map(c => c.order.join('')))
  assert.equal(orders.size,24)
  for (const config of all) {
    const { order } = config
    const key = order.join('')
    assert.equal([...key].sort().join(''),'0123')
    const expected = new Set(orders)
    expected.delete(key)
    assert.deepEqual(new Set(paths(23,order).map(c=>c.order.join(''))),expected)
    assert.equal(order.join(''),key)
    const printed = sequenceText(config).split(' ')
    const symbols = ['⚡︎','♫','★','👁︎']
    assert.deepEqual(printed,order.map(i=>symbols[i]))
    for (const digits of [[0,2,5,9],[0,0,7,7],[0,0,0,0]]) {
      const state = initialState({...config,digits})
      state.solved = [1,2,3,4,5,6,7,8,9]
      const p = new PuzzleManager(state,new Inventory())
      const code = printed.map(symbol=>digits[symbols.indexOf(symbol)]).join('')
      assert.ok(p.open(10))
      assert.equal(p.submit('1111'),'DENIED')
      assert.equal(p.submit(code),'Access granted')
      assert.ok(p.solved(10))
    }
  }
})

test('1000 layouts can be solved from the recorded clues, including leading zeroes and repeats', () => {
  let seed = 59, zeros = 0, repeats = 0
  for (let i = 0; i < 1000; i++) {
    const c = generate(() => (seed = seed * 16807 % 2147483647) / 2147483647)
    const s = initialState(c)
    const p = new PuzzleManager(s, new Inventory())
    check(p)
    const code = accessCode(c)
    assert.match(code, /^\d{4}$/)
    if (code.startsWith('0')) zeros++
    if (new Set(code).size < 4) repeats++
    assert.equal(new Set(c.order).size, 4)
    assert.ok(!same(c.fuses, s.fuses) && !same(c.toys, s.toys))
    assert.ok(c.fm > 875 && c.fm < 1080 && c.fm !== s.radio)
    assert.equal(new Set(c.placements).size, c.boxes.length)
    assert.ok([0,1,3,4,5].every(slot => c.placements.includes(slot)))
    const seen = []
    p.addEventListener('puzzle-solved', e => seen.push(e.detail.id))
    for (const id of [9,5,6,7,8,1,2,3,4,10]) {
      assert.ok(p.open(id))
      if (id === 1) arrange(p, s.fuses, c.fuses)
      if (id === 2) {
        p.collect('paper')
        assert.equal(p.consume('paper','placed'),false)
        p.equip(items.paper.id)
        assert.ok(p.consume('paper','placed'))
        p.toggle()
      }
      if (id === 3) {
        for (const part of s.paper) {
          assert.equal(p.paper(part.id, 'place', part.id), false)
          for (let j = 0; j < 4 && part.rotation; j++) p.paper(part.id, 'rotate')
          assert.equal(p.paper(part.id, 'place', (part.id + 1) % 3), false)
          p.paper(part.id, 'place', part.id)
        }
      }
      if (id === 4) {
        for (let j = 0; j < 25 && c.fm !== s.radio; j++) p.adjust(Math.sign(c.fm - s.radio))
        p.advance(1.5)
      }
      if (id === 5) arrange(p, s.toys, c.toys)
      if (id === 6) {
        p.collect('key')
        p.equip(items.key.id); p.consume('key','inserted');p.advance(5)
        assert.equal(s.wound,0)
        p.wind(3*Math.PI)
        p.close()
        check(p)
        p.open(6)
        p.wind(3*Math.PI)
      }
      if (id === 7) {
        const counts = countBoxes(c.boxes)
        assert.equal(counts.reduce((a, b) => a + b), c.boxes.length)
        counts.forEach((value, wheel) => p.adjust(value, wheel))
      }
      if (id === 8) p.adjust(c.mirror - s.mirror)
      if (id === 9) p.lift()
      if (id === 10) {
        const solution = c.order.map(index => c.digits[index]).join('')
        assert.equal(solution, code)
        p.submit(solution)
        p.submit(solution)
      }
      assert.equal(p.solved(id), true, 'unsolved puzzle ' + id)
      p.close()
    }
    assert.equal(seen.length, 10)
    assert.equal(new Set(seen).size, 10)
    check(p)
  }
  assert.ok(zeros > 0 && repeats > 0)
})

test('prerequisites and incomplete entries block guesses. Threshold is one-shot across reload', () => {
  const s = initialState()
  const p = new PuzzleManager(s, new Inventory())
  assert.ok(!p.open(8))
  assert.ok(!p.collect('key'))
  assert.equal(p.open(4),false)
  assert.equal(p.open(10),false)
  p.open(1)
  arrange(p,s.fuses,s.config.fuses)
  p.close()
  p.open(4)
  p.adjust(s.config.fm - s.radio)
  assert.equal(s.radio,s.config.fm)
  p.advance(1);assert.ok(!p.solved(4));p.adjust(1);p.advance(1);assert.ok(!p.solved(4))
  p.close()
  p.open(10)
  const code = accessCode(s.config)
  const wrong = code === '0000' ? '1234' : '0000'
  p.submit(code)
  assert.equal(s.attempts, 0)
  assert.ok(!p.solved(10))
  s.solved.push(2,3,4,5,6,7,8,9)
  p.submit('123')
  assert.equal(s.attempts, 0)
  let alarms = 0
  p.addEventListener('flood-threshold', () => alarms++)
  for (let i = 0; i < 4; i++) p.submit(wrong)
  assert.equal(s.attempts, 4)
  assert.equal(alarms, 1)
  const restored = new PuzzleManager(structuredClone(s), new Inventory())
  restored.addEventListener('flood-threshold', () => alarms++)
  restored.open(10)
  restored.submit(wrong)
  restored.submit(code)
  assert.equal(alarms, 1)
  assert.ok(restored.solved(10))
})

test('incoherent puzzle states and unearned inventory are rejected', () => {
  const s = initialState()
  const door = { locked: true, angle: 0, targetAngle: 0 }
  assert.equal(validPuzzles(s, [items.key.id], door), false)
  for (const patch of [{ solved: [8] }, { paper: [] }, { config: null }, { config: { ...s.config, placements: [] } }, { equipped: items.key.id },
    { attempts: 3 }, { radio: 1081 }, { fuses: ['red','red','blue'] }, { wound: 0.3 }]) {
    assert.equal(validPuzzles({ ...s, ...patch }, [], door), false)
  }
})

test('FM spans every interior tenth, avoids immediate repetition and resets dwell', () => {
  for (let i=0; i<204; i++) {
    const fixed = () => (i+0.5)/204
    const c = generate(fixed)
    assert.equal(c.fm,876+i)
    assert.notEqual(generate(fixed,c.fm).fm,c.fm)
  }
  const p = new PuzzleManager(initialState(),new Inventory())
  p.state.solved.push(1)
  p.open(4)
  p.adjust(-1000)
  assert.equal(p.state.radio,875)
  p.adjust(1000)
  assert.equal(p.state.radio,1080)
  p.adjust(p.state.config.fm-1080)
  p.advance(1.49)
  p.adjust(-1)
  p.adjust(1)
  p.advance(0.1)
  assert.ok(!p.solved(4))
  p.advance(1.4)
  assert.ok(p.solved(4) && !p.solved(3))
})

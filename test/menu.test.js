import test from 'node:test'
import assert from 'node:assert/strict'
import { SettingsManager } from '../src/systems/SettingsManager.js'
import { GameState, State } from '../src/core/GameState.js'

test('settings validate persisted fields and preserve safe preferences', t => {
  let saved = JSON.stringify({ scale: 500, shadows: 333, muted: 'yes', master: 42, invert: true })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => saved, setItem: (_, value) => { saved = value } },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const settings = new SettingsManager(true)
  assert.equal(settings.values.master, 42)
  assert.equal(settings.values.invert, true)
  assert.equal(settings.values.muted, false)
  assert.equal(settings.preset, 'high')
  settings.change('preset', 'low')
  assert.equal(new SettingsManager(false).preset, 'low')
  settings.change('scale', 87)
  assert.equal(settings.preset, 'custom')
  settings.change('reset')
  assert.deepEqual(settings.values, settings.defaults)
  saved = '{'
  assert.deepEqual(new SettingsManager(true).values, settings.defaults)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('Blocked') } })
  const temporary = new SettingsManager(false)
  assert.equal(temporary.change('music', 23), false)
  assert.equal(temporary.values.music, 23)
})

test('visibility restores the room and cannot restart an ended session', () => {
  const state = new GameState()
  state.enter(State.TEST_ROOM)
  state.pause()
  state.pause()
  state.resume()
  assert.equal(state.current, State.TEST_ROOM)
  state.enter(State.SESSION_ENDED)
  state.pause()
  state.resume()
  assert.equal(state.current, State.SESSION_ENDED)
})

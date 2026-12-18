import test from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { GameLoop } from '../src/core/GameLoop.js'
import { EventManager } from '../src/core/EventManager.js'
import { PhysicsManager } from '../src/core/PhysicsManager.js'
import { GameState, State } from '../src/core/GameState.js'
import { AssetManager } from '../src/core/AssetManager.js'

test('one frame at a time, bounded catch-up, no hidden time on resume', t => {
  const pending = new Map()
  let id = 0
  globalThis.requestAnimationFrame = callback => {
    pending.set(++id, callback)
    return id
  }
  globalThis.cancelAnimationFrame = key => pending.delete(key)
  t.after(() => {
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  function frame(now) {
    assert.equal(pending.size, 1)
    const callback = pending.get(id)
    pending.delete(id)
    callback(now)
  }
  let steps = 0
  let renders = 0
  const loop = new GameLoop({
    fixedUpdate: () => steps++,
    update: dt => assert.ok(dt <= 0.1),
    render: () => renders++,
    onError: assert.fail,
  })
  loop.resume()
  loop.resume()
  frame(0)
  frame(50)
  assert.equal(steps, 3)
  frame(10000)
  assert.equal(steps, 9)
  frame(10007)
  assert.ok(loop.accumulator > 0)
  loop.pause()
  assert.equal(loop.accumulator, 0)
  assert.equal(pending.size, 0)
  loop.resume()
  frame(50000)
  assert.equal(steps, 9)
  assert.equal(renders, 5)
  loop.pause()
})

test('reset and pause transitions', () => {
  const state = new GameState()
  state.startSession()
  state.pause()
  assert.equal(state.current, State.LOADING)
  state.ready()
  state.pause()
  assert.equal(state.current, State.PAUSED)
  state.resume()
  assert.equal(state.current, State.MAIN_MENU)
  state.reset()
  assert.equal(state.current, State.BOOT)
})

test('native listeners can be removed together', () => {
  const events = new EventManager()
  const target = new EventTarget()
  let calls = 0
  events.listen(target, 'resize', event => {
    assert.equal(event.currentTarget, target)
    calls++
  })
  target.dispatchEvent(new Event('resize'))
  events.dispose()
  target.dispatchEvent(new Event('resize'))
  assert.equal(calls, 1)
})

test('Rapier initializes, drops a ball, resolves floor contact and frees bodies', async t => {
  const physics = new PhysicsManager()
  await physics.init()
  t.after(() => physics.dispose())
  const floor = physics.createBody({ x: 0, y: -0.1, z: 0 })
  physics.addCollider(floor, RAPIER.ColliderDesc.cuboid(5, 0.1, 5))
  const ball = physics.createBody({ x: 0, y: 3, z: 0 }, true)
  physics.addCollider(ball, RAPIER.ColliderDesc.ball(0.32))
  physics.step()
  assert.ok(ball.translation().y < 3)
  for (let i = 0; i < 180; i++) physics.step()
  assert.ok(Math.abs(ball.translation().y - 0.32) < 0.01)
  physics.removeBody(ball)
  assert.equal(physics.world.colliders.len(), 1)
})

test('assets share pending loads and release even when disposed mid-load', async () => {
  const assets = new AssetManager()
  let released = 0
  assets.loaders.texture.loadAsync = async () => ({ isTexture: true, dispose: () => released++ })
  const pending = assets.load('texture', 'test')
  assert.equal(pending, assets.load('texture', 'test'))
  assets.dispose()
  assert.equal(await pending, null)
  assert.equal(released, 1)
})

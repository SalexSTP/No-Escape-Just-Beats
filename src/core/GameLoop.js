import { gameConfig } from '../config/gameConfig.js'

export class GameLoop {
  constructor({ fixedUpdate, update, render, onError }) {
    Object.assign(this, { fixedUpdate, update, render, onError })
    this.frameId = null
    this.accumulator = 0
  }

  resume() {
    if (this.frameId !== null) return
    this.lastTime = null
    this.frameId = requestAnimationFrame(this.tick)
  }

  pause() {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId)
    this.frameId = null
  }

  tick = (now) => {
    try {
      const elapsed = (now - (this.lastTime ?? now)) / 1000
      this.lastTime = now
      const delta = Math.min(elapsed, gameConfig.maxDelta)
      const step = gameConfig.physics.timestep
      this.accumulator += delta
      while (this.accumulator >= step) {
        this.fixedUpdate(step)
        this.accumulator -= step
      }
      this.update(delta, now)
      this.render()
      if (this.frameId !== null) this.frameId = requestAnimationFrame(this.tick)
    } catch (error) {
      this.pause()
      this.onError(error)
    }
  }
}

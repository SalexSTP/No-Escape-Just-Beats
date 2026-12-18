import { gameConfig } from '../config/gameConfig.js'

export class GameLoop {
  constructor({ fixedUpdate, update, render, onError }) {
    Object.assign(this, { fixedUpdate, update, render, onError })
    this.frameId = null
    this.resetTiming()
  }

  resetTiming() {
    this.lastTime = null
    this.accumulator = 0
  }

  resume() {
    if (this.frameId !== null) return
    this.resetTiming()
    this.frameId = requestAnimationFrame(this.tick)
  }

  pause() {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId)
    this.frameId = null
    this.resetTiming()
  }

  tick = (now) => {
    try {
      const elapsed = (now - (this.lastTime ?? now)) / 1000
      this.lastTime = now
      const delta = Math.max(0, Math.min(elapsed, gameConfig.maxDelta))
      const { timestep, maxSubsteps } = gameConfig.physics
      // Drop excess time on a long stall instead of accumulating catch-up debt.
      this.accumulator = Math.min(this.accumulator + delta, timestep * maxSubsteps)
      const steps = Math.floor(this.accumulator / timestep)
      for (let i = 0; i < steps; i++) this.fixedUpdate(timestep)
      this.accumulator -= steps * timestep
      this.update(delta, now, this.accumulator / timestep)
      this.render()
      if (this.frameId !== null) this.frameId = requestAnimationFrame(this.tick)
    } catch (error) {
      this.pause()
      this.onError(error)
    }
  }
}

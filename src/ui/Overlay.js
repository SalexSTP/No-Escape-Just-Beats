import { gameConfig } from '../config/gameConfig.js'

export class Overlay {
  constructor() {
    document.title = gameConfig.title
    this.panel = document.querySelector('#diagnostics')
    this.counter = document.querySelector('#counter')
    this.alert = document.querySelector('[role=alert]')
    this.fields = new Map(Array.from(document.querySelectorAll('#diagnostics dd'), field => [field.id, field]))
  }

  set(name, value) {
    this.fields.get(name).textContent = value
    if (name === 'fps') this.counter.textContent = value
  }

  reset() {
    this.panel.hidden = true
    this.alert.hidden = true
    this.set('state', 'Loading')
    for (const name of ['renderer', 'physics', 'assets']) this.set(name, 'Starting')
    this.resetFps()
  }

  resetFps() {
    this.since = null
    this.frames = 0
    this.set('fps', '— FPS')
  }

  frame(now) {
    if (this.since === null) {
      this.since = now
      return
    }
    this.frames++
    const elapsed = now - this.since
    if (elapsed < 500) return
    this.set('fps', Math.round(this.frames * 1000 / elapsed) + ' FPS')
    this.frames = 0
    this.since = now
  }

  error(error) {
    this.panel.hidden = false
    this.set('state', 'Error')
    for (const name of ['renderer', 'physics', 'assets', 'fps']) this.set(name, 'Offline')
    this.alert.textContent = error.message || String(error)
    this.alert.hidden = false
  }
}

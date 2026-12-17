export class FpsCounter {
  constructor(element) {
    this.element = element
    this.reset()
  }

  setEnabled(enabled) {
    if (enabled && this.element.hidden) this.reset()
    this.element.hidden = !enabled
  }

  reset() {
    this.since = null
    this.frames = 0
    this.element.textContent = '— FPS'
  }

  frame(now) {
    if (this.element.hidden) return
    if (this.since === null) {
      this.since = now
      return
    }
    this.frames++
    const elapsed = now - this.since
    if (elapsed < 500) return
    this.element.textContent = Math.round(this.frames * 1000 / elapsed) + ' FPS'
    this.frames = 0
    this.since = now
  }
}

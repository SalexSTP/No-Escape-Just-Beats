import { EventManager } from '../core/EventManager.js'
import { State } from '../core/GameState.js'

const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyC'])

export class PlayerInput {
  keys = new Set()
  events = new EventManager()
  pending = false
  lockStart = Infinity

  constructor(session, canvas) {
    this.session = session
    this.canvas = canvas
    const { events } = this
    events.listen(document, 'pointerlockchange', event => {
      if (document.pointerLockElement !== canvas) {
        this.keys.clear()
        this.lockStart = Infinity
        session.pause()
        return
      }
      if (session.active) return
      // A late browser grant must not reactivate a menu the user has left.
      if (!this.pending || document.hidden || !document.hasFocus()) return this.release()
      this.pending = false
      this.keys.clear()
      this.lockStart = event.timeStamp
      session.activate()
    })
    events.listen(document, 'pointerlockerror', this.failed)
    events.listen(window, 'blur', this.interrupt)
    events.listen(document, 'fullscreenchange', this.interrupt)
    events.listen(canvas, 'dragstart', event => {
      if (this.active && event.cancelable) event.preventDefault()
    })
    events.listen(document, 'keydown', this.keydown)
    events.listen(document, 'keyup', event => this.keys.delete(event.code))
    events.listen(document, 'mousemove', event => {
      // Consume each relative sample once. Ignore queued events from the previous context.
      if (this.active && event.timeStamp >= this.lockStart) {
        session.player.look(event.movementX, event.movementY)
      }
    })
    events.listen(document, 'click', event => {
      if (this.active && event.target === canvas && event.button === 0) session.perform('use')
    })
    events.listen(document, 'contextmenu', event => {
      if (!this.active) return
      if (event.cancelable) event.preventDefault()
      session.perform('inspect')
    })
    events.listen(document, 'wheel', event => {
      if (this.active && session.perform('adjust', Math.sign(event.deltaY)) && event.cancelable) event.preventDefault()
    }, { passive: false })
  }

  get active() {
    return !this.disposed && this.session.active && this.session.game.menu.page === 'playing' &&
      document.pointerLockElement === this.canvas && !document.hidden && document.hasFocus()
  }

  interrupt = () => {
    if (this.session.active) this.session.pause()
    else this.release()
  }

  // Called directly from Begin, Resume or Close, never from a timer or lock-loss event.
  request() {
    if (this.pending || this.disposed) return
    this.pending = true
    try {
      const request = this.canvas.requestPointerLock()
      request?.catch(this.failed)
    } catch {
      this.failed()
    }
  }

  failed = () => {
    if (this.disposed || !this.pending) return
    this.pending = false
    this.session.lockFailed()
  }

  keydown = event => {
    if (!this.active || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    const code = event.code
    if (movement.has(code)) {
      if (!event.repeat) this.keys.add(code)
      return
    }
    if (event.cancelable && (code === 'Tab' || code === 'Space')) event.preventDefault()
    if (event.repeat) return
    if (code === 'KeyP' || code === 'Escape') this.session.pause()
    if (code === 'Tab') this.session.screen(State.INVENTORY, 'inventory')
    if (code === 'KeyE') this.session.perform('use')
    if (code === 'Space') this.session.perform('special')
  }

  release() {
    this.lockStart = Infinity
    this.pending = false
    this.keys.clear()
    this.session.player.stop()
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  dispose() {
    this.disposed = true
    this.events.dispose()
    this.release()
  }
}

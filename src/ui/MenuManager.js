import { State } from '../core/GameState.js'
import { SettingsMenu } from './SettingsMenu.js'
import { renderCollections } from './Collections.js'

function animated(element) {
  return Promise.allSettled(element.getAnimations().map(animation => animation.finished))
}

// Firefox exposes scrollbar-color but no thumb pseudo-element. Only change
// the color over the native thumb, leaving all scrolling to the browser.
function highlightThumb(panel, x, y) {
  const bounds = panel.getBoundingClientRect()
  const height = panel.clientHeight
  const ratio = height / panel.scrollHeight
  const top = panel.scrollTop * ratio
  const localY = y - bounds.top
  const overThumb = ratio < 1 && x >= bounds.left + panel.clientWidth &&
    x < bounds.right && localY >= top && localY < top + height * ratio
  panel.classList.toggle('thumb-hover', overThumb)
}

export class MenuManager {
  constructor(game) {
    this.game = game
    this.root = document.querySelector('#menu')
    this.dialog = document.querySelector('dialog')
    this.fade = document.querySelector('#fade')
    this.buttons = [...this.root.querySelectorAll('nav button')]
    this.settings = new SettingsMenu(game)
    renderCollections()
    this.show('home', false)
    this.root.inert = false

    const { events, environment, audio } = game
    events.listen(this.root, 'click', event => {
      const button = event.target.closest('button')
      if (button && !this.busy) this.act(button.dataset.action)
    })
    events.listen(document, 'keydown', this.keydown)
    if (!CSS.supports('selector(::-webkit-scrollbar)')) {
      for (const panel of [...this.root.children, this.dialog]) {
        events.listen(panel, 'pointermove', event => {
          highlightThumb(event.currentTarget, event.clientX, event.clientY)
        })
        events.listen(panel, 'pointerleave', () => panel.classList.remove('thumb-hover'))
      }
    }
    events.listen(window, 'pointermove', event => {
      if (this.page !== 'home' || this.dialog.open) return
      environment.pointer.set(2 * event.clientX / innerWidth - 1, 2 * event.clientY / innerHeight - 1)
    })
    const centerPointer = () => environment.pointer.set(0, 0)
    events.listen(document.documentElement, 'pointerleave', centerPointer)
    events.listen(window, 'blur', centerPointer)
    for (const button of this.buttons) {
      events.listen(button, 'pointerenter', event => {
        event.currentTarget.classList.add('pointed')
        audio.playMenu('hover')
      })
      events.listen(button, 'pointerleave', event => event.currentTarget.classList.remove('pointed'))
    }

    // Capture trusted selections before the modal intercepts bubbling clicks.
    events.listen(document, 'click', async event => {
      if (!event.target.closest('button') || !audio.menuBuffers.size) return
      try {
        if (!audio.listener && await audio.unlock(event, game.camera)) audio.playMenu('music')
        audio.playMenu('select')
      } catch (error) {
        console.warn('Menu audio unavailable', error)
      }
    }, true)
    events.listen(this.dialog, 'click', () => this.dismiss(false))
    events.listen(this.dialog.querySelector('article'), 'click', event => {
      event.stopPropagation()
      const button = event.target.closest('button')
      if (button) this.dismiss(button.dataset.action === 'confirm')
    })
    events.listen(this.dialog, 'cancel', event => {
      event.preventDefault()
      this.dismiss(false)
    })
  }

  keydown = event => {
    if (this.dialog.open || this.busy) return
    if (event.key === 'Escape' && this.page !== 'home') {
      if (!event.repeat && !document.fullscreenElement) this.act('home')
      return
    }
    if (this.page !== 'home' || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    const index = this.buttons.indexOf(document.activeElement)
    const length = this.buttons.length
    const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? length : index) - 1
    this.buttons[(next + length) % length].focus()
  }

  act(action) {
    if (action === 'exit') {
      this.game.environment.pointer.set(0, 0)
      this.dialog.showModal()
      return
    }
    if (action === 'reset') return this.settings.change('reset')
    if (action === 'play' || this.page === 'preview') {
      this.transition(action === 'play' ? 'preview' : 'home')
      return
    }
    if (this.page === 'ended') this.game.enter(State.MAIN_MENU)
    if (action !== 'home') this.game.audio.playMenu('submenu')
    this.show(action)
  }

  show(page, focus = true) {
    const previous = this.page
    this.page = page
    this.game.environment.pointer.set(0, 0)
    for (const section of this.root.children) section.hidden = section.id !== page
    const active = document.getElementById(page)
    active.scrollTop = 0
    if (!focus) return
    const target = page === 'home'
      ? this.buttons.find(button => button.dataset.action === previous) ?? this.buttons[0]
      : active.querySelector('h2')
    target.focus({ preventScroll: true })
  }

  async transition(page) {
    this.busy = true
    this.root.inert = true
    this.game.audio.playMenu('transition')
    this.game.enter(State.LOADING)
    this.fade.classList.add('black')
    await animated(this.fade)
    if (this.disposed) return
    this.game.enter(page === 'preview' ? State.PREVIEW : State.MAIN_MENU)
    this.show(page, false)
    this.fade.classList.remove('black')
    await animated(this.fade)
    if (this.disposed) return
    this.root.inert = false
    this.busy = false
    const target = page === 'home' ? this.buttons[0] : document.querySelector('#preview h2')
    target.focus({ preventScroll: true })
  }

  async dismiss(confirm) {
    if (this.busy) return
    this.busy = true
    this.dialog.classList.add('closing')
    await animated(this.dialog)
    if (this.disposed) return
    this.dialog.close()
    if (!confirm) this.root.querySelector('[data-action=exit]').focus()
    this.dialog.classList.remove('closing')
    this.busy = false
    if (confirm) {
      this.show('ended')
      this.game.enter(State.SESSION_ENDED)
    }
  }

  dispose() {
    this.disposed = true
    this.dialog.close()
    this.dialog.classList.remove('closing')
    this.fade.classList.remove('black')
    this.root.inert = true
  }
}

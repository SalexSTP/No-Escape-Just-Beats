import { formatTime } from '../systems/ChapterClock.js'
import { generate } from '../puzzles/Generation.js'
import { newRun } from '../systems/SaveManager.js'
import { characters } from '../config/characters.js'
import { roomName } from '../world/basement/Layout.js'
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
    this.notice = document.querySelector('#save-notice')
    this.picker = document.querySelector('#characters')
    this.startButton = this.picker.querySelector('[data-action=start]')
    game.events.listen(this.picker, 'change', () => {
      this.startButton.disabled = !this.picker.querySelector('input:checked')
    })
    this.buttons = [...this.root.querySelectorAll('#home nav button')]
    this.settings = new SettingsMenu(game)
    renderCollections()
    this.show('home', false)
    this.root.inert = false

    const { events, environment, audio } = game
    events.listen(this.root, 'click', event => {
      const button = event.target.closest('button')
      if (button?.dataset.action && !this.busy) this.act(button.dataset.action)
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
      if (game.session || this.busy || this.page !== 'home' || this.dialog.open) return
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
      if (event.target.closest('[data-action=resume], [data-action=new], [data-action=continue], [data-action=retry]') && event.isTrusted) {
        try {
          await audio.unlock(event, game.session?.camera ?? game.camera)
        } catch (error) {
          console.warn('Puzzle audio unavailable', error)
        }
      }
      if (!event.target.closest('button') || !audio.menuBuffers.size) return
      try {
        if (!audio.listener && await audio.unlock(event, game.session?.camera ?? game.camera)) audio.playMenu('music')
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
    if (this.dialog.open || this.busy || this.page === 'playing' || event.ctrlKey || event.altKey || event.metaKey) return
    if (this.game.session && event.key === 'Escape') {
      if (event.repeat || this.game.session.ended) return
      if (this.page === 'puzzle' || this.page === 'inventory') return this.act('resume')
      if (this.page === 'settings' || this.page === 'controls') this.show('pause')
      else if (this.page !== 'pause') this.game.session.screen(State.PAUSED, 'pause')
      return
    }
    if (event.key === 'Escape' && this.page !== 'home') {
      if (!event.repeat && !document.fullscreenElement) this.act('home')
      return
    }
    if (!['home', 'pause'].includes(this.page) || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
    const buttons = this.page === 'home' ? this.buttons.filter(button => !button.hidden) : [...this.root.querySelectorAll('#pause nav button')]
    event.preventDefault()
    const index = buttons.indexOf(document.activeElement)
    const length = buttons.length
    const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? length : index) - 1
    buttons[(next + length) % length].focus()
  }

  notify(text) {
    clearTimeout(this.noticeTimeout)
    this.notice.textContent = text
    this.notice.hidden = false
    this.noticeTimeout = setTimeout(() => { this.notice.hidden = true }, 6500)
  }

  refreshSave() {
    const { run, message } = this.game.saves.read()
    const [resume, fresh] = this.buttons
    const summary = document.querySelector('#run-summary')
    summary.hidden = resume.hidden = !run
    resume.classList.toggle('primary', !!run)
    fresh.classList.toggle('primary', !run)
    if (run) {
      const time = new Date(run.savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
      summary.textContent = roomName + ' · ' + characters[run.characterId].name + '\nLast saved ' + time
    } else if (message) this.notify(message)
    return run
  }

  confirm(action) {
    const prompts = {
      exit: ['Leaving already?', "Mr. X hasn't even dropped his new single.", 'Stay', 'Exit'],
      new: ['Start a new run?', 'Your current run will be replaced.', 'Cancel', 'New Game'],
      restart: ['Restart this run?', 'Your current progress will be reset.', 'Cancel', 'Restart'],
      discard: ['Leave without saving?', 'The latest changes could not be saved.', 'Cancel', 'Leave'],
    }
    const [title, detail, cancel, accept] = prompts[action]
    this.confirmAction = action
    this.game.environment.pointer.set(0, 0)
    this.dialog.querySelector('#question').textContent = title
    this.dialog.querySelector('#quip').textContent = detail
    this.dialog.querySelector('[data-action=stay]').textContent = cancel
    this.dialog.querySelector('[data-action=confirm]').textContent = accept
    this.dialog.showModal()
  }

  fresh(characterId) {
    const run = newRun(characterId)
    const previous = this.game.session?.run.config ?? this.game.saves.read().run?.puzzles.config
    const order = this.lastOrder ?? previous?.order ?? this.game.saves.completedOrder()
    run.config = generate(Math.random, previous?.fm, previous?.boxes.length, order)
    return this.transition(run).catch(this.game.fail)
  }

  async chapterEnd(outcome,escape) {
    this.busy = this.root.inert = true
    this.fade.classList.add('black')
    await animated(this.fade)
    if (this.disposed) return
    if (escape) {
      document.querySelector('#escape-time').textContent = formatTime(Math.floor(escape.elapsed))
      document.querySelector('#time-left').textContent = formatTime(escape.remaining)
      document.querySelector('#grace').textContent = formatTime(escape.grace)
      renderCollections()
    } else {
      document.querySelector('#failure h2').textContent = outcome === 'flooded' ? 'FLOODED' : "TIME'S UP"
    }
    this.root.inert = false
    this.show(escape ? 'escaped' : 'failure')
    this.fade.classList.remove('black')
    await animated(this.fade)
    this.busy = false
  }

  act(action) {
    if (action === 'retry') return this.fresh(this.game.session.run.characterId)
    if (action === 'exit' || action === 'restart') return this.confirm(action)
    if (action === 'reset') return this.settings.change('reset')
    if (action === 'resume') {
      this.game.session.closePuzzle()
      return this.game.session.input.request()
    }
    if (action === 'finish') return this.transition().catch(this.game.fail)
    if (action === 'new') {
      if (this.refreshSave()) return this.confirm('new')
      return this.show('characters')
    }
    if (action === 'start') {
      const choice = this.picker.querySelector('input:checked')
      if (choice) return this.fresh(choice.value)
      return
    }
    if (action === 'continue') {
      const saved = this.refreshSave()
      if (saved) {
        const { id, characterId, createdAt, environment, state } = saved
        this.transition({ id, characterId, createdAt, environment, state }, saved).catch(this.game.fail)
      } else {
        this.notify('Run unavailable. Start a new game instead.')
        this.buttons[1].focus()
      }
      return
    }
    if (action === 'leave') {
      if (!this.game.session.save()) return this.confirm('discard')
      return this.transition().catch(this.game.fail)
    }
    if (this.game.session && action === 'home') return this.show('pause')
    if (this.page === 'ended') this.game.enter(State.MAIN_MENU)
    if (action !== 'home') this.game.audio.playMenu('submenu')
    this.show(action)
  }

  show(page, focus = true) {
    const previous = this.page
    if (page !== previous && this.game.session?.input.pending) this.game.session.input.release()
    this.page = page
    this.game.environment.pointer.set(0, 0)
    for (const section of this.root.children) section.hidden = section.id !== page
    this.root.hidden = page === 'playing'
    if (this.root.hidden) return
    if (page === 'home') this.refreshSave()
    if (page === 'characters') {
      for (const option of this.picker.querySelectorAll('input')) option.checked = false
      this.startButton.disabled = true
    }
    const active = document.getElementById(page)
    if (['settings', 'controls'].includes(page)) {
      active.querySelector('.back').textContent = this.game.session ? '←  Back to Pause' : '←  Back to Main Menu'
    }
    active.scrollTop = 0
    if (!focus) return
    const target = page === 'home'
      ? this.buttons.find(button => button.dataset.action === previous) ?? this.buttons.find(button => !button.hidden)
      : active.querySelector('#instrument, h2') ?? active.querySelector('button')
    target.focus({ preventScroll: true })
  }

  async transition(run, saved) {
    this.busy = true
    this.root.inert = true
    this.game.audio.playMenu('transition')
    this.game.enter(State.LOADING)
    this.fade.classList.add('black')
    await animated(this.fade)
    if (this.disposed) return
    if (run) {
      try {
        this.game.loadRoom(run, saved)
        this.lastOrder = run.config.order
      } catch (error) {
        console.error('Room initialization failed', error)
        this.notify('Could not load the room. Your previous save was kept.')
        run = null
      }
    }
    if (!run) {
      this.game.endRoom()
      this.game.enter(State.MAIN_MENU)
    }
    this.show(run ? 'begin' : 'home', false)
    this.fade.classList.remove('black')
    await animated(this.fade)
    if (this.disposed) return
    this.root.inert = false
    this.busy = false
    if (run && !saved) this.game.session.save()
    if (this.game.session?.usedFallback) this.notify('Saved position blocked. Returned to the spawn rug.')
    const target = run ? document.querySelector('#begin button') : this.buttons.find(button => !button.hidden)
    target.focus({ preventScroll: true })
  }

  async dismiss(confirm) {
    if (this.busy) return
    this.busy = true
    this.dialog.classList.add('closing')
    await animated(this.dialog)
    if (this.disposed) return
    this.dialog.close()
    this.dialog.classList.remove('closing')
    this.busy = false
    if (!confirm) return
    if (this.confirmAction === 'new') this.show('characters')
    if (this.confirmAction === 'restart') this.fresh(this.game.session.run.characterId)
    if (this.confirmAction === 'discard') this.transition().catch(this.game.fail)
    if (this.confirmAction === 'exit') {
      this.show('ended')
      this.game.enter(State.SESSION_ENDED)
    }
  }

  dispose() {
    clearTimeout(this.noticeTimeout)
    this.notice.hidden = true
    this.disposed = true
    this.dialog.close()
    this.dialog.classList.remove('closing')
    this.fade.classList.remove('black')
    this.root.inert = true
    this.root.hidden = false
  }
}

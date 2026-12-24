import { formatTime } from '../systems/ChapterClock.js'
import { items } from '../puzzles/Generation.js'

export class GameplayHUD {
  constructor() {
    this.root = document.querySelector('#hud')
    this.stamina = document.querySelector('#stamina')
    this.timers = document.querySelector('#timers')
    this.main = document.querySelector('#countdown')
    this.flood = document.querySelector('#flood-time')
    this.prompt = document.querySelector('#prompt')
    this.message = document.querySelector('#lock-error')
    this.message.hidden = true
  }

  update(dt, target, player) {
    const {value} = player.stamina
    const bar = this.stamina
    bar.classList.toggle('visible',value < 100 || player.motion.sprinting)
    if (value !== this.lastStamina) {
      this.lastStamina = value
      bar.setAttribute('aria-valuenow',Math.round(value))
      bar.firstElementChild.style.transform = 'scaleX(' + value/100 + ')'
      bar.dataset.level = value < 20 ? 'empty' : value < 40 ? 'low' : 'normal'
    }
    this.root.classList.toggle('aimed', !!target)
    this.prompt.hidden = !target
    if (target) {
      const text = '[E] ' + (target.prompt ?? target.name)
      if (this.prompt.textContent !== text) this.prompt.textContent = text
    }
  }

  countdown(clock) {
    const seconds = Math.ceil(clock.remaining)
    if (seconds !== this.seconds) {
      this.seconds = seconds
      this.main.textContent = formatTime(seconds)
    }
    const floodSeconds = clock.floodRemaining === null ? null : Math.ceil(clock.floodRemaining)
    if (floodSeconds !== this.floodSeconds) {
      this.floodSeconds = floodSeconds
      this.flood.hidden = floodSeconds === null
      this.flood.textContent = this.flood.hidden ? '' : formatTime(floodSeconds)
    }
  }

  inventory(slots, puzzles) {
    const list = document.querySelector('#slots')
    list.replaceChildren()
    for (const item of slots.filter(Boolean)) {
      const row = document.createElement('li')
      const button = document.createElement('button')
      button.dataset.item = item.id
      button.setAttribute('aria-pressed',String(item.id === puzzles.state.equipped))
      const icon = document.createElement('i')
      icon.className = 'item-icon ' + Object.keys(items).find(key=>items[key].id===item.id)
      button.append(icon,item.name)
      row.append(button)
      list.append(row)
    }
  }

  dispose() {
    this.timers.hidden = this.root.hidden = this.message.hidden = true
    document.querySelector('#slots').replaceChildren()
  }
}

import { items } from '../puzzles/Generation.js'

export class GameplayHUD {
  constructor() {
    this.root = document.querySelector('#hud')
    this.prompt = document.querySelector('#prompt')
    this.message = document.querySelector('#lock-error')
    this.message.hidden = true
  }

  update(dt, target) {
    this.root.classList.toggle('aimed', !!target)
    this.prompt.hidden = !target
    if (target) {
      const text = '[E] ' + (target.prompt ?? target.name)
      if (this.prompt.textContent !== text) this.prompt.textContent = text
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
    this.root.hidden = this.message.hidden = true
    document.querySelector('#slots').replaceChildren()
  }
}

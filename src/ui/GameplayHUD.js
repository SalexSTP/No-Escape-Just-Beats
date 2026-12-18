export class GameplayHUD {
  constructor() {
    this.root = document.querySelector('#hud')
    this.prompt = document.querySelector('#prompt')
    this.intro = document.querySelector('#room-intro')
    this.toast = document.querySelector('#pickup')
    this.message = document.querySelector('#lock-error')
    this.message.hidden = true
    this.hintTime = 8
    this.toastTime = 0
    this.toast.hidden = true
  }

  update(dt, target) {
    this.hintTime -= dt
    this.toastTime -= dt
    this.intro.hidden = this.hintTime <= 0
    this.toast.hidden = this.toastTime <= 0
    this.root.classList.toggle('aimed', !!target)
    this.prompt.hidden = !target
    if (target) {
      const text = '[E] ' + (target.prompt ?? target.name)
      if (this.prompt.textContent !== text) this.prompt.textContent = text
    }
  }

  pickup(item) {
    this.toast.textContent = 'Picked up · ' + item.name
    this.toastTime = 2.4
  }

  inspect(item) {
    document.querySelector('#inspection h2').textContent = item.name
    document.querySelector('#inspection p').textContent = item.description
  }

  inventory(slots) {
    const list = document.querySelector('#slots')
    list.replaceChildren()
    for (const item of slots) {
      const slot = document.createElement('li')
      const title = document.createElement('strong')
      title.textContent = item?.name ?? 'Empty'
      slot.append(title)
      if (item) slot.append(item.description)
      list.append(slot)
    }
  }

  dispose() {
    this.root.hidden = this.message.hidden = true
    document.querySelector('#slots').replaceChildren()
  }
}

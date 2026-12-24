import { achievements } from './Collections.js'

const icons = {
  plumber: 'M15 3a6 6 0 0 0-5 8L3 18a2 2 0 0 0 3 3l7-7a6 6 0 0 0 8-7l-4 4-4-4 4-4Z',
  speed: 'M10 2h4 M12 2v3 M18 7l2-2 M12 5a8.5 8.5 0 1 0 .01 0 M12 13.5l4-4',
  swim: 'M2 14q2.5 3 5 0t5 0 5 0 5 0 M2 19q2.5 3 5 0t5 0 5 0 5 0 M4 11l7-5-5-3 M11 6l4 5 M18 5a2 2 0 1 0 .01 0',
  trophy: 'M6 3h12v5a6 6 0 0 1-12 0Z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 14v6 M7 21h10',
}

export class AchievementNotifications {
  queue = []

  constructor(game) {
    this.game = game
    this.region = document.querySelector('#unlocks')
    game.events.listen(document, 'achievement-unlocked', ({detail}) => {
      const entry = achievements.find(([id]) => id === detail.id)
      if (!entry) return
      this.queue.push(entry)
      if (this.queue.length === 1) this.show()
    })
  }

  show() {
    const [id, name, description] = this.queue[0]
    const reduced = this.game.settings.values.reduced
    const card = document.createElement('div')
    card.className = 'unlock'
    card.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id] ?? icons.trophy}"/></svg>
      <div><small>Achievement unlocked</small><strong>${name}</strong>${description}</div>`
    this.region.replaceChildren(card)
    this.game.viewport.dispatchEvent(new CustomEvent('basement-audio', {
      detail: { type:'achievement-unlocked', id },
    }))
    this.timer = setTimeout(() => {
      card.remove()
      this.queue.shift()
      if (this.queue.length) this.show()
    }, reduced ? 4000 : 4700)
  }

  dispose() {
    clearTimeout(this.timer)
    this.region.replaceChildren()
    this.queue.length = 0
  }
}

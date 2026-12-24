const rows = [
  ['Audio'],
  ['master', 'Master volume'], ['music', 'Music volume'], ['effects', 'Sound effects'],
  ['ambience', 'Ambience volume'], ['ticking', 'Final ten seconds tick', 'checkbox'],
  ['muted', 'Mute', 'checkbox'],
  ['Graphics'],
  ['preset', 'Quality preset', { low: 'Low', medium: 'Medium', high: 'High', custom: 'Custom' }],
  ['scale', 'Render resolution'], ['shadows', 'Shadow quality', { 512: 'Low', 1024: 'Medium', 2048: 'High' }],
  ['fullscreen', 'Fullscreen', 'checkbox'], ['fps', 'FPS counter', 'checkbox'],
  ['reduced', 'Reduced motion', 'checkbox'],
  ['Controls'],
  ['sensitivity', 'Mouse sensitivity'], ['invert', 'Invert Y-axis', 'checkbox'],
]

function row([name, label, type]) {
  if (!label) return `<h3>${name} <small>${type ?? ''}</small></h3>`
  let control
  if (type === 'checkbox') control = `<input name="${name}" type="checkbox">`
  else if (type) {
    const options = Object.entries(type).map(([v, text]) =>
      `<option value="${v}" ${v === 'custom' ? 'disabled' : ''}>${text}</option>`)
    control = `<select name="${name}">${options.join('')}</select>`
  } else {
    const min = name === 'scale' ? 50 : name === 'sensitivity' ? 1 : 0
    control = `<input name="${name}" type="range" min="${min}" max="100"><span aria-hidden="true"></span>`
  }
  return `<label>${label}${control}</label>`
}

export class SettingsMenu {
  constructor(game) {
    this.game = game
    this.form = document.querySelector('#preferences')
    this.form.innerHTML = rows.map(row).join('')
    this.notice = document.querySelector('#notice')
    const { events } = game
    events.listen(this.form, 'input', event => {
      if (event.target.type === 'range') this.change(event.target.name, event.target.valueAsNumber)
    })
    events.listen(this.form, 'change', ({ target }) => {
      if (target.type === 'range') return
      if (target.name === 'fullscreen') return this.fullscreen(target.checked)
      const value = target.type === 'checkbox' ? target.checked :
        target.name === 'shadows' ? Number(target.value) : target.value
      this.change(target.name, value)
    })
    events.listen(document, 'fullscreenchange', () => this.syncFullscreen())
    this.syncFullscreen()
    this.refresh()
  }

  // The checkbox reports the browser's actual state, even after a native exit.
  syncFullscreen() {
    const field = this.form.elements.fullscreen
    field.checked = Boolean(document.fullscreenElement)
    field.disabled = !document.fullscreenEnabled
    const hint = 'Fullscreen is off. Select it again to restore your preference.'
    if (!field.checked && this.game.settings.values.fullscreenPreferred && !this.notice.textContent) {
      this.notice.textContent = hint
    } else if (field.checked && this.notice.textContent === hint) {
      this.notice.textContent = ''
    }
    if (field.disabled) this.notice.textContent = 'Fullscreen unavailable in this browser.'
  }

  async fullscreen(enabled) {
    const saved = this.game.settings.change('fullscreenPreferred', enabled)
    this.notice.textContent = saved ? '' : 'Fullscreen preference applies to this session only.'
    try {
      if (enabled) await document.documentElement.requestFullscreen()
      else if (document.fullscreenElement) await document.exitFullscreen()
    } catch {
      this.notice.textContent = 'Browser blocked fullscreen. Try again from this window.'
    }
    this.syncFullscreen()
  }

  change(name, value) {
    if (name === 'reset' && document.fullscreenElement) this.fullscreen(false)
    this.notice.textContent = this.game.settings.change(name, value)
      ? '' : 'Storage unavailable. Changes apply to this session only.'
    this.game.applySettings()
    this.refresh()
  }

  refresh() {
    const { values, preset } = this.game.settings
    for (const [name, value] of Object.entries({ ...values, preset })) {
      if (name === 'fullscreenPreferred') continue
      const field = this.form.elements.namedItem(name)
      if (field.type === 'checkbox') field.checked = value
      else field.value = value
      if (field.type === 'range') field.nextElementSibling.textContent = value + '%'
    }
  }
}

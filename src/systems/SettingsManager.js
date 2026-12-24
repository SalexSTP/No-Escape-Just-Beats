import { readData, saveData } from '../utils/storage.js'
import { gameConfig } from '../config/gameConfig.js'
import { graphicsConfig } from '../config/graphicsConfig.js'

export const presets = {
  low: { scale: 60, shadows: 512 },
  medium: { scale: 80, shadows: 1024 },
  high: { scale: 100, shadows: graphicsConfig.shadows.resolution },
}

const limits = { ambience: [0, 100], master: [0, 100], music: [0, 100], effects: [0, 100], scale: [50, 100], sensitivity: [1, 100] }
const key = 'nejb.settings.v1'

export class SettingsManager {
  constructor(reduced) {
    this.defaults = {
      master: gameConfig.audio.master * 100,
      music: gameConfig.audio.music * 100,
      effects: gameConfig.audio.effects * 100,
      ambience: gameConfig.audio.ambience * 100, ticking: false,
      muted: false, fps: false, fullscreenPreferred: false, reduced, sensitivity: 50, invert: false,
      ...presets.high,
    }
    this.values = { ...this.defaults }
    const saved = readData(key)
    for (const name of Object.keys(this.defaults)) {
      if (this.valid(name, saved?.[name])) this.values[name] = saved[name]
    }
  }

  valid(name, value) {
    if (!Object.hasOwn(this.defaults, name)) return false
    if (name === 'shadows') return Object.values(presets).some(p => p.shadows === value)
    if (!Object.hasOwn(limits, name)) return typeof value === 'boolean'
    const [min, max] = limits[name]
    return Number.isInteger(value) && value >= min && value <= max
  }

  get preset() {
    return Object.keys(presets).find(name =>
      presets[name].scale === this.values.scale && presets[name].shadows === this.values.shadows
    ) ?? 'custom'
  }

  change(name, value) {
    if (name === 'reset') this.values = { ...this.defaults }
    else if (name === 'preset' && Object.hasOwn(presets, value)) Object.assign(this.values, presets[value])
    else if (this.valid(name, value)) this.values[name] = value
    return saveData(key, this.values)
  }
}

import { AudioListener, PositionalAudio } from 'three'
import { gameConfig } from '../config/gameConfig.js'

export class AudioManager {
  volumes = { ...gameConfig.audio }
  muted = false
  channels = {}

  // Call directly from a trusted interaction once sound is introduced.
  async unlock(event, camera) {
    if (!event.isTrusted || !navigator.userActivation.isActive) return false
    if (!this.listener) {
      this.listener = new AudioListener()
      camera.add(this.listener)
      for (const name of ['music', 'effects']) {
        const gain = this.listener.context.createGain()
        gain.connect(this.listener.getInput())
        this.channels[name] = gain
      }
      this.applyVolumes()
    }
    await this.listener.context.resume()
    return this.listener.context.state === 'running'
  }

  createPositionalEffect() {
    if (!this.listener) throw new Error('Unlock audio first')
    const sound = new PositionalAudio(this.listener)
    sound.gain.disconnect()
    sound.gain.connect(this.channels.effects)
    return sound
  }

  setVolume(name, value) {
    if (!Object.hasOwn(this.volumes, name) || !Number.isFinite(value)) {
      throw new TypeError('Invalid audio channel or volume')
    }
    this.volumes[name] = Math.max(0, Math.min(1, value))
    this.applyVolumes()
  }

  setMuted(muted) {
    this.muted = muted
    this.applyVolumes()
  }

  applyVolumes() {
    this.listener?.setMasterVolume(this.muted ? 0 : this.volumes.master)
    for (const [name, gain] of Object.entries(this.channels)) {
      gain.gain.value = this.volumes[name]
    }
  }

  dispose() {
    for (const gain of Object.values(this.channels)) gain.disconnect()
    this.channels = {}
    this.listener?.removeFromParent()
    this.listener?.getInput().disconnect()
    this.listener = null
  }
}

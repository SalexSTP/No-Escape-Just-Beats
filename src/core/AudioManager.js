import { AudioListener, PositionalAudio } from 'three'
import { gameConfig } from '../config/gameConfig.js'

export class AudioManager {
  volumes = { ...gameConfig.audio }
  muted = false
  channels = {}

  // Future decoded AudioBuffers: music, hover, select, transition and submenu.
  menuBuffers = new Map()
  sources = new Set()

  playMenu(name) {
    const buffer = this.menuBuffers.get(name)
    if (!buffer || !this.listener || this.listener.context.state !== 'running') return
    const source = this.listener.context.createBufferSource()
    source.buffer = buffer
    source.loop = name === 'music'
    source.connect(source.loop ? this.channels.music : this.channels.effects)
    source.onended = () => this.sources.delete(source)
    this.sources.add(source)
    source.start()
  }

  // Short original oscillator cues share the existing mixer and autoplay policy.
  cue(name) {
    const context = this.listener?.context
    if (context?.state !== 'running' || this.muted) return
    const notes = { alarm: [640,420,640,420,640,420], error: [165, 110], tick: [740], solved: [523, 784], radio: [392, 523, 659], box: [659, 784, 988, 784, 1047] }
    for (const [i, hz] of notes[name].entries()) {
      const source = context.createOscillator()
      const gain = context.createGain()
      const time = context.currentTime + i * 0.125
      source.frequency.value = hz
      gain.gain.setValueAtTime(0, time)
      gain.gain.linearRampToValueAtTime(0.065, time + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + (name === 'tick' ? 0.042 : 0.23))
      source.connect(gain).connect(this.channels.effects)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
      source.start(time)
      source.stop(time + 0.25)
    }
  }

  staticLevel(level) {
    const context = this.listener?.context
    if (!level || !context || this.muted) {
      this.noise?.stop()
      this.noise = this.noiseGain = null
      return
    }
    if (!this.noise) {
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random()*2 - 1
      const source = this.noise = context.createBufferSource()
      const gain = this.noiseGain = context.createGain()
      source.buffer = buffer
      source.loop = true
      source.connect(gain).connect(this.channels.effects)
      source.onended = () => { source.disconnect(); gain.disconnect() }
      source.start()
    }
    this.noiseGain.gain.setTargetAtTime(level*0.024, context.currentTime, 0.02)
  }

  stopMenu() {
    for (const source of this.sources) source.stop()
    this.sources.clear()
  }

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
    this.staticLevel(0)
    this.stopMenu()
    this.menuBuffers.clear()
    for (const gain of Object.values(this.channels)) gain.disconnect()
    this.channels = {}
    this.listener?.removeFromParent()
    this.listener?.getInput().disconnect()
    this.listener = null
  }
}

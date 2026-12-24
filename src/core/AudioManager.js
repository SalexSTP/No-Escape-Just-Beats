import { AudioListener } from 'three'
import { gameConfig } from '../config/gameConfig.js'

export class AudioManager {
  constructor(files = {}) { this.files = files }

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

  buffers = new Map()
  loops = new Map()
  voices = new Set()
  requests = new AbortController()

  // URL imports only include files present at build time. Decode once per game.
  async preload(files) {
    const context = this.listener.context
    await Promise.all(Object.entries(files).map(async ([path,url]) => {
      const name = path.split('/').pop().split('.')[0]
      try {
        const response = await fetch(url,{signal:this.requests.signal})
        if (!response.ok) return
        const buffer = await context.decodeAudioData(await response.arrayBuffer())
        if (this.requests.signal.aborted) return
        this.buffers.set(name,buffer)
        // A loop may have been requested before decoding finished.
        const loop = this.loops.get(name)
        if (loop) this.loop(name,loop.level,loop.position,loop.channel)
      } catch {
        // Missing, cancelled and unsupported files are silent.
      }
    }))
  }

  follow(camera) {
    if (this.listener && this.listener.parent !== camera) camera.add(this.listener)
  }

  async unlock(event, camera) {
    if (!event.isTrusted || !navigator.userActivation.isActive) return false
    if (!this.listener) {
      this.listener = new AudioListener()
      const context = this.listener.context
      this.filter = context.createBiquadFilter()
      this.filter.type = 'lowpass'
      this.filter.frequency.value = 22000
      this.filter.Q.value = -3
      // Catch overlapping mechanical transients without compressing quiet footsteps.
      this.limiter = context.createDynamicsCompressor()
      this.limiter.threshold.value = -5
      this.limiter.knee.value = 3
      this.limiter.ratio.value = 15
      this.limiter.attack.value = 0.002
      this.limiter.release.value = 0.12
      this.filter.connect(this.limiter)
      this.limiter.connect(this.listener.getInput())
      for (const name of ['music','effects','ambience','steps']) {
        const gain = context.createGain()
        gain.connect(name === 'steps' ? this.limiter : this.filter)
        this.channels[name] = gain
      }
      this.applyVolumes()
      this.ready = this.preload(this.files)
    }
    this.follow(camera)
    if (!this.paused) await this.listener.context.resume()
    return this.listener.context.state === 'running'
  }

  underwater(active) {
    if (this.filter) this.filter.frequency.setTargetAtTime(active ? 1250 : 22000,this.listener.context.currentTime,0.12)
  }

  pause(paused) {
    this.paused = paused
    const context = this.listener?.context
    if (!context) return
    if (paused) {
      for (const voice of this.voices) if (!voice.source.loop) voice.stop()
      context.suspend().catch(()=>{})
    } else context.resume().catch(()=>{})
  }

  play(name, level = 0.4, position, channel = 'effects', looping = false, delay = 0) {
    const buffer = this.buffers.get(name)
    if (!buffer || (!looping && (this.paused || this.muted || (this.voices.size >= 24 && name !== 'keypad_denied' && name !== 'keypad_warning')))) return
    const context = this.listener.context
    const source = context.createBufferSource()
    const gain = context.createGain()
    if (looping) {
      const now = context.currentTime
      gain.gain.setValueAtTime(0,now)
      gain.gain.linearRampToValueAtTime(level,now+(channel === 'music' ? 0.32 : 0.09))
    } else gain.gain.value = level
    source.buffer = buffer
    source.loop = looping
    source.connect(gain)
    let panner
    if (position) {
      panner = context.createPanner()
      panner.distanceModel = 'inverse'
      panner.refDistance = 1.4
      panner.rolloffFactor = channel === 'music' ? 0.45 : 0.75
      panner.setPosition(position.x,position.y,position.z)
      gain.connect(panner)
    }
    const output = panner ?? gain
    let tone
    if (name === 'flood_water_loop') {
      tone = context.createBiquadFilter()
      tone.frequency.value = 5200
      tone.Q.value = -4
      output.connect(tone)
    }
    const dryStep = name.startsWith('footstep_concrete_') || name.startsWith('footstep_carpet_')
    const bus = dryStep ? this.channels.steps : this.channels[channel]
    if (tone) tone.connect(bus)
    else output.connect(bus)
    let ended = false
    const release = () => {
      ended = true
      this.voices.delete(voice)
      source.disconnect()
      gain.disconnect()
      panner?.disconnect()
      tone?.disconnect()
      source.onended = null
    }
    const voice = { source, gain, tone, stop(seconds = 0) {
      if (ended) return
      const now = context.currentTime
      if (seconds) {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value,now)
        gain.gain.linearRampToValueAtTime(0,now+seconds)
      } else release()
      source.stop(now+seconds)
    }}
    source.onended = release
    this.voices.add(voice)
    source.start(context.currentTime+delay)
    return voice
  }

  loop(name, level, position, channel = 'ambience') {
    const current = this.loops.get(name)
    if (level <= 0) {
      const tuning = name === 'radio_static_loop' || name.startsWith('station')
      current?.voice?.stop(tuning ? 0.095 : name === 'flood_water_loop' ? 0.8 : 0)
      this.loops.delete(name)
      return
    }
    if (current && !current.voice && !this.buffers.has(name)) {
      current.level = level
      return
    }
    if (!current?.voice) {
      const voice = this.play(name,level,position,channel,true)
      this.loops.set(name,{ level,position,channel,voice })
    } else if (Math.abs(current.level-level) > 0.0005) {
      current.level = level
      current.voice.gain.gain.setTargetAtTime(level,this.listener.context.currentTime,0.05)
    }
  }

  stopRoom(escaped = false) {
    const music = this.loops.get('basement_frequency')?.voice
    this.loops.clear()
    for (const voice of this.voices) voice.stop(escaped && voice === music ? 1.5 : 0)
    this.underwater(false)
  }

  stopMenu() {
    for (const source of this.sources) source.stop()
    this.sources.clear()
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
      gain.gain.value = this.volumes[name === 'steps' ? 'effects' : name]
    }
  }

  dispose() {
    this.requests.abort()
    this.stopRoom()
    this.buffers.clear()
    this.filter?.disconnect()
    this.limiter?.disconnect()
    this.stopMenu()
    this.menuBuffers.clear()
    for (const gain of Object.values(this.channels)) gain.disconnect()
    this.channels = {}
    this.listener?.removeFromParent()
    this.listener?.getInput().disconnect()
    this.listener = this.filter = this.limiter = null
  }
}

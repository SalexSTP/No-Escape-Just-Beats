import { maxWater } from '../../systems/ChapterClock.js'
import { Vector3 } from 'three'
import { items } from '../../puzzles/Generation.js'

export const footstepLevels = { crouching:0.06, walking:0.28, sprinting:0.48 }
const stepsFor = surface => Array.from({length:6},(_,i)=>'footstep_'+surface+'_0'+(i+1))
const footsteps = {
  concrete:stepsFor('concrete'),
  rug:stepsFor('carpet'),
  concrete_run:stepsFor('concrete_run'),
  rug_run:stepsFor('carpet_run'),
  splash:['splash','splash2','splash3'],
}

// Integer tenths of MHz. Shift an overlapping station away from the real signal.
export function stationFrequencies(target) {
  return [901,967,1033].map(f => Math.abs(f-target) < 14 ? f+26 : f)
}

// Room bindings own no audio nodes. A new run can reuse the decoded library.
export class BasementAudio {
  steps = 0
  previousStep = {}
  last = new Map()
  direction = 0

  constructor(session) {
    this.session = session
    const { game, puzzles, ui, world } = session
    this.mixer = game.audio
    const at = id => world.root(id).getWorldPosition(new Vector3())
    this.radio = at('music.radio')
    this.stations = stationFrequencies(puzzles.state.config.fm)
    this.panel = at('electrical.panel')
    this.exit = at('exit.keypad')
    const on = (name, fn) => ui.events.listen(puzzles,name,({detail})=>fn(detail))
    on('wrong-code',({attempts})=>{
      if (attempts !== 3) this.cue('keypad_denied',0.6,this.exit)
    })
    on('flood-threshold',()=>this.cue('keypad_warning',0.6,this.exit))
    on('item-collected',({item})=>this.cue(item.id === items.key.id ? 'key' : 'paper'))
    on('mechanism',({sound,wheel})=>this.cue(sound,0.4,undefined,wheel))
    on('puzzle-solved',({id})=>{
      if (id === 1) {
        this.cue('relay',0.55,this.panel)
        this.cue('hum',0.22,this.panel)
      }
      if (id === 4) {
        this.stopTuning()
        this.music()
      }
      if (id === 7) this.cue('unlock')
      if (id === 10) this.cue('granted',0.5,this.exit)
    })
    on('puzzle-closed',({id})=>{
      if (id === 4) {
        this.stopTuning()
      }
    })
    ui.events.listen(game.viewport,'basement-audio',({detail:{type,value}})=>{
      if (type === 'underwater') this.mixer.underwater(value)
      if (type === 'rising') this.rising(value)
      if (type === 'end') {
        this.mixer.loop('flood_water_loop',0)
      }
    })
  }

  cue(name, level = 0.4, position, part = 0) {
    // Movement events can arrive much faster than their short mechanical samples.
    const spacing = { wind:0.11, pivot:0.13, wheel:0.045 }[name]
    if (spacing) {
      const now = this.session.clock.elapsed
      const key = name + part
      if (now - this.last.get(key) < spacing) return
      this.last.set(key,now)
    }
    return this.mixer.play(name,level,position)
  }

  stopTuning() {
    this.frequency = undefined
    this.mixer.loop('radio_static_loop',0)
    this.stations.forEach((_,i)=>this.mixer.loop('station'+(i+1),0))
  }

  tune(frequency,target) {
    if (frequency === this.frequency) return
    this.frequency = frequency
    const distance = Math.abs(frequency-target)
    const hiss = distance/(distance+4)
    let strength = 0
    this.stations.forEach((station,i)=>{
      const signal = Math.max(0,1-Math.abs(frequency-station)/9)**2
      strength = Math.max(strength,signal)
      this.mixer.loop('station'+(i+1),signal*0.095,this.radio)
    })
    this.mixer.loop('radio_static_loop',0.16*hiss*(1-strength*0.53),this.radio)
  }

  music() {
    this.mixer.loop('basement_frequency',0.43,this.radio,'music')
  }

  rising(seconds) {
    const name = 'flood_water_loop'
    if (seconds === null) return this.mixer.loop(name,0)
    const {height,inflow=1,elapsed} = this.session.clock
    const depth = height === undefined ? 1-seconds/30 : height/maxWater
    const swell = Math.sin(elapsed*1.17)*0.05 + Math.sin(elapsed*0.49)*0.04
    this.mixer.loop(name,(0.13+0.34*depth)*inflow*(1+swell))
    const tone = this.mixer.loops.get(name)?.voice?.tone
    if (tone && (this.nextTone ?? 0) <= elapsed) {
      this.nextTone = elapsed+0.12
      tone.frequency.setTargetAtTime(5200+4100*depth+8000*swell,this.mixer.listener.context.currentTime,0.22)
    }
  }

  resume() {
    this.mixer.follow(this.session.camera)
    if (this.mixer.paused) this.mixer.pause(false)
    if (this.session.puzzles.solved(1) && this.session.puzzles.solved(4) && !this.session.escape) this.music()
    this.mixer.underwater(this.session.flood.underwater)
  }

  pause() {
    this.direction = 0
    this.hinge = null
    this.mixer.pause(true)
  }

  update() {
    const { camera, game, clock, puzzles } = this.session
    this.mixer.follow(camera)
    if (puzzles.solved(1) && puzzles.current === 4 && !puzzles.solved(4)) {
      this.tune(puzzles.state.radio,puzzles.state.config.fm)
    }
    if(this.session.escape){
      const inside=camera.position.z<2.8 && camera.position.y<2.65
      if(inside && !this.returned) this.music()
      if(!inside && this.returned) this.mixer.loop('basement_frequency',0)
      this.returned=inside
      return
    }
    const remaining = Math.ceil(clock.remaining)
    if (remaining !== this.second) {
      this.second = remaining
      if (clock.floodRemaining === null && remaining > 0 && remaining <= 10 && game.settings.values.ticking) this.cue('tick',0.14)
    }
    if (clock.floodRemaining !== null) this.rising(clock.floodRemaining)
  }

  // This count advances only with actual grounded displacement after collision.
  step() {
    const {player, flood} = this.session
    const {motion,physics} = player
    if (motion.stepCount === this.steps) return
    this.steps = motion.stepCount
    const {x,y,z} = physics.feet
    const wet = flood.surface?.position.y > y && z<3 && Math.abs(x)<3.5
    const rug = y<0.1 && Math.abs(x) <= 1.25 && Math.abs(z) <= 0.9
    const material = wet ? 'splash' : rug ? 'rug' : 'concrete'
    const gait = motion.crouching ? 'crouching' : motion.sprinting ? 'sprinting' : 'walking'
    this.session.game.viewport.dispatchEvent(new CustomEvent('movement-noise',{
      detail:{ gait, material, speed:motion.speed, position:{x,y,z} },
    }))
    const bank = !wet && gait === 'sprinting' ? material+'_run' : material
    const available = footsteps[bank].filter(name=>this.mixer.buffers.has(name))
    if (!available.length) return
    const choices = available.length === 1 ? available : available.filter(name=>name !== this.previousStep[bank])
    const sample = choices[Math.floor(Math.random()*choices.length)]
    this.previousStep[bank] = sample
    this.stride?.stop(0.012)
    this.stride = this.cue(sample,footstepLevels[gait])
  }

  valve(root, closed) {
    const position = root.getWorldPosition(new Vector3())
    if (!closed) {
      this.turn?.stop()
      this.turn = this.cue('valve_turn',0.32,position)
      if (this.turn) this.turnEnd = this.mixer.listener.context.currentTime + this.turn.source.buffer.duration
      return
    }
    // Reduced motion can seat the wheel in the same frame the turn starts.
    const delay = this.turn ? Math.max(0,this.turnEnd-this.mixer.listener.context.currentTime) : 0
    this.mixer.play('valve_stop',0.24,position,'effects',false,delay)
    this.turn = null
  }

  door(delta) {
    const direction = Math.sign(delta)
    if (direction === this.direction) return
    this.hinge?.stop(0.035)
    this.hinge = direction ? this.cue('door',0.6,this.exit) : null
    this.direction = direction
  }

  // Called only for a successful change in an animated pose, never on restore.
  pose(id, from, to) {
    if (id === 7 && from === 1 && to < from) this.cue('close')
    if (from !== 0 || to <= 0) return
    if (id === 5) this.cue('cabinet')
    if (id === 6) this.cue('lid')
    if (id === 7) this.cue('wardrobe')
    if (id === 9) this.cue('paper')
    if (id === 10) this.cue('bolt',0.6,this.exit)
  }

  dispose() {
    this.mixer.stopRoom()
    this.mixer.listener?.removeFromParent()
  }
}

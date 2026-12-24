import { Vector3 } from 'three'
import { items } from '../../puzzles/Generation.js'

// Room bindings own no audio nodes. A new run can reuse the decoded library.
export class BasementAudio {
  steps = 0
  last = new Map()
  direction = 0

  constructor(session) {
    this.session = session
    const { game, puzzles, ui, world } = session
    this.mixer = game.audio
    const at = id => world.root(id).getWorldPosition(new Vector3())
    this.radio = at('music.radio')
    this.panel = at('electrical.panel')
    this.exit = at('exit.keypad')
    const on = (name, fn) => ui.events.listen(puzzles,name,({detail})=>fn(detail))
    on('wrong-code',()=>this.cue('denied',0.5,this.exit))
    on('item-collected',({item})=>this.cue(item.id === items.key.id ? 'key' : 'paper'))
    on('mechanism',({sound,wheel})=>this.cue(sound,0.4,undefined,wheel))
    on('puzzle-solved',({id})=>{
      if (id === 1) {
        this.cue('relay',0.55,this.panel)
        this.cue('hum',0.22,this.panel)
      }
      if (id === 4) {
        this.mixer.loop('static',0)
        this.cue('tuned',0.35,this.radio)
        this.music()
      }
      if (id === 7) this.cue('unlock')
      if (id === 10) this.cue('granted',0.5,this.exit)
    })
    on('puzzle-closed',({id})=>{
      if (id === 4) {
        this.delta = undefined
        this.mixer.loop('static',0)
      }
    })
    ui.events.listen(game.viewport,'basement-audio',({detail:{type,value}})=>{
      if (type === 'alarm') this.cue('alarm',0.65,this.exit)
      if (type === 'underwater') this.mixer.underwater(value)
      if (type === 'flow' && value) this.mixer.loop('water',0.28)
      if (type === 'rising') this.rising(value)
      if (type === 'end') {
        this.mixer.loop('water',0)
        this.mixer.loop('rise',0)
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

  music() {
    this.mixer.loop('basement-frequency',0.43,this.radio,'music')
  }

  rising(seconds) {
    this.mixer.loop('rise',0.07+0.38*(1-seconds/30))
  }

  resume() {
    this.mixer.follow(this.session.camera)
    if (this.mixer.paused) this.mixer.pause(false)
    if (this.session.puzzles.solved(4)) this.music()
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
    if (puzzles.current === 4 && !puzzles.solved(4)) {
      const delta = Math.abs(puzzles.state.radio-puzzles.state.config.fm)
      if (this.delta !== delta) {
        this.delta = delta
        this.mixer.loop('static',0.18*(1-1/(1+delta*0.3)),this.radio)
      }
    } else this.delta = undefined
    const remaining = Math.ceil(clock.remaining)
    if (remaining !== this.second) {
      this.second = remaining
      if (remaining > 0 && remaining <= 10 && game.settings.values.ticking) this.cue('tick',0.14)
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
    const wet = flood.surface?.position.y > y
    const rug = Math.abs(x) <= 1.25 && Math.abs(z) <= 0.9
    const material = wet ? 'splash' : rug ? 'rug' : 'concrete'
    const second = material+'2'
    const [preferred, alternate] = this.steps % 2 ? [material,second] : [second,material]
    const sample = this.mixer.buffers.has(preferred) ? preferred : alternate
    this.cue(sample,(wet || !rug ? 1 : 0.65)*Math.min(0.55,0.12+motion.speed*0.1))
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

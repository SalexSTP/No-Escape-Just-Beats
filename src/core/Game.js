import { PerspectiveCamera, Scene } from 'three'
import { graphicsConfig } from '../config/graphicsConfig.js'
import { createMenuEnvironment } from '../world/environments/development.js'
import { disposeTree } from '../utils/dispose.js'
import { Renderer } from './Renderer.js'
import { GameLoop } from './GameLoop.js'
import { MenuManager } from '../ui/MenuManager.js'
import { SettingsManager } from '../systems/SettingsManager.js'
import { GameState, State } from './GameState.js'
import { EventManager } from './EventManager.js'
import { PhysicsManager } from './PhysicsManager.js'
import { AssetManager } from './AssetManager.js'
import { AudioManager } from './AudioManager.js'

export class Game {
  state = new GameState()

  constructor(viewport, overlay) {
    this.viewport = viewport
    this.overlay = overlay
  }

  start() {
    this.startup ??= this.initialize().catch(this.fail)
    return this.startup
  }

  async initialize() {
    this.state.startSession()
    this.overlay.reset()
    this.events = new EventManager()
    this.audio = new AudioManager()
    this.assets = new AssetManager(status => this.overlay.set('assets', status))
    this.overlay.set('assets', 'Ready')
    this.renderer = new Renderer(this.viewport)
    this.overlay.set('renderer', 'WebGL 2')
    this.scene = new Scene()
    const { fov, near, far } = graphicsConfig.camera
    this.camera = new PerspectiveCamera(fov, 1, near, far)
    this.scene.add(this.camera)
    const physics = new PhysicsManager()
    this.physics = physics
    await physics.init()
    // A restart or hot reload can dispose this session while WebAssembly loads.
    if (this.physics !== physics) return
    this.overlay.set('physics', 'Rapier 3D')
    this.environment = createMenuEnvironment(this.scene, physics, this.renderer.webgl)
    this.settings = new SettingsManager(matchMedia('(prefers-reduced-motion: reduce)').matches)
    this.applySettings()
    this.loop = new GameLoop({
      fixedUpdate: () => {
        if (!this.overlay.panel.hidden) physics.step()
      },
      update: (delta, now) => {
        this.environment.update(delta, this.settings.values.reduced)
        this.overlay.frame(now)
      },
      render: () => this.renderer.render(this.scene, this.camera),
      onError: this.fail,
    })
    this.events.listen(window, 'resize', this.resize)
    this.events.listen(document, 'visibilitychange', this.syncVisibility)
    this.menu = new MenuManager(this)
    this.state.ready()
    this.syncVisibility()
  }

  applySettings() {
    const values = this.settings.values
    document.documentElement.classList.toggle('reduced', values.reduced)
    this.overlay.counter.hidden = !values.fps
    for (const channel of ['master', 'music', 'effects']) {
      this.audio.setVolume(channel, values[channel] / 100)
    }
    this.audio.setMuted(values.muted)
    this.environment.setShadowSize(values.shadows)
    if (this.scale !== values.scale) {
      this.scale = values.scale
      this.resize()
    }
  }

  enter(state) {
    this.state.enter(state)
    this.syncVisibility()
  }

  resize = () => {
    this.renderer.resize(this.camera, this.scale)
    this.environment.resize(this.camera)
  }

  syncVisibility = () => {
    if (this.state.current === State.SESSION_ENDED) {
      this.loop.pause()
      this.audio.stopMenu()
      this.overlay.resetFps()
    } else if (document.hidden) {
      this.state.pause()
      this.loop.pause()
    } else {
      this.state.resume()
      this.overlay.resetFps()
      this.loop.resume()
    }
    this.overlay.set('state', this.state.current)
  }

  fail = error => {
    console.error('Game stopped', error)
    this.dispose()
    this.overlay.error(error)
  }

  restart() {
    this.dispose()
    return this.start()
  }

  dispose() {
    this.loop?.pause()
    this.menu?.dispose()
    this.menu = null
    this.scale = null
    this.events?.dispose()
    this.audio?.dispose()
    const released = new Set()
    if (this.scene) disposeTree(this.scene, released)
    this.assets?.dispose(released)
    this.environment?.dispose()
    this.physics?.dispose()
    this.renderer?.dispose()
    this.state.reset()
    this.startup = this.scene = this.camera = this.environment = null
    this.assets = this.physics = this.renderer = this.loop = null
  }
}

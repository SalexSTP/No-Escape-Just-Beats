import { AchievementNotifications } from '../ui/AchievementNotifications.js'
import { SaveManager } from '../systems/SaveManager.js'
import { prepareResidence } from '../world/house/PrepareResidence.js'
import { PlaySession } from './PlaySession.js'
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
  saves = new SaveManager()

  constructor(viewport, fpsCounter, sounds) {
    this.sounds = sounds
    this.viewport = viewport
    this.fpsCounter = fpsCounter
    this.errorMessage = document.querySelector('#game-error')
  }

  start() {
    this.startup ??= this.initialize().catch(this.fail)
    return this.startup
  }

  async initialize() {
    this.state.startSession()
    this.errorMessage.hidden = true
    this.events = new EventManager()
    this.audio = new AudioManager(this.sounds)
    this.events.listen(this.viewport,'basement-audio',({detail})=>{
      if (detail.type === 'achievement-unlocked') this.audio.play('award',0.34)
    })
    this.assets = new AssetManager()
    this.renderer = new Renderer(this.viewport)
    this.scene = new Scene()
    const { fov, near, far } = graphicsConfig.camera
    this.camera = new PerspectiveCamera(fov, 1, near, far)
    this.scene.add(this.camera)
    const physics = new PhysicsManager()
    this.physics = physics
    await physics.init()
    // A restart or hot reload can dispose this session while WebAssembly loads.
    if (this.physics !== physics) return
    this.environment = createMenuEnvironment(this.scene, physics, this.renderer.webgl)
    this.settings = new SettingsManager(matchMedia('(prefers-reduced-motion: reduce)').matches)
    this.notifications = new AchievementNotifications(this)
    this.applySettings()
    this.loop = new GameLoop({
      fixedUpdate: dt => {
        if (this.session) this.session.fixedUpdate(dt)
        else this.environment.fixedUpdate()
      },
      update: (delta, now, alpha) => {
        if (this.session) this.session.update(delta, alpha)
        else this.environment.update(delta, this.settings.values.reduced)
        this.fpsCounter.frame(now)
      },
      render: () => {
        if (this.session?.preparing) return
        const view = this.session ?? this
        this.renderer.render(view.scene, view.camera)
        this.session?.held?.render(this.renderer.webgl)
      },
      onError: this.fail,
    })
    this.events.listen(window, 'resize', this.resize)
    this.events.listen(document, 'visibilitychange', this.syncVisibility)
    this.events.listen(window, 'pagehide', this.suspend)
    this.events.listen(window, 'pageshow', this.syncVisibility)
    this.events.listen(document, 'freeze', this.suspend)
    this.events.listen(document, 'resume', this.syncVisibility)
    this.menu = new MenuManager(this)
    this.state.ready()
    this.syncVisibility()
  }

  async loadRoom(run, saved) {
    this.endRoom()
    this.session = new PlaySession(this, run, saved)
    this.resize()
    const session = this.session
    session.preparing = true
    try {
      await prepareResidence(session, this.renderer.webgl)
    } finally {
      session.preparing = false
    }
    if (this.session === session) this.state.enter(State.READY)
  }

  endRoom() {
    this.loop?.resetTiming()
    this.session?.dispose()
    this.session = null
  }

  applySettings() {
    const values = this.settings.values
    document.documentElement.classList.toggle('reduced', values.reduced)
    this.fpsCounter.setEnabled(values.fps)
    for (const channel of ['master', 'music', 'effects', 'ambience']) {
      this.audio.setVolume(channel, values[channel] / 100)
    }
    this.audio.setMuted(values.muted)
    this.environment.setShadowSize(values.shadows)
    this.session?.room.setShadowSize(values.shadows)
    if (this.scale !== values.scale) {
      this.scale = values.scale
      this.resize()
    }
  }

  enter(state) {
    if (this.session && state === State.VICTORY) {
      this.session.run.state = 'completed'
      this.saves.clearCompleted(this.session.run.id)
    }
    this.state.enter(state)
    this.syncVisibility()
  }

  resize = () => {
    this.renderer.resize(this.camera, this.scale)
    this.environment.resize(this.camera)
    if (this.session) {
      this.session.camera.aspect = this.camera.aspect
      this.session.camera.updateProjectionMatrix()
    }
  }

  suspend = () => {
    this.session?.suspend()
    this.loop.pause()
  }

  syncVisibility = () => {
    if (this.state.current === State.SESSION_ENDED) {
      this.loop.pause()
      this.audio.stopMenu()
      this.fpsCounter.reset()
    } else if (this.session?.ended && this.state.current !== State.LOADING) {
      this.loop.pause()
    } else if (document.hidden) {
      if (!this.session) this.state.pause()
      this.suspend()
    } else {
      this.session?.resumeVisible()
      if (!this.session) this.state.resume()
      this.fpsCounter.reset()
      this.loop.resume()
    }
  }

  fail = error => {
    console.error('Game stopped', error)
    this.dispose()
    this.errorMessage.textContent = 'The game stopped. Reload the page to try again.'
    this.errorMessage.hidden = false
  }

  restart() {
    this.dispose()
    return this.start()
  }

  dispose() {
    this.loop?.pause()
    this.fpsCounter.setEnabled(false)
    this.endRoom()
    this.menu?.dispose()
    this.menu = null
    this.scale = null
    this.notifications?.dispose()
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

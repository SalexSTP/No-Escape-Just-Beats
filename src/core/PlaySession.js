import { characters } from '../config/characters.js'
import { spawn, bounds } from '../world/basement/Layout.js'
import { autosaveInterval, snapshot } from '../systems/SaveManager.js'
import { Scene } from 'three'
import { State } from './GameState.js'
import { PlayerController } from '../player/PlayerController.js'
import { PlayerInput } from '../player/PlayerInput.js'
import { InteractionManager } from '../interactions/InteractionManager.js'
import { Inventory } from '../inventory/Inventory.js'
import { GameplayHUD } from '../ui/GameplayHUD.js'
import { createBasement } from '../world/basement/BasementEnvironment.js'
import { disposeTree } from '../utils/dispose.js'

export class PlaySession {
  scene = new Scene()
  inventory = new Inventory()

  elapsedSinceSave = 0

  constructor(game, run, saved) {
    this.game = game
    this.run = run
    this.character = characters[run.characterId]
    try {
      this.initialize(saved)
    } catch (error) {
      this.dispose()
      throw error
    }
  }

  initialize(saved) {
    const { game } = this
    this.physics = game.physics.fork()
    this.player = new PlayerController(this.physics.world, spawn, game.settings)
    this.camera = this.player.camera
    this.hud = new GameplayHUD()
    this.interactions = new InteractionManager(this.scene, this.camera)
    this.scene.environment = game.scene.environment
    this.scene.environmentIntensity = 0.26
    this.room = createBasement(this.scene, this.physics.world, this.interactions, item => {
      this.hud.inspect(item)
      this.screen(State.INSPECTION, 'inspection')
    })
    this.room.setShadowSize(game.settings.values.shadows)
    // Index all static colliders before validating a saved pose.
    this.physics.step()
    if (saved) {
      this.usedFallback = !this.player.restore(saved.player, bounds)
      this.physics.step()
    }
    this.input = new PlayerInput(this, game.renderer.webgl.domElement)
  }

  save() {
    if (this.game.session !== this || this.game.state.current === State.LOADING || this.run.state !== 'active') return false
    this.elapsedSinceSave = 0
    const saved = this.game.saves.write(snapshot(this))
    if (!saved) this.game.menu.notify('Could not save this run. Check browser storage or other tabs.')
    return saved
  }

  get active() {
    return this.game.state.current === State.BASEMENT
  }

  activate() {
    this.game.loop.resetTiming()
    this.player.resetInterpolation()
    this.hud.message.hidden = true
    this.game.state.enter(State.BASEMENT)
    this.game.menu.show('playing', false)
    this.hud.root.hidden = false
    this.update(0)
  }

  screen(state, page) {
    this.game.state.enter(state)
    this.hud.root.hidden = true
    this.game.loop.resetTiming()
    this.input.release()
    if (state === State.INVENTORY) this.hud.inventory(this.inventory.slots)
    this.game.menu.show(page)
    if (state === State.PAUSED) this.save()
  }

  pause() {
    if (this.active) this.screen(State.PAUSED, 'pause')
  }

  lockFailed() {
    this.screen(State.PAUSED, 'pause')
    this.hud.message.hidden = false
  }

  perform(action, value) {
    if (!this.active) return false
    return this.interactions.perform(action, value)
  }

  fixedUpdate(dt) {
    if (!this.active) return
    this.player.fixedUpdate(dt, this.input.keys)
    this.physics.step()
    this.elapsedSinceSave += dt
    if (this.elapsedSinceSave >= autosaveInterval) this.save()
  }

  update(dt, alpha) {
    if (!this.active) return
    this.player.update(dt, alpha)
    this.hud.update(dt, this.interactions.find())
  }

  dispose() {
    this.input?.dispose()
    this.hud?.dispose()
    this.player?.physics.dispose()
    this.physics?.dispose()
    this.interactions?.targets.clear()
    disposeTree(this.scene)
    this.scene.clear()
  }
}

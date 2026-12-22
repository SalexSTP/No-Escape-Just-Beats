import { PuzzleManager } from '../puzzles/PuzzleManager.js'
import { initialState, items } from '../puzzles/Generation.js'
import { PuzzleWorld } from '../world/basement/PuzzleWorld.js'
import { EquippedItemSystem } from '../inventory/EquippedItemSystem.js'
import { PuzzleUI } from '../ui/PuzzleUI.js'
import { characters } from '../config/characters.js'
import { spawn, bounds, doorId } from '../world/basement/Layout.js'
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
    const { game, run } = this
    this.physics = game.physics.fork()
    this.player = new PlayerController(this.physics.world, spawn, game.settings)
    this.camera = this.player.camera
    this.hud = new GameplayHUD()
    this.interactions = new InteractionManager(this.scene, this.camera)
    this.scene.environment = game.scene.environment
    this.scene.environmentIntensity = 0.26
    const state = saved?.puzzles ?? initialState(run.config)
    run.config = state.config
    for (const id of saved?.inventory ?? []) this.inventory.add(Object.values(items).find(item => item.id === id))
    this.puzzles = new PuzzleManager(state, this.inventory)
    this.room = createBasement(this.scene, this.physics.world, this.interactions, undefined, state.config)
    this.world = new PuzzleWorld(this, saved?.doors[doorId])
    this.held = new EquippedItemSystem(this)
    this.ui = new PuzzleUI(this)
    const listen = (type, handler) => this.ui.events.listen(this.puzzles, type, handler)
    listen('flood-threshold', () => game.audio.cue('alarm'))
    listen('wrong-code', () => game.audio.cue('error'))
    listen('puzzle-solved', ({ detail }) => game.audio.cue(({ 4: 'radio', 6: 'box' })[detail.id] ?? 'solved'))
    listen('change', () => {
      this.world.sync()
      // Continuous tuning is checkpointed on close, page hide or the periodic save.
      if (this.ui.drag && !this.puzzles.solved(this.puzzles.current)) return
      this.save()
    })
    this.room.setShadowSize(game.settings.values.shadows)
    // Index all static colliders before validating a saved pose.
    this.physics.step()
    if (saved) {
      const { x, z } = saved.player.position
      const threshold = !this.room.door.locked && Math.abs(x) < 0.32 && z > 2.8 && z < 2.92
      this.usedFallback = !this.player.restore(saved.player, threshold ? { ...bounds, halfDepth: 3.2 } : bounds)
      this.physics.step()
    }
    this.input = new PlayerInput(this, game.renderer.webgl.domElement)
  }

  useHeld() {
    if (this.active && this.puzzles.state.equipped === items.lamp.id) this.puzzles.toggle()
  }

  openDevice(id, root) {
    if (!this.active || id && !this.puzzles.open(id)) return
    this.ui.open(id, root)
    this.screen(State.PUZZLE, 'puzzle')
  }

  closePuzzle() {
    if (!this.ui?.rootObject) return
    this.ui.close()
    this.restoreView = true
    this.puzzles.close()
    this.save()
  }

  // Future chapter clocks can run during intentional interactions without driving movement.
  get chapterActive() {
    return [State.BASEMENT, State.PUZZLE, State.INVENTORY].includes(this.game.state.current)
  }

  save() {
    if (this.game.state.current === State.ESCAPED) return false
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
    if (state !== State.PUZZLE) this.closePuzzle()
    this.game.state.enter(state)
    this.hud.root.hidden = true
    this.game.loop.resetTiming()
    this.input.release()
    if (state === State.INVENTORY) this.hud.inventory(this.inventory.slots, this.puzzles)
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
    if (!this.chapterActive) return
    if (this.active) {
      this.player.fixedUpdate(dt, this.input.keys)
      const door = this.room.door
      const moving = door.angle !== door.targetAngle
      if (moving) {
        door.step(dt, this.player.physics.collider)
        this.room.key.shadow.needsUpdate = true
        if (door.angle === door.targetAngle) this.save()
      }
      this.physics.step()
      const { x, z } = this.player.physics.feet
      if (!door.locked && Math.abs(x) < 0.32 && z >= 2.92) {
        // Keep the last unlocked checkpoint. This is a development boundary, not victory.
        this.screen(State.ESCAPED, 'escaped')
        return
      }
    }
    this.elapsedSinceSave += dt
    if (this.elapsedSinceSave >= autosaveInterval) this.save()
  }

  update(dt, alpha) {
    if (!this.chapterActive) return
    if (this.active) {
      if (!this.restoreView) this.player.update(dt, alpha)
      this.restoreView = false
      this.aim = this.interactions.find()
      this.hud.update(dt, this.aim)
    }
    this.held.update(dt)
    this.world.update(dt)
    if (this.ui.rootObject) this.ui.update(dt)
  }

  dispose() {
    this.ui?.dispose()
    this.held?.dispose()
    this.input?.dispose()
    this.hud?.dispose()
    this.player?.physics.dispose()
    this.physics?.dispose()
    this.interactions?.targets.clear()
    disposeTree(this.scene)
    this.scene.clear()
  }
}

import { BasementAudio } from '../world/basement/BasementAudio.js'
import { ChapterClock } from '../systems/ChapterClock.js'
import { Flood } from '../world/basement/Flood.js'
import { awardEscape, awardRecovery } from '../ui/Collections.js'
import { PuzzleManager } from '../puzzles/PuzzleManager.js'
import { initialState, items } from '../puzzles/Generation.js'
import { PuzzleWorld } from '../world/basement/PuzzleWorld.js'
import { EquippedItemSystem } from '../inventory/EquippedItemSystem.js'
import { PuzzleUI } from '../ui/PuzzleUI.js'
import { playerConfig } from '../config/playerConfig.js'
import { characters } from '../config/characters.js'
import { spawn, bounds, doorId } from '../world/basement/Layout.js'
import { connectResidence } from '../world/house/Residence.js'
import { worldBounds, houseId } from '../world/house/Layout.js'
import { autosaveInterval, snapshot } from '../systems/SaveManager.js'
import { FogExp2, Scene } from 'three'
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

  lastCheckpoint = 0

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
    this.escape = saved?.environment === houseId ? saved.escape : undefined
    this.clock = new ChapterClock(this.escape ?? saved?.clock)
    if (this.escape) this.clock.outcome='escaped'
    this.physics = game.physics.fork()
    this.player = new PlayerController(this.physics.world, spawn, game.settings)
    this.camera = this.player.camera
    this.hud = new GameplayHUD()
    this.interactions = new InteractionManager(this.scene, this.camera)
    this.scene.environment = game.scene.environment
    this.scene.environmentIntensity = 0.31
    // Clear fog keeps the same shaders above and below the water.
    this.scene.fog = new FogExp2(0x244e52, 0)
    const state = saved?.puzzles ?? initialState(run.config)
    run.config = state.config
    for (const id of saved?.inventory ?? []) this.inventory.add(Object.values(items).find(item => item.id === id))
    this.puzzles = new PuzzleManager(state, this.inventory)
    this.room = createBasement(this.scene, this.physics.world, this.interactions, undefined, state.config)
    this.world = new PuzzleWorld(this, saved?.doors[doorId])
    this.held = new EquippedItemSystem(this)
    this.ui = new PuzzleUI(this)
    this.flood = new Flood(this)
    this.sound = new BasementAudio(this)
    this.residence = connectResidence(this,saved)
    // Reject input that arrives after a deadline, even between animation frames.
    for (const type of ['keydown','pointerdown','pointermove','pointerup','wheel','click']) {
      this.ui.events.listen(document,type,event=>{
        if (this.chapterActive && !this.checkTime()) event.stopImmediatePropagation()
      },true)
    }
    const listen = (type, handler) => this.ui.events.listen(this.puzzles, type, handler)
    listen('flood-threshold', () => {
      if (!this.clock.flood()) return
      this.flood.flow(true,this.clock.floodRemaining)
      this.flood.update(this.clock.floodRemaining,this.camera,game.settings.values.reduced)
    })
    listen('change', () => {
      if (this.ended) return
      this.world.sync()
      // Continuous tuning is checkpointed on close, page hide or the periodic save.
      if (this.ui.drag && [4,6,7,8].includes(this.puzzles.current) && !this.puzzles.solved(this.puzzles.current)) return
      this.save()
    })
    this.room.setShadowSize(game.settings.values.shadows)
    if (saved) this.world.settle(saved.player.position, playerConfig[saved.player.crouching ? 'crouching' : 'standing'].height)
    // Index all static colliders before validating a saved pose.
    this.physics.step()
    if (saved) {
      const { x, z } = saved.player.position
      const threshold = !this.room.door.locked && Math.abs(x) < 0.32 && z > 2.8 && z < 2.92
      this.usedFallback = !this.player.restore(saved.player, this.escape ? worldBounds : threshold ? { ...bounds, halfDepth: 3.2 } : bounds)
      this.physics.step()
    }
    this.flood.update(this.clock.floodRemaining,this.camera,game.settings.values.reduced)
    this.residence.update(this.player.physics.feet)
    this.input = new PlayerInput(this, game.renderer.webgl.domElement)
  }

  openDevice(id, root) {
    if (!this.active || id && !this.puzzles.open(id)) return
    if (!id && (root === this.world.paper || root === this.world.sheet ||
      ['electrical.diagram','toys.sequenceNote','storage.countingNote','center.sequenceNote'].some(name=>this.world.root(name) === root))) {
      this.sound.cue('paper',0.28)
    }
    this.ui.open(id, root)
    this.screen(State.PUZZLE, 'puzzle')
  }

  turnValve(index) {
    if (this.game.state.current !== State.PUZZLE || !this.clock.attempt(index)) return
    if (this.clock.used) {
      this.flood.flow(false)
      this.sound.rising(null)
      this.puzzles.recover()
      awardRecovery()
    } else {
      this.world.sync()
      this.save()
    }
  }

  closePuzzle() {
    if (!this.ui?.rootObject) return
    this.ui.close()
    this.restoreView = true
    this.puzzles.close()
    this.save()
  }

  checkTime() {
    if(this.escape) return true
    const outcome = this.clock.tick()
    if (outcome) this.endChapter(outcome)
    return !outcome
  }

  suspend() {
    if (this.ended) return
    this.sound?.pause()
    this.clock.pause()
    if (!this.checkTime()) return
    this.input.interrupt()
    if (this.chapterActive) {
      this.flood.flow(false)
      this.save()
    }
  }

  resumeVisible() {
    if (!this.chapterActive) return
    this.sound?.resume()
    this.clock.resume()
    if (!this.escape && this.clock.floodRemaining !== null) this.flood.flow(true,this.clock.floodRemaining)
  }

  endChapter(outcome, escape) {
    if (this.ended || this.escape) return
    const { game,run } = this
    if(escape){
      // Cross once in place. Input, player, physics, puzzles and camera stay live.
      this.escape=escape
      this.lastCheckpoint=0
      this.hud.timers.hidden=true
      this.flood.flow(false)
      if (escape.flooded) this.flood.audio('end','escaped')
      this.world.sync()
      game.state.enter(State.HOUSE)
      game.audio.stopRoom(true)
      awardEscape(escape)
      if(!game.saves.finish(snapshot(this),escape)) game.menu.notify('Could not save the basement exit.')
      return
    }
    this.ended = true
    run.state = 'failed'
    game.state.enter(State.GAME_OVER)
    this.input.release()
    this.hud.countdown(this.clock)
    this.flood.update(this.clock.floodRemaining,this.camera,game.settings.values.reduced)
    this.closePuzzle()
    this.hud.root.hidden = this.hud.timers.hidden = true
    if (this.clock.floodRemaining !== null) {
      this.flood.flow(false)
      this.flood.audio('underwater',false)
      this.flood.audio('end',outcome)
    }
    if (!game.saves.finish(run)) game.menu.notify('Could not update the saved run. Check browser storage or other tabs.')
    game.audio?.stopRoom()
    game.loop.pause()
    game.menu.chapterEnd(outcome).catch(game.fail)
  }

  get chapterActive() {
    return [State.BASEMENT, State.HOUSE, State.PUZZLE, State.INVENTORY].includes(this.game.state.current)
  }

  save() {
    if (this.ended) return false
    if (this.game.session !== this || this.game.state.current === State.LOADING || this.run.state !== 'active') return false
    this.lastCheckpoint = this.escape ? 0 : this.clock.elapsed
    const saved = this.game.saves.write(snapshot(this))
    if (!saved) this.game.menu.notify('Could not save this run. Check browser storage or other tabs.')
    return saved
  }

  get active() {
    return this.game.state.current === State.BASEMENT || this.game.state.current === State.HOUSE
  }

  activate() {
    if (this.ended) return
    const first = !this.clock.started
    this.sound?.resume()
    this.clock.resume()
    if (!this.escape && this.clock.floodRemaining !== null) this.flood.flow(true,this.clock.floodRemaining)
    this.game.loop.resetTiming()
    this.player.resetInterpolation()
    this.hud.message.hidden = true
    this.game.state.enter(this.escape ? State.HOUSE : State.BASEMENT)
    this.game.menu.show('playing', false)
    this.hud.root.hidden = false
    this.hud.timers.hidden = !!this.escape
    if (first) this.save()
    this.update(0)
  }

  screen(state, page) {
    if (this.ended) return
    if (state === State.PAUSED) {
      this.sound?.pause()
      this.clock.pause()
      if (!this.checkTime()) return
      this.hud.timers.hidden = true
      if (this.clock.floodRemaining !== null) this.flood.flow(false)
    }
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
    if (!this.chapterActive || !this.checkTime()) return
    if (this.active) {
      const feet=this.player.physics.feet
      const water=feet.z<3 && Math.abs(feet.x)<3.5 ? this.clock.height : 0
      this.player.fixedUpdate(dt, this.input.keys, water)
      if(this.escape){
        this.lastCheckpoint+=dt
        for(const leaf of this.residence.house.leaves){
          if(leaf.angle===leaf.targetAngle) continue
          leaf.step(dt,this.player.physics.collider)
          if(leaf.angle===leaf.targetAngle) this.save()
        }
        if(this.lastCheckpoint>=autosaveInterval) this.save()
      }
      this.sound?.step()
      const door = this.room.door
      const previous = door.angle
      const moving = door.angle !== door.targetAngle
      if (moving) {
        door.step(dt, this.player.physics.collider)
        if (previous !== door.angle) this.room.key.shadow.needsUpdate = true
        if (door.angle === door.targetAngle) this.save()
      }
      this.sound?.door(door.angle-previous)
      this.physics.step()
      const { x, z } = this.player.physics.feet
      if (!this.escape && !door.locked && door.angle > 0 && Math.abs(x) < 0.32 && z >= 2.92) {
        const escape = this.clock.escape()
        this.endChapter(this.clock.outcome,escape)
      }
    }
  }

  update(dt, alpha) {
    if (!this.chapterActive || !this.checkTime()) return
    const interval = this.clock.floodRemaining === null ? autosaveInterval : 1
    if (!this.escape) {
      if (this.clock.elapsed - this.lastCheckpoint >= interval) this.save()
      this.hud.countdown(this.clock)
    }
    if (this.active) {
      this.residence.update(this.player.physics.feet)
      if (!this.restoreView) this.player.update(dt, alpha)
      this.restoreView = false
      this.aim = this.interactions.find()
      this.hud.update(dt, this.aim, this.player)
    }
    this.held.update(dt)
    this.world.update(dt)
    this.sound?.update()
    if (this.ui.rootObject) this.ui.update(dt)
    this.flood.update(this.clock.floodRemaining,this.camera,this.game.settings.values.reduced)
  }

  dispose() {
    this.sound?.dispose()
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

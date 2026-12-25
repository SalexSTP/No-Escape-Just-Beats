import { houseId, houseDoors, upgradeServiceLanding, spawn, floorAt, storey, origin } from '../world/house/Layout.js'
import { Stamina } from '../player/Stamina.js'
import { basementSeconds, initialClock, recoveryState, validClock } from './ChapterClock.js'
import { validPuzzles } from '../puzzles/Validation.js'
import { characters } from '../config/characters.js'
import { playerConfig } from '../config/playerConfig.js'
import { roomId, doorId } from '../world/basement/Layout.js'

export const saveKey = 'nejb.save.activeRun'
const completedOrderKey = 'nejb.lastSymbolOrder'
export const chapterKey = 'nejb.chapter1.escaped'
const schemaVersion = 9
export const autosaveInterval = 5

export function newRun(characterId) {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
  return { id, characterId, createdAt: Date.now(), environment: roomId, state: 'active' }
}

function timestamp(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000
}

// Validate every field the current room consumes before creating any resources.
// Spatial validity is checked separately against the restored Rapier world.
export function validSave(data) {
  if (data?.version !== schemaVersion || data.state !== 'active' || ![roomId,houseId].includes(data.environment)) return false
  if (typeof data.id !== 'string' || !/^[0-9a-f]{32}$/.test(data.id)) return false
  if (typeof data.characterId !== 'string' || !Object.hasOwn(characters, data.characterId)) return false
  if (!timestamp(data.createdAt) || !timestamp(data.savedAt) || data.savedAt < data.createdAt) return false
  const player = data.player
  if (!player?.position || !Stamina.valid(player.stamina) || typeof player.crouching !== 'boolean') return false
  if (![player.position.x, player.position.y, player.position.z, player.yaw, player.pitch].every(Number.isFinite)) return false
  if (Math.abs(player.pitch) > playerConfig.pitchLimit) return false
  if (data.environment === houseId) {
    const escape = data.escape
    return data.layout === 3 && data.floor === floorAt(player.position.y) &&
      validClock(escape,data.puzzles?.floodTriggered) && escape.started &&
      escape.flooded === data.puzzles.floodTriggered && escape.grace === Math.round((escape.remaining+60)*1000)/1000 &&
      validPuzzles(data.puzzles,data.inventory,data.doors?.[doorId]) && data.puzzles.solved.includes(10) &&
      houseDoors.every(({id})=>{
        const leaf=data.doors[id]
        return leaf && Number.isFinite(leaf.angle) && leaf.angle>=0 && leaf.angle<=Math.PI/2 &&
          [0,Math.PI/2].includes(leaf.targetAngle)
      })
  }
  if (data.puzzles?.floodTriggered && !data.clock?.recovery) return false
  return validClock(data.clock, data.puzzles?.floodTriggered) && validPuzzles(data.puzzles, data.inventory, data.doors?.[doorId])
}

export function snapshot(session) {
  const { player, room, inventory, run } = session
  const { x, y, z } = player.physics.feet
  const data = {
    version: schemaVersion, id: run.id, characterId: run.characterId,
    createdAt: run.createdAt, savedAt: Math.max(Date.now(), run.createdAt),
    environment: run.environment, state: run.state,
    player: { stamina:player.stamina.snapshot(), position: { x, y, z }, yaw: player.yaw, pitch: player.pitch, crouching: player.physics.crouching },
    inventory: inventory.slots.filter(Boolean).map(item => item.id),
    clock: session.clock.snapshot(),
    puzzles: structuredClone(session.puzzles.state),
    doors: { [doorId]: { locked: room.door.locked, angle: room.door.angle, targetAngle: room.door.targetAngle } },
  }
  if (session.escape) {
    data.environment=houseId
    data.layout=3
    data.escape=session.escape
    data.floor=floorAt(y)
    delete data.clock
    for(const [id,door] of session.residence.house.doors){
      data.doors[id]={angle:door.angle,targetAngle:door.targetAngle}
    }
  }
  return data
}

export class SaveManager {
  constructor(storage = () => localStorage) {
    this.storage = storage
  }

  read() {
    try {
      this.expected = this.storage().getItem(saveKey)
    } catch {
      this.expected = undefined
      return { message: 'Storage unavailable. You can play without saving.' }
    }
    if (this.expected === null) return {}
    try {
      const run = JSON.parse(this.expected)
      if (run?.environment === 'player-testing-room') {
        return { message: 'Testing Room saves cannot be used in the basement. Choose New Game to start Chapter I.' }
      }
      if (run?.version === 2 && run.environment === roomId) {
        return { message: 'Phase 04 saves have no puzzle layouts. Choose New Game to start a puzzle run.' }
      }
      if (run?.version === 3) return { message: 'Phase 05 saves use the previous inventory. Choose New Game.' }
      if (run?.version === 4 && Array.isArray(run.inventory) && run.puzzles) {
        const obsolete = 'basement.electrical.uvLamp'
        if (run.inventory.includes(obsolete)) {
          run.inventory = run.inventory.filter(id => id !== obsolete)
          // Portable power never illuminates the bench during migration.
          run.puzzles.power = false
        }
        if (run.puzzles.equipped === obsolete) run.puzzles.equipped = null
        run.version = 5
      }
      if ([5,6].includes(run?.version) && run.puzzles && Array.isArray(run.inventory)) {
        const obsolete = 'basement.electrical.batteries'
        run.inventory = run.inventory.filter(id => id !== obsolete)
        if (run.puzzles.equipped === obsolete) run.puzzles.equipped = null
        delete run.puzzles.installed
        if (run.version === 5) run.clock = initialClock(run.puzzles.floodTriggered)
        else {
          // Keep the original elapsed time for achievements and the exact flood deadline.
          if (!validClock(run.clock, run.puzzles.floodTriggered, true)) return { message: 'Invalid saved countdown. Choose New Game.' }
          run.clock.remaining = Math.min(run.clock.remaining, basementSeconds)
          run.clock.legacyBudget = Math.round((run.clock.elapsed + run.clock.remaining) * 1000) / 1000
        }
        run.version = 7
      }
      if (run?.version === 7 && run.player) {
        run.player.stamina = new Stamina().snapshot()
        run.version = 8
      }
      if (run?.version === 8) {
        const p = run.puzzles
        // Previously the radio and security circuit ran on independent power.
        if ((p.attempts || p.solved.includes(4)) && !p.solved.includes(1)) {
          p.fuses = [...p.config.fuses]
          p.solved.push(1)
        }
        if (p.floodTriggered) run.clock.recovery = recoveryState(run.clock.floodRemaining)
        run.version = schemaVersion
      }
      // The former gallery and straight flights no longer exist.
      if (run?.environment===houseId && run.layout===undefined && run.doors?.storage) {
        run.player.position=run.floor===2 ? {x:0,y:storey+0.01,z:0} : {...spawn}
        run.doors={[doorId]:run.doors[doorId]}
        for(const {id} of houseDoors) run.doors[id]={angle:0,targetAngle:0}
        run.layout=2
      }
      if(run?.environment===houseId && run.layout===2){
        for(const axis of ['x','y','z']) run.player.position[axis]+=origin[axis]
        run.layout=3
      }
      if(run?.environment===houseId && run.layout===3 && run.doors && !('service' in run.doors)){
        run.doors.service=upgradeServiceLanding(run.player)
        run.floor=floorAt(run.player.position.y)
      }
      if (validSave(run)) return { run }
    } catch {
      // Keep damaged or newer data intact until the player starts a new run.
    }
    return { message: 'This save is damaged or incompatible. Start a new game to replace it.' }
  }

  write(data) {
    if (!validSave(data)) return false
    try {
      const storage = this.storage()
      // Avoid replacing a save changed by a different tab since the last read.
      if (storage.getItem(saveKey) !== this.expected) return false
      const next = JSON.stringify(data)
      storage.setItem(saveKey, next)
      this.expected = next
      return true
    } catch {
      return false
    }
  }

  finish(run, escape) {
    // A previous escape remains available even if a later attempt fails.
    if (!escape) return this.clearCompleted(run.id)
    try {
      const storage = this.storage()
      if (storage.getItem(saveKey) !== this.expected || JSON.parse(this.expected)?.id !== run.id) return false
      storage.setItem(chapterKey, JSON.stringify({
        version:1, id:run.id, characterId:run.characterId, completedAt:Date.now(),
        basementComplete:true, next:'house', ...escape,
        puzzles:run.puzzles, inventory:run.inventory, doors:run.doors,
      }))
      if(run.environment===houseId){
        storage.setItem(completedOrderKey,run.puzzles.config.order.join(''))
        return this.write(run)
      }
    } catch {
      if(run.environment===houseId) return false
      this.clearCompleted(run.id)
      return false
    }
    return this.clearCompleted(run.id)
  }

  completedOrder() {
    try {
      const order = this.storage().getItem(completedOrderKey)
      if (order?.length === 4 && [...order].sort().join('') === '0123') return [...order].map(Number)
    } catch {
      // The active session can still supply its order without persistent storage.
    }
  }

  clearCompleted(id) {
    try {
      const storage = this.storage()
      const run = JSON.parse(this.expected)
      if (storage.getItem(saveKey) !== this.expected || run?.id !== id) return false
      storage.removeItem(saveKey)
      this.expected = null
      // Only the symbol order survives removal of a completed checkpoint.
      try {
        storage.setItem(completedOrderKey, run.puzzles.config.order.join(''))
      } catch {
        // Failure to store history must not undo completion.
      }
      return true
    } catch {
      return false
    }
  }
}

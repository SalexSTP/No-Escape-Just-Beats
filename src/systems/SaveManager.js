import { characters } from '../config/characters.js'
import { playerConfig } from '../config/playerConfig.js'
import { roomId, doorId, tape } from '../config/testingRoom.js'

export const saveKey = 'nejb.save.activeRun'
const schemaVersion = 1
export const autosaveInterval = 15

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
  if (data?.version !== schemaVersion || data.state !== 'active' || data.environment !== roomId) return false
  if (typeof data.id !== 'string' || !/^[0-9a-f]{32}$/.test(data.id)) return false
  if (typeof data.characterId !== 'string' || !Object.hasOwn(characters, data.characterId)) return false
  if (!timestamp(data.createdAt) || !timestamp(data.savedAt) || data.savedAt < data.createdAt) return false
  const player = data.player
  if (!player?.position || typeof player.crouching !== 'boolean') return false
  if (![player.position.x, player.position.y, player.position.z, player.yaw, player.pitch].every(Number.isFinite)) return false
  if (Math.abs(player.pitch) > playerConfig.pitchLimit) return false
  if (!Array.isArray(data.inventory) || data.inventory.length > 1 || data.inventory.some(id => id !== tape.id)) return false
  const door = data.doors?.[doorId]
  return Number.isFinite(door?.angle) && door.angle >= 0 && door.angle <= Math.PI / 2 &&
    (door.targetAngle === 0 || door.targetAngle === Math.PI / 2)
}

export function snapshot(session) {
  const { player, room, inventory, run } = session
  const { x, y, z } = player.physics.feet
  const { angle, targetAngle } = room.door
  return {
    version: schemaVersion, id: run.id, characterId: run.characterId,
    createdAt: run.createdAt, savedAt: Math.max(Date.now(), run.createdAt),
    environment: run.environment, state: run.state,
    player: { position: { x, y, z }, yaw: player.yaw, pitch: player.pitch, crouching: player.physics.crouching },
    inventory: inventory.slots.filter(Boolean).map(item => item.id),
    doors: { [doorId]: { angle, targetAngle } },
  }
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

  clearCompleted(id) {
    try {
      const storage = this.storage()
      if (storage.getItem(saveKey) !== this.expected || JSON.parse(this.expected)?.id !== id) return false
      storage.removeItem(saveKey)
      this.expected = null
      return true
    } catch {
      return false
    }
  }
}

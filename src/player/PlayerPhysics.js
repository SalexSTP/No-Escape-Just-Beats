import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3 } from 'three'
import { gameConfig } from '../config/gameConfig.js'
import { playerConfig as config } from '../config/playerConfig.js'

// Group 1 is scenery, group 2 is the player. Only the opposite group is queried.
export const solidGroup = 0x00010002
const playerGroup = 0x00020001
// Rapier takes half the cylindrical section, excluding both rounded caps.
const capsule = height => new RAPIER.Capsule(height / 2 - config.radius, config.radius)
const identity = { x: 0, y: 0, z: 0, w: 1 }

export class PlayerPhysics {
  velocity = new Vector3()
  grounded = false
  crouching = false
  floor = null
  resting = false

  constructor(world, spawn) {
    this.world = world
    this.feet = new Vector3().copy(spawn)
    this.feet.y += config.skin
    this.collider = world.createCollider(new RAPIER.ColliderDesc(capsule(config.standing.height))
      .setTranslation(spawn.x, this.feet.y + config.standing.height / 2, spawn.z)
      .setCollisionGroups(playerGroup))
    this.controller = world.createCharacterController(config.skin)
    this.controller.setSlideEnabled(true)
    this.controller.enableAutostep(config.stepHeight, 0.12, false)
    this.controller.enableSnapToGround(config.snapDistance)
    this.controller.setMaxSlopeClimbAngle(Math.PI / 4)
    this.controller.setMinSlopeSlideAngle(Math.PI / 4)
  }

  get stance() {
    return this.crouching ? config.crouching : config.standing
  }

  restore(position, crouching, bounds = { halfWidth: 6, halfDepth: 5, maxFeet: 0.96 }) {
    const { x, y, z } = position
    if (Math.abs(x) > bounds.halfWidth - config.radius || Math.abs(z) > bounds.halfDepth - config.radius ||
      y < 0 || y > bounds.maxFeet) return false
    const { height } = crouching ? config.crouching : config.standing
    const shape = capsule(height)
    const center = { x, y: y + height / 2, z }
    const intersects = point => this.world.intersectionWithShape(point, identity, shape,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, playerGroup, this.collider)
    // Reject embedded or unsupported positions, allowing for the stair snap distance.
    if (intersects(center) || !intersects({ ...center, y: center.y - config.snapDistance })) return false
    this.feet.copy(position)
    this.crouching = crouching
    this.collider.setShape(shape)
    this.collider.setTranslation(center)
    return true
  }

  // A capsule at a saved position, testable before the player moves there.
  probe({ x, y, z }, height) {
    const shape = capsule(height)
    const center = { x, y: y + height / 2, z }
    return { intersectsShape: (other, position, rotation) => shape.intersectsShape(center, identity, other, position, rotation) }
  }

  changeStance(crouch) {
    if (crouch === this.crouching) return
    const { height } = crouch ? config.crouching : config.standing
    const center = this.feet.clone()
    center.y += height / 2
    const shape = capsule(height)
    // Test the whole standing shape at the same feet, excluding our own capsule.
    if (!crouch && this.world.intersectionWithShape(center, identity, shape,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, playerGroup, this.collider)) return
    this.collider.setShape(shape)
    this.collider.setTranslation(center)
    this.crouching = crouch
  }

  step(dt, direction, sprint) {
    const speed = sprint && !this.crouching ? config.sprintSpeed : this.stance.speed
    const target = direction.clone().multiplyScalar(speed)
    const acceleration = target.sub(this.velocity).setY(0).clampLength(0, config.acceleration * dt)
    this.velocity.add(acceleration)
    // Static floors need no repeated depenetration while the capsule is resting.
    // Leave gravity active in the air and finish braking before settling.
    const verticalOnly = this.velocity.x === 0 && this.velocity.z === 0
    if (verticalOnly && this.resting) return 0
    this.resting = false
    this.velocity.y = (this.grounded ? 0 : this.velocity.y) + gameConfig.physics.gravity.y * dt

    const kcc = this.controller
    kcc.computeColliderMovement(this.collider, this.velocity.clone().multiplyScalar(dt),
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, playerGroup)
    const movement = kcc.computedMovement()
    this.grounded = kcc.computedGrounded()
    if (verticalOnly && this.grounded) {
      // Ignore lateral roundoff on a purely vertical landing.
      movement.x = movement.z = 0
    }
    this.feet.add(movement)
    this.collider.setTranslation({ x: this.feet.x, y: this.feet.y + this.stance.height / 2, z: this.feet.z })
    if (!this.grounded) this.floor = null
    for (let i = 0; i < kcc.numComputedCollisions(); i++) {
      const hit = kcc.computedCollision(i)
      if (hit.normal1.y > 0.6) {
        // Rapier may report grounded a few centimeters before the foot settles.
        this.resting = verticalOnly && this.grounded && hit.normal1.y > 0.999 &&
          Math.abs(movement.y) < config.skin * 0.1
        const ground = hit.collider?.userData
        this.floor = ground?.surfaceAt?.(this.feet) ?? ground?.surface ?? 'unknown'
      }
    }
    return Math.hypot(movement.x, movement.z) / dt
  }

  dispose() {
    this.world.removeCharacterController(this.controller)
    this.world.removeCollider(this.collider, true)
  }
}

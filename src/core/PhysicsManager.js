import RAPIER from '@dimforge/rapier3d-compat'
import { gameConfig } from '../config/gameConfig.js'

let initialization

export class PhysicsManager {
  async init() {
    initialization ??= RAPIER.init()
    await initialization
    if (this.disposed || this.world) return
    this.createWorld()
  }

  // Session worlds can be created synchronously once the shared WASM is ready.
  fork() {
    if (!this.world) throw new Error('Physics has not initialized')
    const physics = new PhysicsManager()
    physics.createWorld()
    return physics
  }

  createWorld() {
    this.world = new RAPIER.World(gameConfig.physics.gravity)
    this.world.timestep = gameConfig.physics.timestep
  }

  createBody(position, dynamic = false) {
    const descriptor = dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed()
    return this.world.createRigidBody(descriptor.setTranslation(position.x, position.y, position.z))
  }

  addCollider(body, descriptor) {
    return this.world.createCollider(descriptor, body)
  }

  removeBody(body) {
    this.world.removeRigidBody(body)
  }

  step() {
    this.world.step()
  }

  dispose() {
    this.disposed = true
    this.world?.free()
    this.world = null
  }
}

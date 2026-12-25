import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { solidGroup } from '../player/PlayerPhysics.js'

export class InteractiveDoor {
  angle = 0
  targetAngle = 0
  blocked = false
  locked = false

  constructor(world, pivot, width, height, thickness, interactions, id, yaw = 0) {
    this.yaw = yaw
    this.pivot = pivot
    this.offset = new T.Vector3(width / 2, height / 2, thickness / 2)
    this.hinge = pivot.getWorldPosition(new T.Vector3())
    this.center = this.offset.clone().add(this.hinge)
    this.rotation = new T.Quaternion()
    const { x, y, z } = this.center
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(width / 2, height / 2, thickness / 2)
      .setTranslation(x, y, z).setCollisionGroups(solidGroup))
    this.clearance = new RAPIER.Cuboid(width / 2 + 0.015, height / 2, thickness / 2 + 0.015)
    this.target = interactions.register(pivot, {
      id, name: 'Door', type: 'door', prompt: 'Open door',
      use: () => {
        const moving = this.angle !== this.targetAngle
        // A leaf stopped by someone can be sent back, so nobody is shut in a corner.
        if (moving && !this.blocked) return
        const open = moving ? this.targetAngle === 0 : this.angle === 0
        this.targetAngle = open ? Math.PI / 2 : 0
        this.wait(false)
      },
    })
    if (yaw) this.applyAngle(0)
  }

  wait(blocked) {
    this.blocked = blocked
    this.target.enabled = blocked || this.angle === this.targetAngle
    this.target.prompt = (blocked ? this.targetAngle === 0 : this.angle === 0) ? 'Open door' : 'Close door'
  }

  // Idle doors cost nothing. Pass every character collider that can block a leaf.
  step(dt, ...bodies) {
    if (this.angle === this.targetAngle) return
    const next = this.angle + T.MathUtils.clamp(this.targetAngle - this.angle, -dt * 2.2, dt * 2.2)
    // Sample the swept leaf in small arcs. Wait for clearance instead of pushing the capsule.
    const samples = Math.ceil(Math.abs(next - this.angle) * this.offset.x * 2 / 0.012)
    for (let i = 1; i <= samples; i++) {
      const angle = T.MathUtils.lerp(this.angle, next, i / samples)
      this.rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, this.yaw + angle)
      this.center.copy(this.offset).applyQuaternion(this.rotation).add(this.hinge)
      if (!bodies.some(body => body.intersectsShape(this.clearance, this.center, this.rotation))) continue
      if (!this.blocked) this.wait(true)
      return
    }
    this.applyAngle(next)
  }

  restore({ angle, targetAngle }) {
    this.targetAngle = targetAngle
    this.applyAngle(angle)
  }

  applyAngle(next) {
    this.angle = next
    this.rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, this.yaw + next)
    this.center.copy(this.offset).applyQuaternion(this.rotation).add(this.hinge)
    this.pivot.rotation.y = this.yaw + next
    this.pivot.updateMatrixWorld()
    this.collider.setTranslation(this.center)
    this.collider.setRotation(this.rotation)
    this.wait(false)
  }
}

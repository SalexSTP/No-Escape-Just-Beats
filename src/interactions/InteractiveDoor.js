import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { solidGroup } from '../player/PlayerPhysics.js'

export class InteractiveDoor {
  angle = 0
  targetAngle = 0

  constructor(world, pivot, width, height, thickness, interactions, id) {
    this.pivot = pivot
    this.offset = new T.Vector3(width / 2, height / 2, thickness / 2)
    this.center = this.offset.clone().add(pivot.position)
    this.rotation = new T.Quaternion()
    const { x, y, z } = this.center
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(width / 2, height / 2, thickness / 2)
      .setTranslation(x, y, z).setCollisionGroups(solidGroup))
    this.clearance = new RAPIER.Cuboid(width / 2 + 0.015, height / 2, thickness / 2 + 0.015)
    this.target = interactions.register(pivot, {
      id, name: 'Door', type: 'door', prompt: 'Open door',
      use: () => {
        if (this.angle !== this.targetAngle) return
        this.targetAngle = this.angle === 0 ? Math.PI / 2 : 0
        this.target.enabled = false
      },
    })
  }

  step(dt, player) {
    if (this.angle === this.targetAngle) return
    const next = this.angle + T.MathUtils.clamp(this.targetAngle - this.angle, -dt * 2.2, dt * 2.2)
    // Sample the swept leaf in small arcs. Wait for clearance instead of pushing the capsule.
    const samples = Math.ceil(Math.abs(next - this.angle) * this.offset.x * 2 / 0.012)
    for (let i = 1; i <= samples; i++) {
      const angle = T.MathUtils.lerp(this.angle, next, i / samples)
      this.rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, angle)
      this.center.copy(this.offset).applyQuaternion(this.rotation).add(this.pivot.position)
      if (player.intersectsShape(this.clearance, this.center, this.rotation)) return
    }
    this.applyAngle(next)
  }

  restore({ angle, targetAngle }) {
    this.targetAngle = targetAngle
    this.applyAngle(angle)
  }

  applyAngle(next) {
    this.angle = next
    this.rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, next)
    this.center.copy(this.offset).applyQuaternion(this.rotation).add(this.pivot.position)
    this.pivot.rotation.y = next
    this.pivot.updateMatrixWorld()
    this.collider.setTranslation(this.center)
    this.collider.setRotation(this.rotation)
    this.target.enabled = next === this.targetAngle
    if (this.target.enabled) {
      this.target.prompt = next === 0 ? 'Open door' : 'Close door'
    }
  }
}

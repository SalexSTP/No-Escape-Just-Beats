import { Quaternion, Vector3 } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { solidGroup } from '../player/PlayerPhysics.js'

// A cabinet leaf on a vertical hinge. The parent never moves, so its frame is
// sampled once. Angles are tested against bodies before the visible hinge turns.
export class LeafCollider {
  center = new Vector3()
  rotation = new Quaternion()

  constructor(world, hinge, size, offset) {
    this.hinge = hinge
    this.offset = new Vector3(...offset)
    this.origin = hinge.getWorldPosition(new Vector3())
    this.base = hinge.parent.getWorldQuaternion(new Quaternion())
    const half = size.map(length => length / 2)
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(...half).setCollisionGroups(solidGroup))
    this.clearance = new RAPIER.Cuboid(half[0]+0.015,half[1],half[2]+0.015)
    this.apply(hinge.rotation.y)
  }

  place(angle) {
    this.rotation.setFromAxisAngle(this.hinge.up,angle).premultiply(this.base)
    this.center.copy(this.offset).applyQuaternion(this.rotation).add(this.origin)
  }

  blocked(angle, bodies) {
    this.place(angle)
    return bodies.some(body => body.intersectsShape(this.clearance,this.center,this.rotation))
  }

  apply(angle) {
    this.place(angle)
    this.hinge.rotation.y = angle
    this.collider.setTranslation(this.center)
    this.collider.setRotation(this.rotation)
  }
}

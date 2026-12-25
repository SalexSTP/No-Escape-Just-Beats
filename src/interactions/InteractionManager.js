import { Raycaster, Vector2 } from 'three'
import { playerConfig } from '../config/playerConfig.js'

const center = new Vector2()

export class InteractionManager {
  targets = new Map()
  ray = new Raycaster()

  constructor(scene, camera) {
    this.scene = scene
    this.camera = camera
    this.ray.far = playerConfig.reach
  }

  register(root, definition) {
    if (!definition.id || [...this.targets.values()].some(t => t.id === definition.id)) {
      throw new Error('Interaction IDs must be unique')
    }
    const target = {
      root, enabled: true, radius: playerConfig.reach, inspectable: !!definition.inspect,
      ...definition,
    }
    this.targets.set(root, target)
    return target
  }

  find() {
    this.camera.updateMatrixWorld()
    this.ray.setFromCamera(center, this.camera)
    // Raycast all visible geometry. Even an unregistered first hit blocks further targets.
    for (const hit of this.ray.intersectObjects(this.scene.children.filter(root=>root.visible), true)) {
      if (!hit.object.isMesh) continue
      let target = null
      let visible = true
      for (let node = hit.object; node; node = node.parent) {
        if (!node.visible) visible = false
        target ??= this.targets.get(node)
      }
      if (!visible) continue
      if (!target?.enabled || hit.distance > target.radius) return null
      if (target.accessible && !target.accessible(hit)) return null
      return target
    }
    return null
  }

  perform(action, value) {
    const target = this.find()
    if (!target?.[action] || (action === 'inspect' && !target.inspectable)) return false
    target[action](value)
    return true
  }
}

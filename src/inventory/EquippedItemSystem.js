import { Group, HemisphereLight, PerspectiveCamera, Scene } from 'three'
import { items } from '../puzzles/Generation.js'

// Transfer the original item between its world mount and a camera-space grip.
// The foreground pass uses the same renderer but has its own depth buffer clear.
export class EquippedItemSystem {
  scene = new Scene()
  camera = new PerspectiveCamera(65, 1, 0.02, 2)
  grip = new Group()
  phase = 0

  constructor(session) {
    this.session = session
    this.grip.name = session.character.id + '.rightHand'
    this.scene.environment = session.scene.environment
    this.scene.environmentIntensity = 0.42
    this.scene.add(this.grip, new HemisphereLight(0xffeed9, 0xb18167, 1.65))
  }

  release() {
    if (!this.model) return
    this.mount.parent.add(this.model)
    this.model.position.copy(this.mount.position)
    this.model.quaternion.copy(this.mount.rotation)
    this.model.visible = false
    this.model = null
  }

  update(dt) {
    const { puzzles, player, world, active, game } = this.session
    const id = puzzles.state.equipped
    if (id !== this.id) {
      this.release()
      this.id = id
      if (id) {
        const part = this.model = world.root(id.slice(9))
        this.mount = { parent:part.parent, position:part.position.clone(), rotation:part.quaternion.clone() }
        this.grip.add(part)
        part.position.set(0,0,0)
        if (id === items.paper.id) part.rotation.set(0.94,-0.15,-0.22)
        if (id === items.lamp.id) part.rotation.set(0.26,1.77,0)
        if (id === items.key.id) part.rotation.set(1.43,0,-0.86)
        if (id === items.batteries.id) part.rotation.set(1.21,-0.2,0.2)
      }
      world.sync()
    }
    if (!this.model) return
    this.model.visible = active
    const speed = game.settings.values.reduced ? 0 : player.motion.speed
    this.phase += dt * speed * 3
    this.camera.aspect = player.camera.aspect
    this.camera.updateProjectionMatrix()
    this.grip.position.set(0.132 * this.camera.aspect, -0.145 + Math.sin(this.phase)*Math.min(speed,1)*0.004, -0.46)
  }

  render(renderer) {
    if (!this.model?.visible) return
    const auto = renderer.autoClear
    renderer.autoClear = false
    try {
      renderer.clearDepth()
      renderer.render(this.scene, this.camera)
    } finally {
      renderer.autoClear = auto
    }
  }

  dispose() {
    this.release()
    this.scene.clear()
  }
}

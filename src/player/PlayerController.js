import { Stamina } from './Stamina.js'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { graphicsConfig } from '../config/graphicsConfig.js'
import { playerConfig as config } from '../config/playerConfig.js'
import { PlayerPhysics } from './PlayerPhysics.js'

const resistance = [[0,1],[0.08,0.9],[0.3,0.7],[0.55,0.45],[0.75,0.25]]
export function waterSpeed(depth,height) {
  if (depth <= 0) return 1
  const ratio = depth/height
  for (let i=1;i<resistance.length;i++) {
    const [end,b] = resistance[i]
    const [start,a] = resistance[i-1]
    if (ratio <= end) return MathUtils.lerp(a,b,(ratio-start)/(end-start))
  }
  return 0.25
}

export class PlayerController {
  stamina = new Stamina()
  yaw = 0
  pitch = 0
  phase = 0
  motion = { speed: 0, state: 'idle', sprinting: false, crouching: false,
    grounded: false, floor: null, stepCount: 0, secondsSinceStep: 0 }

  constructor(world, spawn, settings) {
    this.physics = new PlayerPhysics(world, spawn)
    this.settings = settings
    const { near, far } = graphicsConfig.camera
    this.camera = new PerspectiveCamera(config.fov, 1, near, far)
    this.eye = config.standing.eye
    this.previousFeet = this.physics.feet.clone()
    this.resetInterpolation()
    this.update(0)
  }

  // Called on a fresh controller after all room colliders have been restored.
  restore(saved, bounds) {
    this.stamina.restore(saved.stamina)
    const valid = this.physics.restore(saved.position, saved.crouching, bounds)
    if (valid) {
      this.yaw = saved.yaw
      this.pitch = saved.pitch
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    }
    this.eye = this.physics.stance.eye
    this.resetInterpolation()
    this.update(0)
    return valid
  }

  resetInterpolation() {
    this.previousFeet.copy(this.physics.feet)
    this.groundY = this.physics.feet.y
  }

  look(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    const { sensitivity, invert } = this.settings.values
    const scale = config.radiansPerPixel * sensitivity / 50
    this.yaw -= dx * scale
    this.pitch = MathUtils.clamp(this.pitch + dy * scale * (invert ? 1 : -1),
      -config.pitchLimit, config.pitchLimit)
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
  }

  fixedUpdate(dt, keys, water = 0) {
    const direction = new Vector3(Number(keys.has('KeyD')) - Number(keys.has('KeyA')), 0,
      Number(keys.has('KeyS')) - Number(keys.has('KeyW'))).normalize()
    direction.applyAxisAngle(new Vector3(0, 1, 0), this.yaw)
    const p = this.physics
    this.previousFeet.copy(p.feet)
    p.changeStance(keys.has('KeyC'))
    const sprint = !this.stamina.exhausted && !p.crouching && direction.lengthSq() > 0 && (keys.has('ShiftLeft') || keys.has('ShiftRight'))
    direction.multiplyScalar(waterSpeed(water-p.feet.y,p.stance.height))
    const speed = p.step(dt, direction, sprint)
    const moving = speed > 0.04 && p.grounded
    const m = this.motion
    m.speed = speed
    m.sprinting = moving && sprint
    this.stamina.update(dt,m.sprinting)
    m.crouching = p.crouching
    m.grounded = p.grounded
    m.floor = p.floor
    m.state = !p.grounded ? 'falling' : !moving ? 'idle' : p.crouching ? 'crouching' : sprint ? 'sprinting' : 'walking'
    m.secondsSinceStep += dt
    if (moving) {
      this.phase += speed * dt / (p.crouching ? 0.46 : sprint ? 0.96 : 0.75)
      if (this.phase >= 1) {
        this.phase %= 1
        m.stepCount++
        m.secondsSinceStep = 0
      }
    }
  }

  stop() {
    this.resetInterpolation()
    this.physics.velocity.set(0, 0, 0)
    this.motion.speed = 0
    this.motion.sprinting = false
    this.motion.state = 'idle'
  }

  update(dt, alpha = 1) {
    const { camera, motion, physics } = this
    const reduced = this.settings.values.reduced
    const fov = motion.sprinting && !reduced ? config.sprintFov : config.fov
    camera.fov = reduced ? fov : MathUtils.damp(camera.fov, fov, 10, dt)
    camera.updateProjectionMatrix()
    this.eye = reduced ? physics.stance.eye : MathUtils.damp(this.eye, physics.stance.eye, 16, dt)
    // Only the rendered view interpolates. Mouse look is already current.
    camera.position.lerpVectors(this.previousFeet, physics.feet, alpha)
    const ground = camera.position.y
    this.groundY = reduced ? ground : MathUtils.damp(this.groundY, ground, 22, dt)
    const amplitude = motion.crouching ? 0.003 : motion.sprinting ? 0.018 : 0.009
    const bob = reduced || !motion.grounded || motion.speed < 0.04 ? 0 : Math.sin(this.phase * 2 * Math.PI) * amplitude
    camera.position.y = this.groundY + this.eye + bob
    camera.updateMatrixWorld()
  }
}

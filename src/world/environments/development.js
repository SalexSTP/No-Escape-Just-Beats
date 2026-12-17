import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { graphicsConfig } from '../../config/graphicsConfig.js'

function finish(color, roughness = 0.48, metalness = 0.12) {
  return new T.MeshStandardMaterial({ color, roughness, metalness })
}

function mesh(parent, geometry, material, x, y, z) {
  const part = new T.Mesh(geometry, material)
  part.position.set(x, y, z)
  part.castShadow = part.receiveShadow = true
  parent.add(part)
  return part
}

function box(parent, size, material, ...position) {
  return mesh(parent, new T.BoxGeometry(...size), material, ...position)
}

function ring(parent, radius, thickness, material, y, depth) {
  return mesh(parent, new T.TorusGeometry(radius, thickness, 12, 96), material, 0, y, depth)
}

function disc(parent, radius, length, material, y, depth) {
  const part = mesh(parent, new T.CylinderGeometry(radius, radius, length, 96),
    material, 0, y, depth)
  part.rotation.x = Math.PI / 2
  return part
}

function addSpeaker(scene, black, yellow, steel) {
  const cabinet = new T.Group()
  scene.add(cabinet)
  cabinet.position.set(-0.67, 1.07, 0)
  cabinet.rotation.y = 0.29
  mesh(cabinet, new RoundedBoxGeometry(1.34, 2.14, 1, 4, 0.065),
    finish(0x282832), 0, 0, 0)
  mesh(cabinet, new RoundedBoxGeometry(1.28, 2.07, 0.07, 3, 0.03), finish(0x17171c), 0, 0, 0.5)

  const woofer = -0.32
  disc(cabinet, 0.57, 0.04, steel, woofer, 0.54)
  ring(cabinet, 0.49, 0.066, black, woofer, 0.58)
  disc(cabinet, 0.45, 0.04, yellow, woofer, 0.56)
  const cone = mesh(cabinet, new T.CylinderGeometry(0.45, 0.17, 0.09, 96, 1, true),
    yellow, 0, woofer, 0.59)
  cone.rotation.x = Math.PI / 2
  yellow.side = T.DoubleSide
  mesh(cabinet, new T.SphereGeometry(0.175, 48, 24), black, 0, woofer, 0.56).scale.z = 0.7
  disc(cabinet, 0.32, 0.04, black, 0.57, 0.54)
  ring(cabinet, 0.26, 0.04, steel, 0.57, 0.56)
  ring(cabinet, 0.13, 0.012, yellow, 0.57, 0.58)
  mesh(cabinet, new T.SphereGeometry(0.11, 32, 16), steel, 0, 0.57, 0.55)
  for (const x of [-0.55, 0.55]) {
    for (const y of [-0.93, 0.93]) disc(cabinet, 0.023, 0.02, steel, y, 0.54).position.x = x
  }
  return cone
}

function addRecord(scene, black, yellow) {
  const record = new T.Group()
  scene.add(record)
  record.position.set(0.68, 0.93, 0.36)
  record.rotation.set(-0.19, -0.31, 0.17)
  disc(record, 0.94, 0.045, finish(0x101018, 0.26, 0.42), 0, 0)
  const groove = finish(0x333340, 0.37, 0.6)
  for (let i = 0; i < 38; i++) {
    const line = ring(record, 0.366 + i * 0.015, i % 8 ? 0.002 : 0.005, groove, 0, 0.023)
    line.castShadow = false
  }
  disc(record, 0.34, 0.008, yellow, 0, 0.024)
  ring(record, 0.305, 0.004, black, 0, 0.029)
  disc(record, 0.034, 0.01, black, 0, 0.03)
  for (let i = -4; i <= 4; i++) {
    box(record, [0.018, 0.045 + 0.07 * Math.cos(i * 2) ** 2, 0.003],
      black, i * 0.033, 0.155, 0.03)
  }
  return record
}

function lightStudio(scene) {
  scene.background = new T.Color(0x161523)
  scene.fog = new T.FogExp2(0x151420, 0.058)
  scene.add(new T.AmbientLight(0xfff0ec, 0.38))
  const key = new T.DirectionalLight(0xffdfb8, 3.2)
  key.position.set(-3, 6, 4)
  key.castShadow = true
  const size = graphicsConfig.shadows.resolution
  key.shadow.mapSize.set(size, size)
  key.shadow.normalBias = 0.008
  key.shadow.radius = 4
  scene.add(key)
  const accents = []
  for (const [x, color] of [[-2, 0x5442ff], [2, 0xb63aff]]) {
    const light = new T.PointLight(color, 24, 6)
    light.position.set(x, 1.6, -1.6)
    scene.add(light)
    accents.push(light)
  }
  return { key, accents }
}

export function createMenuEnvironment(scene, physics, renderer) {
  const { key, accents } = lightStudio(scene)
  // Bake studio reflections once for the PBR test materials.
  const generator = new T.PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const reflections = generator.fromScene(studio)
  studio.dispose()
  generator.dispose()
  scene.environment = reflections.texture
  scene.environmentIntensity = 0.42

  const black = finish(0x0b0b0f)
  const yellow = finish(0xffb500, 0.32)
  const steel = finish(0x474751, 0.28, 0.72)
  const floor = box(scene, [24, 0.2, 24], finish(0x262632, 0.68), 0, -0.1, 0)
  physics.addCollider(physics.createBody(floor.position), RAPIER.ColliderDesc.cuboid(12, 0.1, 12))
  const grid = new T.GridHelper(24, 24, 0x555462, 0x555462)
  grid.position.y = 0.002
  grid.material.transparent = true
  grid.material.opacity = 0.33
  scene.add(grid)
  const wall = finish(0x131320, 0.88, 0)
  box(scene, [32, 12, 0.2], wall, 0, 6, -3.2)
  for (let x = -10; x < 10; x += 0.25) {
    box(scene, [0.17, 8, 0.13], wall, x, 4, -3.06).castShadow = false
  }
  box(scene, [26, 0.035, 0.04], new T.MeshBasicMaterial({ color: 0xb493ff }), 0, 0.14, -2.95)
  const cone = addSpeaker(scene, black, yellow, steel)
  const record = addRecord(scene, black, yellow)

  const radius = 0.32
  const ball = mesh(scene, new T.SphereGeometry(radius, 64, 32), finish(0xffbd00, 0.21), -0.22, 3, 1.26)
  ball.visible = false
  const body = physics.createBody(ball.position, true)
  physics.addCollider(body, RAPIER.ColliderDesc.ball(radius).setRestitution(0.86))

  const pointer = new T.Vector2()
  const offset = new T.Vector2()
  let elapsed = 0
  let camera
  let distance

  return {
    pointer,
    fixedUpdate() {
      if (ball.visible) physics.step()
    },
    setDebug(enabled) {
      ball.visible = enabled
      if (enabled) {
        body.setTranslation({ x: -0.22, y: 3, z: 1.26 }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
    },
    setShadowSize(size) {
      key.shadow.mapSize.set(size, size)
    },
    resize(view) {
      camera = view
      const { innerWidth: width, innerHeight: height } = window
      const narrow = width < 760
      distance = narrow ? Math.max(3, 0.6 + 2.45 / camera.aspect)
        : Math.max(2.94, 0.6 + 3.95 / camera.aspect)
      camera.setViewOffset(width, height, -width * (narrow ? 0.23 : 0.175), 0, width, height)
    },
    update(delta, reduced) {
      if (!reduced) elapsed += delta
      const time = reduced ? 0 : elapsed
      if (reduced) offset.set(0, 0)
      else offset.lerp(pointer, 1 - Math.exp(-3 * delta))
      camera.position.set(
        0.11 * Math.sin(time * 0.26) + offset.x * 0.13,
        graphicsConfig.camera.eyeHeight + 0.035 * Math.sin(time * 0.43) - offset.y * 0.065,
        distance + 0.045 * Math.sin(time * 0.32))
      camera.lookAt(0, 1, 0)
      record.rotation.z = 0.17 - time * 0.13
      cone.position.z = 0.59 + 0.012 * Math.sin(time * 12)
      accents[0].intensity = 36 + 7 * Math.sin(time * 0.7)
      accents[1].intensity = 42 + 8 * Math.cos(time * 0.59)
      if (ball.visible) {
        ball.position.copy(body.translation())
        ball.quaternion.copy(body.rotation())
      }
    },
    dispose() {
      reflections.dispose()
    },
  }
}

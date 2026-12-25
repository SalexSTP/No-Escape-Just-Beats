import { createKit, batchDetails } from './BuildKit.js'
import { architecture, lights } from './Architecture.js'
import { securityDoor, rug } from './ExitAndRug.js'
import { electrical } from './Electrical.js'
import { music } from './Music.js'
import { toys } from './Toys.js'
import { storage } from './Storage.js'

export function createBasement(scene, world, interactions, inspect, config) {
  const k = createKit(world, interactions, inspect)
  const { north, south } = architecture(scene, k)
  const door = securityDoor(scene, south, k, world, interactions, inspect)
  const liftCorner = rug(scene, k)
  electrical(north, k)
  music(north, k)
  const keyCabinet = toys(south, k)
  const wardrobe = storage(scene, south, k, config?.boxes, config?.placements)
  const flood = k.group(scene)
  flood.name = 'basement.flood'
  const { key, setPower } = lights(scene, k)
  batchDetails(scene, interactions)
  scene.updateMatrixWorld(true)
  return {
    door, liftCorner, setPower, flood, key, keyCabinet, wardrobe, kit: k,
    setShadowSize(size) {
      if (key.shadow.mapSize.x === size) return
      key.shadow.mapSize.setScalar(size)
      key.shadow.needsUpdate = true
    },
  }
}

import { playerConfig } from './playerConfig.js'

export const graphicsConfig = {
  camera: { fov: playerConfig.fov, near: 0.05, far: 150, eyeHeight: 1.45 },
  shadows: { enabled: true, resolution: 2048 },
  pixelRatioCap: 2,
  exposure: 1.12,
}

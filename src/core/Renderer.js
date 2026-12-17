import * as THREE from 'three'
import { graphicsConfig as config } from '../config/graphicsConfig.js'
import { gameConfig } from '../config/gameConfig.js'

export class Renderer {
  constructor(viewport) {
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.domElement.setAttribute('aria-hidden', 'true')
    viewport.append(renderer.domElement)
    this.webgl = renderer
    renderer.debug.checkShaderErrors = gameConfig.debug
    renderer.shadowMap.enabled = config.shadows.enabled
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = config.exposure
    renderer.outputColorSpace = THREE.SRGBColorSpace
  }

  resize(camera, scale = 100) {
    const { clientWidth: width, clientHeight: height } = this.webgl.domElement
    if (!width || !height) return
    const ratio = Math.min(window.devicePixelRatio, config.pixelRatioCap) * scale / 100
    if (this.webgl.getPixelRatio() !== ratio) this.webgl.setPixelRatio(ratio)
    this.webgl.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  render(scene, camera) {
    this.webgl.render(scene, camera)
  }

  dispose() {
    // Each renderer owns its canvas so shadow textures cannot leak between contexts.
    this.webgl.dispose()
    this.webgl.forceContextLoss()
    this.webgl.domElement.remove()
  }
}

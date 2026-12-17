import { LoadingManager, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { disposeTree } from '../utils/dispose.js'

export class AssetManager {
  cache = new Map()
  released = new Set()

  constructor(onStatus = () => {}) {
    const manager = new LoadingManager()
    manager.onStart = () => onStatus('Loading')
    manager.onProgress = (_, done, total) => onStatus(done + ' / ' + total)
    manager.onLoad = () => onStatus(this.failed ? 'Missing asset' : 'Ready')
    manager.onError = () => { this.failed = true }
    this.loaders = { model: new GLTFLoader(manager), texture: new TextureLoader(manager) }
  }

  load(type, url) {
    if (this.disposed || !Object.hasOwn(this.loaders, type)) throw new Error('Invalid asset request')
    const key = type + ':' + url
    if (!this.cache.has(key)) {
      const request = this.loaders[type].loadAsync(url).then(asset => {
        if (this.disposed) {
          this.release(asset)
          return null
        }
        return asset
      }).catch(error => {
        console.error('Could not load asset', url, error)
        this.cache.delete(key)
        return null
      })
      this.cache.set(key, request)
    }
    return this.cache.get(key)
  }

  release(asset) {
    if (asset.isTexture && !this.released.has(asset)) {
      asset.dispose()
      this.released.add(asset)
    }
    for (const scene of asset.scenes ?? []) disposeTree(scene, this.released)
  }

  dispose(released = new Set()) {
    this.disposed = true
    this.released = released
    for (const request of this.cache.values()) {
      request.then(asset => { if (asset) this.release(asset) })
    }
    this.cache.clear()
  }
}

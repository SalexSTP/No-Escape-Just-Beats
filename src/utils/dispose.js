// Share the set across roots because loaded models may also be in the scene.
export function disposeTree(root, released = new Set()) {
  function release(resource) {
    if (!resource || released.has(resource)) return
    released.add(resource)
    resource.dispose()
  }

  root.traverse(object => {
    if (object.isReflector) release(object.getRenderTarget())
    if (object.isInstancedMesh) release(object)
    release(object.geometry)
    release(object.skeleton)
    release(object.shadow)
    for (const material of [object.material].flat()) {
      if (!material) continue
      for (const value of Object.values(material)) {
        if (value?.isTexture) release(value)
      }
      release(material)
    }
  })
}

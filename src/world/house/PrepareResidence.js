import { Vector4 } from 'three'

// Three.js builds one shader per material and light count. A light that turns
// visible for the first time therefore recompiles everything on screen. Every
// light set the player can meet is drawn here once, behind the loading fade.
// Each entry is a feet position, an open steel door and restored mains power.
export const stages = [
  { at:[0,0,1.8], open:false, power:false },
  { at:[0,0,1.8], open:false, power:true },
  { at:[0,0,1.8], open:true, power:true },
  { at:[7,1.5,4.25], open:true, power:true },
  { at:[-4.2,4.4,0], open:true, power:true },
  { at:[-4.2,5.86,0], open:true, power:true },
]

const budget = 10

export async function prepareResidence(session, renderer) {
  const { scene, room, residence, world, player, puzzles, held, flood } = session
  const current = () => session.game.session === session
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const camera = session.camera.clone(false)
  const viewport = renderer.getViewport(new Vector4())
  const mirror = world.reflection
  const target = mirror.getRenderTarget()
  const reflected = mirror.visible
  const powered = puzzles.solved(1)

  // Decode and upload images in small slices.
  const maps = new Set()
  const meshes = [], cellar = new Set()
  residence.cellar.traverse(part => cellar.add(part))
  scene.traverse(part => {
    if (!part.isMesh) return
    if (part.frustumCulled) meshes.push(part)
    for (const value of Object.values(part.material)) if (value?.isTexture) maps.add(value)
  })
  let slice = performance.now()
  for (const map of maps) {
    renderer.initTexture(map)
    if (performance.now() - slice < budget) continue
    await frame()
    if (!current()) return
    slice = performance.now()
  }

  // Draw a tiny complete frame, without culling, to upload all buffers too.
  // The mirror faces away from the exit, so it only ever shows the basement.
  function draw(output) {
    for (const mesh of meshes) mesh.frustumCulled = Boolean(output) && !cellar.has(mesh)
    if (!output) renderer.setViewport(0,0,16,9)
    renderer.setRenderTarget(output)
    try {
      renderer.render(scene,camera)
    } finally {
      renderer.setRenderTarget(null)
      renderer.setViewport(viewport)
      for (const mesh of meshes) mesh.frustumCulled = true
    }
  }
  function compile(root, output = null, method = 'compile') {
    renderer.setRenderTarget(output)
    try {
      // compile() adds the lights below its root to those of the whole scene.
      // Hand it the meshes alone, or every program is built for the wrong count.
      const parts = { traverse:visit => root.traverse(visit), traverseVisible() {} }
      return renderer[method](parts,camera,scene)
    } finally {
      renderer.setRenderTarget(null)
    }
  }
  function* variants() {
    for (const root of [residence.cellar,residence.passage,residence.home]) if (root.visible) yield [root]
    if (residence.cellar.visible) yield [residence.cellar,target]
  }
  function enter({ at:[x,y,z], open, power }) {
    room.setPower(power)
    residence.update({x,y,z},open)
    flood.root.visible = residence.cellar.visible
    camera.position.set(x,y+1.15,z)
    camera.lookAt(x,y+1.15,z+1)
  }

  try {
    flood.prepare()
    // Held items use their own scene and a single light.
    for (const id of ['toys.blankPaper','toys.windingKey']) {
      renderer.compile(world.root(id),held.camera,held.scene)
    }
    const needed = stages.filter(stage => stage.power || !powered)
    // Queue everything first. The driver then compiles on all of its threads.
    for (const stage of needed) {
      enter(stage)
      for (const [root,output] of variants()) {
        compile(root,output)
        await frame()
        if (!current()) return
      }
    }
    for (const stage of needed) {
      enter(stage)
      for (const [root,output] of variants()) {
        await compile(root,output,'compileAsync')
        if (!current()) return
      }
      mirror.visible = false
      if (residence.cellar.visible) {
        draw(target)
        await frame()
        if (!current()) return
      }
      mirror.visible = residence.cellar.visible
      draw(null)
      await frame()
      if (!current()) return
    }
  } finally {
    if (current()) {
      room.setPower(powered)
      mirror.visible = reflected
      flood.root.visible = false
      residence.update(player.physics.feet)
      flood.update(session.clock.floodRemaining,session.camera,session.game.settings.values.reduced)
      room.key.shadow.needsUpdate = true
      residence.house.refreshShadows()
    }
  }
}

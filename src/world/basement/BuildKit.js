import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import RAPIER from '@dimforge/rapier3d-compat'
import { solidGroup } from '../../player/PlayerPhysics.js'
import { createMaterials } from './Materials.js'

export const halfPi = Math.PI / 2
export const front = [halfPi, 0, 0]
export const sideways = [0, 0, halfPi]
export const flat = [-halfPi, 0, 0]

export function createKit(world, interactions, inspect) {
  const paints = createMaterials()
  const geometry = new Map()
  function shared(id, build) {
    if (!geometry.has(id)) geometry.set(id, build())
    return geometry.get(id)
  }
  function place(parent, object, position, rotation) {
    parent.add(object)
    object.position.set(...position)
    if (rotation) object.rotation.set(...rotation)
    return object
  }
  const group = (parent, pos = [0, 0, 0], rot) => place(parent, new T.Group(), pos, rot)
  function mesh(parent, geo, mat, pos, rot) {
    const part = place(parent, new T.Mesh(geo, mat), pos, rot)
    part.castShadow = part.receiveShadow = !mat.isMeshBasicMaterial
    return part
  }
  // Profiles run from the bottom rim upwards, then back down the inside.
  function turned(parent, profile, pos, mat, rot, segments = 28) {
    const geo = shared('turn' + segments + '/' + profile, () =>
      new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)),segments))
    return mesh(parent,geo,mat,pos,rot)
  }
  function screw(parent,x,y,z,r = 0.006) {
    const head = shared('hex' + r, () => new T.CylinderGeometry(r*0.88,r,r*0.58,6))
    mesh(parent,head,paints.steel,[x,y,z+r*0.27],front)
    box(parent,[r*1.22,r*0.21,r*0.06],[x,y,z+r*0.57],paints.black,0,[0,0,(x+y)*8])
  }
  function box(parent, size, pos, mat, bevel = 0, rot) {
    const timber = mat.userData.timber
    const vertical = timber && size[1] > Math.max(size[0],size[2])
    const geo = shared('box' + size + '/' + bevel + '/' + !!timber, () => {
      const shape = bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new T.BoxGeometry(...size)
      if (timber) {
        const { position:p, normal:n, uv } = shape.attributes
        for (let i=0;i<p.count;i++) {
          const side = Math.abs(n.getX(i)) > 0.65
          const top = Math.abs(n.getY(i)) > 0.65
          const u = side ? p.getZ(i) : p.getX(i)
          const v = top ? p.getZ(i) : p.getY(i)
          uv.setXY(i, (vertical ? v : u)/1.35+0.5, (vertical ? u : v)/0.67+0.5)
        }
      }
      return shape
    })
    return mesh(parent, geo, mat, pos, rot)
  }
  function cylinder(parent, radius, length, pos, mat, rot, top = radius) {
    const geo = shared('cyl' + [radius, length, top], () => new T.CylinderGeometry(top, radius, length, 24))
    return mesh(parent, geo, mat, pos, rot)
  }
  function oval(parent, scale, pos, mat, rot) {
    const item = mesh(parent, shared('sphere', () => new T.SphereGeometry(1, 20, 14)), mat, pos, rot)
    item.scale.set(...scale)
    return item
  }
  function ring(parent, radius, thickness, pos, mat, rot, arc = Math.PI * 2) {
    const geo = shared('ring' + [radius, thickness, arc], () => new T.TorusGeometry(radius, thickness, 8, 36, arc))
    return mesh(parent, geo, mat, pos, rot)
  }
  function cord(parent, points, radius, mat = paints.black) {
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)))
    return mesh(parent, new T.TubeGeometry(curve, points.length * 5, radius, 7), mat, [0, 0, 0])
  }
  function plane(parent, w, h, pos, mat, rot) {
    const part = mesh(parent, shared('plane' + [w, h], () => new T.PlaneGeometry(w, h)), mat, pos, rot)
    part.castShadow = false
    return part
  }
  function label(parent, w, h, pos, lines, bg = '#efe3bf', fg = '#222122', rot) {
    const mat = paints.ink([lines, bg, fg, w, h].join('|'), 512, Math.max(64, Math.round(512 * h / w)), (ctx, x, y) => {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, x, y)
      ctx.fillStyle = fg
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const rows = lines.split('\n')
      ctx.font = 'bold ' + Math.floor(y / rows.length * 0.70) + 'px Arial'
      rows.forEach((text, i) => ctx.fillText(text, x / 2, (i + 0.53) * y / rows.length, x * 0.91))
    })
    return plane(parent, w, h, pos, mat, rot)
  }
  function contact(parent, w, d, pos, rot = flat) {
    const mat = paints.ink('ambient', 128, 128, ctx => {
      const shade = ctx.createRadialGradient(64, 64, 2, 64, 64, 64)
      shade.addColorStop(0, '#140c08df')
      shade.addColorStop(0.62, '#160d0a89')
      shade.addColorStop(1, '#160d0a00')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 128, 128)
    }, true)
    mat.transparent = true
    mat.alphaTest = 0
    mat.depthWrite = false
    const shadow = plane(parent, w, d, pos, mat, rot)
    shadow.raycast = () => {}
    return shadow
  }
  // Furniture is built in station-local coordinates. Only the large solids need physics.
  function collider(parent, size, pos, surface) {
    const center = parent.localToWorld(new T.Vector3(...pos))
    const rotation = parent.getWorldQuaternion(new T.Quaternion())
    const body = world.createCollider(RAPIER.ColliderDesc.cuboid(...size.map(v => v / 2))
      .setTranslation(center.x, center.y, center.z).setRotation(rotation).setCollisionGroups(solidGroup))
    if (surface) body.userData = surface
    return body
  }
  function solid(parent, size, pos, mat, bevel = 0) {
    collider(parent, size, pos)
    return box(parent, size, pos, mat, bevel)
  }
  function register(root, id, name, description, type = 'prop', accessible = true) {
    const show = inspect && (() => inspect({ name, description }))
    root.name = 'basement.' + id
    return interactions.register(root, {
      id: root.name, name, description, type, puzzle: id.split('.')[0],
      prompt: 'Inspect ' + name, enabled: accessible, inspect: show, use: show,
    })
  }
  // Bake only decorative subtrees with no pivots, targets or dynamic materials.
  function batchProp(root) {
    const groups = new Map()
    root.updateWorldMatrix(true,true)
    const inverse = root.matrixWorld.clone().invert()
    root.traverse(part=>{
      if (!part.isMesh) return
      const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld))
      for (const attr of Object.keys(geo.attributes)) {
        if (!['position','normal','uv','uv1'].includes(attr)) geo.deleteAttribute(attr)
      }
      if (!groups.has(part.material)) groups.set(part.material,[])
      groups.get(part.material).push(geo)
    })
    root.clear()
    for (const [mat,parts] of groups) mesh(root,mergeGeometries(parts),mat,[0,0,0])
  }
  return { ...paints, world, batchProp, group, mesh, turned, screw, box, solid, cylinder, oval, ring, cord, plane, contact, label, collider, register }
}

// Combine only identical static siblings. Moving parts and interaction roots stay independent.
export function batchDetails(root, interactions) {
  const batches = new Map()
  root.traverse(part => {
    if (!part.isMesh || interactions.targets.has(part) || part.material.transparent || part.name) return
    const key = [part.parent.id, part.geometry.id, part.material.id, part.castShadow].join('/')
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(part)
  })
  for (const parts of batches.values()) {
    if (parts.length < 3) continue
    const first = parts[0]
    const batch = new T.InstancedMesh(first.geometry, first.material, parts.length)
    batch.castShadow = first.castShadow
    batch.receiveShadow = first.receiveShadow
    first.parent.add(batch)
    parts.forEach((part, i) => {
      part.updateMatrix()
      batch.setMatrixAt(i, part.matrix)
      part.removeFromParent()
    })
  }
}

import { Box3, Vector3, Raycaster, Vector2, Plane, MathUtils } from 'three'
import { EventManager } from '../core/EventManager.js'

const table = new Plane(new Vector3(0, 1, 0), -0.855)
const controls = {
  1: /^basement\.electrical\.fuse\./,
  3: /^basement\.music\.note\.fragment/,
  4: /^basement\.music\.radio\.tuningDial$/,
  5: /^basement\.toys\.block[1-4]$/,
  6: /^winder$/,
  7: /^wheel[123]$/,
  8: /^basement\.storage\.mirror$/,
  10: /^key-/,
}

export class PuzzleUI {
  events = new EventManager()
  ray = new Raycaster()
  entry = ''

  constructor(session) {
    this.session = session
    this.p = session.puzzles
    this.root = document.querySelector('#instrument')
    const listen = this.events.listen.bind(this.events)
    listen(document.querySelector('#slots'), 'click', e => {
      const id = e.target.closest('[data-item]')?.dataset.item
      if (id && session.game.menu.page === 'inventory') {
        this.p.equip(id)
        session.input.request()
      }
    })
    listen(this.root, 'pointerdown', e => this.down(e))
    listen(this.root, 'pointermove', e => this.move(e))
    listen(this.root, 'pointerup', e => this.up(e))
    for (const type of ['pointercancel', 'lostpointercapture']) listen(this.root, type, () => this.cancel())
    listen(window, 'blur', () => this.cancel())
    listen(document, 'visibilitychange', () => { if (document.hidden) this.cancel() })
    listen(document, 'keydown', e => {
      if (this.id !== 10 || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('[data-action]')) return
      if (/^\d$/.test(e.key) || ['Enter', 'Backspace', 'Delete'].includes(e.key)) {
        e.preventDefault()
        this.key(e.key)
      }
    })
    listen(this.root, 'wheel', e => {
      if (![7,8].includes(this.id) || !e.deltaY || e.ctrlKey) return
      const part = this.part(e)
      if (!part) return
      e.preventDefault()
      this.adjust(part, Math.sign(-e.deltaY))
    }, { passive: false })
  }

  open(id, root) {
    // Separate physical evidence can otherwise enter the frame on wide or tall screens.
    const worldView = this.session.world
    this.evidence = ({ 1: worldView.fuseOrder, 4: worldView.sheet, 5: worldView.root('toys.sequenceNote'),
      7: worldView.root('storage.countingNote') })[id]
    this.evidence?.layers.set(3)
    this.id = id
    this.rootObject = root
    const { world, game } = this.session
    const camera = this.camera = this.session.camera = this.session.camera.clone(false)
    const center = new Box3().setFromObject(root).getCenter(new Vector3())
    const pos = root.getWorldPosition(new Vector3())
    if (id === 3) center.copy(world.backing.getWorldPosition(new Vector3())).x -= 0.302
    if (id === 4) center.copy(pos).y += 0.22
    if (id === 5) { center.y += 0.36; center.x += 0.04 }
    if (id === 6) center.copy(pos).y += 0.165
    if (id === 8) center.copy(pos)
    const high = id === 3 || root === world.sheet || root === world.paper || root === world.root('center.sequenceNote')
    const elevation = high ? 1 : id === 5 ? 0.62 : id === 6 ? 0.48 : 0.04
    const direction = new Vector3(0, elevation, (pos.z > 0 && !high ? -1 : 1) * (high ? 0.17 : 1)).normalize()
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    const [width, height, depth] = ({
      1: [0.9,0.93,0.15], 3: [1.23,0.43,0], 4: [0.79,0.56,0.16],
      5: [1.21,0.63,0.14], 6: [0.59,0.56,0.19], 7: [0.26,0.29,0.05],
      8: [0.34,0.38,0.02], 10: [0.33,0.55,0.05],
    })[id] ?? [size.x*1.28, (high ? size.z : size.y)*1.3, 0.01]
    this.distance = Math.max(0.24, Math.max(height, width / camera.aspect) * 0.92 + depth)
    this.span = { width, height, depth }
    this.end = center.clone().addScaledVector(direction, this.distance)
    this.initialFov = camera.fov
    this.start = camera.position.clone()
    this.from = camera.quaternion.clone()
    camera.position.copy(this.end)
    camera.lookAt(center)
    this.rotation = camera.quaternion.clone()
    this.time = game.settings.values.reduced ? 1 : 0
    this.selected = null
    this.update(0)
  }

  aim(e) {
    const pointer = new Vector2(e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2)
    this.ray.setFromCamera(pointer, this.camera)
    return this.ray.ray
  }

  part(e) {
    if (!controls[this.id] || this.time < 1) return
    this.aim(e)
    const hit = this.ray.intersectObjects(this.session.scene.children, true).find(({object}) => {
      if (!object.isMesh) return false
      for (let node = object; node; node = node.parent) if (!node.visible) return false
      return true
    })
    for (let node = hit?.object; node; node = node.parent) {
      if (controls[this.id].test(node.name)) return node
    }
  }

  slot(part) {
    if (!part) return -1
    const s = this.p.state
    return this.id === 1 ? s.fuses.indexOf(part.name.split('.').pop()) : s.toys.indexOf(Number(part.name.slice(-1))-1)
  }

  down(e) {
    if (e.button !== 0 || !e.isPrimary || this.drag || this.p.solved(this.id)) return
    const part = this.part(e)
    if (!part) return
    const piece = this.session.world.scraps.indexOf(part)
    if (piece >= 0 && this.p.state.paper[piece].snapped) return
    const pivot = part.getWorldPosition(new Vector3()).project(this.camera)
    const x = (pivot.x+1)*innerWidth/2, y = (1-pivot.y)*innerHeight/2
    const origin = this.aim(e).intersectPlane(table, new Vector3())
    this.drag = { pointer:e.pointerId, x, y, lastX:e.clientX, lastY:e.clientY, part, piece,
      angle:Math.atan2(e.clientY-y, e.clientX-x), rest:0, origin, start:part.position.clone(), moved:false }
    this.root.focus({ preventScroll:true })
    this.root.setPointerCapture(e.pointerId)
  }

  adjust(part, delta) {
    if (this.id === 7) this.p.adjust(delta, +part.name.slice(-1)-1)
    if (this.id === 8) this.p.adjust(delta)
  }

  move(e) {
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    if (d.piece >= 0) {
      const point = this.aim(e).intersectPlane(table, new Vector3())
      if (!point || !d.origin) return
      const offset = point.sub(d.origin)
      d.moved ||= offset.length() > 0.009
      d.part.position.set(MathUtils.clamp(d.start.x + offset.x,-1.03,0.02), 0.019,
        MathUtils.clamp(d.start.z + offset.z,0.207,0.3))
    } else if (this.id === 4 || this.id === 6) {
      const angle = Math.atan2(e.clientY-d.y, e.clientX-d.x)
      const delta = Math.atan2(Math.sin(angle-d.angle), Math.cos(angle-d.angle))
      d.angle = angle
      // Ignore jumps across the spindle and jitter at the center.
      if (Math.hypot(e.clientX-d.x, e.clientY-d.y) < 6 || Math.abs(delta) > Math.PI/2) return
      if (this.id === 6) {
        const forward = Math.max(0, d.rest + delta)
        d.rest = Math.min(0, d.rest + delta)
        if (forward) this.p.wind(forward)
      }
      else {
        d.rest += delta * 22
        const step = Math.trunc(d.rest)
        if (step) { d.rest -= step; this.p.adjust(step) }
      }
    } else if (this.id === 8 || this.id === 7) {
      d.rest += this.id === 8 ? (e.clientX-d.lastX)/3 : (d.lastY-e.clientY)/18
      const step = Math.trunc(d.rest)
      if (step) { d.rest -= step; this.adjust(d.part, step) }
    }
    d.lastX = e.clientX
    d.lastY = e.clientY
  }

  up(e) {
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    const drop = d.part.position.x - this.session.world.backing.position.x
    this.cancel()
    if (d.piece >= 0) {
      if (!d.moved) this.p.paper(d.piece, 'rotate')
      else this.p.paper(d.piece, 'place', Math.round(drop / 0.16) + 1)
      if (this.p.solved(3)) this.open(0, this.session.world.sheet)
    } else if (this.id === 10 && this.part(e) === d.part) this.key(d.part.name.slice(4))
    else if (this.id === 1 || this.id === 5) {
      const first = this.slot(d.part), last = this.slot(this.part(e))
      if (first < 0 || last < 0) return
      if (first !== last) { this.p.swap(first,last); this.selected = null }
      else if (this.selected !== null) { this.p.swap(this.selected,last); this.selected = null }
      else this.selected = first
    }
  }

  key(key) {
    if (this.p.solved(10)) return
    const world = this.session.world
    if (key === 'ENTER' || key === 'Enter') {
      const message = this.p.submit(this.entry)
      this.entry = ''
      world.display(this.p.solved(10) ? 'ACCESS GRANTED' : this.p.state.floodTriggered ? 'FLOOD ALARM' : message === 'Enter four digits.' ? '––––' : message)
      return
    }
    if (key === 'CLEAR' || key === 'Delete') this.entry = ''
    else if (key === 'Backspace') this.entry = this.entry.slice(0,-1)
    else if (/^\d$/.test(key) && this.entry.length < 4) this.entry += key
    world.display(this.entry.padEnd(4,'–'))
  }

  cancel() {
    const d = this.drag
    this.drag = null
    if (d?.piece >= 0) d.part.position.copy(d.start)
    if (d && this.root.hasPointerCapture(d.pointer)) this.root.releasePointerCapture(d.pointer)
  }

  update(dt) {
    this.time = Math.min(1, this.time + dt*6)
    const t = this.time*this.time*(3-2*this.time)
    const { camera, span, session } = this
    if (this.id === 8) session.world.reflect(camera, t)
    const fov = MathUtils.radToDeg(2*Math.atan(Math.max(span.height,span.width/camera.aspect)/(2*(this.distance-span.depth))))
    camera.fov = MathUtils.lerp(this.initialFov, fov, t)
    camera.updateProjectionMatrix()
    camera.position.lerpVectors(this.start,this.end,t)
    camera.quaternion.slerpQuaternions(this.from,this.rotation,t)
    camera.updateMatrixWorld()
    this.p.advance(dt)
  }

  close() {
    this.cancel()
    this.entry = ''
    this.id = this.rootObject = null
    this.session.player.camera.aspect = this.camera.aspect
    this.session.player.camera.updateProjectionMatrix()
    this.session.camera = this.session.player.camera
    this.evidence?.layers.set(0)
    this.evidence = null
    this.session.world.sync()
    this.session.game.audio.staticLevel(0)
    this.camera = null
  }

  dispose() {
    this.cancel()
    this.session.game.audio.staticLevel(0)
    this.events.dispose()
  }
}

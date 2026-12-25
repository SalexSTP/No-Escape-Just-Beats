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
    this.gauge = document.querySelector('#valve-gauge')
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
      const index = this.rootObject?.userData.valve
      if (index !== undefined && e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat && this.time === 1 && !document.hidden) session.turnValve(index)
        return
      }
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

  open(mechanism, root) {
    // Read-only surfaces reuse the original camera framing without its controls.
    const id = mechanism || ({ 'basement.music.radio':4, 'basement.toys.musicBox':6,
      'basement.storage.mirror':8 })[root.name] || 0
    // Separate physical evidence can otherwise enter the frame on wide or tall screens.
    const worldView = this.session.world
    this.evidence = ({ 4: worldView.sheet, 5: worldView.root('toys.sequenceNote'),
      7: worldView.root('storage.countingNote') })[id]
    this.evidence?.layers.set(3)
    this.id = mechanism
    this.rootObject = root
    const { world, game } = this.session
    const camera = this.camera = this.session.camera = this.session.camera.clone(false)
    const center = new Box3().setFromObject(root).getCenter(new Vector3())
    const pos = root.getWorldPosition(new Vector3())
    if (id === 1) center.x += 0.245
    if (id === 3) center.copy(world.backing.getWorldPosition(new Vector3())).x -= 0.302
    if (id === 4) center.copy(pos).y += 0.22
    if (id === 5) { center.y += 0.36; center.x += 0.04 }
    if (id === 6) center.copy(pos).y += 0.165
    if (id === 8) center.copy(pos)
    const high = id === 3 || root === world.sheet || root === world.paper || root === world.root('center.sequenceNote')
    const elevation = id === 8 ? 0 : high ? 1 : id === 5 ? 0.62 : id === 6 ? 0.48 : 0.04
    const direction = new Vector3(0, elevation, (pos.z > 0 && !high ? -1 : 1) * (high ? 0.17 : 1)).normalize()
    if (root === world.root('storage.countingNote')) root.getWorldDirection(direction)
    const valve = root.userData.valve !== undefined
    if (valve) direction.set(1,0,0)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    const [width, height, depth] = ({
      1: [1.52,0.95,0.15], 3: [1.23,0.43,0], 4: [0.79,0.56,0.16],
      5: [1.21,0.63,0.14], 6: [0.59,0.56,0.19], 7: [0.26,0.29,0.05],
      8: [0.455,0.36,0.08], 10: [0.33,0.55,0.05],
    })[id] ?? [valve ? 0.38 : size.x*1.28, (high ? size.z : size.y)*1.3, 0.01]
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
    this.motion = null
    this.update(0)
  }

  aim(e) {
    const pointer = new Vector2(e.clientX/innerWidth*2-1, 1-e.clientY/innerHeight*2)
    this.ray.setFromCamera(pointer, this.camera)
    return this.ray.ray
  }

  part(e) {
    if (!controls[this.id] || this.p.solved(this.id) || this.time < 1) return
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
    if (!this.rootObject || this.motion?.swap || e.button !== 0 || !e.isPrimary || this.drag || this.p.solved(this.id)) return
    const part = this.part(e)
    if (!part) {
      if (this.selected !== null) this.select(null)
      return
    }
    const piece = this.session.world.scraps.indexOf(part)
    if (piece >= 0 && this.p.state.paper[piece].snapped) return
    const pivot = part.getWorldPosition(new Vector3()).project(this.camera)
    const x = (pivot.x+1)*innerWidth/2, y = (1-pivot.y)*innerHeight/2
    const origin = this.aim(e).intersectPlane(table, new Vector3())
    this.drag = { pointer:e.pointerId, x, y, downX:e.clientX, downY:e.clientY, lastX:e.clientX, lastY:e.clientY, part, piece,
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
      if (!d.moved && Math.hypot(e.clientX-d.downX,e.clientY-d.downY) >= 5) {
        d.moved = true
        this.session.sound?.cue('paper',0.28)
      }
      if (!d.moved) return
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
    if (d.piece >= 0) this.move(e)
    const drop = d.part.position.x - this.session.world.backing.position.x
    this.cancel()
    if (d.piece >= 0) {
      if (!d.moved && this.part(e) === d.part) this.p.paper(d.piece, 'rotate')
      else if (d.moved) this.p.paper(d.piece, 'place', Math.round(drop / 0.16) + 1)
      if (this.p.solved(3)) this.open(0, this.session.world.sheet)
    } else if (this.id === 10 && this.part(e) === d.part) this.key(d.part.name.slice(4))
    else if (this.id === 1 || this.id === 5) {
      const first = this.slot(d.part), last = this.slot(this.part(e))
      if (first < 0 || last < 0) return this.select(null)
      if (first !== last) this.place(first,last)
      else if (this.selected === null) this.select(first)
      else if (this.selected === last) this.select(null)
      else this.place(this.selected,last)
    }
  }

  // Animate in each socket's local frame. Both rows have parallel parent axes.
  rowPart(index) {
    const { fuses, toys } = this.p.state
    return this.session.world.root(this.id === 1
      ? 'electrical.fuse.' + fuses[index] : 'toys.block' + (toys[index]+1))
  }

  select(index) {
    const base = this.motion?.base ?? new Map()
    if (index !== null) {
      const part = this.rowPart(index)
      if (!base.has(part)) base.set(part,part.position.clone())
    }
    if (index !== null && index !== this.selected) this.session.sound?.cue(this.id === 1 ? 'fuse' : 'lift',0.32)
    this.selected = index
    const start = new Map([...base.keys()].map(part => [part,part.position.clone()]))
    this.motion = { base, start, time:0 }
    this.animateRow(0)
  }

  place(first,last) {
    this.select(first)
    const m = this.motion
    const other = this.rowPart(last)
    if (!m.base.has(other)) m.base.set(other,other.position.clone())
    m.start.set(other,other.position.clone())
    if (this.id === 5) this.session.sound?.cue('slide',0.26)
    m.swap = [first,last]
    this.animateRow(0)
  }

  animateRow(dt) {
    const m = this.motion
    if (!m) return
    const fuse = this.id === 1
    const selected = this.selected === null ? null : this.rowPart(this.selected)
    const reduced = this.session.game.settings.values.reduced
    m.time = reduced ? 1 : Math.min(1,m.time + dt / (m.swap ? 0.34 : 0.14))
    const t = MathUtils.smoothstep(m.time,0,1)
    for (const [part,base] of m.base) {
      const lifted = part === selected
      const end = base.clone()
      if (lifted) end.add(fuse ? new Vector3(0,0.032,0.079) : new Vector3(0,0.073,0))
      part.position.lerpVectors(m.start.get(part),end,t)
      if (m.swap) {
        const [from,to] = m.swap
        const direction = lifted ? 1 : part === this.rowPart(to) ? -1 : 0
        if (!direction) continue
        const travel = MathUtils.smoothstep(t,0.25,0.75)
        const arc = MathUtils.smoothstep(t,0,0.25) - MathUtils.smoothstep(t,0.75,1)
        part.position.lerpVectors(m.start.get(part),base,MathUtils.smoothstep(t,0,0.25))
        part.position.x += direction * (to-from) * (fuse ? 0.205 : 0.265) * travel
        // Clear all intervening pieces, including nonadjacent swaps.
        part.position[fuse ? 'z' : 'y'] += arc * (fuse ? (lifted ? 0.22 : 0.105) : (lifted ? 0.24 : 0.215))
        if (!fuse) part.position.z += direction * arc * 0.15
      }
    }
    this.session.room.key.shadow.needsUpdate = true
    if (m.time < 1) return
    if (m.swap) {
      this.resetRow()
      this.p.swap(...m.swap)
    } else if (!selected) this.motion = null
  }

  resetRow() {
    this.motion?.base.forEach((base,part) => part.position.copy(base))
    this.motion = this.selected = null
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
    if (key === 'CLEAR' || key === 'Delete') {
      this.entry = ''
      this.session.sound?.cue('clear',0.25)
    }
    else if (key === 'Backspace') this.entry = this.entry.slice(0,-1)
    else if (/^\d$/.test(key) && this.entry.length < 4) {
      this.entry += key
      this.session.sound?.cue('keypad_digit',0.3)
    }
    world.display(this.entry.padEnd(4,'–'))
  }

  cancel() {
    const d = this.drag
    this.drag = null
    if (d?.piece >= 0) d.part.position.copy(d.start)
    if (d && this.root.hasPointerCapture(d.pointer)) this.root.releasePointerCapture(d.pointer)
  }

  update(dt) {
    if (this.motion?.time < 1) this.animateRow(dt)
    this.time = Math.min(1, this.time + dt*6)
    const t = this.time*this.time*(3-2*this.time)
    const { camera, span, session } = this
    const fov = MathUtils.radToDeg(2*Math.atan(Math.max(span.height,span.width/camera.aspect)/(2*(this.distance-span.depth))))
    camera.fov = MathUtils.lerp(this.initialFov, fov, t)
    camera.updateProjectionMatrix()
    camera.position.lerpVectors(this.start,this.end,t)
    camera.quaternion.slerpQuaternions(this.from,this.rotation,t)
    camera.updateMatrixWorld()
    const zone = session.clock.valve(this.rootObject.userData.valve)
    this.gauge.hidden = !zone || this.time < 1
    if (zone) {
      const [target,marker] = this.gauge.children
      target.style.left = (zone.center-zone.width/2)*100+'%'
      target.style.width = zone.width*100+'%'
      marker.style.left = zone.cursor*100+'%'
    }
    this.p.advance(dt)
    // The last paper placement switches to the sheet while puzzle 3 is still open.
    const current = this.p.current
    if (!current || !this.p.solved(current)) return
    if (this.drag) this.cancel()
    // Only the explicit Back control or Escape may request mouse capture.
  }

  close() {
    this.gauge.hidden = true
    this.cancel()
    this.resetRow()
    this.entry = ''
    this.id = this.rootObject = null
    this.session.player.camera.aspect = this.camera.aspect
    this.session.player.camera.updateProjectionMatrix()
    this.session.camera = this.session.player.camera
    this.evidence?.layers.set(0)
    this.evidence = null
    this.session.world.sync()
    this.camera = null
  }

  dispose() {
    this.cancel()
    this.events.dispose()
  }
}

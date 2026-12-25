import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { blocks, colors, frequency, glyphs, items, sequenceText } from '../../puzzles/Generation.js'
import { flat } from './BuildKit.js'

// Update an existing, uniquely owned canvas texture without allocating a new one per tick.
function print(mesh, text, bg = '#171912', fg = '#fdd687') {
  const map = mesh.material.map
  if (!map || mesh.userData.print === text) return
  mesh.userData.print = text
  const { width, height } = map.image
  const ctx = map.image.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  const lines = text.split('\n')
  ctx.font = 'bold ' + Math.floor(height * 0.67 / lines.length) + 'px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fg
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height * (i + 0.52) / lines.length, width * 0.92))
  map.needsUpdate = true
}

export class PuzzleWorld {
  motion = new Map()
  turns = new Map()

  constructor(session, savedDoor) {
    this.session = session
    const { interactions, room, scene, puzzles } = session
    const { kit, door } = room
    this.targets = new Map([...interactions.targets.values()].map(target => [target.id.slice(9), target]))
    const root = id => this.targets.get(id).root
    this.root = root
    const config = puzzles.state.config
    const tray = root('electrical.tray')
    this.paper = kit.box(tray,[0.195,0.003,0.138],[0,0.012,0],kit.material('paper',0xf3ebcd).clone())
    this.ink = kit.label(this.paper,0.16,0.065,[0,0.002,0],glyphs[0]+' '+config.digits[0],'#00000000','#ebe2ff',flat)
    this.ink.material.transparent = true
    this.ink.material.emissiveMap = this.ink.material.map
    this.ink.material.emissive.setHex(0xb388ff)
    this.light = new T.SpotLight(0x923aff,0,3.8,0.29,0.55)
    scene.add(this.light,this.light.target)
    this.key = root('toys.windingKey')
    this.key.scale.setScalar(1.34)
    this.key.name = items.key.id
    // The opening inside the bow is part of the key's selectable silhouette.
    const bow = kit.mesh(this.key, new T.CircleGeometry(0.041, 24),
      new T.MeshBasicMaterial({ visible:false, side:T.DoubleSide }), [0,0,0], flat)
    bow.castShadow = false
    const sheet = root('electrical.diagram')
    const swatches = { red:0xe83222, blue:0x256dda, yellow:0xffcb16 }
    this.fuseOrder = config.fuses.map((color,i) => {
      const strip = kit.group(sheet,[(i-1)*0.085,-0.151,0.004])
      kit.box(strip,[0.071,0.054,0.001],[0,0,0],kit.iron)
      const paint = kit.box(strip,[0.063,0.046,0.001],[0,0,0.001],kit.material('paper',swatches[color]))
      paint.name = 'diagram.' + color
      return paint
    })
    this.emitter = scene.getObjectByName('uvLens')
    this.emitter.getWorldPosition(this.light.position)
    this.paper.getWorldPosition(this.light.target.position)
    this.light.angle = 0.34
    print(root('toys.sequenceNote'), 'TOY SHELF\nLEFT TO RIGHT\n' + config.toys.map(i => blocks[i]).join(' '), '#f9e589', '#342a20')
    this.fm = root('music.radio').getObjectByName('fmScale').children.find(obj => obj.geometry.type === 'PlaneGeometry')
    this.scraps = [1,2,3].map(i => root('music.note.fragment' + i))
    const piece = this.scraps[0]
    this.backing = kit.box(piece.parent,[0.49,0.002,0.178],[-0.226,0.002,0.266],kit.material('paper',0xb69b77))
    this.sheet = kit.label(piece.parent, 0.48, 0.168, [-0.226, 0.006, 0.266],
      'My music deserves its own station.\n' + frequency(config.fm) + ' FM.', '#ffe9bf', '#362518', flat)
    this.sheet.name = 'assembled'
    this.sheet.visible = false
    const order = root('center.sequenceNote')
    this.orderText = kit.label(order, 0.171, 0.067, [0, 0.002, 0], sequenceText(config), '#ffefbf', '#251714', flat)
    const reversed = root('storage.reversedClue')
    const writing = kit.label(reversed,0.168,0.07,[0,0,-0.0012],
      glyphs[3]+' '+config.digits[3],'#ecd5a2','#231910',[0,Math.PI,0])
    writing.scale.x = -1
    this.leaves = room.wardrobe.leaves.map(leaf => leaf.hinge)
    this.winder = root('toys.musicBox').getObjectByName('winder')
    this.insertedKey = kit.group(this.winder)
    kit.cylinder(this.insertedKey, 0.008, 0.063, [0, 0, 0.045], kit.brass, [Math.PI / 2, 0, 0])
    kit.ring(this.insertedKey, 0.034, 0.007, [0, 0, 0.108], kit.brass, [Math.PI / 2, 0, 0])
    this.star = kit.label(root('toys.musicBox'),0.26,0.15,[0,0.239,0],glyphs[2]+' '+config.digits[2],'#482c1c','#ffda90',flat)
    const scale = this.fm.parent
    this.needle = kit.box(scale,[0.002,0.023,0.002],[0,-0.014,0.012],kit.red)
    this.scope = root('music.radio').getObjectByName('waveform')
    this.scope.material.emissiveMap = this.scope.material.map
    this.scope.material.emissive.setHex(0x99cc99)
    const mirror = root('storage.mirror')
    const frame = mirror.getObjectByName('mirrorFrame')
    this.reflection = new Reflector(new T.PlaneGeometry(0.325,0.178), {
      color:0xb6bdc2, textureWidth:768, textureHeight:768, multisample:0,
    })
    frame.add(this.reflection)
    // Project the centered inspection ray onto the rail once at build time.
    // The paper stays here, independent of both current angle and solved state.
    const pivot = mirror.parent.position.clone().add(mirror.position)
    const normal = new T.Vector3(0,0,1).applyQuaternion(frame.quaternion)
      .applyAxisAngle(new T.Vector3(0,1,0),T.MathUtils.degToRad(config.mirror))
    const reflected = new T.Vector3(0,0,-1).reflect(normal)
    reversed.position.copy(pivot.addScaledVector(reflected,(reversed.position.z-pivot.z)/reflected.z))
    this.bind()
    this.sync(true)
    if (savedDoor && !door.locked) door.restore(savedDoor)
    scene.updateMatrixWorld(true)
  }

  display(value) {
    if (value === 'FLOOD ALARM') print(this.root('exit.display'), value, '#520e08', '#ffb290')
    else print(this.root('exit.display'), value)
  }

  bind() {
    const { session, targets } = this
    const { puzzles, room } = session
    const link = (id, prompt, action, puzzle) => {
      const t = targets.get(id)
      t.enabled = true
      t.prompt = prompt
      t.use = action
      t.puzzle = puzzle
    }
    // These are animation anchors, never world actions. Keep the references for pose updates.
    for (const id of ['storage.cabinet','toys.hiddenCompartment','storage.reversedClue']) {
      session.interactions.targets.delete(this.root(id))
    }
    for (const target of targets.values()) target.enabled = false
    const device = (id, number, anchor = id, prompt = targets.get(id).name) =>
      link(id, prompt, () => session.openDevice(number, this.root(anchor)), number)
    this.valves = [0,1].map(i=>{
      const id = 'water.valve'+i
      device(id,0)
      return targets.get(id)
    })
    const note = id => device(id, 0)
    for (const id of ['electrical.diagram','toys.sequenceNote','storage.countingNote','center.sequenceNote']) note(id)
    device('electrical.panel',1)
    for (const color of colors) device('electrical.fuse.'+color,1,'electrical.panel','Fuse')
    for (let i=1;i<=3;i++) device('music.note.fragment'+i,3)
    const assembled = session.interactions.register(this.sheet,{ id:'basement.music.assembled',name:'Paper',use:()=>session.openDevice(0,this.sheet) })
    assembled.prompt = 'Paper'
    device('music.radio',4)
    device('music.radio.tuningDial',4,'music.radio','Tuning knob')
    for (let i=1;i<=4;i++) device('toys.block'+i,5,'toys.blockSlots','Block')
    device('toys.blockSlots',5)
    device('storage.padlock',7)
    device('storage.mirror',8)
    device('toys.musicBox',6,'toys.musicBox','Music box')
    const socket = session.interactions.register(this.winder,{id:'basement.toys.socket',name:'Winding socket',use:()=>{
      if (!puzzles.state.inserted) puzzles.consume('key','inserted')
      else session.openDevice(6,this.root('toys.musicBox'))
    }})
    socket.prompt = 'Winding socket'
    socket.puzzle = 6
    targets.set('toys.socket',socket)
    for (const [id,item] of [['toys.blankPaper','paper'],['toys.windingKey','key']]) {
      link(id,items[item].name,()=>puzzles.collect(item))
    }
    link('electrical.switch','Switch',()=>{ puzzles.toggle(); session.sound?.cue('switch',0.32) })
    link('electrical.tray','Inspection plate',()=>{
      if(puzzles.state.placed) session.openDevice(0,this.paper)
      else puzzles.consume('paper','placed')
    })
    targets.get('center.rug').accessible = hit => !puzzles.solved(9) && hit.point.x > 0.94 && hit.point.z > 0.64
    link('center.rug','Rug corner',()=>{
      if (!puzzles.open(9)) return
      puzzles.lift()
      puzzles.close()
    },9)
    for(const id of ['exit.keypad','exit.display','exit.statusLights']) device(id,10,'exit.keypad','Keypad')
    link('exit.door','Locked door',()=>{if(!room.door.locked){room.door.open();session.save()}})
  }

  // Load settled poses instantly. During play, the existing loop animates changes.
  sync(instant = false) {
    const { session, root, targets } = this
    const { room, puzzles: p, scene } = session
    const s = p.state
    const powered = p.solved(1)
    this.valves.forEach((v,i)=>{
      v.enabled = Boolean(session.clock.valve(i))
      v.angle = -(session.clock.recovery?.hits[i] ?? 0)*Math.PI/4
      if (instant) v.root.rotation.z = v.lastTurn = v.angle
    })
    // Disabled roots still occlude objects behind them. Only the clue surfaces
    // get independent read-only hits once their parent mechanism is retired.
    for (const target of targets.values()) {
      if ([4,10].includes(target.puzzle)) target.enabled = powered && !p.solved(target.puzzle)
      else if (target.puzzle && p.solved(target.puzzle)) target.enabled = false
    }
    const reading = (id, surface, name, anchor) => {
      if (!p.solved(id) || session.interactions.targets.has(surface)) return
      session.interactions.register(surface, {
        id:'basement.' + anchor + '.clue', name, prompt:name,
        use:()=>session.openDevice(0,root(anchor)),
      })
    }
    reading(4,this.fm,'Display','music.radio')
    reading(6,this.star,'Inscription','toys.musicBox')
    reading(8,this.reflection,'Reflection','storage.mirror')
    // Continuous adjustments only touch the active device and its shadow.
    if (instant || p.current === 4) {
      print(this.fm, frequency(s.radio) + (p.solved(4) ? ' FM   '+glyphs[1]+' '+s.config.digits[1] : ' MHz'))
      root('music.radio.tuningDial').rotation.z = (950 - s.radio) / 22
      this.needle.position.x = -0.126 + 0.252 * (s.radio-875)/205
      if (!instant) return
    }
    if (!instant && p.current === 6 && !p.solved(6)) {
      this.winder.rotation.z = -s.wound * Math.PI * 6
      return
    }
    if (instant || p.current === 7) {
      s.wheels.forEach((n, i) => scene.getObjectByName('wheel' + (i + 1)).rotation.x = -n * Math.PI / 5)
      root('storage.padlock').visible = !p.solved(7)
      scene.getObjectByName('hasp').visible = !p.solved(7)
    }
    if (instant || p.current === 8) {
      root('storage.mirror').rotation.y = s.mirror * Math.PI / 180
      room.key.shadow.needsUpdate = true
    }
    if (!instant && p.current === 8) return

    for (const [i, color] of s.fuses.entries()) {
      const fuse = root('electrical.fuse.' + color)
      const socket = root('electrical.panel').getObjectByName('socket.' + colors[i])
      if (fuse.parent !== socket) socket.add(fuse)
    }
    room.setPower(powered)
    targets.get('electrical.switch').enabled = powered
    this.fm.visible = this.scope.visible = this.needle.visible = powered
    for (const name of ['meterL','meterR']) scene.getObjectByName(name).visible = powered
    if (p.solved(1)) scene.getObjectByName('powerLED').material.color.setHex(0x62ff91)
    this.light.intensity = s.power ? 1.65 : 0
    this.emitter.material.emissive.setHex(s.power ? 0x983aff : 0)
    this.rockerTarget = s.power ? -0.17 : 0.17
    if (instant) root('electrical.switch').rotation.x = this.rockerTarget
    root('toys.blankPaper').visible = !p.has('paper') && !s.placed
    this.paper.visible = s.placed
    this.star.visible = p.solved(6)
    this.ink.visible = s.placed && s.power
    this.paper.material.color.setHex(this.ink.visible ? 0x61438d : 0xf3ebcd)
    scene.getObjectByName('alarmLens').material.emissive.setHex(s.floodTriggered ? 0xff1605 : 0)
    if (!p.solved(10)) this.display(!powered ? '' : s.floodTriggered ? 'FLOOD ALARM' : 'LOCKED')
    for (const part of s.paper) {
      const paper = root('music.note.fragment' + (part.id + 1))
      paper.visible = !p.solved(3)
      const angle = -part.rotation * Math.PI / 2
      if (instant || part.snapped || p.current !== 3 || session.game?.settings.values.reduced) {
        this.turns.delete(paper)
        paper.rotation.z = angle
      } else if (paper.userData.rotation !== part.rotation) {
        // Accumulate clockwise travel across the 270° → 0° boundary and rapid taps.
        const end = (this.turns.get(paper)?.end ?? paper.rotation.z) - Math.PI / 2
        this.turns.set(paper,{ start:paper.rotation.z, end, angle, elapsed:0 })
      }
      paper.userData.rotation = part.rotation
      paper.position.set(part.snapped ? -0.386 + part.id * 0.16 + paper.userData.seamOffset : -0.967 + part.slot * 0.194,
        0.005, part.snapped ? 0.266 : 0.279)
    }
    this.sheet.visible = p.solved(3)
    s.toys.forEach((i, index) => {
      const block = root('toys.block' + (i + 1))
      block.position.x = -0.858 + index * 0.265
      scene.getObjectByName('blockShadow' + i).visible = !p.solved(5)
      if (p.solved(5)) {
        block.position.set(-0.808 + index * 0.265, 0.621, 0.106)
        block.rotation.y = 0
      }
    })

    room.door.locked = !p.solved(10)
    for (let i = 0; i < 3; i++) {
      const lens = scene.getObjectByName('status' + (i - 1)).material
      lens.emissive.setHex(!room.door.locked ? 0x62ff91 : i < s.attempts ? 0xff2416 : 0)
    }
    if (!room.door.locked) {
      print(root('exit.display'), 'ACCESS GRANTED', '#122412', '#80ff87')
      room.door.target.prompt = room.door.angle ? 'Close door' : 'Open door'
    }
    if (instant) {
      for (const id of [5, 6, 7, 9, 10]) {
        this.motion.set(id, Number(p.solved(id)))
        this.pose(id, this.motion.get(id))
      }
    } else if (p.has('key') || s.inserted) this.pose(5, 1)
    this.insertedKey.visible = s.inserted
    this.winder.rotation.z = -s.wound * Math.PI * 6
    scene.updateMatrixWorld()
    room.key.shadow.needsUpdate = true
  }

  // A run saved while a leaf waited for the player resumes with it shut, and
  // the regular animation reopens it once the space is clear.
  settle(position, height) {
    if (this.motion.get(7) !== 1) return
    const { leaves, turn } = this.session.room.wardrobe
    const body = this.session.player.physics.probe(position, height)
    if (!leaves.some(leaf => leaf.blocked(leaf.hinge.rotation.y,[body]))) return
    this.motion.set(7,0)
    turn(0)
    this.reflection.visible = this.targets.get('storage.mirror').enabled = false
  }

  pose(id, t) {
    const { root, targets, session } = this
    if (id === 5) {
      if (!session.room.keyCabinet.openTo(t, session.player.physics.collider)) return false
      this.key.visible = t > 0 && !session.puzzles.has('key') && !session.puzzles.state.inserted
      root('toys.hiddenCompartment').getObjectByName('keyShadow').visible = this.key.visible
      targets.get('toys.windingKey').enabled = t === 1 && this.key.visible
    }
    if (id === 6) root('toys.musicBox').getObjectByName('lid').rotation.x = -t * 1.35
    if (id === 7) {
      // Both leaves wait ajar for anyone standing in their swing.
      if (!session.room.wardrobe.turn(t, [session.player.physics.collider])) return false
      this.reflection.visible = t === 1
      targets.get('storage.mirror').enabled = t === 1 && !session.puzzles.solved(8)
    }
    if (id === 9) {
      this.orderText.visible = t === 1
      session.room.liftCorner(0.078 + t * 0.259)
      root('center.sequenceNote').position.x = 1.107 + t * 0.205
      targets.get('center.sequenceNote').enabled = t === 1
    }
    if (id === 10) root('exit.door').getObjectByName('bolt').position.x = -0.472 + 0.164 * t
  }

  update(dt) {
    const { session } = this
    const { puzzles, room } = session
    for (const v of this.valves) {
      const current = v.root.rotation.z
      if (current === v.angle) continue
      v.root.rotation.z = session.game?.settings.values.reduced ? v.angle : Math.max(v.angle,current-dt*5)
      if (current === v.root.rotation.z) continue
      if (v.lastTurn !== v.angle) {
        v.lastTurn = v.angle
        session.sound?.valve(v.root,false)
      }
      if (v.root.rotation.z === -Math.PI/2) session.sound?.valve(v.root,true)
      room.key.shadow.needsUpdate = true
    }
    for (const [paper,turn] of this.turns) {
      turn.elapsed += dt
      const t = T.MathUtils.smoothstep(turn.elapsed,0,0.15)
      paper.rotation.z = T.MathUtils.lerp(turn.start,turn.end,t)
      if (t === 1) {
        paper.rotation.z = turn.angle
        this.turns.delete(paper)
      }
    }
    const rocker = this.root('electrical.switch')
    const gap = this.rockerTarget - rocker.rotation.x
    if (gap) {
      rocker.rotation.x += session.game.settings.values.reduced ? gap : T.MathUtils.clamp(gap,-dt*3.6,dt*3.6)
      room.key.shadow.needsUpdate = true
    }
    for (const [id, value] of this.motion) {
      if (value === 1 || !puzzles.solved(id)) continue
      const t = session.game.settings.values.reduced ? 1 : Math.min(1, value + dt * 1.85)
      if (this.pose(id, t) === false) continue
      if (value !== t) session.sound?.pose(id,value,t)
      this.motion.set(id, t)
      session.scene.updateMatrixWorld()
      room.key.shadow.needsUpdate = true
    }
    if (puzzles.current === 4 && this.scope.material.map) {
      this.waveTime = (this.waveTime || 0) + dt
      if (this.waveTime >= 0.075) {
        this.waveTime = 0
        const map = this.scope.material.map
        const {width,height} = map.image, ctx = map.image.getContext('2d')
        const signal = 1 / (1 + Math.abs(puzzles.state.radio - puzzles.state.config.fm) * 0.3)
        ctx.fillStyle='#18261c';ctx.fillRect(0,0,width,height)
        ctx.strokeStyle='#c1e19a';ctx.lineWidth=2;ctx.beginPath()
        for(let x=0;x<width;x+=3){
          const noise = session.game.settings.values.reduced ? Math.sin(x*63) : Math.random()*2-1
          ctx.lineTo(x,height*(0.5+0.36*(signal*Math.sin(x/15)+(1-signal)*noise)))
        }
        ctx.stroke();map.needsUpdate=true
      }
    }
  }
}

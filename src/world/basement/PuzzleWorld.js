import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { blocks, colors, frequency, glyphs, items } from '../../puzzles/Generation.js'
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

  constructor(session, savedDoor) {
    this.session = session
    const { interactions, room, scene, puzzles } = session
    const { kit, door } = room
    this.targets = new Map([...interactions.targets.values()].map(target => [target.id.slice(9), target]))
    const root = id => this.targets.get(id).root
    this.root = root
    const config = puzzles.state.config
    const tray = root('electrical.tray')
    this.paper = kit.box(tray,[0.195,0.003,0.138],[0,0.012,0],kit.material('paper',0xf3ebcd))
    this.ink = kit.label(this.paper,0.16,0.065,[0,0.002,0],glyphs[0]+' '+config.digits[0],'#00000000','#ebe2ff',flat)
    this.ink.material.transparent = true
    this.ink.material.emissiveMap = this.ink.material.map
    this.ink.material.emissive.setHex(0xb388ff)
    this.light = new T.SpotLight(0x923aff,0,3.8,0.29,0.55)
    scene.add(this.light,this.light.target)
    this.key = root('toys.windingKey')
    this.key.position.set(0, 0.034, -0.035)
    this.key.rotation.x = Math.PI / 3
    this.key.scale.setScalar(1.34)
    this.key.name = items.key.id
    // The opening inside the bow is part of the key's selectable silhouette.
    const bow = kit.mesh(this.key, new T.CircleGeometry(0.041, 24),
      new T.MeshBasicMaterial({ visible:false, side:T.DoubleSide }), [0,0,0], flat)
    bow.castShadow = false
    const sheet = root('electrical.diagram')
    this.fuseOrder = kit.label(sheet, 0.292, 0.053, [0, -0.153, 0.009], config.fuses.join('   ').toUpperCase())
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
    this.orderText = kit.label(order, 0.171, 0.067, [0, 0.002, 0], config.order.map(i => glyphs[i]).join(' '), '#ffefbf', '#251714', flat)
    const reversed = root('storage.reversedClue')
    const writing = kit.label(reversed, 0.281, 0.106, [0, 0, 0.003], 'MEET MY EYE', '#f0d4a0')
    writing.scale.x = -1
    const cabinet = root('storage.cabinet')
    this.leaves = ['leftLeaf','rightLeaf'].map(name => cabinet.getObjectByName(name))
    this.winder = root('toys.musicBox').getObjectByName('winder')
    this.insertedKey = kit.group(this.winder)
    kit.cylinder(this.insertedKey, 0.008, 0.063, [0, 0, 0.045], kit.brass, [Math.PI / 2, 0, 0])
    kit.ring(this.insertedKey, 0.034, 0.007, [0, 0, 0.108], kit.brass, [Math.PI / 2, 0, 0])
    this.star = kit.label(root('toys.musicBox'),0.26,0.15,[0,0.239,0],glyphs[2]+' '+config.digits[2],'#482c1c','#ffda90',flat)
    const scale = this.fm.parent
    this.needle = kit.box(scale,[0.002,0.023,0.002],[0,-0.014,0.012],kit.red)
    this.scope = kit.label(scale,0.125,0.048,[ -0.084,-0.121,0.049],'~','#18261c','#aecf9f')
    this.scope.material.emissiveMap = this.scope.material.map
    this.scope.material.emissive.setHex(0x99cc99)
    const mirror = root('storage.mirror')
    this.eye = kit.label(mirror,0.18,0.075,[0,0,0.011],glyphs[3]+' '+config.digits[3],'#e1d4ae','#302e36')
    this.reflection = new Reflector(new T.CircleGeometry(0.128,64), {
      color:0xb6bdc2, textureWidth:512, textureHeight:512, multisample:0,
    })
    this.reflection.position.z = 0.009
    this.reflection.visible = false
    mirror.add(this.reflection)
    // The inside of the cabinet lip is visible only to the reflection camera.
    // Specular reflection doubles the angle of the swivel.
    const angle = config.mirror * Math.PI / 90
    const mount = kit.group(mirror.parent, mirror.position.toArray(),[0,angle,0])
    this.reflectedCard = kit.label(mount,0.196,0.092,[0,0,0.21],glyphs[3]+' '+config.digits[3],
      '#e1d4ae','#302e36',[0,Math.PI,0])
    this.reflectedCard.scale.x = -1
    this.reflectedCard.layers.set(2)
    this.bind()
    this.sync(true)
    if (savedDoor && !door.locked) door.restore(savedDoor)
    scene.updateMatrixWorld(true)
  }

  reflect(camera, progress) {
    this.reflection.visible = progress === 1
    this.reflection.getReflectionCamera(camera).layers.enable(2)
    this.eye.visible = false
  }

  display(value) {
    if (value === 'FLOOD ALARM') print(this.root('exit.display'), value, '#520e08', '#ffb290')
    else print(this.root('exit.display'), value)
  }

  bind() {
    const { session, targets } = this
    const { puzzles, room } = session
    const link = (id, prompt, action) => {
      const t = targets.get(id)
      t.enabled = true
      t.prompt = prompt
      t.use = action
    }
    // These are animation anchors, never world actions. Keep the references for pose updates.
    for (const id of ['storage.cabinet','toys.hiddenCompartment','storage.reversedClue']) {
      session.interactions.targets.delete(this.root(id))
    }
    for (const target of targets.values()) target.enabled = false
    const device = (id, number) => link(id, targets.get(id).name, () => session.openDevice(number, this.root(id)))
    const note = id => device(id, 0)
    for (const id of ['electrical.diagram','toys.sequenceNote','storage.countingNote','center.sequenceNote']) note(id)
    device('electrical.panel',1)
    for (const color of colors) link('electrical.fuse.'+color,'Fuse',()=>session.openDevice(1,this.root('electrical.panel')))
    for (let i=1;i<=3;i++) device('music.note.fragment'+i,3)
    const assembled = session.interactions.register(this.sheet,{ id:'basement.music.assembled',name:'Paper',use:()=>session.openDevice(0,this.sheet) })
    assembled.prompt = 'Paper'
    device('music.radio',4)
    link('music.radio.tuningDial','Tuning knob',()=>session.openDevice(4,this.root('music.radio')))
    for (let i=1;i<=4;i++) link('toys.block'+i,'Block',()=>session.openDevice(5,this.root('toys.blockSlots')))
    device('toys.blockSlots',5)
    device('storage.padlock',7)
    device('storage.mirror',8)
    link('toys.musicBox','Music box',()=>session.openDevice(6,this.root('toys.musicBox')))
    const socket = session.interactions.register(this.winder,{id:'basement.toys.socket',name:'Winding socket',use:()=>{
      if (!puzzles.state.inserted) puzzles.consume('key','inserted')
      else session.openDevice(6,this.root('toys.musicBox'))
    }})
    socket.prompt = 'Winding socket'
    for (const [id,item] of [['electrical.batteries','batteries'],['toys.blankPaper','paper'],['electrical.uvLamp','lamp'],['toys.windingKey','key']]) {
      link(id,items[item].name,()=>puzzles.collect(item))
    }
    link('electrical.cap','Battery compartment',()=>{
      if (puzzles.state.installed) puzzles.collect('lamp')
      else puzzles.consume('batteries','installed')
    })
    link('electrical.dock','Lamp holder',()=>puzzles.consume('lamp'))
    link('electrical.switch','Switch',()=>{if(puzzles.has('lamp') || !puzzles.toggle()) session.game.audio.cue('tick')})
    link('electrical.tray','Inspection plate',()=>{
      if(puzzles.state.placed) session.openDevice(0,this.paper)
      else puzzles.consume('paper','placed')
    })
    targets.get('center.rug').accessible = hit => !puzzles.solved(9) && hit.point.x > 0.94 && hit.point.z > 0.64
    link('center.rug','Rug corner',()=>{
      puzzles.open(9)
      puzzles.lift()
      puzzles.close()
    })
    for(const id of ['exit.keypad','exit.display','exit.statusLights']) link(id,'Keypad',()=>session.openDevice(10,this.root('exit.keypad')))
    link('exit.door','Locked door',()=>{if(!room.door.locked){room.door.open();session.save()}})
  }

  // Load settled poses instantly. During play, the existing loop animates changes.
  sync(instant = false) {
    const { session, root, targets } = this
    const { room, puzzles: p, scene } = session
    const s = p.state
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
    this.reflection.visible = false
    this.reflectedCard.visible = p.solved(8)
    this.eye.visible = p.solved(8)
    if (!instant && p.current === 8) return

    for (const [i, color] of s.fuses.entries()) {
      const fuse = root('electrical.fuse.' + color)
      const socket = root('electrical.panel').getObjectByName('socket.' + colors[i])
      if (fuse.parent !== socket) socket.add(fuse)
    }
    if (p.solved(1)) scene.getObjectByName('powerLED').material.color.setHex(0x62ff91)
    root('electrical.uvLamp').visible = !p.has('lamp')
    root('electrical.cap').children[0].visible = !s.installed
    root('electrical.switch').rotation.x = s.power && !p.has('lamp') ? 0.31 : -0.31
    root('electrical.batteries').visible = !p.has('batteries') && !s.installed
    targets.get('electrical.cap').prompt = s.installed ? 'UV Flashlight' : 'Battery compartment'
    root('toys.blankPaper').visible = !p.has('paper') && !s.placed
    this.paper.visible = s.placed
    this.star.visible = p.solved(6)
    this.ink.visible = s.placed && s.power && !p.has('lamp')
    scene.getObjectByName('alarmLens').material.emissive.setHex(s.floodTriggered ? 0xff1605 : 0)
    if (!p.solved(10)) this.display(s.floodTriggered ? 'FLOOD ALARM' : 'LOCKED')
    for (const part of s.paper) {
      const paper = root('music.note.fragment' + (part.id + 1))
      paper.visible = !p.solved(3)
      paper.rotation.z = part.rotation * Math.PI / 2
      paper.position.set(part.snapped ? -0.386 + part.id * 0.16 : -0.967 + part.slot * 0.194,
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
    if (!room.door.locked) {
      print(root('exit.display'), 'ACCESS GRANTED', '#122412', '#80ff87')
      const led = scene.getObjectByName('status-1')
      led.material.color.setHex(0x62ff91)
      led.position.x = 0.07
      scene.getObjectByName('status1').position.x = -0.07
      room.door.target.prompt = room.door.angle ? 'Close door' : 'Open door'
    }
    if (instant) {
      for (const id of [5, 6, 7, 9, 10]) {
        this.motion.set(id, Number(p.solved(id)))
        this.pose(id, this.motion.get(id))
      }
    } else if (p.has('key')) this.pose(5, 1)
    this.insertedKey.visible = s.inserted
    this.winder.rotation.z = -s.wound * Math.PI * 6
    scene.updateMatrixWorld()
    room.key.shadow.needsUpdate = true
  }

  pose(id, t) {
    const { root, targets, session } = this
    if (id === 5) {
      root('toys.hiddenCompartment').position.z = 0.22 + 0.17 * t
      this.key.position.z = -0.035 + t * 0.145
      this.key.visible = t === 1 && !session.puzzles.has('key') && !session.puzzles.state.inserted
      targets.get('toys.windingKey').enabled = this.key.visible
    }
    if (id === 6) root('toys.musicBox').getObjectByName('lid').rotation.x = -t * 1.35
    if (id === 7) {
      // Pocket hinges retract the leaves so the player can stand close to the lock.
      const note = root('storage.countingNote')
      if (t > 0 && note.parent !== root('storage.cabinet')) {
        root('storage.cabinet').attach(note)
        note.position.set(-0.55,1.97,0.42)
      }
      this.leaves.forEach((leaf, i) => {
        leaf.rotation.y = (i ? 1 : -1) * 1.46 * t
        leaf.scale.x = 1 - 0.93 * t
      })
      targets.get('storage.mirror').enabled = t === 1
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
    const { player, puzzles, room } = session
    for (const [id, value] of this.motion) {
      if (value === 1 || !puzzles.solved(id)) continue
      const t = session.game.settings.values.reduced ? 1 : Math.min(1, value + dt * 1.85)
      this.motion.set(id, t)
      this.pose(id, t)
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
        session.game.audio.staticLevel(1 - signal)
        ctx.fillStyle='#18261c';ctx.fillRect(0,0,width,height)
        ctx.strokeStyle='#c1e19a';ctx.lineWidth=2;ctx.beginPath()
        for(let x=0;x<width;x+=3){
          const noise = session.game.settings.values.reduced ? Math.sin(x*63) : Math.random()*2-1
          ctx.lineTo(x,height*(0.5+0.36*(signal*Math.sin(x/15)+(1-signal)*noise)))
        }
        ctx.stroke();map.needsUpdate=true
      }
    }
    const portable = puzzles.has('lamp')
    const held = session.held?.model
    const active = puzzles.state.power && (!portable || held?.visible && puzzles.state.equipped === items.lamp.id)
    if (active && portable) {
      held.getObjectByName('uvLens').getWorldPosition(this.light.position).applyMatrix4(player.camera.matrixWorld)
      this.light.target.position.set(0,0,-2).applyMatrix4(player.camera.matrixWorld)
    } else if (active) {
      this.root('electrical.uvLamp').getObjectByName('uvLens').getWorldPosition(this.light.position)
      this.paper.getWorldPosition(this.light.target.position)
    }
    this.light.intensity = active ? (portable ? 6 : 0.68) : 0
    const emitter = this.root('electrical.uvLamp').getObjectByName('uvLens')
    emitter.material.emissive.setHex(active ? 0x7f32ff : 0)
  }
}

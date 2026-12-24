import test from 'node:test'
import assert from 'node:assert/strict'
import { AudioManager } from '../src/core/AudioManager.js'
import { EventManager } from '../src/core/EventManager.js'
import { BasementAudio } from '../src/world/basement/BasementAudio.js'
import { PuzzleManager } from '../src/puzzles/PuzzleManager.js'
import { PuzzleUI } from '../src/ui/PuzzleUI.js'
import { initialState,accessCode } from '../src/puzzles/Generation.js'
import { Inventory } from '../src/inventory/Inventory.js'

function mixer() {
  const audio = new AudioManager()
  const node = () => ({ connect(to){ this.target = to }, disconnect(){ this.target = null } })
  const param = () => ({
    setTargetAtTime(v){this.value=v}, cancelScheduledValues(){}, setValueAtTime(v){this.value=v},
    linearRampToValueAtTime(value,time){ this.ramp={value,time} },
  })
  const context = {
    currentTime:10,
    createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
    createGain:()=>({...node(),gain:param()}),
    createPanner:()=>({...node(),setPosition(x,y,z){ this.xyz=[x,y,z] }}),
    createBufferSource:()=>({...node(),playbackRate:{value:1},start(time){this.started=true;this.startTime=time},stop(t){this.stopTime=t}}),
    async resume(){this.state='running'}, async suspend(){this.state='suspended'},
    async decodeAudioData(data){return data},
  }
  audio.listener={context,setMasterVolume(v){this.volume=v},removeFromParent(){}}
  audio.filter={frequency:param()}
  for(const key of ['music','ambience','effects','steps']) audio.channels[key]=context.createGain()
  return audio
}

function room(t) {
  const audio=mixer(), events=new EventManager()
  const viewport=new EventTarget()
  const puzzles=new PuzzleManager(initialState(),new Inventory())
  puzzles.state.solved.push(1)
  const session={
    game:{audio,viewport,settings:{values:{ticking:true}}}, ui:{events}, puzzles,
    camera:{add(){}}, clock:{elapsed:0,remaining:180,floodRemaining:null}, flood:{},
    world:{root:()=>({getWorldPosition:v=>v.set(1,2,3)})},
    player:{motion:{stepCount:0,speed:2.5},physics:{feet:{x:0,y:0.01,z:0}}},
  }
  const sound=session.sound=new BasementAudio(session)
  const cues=[]
  const play=audio.play.bind(audio)
  audio.play=(name,...args)=>{cues.push(name);return play(name,...args)}
  const emit=(type,value)=>viewport.dispatchEvent(new CustomEvent('basement-audio',{detail:{type,value}}))
  t.after(()=>{sound.dispose();events.dispose()})
  return {session,audio,sound,puzzles,cues,emit}
}

test('keypad sounds count accepted digits, clear and complete submissions once',t=>{
  const {session,puzzles:p,cues,audio}=room(t)
  audio.buffers.set('keypad_denied',{})
  audio.buffers.set('keypad_warning',{})
  const ui={p,session,entry:''}
  session.world.display=()=>{}
  const key=k=>PuzzleUI.prototype.key.call(ui,k)
  p.open(10)
  key('3');key('Enter');key('CLEAR')
  const code=accessCode(p.state.config)
  for(const digit of code==='1111'?'22222':'11111') key(digit)
  key('Enter')
  assert.deepEqual(cues,['keypad_digit','clear','keypad_digit','keypad_digit','keypad_digit','keypad_digit','keypad_denied'])
  for(let attempt=2;attempt<=4;attempt++){
    for(const digit of code==='1111'?'2222':'1111') key(digit)
    key('Enter')
    assert.equal(p.state.attempts,attempt)
    assert.equal(audio.voices.size,attempt)
    assert.equal(cues.at(-1),attempt===3 ? 'keypad_warning' : 'keypad_denied')
    assert.equal(p.state.floodTriggered,attempt>=3)
  }
  assert.deepEqual(cues.filter(n=>n!=='clear' && n!=='keypad_digit'),
    ['keypad_denied','keypad_denied','keypad_warning','keypad_denied'])
  cues.length=0
  p.state.solved=[1,2,3,4,5,6,7,8,9]
  for(const digit of code) key(digit)
  key('Enter');key('Enter')
  assert.deepEqual(cues,['keypad_digit','keypad_digit','keypad_digit','keypad_digit','granted'])
})

test('only actual steps, rotation and door travel trigger effects',t=>{
  const {session,puzzles:p,sound,cues,audio}=room(t)
  for(const id of ['footstep_carpet_01','footstep_concrete_02','splash']) audio.buffers.set(id,{})
  const {motion,physics}=session.player
  sound.step()
  motion.stepCount++
  sound.step();sound.step()
  physics.feet.x=1.5
  motion.stepCount++
  sound.step()
  session.flood.surface={position:{y:0.5}}
  motion.stepCount++
  sound.step()
  assert.equal(sound.stride.gain.target,audio.channels.effects)
  sound.door(0);sound.door(.1);sound.door(.1);sound.door(0)
  p.open(7);p.adjust(0);p.adjust(1);p.adjust(1,1);p.close()
  p.state.solved.push(7)
  p.open(8);p.state.mirror=45;p.adjust(1);p.adjust(-1);p.close()
  p.open(6);p.state.inserted=true;p.wind(0);p.wind(.7)
  assert.deepEqual(cues,['footstep_carpet_01','footstep_concrete_02','splash','door','wheel','wheel','pivot','wind'])
})

test('radio persists across tuning, flood, pause, repeated resume and escape fade',t=>{
  const {audio,session,sound,puzzles:p,emit,cues}=room(t)
  for(const id of ['radio_static_loop','basement_frequency','flood_water_loop']) audio.buffers.set(id,{})
  p.open(4)
  p.state.radio=p.state.config.fm+10
  sound.update()
  const noise=audio.loops.get('radio_static_loop')
  p.adjust(-9);sound.update()
  assert.ok(noise.level<0.1)
  p.adjust(-1);sound.update();p.advance(1.6);p.close()
  assert.ok(!audio.loops.has('radio_static_loop'))
  assert.equal(noise.voice.source.stopTime,10.095)
  noise.voice.source.onended()
  const track=audio.loops.get('basement_frequency').voice
  assert.ok(track.source.loop)
  assert.deepEqual(track.gain.target.xyz,[1,2,3])
  assert.equal(track.gain.target.target,audio.channels.music)
  emit('flow',true);emit('rising',30);emit('underwater',true)
  assert.equal(audio.filter.frequency.value,1250)
  session.clock.floodRemaining=5
  session.clock.remaining=9.9
  sound.update();sound.update()
  assert.ok(audio.loops.get('flood_water_loop').level>0.3)
  assert.equal(cues.filter(n=>n==='tick').length,0)
  sound.pause()
  assert.equal(audio.listener.context.state,'suspended')
  sound.resume();sound.resume()
  assert.equal(audio.voices.size,2)
  assert.equal(audio.loops.get('basement_frequency').voice,track)
  emit('end','escaped')
  audio.stopRoom(true)
  assert.equal(audio.voices.size,1)
  assert.deepEqual(track.gain.gain.ramp,{value:0,time:11.5})
  track.source.onended()
  assert.equal(audio.voices.size,0)
  // A new room with the same solved state should request one fresh loop.
  sound.dispose()
  const restored = new BasementAudio(session)
  restored.resume()
  restored.resume()
  assert.equal(audio.voices.size,1)
  audio.stopRoom()
  assert.equal(audio.voices.size,0)
  assert.equal(audio.loops.size,0)
})

test('mixer tolerates missing assets and delayed decode without starting stale loops',async t=>{
  const audio=mixer()
  t.mock.method(globalThis,'fetch',async url=>{
    if (url==='bad') throw Error('missing')
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}
  })
  audio.loop('rise',0.2)
  audio.loop('water',0.2)
  const loaded=audio.preload({'rise.wav':'ok','water.wav':'ok','keypad_digit.wav':'bad'})
  audio.loop('water',0)
  await loaded
  assert.equal(audio.voices.size,1)
  assert.equal(audio.play('keypad_digit'),undefined)
  audio.setVolume('music',0.1)
  audio.setVolume('effects',0.3)
  audio.setVolume('ambience',0.7)
  audio.setMuted(true)
  assert.equal(audio.listener.volume,0)
  assert.deepEqual(Object.values(audio.channels).map(n=>n.gain.value),[0.1,0.7,0.3,0.3])
  audio.stopRoom()
})

test('movement noise is independent of audio gain and surface variants',t=>{
  const {session,audio,sound}=room(t)
  const events=[], levels=[]
  session.game.viewport.addEventListener('movement-noise',e=>events.push(e.detail))
  audio.setMuted(true)
  audio.buffers.set('footstep_carpet_01',{})
  audio.buffers.set('footstep_carpet_run_01',{})
  audio.play=(name,level)=>{levels.push(level)}
  const {motion}=session.player
  for (const gait of ['crouching','walking','sprinting']) {
    motion.crouching=gait==='crouching'
    motion.sprinting=gait==='sprinting'
    motion.stepCount++
    sound.step();sound.step()
  }
  assert.deepEqual(levels,[0.06,0.28,0.48])
  assert.deepEqual(events.map(e=>e.gait),['crouching','walking','sprinting'])
  assert.ok(events.every(e=>e.material==='rug' && !('volume' in e)))
})

test('secondary stations never satisfy tuning, flood has no audible alarm',async t=>{
  const {stationFrequencies}=await import('../src/world/basement/BasementAudio.js')
  const {puzzles:p,sound,audio,cues,emit}=room(t)
  for(let fm=876;fm<=1079;fm++){
    const stations=stationFrequencies(fm)
    assert.ok(stations.every(n=>n>875 && n<1080 && Math.abs(n-fm)>=9))
    assert.equal(new Set(stations).size,3)
  }
  p.open(4)
  for(const [i,n] of sound.stations.entries()){
    p.adjust(n-p.state.radio)
    sound.update()
    assert.ok(audio.loops.get('station'+(i+1)).level>0)
    p.advance(2)
    assert.ok(!p.solved(4))
  }
  p.adjust(p.state.config.fm-p.state.radio)
  sound.update()
  assert.equal(audio.loops.size,0)
  p.advance(1.6)
  emit('alarm');emit('rising',30)
  const early=audio.loops.get('flood_water_loop').level
  emit('rising',5)
  assert.ok(audio.loops.get('flood_water_loop').level>early)
  assert.ok(!cues.includes('alarm') && !cues.includes('tuned'))
})

test('each stride randomly selects one of six supplied variants without consecutive repeats',t=>{
  const {session,audio,sound,cues}=room(t)
  let roll=0
  t.mock.method(Math,'random',()=>[0,0,0.25,0.45,0.65,0.95][roll++ % 6])
  audio.underwater(true)
  for(const surface of ['carpet','concrete','carpet_run','concrete_run']){
    session.player.motion.sprinting=surface.endsWith('_run')
    const names=Array.from({length:6},(_,i)=>'footstep_'+surface+'_0'+(i+1))
    for(const name of names) audio.buffers.set(name,{})
    session.player.physics.feet.x=surface.startsWith('carpet')?0:2
    let previous
    const selected=new Set()
    for(let i=0;i<60;i++){
      session.player.motion.stepCount++
      sound.stride?.source.onended()
      const count=cues.length
      sound.step()
      sound.step()
      assert.equal(cues.length,count+1)
      const sample=cues.at(-1)
      assert.ok(names.includes(sample))
      assert.equal(sound.stride.gain.target,audio.channels.steps)
      assert.equal(sound.stride.source.playbackRate.value,1)
      assert.notEqual(sample,previous)
      selected.add(sample)
      previous=sample
    }
    assert.equal(selected.size,6)
  }
})

test('valve cues use the wheel position and the stop waits for a reduced-motion turn',t=>{
  const {audio,sound,cues}=room(t)
  audio.buffers.set('valve_turn',{duration:0.156})
  audio.buffers.set('valve_stop',{duration:0.17})
  const root={getWorldPosition:v=>v.set(-3.265,1.48,0.18)}
  sound.valve(root,false)
  sound.valve(root,true)
  const [turn,stop]=[...audio.voices]
  assert.deepEqual(cues,['valve_turn','valve_stop'])
  for(const voice of [turn,stop]) {
    assert.deepEqual(voice.gain.target.xyz,[-3.265,1.48,0.18])
    assert.equal(voice.source.loop,false)
  }
  assert.equal(stop.source.startTime,turn.source.startTime+0.156)
})

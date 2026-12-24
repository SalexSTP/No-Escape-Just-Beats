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
    createGain:()=>({...node(),gain:param()}),
    createPanner:()=>({...node(),setPosition(x,y,z){ this.xyz=[x,y,z] }}),
    createBufferSource:()=>({...node(),start(){this.started=true},stop(t){this.stopTime=t}}),
    async resume(){this.state='running'}, async suspend(){this.state='suspended'},
    async decodeAudioData(data){return data},
  }
  audio.listener={context,setMasterVolume(v){this.volume=v},removeFromParent(){}}
  audio.filter={frequency:param()}
  for(const key of ['music','ambience','effects']) audio.channels[key]=context.createGain()
  return audio
}

function room(t) {
  const audio=mixer(), events=new EventManager()
  const viewport=new EventTarget()
  const puzzles=new PuzzleManager(initialState(),new Inventory())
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
  const {session,puzzles:p,cues}=room(t)
  const ui={p,session,entry:''}
  session.world.display=()=>{}
  const key=k=>PuzzleUI.prototype.key.call(ui,k)
  p.open(10)
  key('3');key('Enter');key('CLEAR')
  const code=accessCode(p.state.config)
  for(const digit of code==='1111'?'22222':'11111') key(digit)
  key('Enter')
  assert.deepEqual(cues,['digit','clear','digit','digit','digit','digit','denied'])
  p.state.solved=[1,2,3,4,5,6,7,8,9]
  for(const digit of code) key(digit)
  key('Enter');key('Enter')
  assert.deepEqual(cues.slice(7),['digit','digit','digit','digit','granted'])
})

test('only actual steps, rotation and door travel trigger effects',t=>{
  const {session,puzzles:p,sound,cues,audio}=room(t)
  for(const id of ['rug','concrete2','splash']) audio.buffers.set(id,{})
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
  sound.door(0);sound.door(.1);sound.door(.1);sound.door(0)
  p.open(7);p.adjust(0);p.adjust(1);p.adjust(1,1);p.close()
  p.state.solved.push(7)
  p.open(8);p.state.mirror=45;p.adjust(1);p.adjust(-1);p.close()
  p.open(6);p.state.inserted=true;p.wind(0);p.wind(.7)
  assert.deepEqual(cues,['rug','concrete2','splash','door','wheel','wheel','pivot','wind'])
})

test('radio persists across tuning, flood, pause, repeated resume and escape fade',t=>{
  const {audio,session,sound,puzzles:p,emit,cues}=room(t)
  for(const id of ['static','basement-frequency','water','rise']) audio.buffers.set(id,{})
  p.open(4)
  p.state.radio=p.state.config.fm+10
  sound.update()
  const noise=audio.loops.get('static')
  p.adjust(-9);sound.update()
  assert.ok(noise.level<0.1)
  p.adjust(-1);sound.update();p.advance(1.6);p.close()
  assert.ok(!audio.loops.has('static'))
  const track=audio.loops.get('basement-frequency').voice
  assert.deepEqual(track.gain.target.xyz,[1,2,3])
  assert.equal(track.gain.target.target,audio.channels.music)
  emit('flow',true);emit('rising',30);emit('underwater',true)
  assert.equal(audio.filter.frequency.value,1250)
  session.clock.floodRemaining=5
  session.clock.remaining=9.9
  sound.update();sound.update()
  assert.ok(audio.loops.get('rise').level>0.3)
  assert.equal(cues.filter(n=>n==='tick').length,1)
  sound.pause()
  assert.equal(audio.listener.context.state,'suspended')
  sound.resume();sound.resume()
  assert.equal(audio.voices.size,3)
  assert.equal(audio.loops.get('basement-frequency').voice,track)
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
  const loaded=audio.preload({'rise.wav':'ok','water.wav':'ok','digit.wav':'bad'})
  audio.loop('water',0)
  await loaded
  assert.equal(audio.voices.size,1)
  assert.equal(audio.play('digit'),undefined)
  audio.setVolume('music',0.1)
  audio.setVolume('effects',0.3)
  audio.setVolume('ambience',0.7)
  audio.setMuted(true)
  assert.equal(audio.listener.volume,0)
  assert.deepEqual(Object.values(audio.channels).map(n=>n.gain.value),[0.1,0.7,0.3])
  audio.stopRoom()
})

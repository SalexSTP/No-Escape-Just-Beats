import { GameplayHUD } from '../src/ui/GameplayHUD.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ChapterClock, formatTime, validClock } from '../src/systems/ChapterClock.js'
import { waterHeight } from '../src/world/basement/Flood.js'
import { State } from '../src/core/GameState.js'
import { PlaySession } from '../src/core/PlaySession.js'
import { PuzzleManager } from '../src/puzzles/PuzzleManager.js'
import { accessCode, initialState } from '../src/puzzles/Generation.js'
import { Inventory } from '../src/inventory/Inventory.js'

function timer(data) {
  let ms=0
  const clock=new ChapterClock(data,()=>ms)
  const advance=delta=>{ ms+=delta; return clock.tick() }
  return {clock,advance}
}

test('begin, suspension, reopen and long frames consume only active milliseconds',()=>{
  const {clock,advance}=timer()
  advance(90000)
  assert.deepEqual(clock.snapshot(),{started:false,elapsed:0,remaining:180,floodRemaining:null})
  assert.equal(formatTime(clock.remaining),'03:00')
  clock.resume()
  for(let i=0;i<1000;i++) advance(7)
  clock.resume()
  advance(5250)
  assert.equal(clock.elapsed,12.25)
  clock.pause()
  advance(500000)
  const next=timer(clock.snapshot())
  next.advance(900000)
  assert.deepEqual(next.clock.snapshot(),clock.snapshot())
  next.clock.resume()
  next.advance(107750)
  assert.equal(formatTime(next.clock.remaining),'01:00')
  assert.equal(next.advance(60000),'timeout')
  assert.equal(next.clock.remaining,0)
  assert.equal(next.clock.escape(),null)
})

test('inventory and puzzle states keep running, pause and hidden tabs suspend both clocks',()=>{
  let now=0
  const clock=new ChapterClock(undefined,()=>now)
  const session=Object.assign(Object.create(PlaySession.prototype),{
    clock,game:{state:{current:State.BASEMENT,enter(value){this.current=value}},settings:{values:{}},
      loop:{resetTiming(){}},menu:{show(){}}},input:{release(){},interrupt(){}},hud:{timers:{},root:{},countdown(){}},
    world:{update(){}},flood:{update(){},flow(){}},held:{update(){}},ui:{},save(){},
  })
  clock.resume()
  clock.flood()
  session.pause()
  now=16000
  session.update(0.01)
  assert.equal(clock.floodRemaining,30)
  session.game.state.enter(State.PUZZLE)
  session.resumeVisible()
  now+=7500
  session.update(0.01)
  session.suspend()
  now+=400000
  session.resumeVisible()
  session.game.state.enter(State.INVENTORY)
  now+=1500
  session.update(0.01)
  assert.equal(clock.floodRemaining,21)
  assert.equal(clock.remaining,171)
})

for (const recovered of [false,true]) test(`earliest deadline wins across a stall during flood ${recovered ? 2 : 1}, with main timeout winning ties`,()=>{
  for(const [start,expected] of [[149999,'flooded'],[150000,'timeout'],[150001,'timeout']]){
    const {clock,advance}=timer()
    clock.resume()
    if (recovered) clock.recovery={hits:[2,2],height:0,drainMs:0}
    advance(start)
    clock.flood()
    assert.equal(advance(46000),expected)
    assert.equal(advance(5000),expected)
    assert.equal(clock.elapsed,Math.min(180,start/1000+30))
    assert.equal(clock.escape(),null)
  }
})

test('third wrong entry starts one flood, reload and later attempts preserve its deadline',()=>{
  const {clock,advance}=timer()
  clock.resume()
  const p=new PuzzleManager(initialState(),new Inventory())
  p.state.solved.push(1)
  p.addEventListener('flood-threshold',()=>clock.flood())
  p.open(10)
  const code=accessCode(p.state.config)
  const wrong=code==='1111'?'2222':'1111'
  p.submit(code)
  p.submit('123')
  p.submit(wrong)
  p.submit(wrong)
  assert.equal(clock.floodRemaining,null)
  p.submit(wrong)
  assert.equal(waterHeight(clock.floodRemaining),0)
  advance(15000)
  p.submit(wrong)
  assert.equal(clock.flood(),false)
  assert.equal(waterHeight(clock.floodRemaining),0.84)
  const data=clock.snapshot()
  assert.ok(validClock(data,true))
  assert.ok(!validClock(data,false))
  assert.ok(!validClock({...data,remaining:179},true))
  const next=timer(data)
  assert.equal(waterHeight(next.clock.floodRemaining),0.84)
  next.clock.resume()
  assert.equal(next.advance(15000),'flooded')
  assert.equal(waterHeight(next.clock.floodRemaining),1.68)
})

test('a correct flooded keypad unlock leaves time running until the open doorway is crossed',()=>{
  const {clock,advance}=timer()
  clock.resume()
  advance(70000)
  clock.flood()
  const state=initialState()
  state.solved=[1,2,3,4,5,6,7,8,9]
  const p=new PuzzleManager(state,new Inventory())
  p.open(10)
  assert.equal(p.submit(accessCode(state.config)),'Access granted')
  const feet={x:0,z:2.5}
  const door={locked:!p.solved(10),angle:0,targetAngle:0}
  const endings=[]
  const session=Object.assign(Object.create(PlaySession.prototype),{
    clock,game:{state:{current:State.BASEMENT}},room:{door},input:{},physics:{step(){}},
    player:{fixedUpdate(){},physics:{feet}},endChapter(type,data){endings.push({type,data})},
  })
  advance(14000)
  session.fixedUpdate(1/60)
  assert.equal(endings.length,0)
  door.angle=door.targetAngle=Math.PI/2
  feet.z=2.91
  session.fixedUpdate(1/60)
  assert.equal(endings.length,0)
  advance(1000)
  feet.z=2.93
  session.fixedUpdate(1/60)
  assert.equal(endings[0].type,'escaped')
  const result=endings[0].data
  assert.ok(result.flooded)
  assert.equal(result.remaining,95)
  assert.equal(result.grace,155)
  advance(50000)
  assert.equal(clock.remaining,95)
})

test('only threshold achievements unlock and each event fires once',async t=>{
  const {awardEscape}=await import('../src/ui/Collections.js')
  const events=[]
  const doc = new EventTarget()
  doc.addEventListener('achievement-unlocked',e=>events.push(e.detail.id))
  let record='{"lore":true}'
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>record,setItem:(key,value)=>{record=value},
  }})
  globalThis.document=doc
  t.after(()=>{
    delete globalThis.document
    if(original) Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  awardEscape({elapsed:90.001,flooded:false})
  assert.deepEqual(events,[])
  awardEscape({elapsed:90,flooded:true})
  awardEscape({elapsed:20,flooded:true})
  assert.deepEqual(events,['speed','swim'])
  assert.deepEqual(JSON.parse(record),{lore:true,speed:true,swim:true})
})

test('achievement cards queue audio and respect reduced motion',async t=>{
  const {AchievementNotifications}=await import('../src/ui/AchievementNotifications.js')
  const {EventManager}=await import('../src/core/EventManager.js')
  const events=new EventManager()
  const viewport=new EventTarget()
  const settings={values:{reduced:false}}
  const audio=[]
  viewport.addEventListener('basement-audio',e=>audio.push(e.detail))
  let card
  const region={replaceChildren:child=>{card=child}}
  globalThis.document=Object.assign(new EventTarget(),{
    querySelector:()=>region, createElement:()=>({remove(){card=undefined}}),
  })
  t.after(()=>{events.dispose();delete globalThis.document})
  const delays=[]
  t.mock.method(globalThis,'setTimeout',(callback,delay)=>{delays.push({callback,delay})})
  const notifications=new AchievementNotifications({events,viewport,settings})
  for(const id of ['speed','swim']) document.dispatchEvent(new CustomEvent('achievement-unlocked',{detail:{id}}))
  assert.match(card.innerHTML,/Speedrunner/)
  assert.deepEqual(audio,[{type:'achievement-unlocked',id:'speed'}])
  assert.equal(delays[0].delay,4700)
  settings.values.reduced=true
  delays[0].callback()
  assert.match(card.innerHTML,/Swimming Lessons/)
  assert.deepEqual(audio[1],{type:'achievement-unlocked',id:'swim'})
  assert.equal(delays[1].delay,4000)
  delays[1].callback()
  assert.equal(card,undefined)
  notifications.dispose()
})

test('Try Again regenerates the same character with new puzzles and no elapsed time',async()=>{
  const {MenuManager}=await import('../src/ui/MenuManager.js')
  const {newRun}=await import('../src/systems/SaveManager.js')
  const previous=newRun('girl')
  previous.config=initialState().config
  const menu=Object.assign(Object.create(MenuManager.prototype),{
    game:{session:{run:previous}},lastOrder:previous.config.order,transition:async run=>run,
  })
  const run=await menu.fresh(previous.characterId)
  assert.equal(run.characterId,'girl')
  assert.notEqual(run.id,previous.id)
  assert.notDeepEqual(run.config.order,previous.config.order)
  assert.notEqual(run.config.fm,previous.config.fm)
  assert.notEqual(run.config.boxes.length,previous.config.boxes.length)
  const state=initialState(run.config)
  assert.deepEqual(state.solved,[])
  assert.equal(state.attempts,0)
  assert.equal(state.floodTriggered,false)
  assert.equal(new ChapterClock().remaining,180)
})

test('water follows the saved clock, ignores raycasts and respects reduced motion',async()=>{
  const {Scene, Group, Raycaster, Vector3}=await import('three')
  const {Flood}=await import('../src/world/basement/Flood.js')
  const {disposeTree}=await import('../src/utils/dispose.js')
  const scene=new Scene(), root=new Group()
  const viewport=new EventTarget(), cues=[]
  viewport.addEventListener('basement-audio',e=>cues.push(e.detail))
  const flood=new Flood({scene,room:{flood:root},ui:{},game:{viewport,settings:{values:{shadows:512}}}})
  scene.add(root)
  const camera={position:new Vector3(0,1.15,0)}
  flood.update(null,camera,false)
  assert.equal(root.visible,false)
  flood.update(19,camera,true)
  const level=flood.surface.position.y, intensity=flood.light.intensity
  assert.ok(Math.abs(level-0.616)<1e-8)
  scene.updateMatrixWorld()
  assert.equal(new Raycaster(camera.position,new Vector3(0,-1,0)).intersectObject(scene).length,0)
  flood.update(4,camera,true)
  assert.equal(flood.phase.value,0)
  assert.equal(flood.light.intensity,intensity)
  assert.equal(scene.fog,flood.fog)
  assert.equal(cues.at(-1).value,true)
  camera.position.y=2
  flood.update(3,camera,false)
  assert.equal(scene.fog,null)
  assert.equal(cues.at(-1).value,false)
  assert.equal(flood.phase.value,27)
  disposeTree(scene)
})

test('expired puzzle input closes once and retires the run before the transition',()=>{
  const {clock,advance}=timer()
  const calls=[]
  const session=Object.assign(Object.create(PlaySession.prototype),{
    clock,run:{state:'active'},game:{
      state:{current:State.PUZZLE,enter(value){this.current=value}},
      saves:{finish(run){calls.push(run.state);return true}},
      loop:{pause(){}},settings:{values:{}},menu:{async chapterEnd(reason){calls.push(reason)}},
    },
    input:{release(){}},hud:{root:{},timers:{},countdown(){}},
    ui:{rootObject:{},close(){calls.push('closed')}},
    puzzles:{close(){}},flood:{update(){}},
  })
  clock.resume()
  advance(180001)
  session.checkTime()
  session.checkTime()
  session.fixedUpdate(1/60)
  assert.equal(session.game.state.current,State.GAME_OVER)
  assert.deepEqual(calls,['closed','failed','timeout'])
  assert.equal(session.save(),false)
})

test('main countdown continues through valve hits, reload and drainage',()=>{
  const first=timer()
  first.clock.resume()
  first.advance(165600)
  first.clock.flood()
  assert.equal(first.clock.attempt(0),false)
  first.advance(192)
  assert.ok(first.clock.attempt(0))
  assert.equal(first.clock.attempt(0),false)
  const data=first.clock.snapshot()
  assert.ok(validClock(data,true))
  const {clock,advance}=timer(data)
  clock.resume()
  advance(1100)
  assert.ok(clock.attempt(0))
  assert.equal(clock.valve(0),null)
  assert.ok(clock.height < 0.056*1.292)
  advance(693)
  assert.ok(clock.attempt(1))
  advance(363)
  const before = clock.remaining
  assert.ok(clock.attempt(1))
  assert.equal(clock.remaining,before)
  assert.equal(clock.remaining,12.052)
  assert.ok(clock.used)
  assert.equal(clock.floodRemaining,null)
  assert.equal(clock.inflow,0)
  const height=clock.height
  advance(5000)
  assert.ok(validClock(clock.snapshot(),false))
  assert.equal(clock.height,height/2)
  const next=timer(clock.snapshot())
  next.clock.resume()
  assert.equal(next.clock.remaining,7.052)
  assert.equal(next.advance(5000),null)
  assert.equal(next.clock.height,0)
  assert.equal(next.advance(2052),'timeout')
  assert.equal(next.clock.elapsed,180)
})

test('partial closure cannot extend the emergency deadline',()=>{
  const {clock,advance}=timer()
  clock.resume()
  clock.flood()
  advance(792)
  assert.ok(clock.attempt(0))
  assert.equal(advance(29208),'flooded')
  assert.ok(clock.height<1.68)
  assert.equal(clock.remaining,150)
})

test('previously suspended saves keep both balances without further suspension',()=>{
  const data={started:true,elapsed:72,remaining:116,floodRemaining:22,
    recovery:{hits:[1,0],suspended:8000,drainMs:0,height:0.4}}
  assert.ok(validClock(data,true))
  const {clock,advance}=timer(data)
  clock.resume()
  advance(1250)
  assert.equal(clock.remaining,114.75)
  assert.equal(clock.floodRemaining,20.75)
  const saved=clock.snapshot()
  assert.ok(validClock(saved,true))
  assert.deepEqual(timer(saved).clock.snapshot(),saved)
})

test('timer HUD keeps the main timer visible and hides the flood timer outside emergencies',()=>{
  const hud=Object.assign(Object.create(GameplayHUD.prototype),{
    main:{hidden:false}, flood:{hidden:true},
  })
  const check=(remaining,floodRemaining,main,flood,active)=>{
    hud.countdown({remaining,floodRemaining})
    assert.equal(hud.main.hidden,false)
    assert.equal(hud.main.textContent,main)
    assert.equal(hud.flood.textContent,flood)
    assert.equal(hud.flood.hidden,!active)
  }
  check(180,null,'03:00','',false)
  check(49.2,30,'00:50','00:30',true)
  check(49.2,12.1,'00:50','00:13',true)
  check(49.2,null,'00:50','',false)
  check(15,0,'00:15','00:00',true)
})

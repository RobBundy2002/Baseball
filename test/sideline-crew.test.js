import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {benchPlayers,sidelineCrew,crewPose} from '../src/sideline-crew.js'
import {signals,autographPose} from '../src/park-people.js'

const game=()=>new Game({away:teams[1],home:teams[45],user:1,innings:9,time:1,level:1},()=>{})
const v=()=>new T.Vector3(),pair=()=>[v(),v()]
const body=()=>({hip:v().setY(.98),feet:pair(),fists:pair(),poles:pair(),knees:pair(),lean:0,turn:0,nod:0,gaze:0})

test('benches track the current lineup and never duplicate hitters, baserunners or pitchers',()=>{
  const g=game()
  g.on[0]=g.offense.roster[3]
  const offense=benchPlayers(g.offense,0,g),defense=benchPlayers(g.defense,1,g)
  assert.ok(!offense.includes(g.hitter)&&!offense.includes(g.on[0]))
  assert.ok(!defense.includes(g.pitcher))
  assert.ok(g.defense.bench.every(p=>defense.includes(p)))
  assert.ok(offense.some(p=>p.staff&&p.name===g.offense.manager))
  assert.equal(offense.length,new Set(offense.map(p=>p.id)).size)
})

test('sidelines instantiate the player rig only on camera and clear when teams leave for the anthem',()=>{
  const g=game(),root=new T.Group(),spawned=[],flights=[]
  function build(team,home,role,person,detail){
    const actor={root:new T.Group(),head:new T.Group(),pose(t,pose){this.poseData=pose}}
    actor.root.add(actor.head)
    spawned.push({actor,role,person,detail})
    return actor
  }
  const panel=side=>({P:(x,y,z)=>[x,y,z],len:11,side,panel:side?5:2,rot:0})
  const panels=[panel(0),panel(1)]
  const tick=sidelineCrew(root,g.defense,panels,panels,build)
  const view=new T.PerspectiveCamera(95,1.6,.1,200)
  view.position.set(0,1,17);view.lookAt(0,1,0)
  const ready=g.defense.pen[1]
  g.warmingArm=ready.id
  tick(.3,g,false,signals(g),autographPose(.3),p=>flights.push(p))
  assert.equal(spawned.length,0)
  root.userData.visitCrew(view)
  assert.equal(spawned.filter(x=>x.person.official).length,4)
  assert.equal(spawned.filter(x=>x.person.id.startsWith('coach-')).length,2)
  assert.ok(root.getObjectByName('Umpire face guard'))
  assert.ok(spawned.some(x=>x.role==='catch'&&x.person.staff))
  assert.equal(spawned.filter(x=>x.person.id===ready.id).length,1)
  assert.ok(spawned.some(x=>x.person===ready&&x.role==='pitch'))
  const count=spawned.length
  for(let i=0;i<36;i++){
    const t=i/9
    tick(t,g,false,signals(g),autographPose(t),p=>flights.push(p))
    root.userData.visitCrew(view)
    for(const {actor} of spawned){
      assert.ok(actor.root.position.toArray().every(Number.isFinite))
      assert.ok(actor.root.quaternion.toArray().every(Number.isFinite))
    }
  }
  assert.equal(spawned.length,count)
  assert.ok(flights.length>=8&&flights.flat().every(Number.isFinite))
  g.warming=true;g.pregame={part:'anthem'}
  tick(7,g,false,signals(g),autographPose(7),()=>{})
  root.userData.visitCrew(view)
  assert.ok(!spawned.some(x=>x.actor.root.visible))
})

test('ready frames prepare at most one unseen official without showing it or rebuilding it',()=>{
  const g=game(),root=new T.Group(),made=[]
  g.opts.user=g.half
  assert.ok(g.hitting)
  const tick=sidelineCrew(root,g.defense,[],[],(team,side,role,person)=>{
    made.push(person.id)
    return {root:new T.Group(),head:new T.Group(),pose(){}}
  })
  const camera=new T.PerspectiveCamera(90,1,.1,200)
  camera.position.set(0,2,18)
  camera.lookAt(0,2,40)
  tick(.1,g,false,signals(g),autographPose(.1),()=>{})
  root.userData.visitCrew(camera)
  assert.equal(made.length,0)
  for(let i=1;i<=4;i++){
    root.userData.visitCrew(camera,true)
    assert.equal(made.length,i)
    assert.ok(root.children.every(o=>!o.visible))
  }
  assert.ok(made.includes('plate-umpire'))
  camera.lookAt(0,2,0)
  root.userData.visitCrew(camera)
  const plate=root.getObjectByName('Sideline lineup plate-umpire')
  assert.equal(plate.visible,false)
  g.opts.user=1-g.half
  tick(.2,g,false,signals(g),autographPose(.2),()=>{})
  root.userData.visitCrew(camera)
  assert.equal(plate.visible,true)
  assert.equal(new Set(made).size,made.length)
  assert.ok(root.children.some(o=>o.visible))
})

test('the umpire call changes the hands and bent legs with finite local solver targets',()=>{
  for(const action of ['safe','out','homer','foul']){
    const pose=body()
    const result=crewPose({base:4,crouch:.6,signal:{action,weight:1}},1,0)(pose)
    assert.ok(Object.values(result).every(Number.isFinite))
    assert.ok(pose.hip.y<.8&&pose.knees[0].x<0&&pose.knees[1].x>0)
    assert.ok(pose.fists[0].y>1.3)
    if(action==='safe')assert.ok(pose.fists[1].x>.7)
  }
})

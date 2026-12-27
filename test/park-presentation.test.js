import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {signals,parkPeople} from '../src/park-people.js'
import {blueprint,celebration,sunCycle} from '../src/park-venue.js'
import {scoreboard} from '../src/stadium-graphics.js'

test('every home club has a distinct architectural profile and a celebration',()=>{
  const plans=teams.map(blueprint)
  assert.equal(new Set(plans.map(({style,side,bays,height,roof})=>[style,side,bays,height,roof].join('/'))).size,50)
  for(const plan of plans){
    assert.ok(plan.bays>=2&&plan.height>=20)
    assert.ok(plan.show)
  }
})

test('umpire calls follow the pitch, runner and throw clock, including replays',()=>{
  const pitch={phase:'result',age:.35,msg:'Strikeout'}
  assert.equal(signals(pitch)[4].action,'out')
  assert.equal(signals({...pitch,msg:'Ball'})[4],null)
  assert.equal(signals({...pitch,msg:'Foul ball'})[4].action,'foul')
  const play={elapsed:3.5,ruling:{base:2,at:3.35},runners:[{start:1,out:true,pos:1.9},{start:0,pos:1}]}
  const calls=signals({...pitch,play})
  assert.equal(calls[2].action,'out')
  assert.equal(calls[2].weight,1)
  assert.equal(calls[1].action,'safe')
  assert.equal(signals({...pitch,play,age:2})[2].weight,0)
  const steal={...play,dash:{from:1,to:2},runners:[{start:1,pos:2}]}
  assert.equal(signals({...pitch,play:steal,phase:'live'})[2],null)
  assert.equal(signals({...pitch,play:steal})[2].action,'safe')
  steal.runners[0].out=true
  assert.equal(signals({...pitch,play:steal})[2].action,'out')
})

test('only staff and equipment remain in the park instance buffers',()=>{
  const root=new T.Group()
  const panel=i=>({P:(x,y,z)=>[x,y,z],len:11,side:i%2,panel:i,rot:.45})
  const update=parkPeople(root,teams[0],Array.from({length:6},(_,i)=>panel(i)),[panel(0),panel(1)])
  const g={teams,half:1,time:0,phase:'result',age:.38,play:{elapsed:4,homer:true,runners:[]}}
  for(let i=0;i<12;i++){
    g.time=i*.33
    update(g.time,g,false)
    assert.equal(root.children.length,3)
    assert.ok(root.getObjectByName('Aisle and gate fitted caps').count>0)
    for(const mesh of root.children){
      assert.ok(mesh.count>0&&mesh.count<200&&mesh.count<=mesh.instanceMatrix.count)
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
  }
})

test('home celebration ends between plays and the moving clouds change the light',()=>{
  const root=new T.Group(),team=teams[46],effect=celebration(root,team,120)
  const g={phase:'result',half:0,inning:1,time:0,age:.61,play:{homer:true}}
  effect(g);assert.equal(root.children[0].visible,false)
  g.half=1;effect(g);assert.equal(root.children[0].visible,true)
  g.phase='ready';effect(g);assert.equal(root.children[0].visible,false)
  const sky={material:{uniforms:{hi:{value:new T.Color('#6099df')},lo:{value:new T.Color('#ef9347')},
    sun:{value:new T.Vector3()},drift:{value:new T.Vector2()},cover:{value:0}}}}
  const key=new T.DirectionalLight(),fog=new T.FogExp2()
  const tick=sunCycle(sky,key,new T.HemisphereLight(),new T.DirectionalLight(),fog,team,0)
  tick(0,g);const opening=key.position.clone(),haze=fog.density
  g.time=210;g.inning=5;tick(210,g)
  assert.notDeepEqual(key.position,opening)
  assert.notEqual(fog.density,haze)
})

test('the board draws a live hitter portrait and batting line without a private name',t=>{
  const text=[]
  let ellipses=0
  const context=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    ellipse(){ellipses++},
    fillText:value=>text.push(String(value))
  },{get:(obj,key)=>obj[key]??(()=>{})})
  const mocks={
    document:{createElement:()=>({getContext:()=>context})},
    DOMParser:class {
      parseFromString(svg){
        assert.match(svg,/<svg/)
        return {documentElement:{viewBox:{baseVal:{width:512,height:128}},children:[]}}
      }
    },
    Image:class {},
    Path2D:class {}
  }
  for(const [key,mock] of Object.entries(mocks)){
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value:mock})
    t.after(()=>{if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]})
  }
  const hitter={id:'batter',name:'PRIVATE SAMPLE',number:15,bats:'L'}
  const screen=scoreboard(teams[1])
  screen.update({
    teams:teams.slice(0,2),runs:[3,4],half:1,inning:5,balls:2,strikes:1,outs:1,hitter,
    on:[true,false,true],pitcher:teams[0].roster[9],heat:[{pitcherId:teams[0].roster[9].id,type:'Slider',mph:87}],
    score:[{pitches:61},{}],stats:new Map([[hitter.id,{h:2,ab:3,hr:1,bb:0}]])
  })
  assert.equal(ellipses,3)
  assert.ok(text.includes('SLIDER   87 MPH'))
  assert.ok(text.includes('2 FOR 3'))
  assert.ok(text.includes('61 PITCHES'))
  assert.ok(!text.join(' ').includes('PRIVATE'))
  screen.texture.dispose()
})

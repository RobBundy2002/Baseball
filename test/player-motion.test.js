import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Color} from 'three'
import {player} from '../src/player.js'
import {teams} from '../src/data/teams.js'
import {appearanceSeed,defaultAppearance,athleteChoices} from '../src/appearance.js'
import {throwRelease} from '../src/fielding.js'
import {batterRoutine,batterySigns,fieldThrow,throwPhase} from '../src/player-motion.js'
import {pitchingPose,release,ballOffset} from '../src/pitching.js'

function actor(role,hand='R',options={}){
  return player(teams[0],true,role,{...defaultAppearance('motion'),id:'motion',number:4,
    bats:hand,throws:hand,...options},false)
}
const vec=(...args)=>new Vector3(...args)
const joint=(a,name)=>a.body.getObjectByName(name)
const toe=(a,name='rearCleat')=>joint(a,name).localToWorld(vec(0,-.069,.135))
const check=(a,b)=>assert.ok(a.distanceTo(b)<1e-6,a.toArray()+' vs '+b.toArray())

test('rear cleats pivot over the studs, front cleats hold through the swing',()=>{
  for(const hand of ['L','R']){
    const hitter=actor('bat',hand,{stance:'Open',battingStyle:'Leg kick'})
    hitter.pose(0)
    const rear=toe(hitter)
    let front
    for(const swing of [.08,.2,.39,.45,.64,.81,1]){
      hitter.pose(swing,{swing,load:1})
      check(toe(hitter),rear)
      if(swing>=.39){
        front??=toe(hitter,'leadCleat')
        check(toe(hitter,'leadCleat'),front)
      }
    }
    const pitcher=actor('pitch',hand)
    pitcher.pose(0)
    const anchor=toe(pitcher)
    for(const wind of [.09,.44,.75,.86,.97]){
      pitcher.pose(wind,{wind})
      check(toe(pitcher),anchor)
    }
  }
})

test('delivery signatures vary during set and finish but share the plant, release and reset',()=>{
  const finishes=new Set()
  for(const style of athleteChoices.pitchingStyle){
    const pose=t=>pitchingPose(t,false,style,.6)
    assert.deepEqual(pose(0),pose(2.5))
    assert.deepEqual(pose(.87).lead,pose(1.85).lead)
    check(vec(...pose(1).hand).add(vec(...ballOffset)),vec(...release))
    finishes.add(pose(1.26).rear[1])
  }
  assert.equal(finishes.size,4)
})

test('turning a double play keeps the pivot foot in world space',()=>{
  for(const handedness of ['L','R']){
    const fielder=actor('glove',handedness)
    fielder.pose(0,{live:true})
    const anchor=toe(fielder)
    for(const t of [.1,.25,.47,.68,.83]){
      fielder.root.rotation.y=t*1.71
      fielder.pose(t,{live:true,throwing:t,distance:27})
      check(toe(fielder),anchor)
    }
  }
})

test('quick overhand throws, infield throws and crow hops all leave from the physics origin',()=>{
  for(const hand of ['L','R']){
    const [quick,side,long]=[9,25,59].map(distance=>{
      const f=actor('glove',hand)
      const pose=throwing=>f.pose(throwing,{live:true,throwing,distance})
      pose(.27)
      const height=toe(f).y
      pose(.59)
      const wrist=f.ballPosition()
      pose(1)
      const expected=vec(...throwRelease)
      if(hand==='L')expected.x*=-1
      check(f.ballPosition(),expected)
      return {height,wrist}
    })
    assert.ok(quick.wrist.y>1.46&&side.wrist.y<long.wrist.y)
    assert.ok(quick.height<.001&&side.height<.001&&long.height>.1)
  }
})

test('first baseman stays anchored, closes the glove and transfers the ball',()=>{
  const f=actor('glove')
  const receive=vec(0,.97,.905)
  const pose=(firstStretch,catchAge,transfer)=>f.pose(1+catchAge,{live:true,
    firstStretch,receive,catchAge,transfer,reach:1-transfer})
  pose(.66,-.02,0)
  const bag=toe(f)
  assert.ok(Math.hypot(bag.x,bag.z)<.2)
  pose(1,0,0)
  check(toe(f),bag)
  check(f.ballPosition(),receive)
  const width=joint(f,'mitt').scale.x
  pose(.9,.06,.25)
  assert.ok(joint(f,'mitt').scale.x<width*.85)
  assert.ok(f.ballPosition().z<receive.z-.045)
  check(toe(f),bag)
  pose(0,.15,1)
  check(f.ballPosition(),joint(f,'rearHand').position)
  const pickup=f.ballPosition()
  f.pose(1.16,{live:true,throwing:.0001})
  assert.ok(pickup.distanceTo(f.ballPosition())<.001)
})

test('the battery can shake off a sign, reset and nod while the hitter taps the plate',()=>{
  assert.notEqual(batterySigns(.43,2).count,batterySigns(1.2,2).count)
  assert.ok(Math.abs(batterySigns(.89,2).shake)>.1)
  assert.ok(batterySigns(1.49,2).nod>.1)
  const catcher=actor('catch')
  catcher.pose(0,{readyTime:.43,sequence:2})
  assert.ok(joint(catcher,'rearHand').position.y<.4)
  // Only hitters with the plate-tap entrance lower the barrel to the plate.
  const {id}=teams.flatMap(team=>team.roster).find(p=>batterRoutine(2.34,1,appearanceSeed(p.id),true).tap===1)
  const hitter=actor('bat','R',{id})
  hitter.pose(0,{walk:.8})
  hitter.pose(0,{readyTime:2.34,sequence:1,walkedIn:true})
  const barrel=hitter.bat.localToWorld(vec(0,.858,0))
  assert.ok(barrel.y>0&&barrel.y<.04)
  assert.ok(barrel.z>.7&&barrel.z<.98)
})

test('equipment swatches reach the field and batting meshes',()=>{
  const gear={armSleeve:'#aa00ff',gloveLeather:'#440011',gloveLaces:'#00dd77',battingGloves:'#1177ff'}
  for(const role of ['bat','glove']){
    const rig=actor(role,'R',gear)
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    rig.root.getObjectByName('League performance mesh').material.onBeforeCompile(shader)
    assert.equal('#'+shader.uniforms.sleeveTint.value.getHexString(),gear.armSleeve)
    const seen=new Set(),color=new Color()
    rig.body.traverseVisible(node=>{
      const colors=node.geometry?.attributes.color
      if(colors)for(let i=0;i<colors.count;i++)seen.add('#'+color.fromBufferAttribute(colors,i).getHexString())
    })
    if(role==='bat'){
      const hand=rig.root.getObjectByName('Articulated hand')
      const glove=new Color(gear.battingGloves)
      const tone=color.fromBufferAttribute(hand.geometry.attributes.color,0)
      // Stitched knuckle pads darken the chosen linear RGB by a common factor.
      assert.ok(tone.b>.12)
      assert.ok(Math.abs(tone.g/tone.b-glove.g/glove.b)<1e-5)
      assert.ok(Math.abs(tone.r/tone.b-glove.r/glove.b)<1e-5)
    }
    else assert.ok(seen.has(gear.gloveLeather)&&seen.has(gear.gloveLaces))
  }
})

test('a sprint plants the cleat in world space and lifts the other foot even after seeking',()=>{
  const a=actor('run','R',{runningStyle:'Balanced'})
  function sample(meters){
    a.root.position.z=meters
    a.pose(0,{sprint:{meters,pace:8,top:8}})
    return [toe(a),toe(a,'leadCleat')]
  }
  const start=sample(0)
  check(start[0],sample(.26)[0])
  assert.ok(start[1].y>.18)
  const alternate=sample(8*.448/2)
  assert.ok(alternate[0].y>.18)
  assert.ok(alternate[1].y<.01)
  check(start[1],sample(0)[1])
})

test('sprint drives opposite hands and knees, including after a replay seek',()=>{
  const a=actor('run','R',{runningStyle:'Balanced',speed:70,height:71})
  const sample=meters=>{
    a.pose(meters/8,{replay:true,sprint:{meters,pace:8,top:8}})
    return ['rearHand','leadHand','rearCleat','leadCleat'].map(name=>joint(a,name).position.clone())
  }
  const start=sample(8.064),opposite=sample(9.856)
  for(const [side,pose] of [start,opposite].entries()){
    assert.ok(pose[side].y>1.15)
    assert.ok(pose[side].z>pose[1-side].z+.22)
    assert.ok(pose[side+2].z<pose[3-side].z)
  }
  sample(14)
  sample(8.064).forEach((v,i)=>check(v,start[i]))
})

test('fielders running onto the field take real steps without a per-frame speed hint',()=>{
  for(const role of ['pitch','catch','glove']){
    const a=actor(role)
    a.pose(0,{live:true,sprint:{meters:0,pace:7,top:8}})
    assert.ok(toe(a,'leadCleat').y>.18)
    a.pose(.25,{live:true,sprint:{meters:1.792,pace:7,top:8}})
    assert.ok(toe(a).y>.18)
    a.pose(.5,{live:true})
    assert.ok(toe(a).y<.01)
  }
})

test('throwing hand travels continuously through release and slows into recovery',()=>{
  for(const distance of [8,24,55]){
    const hand=t=>fieldThrow(t,distance).wrist
    const h=.0001
    const incoming=hand(1).sub(hand(1-h)).divideScalar(h)
    const outgoing=hand(1+h).sub(hand(1)).divideScalar(h)
    assert.ok(incoming.z>.3)
    assert.ok(outgoing.distanceTo(incoming)<.01)
    assert.ok(hand(1.75).distanceTo(hand(1.8))<.001)
  }
})

test('glove turns toward the incoming ball and folds into the transfer on both sides',()=>{
  for(const hand of ['L','R']){
    const f=actor('glove',hand)
    const face=()=>vec(0,0,1).applyQuaternion(joint(f,'mitt').quaternion).z
    f.pose(0,{live:true})
    assert.ok(face()<.6)
    f.pose(.4,{live:true,reach:1,receive:vec(.1,1.15,.48)})
    assert.ok(face()>.94)
    f.pose(.6,{live:true,transfer:1})
    assert.ok(face()<0)
    f.pose(.9,{live:true,throwing:1})
    assert.ok(face()<0)
  }
})

test('throw tempo preserves release and gives fast relays time to recover',()=>{
  for(const setup of [.11,.24,.43]){
    assert.equal(throwPhase(-.1,setup),0)
    assert.equal(throwPhase(setup,setup),1)
    assert.ok(throwPhase(setup+.42,setup)>1)
    let last=1
    for(let i=1;i<=120;i++){
      const p=throwPhase(setup+i*.01,setup)
      if(!p)break
      assert.ok(p>last&&p<=2.57)
      last=p
    }
    assert.ok(last>2.52)
    assert.equal(throwPhase(setup+1.2,setup),0)
  }
})

test('both arms settle without a jump and the mitt relaxes before the next pitch',()=>{
  for(const side of ['R','L']){
    const a=actor('glove',side)
    const mitt=joint(a,'mitt'),hand=joint(a,'rearHand')
    for(const distance of [9,25,59]){
      a.pose(1,{live:true,distance,throwing:2.569})
      const end=[hand.position.clone(),mitt.position.clone(),mitt.quaternion.clone()]
      a.pose(1,{live:true})
      assert.ok(end[0].distanceTo(hand.position)<.002)
      assert.ok(end[1].distanceTo(mitt.position)<.002)
      assert.ok(end[2].angleTo(mitt.quaternion)<.005)
      assert.ok(vec(0,1,0).applyQuaternion(mitt.quaternion).y<-.7)
      const rest=mitt.position.clone()
      a.pose(1,{anticipation:1})
      assert.ok(mitt.position.z>rest.z+.11)
    }
  }
})

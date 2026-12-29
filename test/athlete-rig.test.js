import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {riggedJersey} from '../src/jersey.js'
import {uniformWear} from '../src/player-uniform.js'
import {runCycle} from '../src/running.js'

import {player} from '../src/player.js'
import {teams} from '../src/data/teams.js'
import {batPhase,impactPhase,impactTime} from '../src/batting.js'

import {readFileSync} from 'node:fs'
import {anatomicalFace} from '../src/athlete-face.js'
import {skinTones} from '../src/appearance.js'

test('the jersey stays tucked and sleeves follow independent arm bones',()=>{
  for(const woman of [false,true]){
    const pelvis=new T.Group(),trunk=new T.Group()
    const shirt=new T.MeshStandardMaterial(),wear=uniformWear({},42)
    const pivot=woman?.171:.192
    const rig=riggedJersey({trunk,pelvis,shirt,wear,cloth:'#8997ea',woman,shoulderWidth:pivot})
    const {mesh}=rig
    const {skinWeight,position}=mesh.geometry.attributes
    let waist=-1,cuff=-1
    for(let i=0;i<position.count;i++){
      const w=new T.Vector4().fromBufferAttribute(skinWeight,i)
      assert.ok(Math.abs(w.x+w.y+w.z+w.w-1)<1e-5)
      if(position.getY(i)<.04)waist=i
      if(mesh.geometry.attributes.skinIndex.getX(i)===5&&mesh.geometry.attributes.uv.getY(i)<.04)cuff=i
    }
    assert.ok(waist>=0&&cuff>=0)
    let previous
    for(const angle of [0,.6,1.45,2.22]){
      trunk.rotation.set(0,.5*angle,.16*angle)
      trunk.updateMatrix()
      rig.torso()
      for(const side of [-1,1]){
        const start=new T.Vector3(side*pivot,.401,0).applyQuaternion(trunk.quaternion)
        const end=new T.Vector3(0,-.32*Math.cos(angle),.32*Math.sin(angle)).add(start)
        rig.arm(side,start,end)
      }
      rig.tension(0,angle)
      trunk.updateMatrixWorld(true)
      const hem=mesh.getVertexPosition(waist,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
      assert.ok(hem.distanceTo(new T.Vector3().fromBufferAttribute(position,waist))<1e-6)
      const sleeve=mesh.getVertexPosition(cuff,new T.Vector3())
      assert.ok(sleeve.toArray().every(Number.isFinite))
      if(previous)assert.ok(sleeve.distanceTo(previous)>.017)
      previous=sleeve
    }
    mesh.skeleton.dispose()
    mesh.geometry.dispose()
    shirt.dispose()
  }
})

test('running pose loops smoothly with mirrored upper-body motion and bounded reach',()=>{
  const sample=(phase,side)=>{
    const pole=new T.Vector3()
    const arm=runCycle(phase).reach(side,new T.Vector3(),pole,1,1)
    assert.ok(arm.length()<.642&&arm.length()>.2)
    assert.ok(Math.abs(pole.length()-1)<1e-6)
    return arm
  }
  for(let i=0;i<48;i++){
    const t=i*Math.PI/24
    const right=sample(t,-1)
    assert.ok(right.distanceTo(sample(t+Math.PI*2,-1))<1e-6)
    const left=sample(t+Math.PI,1)
    left.x*=-1
    assert.ok(left.distanceTo(right)<1e-6)
    assert.ok(sample(t+.001,-1).distanceTo(right)<.003)
  }
})

test('both hands stay wrapped around the handle through contact and a replay seek',()=>{
  for(const bats of ['L','R']){
    const team=teams[0],actor=player(team,true,'bat',{...team.roster[0],bats},false)
    const previous=[]
    const swing={at:.32,duration:impactTime,power:true}
    const at=t=>{
      const phase=batPhase(swing,t)
      actor.pose(t,{swing:phase,load:Math.max(0,1-2*phase),power:true,aim:[.36,-.4]})
      const axis=new T.Vector3(0,1,0).applyQuaternion(actor.batFrame().quaternion)
      for(const [i,name] of ['rearHand','leadHand'].entries()){
        const hand=actor.body.getObjectByName(name)
        const knuckles=new T.Vector3(i?-1:1,0,0).applyQuaternion(hand.quaternion)
        assert.ok(axis.distanceTo(knuckles)<1e-6)
        const bottom=-actor.bat.position.y
        const target=actor.bat.getObjectByName('Top hand grip target')
        assert.equal(actor.bat.parent.parent.name,'leadHand')
        assert.ok(target.position.y-bottom<=.0811)
        const grip=actor.batFrame().position.clone().addScaledVector(axis,i?bottom:target.position.y)
        assert.ok(grip.distanceTo(hand.position)<1e-6)
        if(previous[i])assert.ok(previous[i].angleTo(hand.quaternion)<.25)
        previous[i]=hand.quaternion.clone()
      }
      return actor.batFrame().position.clone().addScaledVector(axis,.7)
    }
    const contact=swing.at+impactTime
    assert.equal(batPhase(swing,contact),impactPhase)
    for(let i=0;i<=240;i++)at(swing.at+i/480)
    previous.length=0
    const before=at(contact-.0001),hit=at(contact),after=at(contact+.0001)
    const approach=hit.clone().sub(before),exit=after.sub(hit)
    assert.ok(approach.length()>.001)
    assert.ok(approach.angleTo(exit)<.01)
    assert.ok(Math.abs(approach.length()/exit.length()-1)<.02)
    assert.ok(hit.distanceTo(at(contact))<1e-8)
  }
})

test('resting bat grips keep both wrists aligned with forearms as the torso moves',()=>{
  for(const [i,bats] of ['R','L'].entries()){
    const team=teams[4+i]
    for(const stance of ['Compact','Upright','Open','Balanced']){
      const actor=player(team,true,'bat',{...team.roster[0],height:i?64:77,bats,stance},false)
      for(const showcase of [true,false])for(let j=0;j<20;j++){
        const t=j*.17
        actor.pose(t,{showcase,load:showcase?.22+.12*Math.sin(t*1.33):j/20})
        for(const label of ['leadHand','rearHand']){
          const hand=actor.body.getObjectByName(label)
          const {wrist,elbow}=hand.userData
          const cuff=new T.Vector3(0,-.044,-.012).applyQuaternion(hand.quaternion).add(hand.position)
          const forward=new T.Vector3(0,1,0).applyQuaternion(hand.quaternion)
          assert.ok(cuff.distanceTo(wrist)<1e-6)
          assert.ok(forward.angleTo(wrist.clone().sub(elbow))<Math.PI/6)
        }
      }
    }
  }
})

test('a slow walk and a sprint both plant the foot and loop without popping',()=>{
  for(const [pace,cycle] of [[1.46,1.518],[8,3.584]]){
    const step=t=>runCycle(t*Math.PI*2,pace).step(-1,cycle)
    const plant=step(0),swing=step(.5)
    assert.ok(Math.abs(step(.066).z+.066*cycle-plant.z)<1e-6)
    assert.ok(swing.y>plant.y+.09)
    for(let j=0;j<250;j++){
      const a=step(j/250),b=step((j+1)/250)
      assert.ok(Math.hypot(a.y-b.y,a.z-b.z)<.04)
      assert.ok(a.y>=.069)
    }
    assert.deepEqual(step(0),step(1))
  }
})

test('neutral cheek and side of jaw retain the selected skin colour across portrait references',()=>{
  const atlas=readFileSync(new URL('../src/data/league-faces.bin',import.meta.url))
  const mesh=(parent,geo,material)=>{
    const m=new T.Mesh(geo,material)
    parent.add(m)
    return m
  }
  for(let seed=0;seed<14;seed++){
    const parent=new T.Group(),head=new T.Group()
    head.add(parent)
    const skin=skinTones[seed%2?7:6]
    anatomicalFace({parent,mesh,seed,woman:seed>=8,skin,atlas,hair:'#38210f',facial:'Clean shave'})
    const {data,width,height}=parent.getObjectByName('League face').material.map.image
    const expected=new T.Color(skin).convertLinearToSRGB().toArray()
    for(const [x,y] of [[-49,-27],[49,-27],[74,-85],[-74,-85],[0,-145]]){
      const k=4*(Math.round((44-y)/195*(height-1))*width+Math.round((x+104)/208*(width-1)))
      const ratios=expected.map((c,i)=>data[k+i]/(255*c))
      assert.ok(Math.max(...ratios)-Math.min(...ratios)<.11)
      assert.ok(Math.min(...ratios)>.75)
    }
  }
})

test('the bat wraps around the lead shoulder and clears the head during recovery',()=>{
  for(const [i,bats] of ['L','R'].entries()){
    const team=teams[i]
    for(const power of [false,true]){
      const hitter=player(team,true,'bat',{...team.roster[0],bats,height:i?77:64,stance:i?'Open':'Compact'},false)
      const {head}=hitter,trunk=head.parent
      for(let j=0;j<=50;j++){
        hitter.pose(.82+j/100,{swing:1,power,recover:j/50,aim:[0,0]})
        const bat=hitter.batFrame()
        const axis=new T.Vector3(0,1,0).applyQuaternion(bat.quaternion)
        const tip=bat.position.clone().addScaledVector(axis,.858)
        const center=head.position.clone().multiply(trunk.scale).applyQuaternion(trunk.quaternion).add(trunk.position)
        const barrel=new T.Line3(bat.position,tip)
        const gap=barrel.closestPointToPoint(center,true,new T.Vector3()).distanceTo(center)
        assert.ok(gap>.17,'helmet clearance '+gap)
        if(j===0){
          assert.ok(axis.x<-.88&&axis.y<0&&axis.z>0)
          assert.ok(tip.y<center.y-.12)
          const joint=hitter.body.getObjectByName('rearHand').userData.elbow
          const elbow=joint.clone().sub(trunk.position).applyQuaternion(trunk.quaternion.clone().invert())
          assert.ok(elbow.z>.17,'trail elbow clear of chest')
        }
      }
    }
  }
})

import {availableSwing,swingNames,swingStyle} from '../src/swing-styles.js'

test('swing profiles stay on their batting side, including after a switch in the editor',()=>{
  assert.equal(swingNames.length,6)
  for(const hand of ['R','L']){
    const options=swingNames.filter(name=>availableSwing(hand,name))
    assert.equal(options.length,hand==='R'?2:4)
    for(const name of [...swingNames,'Classic','Leg kick','Toe tap','Quiet hands']){
      assert.equal(swingStyle(hand,name).hand,hand)
    }
  }
})

test('the compact stroke coasts into a shoulder finish without accelerating a second time',()=>{
  const team=teams[1]
  const actor=player(team,true,'bat',{...team.roster[9],battingStyle:'Compact drive',bats:'R'},false)
  for(const power of [false,true]){
    const move={at:0,duration:impactTime,power}
    let last,previous=Infinity,peak=0
    for(let i=0;i<=90;i++){
      const time=impactTime+i/200
      actor.pose(time,{swing:batPhase(move,time),power,aim:[0,0]})
      const tip=new T.Vector3(0,.858,0).applyQuaternion(actor.batFrame().quaternion).add(actor.batFrame().position)
      peak=Math.max(peak,tip.y)
      if(last){
        const speed=tip.distanceTo(last)*200
        if(i>25)assert.ok(speed<=previous+.2,'late acceleration at '+time)
        previous=speed
      }
      last=tip
    }
    assert.ok(peak<1.8)
    assert.ok(previous<.01)
  }
})

test('planted feet stay within anatomical reach and retain rear knee flexion through the wrap',()=>{
  for(const hand of ['R','L']){
    const team=teams[1]
    const hitter=player(team,true,'bat',{...team.roster[9],model:'woman',height:70,weight:179,bats:hand,
      battingStyle:hand==='R'?'Compact drive':'Flowing arc'},false)
    const pelvis=hitter.body.children[0]
    const scale=1-2*.0254*.61
    for(const swing of [-1,.12,.25,.35,.45,.6,.75,.9,1]){
      hitter.pose(.48,{swing,load:swing>=0&&swing<.25?1:0})
      for(const sign of [-1,1]){
        const joint=new T.Vector3(sign*.092,-.032,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
        const foot=hitter.body.getObjectByName(sign<0?'rearCleat':'leadCleat')
        const reach=joint.distanceTo(foot.position)/(.894*scale)
        assert.ok(reach<1)
        if(sign<0)assert.ok(reach<.975)
      }
    }
  }
})

// Test the packaged take, which differs from the optional local batting clip.
test('the six swings unwind without flipping either hand or crossing the torso',()=>{
  const team=teams[1]
  for(const model of ['woman','man'])for(const [i,battingStyle] of swingNames.entries()){
    const hitter=player(team,true,'bat',{...team.roster[9],model,height:model==='woman'?70:75,
      bats:i<2?'R':'L',battingStyle},false)
    const chest=hitter.head.parent
    const palms=['rearHand','leadHand'].map(k=>hitter.body.getObjectByName(k))
    const prior=palms.map(()=>new T.Quaternion())
    const turn=new T.Quaternion(),inv=new T.Quaternion()
    const swing={at:.35,duration:impactTime}
    for(let n=0;n<=464;n++){
      const t=n/240,recovery=T.MathUtils.smoothstep(t,1.08,1.93)
      hitter.pose(t,{swing:batPhase(swing,t),load:T.MathUtils.clamp((.60-t)/.21,0,1),recover:recovery})
      if(n)assert.ok(turn.angleTo(chest.quaternion)<.16,'chest jump at '+t)
      turn.copy(chest.quaternion)
      inv.copy(turn).invert()
      for(const [j,hand] of palms.entries()){
        if(n)assert.ok(prior[j].angleTo(hand.quaternion)<.27,battingStyle+' wrist jump at '+t)
        prior[j].copy(hand.quaternion)
        const {wrist,elbow}=hand.userData
        const cuff=new T.Vector3(0,-.044,-.012).applyQuaternion(hand.quaternion).add(hand.position)
        assert.ok(cuff.distanceTo(wrist)<1e-6)
        for(const f of [0,.25,.5,.75,1]){
          const p=elbow.clone().lerp(wrist,f).sub(chest.position).applyQuaternion(inv)
          if(p.y>0&&p.y<.44)assert.ok(Math.hypot(.84*p.x,p.z)>.16,battingStyle+' forearm inside torso at '+t)
        }
      }
    }
  }
})

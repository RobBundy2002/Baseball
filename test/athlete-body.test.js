import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {articulatedHand} from '../src/athlete-rig.js'
import {player} from '../src/player.js'
import {anatomicalFace} from '../src/athlete-face.js'
import {teams} from '../src/data/teams.js'
import {fittedLimbs,fittedTorso} from '../src/athlete-body.js'
import {uniformWear} from '../src/player-uniform.js'

test('jersey remains anchored to the waist while the neck follows the head',()=>{
  const trunk=new T.Group(),pelvis=new T.Group(),head=new T.Group()
  trunk.add(head)
  const mesh=(parent,geo)=>{
    const m=new T.Mesh(geo)
    parent.add(m)
    return m
  }
  const {uniform,updateNeck}=fittedTorso({trunk,pelvis,head,mesh,wear:uniformWear({},7),
    cloth:'#fff',ink:'#111',trim:'#eee',skin:'#ba8',pants:'#fff',woman:true})
  const neck=trunk.getObjectByName('Neck').geometry
  const vertex=(g,i)=>new T.Vector3().fromBufferAttribute(g.attributes.position,i)
  const waist=vertex(uniform.geometry,18)
  const jaw=vertex(neck,neck.attributes.position.count-4)
  for(const f of [0,.25,.5,.75,1,.2,0]){
    pelvis.rotation.y=.58*f
    trunk.rotation.set(.95*f,1.14*f,-.31*f,'YXZ')
    head.rotation.set(-.83*f,-.91*f,.22*f)
    updateNeck()
    const hem=vertex(uniform.geometry,18).applyMatrix4(trunk.matrix)
    assert.ok(hem.distanceTo(waist.clone().applyMatrix4(pelvis.matrix))<1e-6)
    const target=jaw.clone().sub(head.position).applyQuaternion(head.quaternion).add(head.position)
    assert.ok(target.distanceTo(vertex(neck,neck.attributes.position.count-4))<1e-6)
    for(const g of [uniform.geometry,neck])assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
})

test('all playing roles bind the shared GLB including the distant fielding rig',()=>{
  for(const [i,role] of ['bat','pitch','catch','glove','run','lineup','relief','official'].entries()){
    const team=teams[i]
    const actor=player(team,true,role==='official'?'lineup':role,
      {...team.roster[0],model:i%2?'woman':'man',official:role==='official'},false)
    const bodies=actor.body.children.filter(m=>m.userData.sharedAthlete)
    assert.equal(bodies.length,1)
    const [body]=bodies
    assert.equal(body.name,'League performance mesh')
    assert.equal(body.visible,true)
    assert.ok(body.geometry.attributes.position.count>10000)
    assert.ok(body.material.map&&body.material.normalMap)
    assert.equal(body.skeleton.bones.length,19)
    assert.ok(body.skeleton.getBoneByName('LeadForearmTwist'))
    assert.ok(!actor.root.getObjectByName('Tailored jersey'))
    const bones=()=>{
      actor.root.updateMatrixWorld(true)
      body.skeleton.update()
      return body.skeleton.boneMatrices.slice()
    }
    actor.pose(0)
    const before=bones()
    actor.pose(.5,{wind:.5,speed:1,swing:.5,throwing:.5})
    const after=bones()
    assert.ok(after.every(Number.isFinite))
    assert.notDeepEqual(after,before)
  }
})

test('an individual trouser fit moves only the back panel below the belt',()=>{
  function sample(seatDepth){
    const body=new T.Group()
    const {leg}=fittedLimbs({body,pelvis:new T.Group(),trunk:new T.Group(),
      mesh:(parent,geo)=>{const m=new T.Mesh(geo);parent.add(m);return m},
      wear:uniformWear({},1),side:1,frame:0,detail:false,seatDepth,
      cloth:'#fff',pants:'#fff',trim:'#eee',ink:'#111',sleeve:'#eee',leather:'#444'})
    leg(...[-.032,-.47,-.91].map(y=>new T.Vector3(.092,y,0)))
    return body.getObjectByName('Baseball trousers').geometry.attributes.position
  }
  const base=sample(0),fitted=sample(.02)
  let extension=0
  for(let i=0;i<base.count;i++){
    const a=new T.Vector3().fromBufferAttribute(base,i)
    const b=new T.Vector3().fromBufferAttribute(fitted,i)
    if(a.z>=0||a.y>0||a.y<-.22)assert.deepEqual(a,b)
    extension=Math.max(extension,a.z-b.z)
  }
  assert.ok(extension>.010&&extension<=.02)
})

test('rear trouser panels stay with the pelvis through the knee lift and follow-through',()=>{
  for(const side of [-1,1]){
    const pelvis=new T.Group(),body=new T.Group()
    const {leg}=fittedLimbs({body,pelvis,trunk:new T.Group(),
      mesh:(parent,geo)=>{const m=new T.Mesh(geo);parent.add(m);return m},
      wear:uniformWear({},2),side,frame:0,detail:false,seatDepth:.027,
      cloth:'#fff',pants:'#fff',trim:'#eee',ink:'#111',sleeve:'#eee',leather:'#444'})
    const {position,uv}=body.getObjectByName('Baseball trousers').geometry.attributes
    const panel=[]
    for(let i=0;i<uv.count;i++){
      if(uv.getY(i)>.87&&uv.getY(i)<.95&&Math.abs(uv.getX(i)-.75)<.085)panel.push(i)
    }
    assert.ok(panel.length>3)
    let reference
    for(const [yaw,tilt,angle] of [[0,0,0],[-1.14,0,1.61],[.5,.68,-.97],[0,0,0]]){
      pelvis.rotation.set(tilt,yaw,0,'YXZ')
      const hip=new T.Vector3(side*.092,-.032,0).applyQuaternion(pelvis.quaternion)
      const knee=new T.Vector3(0,-.45*Math.cos(angle),.45*Math.sin(angle)).applyQuaternion(pelvis.quaternion).add(hip)
      leg(hip,knee,knee.clone().add(new T.Vector3(0,-.45,0)))
      const inverse=pelvis.quaternion.clone().invert()
      const sample=panel.map(i=>new T.Vector3().fromBufferAttribute(position,i).applyQuaternion(inverse))
      reference??=sample
      sample.forEach((p,i)=>assert.ok(p.distanceTo(reference[i])<.001))
    }
  }
})

test('hand grips mirror across the wrist and retain finite skin normals',()=>{
  for(const woman of [false,true]){
    const hands=[-1,1].map(side=>{
      const parent=new T.Group()
      const grip=articulatedHand(parent,(p,g)=>{const mesh=new T.Mesh(g);p.add(mesh);return mesh},
        woman,side,'#b97652',false)
      const model=parent.getObjectByName('Articulated hand')
      const geo=model.geometry
      grip(1)
      assert.equal(model.morphTargetInfluences[0],1)
      assert.ok(geo.morphAttributes.normal[0].array.every(Number.isFinite))
      assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
      const rest=geo.attributes.position,closed=geo.morphAttributes.position[0]
      assert.ok(rest.array.some((v,i)=>Math.abs(v-closed.array[i])>.032))
      return closed
    })
    for(let i=0;i<hands[0].count;i++){
      assert.ok(Math.abs(hands[0].getX(i)+hands[1].getX(i))<1e-6)
      assert.equal(hands[0].getY(i),hands[1].getY(i))
      assert.equal(hands[0].getZ(i),hands[1].getZ(i))
    }
  }
})

test('both trouser panels share one continuous rear contour and shading through leg lift',()=>{
  const pelvis=new T.Group()
  pelvis.rotation.set(.31,-1.08,0,'YXZ')
  const inverse=pelvis.quaternion.clone().invert()
  const panels=[-1,1].map(side=>{
    const body=new T.Group()
    const {leg}=fittedLimbs({body,pelvis,trunk:new T.Group(),
      mesh:(parent,geo)=>{const m=new T.Mesh(geo);parent.add(m);return m},
      wear:uniformWear({},3),side,frame:0,detail:false,woman:true,seatDepth:.027,
      cloth:'#fff',pants:'#fff',trim:'#eee',ink:'#111',sleeve:'#eee',leather:'#444'})
    const hip=new T.Vector3(side*.092,-.032,0).applyQuaternion(pelvis.quaternion)
    const limb=new T.Vector3(0,side<0?-.45:0,side<0?0:.45)
    const knee=hip.clone().add(limb.applyQuaternion(pelvis.quaternion))
    leg(hip,knee,knee.clone().add(new T.Vector3(0,-.45,0)))
    const {position,normal,uv}=body.getObjectByName('Baseball trousers').geometry.attributes
    const panel=[]
    for(let i=0;i<uv.count;i++){
      const t=(1-uv.getY(i))*2.16-.14
      if(t<0||t>.16||Math.abs(uv.getX(i)-.75)>1e-5)continue
      const center=new T.Vector3().fromBufferAttribute(position,i).applyQuaternion(inverse)
      const next=new T.Vector3().fromBufferAttribute(position,i-side).applyQuaternion(inverse)
      assert.ok(center.z<=next.z)
      panel.push({center,shade:new T.Vector3().fromBufferAttribute(normal,i)})
    }
    return panel
  })
  assert.ok(panels[0].length>=2)
  panels[0].forEach(({center,shade},i)=>{
    assert.ok(center.distanceTo(panels[1][i].center)<1e-6)
    assert.ok(shade.distanceTo(panels[1][i].shade)<1e-5)
  })
})

test('detailed heads keep the collar in trunk space while the eyes and jaw turn',()=>{
  for(const woman of [true,false]){
    const head=new T.Group(),face=new T.Group()
    head.scale.set(.74,.81,.77)
    face.scale.set(1.05,.97,1)
    head.add(face)
    const animate=anatomicalFace({parent:face,seed:4173,skin:'#bb8960',hair:'#38210f',woman,
      mesh:(parent,geometry,material)=>{
        const model=new T.Mesh(geometry,material)
        parent.add(model)
        return model
      }})
    const skull=head.getObjectByName('League face')
    const {position,normal,uv}=skull.geometry.attributes
    const point=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(skull.matrixWorld)
    const eyes=face.children.filter(c=>c.name==='Eye')
    assert.equal(eyes.length,2)
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
    animate(0,0)
    animate.bindNeck()
    head.updateMatrixWorld(true)
    const collar=point(position.count-1),open=eyes[0].scale.y
    const focus=eyes[0].getWorldPosition(new T.Vector3())
    for(const turn of [-1.42,.62,1.51,0]){
      head.rotation.set(-.56,turn,.31,'YXZ')
      animate(1,1,.12,.6)
      animate.bindNeck()
      head.updateMatrixWorld(true)
      assert.ok(point(position.count-1).distanceTo(collar)<1e-6)
      assert.ok(eyes[0].getWorldPosition(new T.Vector3()).distanceTo(focus)>.01)
      assert.ok(eyes[0].scale.y<open*.2)
      assert.deepEqual(skull.morphTargetInfluences,[1,1,.6,0])
      assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
    }
  }
})

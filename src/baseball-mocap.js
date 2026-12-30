import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion()
const {clamp,smoothstep:smooth,lerp}=T.MathUtils
const clips=new Map(),mixamo=new Set()
const asset=new URL('./data/athletes/baseball-motion.glb',import.meta.url)
const loader=new GLTFLoader()
async function register(bytes,local=false){
  const file=await loader.parseAsync(bytes,'')
  for(const clip of file.animations){
    if(local)mixamo.add(clip.name)
    clips.set(clip.name,clip)
  }
}
if(typeof window!=='undefined'){
  await register(await (await fetch(asset)).arrayBuffer())
  if(import.meta.env?.DEV){
    try{
      const response=await fetch(import.meta.env.BASE_URL+'local-baseball.glb',{
        mode:'same-origin',headers:{'X-Local-Roster':'1'},cache:'no-store'})
      if(response.ok&&response.headers.get('Content-Type')==='model/gltf-binary')
        await register(await response.arrayBuffer(),true)
    }catch(error){console.warn('Optional private motion unavailable',error)}
  }
}else if(typeof process!=='undefined'&&process.versions?.node){
  const fs='node:fs/promises'
  await register(new Uint8Array(await (await import(/* @vite-ignore */fs)).readFile(asset)).buffer)
}
export const motionSource=name=>mixamo.has(name)?'Mixamo':'CMU'
const parts=['Thigh','Shin','Arm','Forearm']
const sides=['Rear','Lead']
// Independent player-space FK controls. The fitted GLB uses different rest
// axes per body, so the last step solves the player's own segment lengths.
export function motionRig(){
  const root=new T.Group(),bones={}
  root.name='Retargeted motion'
  for(const name of ['Chest','Pelvis',...sides.flatMap(s=>[...parts,'Palm'].map(p=>s+p))]){
    const bone=new T.Bone()
    bone.name=name
    bones[name]=bone
    root.add(bone)
  }
  const mixer=new T.AnimationMixer(root)
  const actions=new Map()
  function actionFor(name){
    if(!actions.has(name)){
      const action=mixer.clipAction(clips.get(name)).play()
      action.paused=true
      action.enabled=false
      actions.set(name,action)
    }
    return actions.get(name)
  }
  let previous=[]
  function sample(...layers){
    // Random access for the replay scrubber. Blend on the simulation clock
    // so a frame is identical whether approached from the front or back.
    for(const action of previous)action.enabled=false
    previous=[]
    for(const [name,phase,weight=1] of layers){
      if(weight<=0)continue
      const action=actionFor(name)
      action.enabled=true
      action.time=clamp(phase,0,1)*(action.getClip().duration-1e-6)
      action.setEffectiveWeight(weight)
      previous.push(action)
    }
    mixer.update(0)
    const rot=new T.Euler().setFromQuaternion(bones.Chest.quaternion,'YXZ')
    return {lean:rot.x,turn:rot.y,tilt:rot.z,yaw:bones.Pelvis.rotation.y,
      limbs:sides.map(s=>parts.map(k=>V(0,-1,0).applyQuaternion(bones[s+k].quaternion))),
      palms:sides.map(s=>bones[s+'Palm'].quaternion.clone())}
  }
  return {root,sample,prepare:names=>names.forEach(actionFor)}
}
export function battingTake(rig,t,s,load,recover){
  const mx=mixamo.has('Swing')
  const ready=(1-smooth(s,0,.15))*(1-load)
  const weight=(1-recover)*(1-ready)
  // Frame 0 is the matched idle. Advance through the recorded gather,
  // strike (84.4) and one-handed follow-through (104) in that order.
  const frame=mx?84.4+(s-.45)*(s<.45?43:35.63):35+(s-.45)*42
  const phase=mx?(frame-65.05*(1-load)*(1-smooth(s,0,.19)))/104:frame/59
  const m=rig.sample(['Idle_Stance',t/1.5%1,1-weight],['Swing',phase,weight])
  if(recover>0&&recover<1&&ready<1){
    // The recorded limbs are in player space. Cross-fading them there while
    // the chest unwinds takes the shortest path straight through the ribs.
    // Interpolate directions and palms relative to the moving shoulders.
    const strike=rig.sample(['Swing',phase])
    const idle=rig.sample(['Idle_Stance',t/1.5%1])
    if(!mx){
      // The CMU wrap ends just past a half turn from idle. Quaternion
      // shortest-path interpolation would continue turning through the
      // backstop. Unwind the torso along its original batting-side arc.
      m.turn=lerp(clamp(strike.turn,-.63,2.36),idle.turn,recover)
      m.yaw=lerp(strike.yaw,idle.yaw,recover)
      m.lean=lerp(strike.lean,idle.lean,recover)
      m.tilt=lerp(strike.tilt,idle.tilt,recover)
    }
    const chest=pose=>Q().setFromEuler(new T.Euler(pose.lean,pose.turn,pose.tilt,'YXZ'))
    const from=chest(strike).invert(),to=chest(idle).invert(),now=chest(m)
    for(const i of [0,1]){
      for(const joint of [2,3]){
        const a=strike.limbs[i][joint].applyQuaternion(from)
        const b=idle.limbs[i][joint].applyQuaternion(to)
        const rotation=Q().setFromUnitVectors(a,b)
        m.limbs[i][joint].copy(a).applyQuaternion(Q().slerp(rotation,1-weight)).applyQuaternion(now)
      }
      m.palms[i].copy(strike.palms[i]).premultiply(from)
        .slerp(idle.palms[i].premultiply(to),1-weight).premultiply(now)
    }
  }
  m.adobe=mx
  m.weight=weight
  // Both takes contain a one-handed finish. Use the lead hand's knuckle
  // axis as the barrel reference throughout, including after top-hand release.
  if(mx)m.barrel=V(-1,0,0).applyQuaternion(m.palms[1])
  return m
}
export function deliveryTake(rig,clock,field,distance=50){
  // Trim the long wind-back on a quick feed, preserve the exact release
  // frame and ease back onto the recorded follow-through.
  const compact=field?1-smooth(distance,7,34):0
  const gather=clock+.19*compact*(1-smooth(clock,0,.85))
  const name=field?'Throw':'Pitch_Windup',mx=mixamo.has(name)
  if(field&&mx){
    // The trimmed fielding clip reaches the release target at frame 31.
    const frame=clock<1?31*gather:31+Math.min(50,(clock-1)*32)
    const m=rig.sample(['Throw',frame/81])
    m.weight=smooth(clock,0,.29+.09*compact)*(1-smooth(clock,1.83-.37*compact,2.54-.34*compact))
    m.adobe=true
    m.field=true
    return m
  }
  const release=mx?94:74,at=field?41:release
  const duration=field?61:mx?130:104
  // The fielder has already gathered. Start at separation and release
  // on the forward sweep, before the recorded pitcher's long deceleration.
  const strike=mx?at-1.6:at
  const frame=clock<1?strike*(field?gather:clamp((clock-.12)/.88,0,1)):
    strike+(clock-1)*(field?36:63)
  const m=rig.sample([name,frame/duration])
  m.weight=field?smooth(clock,0,.32)*(1-smooth(clock,1.28,1.86)):
    smooth(clock,.05,.34)*(1-smooth(clock,1.42,2.12))
  m.adobe=mx
  if(mx){
    const turn=m.turn
    m.turn=turn*.78
    m.yaw*=.71
    const yaw=Q().setFromAxisAngle(V(0,1,0),(m.turn-turn)*(1-smooth(clock,.68,.97)))
    m.limbs.forEach(([,,u,f],i)=>{
      u.applyQuaternion(yaw);f.applyQuaternion(yaw)
      m.palms[i].premultiply(yaw)
    })
  }
  return m
}

const cosLimit=Math.cos(145*Math.PI/180)
const plane=(p,n)=>p.addScaledVector(n,-p.dot(n))
const cross=(a,b)=>V().crossVectors(a,b)
const basis=(x,y)=>Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,cross(x,y)))
function elbowAt(a,b,pole,u,l){
  const ray=b.clone().sub(a)
  const min=Math.sqrt(u*u+l*l+2*u*l*cosLimit)
  if(ray.lengthSq()<1e-10)ray.z=1e-4
  ray.clampLength(min+.00001,u+l-.0003)
  b.copy(a).add(ray)
  const d=ray.length(),h=(d*d+u*u-l*l)/(2*d)
  ray.normalize()
  const bend=plane(pole.clone(),ray)
  // When a straightening arm makes its pole ambiguous, blend toward a
  // stable elbow plane before normalization can amplify capture noise.
  const fallback=plane(Math.abs(ray.y)<.93?V(0,-1,.12):V(0,0,-1),ray)
  bend.addScaledVector(fallback,.14*(1-smooth(bend.length(),.01,.16)))
  if(bend.lengthSq()<1e-7)bend.copy(fallback)
  return a.clone().addScaledVector(ray,h).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,u*u-h*h)))
}
// Swing/twist separation. Never use Euler angles for the wrist, including
// during a direction reversal. The flexion cone is measured at the ulna.
function limited(q,fore){
  const finger=V(0,1,0).applyQuaternion(q)
  const theta=finger.angleTo(fore)
  if(theta>Math.PI/4){
    const correction=Q().setFromUnitVectors(finger,fore)
    q.premultiply(Q().slerp(correction,1-Math.PI/(4*theta))).normalize()
  }
  return q
}
export function freeArm(shoulder,target,pole,upper,lower,palm,ball,release,weight,index){
  // 'target' is the ball center while holding it, otherwise the palm.
  const elbow=elbowAt(shoulder,target.clone(),pole,upper,lower+.045+.052*ball)
  const axis=target.clone().sub(elbow).normalize()
  const side=V(index?-1:1,0,.19).projectOnPlane(axis).normalize()
  const q=basis(cross(axis,side),axis)
  if(palm){
    const orientation=limited(palm.clone(),axis)
    if(weight>=.83)q.copy(orientation)
    else q.slerp(orientation,smooth(weight,0,.83))
  }
  const offset=V(0,.044+.052*ball,.012+.048*ball)
  let wrist,e,fore
  for(let i=0;i<3;i++){
    wrist=target.clone().sub(offset.clone().applyQuaternion(q))
    e=elbowAt(shoulder,wrist,pole,upper,lower)
    fore=wrist.clone().sub(e).normalize()
    limited(q,fore)
  }
  if(release){
    const corrected=target.clone().sub(offset.clone().applyQuaternion(q))
    const shift=corrected.sub(wrist).multiplyScalar(release)
    wrist.add(shift);e.add(shift);shoulder.add(shift)
  }
  const position=V(0,.044,.012).applyQuaternion(q).add(wrist)
  target.copy(position).addScaledVector(V(0,.052,.048).applyQuaternion(q),ball)
  return {shoulder,elbow:e,wrist,position,q}
}
// The CMU skeleton has no finger markers. Solve each elbow on the
// intersection of the upper-arm and forearm spheres, keeping the knuckle
// axis parallel to the shaft. The wrist socket stays at the glove cuff.
export function batArms(sockets,fists,poles,handle,upper,lower,guide,rest,wrap=0){
  return fists.map((position,i)=>{
    const x=handle.clone().multiplyScalar(i?-1:1)
    const shoulder=sockets[i],pole=poles[i]
    const rough=elbowAt(shoulder,position.clone(),pole,upper,lower+.044)
    const bias=plane(guide[i].clone(),x).normalize()
    const projected=plane(position.clone().sub(rough),x)
    // Where the forearm and handle become parallel, a projected
    // forearm alone has no stable roll. Follow the paired grip instead.
    const y=projected.addScaledVector(bias,.061+.166*wrap).normalize()
    const q=basis(x,y)
    const wrist=V(0,-.044,-.012).applyQuaternion(q).add(position)
    const span=position.clone().sub(shoulder)
    const min=Math.sqrt(upper*upper+lower*lower+2*upper*lower*cosLimit)+.0001
    const reach=span.clone().clampLength(min+.044,upper+lower+.028)
    shoulder.add(span.sub(reach).clampLength(0,.035))
    const limit=lerp(.78,.50,rest)
    const bend=pole.clone().normalize()
    let elbow
    for(let step=0;step<8;step++){
      wrist.set(0,-.044,-.012).applyQuaternion(q).add(position)
      elbow=elbowAt(shoulder,wrist.clone(),bend,upper,lower)
      const unit=wrist.clone().sub(elbow).normalize()
      const theta=unit.angleTo(y)
      const weight=smooth(theta,limit-.14,limit+.21)*(1-.76*wrap)
      if(weight===0)break
      const axis=wrist.clone().sub(shoulder).normalize()
      const err=unit.clone().sub(y)
      const direction=plane(elbow.clone().sub(shoulder),axis).normalize()
      const delta=plane(plane(err,axis),direction)
      bend.copy(direction).addScaledVector(delta,.61*weight).normalize()
      if(step<7){
        const wanted=plane(unit,x)
        y.addScaledVector(wanted,.38*weight*(1-wrap)).normalize()
        q.copy(basis(x,y))
      }
    }
    const fore=wrist.clone().sub(elbow).normalize()
    return {shoulder,elbow,wrist,position,q:limited(q.clone(),fore),grip:q,knuckles:q}
  })
}

// Use the measured elbow plane with the target player's own fixed lengths.
// Only the bat and ball targets are constrained to game coordinates.
export function recordedSwing(take,sockets,fists,poles,upper,lower,release){
  return [1,0].map(i=>{
    const position=fists[i],shoulder=sockets[i]
    const [,,u,f]=take.limbs[i]
    const q=take.palms[i].clone()
    const along=fists[0].clone().sub(fists[1]).normalize()
    const grip=q.clone()
    // Align knuckles to the corrected shaft before solving either wrist.
    const axis=V(i?-1:1,0,0).applyQuaternion(q)
    const correction=Q().setFromUnitVectors(axis,along)
    grip.premultiply(correction)
    q.slerp(grip,i?1:1-release)
    const anchor=shoulder.clone()
    if(!i){
      const open=shoulder.clone().addScaledVector(u,upper).addScaledVector(f,lower)
      position.lerp(open.add(V(0,.044,.012).applyQuaternion(q)),release)
    }
    // The cuff is the end of the forearm. Solve the lead hand first,
    // then move the bat and both grip targets by the same residual. Never
    // leave the hand behind when the reach or flexion limit is active.
    let elbow,wrist
    for(let k=0;k<8;k++){
      wrist=position.clone().add(V(0,-.044,-.012).applyQuaternion(q))
      // Scapular travel is bounded even at the corners of the zone.
      const reach=wrist.clone().sub(anchor)
      const shift=clamp(reach.length()-upper-lower+.0004,0,i?.023:.031)
      shoulder.copy(anchor).addScaledVector(reach.normalize(),shift)
      elbow=elbowAt(shoulder,wrist,poles[i],upper,lower)
      limited(q,wrist.clone().sub(elbow).normalize())
    }
    const palm=wrist.clone().add(V(0,.044,.012).applyQuaternion(q))
    if(i)fists[0].add(palm.clone().sub(position))
    position.copy(palm)
    return {shoulder,wrist,elbow,position,q,grip:i?grip:null,knuckles:q}
  }).reverse()
}

import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Private A-pose, Y up and +Z toward the camera. The source mesh is never
// serialized with the roster. Each pose gets independent bone transforms.
const v=(...p)=>new T.Vector3(...p)
const down=v(0,-1,0)
const smooth=T.MathUtils.smoothstep
const scale=.956,hipY=1.033
const at=(x,y,z)=>v(x,y-hipY,z-.014).multiplyScalar(scale)
const origin=v(0,0,0)
const headBase=at(0,1.607,-.004)
function layout(type){
const woman=type==='woman'
const limbs=[-1,1].map(s=>type?[
  at(s*.105,.986,.014),at(s*.136,.568,.016),at(s*(woman?.157:.188),.095,-.018),
  at(s*(woman?.184:.207),1.46,.025),at(s*(woman?.329:.366),1.218,.014),at(s*(woman?.438:.472),1.036,.056)
]:[
  at(s*.102,.986,.014),at(s*.133,.568,.022),at(s*.173,.095,-.019),
  at(s*.178,1.447,.024),at(s*.326,1.201,.014),at(s*.448,1.023,.061)
])
return [origin,origin,origin,origin,headBase,...limbs.flat(),limbs[0][4],limbs[1][4]]
}
function skin(source,type){
  const woman=type==='woman'
  const geo=source.clone()
  geo.computeBoundingBox()
  const box=geo.boundingBox
  const size=box.getSize(v())
  if(Math.abs(size.x/size.y-.58)>.06||size.z/size.y>.32||!geo.index)throw Error('Unsupported bind pose')
  geo.translate(-box.getCenter(v()).x,-box.min.y,0)
  geo.scale(...Array(3).fill(1.902/size.y))
  const pos=geo.attributes.position,n=pos.count
  const ids=new Uint16Array(n*4),weights=new Float32Array(n*4)
  const hands=new Int8Array(n),sleeve=new Float32Array(n)
  for(let i=0;i<n;i++){
    const raw=pos.getX(i),x=Math.abs(raw),y=pos.getY(i),z=pos.getZ(i)+(type?(woman?.05:.04):0)
    const base=raw<0?5:11
    const put=(id,w)=>{
      if(w<=0)return
      let k=i*4
      while(weights[k]>0&&ids[k]!==id)k++
      if(k>=i*4+4)throw Error('Too many skin weights')
      ids[k]=id;weights[k]+=w
    }
    // Split the sleeves along the armpit crease and blend across the yoke.
    const seam=(type?woman?.17:.207:.164)+.44*Math.max(0,1.32-y)
    const arm=smooth(y,.65,.75)*(1-smooth(y,1.46,1.565))*
      smooth(x,seam-.042*smooth(y,1.28,1.4),seam+.014+.079*smooth(y,1.30,1.42))
    sleeve[i]=arm
    if(arm){
      const elbow=smooth(.54*(x-(type&&!woman?.366:.326))-.84*(y-1.201),-.068,.068)
      const wrist=.54*(x-(type?woman?.438:.472:.448))-.84*(y-(type?1.036:1.023))
      const hand=smooth(wrist,-.032,.027)
      put(base+3,arm*(1-elbow));put(base+4,arm*(elbow-hand));put(base+5,arm*hand)
      if(wrist>.013)hands[i]=raw<0?-1:1
    }
    const rest=1-arm
    if(y<1.055){
      const leg=(1-smooth(y,.838,1.055))*(.35+.65*smooth(x,0,.084))
      const knee=1-smooth(y,.484,.642),foot=1-smooth(y,.087,.17)
      put(0,rest*(1-leg));put(base,rest*leg*(1-knee))
      put(base+1,rest*leg*(knee-foot));put(base+2,rest*leg*foot)
    }else if(y>1.48){
      const neck=smooth(y,1.556,1.666)
      const hair=smooth(-z,.077,.138)
      const head=T.MathUtils.lerp(neck,smooth(y,1.513,1.68),hair)
      put(3,rest*(1-head));put(4,rest*head)
    }else{
      const t=3*smooth(y,1.10,1.396)
      const j=Math.min(2,Math.floor(t))
      put(j,rest*(1-t+j));put(j+1,rest*(t-j))
    }
    const p=at(raw,y,z)
    // Project only the generated visor onto a rounded scalp. The eyes
    // and brow below the visor must remain in the original bind pose.
    // The private scan includes a rigid visor. Tuck its vertices inside
    // the new fitted crown at load time, leaving the source file intact.
    if(!type&&p.y>.688&&(p.y>.706||p.z>.048)){
      const front=p.z>.048&&p.y>.693
      const k=front?1:smooth(p.y,.706,.73)
      const r=Math.max(1,Math.hypot(p.x/.081,(p.z+.009)/.094,(Math.max(p.y-.729,0))/.081))
      const fit=1+k*(1/r-1)
      p.x*=fit;p.z=(p.z+.009)*fit-.009
      if(front)p.y=Math.max(p.y,.718)
      if(p.y>.729)p.y=.729+(p.y-.729)*fit
    }
    if(type&&p.y>.718){
      const t=p.z>.112?1:smooth(p.y,.718,.735)
      const width=woman?.087:.082
      const length=woman?.098:.095
      p.y-=.006*smooth(p.y,.75,.82)
      const h=Math.max(0,(p.y-.738)/.091)
      const radius=Math.sqrt(Math.max(.001,1-h*h))
      const r=Math.max(.001,Math.hypot(p.x/width,(p.z-.006)/length))
      const k=1+t*(radius/r-1)
      p.x*=k
      p.z=.006+(p.z-.006)*k
      if(p.z>.064){
        const front=.006+length*Math.sqrt(Math.max(.01,radius*radius-(p.x/width)**2))
        p.z=Math.min(p.z,front)
      }
      const normal=v(p.x/width,h,(p.z-.006)/length).normalize()
      const smoothNormal=v().fromBufferAttribute(geo.attributes.normal,i).lerp(normal,t).normalize()
      geo.attributes.normal.setXYZ(i,smoothNormal.x,smoothNormal.y,smoothNormal.z)
    }
    pos.setXYZ(i,p.x,p.y,p.z)
  }
  geo.setAttribute('sleeveWeight',new T.BufferAttribute(sleeve,1))
  geo.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  geo.computeBoundingSphere()
  return {geo,hands}
}

export async function loadUniform(buffer,type){
  const bind=layout(type)
  const manager=new T.LoadingManager()
  manager.setURLModifier(url=>{
    if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('Only embedded textures allowed')
    return url
  })
  const loader=new GLTFLoader(manager)
  if(typeof window==='undefined')loader.register(()=>({
    name:'HeadlessTexture',loadTexture:()=>Promise.resolve(new T.Texture())
  }))
  const file=await loader.parseAsync(buffer,'')
  const model=file.scene.getObjectByProperty('isMesh',true)
  if(!model?.material.map||!model.material.normalMap)throw Error('Missing embedded texture')
  const {geo,hands}=skin(model.geometry,type)
  const mat=model.material
  mat.side=T.FrontSide
  mat.normalScale.setScalar(.68)
  mat.metalness=0
  mat.map.anisotropy=4
  // Only skin weights and the index change on articulated players. Share the
  // full-resolution positions, normals and UVs with the uncut uniform.
  const gloves=new T.BufferGeometry(),tri=[],indices=geo.index.array
  for(const [name,attr] of Object.entries(geo.attributes)){
    gloves.setAttribute(name,name==='skinWeight'||name==='skinIndex'?attr.clone():attr)
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(!hands[a]||!hands[b]||!hands[c])tri.push(a,b,c)
  }
  gloves.setIndex(tri)
  // Split forearm influence along the ulna. Keep the four-weight budget
  // and leave the spectator geometry on its original binding.
  const {skinIndex:ids,skinWeight:weights,position:positions}=gloves.attributes
  for(let i=0;i<positions.count;i++){
    const j=positions.getX(i)<0?9:15
    const p=v().fromBufferAttribute(positions,i).sub(bind[j])
    const axis=v().subVectors(bind[j+1],bind[j])
    const blend=smooth(p.dot(axis)/axis.lengthSq(),.08,.98)
    if(!blend)continue
    let slot=-1,free=-1
    for(let k=i*4;k<i*4+4;k++){
      if(!weights.array[k])free=k
      else if(ids.array[k]===j)slot=k
    }
    if(slot<0||free<0)continue
    ids.array[free]=j===9?17:18
    weights.array[free]=weights.array[slot]*blend
    weights.array[slot]*=1-blend
  }
  function bindMesh(geometry,material,kit){
    const player=new T.SkinnedMesh(geometry,material)
    player.userData.sharedAthlete=true
    if(type)player.userData.kitMap=kit.shirt
    player.name=type?'League performance mesh':'Private performance mesh'
    // A conservative bound avoids CPU skinning for culling and includes dives.
    player.boundingSphere=new T.Sphere(v(0,.92,0),2.24)
    player.frustumCulled=true;player.castShadow=true;player.receiveShadow=true
    const bones=bind.map((p,i)=>{
      const bone=new T.Bone()
      bone.name=i===17?'RearForearmTwist':i===18?'LeadForearmTwist':'Uniform '+i
      bone.position.copy(p)
      player.add(bone)
      return bone
    })
    const inv=bind.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))
    player.bind(new T.Skeleton(bones,inv),new T.Matrix4())
    return player
  }
  function attach({body,pelvis,trunk,head,glove,bat,palms,role,links,kit,dress,keep}){
    const articulated=!!type||role!=='lineup'
    const shoes=['rearCleat','leadCleat'].map(k=>body.getObjectByName(k))
    for(const child of body.children){
      if(child===glove||child===bat||articulated&&palms.includes(child)||keep.has(child))continue
      child.visible=false
    }
    const player=bindMesh(articulated?gloves:geo,type?dress(mat,kit):mat,kit)
    const bones=player.skeleton.bones
    body.add(player)
    const q=new T.Quaternion(),axis=v(),dir=v(),tmp=v()
    const rot=new T.Quaternion(),align=new T.Matrix4()
    const standing=v(0,hipY*scale,0)

    function segment(j,to,a,b,frame){
      const bone=bones[j]
      axis.subVectors(bind[to],bind[j])
      const length=axis.length()
      axis.normalize()
      dir.subVectors(b,a)
      const stretch=dir.length()/length
      dir.normalize()
      // Scale along the anatomical axis in bind space, including the elbow
      // and knee seam. Keep the cross-section independent of reach.
      q.setFromUnitVectors(down,axis)
      bone.position.copy(a)
      bone.quaternion.setFromUnitVectors(tmp.copy(axis).applyQuaternion(frame),dir).multiply(frame)
      rot.copy(bone.quaternion).multiply(q)
      bone.matrixAutoUpdate=false
      bone.matrix.compose(a,rot,tmp.set(1,stretch,1))
      bone.matrix.multiply(align.makeRotationFromQuaternion(q.invert()))
      bone.matrixWorldNeedsUpdate=true
    }
    return (bindPose,blink,smile,focus,delivery=0,trackX=0,trackY=0,flutter=0)=>{
      if(type)player.material.userData.eyeAim?.set(trackX,trackY,flutter)
      if(type)player.material.userData.expression.set(blink,smile,focus)
      if(type)bindPose=0
      if(bindPose>=1){
        for(const [i,b] of bones.entries()){
          b.matrixAutoUpdate=true
          b.position.copy(bind[i]).add(standing)
          b.quaternion.identity();b.scale.setScalar(1)
        }
        return
      }
      for(const bone of bones)bone.matrixAutoUpdate=true
      for(let j=0;j<4;j++){
        const b=bones[j]
        b.position.lerpVectors(pelvis.position,trunk.position,j/3)
        // Carry the rotation through the lower ribs before the shoulders
        // come around. Both end bones and arm transforms remain untouched.
        const rib=j===1?.1:j===2?.085:0
        b.quaternion.slerpQuaternions(pelvis.quaternion,trunk.quaternion,j/3+delivery*rib)
      }
      bones[4].position.copy(headBase).applyQuaternion(trunk.quaternion).add(trunk.position)
      if(type){
        // Keep the ears and cap locked to the transformed crown on turns.
        bones[4].position.copy(head.position).multiply(trunk.scale).applyQuaternion(trunk.quaternion)
          .add(trunk.position).add(tmp.set(0,-.126,-.014).applyQuaternion(head.quaternion).applyQuaternion(trunk.quaternion))
      }
      bones[4].quaternion.copy(trunk.quaternion).multiply(head.quaternion)
      for(let i=0;i<2;i++){
        const j=5+i*6
        const {hip,knee,shoulder,elbow,wrist,wristFrame}=links[i]
        segment(j,j+1,hip,knee,pelvis.quaternion)
        segment(j+1,j+2,knee,shoes[i].position,bones[j].quaternion)
        bones[j+2].position.copy(shoes[i].position)
        bones[j+2].quaternion.copy(shoes[i].quaternion)
        bones[j+2].scale.setScalar(.89)
        segment(j+3,j+4,shoulder,elbow,trunk.quaternion)
        segment(j+4,j+5,elbow,wrist,bones[j+3].quaternion)
        // Extract pronation only. Flexion stays in the separate palm rig.
        const twist=bones[17+i],fore=bones[j+4]
        const normal=v(0,0,1).applyQuaternion(fore.quaternion).projectOnPlane(dir).normalize()
        const palm=v(0,0,1).applyQuaternion(wristFrame??palms[i].quaternion).projectOnPlane(dir).normalize()
        const roll=Math.atan2(dir.dot(v().crossVectors(normal,palm)),normal.dot(palm))
        const amount=1.12*Math.sin(roll)
        const spin=new T.Quaternion().setFromAxisAngle(dir,amount)
        twist.matrixAutoUpdate=false
        twist.matrix.makeRotationFromQuaternion(spin).multiply(fore.matrix).setPosition(elbow)
        twist.matrixWorldNeedsUpdate=true
        twist.position.copy(elbow)
        twist.quaternion.copy(spin).multiply(fore.quaternion)
        bones[j+5].position.copy(wrist)
        const cuff=bones[j+5].quaternion.copy(articulated?twist.quaternion:fore.quaternion)
        if(articulated&&wristFrame){
          // Orient the cuff from the actual wrist joint. Knuckles may roll
          // around the bat independently of the compression sleeve.
          const fingers=v(0,1,0).applyQuaternion(wristFrame)
          cuff.premultiply(new T.Quaternion().setFromUnitVectors(dir,fingers))
        }
      }
      if(bindPose>0){
        // Fade the fitted proportions into the untouched reference silhouette.
        // The live animation keeps its own timing while the rig changes shape.
        for(const [i,b] of bones.entries()){
          if(b.matrixAutoUpdate)b.updateMatrix()
          align.makeTranslation(tmp.copy(bind[i]).add(standing))
          for(let k=0;k<16;k++)b.matrix.elements[k]=T.MathUtils.lerp(b.matrix.elements[k],align.elements[k],bindPose)
          b.matrixAutoUpdate=false
          b.matrixWorldNeedsUpdate=true
        }
      }
    }
  }
  // Only league templates supply spectators. They keep both hands on the mesh.
  if(type)attach.spectator=(kit,dress)=>bindMesh(geo,dress(mat,kit),kit)
  return attach
}

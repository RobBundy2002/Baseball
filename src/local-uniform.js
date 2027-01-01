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
// Work in head bind space, including the rear dip of the sweatband.
export function fitScanCrown(p){
  if(p.y<.667)return
  const z=p.z+.0062, edge=.70174+.053*z-.008*smooth(-z,0,.095)
  const bill=smooth(p.y,.689,.696)*smooth(z,.014,.043)
  const blend=Math.max(bill,smooth(p.y-edge,-.019,-.007))
  const rise=Math.max(0,p.y-.723)
  const radius=Math.max(1,Math.hypot(p.x/.079,z/.09,rise/.077))
  const k=1+blend*(1/radius-1)
  p.x*=k
  p.z=z*k-.0062
  p.y+=rise*(k-1)+bill*Math.max(0,.717-p.y)
}

// Folded scans have their own UVs, often with a baked crest and blank back.
// Sample the game-day jersey atlas in bind space so the print stays on the
// player throughout the swing. Leave the scan above the collar untouched.
function fittedJersey(source,kit){
  if(!kit.shirt)return source
  const material=source.clone()
  material.onBeforeCompile=shader=>{
    shader.uniforms.gameShirt={value:kit.shirt}
    shader.uniforms.scanOffset={value:kit.scanOffset||0}
    shader.uniforms.scanMirror={value:kit.mirrored?-1:1}
    shader.uniforms.underCap={value:new T.Color(kit.hair||'#4c3229')}
    shader.uniforms.clubSock={value:new T.Color(kit.socks||kit.trim)}
    shader.uniforms.clubCloth={value:new T.Color(kit.cloth)}
    shader.uniforms.clubPants={value:new T.Color(kit.pants)}
    shader.uniforms.clubTrim={value:new T.Color(kit.trim)}
    shader.uniforms.soilMarks={value:kit.wearMarks??new T.Vector3()}
    shader.vertexShader='attribute float sleeveWeight; varying vec4 jerseyBind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\njerseyBind=vec4(position,sleeveWeight);')
    shader.fragmentShader='varying vec4 jerseyBind; uniform sampler2D gameShirt; uniform float scanOffset,scanMirror; uniform vec3 underCap,clubSock,clubCloth,clubPants,clubTrim,soilMarks;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 bind=jerseyBind.xyz;
      float x=bind.x*scanMirror, y=bind.y, z=bind.z;
      vec3 original=diffuseColor.rgb;
      bool fittedScan=scanOffset<.01;
      float side=abs(x), arm=smoothstep(.28,.7,jerseyBind.w);
      float neck=fittedScan?.461+.087*smoothstep(.0,.122,side)+.044*(1.-smoothstep(-.12,.055,z)):.472+.065*smoothstep(.012,.12,side)+.045*(1.-smoothstep(-.12,.03,z));
      float seam=neck-y;
      float torso=(fittedScan?smoothstep(.101,.105,y):smoothstep(.042,.060,y))*smoothstep(-.005,.004,seam);
      float along=(side-.185)*.54+(.438-y)*.842;
      float sleeve=arm*(1.-smoothstep(.225,.236,along));
      float width=clamp(x/.414,-.48,.48);
      float across=z>-.025?width:-asin(width*1.87)/1.87;
      vec2 panel=vec2((z>-.025?.25:.75)+.489*across,1.-.66667*clamp((.51-y)/.45,.015,.98));
      vec3 paint=texture2D(gameShirt,panel).rgb;
      paint=mix(clubCloth,paint,smoothstep(.02,.09,abs(z+.025)));
      float neckTrim=smoothstep(.001,.005,seam)*(1.-smoothstep(.009,.013,seam))*(1.-smoothstep(.077,.128,side));
      paint=mix(paint,clubTrim,neckTrim);
      vec2 badgeUV=vec2((x<0.?.25:.75)+clamp(-sign(x)*(z+.019)*1.43,-.237,.237),clamp(.205+(.116-along)*1.65,.007,.328));
      vec3 armPrint=texture2D(gameShirt,badgeUV).rgb;
      float outer=smoothstep(.325,.39,side*.842+y*.54);
      paint=mix(paint,mix(clubCloth,armPrint,outer),arm);
      float coverage=torso*(1.-arm)+sleeve;
      if(scanOffset<.01){
        // Bind-space masks protect the ponytail behind the collar. The
        // undershirt, belt and trouser braid follow the current club too.
        float hairMask=smoothstep(.267,.309,y)*(1.-smoothstep(-.132,-.085,z))*(1.-smoothstep(.125,.242,original.g))*(1.-smoothstep(.123,.171,side));
        coverage*=1.-max(hairMask,(1.-smoothstep(-.15,-.103,z))*smoothstep(.21,.3,y));
        // Keep the new art opaque over the scan's original front lettering.
        float colorMask=smoothstep(.14,.32,original.r-original.g);
        float compression=arm*smoothstep(.16,.202,along)*(1.-smoothstep(.473,.486,along));
        float sleeveEnd=smoothstep(.18,.46,original.r-original.g)*smoothstep(.14,.32,original.g-original.b);
        float cuffMask=max(compression,max(colorMask*arm*(1.-smoothstep(.486,.504,along)),sleeveEnd*arm));
        diffuseColor.rgb=mix(original,clubTrim*(.7+.4*original.r),cuffMask);
        coverage*=1.-compression;
        float base=(1.-arm)*smoothstep(.052,.055,y)*(1.-smoothstep(.101,.106,y));
        float strap=smoothstep(.061,.065,y)*(1.-smoothstep(.089,.092,y));
        float leather=strap*(1.-smoothstep(.19,.56,original.g));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(clubPants,clubSock,leather)*(.76+.32*original.g),base);
        float vneck=smoothstep(.08,.21,original.r-original.g)*(1.-smoothstep(.095,.139,side))*smoothstep(.01,.075,z)*smoothstep(.425,.45,y)*(1.-smoothstep(.484,.504,y));
        diffuseColor.rgb=mix(diffuseColor.rgb,clubTrim,vneck);
        paint=mix(paint,clubTrim,vneck);
      }
      if(fittedScan&&z<-.022&&y>.30&&side<.166&&original.g<.26){
        diffuseColor.rgb=original;
        coverage=0.;
      }
      if(!fittedScan&&original.r>original.g*1.55&&y>-.054&&y<.54){
        float accent=max((1.-smoothstep(.03,.055,y))*(1.-arm),max(arm*(1.-smoothstep(.245,.26,along)),smoothstep(.45,.49,y)*(1.-smoothstep(.095,.142,side))));
        diffuseColor.rgb=mix(diffuseColor.rgb,clubSock,accent);
      }
      float weave=.965+.02*cos(1260.*x+240.*y)*cos(990.*y)*(1.-smoothstep(.0005,.0028,fwidth(y)));
      float soil=soilMarks.y*soilMarks.z*smoothstep(.06,.12,z)*(1.-smoothstep(.02,.2,abs(y-.22)));
      paint=mix(paint*weave,vec3(.27,.1,.04),soil*.65);
      diffuseColor.rgb=mix(diffuseColor.rgb,paint,coverage);
      float pantsArea=(1.-arm)*smoothstep(-.55,-.46,y)*(1.-smoothstep(-.015,.003,y));
      if(fittedScan)pantsArea=(1.-arm)*smoothstep(-.55,-.46,y)*(1.-smoothstep(.054,.063,y));
      float braid=(1.-smoothstep(.002,.005,abs(z+.011)))*smoothstep(.11,.145,side);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(clubPants,clubTrim,braid)*clamp(diffuseColor.g*1.3,.74,1.03),pantsArea);
      if(!fittedScan&&y>-.067&&y<.055&&arm<.05&&original.r>original.g*1.7)diffuseColor.rgb=clubSock;
      if(fittedScan&&arm>.95&&original.r>3.*original.g&&along>.399&&along<.532)diffuseColor.rgb=clubTrim*.9;
      // The source scans include a painted cap. Its compressed crown is
      // a hair surface under the one removable, team-specific cap.
      float hairline=.695+scanOffset+.012*smoothstep(.015,.085,z)-.012*smoothstep(.04,.076,side);
      float temple=smoothstep(.04,.079,z)*(1.-smoothstep(.035,.066,side));
      hairline+=.008*temple*(.64+.36*sin(118.*x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.31,.219),temple*smoothstep(.693+scanOffset,.70+scanOffset,y));
      float scalp=smoothstep(-.005,.0,y-hairline);
      float strand=sin(x*530.+24.*y+145.*z)+.48*sin(821.*x-59.*y);
      vec3 hair=mix(underCap,vec3(.041,.022,.014),.78);
      diffuseColor.rgb=mix(diffuseColor.rgb,hair*(.92+.15*strand),scalp);
    `).replace('#include <normal_fragment_maps>',`
      vec3 bareNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,bareNormal,max(scalp,coverage*.9)));
    `)
  }
  return material
}

// Fold a rigged T-pose into the game's A-pose. Use the actual shoulder,
// elbow and wrist from the inverse bind matrices. Rotating each cross
// section preserves thickness at the biceps, sleeve hem and forearm.
function foldArms(geo,skeleton,center,factor){
  if(!skeleton||!geo.attributes.skinWeight)throw Error('Missing T-pose rig')
  const {position,skinIndex,skinWeight}=geo.attributes
  const transforms=[]
  const joint=name=>{
    const i=skeleton.bones.findIndex(b=>b.name.endsWith(name))
    if(i<0)throw Error('Missing T-pose joint')
    return v().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert()).sub(center).multiplyScalar(factor)
  }
  for(const s of [-1,1]){
    const side=s>0?'Left':'Right'
    const shoulder=joint(side+'Arm'),elbow=joint(side+'ForeArm'),wrist=joint(side+'Hand')
    const a=v(s*.178,1.447,.024),b=v(s*.326,1.201,.014),c=v(s*.448,1.023,.061)
    function segment(from,to,start,end){
      const axis=to.clone().sub(from),target=end.clone().sub(start)
      const ratio=target.length()/axis.length()
      const rotation=new T.Quaternion().setFromUnitVectors(axis.normalize(),target.normalize())
      return p=>p.sub(from).addScaledVector(axis,p.dot(axis)*(ratio-1)).applyQuaternion(rotation).add(start)
    }
    const upper=segment(shoulder,elbow,a,b),fore=segment(elbow,wrist,b,c)
    skeleton.bones.forEach(({name},i)=>{
      if(name.endsWith(side+'Arm'))transforms[i]=upper
      else if(name.endsWith(side+'ForeArm')||name.includes(side+'Hand'))transforms[i]=fore
    })
  }
  const original=v(),out=v(),part=v()
  for(let i=0;i<position.count;i++){
    original.fromBufferAttribute(position,i)
    out.copy(original)
    for(let k=0;k<4;k++){
      const w=skinWeight.getComponent(i,k)
      const transform=transforms[skinIndex.getComponent(i,k)]
      if(w&&transform)out.addScaledVector(transform(part.copy(original)).sub(original),w)
    }
    position.setXYZ(i,out.x,out.y,out.z)
  }
  geo.computeVertexNormals()
}

function skin(source,type,skeleton){
  const woman=type==='woman'
  const geo=source.clone()
  geo.computeBoundingBox()
  const box=geo.boundingBox
  const size=box.getSize(v())
  const aspect=size.x/size.y
  const tPose=!type&&aspect>.84&&aspect<1.16&&size.z/size.y<.32
  if(Math.abs(aspect-.58)>.06&&!tPose||size.z/size.y>.32||!geo.index)throw Error('Unsupported bind pose')
  const center=v(box.getCenter(v()).x,box.min.y,0)
  geo.translate(-center.x,-center.y,0)
  geo.scale(...Array(3).fill(1.902/size.y))
  if(tPose)foldArms(geo,skeleton,center,1.902/size.y)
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
    if(!type){
      const offset=tPose?.044:0
      p.y-=offset
      fitScanCrown(p)
      // Roll the residual bill back onto the skull so the exposed head is round.
      if(p.y>(tPose?.651:.683)){
        const k=smooth(p.y,tPose?.651:.683,tPose?.685:.715),z=p.z+.006
        const r=Math.max(1,Math.hypot(p.x/.077,z/.088,Math.max(0,p.y-.711)/.084))
        const radius=1+k*(1/r-1)
        p.x*=radius;p.z=z*radius-.006
        p.y-=.005*k
        if(tPose)p.y+=.004*k
        const normal=v(p.x/.077,Math.max(0,p.y-.703)/.084,(p.z+.006)/.088).normalize()
        normal.lerp(v().fromBufferAttribute(geo.attributes.normal,i),1-k)
        geo.attributes.normal.setXYZ(i,normal.x,normal.y,normal.z)
      }
      p.y+=offset
    }
    else if(p.y>.697){
      const t=p.z>.112?1:smooth(p.y,.697,.723)
      const width=woman?.08:.076,length=woman?.092:.089
      p.y-=.011*smooth(p.y,.75,.82)
      const h=Math.max(0,(p.y-.736)/.085)
      const radius=Math.sqrt(Math.max(.001,1-h*h))
      const r=Math.max(.001,Math.hypot(p.x/width,(p.z-.006)/length))
      const k=1+t*(Math.min(1,radius/r)-1)
      p.x*=k
      p.z=.006+(p.z-.006)*k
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
  return {geo,hands,tPose}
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
  if(!model?.material?.map)throw Error('Missing embedded texture')
  const {geo,hands,tPose}=skin(model.geometry,type,model.skeleton)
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
    if(kit.shirt)player.userData.kitMap=kit.shirt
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
    const player=bindMesh(articulated?gloves:geo,type?dress(mat,kit):fittedJersey(mat,kit),kit)
    const bones=player.skeleton.bones
    body.add(player)
    const q=new T.Quaternion(),axis=v(),dir=v(),tmp=v()
    const rot=new T.Quaternion(),align=new T.Matrix4()
    const normal=v(),palm=v(),cross=v(),spin=new T.Quaternion(),fingers=v()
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
    return (bindPose,blink,smile,focus,delivery=0,trackX=0,trackY=0,flutter=0,sweat=0,speech=0,breath=0)=>{
      if(type)player.material.userData.effort?.set(sweat,speech,breath)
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
        normal.set(0,0,1).applyQuaternion(fore.quaternion).projectOnPlane(dir).normalize()
        palm.set(0,0,1).applyQuaternion(wristFrame??palms[i].quaternion).projectOnPlane(dir).normalize()
        const roll=Math.atan2(dir.dot(cross.crossVectors(normal,palm)),normal.dot(palm))
        const amount=1.12*Math.sin(roll)
        spin.setFromAxisAngle(dir,amount)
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
          fingers.set(0,1,0).applyQuaternion(wristFrame)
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
  if(tPose)attach.capLift=.044
  return attach
}

import {headwear,crestPatch} from './headwear.js'
import {uniformArt} from './uniform-art.js'
import * as T from 'three'
import {leagueUniform,dress} from './league-uniform.js'
import {canvasTex,random} from './ground.js'
import {skinTones,hairColors} from './appearance.js'

const dark='#162432',white='#fff1db'
const vec=(...p)=>new T.Vector3(...p)
const Y=new T.Vector3(0,1,0)
const denim=['#273a50','#577390','#b09973','#333840','#536158','#6e8091']

export function fanLook(team,serial){
  const seed=(team.seed+Math.imul(serial+23,2654435761))>>>0,r=random(seed)
  // Avoid correlated first samples across neighboring seats.
  r();r();r()
  const pick=a=>a[Math.floor(r()*a.length)]
  const woman=r()<.49,cloth=pick([white,team.primary,team.primary,team.secondary,dark,'#bebbb3'])
  const light=new T.Color(cloth).g>.41
  const pants=pick(denim),trim=light?dark:white
  return {seed,woman,cloth,trim,ink:dark,pants,socks:pants,skin:pick(skinTones),hair:pick(hairColors),
    variant:r(),frame:r()*.26-.075,facial:woman?'':pick(['','Beard','Stubble','','Goatee']),
    height:(woman?.85:.9)+r()*.16,cap:r()<.67,capColor:pick([team.primary,dark,'#ebe5d6']),
    number:1+Math.floor(r()*97),style:Math.floor(r()*3),phase:r()*6.28}
}

function supporterShirt(team,k){
  return canvasTex(512,384,c=>{
    const {cloth,trim,style}=k
    c.fillStyle=cloth;c.fillRect(0,0,512,384)
    c.fillStyle=trim;c.textAlign='center'
    c.font='italic 900 39px "Barlow Condensed",sans-serif'
    c.fillText(style===1?team.id:team.nickname.toUpperCase(),128,97,169)
    c.fillRect(65,106,126,3)
    c.font='bold 17px Barlow,sans-serif'
    c.fillText(team.city.toUpperCase(),128,128,124)
    c.font='italic 900 109px "Barlow Condensed",sans-serif'
    c.fillText(String(k.number),384,168,128)
    c.font='bold 24px Barlow,sans-serif'
    c.fillText(team.state.toUpperCase(),384,73,150)
    if(style!==1)for(const y of [335,344])c.fillRect(0,y,512,style===0?4:7)
  })
}

function supporterMaterial(template,kit){
  const m=dress(template,kit),prepare=m.onBeforeCompile
  m.customProgramCacheKey=()=>'plaza-denim'
  m.onBeforeCompile=shader=>{
    prepare(shader)
    // Bring the resting, open hand closer to a spectator's proportions while
    // leaving the wrist seam on the arm. Work in bind space before skinning.
    shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`
      if(sleeveWeight>.8){
        vec3 wrist=vec3(sign(position.x)*mix(.451,.419,buildType),.003,.04);
        vec3 d=transformed-wrist;
        float hand=dot(vec2(abs(position.x)-abs(wrist.x),.003-position.y),vec2(.54,.84));
        transformed-=d*.22*smoothstep(.008,.064,hand);
      }
      #include <skinning_vertex>`)
    // Continuous trouser color from the belt to the shoe, even over the
    // raised baseball socks in the shared mesh.
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      if(garment.w>.84 && garment.y<.168){
        // Remove the baked contrast at the batting glove cuff.
        diffuseColor.rgb=skinTint*(.83+.15*shade);
      }
      if(garment.y<.02 && garment.y>-.855 && garment.w<.4){
        float weave=.94+.04*cos(garment.x*960.+garment.y*445.);
        diffuseColor.rgb=trouserTint*weave*(.5+.52*shade);
      }
      #include <color_fragment>`)
  }
  return m
}

function addDetails(mesh,kit,team){
  const head=mesh.skeleton.bones[4]
  function piece(parent,geo,color,x,y,z,w,h,d){
    const item=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.86}))
    item.position.set(x,y,z);item.scale.set(w,h,d);parent.add(item)
    return item
  }
  if(!kit.cap){
    // Follow the temple on either side and taper the nape below the ears.
    const geo=new T.SphereGeometry(1,46,21,0,Math.PI*2,0,Math.PI*.5)
    const {position}=geo.attributes
    const tint=new T.Color(kit.hair),rgb=[]
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const a=Math.atan2(x,z)
      const r=.003*Math.sin(a*17+y*4+kit.phase)+.0015*Math.sin(i*6.42)
      const side=1-Math.max(0,Math.cos(a))
      const fringe=.037*(1-Math.cos(a))+.012*side+.008*Math.cos(3*a+kit.phase)
      const dy=.191+.106*y-fringe*(1-y)
      const width=(.095+.003*y+r)*(1+.012*kit.style)
      position.setXYZ(i,x*width+.003*y,dy+r,.022+z*(width+.012))
      const k=.83+.19*Math.sin(a*17+y*4)+r*18
      rgb.push(tint.r*k,tint.g*k,tint.b*k)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.computeVertexNormals()
    head.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.73})))
  }
  if(kit.cap){
    const cap=kit.capColor,trim=kit.style===0?team.secondary:kit.style===1?cap:team.primary
    const crown=new T.Mesh(headwear({cap,trim}),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}))
    crown.name='Supporter fitted cap'
    crown.position.set(0,.178,.025)
    crown.rotation.x=-.077
    crown.scale.set(kit.woman?1:.955,1,kit.woman?1:.97)
    head.add(crown)
    const map=canvasTex(192,192,c=>c.drawImage(uniformArt(team).cap,0,0,192,192))
    const badge=new T.Mesh(crestPatch(),new T.MeshStandardMaterial({map,alphaTest:.35,roughness:.8}))
    crown.add(badge)
  }
  if(kit.woman){
    piece(head,new T.SphereGeometry(1,12,10),kit.hair,0,.139,-.086,.049,.049,.047)
    if(kit.style===2)piece(head,new T.SphereGeometry(1,12,10),kit.hair,0,.039,-.111,.038,.103,.04).rotation.x=.25
  }
  if(kit.number%5===1){
    const y=kit.woman?.149:.158
    for(const s of [-1,1]){
      const lens=piece(head,new T.SphereGeometry(1,20,9),'#17293c',s*.037,y,.115,.034,.019,.005)
      lens.rotation.y=s*.39
      lens.material.roughness=.19
      const arm=piece(head,new T.BoxGeometry(),dark,s*.081,y+.003,.062,.005,.006,.101)
      arm.rotation.y=-s*.29
    }
    piece(head,new T.BoxGeometry(),dark,0,y+.003,.127,.021,.005,.005)
  }
}

// Bone transforms are expressed in mesh space. Every lower arm begins at
// the posed elbow and the hand continues the wrist rotation.
export function createFan(team,spec){
  const kit=fanLook(team,spec.id),make=leagueUniform(kit.woman)?.spectator
  if(!make)return
  kit.shirt=supporterShirt(team,kit)
  const mesh=make(kit,supporterMaterial)
  mesh.castShadow=false
  mesh.name='Plaza supporter'
  const bones=mesh.skeleton.bones,bind=bones.map(b=>b.position.clone())
  const size=kit.height
  mesh.position.set(spec.x,spec.y+.9875*size,spec.z)
  mesh.rotation.y=spec.yaw
  mesh.scale.setScalar(size)
  addDetails(mesh,kit,team)
  // Anchor accessories to the posed palm. A cup remains upright even when
  // the arm turns, so its rim never cuts across the wrist.
  const grilling=spec.act==='grill'
  const drinks=spec.act==='talk'&&kit.number%3!==0
  let prop
  if(drinks||grilling){
    prop=new T.Group()
    mesh.add(prop)
    const piece=(geometry,c,x,y,z)=>{
      const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color:c}))
      part.position.set(x,y,z);prop.add(part)
    }
    if(grilling){
      piece(new T.CylinderGeometry(.014,.014,.35,7).rotateX(Math.PI/2),'#4f3222',0,0,.106)
      piece(new T.BoxGeometry(.095,.009,.126),'#c4c8ca',0,0,.34)
    }else{
      piece(new T.CylinderGeometry(.055,.039,.154,12),'#b22d1f',0,0,0)
      piece(new T.CylinderGeometry(.058,.058,.013,12),white,0,.078,0)
    }
  }
  const rest=vec(),target=vec()
  function follow(i,prev){
    const b=bones[prev]
    bones[i].position.subVectors(bind[i],bind[prev]).applyQuaternion(b.quaternion).add(b.position)
  }
  function point(i,x,y,z){
    rest.subVectors(bind[i+1],bind[i]).normalize()
    bones[i].quaternion.setFromUnitVectors(rest,target.set(x,y,z).normalize())
    follow(i+1,i)
  }
  function pose(t){
    const phase=t+kit.phase,beat=Math.sin(phase*1.7),breath=Math.cos(phase*2.14)
    if(spec.act==='walk'){
      const stride=t*spec.speed*5.07+kit.phase
      const cycle=Math.sin(stride)
      mesh.position.y=spec.y+size*(.968+.023*Math.cos(2*stride))
      bones[3].quaternion.setFromEuler(new T.Euler(.042,.098*cycle,.037*Math.cos(stride)))
      bones[4].position.copy(bind[4]).applyQuaternion(bones[3].quaternion)
      bones[4].quaternion.setFromEuler(new T.Euler(.015*beat,.23*Math.sin(.9*phase),.013*cycle))
      for(const side of [-1,1]){
        const leg=side<0?5:11,arm=leg+3
        const step=side*cycle,lift=Math.max(0,side*Math.cos(stride))
        point(leg,side*.03,-1,.32*step+.21*lift)
        point(leg+1,0,-1,.27*step-.46*lift)
        bones[leg+2].quaternion.setFromEuler(new T.Euler(.32*lift-.11*step,-side*.085,0))
        bones[arm].position.copy(bind[arm]).applyQuaternion(bones[3].quaternion)
        point(arm,.19*side,-1,-.275*step-.087)
        point(arm+1,.014*side,-1,.164-.342*step)
        bones[arm+2].quaternion.copy(bones[arm+1].quaternion)
      }
      return
    }
    const {act,lane}=spec,playing=act==='throw'||act==='receive'
    const busy=act==='grill'
    const wave=act==='cheer'?Math.pow(.5+.5*Math.sin(phase*1.35),2):0
    const gesture=.17+.78*Math.pow(.5+.5*Math.cos(phase*2.17),2)
    const toss=(t*.73+(lane||0)*.24)%1
    const catchBeat=playing?Math.pow(Math.cos(Math.PI*(toss-(act==='throw'?.5:0))),8):0
    for(let j=1;j<=3;j++){
      const w=j/3
      bones[j].quaternion.setFromEuler(new T.Euler((busy?.16:.027)*w+.008*breath,.063*beat*w,.022*w*breath))
    }
    bones[4].quaternion.setFromEuler(new T.Euler((busy?.42:playing?.04:-.03)+.047*beat,
      .2*Math.sin(phase*.94)+.044*breath,.04*beat,'YXZ'))
    bones[4].position.copy(bind[4]).applyQuaternion(bones[3].quaternion)
    for(const s of [-1,1]){
      const j=s<0?8:14
      const active=s===(kit.number%2?1:-1)
      bones[j].position.copy(bind[j]).applyQuaternion(bones[3].quaternion)
      let lift=active?gesture*.88:gesture*.19,up=active?.12*beat:0
      if(playing){lift=s===1?.29+catchBeat*.87:.27+catchBeat*.5;up=.25*catchBeat}
      if(busy){lift=s===-1?.8+.13*beat:.22;up=s===-1?.03:0}
      if(drinks&&s===1){
        const sip=T.MathUtils.smoothstep(Math.cos(.93*phase),.81,.99)
        lift=.79+.087*beat+.49*sip;up=.07+.66*sip
        prop.rotation.x=-.48*sip
      }
      if(act==='cheer'){lift=.37+wave*1.2;up=.15+wave*1.14}
      if(act==='press'){lift=.56;up=.1}
      point(j,s*(.28+up*.22),-.98+lift*.65,.10+lift*.51)
      point(j+1,-s*(.13+lift*.23),-.92+lift*1.23+up,.36+lift*.52)
      bones[j+2].quaternion.copy(bones[j+1].quaternion)
      if((drinks&&s===1)||(busy&&s===-1)){
        prop.position.copy(bones[j+2].position).addScaledVector(target,.104)
        prop.position.x-=s*.044
        if(busy)prop.rotation.set(.19+.096*beat,.24*Math.cos(phase),2.48*T.MathUtils.smoothstep(Math.sin(phase*1.7),.61,.99))
      }
    }
    const leg=kit.number%2?5:11
    bones[leg].quaternion.setFromAxisAngle(Y,leg===5?.19:-.19)
    follow(leg+1,leg)
    bones[leg+1].quaternion.copy(bones[leg].quaternion)
    follow(leg+2,leg+1)
    bones[leg+2].quaternion.copy(bones[leg].quaternion)
  }
  return {mesh,pose}
}

// Build the detailed people only where they can fill the camera. An infield
// shot should never submit the parking lot's skinned meshes to WebGL.
export function plazaFans(root,team){
  const spots=[],group=new T.Group()
  let shadows
  group.name='Game day gatherings';root.add(group)
  const clip=new T.Matrix4(),frustum=new T.Frustum(),probe=new T.Sphere(vec(),1.34)
  root.userData.visitPlaza=(camera,t)=>{
    group.visible=camera.position.z>20||camera.position.y>22
    if(!group.visible)return
    if(!shadows){
      const map=canvasTex(64,64,c=>{
        const fade=c.createRadialGradient(32,32,1,32,32,32)
        fade.addColorStop(0,'#060811bb');fade.addColorStop(.46,'#070b1659');fade.addColorStop(1,'#0000')
        c.fillStyle=fade;c.fillRect(0,0,64,64)
      })
      shadows=new T.InstancedMesh(new T.PlaneGeometry(1.15,.78).rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),spots.length)
      shadows.frustumCulled=false
      group.add(shadows)
    }
    shadows.count=0
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const spot of spots){
      probe.center.set(spot.x,spot.y+.91,spot.z)
      const inLine=spot.act!=='queue'||spot.lane<1+Math.round(4*(root.userData.concessionRush||0))
      const visible=inLine&&probe.center.distanceToSquared(camera.position)<44**2&&frustum.intersectsSphere(probe)
      if(!visible){if(spot.fan)spot.fan.mesh.visible=false;continue}
      if(!spot.fan){
        spot.fan=createFan(team,spot)
        if(!spot.fan)continue
        group.add(spot.fan.mesh)
      }
      shadows.setMatrixAt(shadows.count++,clip.makeTranslation(spot.x,spot.y+.009,spot.z))
      spot.fan.mesh.visible=true
      spot.fan.pose(t)
    }
    // A high field camera can see the plaza bounds without seeing any
    // fans. An empty batch still incurs a shader compile and texture upload.
    group.visible=shadows.count>0
    if(group.visible)shadows.instanceMatrix.needsUpdate=true
  }
  return (x,y,z,k,cheer=false,yaw,act,lane)=>{
    const id=spots.length
    const facing=y>20?Math.PI:y>7?Math.PI/2:x< -34?(x< -35?1.56:-1.56):x<0?(k%2?-.9:1.25):0
    spots.push({id,x,y,z,yaw:yaw??facing+.21*Math.sin(k*2.4),act:act??(y>29?'press':cheer?'cheer':'talk'),lane})
  }
}


// Seated spectators use the same league skeleton and fabric as the people
// outside the park. The hips rest on the cushion, with each shoe placed on
// the local tread. Joint lengths come from the corresponding GLB bind pose.
export function seatedFan(team,id){
  const kit=fanLook(team,id),make=leagueUniform(kit.woman)?.spectator
  if(!make)return
  if(!kit.cap&&kit.number%3!==0)kit.cap=true
  if(kit.capColor==='#ebe5d6')kit.capColor=team.secondary
  kit.shirt=supporterShirt(team,kit)
  const mesh=make(kit,supporterMaterial)
  mesh.name='Seated supporter'
  mesh.castShadow=false
  const bones=mesh.skeleton.bones,bind=bones.map(b=>b.position.clone())
  const size=.94*kit.height
  mesh.scale.setScalar(size)
  addDetails(mesh,kit,team)
  const root=new T.Group()
  root.add(mesh)
  // Outside the backstop and first-base sections the ordinary crowd
  // silhouettes conceal the seat. Reveal a molded seat with the actor.
  const chair=new T.Group()
  const fabric=new T.MeshStandardMaterial({color:'#233c54',roughness:.8})
  const back=new T.Mesh(new T.BoxGeometry(.51,.56,.085),fabric)
  back.position.set(0,.46,-.218);back.rotation.x=-.12
  const cushion=new T.Mesh(new T.BoxGeometry(.535,.108,.44),fabric)
  cushion.position.y=.18
  chair.add(back,cushion);root.add(chair)
  const rest=vec(),axis=vec(),angle=new T.Euler()
  function steer(j,x,y,z){
    const segment=rest.subVectors(bind[j+1],bind[j])
    const length=segment.length()
    axis.set(x,y,z).normalize()
    bones[j].quaternion.setFromUnitVectors(segment.normalize(),axis)
    bones[j+1].position.copy(bones[j].position).addScaledVector(axis,length)
  }
  function place([pos,dir,scale,,,close]){
    root.position.set(...pos)
    root.rotation.y=dir+.18*Math.cos(kit.phase*2)
    chair.visible=!close
    const h=size*(.78+.22*scale)
    mesh.scale.setScalar(h)
    mesh.position.set(0,.232+.153*h,-.027)
    for(const s of [-1,1]){
      const j=s<0?5:11
      const shift=.14*Math.sin(kit.phase+s)
      const drop=.075*h+h*bind[j+1].distanceTo(bind[j+2])*Math.cos(shift)-mesh.position.y
      const dy=(drop/h-bind[j].y)/bind[j+1].distanceTo(bind[j])
      const spread=s*(.105+.045*kit.frame)
      steer(j,spread,dy,Math.sqrt(Math.max(.01,1-dy*dy-spread*spread)))
      steer(j+1,s*.035,-Math.cos(shift),Math.sin(shift))
      bones[j+2].quaternion.setFromAxisAngle(Y,s*.14)
    }
  }
  function pose(t,reaction=0,stretch=false){
    if(stretch){
      // Move the hips above the planted feet and straighten each leg.
      const h=mesh.scale.y
      mesh.position.set(0,h*(.937+.016*Math.sin(t*5.45+kit.phase)),.132)
      for(const s of [-1,1]){
        const j=s<0?5:11
        steer(j,.047*s,-1,.115)
        steer(j+1,.045*s,-1,-.112)
        bones[j+2].quaternion.setFromAxisAngle(Y,s*.12)
      }
    }
    const phase=t+kit.phase,beat=Math.sin(phase*1.13),breath=Math.sin(phase*1.79)
    const chat=T.MathUtils.smoothstep(Math.cos(phase*.77),.25,.96)
    const cheer=Math.max(reaction*(.78+.22*beat),Math.pow(.5+.5*Math.cos(phase*1.21+id),8)*.5)
    const clap=kit.style===0?cheer:0
    const lift=stretch&&kit.style!==0?.72+.24*Math.cos(phase*2.72):kit.style===1?cheer:kit.style===2?.51*reaction:0
    const talk=(kit.style===2?chat:chat*.36)*(1-reaction)
    const side=kit.number%2?1:-1
    for(let j=1;j<=3;j++)bones[j].quaternion.setFromEuler(angle.set(
      (.21+.084*beat+.012*breath-.22*lift)*j/3,side*.14*talk*j/3,.018*breath*j/3,'YXZ'))
    bones[4].position.copy(bind[4]).applyQuaternion(bones[3].quaternion)
    bones[4].quaternion.setFromEuler(angle.set(
      .098+.04*beat-.13*lift,.15*beat+side*.61*talk,.045*breath,'YXZ'))
    for(const s of [-1,1]){
      const j=s<0?8:14
      const gesture=s===side?talk:0
      const wave=s===side?lift:.3*lift
      bones[j].position.copy(bind[j]).applyQuaternion(bones[3].quaternion)
      steer(j,s*.099,-1+1.36*wave,.33+.1*beat+.52*wave+.16*clap)
      const rest=.47+.17*beat
      steer(j+1,-s*(rest+clap*(.33+.31*Math.sin(phase*12))-.44*wave),-.02+.07*breath+.88*gesture+1.05*clap+1.48*wave,.87-.55*wave)
      bones[j+2].quaternion.copy(bones[j+1].quaternion)
      bones[j+2].rotateX(.33*(1-clap)*(1-wave))
    }
  }
  return {root,place,pose}
}

import {leagueUniform,dress,faceIdentity} from './league-uniform.js'
import {equipmentMaterial,stainHandle} from './equipment-surface.js'
import {swingStyle} from './swing-styles.js'
import {motionRig,battingTake,deliveryTake,batArms,freeArm,recordedSwing} from './baseball-mocap.js'
import {armRelease} from './fielding.js'
import {runCycle,gaitLength,runningArm} from './running.js'
import {tiedHair,croppedHair} from './athlete-hair.js'
import {articulatedHand} from './athlete-rig.js'
import {catcherGear,shinShell} from './catcher-gear.js'
import {createMitt} from './field-mitt.js'
import {headwear,crestPatch} from './headwear.js'
import {shinGuard,trimBatch} from './athlete-gear.js'
import {likenessFor,sculptedFace} from './local-likeness.js'
import {contactGrip,impactPhase} from './batting.js'
import {kitColors,gearColors,kitStyle} from './kits.js'
import {finishPhase,plant,batterySigns,batterRoutine,fieldThrow,returnHand} from './player-motion.js'
import {appearanceSeed,skinTones,hairColors,defaultAppearance} from './appearance.js'
import {uniformArt} from './uniform-art.js'
import {uniformWear} from './player-uniform.js'
import * as T from 'three'
import {pitchingPose,ballOffset,releaseFor} from './pitching.js'
import { canvasTex } from './ground.js'

const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=point(0,1,0),pi=Math.PI
const mix=(a,b,f)=>a+(b-a)*f
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(t,a=0,b=1){
  const x=clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}

// A tapered cross-section for each height. The UV seam is under the right arm,
// so names, numbers and chest lettering follow the cloth all the way round.
function profile(rings,segments){
  const pos=[],uv=[],indices=[],rgb=[]
  const first=rings[0][0],height=rings.at(-1)[0]-first
  for(let j=0;j<rings.length;j++){
    const [y,w,d=w,c='#ffffff',offset=0]=rings[j]
    const color=new T.Color(c)
    for(let i=0;i<=segments;i++){
      const u=i/segments,a=(u-.25)*pi*2
      pos.push(w*Math.sin(a),y,offset+d*Math.cos(a))
      uv.push(u,(y-first)/height)
      rgb.push(color.r,color.g,color.b)
      if(j&&i){
        const n=j*(segments+1)+i
        indices.push(n-segments-2,n-segments-1,n-1,n-1,n-segments-1,n)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let j=0;j<rings.length;j++){
    const a=j*(segments+1),b=a+segments
    const n=point().fromBufferAttribute(normals,a).add(point().fromBufferAttribute(normals,b)).normalize()
    for(const i of [a,b])normals.setXYZ(i,n.x,n.y,n.z)
  }
  return geo
}

// A pole target keeps the elbows and knees on the correct side of each bend.
function joint(a,b,lenA,lenB,pole){
  const axis=b.clone().sub(a)
  const length=Math.max(.0001,axis.length())
  axis.multiplyScalar(1/length)
  const along=length>=lenA+lenB?length*lenA/(lenA+lenB):
    Math.min(lenA,(length*length+lenA*lenA-lenB*lenB)/(2*length))
  const radial=Math.sqrt(Math.max(0,lenA*lenA-along*along))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  return a.clone().addScaledVector(axis,along).addScaledVector(pole,radial)
}

// Each material owns a disposable texture handle. Players with the same
// crest share its canvas and Three.js GPU source, including left-handers.
const crestSources=new WeakMap()
function capTexture(mark,mirrored){
  if(!crestSources.has(mark))crestSources.set(mark,canvasTex(384,384,c=>c.drawImage(mark,6,6,372,372)))
  const texture=crestSources.get(mark).clone()
  if(mirrored){texture.repeat.x=-1;texture.offset.x=1}
  return texture
}


function jerseyMap(team,person,home,cloth,trim,ink,fitted,small=false){
  return canvasTex(small?256:1024,small?192:fitted?768:512,c=>{
    if(small)c.scale(.25,.25)
    c.fillStyle=cloth;c.fillRect(0,0,1024,512)
    const art=uniformArt(team)
    const style=kitStyle(team.kit,home)
    // Read the actual fabric color so custom designs also retain contrast.
    const brightness=([r,g,b])=>r*.299+g*.587+b*.114
    const light=brightness(cloth.slice(1).match(/../g).map(x=>parseInt(x,16)))>145
    const edge=light?trim:ink,letters=light?ink:'#faf7ec'
    if(style==='pullover'||style==='roadBlue'){
      const top=fitted?126:151
      for(const [y,h,color] of (style==='pullover'?[[0,9,trim],[14,88,ink],[107,9,trim]]:[[88,10,trim],[103,5,ink]])){
        c.fillStyle=color;c.fillRect(0,top+y,512,h)
      }
    }
    if(style==='throwback'||style==='alternate2'){
      c.fillStyle=style==='throwback'?'#2d1f1825':trim+'45'
      for(let x=0;x<1024;x+=32)c.fillRect(x,0,2,512)
    }
    if(style==='alternate'||style==='state'){
      c.save()
      c.globalAlpha=.11
      c.strokeStyle=team.secondary
      c.lineWidth=8
      const step=32+8*((team.index||0)%5)
      for(let x=-512;x<1024;x+=step){
        c.beginPath()
        c.moveTo(x,0)
        if(style==='state')c.lineTo(x+156,250)
        c.lineTo(x+(style==='state'?0:360),512)
        c.stroke()
      }
      c.restore()
    }
    for(const x of [0,512,1024]){
      c.fillStyle=trim;c.fillRect(x-5,0,10,512)
      c.fillStyle=ink;c.fillRect(x-1,0,2,512)
    }
    c.strokeStyle=light?'#c3c2bc':'#415365';c.lineWidth=2
    for(const x of [246,266]){
      c.beginPath();c.moveTo(x,88);c.lineTo(x,512);c.stroke()
    }
    for(let y=110;y<500;y+=55){
      c.fillStyle=light?'#c4c0b7':'#0a1523'
      c.beginPath();c.arc(257,y,5,0,2*pi);c.fill()
      c.fillStyle=light?'white':'#506173'
      c.beginPath();c.arc(256,y-1,3,0,2*pi);c.fill()
    }
    function stitch(txt,x,y,size,width,weight,color=letters,outline=edge){
      const font=(style==='throwback'||style==='wool')?'Georgia,serif':style==='state'?'Barlow,sans-serif':'"Barlow Condensed",sans-serif'
      c.font=(style==='alternate'||style==='home'?'italic ':'')+'900 '+size+'px '+font
      c.textAlign='center';c.lineJoin='round'
      c.strokeStyle=outline;c.fillStyle=color;c.lineWidth=weight
      if(weight)c.strokeText(txt,x,y,width)
      c.fillText(txt,x,y,width)
    }
    if(fitted){
      const fold=c.createLinearGradient(233,0,272,0)
      for(const [x,col] of [[0,'#00000000'],[.29,'#00000012'],[.38,'#ffffff16'],[.8,'#ffffff0b'],[1,'#080f1c1d']])fold.addColorStop(x,col)
      c.fillStyle=fold;c.fillRect(233,78,39,434)
      c.strokeStyle=light?'#51493848':'#e5e1cc4d'
      c.lineWidth=1.2;c.setLineDash([3,3])
      for(const x of [249,263]){c.beginPath();c.moveTo(x,79);c.lineTo(x,512);c.stroke()}
      c.setLineDash([])
    }
    c.save()
    c.shadowColor=light?'#1622365c':'#000000a3'
    c.shadowOffsetY=small?.35:1.5
    if('letterSpacing' in c)c.letterSpacing='1.5px'
    stitch((person.lastName||person.name.split(' ').at(-1)).toUpperCase(),768,142,61,245,0)
    stitch(person.number,768,fitted?316:406,fitted?222:310,fitted?229:262,10)
    c.restore()
    c.save();c.translate(256,fitted?210:235);c.transform(1,-.085,0,1,0,0)
    if(style==='home'||style==='alternate'){
      const mark=team.nickname.toUpperCase()
      if(mark.length>12)stitch(mark.split(' ').at(-1),0,-2,86,307,7)
      else c.drawImage(art.lettering,-156,-84,312,88)
    }
    else if(style==='roadBlue')stitch(team.id,0,0,106,242,6)
    else if(style==='pullover')stitch(team.nickname.split(' ').at(-1).toUpperCase(),0,0,77,278,4,'#fff1cf',ink)
    else if(style==='throwback'||style==='wool')stitch(team.city.toUpperCase(),0,0,80,283,6)
    else if(style==='alternate2')stitch(team.nickname.split(' ').at(-1).toUpperCase(),0,0,88,280,6)
    else stitch(team.state.toUpperCase(),0,0,94,292,7)
    c.restore()
    c.drawImage(style==='state'?art.state:style==='throwback'?art.cap:art.mascot,137,fitted?235:250,99,113)
    c.drawImage(art.shield,745,6,46,53)
    if(person.id&&person.id===team.roster?.[0]?.id)stitch('C',339,105,45,37,4)
    if(team.defendingChampion){
      c.fillStyle='#ffc952';c.strokeStyle=ink;c.lineWidth=3
      const crown=new Path2D('M148 70L164 80L176 61L188 80L204 70L198 99H154Z')
      c.fill(crown);c.stroke(crown)
    }
    if(style==='state'&&fitted)c.drawImage(art.state,230,33,52,52)
    stitch(person.number,324,fitted?333:355,117,103,6)
    c.strokeStyle=trim;c.lineWidth=9
    if(!fitted){
      c.beginPath();c.moveTo(181,0);c.quadraticCurveTo(256,155,331,0);c.stroke()
    }else{
      c.lineWidth=2
      c.strokeStyle=light?'#33271432':'#ffffff29'
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(256+side*118,0)
        c.quadraticCurveTo(256+side*191,54,256+side*212,225);c.stroke()
      }
      for(let x=0;x<1024;x+=3){
        c.fillStyle=x%2?'#ffffff06':'#08152b06'
        c.fillRect(x,0,1,512)
      }
    }
    if(fitted){
      // Each sleeve unwrap occupies half of the lower strip, with the
      // patch on the outside of the arm and a double braid around the hem.
      c.fillStyle=cloth;c.fillRect(0,512,1024,256)
      for(const x of [256,768]){
        c.drawImage(x===256?art.flag:art.mascot,x-64,546,128,128)
        if(x===768&&team.defendingChampion&&team.titleSeason)stitch('S'+team.titleSeason,768,637,40,100,4,'#ffe59c','#162438')
        c.fillStyle='#04132625'
        c.fillRect(x-255,515,4,241)
        const piping=c.createLinearGradient(0,514,0,544)
        piping.addColorStop(0,'#04132644');piping.addColorStop(1,'#04132600')
        c.fillStyle=piping;c.fillRect(x-256,514,512,30)
      }
      for(const [y,h,col] of [[695,4,trim],[707,12,trim],[741,2,'#16152733'],[753,15,'#08142970'],
        [1,6,ink],[8,4,trim],[13,2,'#00000030']]){
        c.fillStyle=col;c.fillRect(0,y,1024,h)
      }
    }
    // Parallel flat-felled seams and the inner row of placket stitches.
    if(!small){
      c.save()
      c.setLineDash([2.4,2.1]);c.lineWidth=1.15
      for(const x of [7,12,246,265,507,512,517,1012,1017]){
        c.strokeStyle='rgba(18,14,13,.32)';c.beginPath()
        c.moveTo(x,79);c.lineTo(x,506);c.stroke()
        c.strokeStyle='rgba(255,252,222,.28)';c.beginPath()
        c.moveTo(x+1,79);c.lineTo(x+1,506);c.stroke()
      }
      c.restore()
    }
    // Weave, underarm shading and folds above the belt.
    for(let j=0;j<512;j+=3){
      c.fillStyle=j%2?'#00000009':'#ffffff08';c.fillRect(0,j,1024,1)
    }
    for(const x of [0,512,1024]){
      const shade=c.createLinearGradient(x-145,0,x+145,0)
      shade.addColorStop(0,'#00000000');shade.addColorStop(.5,'#07132938');shade.addColorStop(1,'#00000000')
      c.fillStyle=shade;c.fillRect(x-145,0,290,512)
    }
  })
}

// Bind each distant body part to a single joint. The fielders share one
// material per player and cost one draw plus a contact shadow.
function bindDistantPlayer(body,parts,material){
  const geometry=new T.BufferGeometry()
  const total=parts.reduce((sum,p)=>sum+p.geo.attributes.position.count,0)
  const indices=[],bones=[]
  let deforms=false
  for(const attr of ['position','normal','color']){
    geometry.setAttribute(attr,new T.BufferAttribute(new Float32Array(total*3),3))
  }
  const joints=new Uint16Array(total*4),weights=new Float32Array(total*4)
  let start=0
  for(const {joint,geo} of parts){
    if(geo.userData.panel){
      geo.userData.panel.offset=start
      geo.userData.panel.buffer=geometry.attributes.color
    }
    for(const attr of ['position','normal','color']){
      const target=geometry.attributes[attr],source=geo.attributes[attr]
      target.array.set(source.array,start*3)
      // Deform straight into the batched mesh without copying the whole
      // player each frame. The pose routines keep the original attributes.
      if(attr!=='color'&&geo.attributes.position.usage===T.DynamicDrawUsage){
        source.array=target.array.subarray(start*3,start*3+source.array.length)
        target.setUsage(T.DynamicDrawUsage)
        deforms=true
      }
    }
    const count=geo.attributes.position.count
    for(let i=start;i<start+count;i++){
      joints[i*4]=bones.length
      weights[i*4]=1
    }
    if(joint.visible)for(const index of geo.index.array)indices.push(start+index)
    start+=count
    bones.push(joint)
    geo.dispose()
  }
  for(const bone of bones)delete bone.geometry
  parts.length=0
  geometry.setIndex(indices)
  geometry.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  const mesh=new T.SkinnedMesh(geometry,material)
  const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
  mesh.bind(skeleton,new T.Matrix4())
  mesh.boundingSphere=new T.Sphere(point(0,.9,0),2.1)
  geometry.addEventListener('dispose',()=>skeleton.dispose())
  body.add(mesh)
  if(deforms)return ()=>{
    geometry.attributes.position.needsUpdate=true
    geometry.attributes.normal.needsUpdate=true
  }
}

// Athlete-local forward is +Z. Close players use a smooth articulated mesh,
// with rigid pieces of each bone batched together to limit draw calls.
export {catcherRelease} from './player-motion.js'
export function player(team,home,role,person,detail=true,fieldSlot=-1){
  const root=new T.Group(),body=new T.Group()
  root.add(body)
  const reporter=role==='reporter',guest=role==='guest'
  const hit=role==='bat',pitch=role==='pitch',catcher=role==='catch',run=role==='run'||role==='lineup'||role==='relief'||reporter||guest
  // Use the persistent roster slot for appearance. Renaming a player or
  // changing their jersey number shouldn't change their face or build.
  const woman=person.model==='woman'
  const mirrored=!run&&(hit?person.bats:person.throws)==='L'
  if(mirrored)body.scale.x=-1
  const seed=appearanceSeed(person.localId??person.id??person.number)
  const kit={...defaultAppearance(person.localId??person.id??person.number),...person}
  const motionStyle=swingStyle(person.bats,kit.battingStyle)
  const wear=uniformWear(person,seed)
  // Size the legs and trunk separately so the hand, glove and bat can
  // continue to target the same points in the strike zone.
  const height=(kit.height-72)*.0254
  const frame=Math.max(-.09,Math.min(.127,(kit.weight-185-(kit.height-72)*3)*.00143))
  const legScale=1+height*.61,torsoScale=1+height*.51
  const local=import.meta.env?.DEV&&!person.staff?likenessFor(team,person):null
  const likeness=detail?local:null
  const outfit=local?.uniform??leagueUniform(woman)
  const league=outfit&&!local?.uniform
  const keep=new Set(),links=[{},{}]
  const skin=local?.skin??skinTones[person.skinTone]??skinTones[(seed>>>2)%6]
  const hair=local?.hair??hairColors[person.hairColor]??hairColors[(seed>>>12)%6]
  const ink='#0c192c',white='#faf7ec'
  const {cloth,pants,cap,trim,socks=cap,belt=cap,helmetFinish='Gloss'}=person.official?{cloth:'#16253b',pants:'#606775',cap:ink,trim:'#eff5f9'}:reporter?{cloth:'#153350',pants:'#263041',cap:ink,trim:'#5ccbd9'}:kitColors(team,home)
  const {gloveLeather,gloveLaces,battingGloves,armSleeve}=gearColors(kit,team,home)
  const variant=((seed>>>7)%7)/6
  const fabric=detail?new T.MeshStandardMaterial({vertexColors:true,roughness:.82}):
    new T.MeshLambertMaterial({vertexColors:true})
  const parts=[]
  const poly=detail?16:10
  const sphere=new T.SphereGeometry(1,detail?14:10,detail?10:7)
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
  }
  function mesh(parent,geo,mat=fabric){
    if(!detail&&parent!==root){
      const joint=new T.Bone()
      joint.geometry=geo
      parent.add(joint)
      parts.push({joint,geo})
      return joint
    }
    const m=new T.Mesh(geo,mat)
    parent.add(m);m.castShadow=detail
    return m
  }
  function shell(parent,rings,segments=poly,mat=fabric){
    return mesh(parent,profile(rings,segments),mat)
  }
  // Bake one set of ellipsoids per moving part rather than drawing each seam,
  // finger and facial feature separately.
  function shapes(parent,parts,material=fabric){
    const pos=[],nrm=[],rgb=[],idx=[],uv=material.bumpMap?[]:null
    const src=sphere.attributes
    const v=point(),norm=point(),rot=new T.Euler()
    for(const [col,x,y,z,w,h,d,rx=0,ry=0,rz=0] of parts){
      const color=new T.Color(col),offset=pos.length/3
      rot.set(rx,ry,rz)
      for(let i=0;i<src.position.count;i++){
        v.fromBufferAttribute(src.position,i)
        norm.set(v.x/w,v.y/h,v.z/d).normalize().applyEuler(rot)
        v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot)
        pos.push(v.x+x,v.y+y,v.z+z)
        nrm.push(norm.x,norm.y,norm.z)
        if(uv)uv.push(src.uv.getX(i),src.uv.getY(i))
        rgb.push(color.r,color.g,color.b)
      }
      for(const i of sphere.index.array)idx.push(offset+i)
    }
    const geo=new T.BufferGeometry()
    for(const [key,arr] of [['position',pos],['normal',nrm],['color',rgb]])
      geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
    geo.setIndex(idx)
    if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    return mesh(parent,geo,material)
  }
  const pelvis=group(body),trunk=group(body),head=group(trunk,0,league?(woman?.668:.657):.676,0)
  // Both uniforms use the same UVs and skeleton. Fit the pattern to the
  // athlete without moving the pitching hand, strike zone or grip.
  const build=.022*(variant-.5)
  const shoulderWidth=((woman?.181:.20)+build-.014)*(1+frame)
  trunk.scale.set(1+frame,torsoScale,1+frame*1.12)
  head.scale.set(1/(1+frame),1/torsoScale,1/(1+frame*1.12))
  head.scale.multiplyScalar(local?.scale??(woman?.77:.8))
  const boxy=kit.faceShape==='Angular',round=kit.faceShape==='Rounded'
  // Face shape is a head fit, not only a cap-size variation. Apply it at the
  // shared head group so the skull, hairline, ears, and cap stay connected.
  if(league){
    head.scale.x*=round?1.055:boxy?1.018:kit.faceShape==='Long'?.968:1
    head.scale.y*=round?.982:kit.faceShape==='Long'?1.025:1
  }
  pelvis.scale.set(.932+frame*.61,1,.906+frame*.72)
  const autoFacial=woman?'Clean shave':['Clean shave','Stubble','Clean shave','Beard','Mustache','Clean shave','Goatee','Stubble'][(seed>>>9)%8]
  const facial=kit.facialHair==='Auto'?autoFacial:kit.facialHair
  const haircut=kit.hairStyle==='Auto'?(woman?((seed>>>18)%2?'Ponytail':'Braid'):['Fade','Cropped','Curls'][seed%3]):kit.hairStyle
  const helmet=hit||role==='run'||catcher
  let tail=null,tip=null
  if(league&&(haircut==='Long curls'||haircut==='Silver streaks')){
    const silver=haircut==='Silver streaks'
    // Layer tapered ringlets from the cap rim to the shoulders. The inner
    // layer fills the nape, leaving the front of the jersey unobstructed.
    tail=group(head,0,helmet?-.03:-.014,-.09)
    tip=group(tail)
    const pos=[],rgb=[],idx=[],sides=detail?7:5,steps=detail?48:19
    const count=likeness?146:detail?78:13
    for(let j=0;j<count;j++){
      const f=j/(count-1)*2-1,edge=Math.abs(f),angle=1.73*f
      const phase=2.4*j,layer=likeness?.76+.22*(.5+.5*Math.sin(phase*.83)):j%2?.84:1
      const length=likeness?.544-.129*edge**3+.052*Math.cos(phase*2):.432-.16*edge**3+.034*Math.sin(j*7)
      const shade=new T.Color(silver&&j%3===0?'#9495a1':hair).multiplyScalar(layer*(1.15+.34*Math.cos(phase)))
      for(let n=0;n<=steps;n++){
        const u=n/steps,w=phase+u*(13+3*Math.cos(j))+.9*u*u
        const swell=Math.sin(u*2.47),wave=silver?.003+.004*swell:.007+.014*swell
        const radius=(likeness?j%3===1?.003:.006+.007*(.5+.5*Math.sin(phase)):detail?.013:.04)*(1-.35*u)*(1-.96*ease(u,.78,1))*(.08+.92*ease(u,0,.12))
        const x=layer*Math.sin(angle)*(.108+(likeness?.067:.049)*swell)+wave*Math.sin(w)+(likeness?.004*Math.sin(23*u+phase):.002*Math.sin(19*u+phase))
        const z=.09-layer*Math.cos(angle)*.139-(likeness?.12:.099)*ease(u,0,.68)+wave*Math.cos(w)+(likeness?.033*edge**9*(1-u):0)
        for(let k=0;k<sides;k++){
          const a=k*2*pi/sides,base=pos.length/3,next=base+(k===sides-1?1-sides:1)
          const tucked=1-ease(u,0,.24)
          pos.push((x+radius*Math.cos(a))*(1-.17*tucked),(helmet?.026:.037)-u*length,z+radius*Math.sin(a)+.019*tucked)
          const shine=1+.18*Math.cos(2*a+w)
          rgb.push(shade.r*shine,shade.g*shine,shade.b*shine)
          if(n)idx.push(base-sides,next-sides,base,next-sides,next,base)
        }
      }
    }
    const curls=new T.BufferGeometry()
    curls.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    curls.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    curls.setIndex(idx);curls.computeVertexNormals()
    const locks=mesh(tip,curls,detail?new T.MeshStandardMaterial({vertexColors:true,roughness:.62}):undefined)
    locks.name='Hair curls'
  }else if(league&&(haircut==='Braid'||haircut==='Ponytail')){
    const braided=haircut==='Braid'
    const length=.88+variant*.22
    const sheen='#'+new T.Color(hair).multiplyScalar(1.56).getHexString()
    // The tie exits under the rear rim of the helmet or through the cap.
    const anchor=helmet?-.044:-.002
    tail=group(head,0,anchor,-.118)
    // Wrap the hair tie into the nape so it follows cap and head rotation.
    shapes(tail,[[hair,0,-.005,.023,.053,.05,.053],[trim,0,0,-.008,.035,.034,.013]])
    tip=group(tail,0,-.098*length,-.066)
    if(detail){
      tip.position.set(0,0,0)
      tiedHair(tip,mesh,hair,length,braided)
    }else if(braided){
      for(const link of [tail,tip]){
        const locks=[]
        for(let j=0;j<4;j++){
          const width=(link===tip?.027:.034)-.0016*j
          locks.push([j%2?hair:sheen,(j%2?1:-1)*.011,-.013-j*.026*length,
            link===tip?-.01:-.018-j*.016,width,.041,width,.5,0,j%2?.48:-.48])
        }
        if(link===tip)locks.push([trim,0,-.103*length,-.004,.026,.01,.027],
          [hair,0,-.123*length,-.003,.019,.024,.019])
        shapes(link,locks)
      }
    }else{
      shapes(tail,[[hair,0,-.041*length,-.048,.051,.089*length,.048,.67],
        [sheen,.018,-.042*length,-.082,.021,.07*length,.013,.54]])
      shell(tip,[[-.149*length,0,0,hair,.031],[-.116*length,.021,.016,hair,.012],
        [-.074*length,.036,.032,sheen],[-.031*length,.046,.041,hair],
        [.014,.043,.038,hair],[.047,.026,.022,hair]])
    }
  }
  if(league&&detail&&(haircut==='Cropped'||haircut==='Curls')){
    const nape=group(head,0,helmet?-.032:-.015,.003)
    croppedHair(nape,mesh,hair,haircut==='Curls',seed)
  }
  const hat=group(head),cage=group(head)
  hat.name=helmet?'Player helmet':'Player cap'
  cage.name='Catcher mask'
  const skullScale=woman?.77:.8
  const hatOffset=.011
  const seat=league?.054:.153+(outfit.capLift??0)
  const pitchAngle=league?-.077:-.053
  const fit=league?1/skullScale:1
  hat.position.z=hatOffset
  // Size the shell to the roster mesh. Custom scans retain their own fitted crown.
  const temple=league?faceIdentity(seed,woman).temple:0
  const band=league?(helmet?1.012:boxy?1.005:round?1.001:.994)+.014*temple:1
  hat.scale.set(fit*(woman?.91:.87)*band,fit*.96,fit*(woman?.93:.90)*(league&&helmet?1.012:1))
  if(league)head.matrixAutoUpdate=false
  const capMat=detail?new T.MeshStandardMaterial({vertexColors:true,
    roughness:helmet?(helmetFinish==='Matte'?.72:helmetFinish==='Satin'?.48:.29):.83}):fabric
  const shellMesh=mesh(hat,headwear({cap,trim,helmet,catcher,detail}),capMat)
  shellMesh.name=helmet?'Moulded batting shell':'Six-panel fitted crown'
  if(person.official){
    shapes(trunk,[[white,.101,.383,.128,.046,.052,.01],[ink,.101,.385,.137,.034,.041,.009],
      [white,0,.435,.13,.012,.054,.008]])
  }else if(detail&&typeof document!=='undefined'){
    const hatArt=uniformArt(team)
    const mark=team.kit==='state'?hatArt.state:team.kit==='alternate'?hatArt.mascot:(team.kit==='throwback'||team.kit==='wool')?hatArt.shield:hatArt.cap
    const tex=capTexture(mark,mirrored)
    const m=mesh(hat,crestPatch(helmet),new T.MeshStandardMaterial({map:tex,alphaTest:.27,alphaToCoverage:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:.77}))
    m.name='Curved club insignia';m.castShadow=false
  }
  if(reporter)hat.visible=false
  if(catcher){
    keep.add(catcherGear({mesh,trunk,cage,cap,ink,trim,detail}))
  }
  const glove=group(body),bat=group(body)
  const handle=point(),gripFrame=new T.Matrix4()
  const lowerGrip=woman?.058:.061,upperGrip=lowerGrip+(woman?.074:.079)
  const socket=new T.Group()
  socket.name='Bottom hand grip socket'
  // Local -X runs along the lead knuckles toward the barrel.
  socket.rotation.z=pi/2
  const topTarget=group(bat,0,upperGrip,0)
  topTarget.name='Top hand grip target'
  let throwGrip=0
  glove.name='mitt'
  const fieldIndex=fieldSlot>=0?fieldSlot:(team.roster?.findIndex(p=>p.id===person.id)??-1)+1
  const mittKind=catcher?'catcher':pitch||role==='relief'?'pitcher':fieldIndex===2?'first':fieldIndex>=6&&fieldIndex<=8?'outfield':'infield'
  const mitt=!hit&&(!run||role==='relief')?createMitt({glove,mesh,detail,leather:gloveLeather,seam:gloveLaces,kind:mittKind}):null
  const {web,thumb,pocket}=mitt||{}
  if(hit){
    const wood={Maple:'#d09a58',Walnut:'#673b26',Ash:'#e4c797',Black:'#231f26','Two tone':'#211c22'}[kit.batColor]
    const barrel=kit.batColor==='Two tone'?'#c99c6b':wood
    const tape=[[0,0,0,wood],[.003,.027,.027,wood],[.021,.026,.026,wood],[.024,.016,.016,ink]]
    for(let j=0;j<15;j++)tape.push([.028+j*.012,.017,.017,j%2?ink:'#354055'])
    const timber=shell(bat,[...tape,[.209,.016,.016,trim],[.225,.016,.016,trim],[.229,.016,.016,wood],
      [.33,.017,.017,wood],[.34,.018,.018,barrel],[.52,.027,.027,barrel],[.603,.032,.032,barrel],[.61,.032,.032,ink],
      [.62,.032,.032,ink],[.623,.032,.032,barrel],[.846,.034,.034,barrel],[.856,.031,.031,barrel],[.858,.028,.028,barrel],[.858,.023,.023,barrel],[.851,.019,.019,barrel],[.848,0,0,barrel]],detail?40:poly)
    if(detail){
      timber.name='Turned bat'
      const map=canvasTex(256,1024,c=>{
        c.fillStyle='#fff';c.fillRect(0,0,256,1024)
        for(let j=0;j<136;j++){
          c.beginPath()
          for(let v=0;v<=775;v+=8){
            const u=j*2+3*Math.sin(v*.011+j*.12)+.86*Math.sin(v*.037+j)
            c.lineTo(u,v)
          }
          c.strokeStyle=j%4?'#49240b13':'#40241028'
          c.lineWidth=j%3?.63:1.3;c.stroke()
        }
        stainHandle(c)
        for(const x of [64,192]){
          c.save();c.translate(x,196);c.rotate(-Math.PI/2)
          c.strokeStyle='#18121cc9';c.lineWidth=2
          c.beginPath();c.ellipse(0,0,55,22,0,0,pi*2);c.stroke()
          c.font='italic 900 17px "Barlow Condensed"';c.textAlign='center'
          c.fillStyle='#171321';c.fillText('STATE LEAGUE',0,5,85)
          c.font='600 11px Barlow';c.fillText('PRO  /  '+person.number,-106,3)
          c.restore()
        }
        for(let y=790;y<1030;y+=13){
          c.fillStyle='#13172182'
          for(let x=0;x<256;x+=9)c.fillRect(x,y+13*x/256,3,3)
        }
      })
      timber.material=equipmentMaterial('bat',map)
    }
  }
  const down=point(0,-1,0)
  let captureGrip=false,driver,arms
  const palms=[],grips=[]
  const limbs=[-1,1].map(s=>{
    const leather=hit||role==='run'?battingGloves:skin
    const shoe=group(body)
    shoe.name=s>0?'leadCleat':'rearCleat'
    const hand=group(body)
    hand.name=s>0?'leadHand':'rearHand'
    if(s<0||!mitt){
      // Keep morphing hands out of the static equipment batch.
      const handMesh=(parent,geometry)=>{
        const item=new T.Mesh(geometry,fabric)
        parent.add(item);item.castShadow=detail
        return item
      }
      grips[s>0?1:0]=articulatedHand(hand,handMesh,woman,s,leather,leather!==skin,hit)
    }
    palms.push(hand)
    const pad=hit&&s>0&&kit.guards.toLowerCase().includes('shin')
      ?detail?shinGuard(body,mesh,ink,trim):shapes(body,[[ink,0,0,0,.025,.142,.086],[trim,.021,0,0,.012,.031,.08]]):null
    const guards=catcher?shinShell(body,mesh,cap,ink,trim,detail):null
    if(guards)keep.add(guards)
    if(pad)keep.add(pad)
    return (foot,fist,pole,kneePole,yaw=0,roll=0,gesture=0)=>{
      const hip=point(.092*s*(1+frame*.8),-.032,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const knee=joint(hip,foot,.451*legScale,.443*legScale,kneePole)
      if(pad){
        pad.position.copy(knee).lerp(foot,.51)
        if(!detail)pad.position.x+=.068
        else pad.scale.set(1+frame*.7,knee.distanceTo(foot)/.443,1+frame*.7)
        pad.quaternion.setFromUnitVectors(up,knee.clone().sub(foot).normalize())
      }
      if(guards){
        const along=knee.clone().sub(foot)
        guards.scale.y=along.length()/.443
        along.normalize()
        const front=point(Math.sin(yaw),0,Math.cos(yaw)).projectOnPlane(along).normalize()
        const side=along.clone().cross(front)
        guards.position.copy(knee)
        guards.quaternion.setFromRotationMatrix(gripFrame.makeBasis(side,along,front))
      }
      shoe.position.copy(foot)
      shoe.rotation.set(roll,yaw,0,'YXZ')
      const shoulder=point(s*shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(trunk.position)
      const i=s>0?1:0
      const solved=arms?.[i]
      let wrist,elbow
      if(solved){
        shoulder.copy(solved.shoulder)
        wrist=solved.wrist;elbow=solved.elbow
        hand.position.copy(solved.position)
        hand.quaternion.copy(solved.knuckles??solved.q)
        if(solved.grip&&hand===socket.parent){
          socket.quaternion.copy(hand.quaternion).invert().multiply(solved.grip)
            .multiply(new T.Quaternion().setFromAxisAngle(point(0,0,1),s*pi/2))
        }
      }else{
        elbow=joint(shoulder,fist,.32*torsoScale,.321*torsoScale,pole.clone())
        wrist=fist
        hand.position.copy(fist)
        const arm=fist.clone().sub(elbow).normalize()
        const side=point(-s,0,.19).projectOnPlane(arm).normalize()
        hand.quaternion.setFromRotationMatrix(gripFrame.makeBasis(arm.clone().cross(side),arm,side))
      }
      if(hand.userData.presentation)hand.quaternion.slerp(hand.userData.presentation.q,hand.userData.presentation.weight)
      const wristFrame=solved?.q??hand.quaternion
      Object.assign(hand.userData,{shoulder,wrist,elbow,wristFrame})
      Object.assign(links[i],{hip,knee,shoulder,elbow,wrist,wristFrame})
      if(catcher&&s<0&&gesture)hand.quaternion.slerp(new T.Quaternion().setFromAxisAngle(point(1,0,0),pi-.12),gesture)
      if(s>0&&mitt){
        // Position the catch pocket, not the wrist joint, on the incoming ball.
        glove.position.set(0,-.023,-.077).multiply(glove.scale).applyQuaternion(glove.quaternion).add(fist)
      }
    }
  })
  if(hit){
    palms[1].add(socket)
    socket.add(bat)
    bat.position.y=-lowerGrip
  }
  sphere.dispose()
  {
    // Leave only detachable equipment and hair on the original control rig.
    const gear=new Set([...(!reporter?[hat,tail]:[]),cage,glove,bat,...palms,...keep])
    if(!detail){
      for(const {joint} of parts){
        let n=joint
        while(n&&n!==body&&!gear.has(n))n=n.parent
        if(n===body||!n)joint.visible=false
      }
    }else{
      keep.add(trunk)
      for(const child of trunk.children)if(child!==head&&!gear.has(child))child.visible=false
      for(const child of head.children)if(!gear.has(child))child.visible=false
    }
  }
  const syncDistant=detail?null:bindDistantPlayer(body,parts,fabric)
  if(!detail)keep.add(body.children.at(-1))
  const ball=pitch?mesh(root,new T.SphereGeometry(.038,detail?28:12,detail?18:9),
    new T.MeshStandardMaterial({color:'#fff9e2',roughness:.68})):null
  if(ball&&detail){
    const seam=trimBatch(ball,mesh)
    const stitchPoint=(u,d=0)=>{
      const lat=.86*Math.sin(2*u)+d
      return [.038*Math.cos(lat)*Math.cos(u),.038*Math.sin(lat),.038*Math.cos(lat)*Math.sin(u)]
    }
    seam.cord('#9d473e',.00043,...Array.from({length:81},(_,i)=>stitchPoint(2*pi*i/80)))
    for(let i=0;i<108;i++){
      const a=i*2*pi/108
      seam.cord('#bc2b20',.00052,stitchPoint(a-.018,-.073),stitchPoint(a+.013),stitchPoint(a-.018,.073))
    }
    seam.finish()
  }
  // A single patch carries the soft ambient shadow and both individual
  // cleat contacts. Lifting a foot fades its contact without moving the other.
  const contacts=[new T.Vector3(),new T.Vector3()]
  const shade=new T.MeshBasicMaterial({color:0x150d13,transparent:true,opacity:.56,depthWrite:false})
  shade.onBeforeCompile=shader=>{
    shader.uniforms.cleats={value:contacts}
    shader.vertexShader='varying vec2 floorPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloorPoint=vec2(position.x,-position.y);')
    shader.fragmentShader='varying vec2 floorPoint; uniform vec3 cleats[2];\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 centered=floorPoint*vec2(1.8,2.9);
      float ao=.52*exp(-2.1*dot(centered,centered));
      for(int i=0;i<2;i++){
        vec2 f=(floorPoint-cleats[i].xy)*vec2(7.,5.4);
        ao+=cleats[i].z*exp(-1.75*dot(f,f));
      }
      diffuseColor.a*=min(1.,ao)*(1.-smoothstep(.68,.86,length(floorPoint)));
    `)
  }
  const shadow=mesh(root,new T.PlaneGeometry(1.75,1.75),shade)
  shadow.rotation.x=-pi/2;shadow.position.y=.024;shadow.castShadow=false

  const imported=outfit({body,pelvis,trunk,head,glove,bat,palms,role,links,keep,dress,
    kit:{seed,features:kit,socks,belt,kitStyle:kitStyle(team.kit,home),official:person.official,haircut,cloth,trim,ink,pants,skin,hair,facial,variant,armSleeve,mirrored,woman,frame,boxy,round,eyeWear:kit.eyeWear,
      wearMarks:wear.marks,scanOffset:outfit.capLift,shirt:typeof window==='undefined'?null:(person.official||reporter?canvasTex(32,32,c=>{c.fillStyle=cloth;c.fillRect(0,0,32,32)}):jerseyMap(team,person,home,cloth,trim,ink,true,!detail))}})
  // A complete private GLB already contains its own textured head. Only
  // standalone face grids need the control head, which includes the fit scale.
  const animateScan=league&&likeness?.position?sculptedFace(head,likeness):null
  if(!league){
    // Private meshes use a neck-relative pivot. Follow the actual GLB bone.
    body.getObjectByName('Private performance mesh').skeleton.bones[4].add(hat)
  }
  wear.sync()
  const held=point()
  const headHome=head.position.clone(),pivotOffset=point(0,.126,.014)
  const neutralHead=new T.Quaternion()
  const ballPosition=()=>body.localToWorld(held.clone())
  let stride=0,prevTime,jog=0,lastFacing,pivotFacing,previousThrow=0,paceFilter=0,braking=0
  function prepareMotion(names){
    if(!driver){
      driver=motionRig()
      body.add(driver.root)
    }
    if(names)driver.prepare(names)
  }
  let staining=''
  const signature=((seed>>>8)%997)/997
  function pose(t,{plateRise=1,postPitch=1,capturePose=null,pitchType=null,anticipation=0,wind=0,portrait=false,studio=false,showcase=false,stretch=false,swing=-1,aim=[0,0],speed=0,reach=0,throwing=0,live=false,
    trackX=0,trackY=0,confidence=64,fatigue=0,sidearm=0,replay=false,calm=0,frustrated=0,bare=false,backhand=false,pivot=0,calling=0,breeze=0,shield=0,dispute=0,seated=false,sideline=null,salute=-1,waveHello=0,talk=0,mic=0,answer=null,cup=null,greeting=null,emotion=0,slideStyle="",slidePush=0,jump=0,wallPlant=false,stumble=0,unmask=0,sprint=null,watch=0,lookUp=0,celebrate=0,embrace=0,burst=null,gesture=0,lift=0,carrySide=0,duck=0,pile=null,walk=0,returnThrow=0,throwDown=false,load=0,slide=0,readyTime=-1,walkedIn=false,sequence=0,distance=36,firstStretch=0,catchAge=-1,bunt=false,dive=0,getUp=0,power=false,receive=null,transfer=0,tag=0,tagPoint=null,plantPoint=null,recover=0}={}){
    const stain=slide>.62?'slide':dive>.72?'dive':''
    if(!replay&&stain&&stain!==staining)wear.stain(stain)
    staining=stain
    wear.sync()
    const dt=prevTime==null?1/60:Math.min(.12,Math.max(0,t-prevTime))
    prevTime=t
    const pace=(kit.runningStyle==='Long stride'?.83:kit.runningStyle==='Quick feet'?1.18:1)*
      (1+(.0027*(71-(person.height||71)))+.001*((person.speed||70)-70))
    // Step frequency increases more slowly than speed. At a sprint the
    // extra distance comes mostly from longer strides and flight time.
    // Keep the stride distance exact while filtering the walk/run blend.
    // A short final step shouldn't switch the entire torso to a walk.
    const instant=speed/Math.max(.001,dt)
    const rate=instant>paceFilter?19:12
    paceFilter=!live||replay||dt>=.115?instant:mix(paceFilter,instant,1-Math.exp(-dt*rate))
    if(!speed&&paceFilter<.14)paceFilter=0
    const velocity=sprint?sprint.pace:paceFilter
    const cycle=sprint&&sprint.top>5.5?Math.min(4.18,Math.max(3.24,sprint.top*.448/pace))
      :gaitLength(sprint?.top??velocity,pace)
    stride=sprint?.cycles!=null?sprint.cycles*pace*2*pi:sprint?sprint.meters*2*pi/cycle:stride+speed*2*pi/cycle
    const movement=ease(velocity,.075,sprint?.cycles!=null ? .72 : 1.34)*(sprint||speed?1:0)
    jog=sprint?movement:mix(jog,movement,1-Math.exp(-24*dt))
    const gait=runCycle(stride,velocity)
    const travel=cycle/(sprint?.scale||1)
    let pelvicRoll=0
    if(live&&!run&&!speed&&!sprint)jog=jog<.04?0:jog*Math.exp(-dt*9)
    const wave=Math.sin(stride),motion=wave*jog
    const breathClock=(2.07+.61*signature)*t+person.number+.16*Math.sin(t*.78+variant)
    if(!replay&&!studio&&!portrait)wear.work(dt,jog,throwing||wind)
    const breath=(Math.sin(breathClock)-.16*Math.cos(breathClock*2))*(1+.25*wear.exertion)
    const breathe=breath*.005*(1+.28*jog+.46*fatigue)
    let hipYaw=0,lean=.08,tilt=0,turn=0,gaze=0,nod=0
    const hip=point(0,.984+breathe,0)
    const feet=[point(-.174,.069,0),point(.174,.069,0)]
    const fists=[point(),point()]
    const poles=[point(-.58,-1,-.5),point(.58,-1,-.5)]
    const knees=[point(-.28,0,1),point(.28,0,1)]
    const footYaw=[-.17,.17],roll=[0,0]
    const signals=(catcher||pitch)&&!live?batterySigns(readyTime,sequence):null
    const sign=signals?.show||0
    const recoil=catchAge<0?0:ease(catchAge,0,.052)*(1-ease(catchAge,.066,catcher?.235:.185))
    let close=0
    let strideScale=0
    const exchange=transfer
    // Ease the hands down after the throw. Load both knees on the next pitch.
    const fielder=role==='glove'||live&&(pitch||catcher)
    // Carry momentum into the final step. Keep the glove and release
    // targets untouched, and never inherit a braking pose across a cut.
    const slowing=live&&fielder&&!replay&&!sprint&&!throwing&&dt>0&&dt<.115
    braking=slowing?Math.max(braking*Math.exp(-dt*10),ease(paceFilter-instant,.68,3.9)):0
    const settled=throwing?ease(throwing,1.57,2.53):1
    const rest=fielder?settled*(1-clamp(Math.max(jog,reach,firstStretch,transfer,tag,
      dive,slide,jump,stumble,calling,pivot,shield,unmask,dispute,talk))):0
    const phase=t*(1.46+.22*variant)+signature*2*pi
    const shift=Math.sin(phase)*.64+.36*Math.sin(.59*phase+signature*5)
    const readyLoad=live?0:anticipation
    const relax=rest*(1-readyLoad)
    // Rest length follows this skeleton, including the shoulder drop from weight shift.
    const handHeight=hipY=>hipY-.213*torsoScale
    const gatherAtBelt=relax*ease(Math.sin(phase*.37+signature*7),.27,.88)
    glove.rotation.set(0,0,0)
    if(ball)ball.visible=false
    arms=null
    const batting=hit&&!bunt&&!walk
    const pitching=pitch&&!live&&!studio
    // Let the glove take over progressively as the player closes on the ball.
    // A tiny reach or the first frame of a slide used to drop the full clip.
    const task=Math.max(slide,dive,tag,jump,celebrate,pile?1:0,reach,transfer,calling,stumble,firstStretch)
    const gaitWeight=(run||fielder)&&!throwing?jog*(1-ease(task,0,.8)):0
    const moving=gaitWeight>.001
    if(!driver&&(hit||pitching||throwing||moving))prepareMotion()
    // Preserve the contact clock. Let the last third coast into the wrap
    // with zero velocity instead of abruptly stopping on the final frame.
    const motionTime=finishPhase(clamp(swing))
    const take=batting?battingTake(driver,t,motionTime,ease(load,.28,1),recover):
      pitching||throwing?deliveryTake(driver,throwing||wind,!!throwing,distance):
      moving?driver.sample(['Walk',(stride/(2*pi)+1)%1,1-gait.run],['Run',(stride/(2*pi)+1)%1,gait.run]):null
    if(hit){
      // Stances converge into the same hitting plane as the front foot plants.
      const s=motionTime,cock=ease(load,.28,1),active=1-recover
      const stance=1-ease(s,0,.37)*active
      const open=person.stance==='Open'?stance:0
      const compact=person.stance==='Compact'?stance:0
      const upright=person.stance==='Upright'?stance:0
      const step=ease(s,.045,.33)*active,finish=ease(s,.48,1)*active
      const strike=ease(s,.08,impactPhase)*(1-ease(s,.48,1))*active
      const square=bunt?ease(s,0,.37)*active:0
      const coil=cock*(1-step)*(1-square)
      const pull=ease(s,.03,.735)*(1-square)*active
      const weight=step*(1-square)
      hip.set(-.023-.057*coil+.129*weight,.926+breathe*stance-.028*coil+.029*weight,-.021)
      const rock=Math.sin(t*(2.35+signature)+seed%13)*stance*(1-cock)
      hip.z+=.043*rock
      hip.x+=.066*(signature-.5)*stance+.018*rock
      hip.y+=.043*(signature-.5)*stance+.029*upright-.068*compact
      hipYaw=.28*open-.18-.22*coil+1.27*ease(s,0,.54)*(1-square)*active+.65*square
      lean=.159+.105*compact-.094*upright+.049*coil-.078*finish-.061*strike*aim[1]
      tilt=-.037-.082*pull
      turn=.31*open-.45-.16*variant-.235*coil+2.02*pull+1.5*square
      gaze=1.33+.16*finish;nod=.067+.069*strike
      feet[0].set(-.31-.02*variant,.069+.052*weight,-.048)
      feet[1].set(.295+.026*variant-.062*coil+motionStyle.stride*weight,.069+motionStyle.lift*coil,.032)
      feet[1].z-=.171*open;footYaw[1]+=.44*open
      if(kit.battingStyle==='Wide base'){
        feet[1].x+=.118*(1-step)
        hip.y-=.062*(1-step)
        knees[1].x+=.18*(1-step)
      }else if(kit.battingStyle==='Closed stance'){
        feet[1].z+=.14*(1-step)
        turn-=.16*(1-step)
        footYaw[1]-=.22*(1-step)
      }else if(kit.battingStyle==='Leg kick'){
        feet[1].y+=.089*coil
        feet[1].x-=.099*coil
        hip.x-=.037*coil
        knees[1].x-=.57*coil
      }else if(kit.battingStyle==='Toe tap'){
        feet[1].y+=.054*Math.sin(2*pi*cock)*(1-step)
        roll[1]=.31*coil
      }else if(kit.battingStyle==='Quiet hands'){
        feet[1].y-=.092*coil
        turn+=.16*stance
      }
      // The front foot catches the stride before the back heel turns.
      // Keep the toe planted through the drive and the lead knee braced.
      const pivotDrive=ease(s,.172,.543)*(1-square)*active
      footYaw[0]+=1.21*pivotDrive;footYaw[1]+=.59*weight
      roll[0]=1.12*pivotDrive
      pelvicRoll=.043*coil-.057*pivotDrive
      plant(feet[0],-.31-.02*variant,-.048,-.17,footYaw[0],roll[0])
      // Keep the stride shoe up while traversing the box, including a
      // checked swing with no prior leg load and the reset between pitches.
      feet[1].y+=.059*Math.sin(pi*step)
      feet[1].y=Math.max(feet[1].y,.069+.13*Math.sin(roll[1]))
      knees[0].x+=1.84*pivotDrive;knees[1].x+=.53*weight
      const grip=point(-.242-.066*coil+.326*step+.249*finish,
        1.356+.039*variant+.045*coil+.093*finish+breathe*2,.328-.056*coil+.023*step-.32*finish)
      grip.y+=.087*upright-.081*compact
      grip.z-=.052*compact
      const plane=contactGrip(aim[0],aim[1],bunt)
      grip.lerp(point(plane.x,plane.y,plane.z),bunt?square:strike)
      const arc=2.13+.15*Number(power)*ease(s,0,.27)
      const sweep=arc*(2*ease(s,.087,impactPhase*2-.087)-1)
      let angle=mix(sweep,2*pi-2.13,recover)+(1.24+.38*Number(power))*finish
      const rest=.965+.11*rock*(signature>.55?1:-.55)+.35*(signature-.5)*stance+.123*variant-.31*finish+.083*upright+(kit.battingStyle==='Quiet hands'?.004:.054)*Math.sin((3.1+2.4*signature)*t+signature*6)*(1-cock)
      let raise=mix(rest,plane.angle+.28*(s-impactPhase),strike)+.49*Math.sin(pi*recover)
      // FK from the capture supplies the body and both hand paths. Project
      // the shared grip into game space only near the selected contact point.
      const capture=take??driver.sample(['Bunt',square])
      const attack=ease(s,.15,.43)*(1-ease(s,.49,.76))*active
      const unwind=ease(s,.55,.98)*active
      const drive=1-clamp(walk)
      hipYaw=mix(hipYaw,capture.yaw,drive)
      turn=mix(turn,capture.turn,drive)
      if(batting&&!capture.adobe)turn=T.MathUtils.clamp(turn,-.63,2.36)
      lean=mix(lean,capture.lean*.82-.09*aim[1]*attack,drive)
      tilt=mix(tilt,capture.tilt*.62-.08*aim[1]*attack,drive)
      hip.z-=(.204-(aim[0]<0?.112:.239)*aim[0])*attack
      // Load over the rear instep, then lead the shoulders into contact.
      const loadShift=coil*(1-unwind)*drive
      hip.x-=.106*attack+.021*loadShift
      hip.x+=.027*ease(s,.19,.46)*(1-unwind)*active
      const driveLead=Math.sin(pi*ease(s,.14,.45))*active*(1-square)
      hipYaw+=(.074+.034*Number(power))*driveLead
      turn-=.039*driveLead
      hip.x+=.017*driveLead
      // The lead foot takes weight before the rear shoulder comes through.
      lean+=.024*driveLead
      const personal=stance*(1-cock)*(1-square)*drive
      // New setups settle back into the captured load before contact.
      const wide=person.stance==='Spread'?personal:0
      const closed=person.stance==='Closed'?personal:0
      const high=person.stance==='High hands'?personal:0
      feet[1].x+=.072*wide
      feet[0].x-=.042*wide
      hip.y-=.037*wide
      feet[1].z+=.105*closed
      footYaw[1]-=.16*closed
      hipYaw-=.115*closed
      const wrap=ease(s,.64,.94)*active
      turn+=personal*(motionStyle.coil-.086)*1.4-.128*closed+wrap*(motionStyle.wrap-5.04)*.48
      hipYaw+=wrap*(motionStyle.wrap-5.04)*.31
      lean+=wrap*(motionStyle.settle+.12)*.34
      hip.y+=personal*(.028-motionStyle.sit)
      hipYaw+=personal*(motionStyle.stride-.1)*.74
      lean+=.066*(signature-.5)*personal
      tilt+=.042*(variant-.5)*personal
      footYaw[1]+=.15*(variant-.5)*personal
      feet[1].x+=(signature-.5)*.068*personal
      hip.y-=motionStyle.sit*(1-attack)
      hip.y+=.13*aim[1]*attack
      // Keep both stride anchors reachable through the recorded weight shift.
      const rotation=new T.Euler(.115+.21*lean,hipYaw,pelvicRoll,'YXZ')
      for(let i=0;i<2;i++){
        const bend=i?.92-.69*weight:.93-.41*unwind
        const joint=point((i?1:-1)*.092*(1+frame*.8),-.032,0).applyEuler(rotation)
        const reach2=(.451**2+.443**2+2*.451*.443*Math.cos(bend))*legScale**2
        const span2=(hip.x+joint.x-feet[i].x)**2+(hip.z+joint.z-feet[i].z)**2
        const limit=feet[i].y+Math.sqrt(Math.max(.04,reach2-span2))-joint.y-height*.606*ease(hip.y,.22,.92)
        const delta=hip.y-limit
        hip.y-=.5*(delta+Math.sqrt(delta*delta+.000144))
      }
      const finishFrame=new T.Euler(lean,turn,tilt,'YXZ')
      const wrists=capture.limbs.map(([thigh,shin,u,f],i)=>{
        knees[i].lerp(thigh.clone().sub(shin).normalize(),.58*drive)
        poles[i].copy(u).sub(f).normalize()
        return point((i?1:-1)*shoulderWidth,.401*torsoScale,0).applyEuler(finishFrame)
          .add(hip).addScaledVector(u,.30*torsoScale).addScaledVector(f,.272*torsoScale)
      })
      if(batting&&capture.adobe){
        const lead=wrists[1]
        lead.y+=height*.606
        const barrel=capture.barrel
        const contact=ease(s,.085,.35)*(1-ease(s,.46,.74))*active
        const past=s-impactPhase
        const target=point(plane.x+past*1.29,plane.y+(power?.28:.185)*past+1.36*past*past,plane.z+.09*past)
        // Flatten the measured barrel path into the selected plate plane.
        // Interpolate elevation separately so opposing headings cannot cancel.
        const level=ease(s,.147,.372)*(1-ease(s,.46,.71))*active
        const sweep=Math.atan2(barrel.x,barrel.z)
        const track=T.MathUtils.clamp(7.35*past,-1.86,1.79)
        angle=track+Math.atan2(Math.sin(sweep-track),Math.cos(sweep-track))*(1-level)
        raise=mix(Math.asin(T.MathUtils.clamp(barrel.y,-1,1)),plane.angle+(power?.94:.76)*past,level)
        barrel.set(Math.sin(angle)*Math.cos(raise),Math.sin(raise),Math.cos(angle)*Math.cos(raise))
        grip.copy(lead).add(point(0,.044,.012).applyQuaternion(capture.palms[1]))
          .addScaledVector(barrel,-lowerGrip).lerp(target,contact)
        gaze-=.44*attack
        nod+=.19*attack
      }else if(batting){
        const center=wrists[1].lerp(wrists[0],.5)
        center.y+=height*.606+.036
        center.z+=.053
        const local=center.sub(hip).applyQuaternion(new T.Quaternion().setFromEuler(finishFrame).invert())
        local.z=Math.max(.272,local.z)
        local.x=T.MathUtils.clamp(local.x,-.176,.22)
        local.y=T.MathUtils.clamp(local.y,.358-.203*ease(s,.08,.32),.453)
        grip.copy(local.applyEuler(finishFrame)).add(hip)
        const past=s-impactPhase
        const lift=.27+.15*Number(power)
        const target=point(plane.x+past*1.49,plane.y+lift*past,plane.z+.125*past)
        grip.lerp(target,attack)
        // The optical take lacks finger markers. Carry a continuous
        // contact tangent into the two-handed finish for this clip.
        const u=clamp(past/.55)
        const finishYaw=7.24*.55*u*(1-u)**2+motionStyle.wrap*u*u*(3-2*u)
        const finishPitch=mix(plane.angle+1.56*past,motionStyle.loft,ease(u,0,.52))
        if(past>=0){
          angle=finishYaw
          raise=mix(finishPitch,motionStyle.settle,ease(u,.37,1))
        }else{
          angle=-1.629*(1-(s/impactPhase)**2)
          raise=mix(1.12,plane.angle+past*1.56,ease(s,.06,.37))
        }
        if(recover){
          const startAngle=-1.629
          const endAngle=startAngle+2*pi*Math.round((angle-startAngle)/(2*pi))
          angle=mix(angle,endAngle,recover)
          raise=mix(raise,1.12,recover)+.82*Math.sin(pi*recover)
        }
        const wrap=point(.116,.388,.36).applyEuler(finishFrame).add(hip)
        grip.lerp(wrap,unwind)
        if(s>.65)grip.lerp(wrap,ease(s,.65,.94)*active)
        gaze-=.44*attack
        nod+=.19*attack
        if(showcase){gaze=.64+.12*rock;nod=.027}
      }
      if(!walk&&!bunt){
        const waggle=.44*Math.sin(phase*1.84)+.56*Math.sin(phase*2.73)
        grip.y+=personal*((signature-.5)*.048+.012*waggle)+.066*high-.034*wide
        raise+=.075*high-.09*wide
        grip.z+=.024*closed
        grip.z+=personal*(variant-.5)*.053
        raise+=personal*(kit.battingStyle==='Quiet hands'?.008:.035)*waggle
      }
      if(readyTime>=0&&swing<0&&!walk){
        const {tap,tug,waggle,point:salutePitcher,dig,rock}=batterRoutine(readyTime,sequence,seed,walkedIn)
        // Move the shared grip before the hand and arm constraints are solved.
        grip.y+=.031*waggle+.06*rock
        raise+=.23*waggle+.10*rock
        angle+=.115*waggle
        grip.lerp(point(.12,1.245,.42),salutePitcher)
        angle=mix(angle,1.23,salutePitcher)
        raise=mix(raise,.28,salutePitcher)
        const scuff=dig*Math.sin((readyTime-(walkedIn?1.85:0))*11)
        feet[0].x+=.045*scuff
        feet[0].y+=.019*Math.abs(scuff)
        footYaw[0]+=.14*scuff
        hip.x+=.034*dig-.048*rock
        hip.y-=.044*dig+.052*rock
        turn-=.11*rock
        lean+=.058*dig
        nod+=.19*dig
        gaze=mix(gaze,.23,dig)
        const look=tug+tap
        nod+=.48*look
        gaze=mix(gaze,.085,look)
        turn=mix(turn,-.08,look)
        hip.y-=.071*tap
        lean+=.231*tap+.063*tug
        // Sweep the barrel out in front before dropping it to the plate.
        angle=mix(angle,.14,ease(tap,0,.67))
        raise=mix(raise,-1.135,ease(tap,.23,1))
        grip.lerp(point(.018,.805,.45),tap)
        grip.lerp(point(-.051,1.087+.015*Math.sin(23*readyTime),.462),tug)
        angle=mix(angle,-1.18,tug)
        raise=mix(raise,.59,tug)
      }
      const dir=point(Math.sin(angle)*Math.cos(raise),Math.sin(raise),Math.cos(angle)*Math.cos(raise))
      if(square)dir.lerp(point(0,Math.sin(plane.angle),Math.cos(plane.angle)),square).normalize()
      if(walk){
        const weight=clamp(walk)
        hip.lerp(point(gait.sway,gait.height,0),weight)
        hipYaw=mix(hipYaw,gait.hip,weight)
        turn=mix(turn,gait.yaw,weight);gaze=mix(gaze,0,weight)
        lean=mix(lean,.064,weight)
        tilt=mix(tilt,gait.roll*.52,weight)
        pelvicRoll=-.04*weight*Math.cos(stride)
        for(const i of [0,1]){
          const side=i?1:-1
          const foot=gait.step(side,travel,legScale)
          feet[i].lerp(point(foot.x,foot.y,foot.z),weight)
          roll[i]=mix(roll[i],foot.roll,weight)
          footYaw[i]=mix(footYaw[i],side*.073,weight)
        }
        // Keep the carrying wrist below the shoulder, with space for the
        // elbow to trail the torso throughout the stride.
        grip.lerp(point(-.342,.963+.017*Math.cos(stride),.235-.067*wave),weight)
        dir.lerp(point(-.24,.76,-.603),weight).normalize()
      }
      if(!bunt&&!walk){
        // Short, compact hitters need extra room on the return path.
        const skull=head.position.clone().multiply(trunk.scale).applyEuler(finishFrame).add(hip)
        skull.y+=height*.606*ease(hip.y,.22,.92)
        const closest=T.MathUtils.clamp(skull.clone().sub(grip).dot(dir),0,.858)
        const clearance=grip.clone().addScaledVector(dir,closest).sub(skull)
        const margin=(tail?.218:.208)-clearance.length()
        if(margin>0)grip.addScaledVector(clearance.normalize(),margin)
      }
      // The palm drives the bat. Re-grip the rear hand during a one-handed walk.
      const carrying=walk>0
      const owner=palms[carrying?0:1]
      if(socket.parent!==owner)owner.add(socket)
      socket.rotation.set(0,0,carrying?-pi/2:pi/2)
      bat.position.set(0,carrying?-upperGrip:-lowerGrip,0)
      bat.quaternion.identity()
      topTarget.position.y=upperGrip+square*.257
      handle.copy(dir)
      fists[1].copy(grip).addScaledVector(dir,lowerGrip)
      fists[0].copy(grip).addScaledVector(dir,topTarget.position.y)
      if(walk){
        const shoulder=point(shoulderWidth,.401*torsoScale,0)
          .applyEuler(new T.Euler(lean,turn,tilt,'YXZ')).add(hip)
        const free=point()
        const palm=gait.reach(1,shoulder,free,torsoScale)
        palm.x=Math.max(palm.x,shoulder.x+.055)
        palm.y=Math.min(palm.y,shoulder.y-.26)
        fists[1].lerp(palm,ease(walk,0,.85))
      }
      // Keep the lead elbow forward of the jersey and the rear elbow out
      // from the ribs. Both hints rotate with the captured chest.
      if(capture.adobe){
        const zone=ease(s,.21,.375)*(1-ease(s,.57,.77))*active
        poles[1].lerp(point(.82,-.62,.27),zone)
        poles[0].lerp(point(-.93,-.71,-.24),zone)
      }else{
        poles[0].multiplyScalar(.48).add(point(-.85,-.68,.18).applyEuler(finishFrame))
          .lerp(point(-.84,-.35,.78).applyEuler(finishFrame),ease(s,.48,.71)*active)
        poles[1].multiplyScalar(.25).add(point(.56,-.53,.97).applyEuler(finishFrame)).lerp(point(1.08,-.61,.26).applyEuler(finishFrame),ease(s,.46,.66)*active)
      }
    }else if(studio&&pitch){
      hip.set(-.022,.987+breathe*.24,.012)
      hipYaw=.12;turn=-.086+breathe*.92;tilt=-.025;lean=.019-breathe*.54
      gaze=.075;nod=.022+.008*Math.sin(t*1.3)
      feet[0].set(-.124,.069,-.09);feet[1].set(.17,.069,.096)
      footYaw[0]=-.34;footYaw[1]=.18
      knees[0].set(-.36,0,1);knees[1].set(.18,0,1)
      fists[0].set(-.251+breathe*.65,1.116+breathe,.249+.004*Math.sin(t*1.91))
      fists[1].set(.26,.824+breathe*.57,.166-breathe*.7)
      poles[0].set(-.28,-.96,-.72);poles[1].set(.40,-.1,-.94)
      glove.rotation.set(-.38,-.4,-2.77,'YXZ')
      close=.34
      ball.visible=true
    }else if(pitch&&!live){
      const p=pitchingPose(wind,stretch,kit.pitchingStyle,variant,kit.armSlot)
      const idle=breathe*(1-ease(wind,0,.18)+ease(wind,2.13,2.38))
      hip.fromArray(p.hip);hip.y+=idle
      hipYaw=p.hipYaw;turn=p.turn;lean=p.lean;tilt=p.tilt
      for(const [i,step] of [p.rear,p.lead].entries()){
        feet[i].fromArray(step)
        footYaw[i]=step[3];roll[i]=step[4]
      }
      // Roll up off the rubber without sweeping the back foot sideways.
      plant(feet[0],-.144,0,-.76,footYaw[0],roll[0],1-ease(wind,.97,1.086))
      const drive=ease(wind,.71,1.14)*(1-ease(wind,1.4,1.83))
      knees[0].set(-.83+.94*drive,-.83*drive,1)
      knees[1].set(.18-.99*p.lift,.54*p.lift,1)
      fists[0].fromArray(p.hand);fists[1].fromArray(p.glove)
      const ritual=signals.target
      for(const fist of fists){
        fist.y+=idle+(.156*variant-.062)*ritual
        fist.z+=.04*ritual
      }
      if(readyTime>=0){
        const wipe=ease(readyTime,.12,.49)*(1-ease(readyTime,.6,1.06))
        fists[0].lerp(point(-.095+.068*Math.sin(readyTime*6),1.69+(person.number%2?.03:-.086),.19),wipe)
      }
      if(catchAge>=-.56){
        // Offer the mitt to the catcher, then absorb the return toss.
        const offer=ease(catchAge,-.56,-.085)*(1-ease(catchAge,.087,.389))
        fists[1].lerp(point(.19,1.38,.52),offer)
        fists[0].lerp(point(-.27,1.189,.215),offer)
      }
      if(portrait)for(const fist of fists)fist.y-=.16
      poles[0].fromArray(p.elbow)
      poles[1].set(1,-.8+.44*drive,-.73)
      const split=ease(wind,.49,.796)*(1-ease(wind,1.83,2.38))
      glove.rotation.set(-.13+.41*drive,.84-.96*split,-.49*split-.82*drive,'YXZ')
      ball.position.fromArray(ballOffset).add(fists[0])
      if(mirrored)ball.position.x*=-1
      ball.visible=wind>.51&&wind<=1
      nod=.038+.075*drive+signals.nod
      gaze=signals.shake
      close=.65*(1-split)*(1-ease(catchAge,-.56,-.085))+.24*ritual
    }else if(catcher&&!live){
      hip.set(0,.469+breathe,-.18)
      lean=.288
      knees[0].set(-.42,.12,1);knees[1].set(.42,.12,1)
      feet[0].x=-.296;feet[1].x=.296
      footYaw[0]=-.34;footYaw[1]=.34
      footYaw[0]=-.57;footYaw[1]=.57
      fists[0].set(-.30,.48,-.076)
      fists[1].set(.019,.793+breathe,.508)
      if(readyTime>=0){
        fists[0].lerp(point(-.012,.347,.148),sign)
        fists[1].lerp(point(.265,.587,.241),sign)
        fists[1].y+=.072*signals.target
        fists[1].z+=.088*signals.target
        nod=.12*sign
        glove.rotation.z=.19*sign
        close=.38*sign
      }
      if(receive){
        const lateral=T.MathUtils.clamp(receive.x,-.43,.43)
        const framePitch=catchAge<0?0:ease(catchAge,.055,.18)*(1-ease(catchAge,.27,.44))
        hip.x=lateral*.48*reach
        knees[lateral>0?1:0].x+=.36*lateral*reach
        fists[0].z-=.065*reach
        close=Math.max(close,.67*framePitch)
        tilt-=lateral*.41*reach
        turn+=lateral*.63*reach
        gaze+=lateral*.72*reach
        hip.y+=Math.min(.38,Math.max(-.104,(receive.y-.85)*.64))*reach
        fists[1].lerp(receive,reach)
        fists[1].z-=.033*framePitch
        glove.rotation.y-=.46*lateral*reach
        glove.rotation.z=-2.39*(1-ease(receive.y,.43,.91))*reach
        nod=(.98-receive.y)*.34*reach
      }
      if(receive&&receive.y<.49){
        const block=reach*ease(.49-receive.y,0,.25)
        hip.y-=.049*block
        lean+=.22*block
        fists[0].lerp(point(-.165,.293,.034),block)
        knees[0].y-=.52*block;knees[1].y-=.52*block
      }
      if(returnThrow>0){
        // Pop up, transfer at the chest and toss back to the mound.
        const phase=clamp(returnThrow)
        const rise=ease(phase,0,.37)*(1-ease(phase,.67,1))
        const meet=ease(phase,0,.18),cock=ease(phase,.18,.39)
        const toss=ease(phase,.372,.582),finish=ease(phase,.534,.719)
        const settle=ease(phase,.73,1)
        hip.y+=(throwDown?.453:.384)*rise;hip.z+=(throwDown?.216:.128)*rise
        if(throwDown){
          const step=ease(phase,.19,.467)
          feet[1].z+=.401*step*(1-settle)
          feet[1].y+=.12*Math.sin(pi*step)
          footYaw[1]-=.53*step*(1-settle)
          lean+=.215*finish*(1-settle)
        }
        hipYaw+=(-.49*cock+.88*ease(phase,.315,.529))*(1-settle)
        turn=(-.858*cock+1.21*toss+.39*finish)*(1-settle)
        tilt-=.157*toss*(1-settle)
        poles[0].lerp(point(-1,-.51+.64*cock-.78*toss,-.56+1.33*ease(phase,.301,.49)),cock*(1-settle))
        lean+=(-.19*cock+.27*toss+.14*finish)*(1-settle)
        const chest=point(.066,.806+.38*rise,.391)
        fists[1].lerp(chest,meet*(1-settle))
        fists[0].lerp(chest.clone().add(point(-.061,-.017,.012)),meet*(1-settle))
        fists[0].lerp(returnHand(phase),ease(phase,.18,.283)*(1-settle))
        fists[1].lerp(point(.275,1.072,.272),toss*(1-settle))
        transfer=ease(meet,.59,.96)
        close=.96*(1-cock)
        roll[0]=.35*toss*(1-settle)
        footYaw[0]+=.56*toss*(1-settle)
        plant(feet[0],-.296,0,-.57,footYaw[0],roll[0])
      }
    }else{
      const slideT=run?slide:ease(slide,0,.9),sprawl=ease(dive)
      const headFirst=run&&slideStyle==='head'
      const low=receive?1-ease(receive.y,.16,1.04):0
      const down=reach*low*(1-sprawl)*(1-slideT)
      const legs=jog*(1-slideT)*(1-sprawl)
      const running=legs*(1-reach*.62)
      const footDrive=mix(running,legs,ease(velocity,1.1,3.2))
      const brace=braking*(1-slideT)*(1-sprawl)*(1-reach)*(1-tag)*(1-firstStretch)*(1-jump)
      hip.set(0,mix(run?.959:.925,gait.height,running)-.39*down+breathe*(1-running),0)
      hip.lerp(headFirst?point(0,.205,-1.03):point(0,.145,-.891),slideT).lerp(point(0,.17,.19),sprawl)
      lean=mix(run?.055:.242,.055+.09*gait.run+.085*gait.drive,running)+.714*down
      lean=mix(lean,headFirst?1.46:-.743,slideT)
      if(kit.runningStyle==='Forward lean')lean+=.092*running*gait.run
      lean=mix(lean,1.462,sprawl);nod=-.61*sprawl
      turn=.17*motion+.107*slideT
      if(rest){
        const balance=relax*Math.sin(.56*phase+signature*7)
        hip.x+=relax*(.031*shift+.021*(variant-.5))+.019*balance
        pelvicRoll+=.027*balance
        knees[0].y+=.075*balance
        knees[1].y-=.075*balance
        hip.y+=relax*.022-rest*readyLoad*.067
        lean+=rest*readyLoad*.155-relax*(.102+.025*shift)
        tilt-=.041*shift*relax
        turn+=relax*(.06*shift-.034)
        gaze+=.069*relax*Math.sin(.75*phase)
        hip.z+=.012*relax*Math.sin(phase*.7)
        hipYaw+=.04*shift*relax
        nod+=.035*rest*readyLoad
      }
      hip.y-=.052*brace
      hip.z-=.028*brace
      lean-=.085*brace
      hipYaw-=.145*motion
      if(run){
        gaze=watch*(1-slideT)
        nod=-lookUp*(1-slideT)
        turn+=gaze*(.38-.24*running)
        if(sprint){
          const brake=(sprint.brake||0)*running
          const launch=(1-ease(sprint.meters,0,4.4))*running*(1-brake)
          lean+=.14*launch
          hip.y-=.046*launch
          hip.y-=.073*brake
          lean-=.18*brake
          tilt+=.218*(sprint.bank||0)*running
        }
      }
      // Preserve planted feet and baseball targets. Cross-fade the captured
      // trunk and arm movement out before a dive, slide or reaching catch.
      const captured=running>0?gait:null
      if(captured){
        turn+=(gait.yaw-.17*wave)*running
        hipYaw+=(gait.hip+.145*wave)*running
        tilt+=.52*gait.roll*running
        hip.x+=gait.sway*running
        pelvicRoll=-.042*running*Math.cos(stride-.19)
      }
      const reachSide=sprawl*(backhand?-1:1)
      const trailLeg=backhand?0:1
      tilt+=.19*reachSide
      hip.x+=.061*reachSide
      for(let i=0;i<2;i++){
        const side=i?1:-1
        feet[i].set(side*((run?.135:.202)+.078*down),.069,-.11*down)
        if(captured){
          const step=gait.step(side,travel,legScale)
          feet[i].lerp(point(step.x,step.y,step.z),footDrive)
          roll[i]=step.roll*footDrive
          footYaw[i]=mix(footYaw[i],side*.053,footDrive)
          knees[i].x*=1-.81*footDrive
        }
        if(brace){
          feet[i].x+=side*.025*brace
          feet[i].z+=side*.075*brace*Math.cos(stride)
          feet[i].y=mix(feet[i].y,.069,.66*brace)
          roll[i]*=1-.63*brace
        }
        feet[i].lerp(headFirst?point(side*.16,.124,-1.88):point(i?.067:-.186,.079,i?0:-.421),slideT)
        feet[i].lerp(point(side*.225-.11*reachSide,i===trailLeg?.29:.165,-.639),sprawl)
        roll[i]+=(headFirst?1.42:-.89)*slideT+1.16*sprawl
        if(run){
          const settle=(1-running)*ease(Math.sin(phase*.43+side*1.64),.4,.93)
          fists[i].set(hip.x+side*(.238+frame*.18+.013*shift),handHeight(hip.y)+.012*Math.sin(phase+side),
            .051+.032*Math.sin(phase*.81+side)).lerp(point(side*.195,hip.y+.006,.124),settle)
          poles[i].set(side*(.25+.47*settle),-.4,-1)
        }
        else{
          fists[i].set(side*.262,.974,.294)
          poles[i].set(side*.37,-.64,-1)
        }
        if(captured){
          const shoulder=point(side*shoulderWidth,.401*torsoScale,0)
            .applyEuler(new T.Euler(lean,turn,tilt,'YXZ')).add(hip)
          const bend=point()
          const target=captured.reach(side,shoulder,bend,torsoScale,clamp((velocity-3)/5))
          fists[i].lerp(target,running)
          poles[i].lerp(bend,running)
        }
        fists[i].lerp(point(.112*side,.181,.694),down)
        fists[i].lerp(headFirst?point(side*.159,.116,i?.005:-.12):point(side*.472,.242,-1),slideT)
        fists[i].lerp(point(side*.174,.194,i?1.377:1.11),sprawl)
        if(!i&&sprawl)fists[i].lerp(point(-.32,.115,.57),sprawl*ease(getUp,.05,.55))
      }
      if(receive){
        // Shift weight over the glove before extending the catching arm.
        const extend=clamp((receive.z-.47)*1.7)*reach
        hip.z+=.31*extend*(1-sprawl)
        hip.x+=Math.max(-.29,Math.min(.27,(receive.x-.15)*.54))*reach
        lean+=.17*extend*(1-down)*(1-sprawl)-.32*ease(receive.y,1.1,1.79)*reach
        nod=(1-receive.y)*.32*reach-.55*sprawl
        fists[bare?0:1].lerp(receive,catchAge>=0&&!tag?1:reach)
        const outside=clamp((Math.abs(receive.x)-.15)/.55)*reach
        glove.rotation.z=-2.5*down-1.16*sprawl-.51*Math.sign(receive.x)*outside*(1-down)
        if(!bare&&!sprawl&&!tag&&!firstStretch){
          // Trail the pocket with the free hand on a chest-high two-hand catch.
          const cover=reach*(1-outside)*(1-low)*(1-ease(receive.y,1.4,1.82))
          fists[0].lerp(point(receive.x-.164,receive.y-.074,receive.z-.118),cover*.83)
        }
        glove.rotation.y=backhand?-1.85*reach:-.22*reach
        if(backhand){turn-=.45*reach;glove.rotation.z-=.78*reach}
        if(bare){
          fists[1].lerp(point(.42,.89,.04),reach)
          hip.y-=.082*down*reach;turn+=.26*reach
          glove.rotation.z=-.42*reach
        }
      }
      if(firstStretch){
        // Anchor the back cleat on the bag and split the stance to the
        // infield side. Keep the lead leg clear of the runner’s lane.
        const anchor=ease(firstStretch,0,.54)
        feet[0].lerp(point(-.019,.112,-.022),anchor)
        footYaw[0]=mix(footYaw[0],-.91,anchor)
        roll[0]*=1-anchor
        const long=receive?ease(receive.z,.46,.91):0
        const lateral=receive?T.MathUtils.clamp(receive.x-.14,-.29,.29):0
        const scoop=receive?1-ease(receive.y,.19,.64):0
        feet[1].lerp(point(.397-.232*long+.44*lateral,.069,.79+.114*long-.075*scoop),firstStretch)
        feet[1].y+=.092*Math.sin(firstStretch*pi)
        footYaw[1]=mix(footYaw[1],-.31,firstStretch)
        roll[1]*=1-firstStretch
        hip.lerp(point(.21-.16*long+.45*lateral,.651-.091*scoop,.263+.08*long),firstStretch)
        hipYaw=mix(hipYaw,-.85,firstStretch)
        turn=mix(turn,.183-.782*long,firstStretch)
        lean=mix(lean,.16+.25*scoop,firstStretch)
        knees[0].set(-.93,.043,.09)
        knees[1].set(-.1,.36,.98)
        fists[0].lerp(point(-.263,.837,.103),firstStretch)
      }
      if(transfer&&!bare){
        // Funnel into the chest. The free hand meets the pocket before the
        // ball changes hands. Keep the mitt low through a diving recovery.
        const give=catchAge>0&&!tag&&!sprawl?ease(catchAge,0,.087)*(1-ease(transfer,.28,.91)):0
        // Absorb the catch through the knees and shoulder before the exchange.
        hip.y-=.046*give
        turn-=.105*give
        fists[1].z-=Math.min(.125,Math.max(0,fists[1].z-.18))*give
        fists[1].y+=.064*give*(low-.45)
        const gather=ease(transfer,.09,.95)
        const handoff=ease(transfer,.43,.94)
        const chest=point(.124,1.116,.356)
        fists[1].lerp(chest,gather)
        fists[0].lerp(fists[1].clone().add(point(-.081,-.004,.015)),handoff)
        transfer=ease(transfer,.81,1)
      }
      if(throwing>0){
        const motion=fieldThrow(throwing,distance)
        const {hop,drive,stride,effort,scale,step,cross,rearLift}=motion
        strideScale=scale
        const settle=1-ease(throwing,0,.29)
        // Keep the plant soft on a relay. A full crow hop stays exclusive
        // to the long throw and the forward release remains unchanged.
        hip.y-=.035*(1-scale)*ease(throwing,.05,.36)*(1-ease(throwing,.52,.89))
        hip.x+=motion.weight
        hip.y-=.05*settle*(1-hop)
        nod+=.066*scale*drive*effort
        hip.z+=(.216*drive+.079*cross-.062*ease(throwing,.14,.55)*(1-drive))*scale*effort
        hip.y+=.060*hop-.045*effort*ease(throwing,0,.52)+.04*drive*effort
        // Absorb the stride over a bent front knee, then rock back
        // onto the trail foot before picking the front cleat up.
        const brace=ease(throwing,1,1.37)*(1-ease(throwing,1.37,1.91))
        hip.y-=.058*brace*scale
        hip.x+=.046*brace*scale-.048*scale*ease(throwing,1.53,1.96)*(1-ease(throwing,1.96,2.48))
        hipYaw+=motion.hipYaw
        turn+=motion.turn
        lean+=motion.lean
        tilt=motion.tilt

        // Pivot around a planted forefoot even as the whole player turns
        // toward a new target. A long throw unweights it during the hop.
        if(!previousThrow||throwing<previousThrow)pivotFacing=lastFacing??root.rotation.y
        const delta=(pivotFacing-root.rotation.y)*(mirrored?-1:1)
        const angle=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-ease(throwing,.849,1.57))
        const heel=.48*drive*scale*effort
        const backYaw=-.17+angle
        footYaw[0]=backYaw+1.059*drive*scale*effort
        roll[0]=heel
        plant(feet[0],-.202*Math.cos(angle),.202*Math.sin(angle),backYaw,footYaw[0],heel)
        feet[0].x+=.137*cross+.04*hop
        feet[0].z+=.097*cross+.118*rearLift*scale+.095*hop
        feet[0].y+=.116*hop+.076*rearLift*scale
        const land=ease(throwing,.01,.27)
        feet[1].lerp(point(.202-.064*scale*stride*(1-motion.recoverStep),.069,.476*scale*stride*(1-motion.recoverStep)),land)
        feet[1].y+=motion.step*(.024+.042*scale)+.078*hop
        // The back foot gathers under the center of mass while the front
        // knee comes up. Land before accelerating the arm.
        feet[1].z+=.071*hop
        hip.z+=.093*hop
        hip.y+=.024*hop
        footYaw[1]+=.14*drive*effort*scale
        feet[1].y=Math.max(feet[1].y,.069*Math.cos(roll[1])+.135*Math.abs(Math.sin(roll[1])))
        footYaw[1]=.17-.27*scale*stride*(1-motion.recoverStep)
        roll[1]*=1-land
        knees[0].x+=.63*drive*effort
        fists[0].lerp(motion.wrist,effort)
        fists[1].lerp(motion.pocket,effort)
        close=.79*(1-ease(throwing,0,.46))
      }
      if(tag){
        const lowTag=tagPoint?1-ease(tagPoint.y,.27,1.06):1
        lean+=(.24+.283*lowTag)*tag
        hip.y-=(.13+.189*lowTag)*tag
        hip.x+=.11*tag
        knees[1].x+=.25*tag;feet[1].z+=.09*tag
        nod-=.17*tag*lowTag
        if(tagPoint){
          hip.z+=.19*tag
          hip.y=Math.max(.48,hip.y-Math.max(0,.34-tagPoint.y)*tag)
          close=.86*tag
        }
        if(tagPoint){
          const sweep=T.MathUtils.clamp(tagPoint.x,-.37,.37)*tag
          hip.x+=.29*sweep
          turn+=.44*sweep
          fists[0].lerp(point(-.38-.16*sweep,hip.y+.12,.38),tag)
        }
        fists[1].lerp(tagPoint??point(.059,.244,.781),tag)
        glove.rotation.z=-2.44*tag
      }
    }
    if(rest){
      const free=point(hip.x-.239-.014*variant,handHeight(hip.y)+.016*shift,.097+.036*Math.sin(phase+.42))
      const tuck=relax*ease(Math.cos(.61*phase+signature*2),.51,.95)*(1-gatherAtBelt)
      free.lerp(point(hip.x-.184,hip.y-.032+breathe,.162),tuck*.83)
      free.lerp(point(-.042,hip.y+.036+breathe,.324),gatherAtBelt)
      fists[0].lerp(free.lerp(point(-.162,.804,.384),readyLoad),rest)
      poles[0].lerp(point(-.23-.43*gatherAtBelt,-.38,-1),rest)
      poles[1].lerp(point(.28+.34*gatherAtBelt,-.39,-1),rest)
    }
    if(slide&&run&&slideStyle!=='head'&&slideStyle!=='hook'){
      // Bend the trail knee into a figure four. The lead heel stays on
      // the existing path to the bag, including during a close review.
      const fold=ease(slide,.12,.91)*(1-slidePush)
      feet[0].lerp(point(.065,.089,-.26),fold)
      knees[0].lerp(point(-.96,.31,.22),fold)
      footYaw[0]=mix(footYaw[0],1.19,fold)
      roll[0]=mix(roll[0],.08,fold)
      fists[0].lerp(point(-.34,.096,-.57),fold)
      fists[1].lerp(point(.32,.47,-.31),fold)
      tilt-=.135*fold
    }
    if(plantPoint?.weight){
      const i=plantPoint.foot??(plantPoint.x>0?1:0)
      const leg=feet[i]
      const target=point(plantPoint.x,0,plantPoint.z).clampLength(0,.51)
      target.y=.084
      leg.lerp(target,plantPoint.weight)
      // Unweight the planted cleat as the hips move off the bag.
      leg.y+=.072*Math.sin(pi*plantPoint.weight)
      roll[i]*=1-plantPoint.weight
      hip.y-=.076*plantPoint.weight
    }
    if(slide&&run&&slideStyle==='head'){
      // Reach forward through the dive. Do not pass through the seated
      // feet-first pose on either the entry or the recovery.
      nod-=.62*slide
      for(const [i,side] of [-1,1].entries()){
        knees[i].lerp(point(side*.16,-1,0),slide)
        poles[i].lerp(point(side*.64,.28,-.38),slide)
      }
    }else if(slide&&run&&slideStyle==='hook'){
      hip.x+=slide*.31;tilt-=slide*.42;hipYaw-=slide*.47
      fists[0].lerp(point(-.28,.174,-.74),slide)
      fists[1].lerp(point(.57,.36,-.89),slide)
      gaze-=slide*.36
      feet[0].lerp(point(.68,.077,-.37),slide);footYaw[0]=mix(footYaw[0],1.23,slide)
      knees[0].lerp(point(1,.4,0),slide)
    }
    if(run&&slidePush){
      // Push off the dirt with one palm. The other hand or lead cleat
      // stays at the bag until the trail knee is underneath the runner.
      const front=slideStyle==='head'
      const up=slidePush
      hip.lerp(point(front?-.08:.08,.47,front?-.56:-.29),up*.85)
      lean=mix(lean,front?1.07:.61,up)
      tilt-=.18*up
      feet[0].lerp(point(-.24,.106,front?-1.01:-.61),up)
      feet[1].lerp(point(.14,.078,front?-.45:.01),up)
      roll[0]=mix(roll[0],.45,up)
      roll[1]=mix(roll[1],.04,up)
      fists[0].lerp(point(-.385,.114,front?-.3:-.39),up)
      fists[1].lerp(front?point(.146,.112,.015):point(.36,.83,.17),up)
      knees[1].lerp(point(.1,.15,1),up)
    }
    if(jump){
      fists[1].lerp(point(.06,2.03,.11),jump)
      poles[1].set(.8,.38,-.3)
      feet[0].y+=jump*(wallPlant?.59:.23)
      if(wallPlant){feet[0].z+=jump*.31;fists[1].z+=jump*.21}
      lean-=jump*.14
    }
    if(calling){fists[0].lerp(point(-.61,1.91,.27),calling);gaze-=.47*calling}
    if(getUp){
      const push=getUp*(1-ease(throwing,.02,.32))
      hip.y-=.18*push
      lean+=.19*push
      tilt-=.134*push
      feet[0].z-=.16*push
      feet[1].z+=.14*push
      knees[1].x+=.15*push
    }
    if(pivot){
      // Turn over the planted inside foot and clear the incoming slide.
      const clear=pivot*pivot
      const plant=1-ease(throwing,.36,.88)
      feet[0].y+=.035*clear
      feet[1].y+=(.128+.046*signature)*clear
      feet[1].x+=.164*pivot;feet[1].z+=.115*pivot
      roll[1]+=.35*pivot;hip.y+=.047*clear
      hipYaw+=.19*pivot;footYaw[0]+=.32*pivot
      fists[0].lerp(fists[1].clone().add(point(-.119,0,-.055)),plant*clear*.68)
    }
    if(stumble){tilt+=.46*stumble;hip.y-=.29*stumble;lean+=.35*stumble}
    if(carrySide&&run){
      const grip=carrySide<0?1:0
      fists[grip].set(-carrySide*.29,1.3+lift*.73,.14)
      poles[grip].set(carrySide*.34,-.22,-.26)
      fists[1-grip].lerp(point(-carrySide*.125,1.79,.245),lift)
      lean*=1-lift
    }
    if(duck&&run){
      hip.y-=.22*duck
      lean+=.44*duck
      for(let i=0;i<2;i++)fists[i].lerp(point((i?1:-1)*.18,1.46,.42),duck)
    }
    if(celebrate&&run){
      const age=burst?.age??0
      const pop=burst?celebrate*burst.power*(1-duck):0
      const phase=burst?age*(4.9+signature*1.7)+person.number:t*(2.4+person.number%5*.22)+person.number
      const loadUp=ease(age,-.24,-.06)*(1-ease(age,-.06,.08))
      const land=ease(age,.30,.45)*(1-ease(age,.45,.68))
      const arc=clamp(age/.39)
      const jump=pop*4*arc*(1-arc)*(gesture===2||gesture===10?.046:.174)
      const dip=pop*(loadUp*.121+land*.097)
      const second=burst?.hero?1.08:1.15+signature*1.35
      const pump=ease(age,-.12,.18)*(1-ease(age,.28,.56))+
        ease(age,second-.22,second)*(1-ease(age,second+.12,second+.41))
      const regroup=burst?ease(age,second+.28,second+.78):0
      const arm=burst?.side||1
      const drive=pop*(.64*pump+.36*Math.sin(phase))
      if(burst){
        hip.y+=jump-dip
        turn+=arm*drive*.29
        hipYaw+=arm*drive*.11
        nod+=dip*.94-.16*pop*pump
        lean+=dip*1.15+.14*drive
        hip.x+=.038*pop*Math.sin(phase)
        for(const [i,s] of [-1,1].entries()){
          feet[i].y+=jump*(s===arm?1.48:1.13)
          feet[i].z+=jump*(s===arm?.67:-.94)
          roll[i]+=jump*1.7
        }
      }
      const sway=Math.sin(phase),beat=Math.sin(phase*1.37)
      for(let i=0;i<2;i++){
        const side=i?1:-1
        let goal=point(side*.29,1.63+.124*beat,.25)
        if(gesture===1)goal=i?point(.28,1.75+.12*beat,.31):point(-.32,1.08,.21)
        if(gesture===2)goal=point(side*(.047+.128*(1+Math.cos(phase*2.88))),1.38+.043*sway,.44)
        if(gesture===3)goal=point(side*.49,1.49+side*.061*sway,.30)
        if(gesture===5)goal=i?point(.24,.92,.15):point(-.095,1.71,.209)
        if(gesture===4)goal=point(side*.265,1.04+.042*beat,.265)
        if(gesture===6)goal=point(side*(.42+.12*beat),1.69+.20*pump+.064*sway,.17)
        if(gesture===7)goal=side===arm?point(.28*side,1.43+.39*pump+.15*beat,.33):point(.39*side,1.04+.088*sway,.21)
        if(gesture===8)goal=point(.31*side,1.17+.65*pump+.17*sway,.32)
        if(gesture===9)goal=point(.61*side,1.38+.31*pump+.13*sway,.14)
        if(gesture===10)goal=side===arm?point(side*.17,1.47+.065*beat,.52):point(side*.28,1.54+.23*sway,.24)
        if(regroup){
          const call=burst.hero||signature>.56
          const action=call?point(side*.31,side===arm?1.57+.26*beat:1.07+.14*sway,.29):
            point(side*(.045+.117*(1+Math.cos(phase*2.05))),1.39+.09*sway,.37)
          goal.lerp(action,regroup)
        }
        goal.y+=jump-dip
        fists[i].lerp(goal,celebrate)
        poles[i].set(side,-.55,-.31)
      }
      lean+=celebrate*(gesture===4?.024:-.07)
      turn+=celebrate*.062*sway
      tilt+=celebrate*.028*beat
      hip.x+=celebrate*.024*sway
      hip.y-=celebrate*.013*(1+beat)
    }
    if(pile?.weight){
      const {weight:w,role:landing,age}=pile
      const flat=landing==='slide',cross=landing==='cross',top=landing==='top'
      const prone=flat||cross||top
      const kneel=landing==='knee',bent=landing==='bend'
      const beat=Math.sin(age*6.3+signature*9)
      const land=Math.sin(pi*clamp((age+.14)/.34))
      const settle=ease(age,.02,.47)
      const h=flat?.168:cross?.426:top?.655:kneel?.518:bent?.736:.94
      const angle=flat?1.42:cross?1.29:top?1.21:kneel?.72:bent?.86:.14
      hip.y=mix(hip.y,h+.018*beat-.047*land,w)
      hip.z=mix(hip.z,0,w)
      lean=mix(lean,angle-.085*settle+.033*beat,w)
      hipYaw*=1-w;turn=mix(turn,.045*beat,w)
      tilt=mix(tilt,(signature-.5)*.2,w)
      nod=mix(nod,prone?.36-.18*settle:kneel?.65:.41,w)
      gaze=mix(gaze,flat?-.59+.19*beat:.13*beat,w)
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const brace=i===(signature<.5?0:1)
        const leg=prone?point(side*.16,.105+(brace?.12:.03)+.17*(1-settle),flat?-.86:cross?-.77:-.64):
          kneel?point(side*.22,.079,brace?.23:-.50):point(side*.23,.075,brace?.11:-.24)
        feet[i].lerp(leg,w)
        knees[i].lerp(point(side*(prone?.3:.56),prone?-1:0,prone?.25:1),w)
        roll[i]=mix(roll[i],prone?1.24:kneel&&!brace?1.12:.05,w)
        footYaw[i]=mix(footYaw[i],side*.23,w)
        const tap=.12*Math.max(0,beat)*settle
        const arm=prone?point(side*.32,flat?.09:cross?.24+tap:.45+tap,flat?.83:.72):
          kneel||bent?point(side*.22,brace?.74+tap:.5,.68):
          brace?point(side*.19,1.65+.23*beat,.34):point(side*.25,1.01+.12*beat,.22)
        fists[i].lerp(arm,w)
        poles[i].lerp(point(side*.64,-.31,-.69),w)
      }
    }
    for(const [i,palm] of palms.entries()){
      palm.scale.set(1,1,1)
      palm.userData.presentation=null
      const open=greeting?.high&&greeting.hand===i?greeting.weight:waveHello||[2,6,9,10].includes(gesture)&&celebrate||0
      let grip=.36+.21*relax
      if(hit||carrySide)grip=1
      else if(guest||answer)grip=.28-(i?.16:0)*(answer?.lift||0)
      else if(catcher&&!i&&sign)grip=.86-.52*sign
      else if(pitch&&!i&&!live)grip=1-ease(wind,.955,1.09)*.86
      else if(!i&&throwing)grip=.91-.71*ease(throwing,.975,1.12)+.37*ease(throwing,1.46,2.4)
      else if(i&&pocket)grip=.76
      else if(run)grip=mix(.57+.08*jog+.075*jog*gait.run,.16,pile?.weight||0)
      grips[i]?.(mix(grip,.04,open))
    }
    if(cup!=null){
      for(const [i,s] of [-1,1].entries())fists[i].set(s*.117,1.18+.684*cup,.326)
    }
    // Carry the actual cap in the right hand. Values 0..1 follow the
    // reach to the brim, lift over the crown and settle against the heart.
    if(salute>=0){
      const grab=ease(salute,0,.29),lift=ease(salute,.29,.49),rest=ease(salute,.49,1)
      lean=.012;nod=.13*rest;turn=.018*Math.sin(t*1.2)
      fists[0].set(-.25,.835,.11).lerp(point(-.06,hip.y+.72,.21),grab)
        .lerp(point(-.065,hip.y+.907,.265),lift).lerp(point(.04,hip.y+.275,.294),rest)
      fists[1].set(.25,.84,.106)
      poles[0].set(-1,-.87,.22)
      if(waveHello)fists[1].lerp(point(.42+.105*Math.sin(10*t),1.805,.265),waveHello)
    }
    if(seated){
      hip.set(0,.565,0)
      lean=.24+.028*Math.sin(t*1.1)
      gaze=Math.sin(t*.75)*.48
      nod=.12+.04*Math.cos(1.7*t)
      for(const j of [0,1]){
        const s=j?1:-1
        feet[j].set(s*.254,.07,.413)
        fists[j].set(s*.14,.677+breathe,.485)
        poles[j].set(s,-.74,.24)
      }
    }
    if(sideline)({lean,turn,nod,gaze}=sideline({hip,feet,fists,poles,knees,lean,turn,nod,gaze}))
    if(greeting){
      const {hand,high,weight,target}=greeting
      if(greeting.presentation){
        palms[hand].userData.presentation={q:greeting.presentation,weight}
        grips[hand]?.(greeting.grip)
        nod+=greeting.nod
      }
      if(greeting.passing!=null){
        grips[hand]?.(.29-.18*greeting.passing)
        nod+=.075*greeting.passing
      }
      fists[hand].lerp(target,weight)
      poles[hand].set(hand?1:-1,high?-.62:-1,-.52)
      if(high&&!grips[hand])palms[hand].scale.set(1,1+.54*weight,1-.25*weight)
      gaze+=weight*Math.atan2(target.x,target.z)*.48
    }
    if(reporter||guest||answer){
      const side=reporter?1:-1
      lean=.025+.018*Math.sin(t*2)
      turn=side*.12
      gaze=side*(.56+.045*Math.sin(t*3))
      nod=.038*Math.sin(t*4)+.018*Math.sin(t*7)
      hip.x=.016*Math.sin(t*1.9)
      fists[0].set(-.25,.87,.12)
      fists[1].set(.25,.87,.12)
      if(reporter){
        fists[1].set(.075+.325*mic,1.313-.064*mic+.008*Math.sin(t*3),.29+.13*mic)
        poles[1].set(1,-1,-.5)
      }else if(answer){
        const {lift,glance,shift}=answer
        hip.x+=.028*shift
        lean+=.034*lift
        turn-=.07*shift
        nod=.018*Math.sin(t*2.71)+.11*glance+.047*lift
        gaze+=.19*glance
        fists[0].set(-.26,.89+breathe,.105+.055*shift)
        fists[1].set(.27-.16*lift,.91+.34*lift,.14+.285*lift)
        poles[1].set(.64,-1,-.39)
      }
      // Keep the pen hand locked to the card after applying the guest stance.
      if(guest&&greeting?.signing){
        const {target,weight}=greeting
        lean+=.19*weight
        nod+=.58*weight
        gaze=mix(.06,Math.atan2(target.x,target.z)*.69,weight)
        turn=.09*weight
        fists[0].copy(target)
      }
    }
    // Studio capture playback uses the same limb solvers and clothes as the game.
    captureGrip=!!capturePose&&role==='lineup'
    if(captureGrip){
      lean=capturePose.lean;turn=capturePose.turn;tilt=capturePose.tilt;hipYaw=capturePose.yaw
      gaze=.62*turn
      const rot=new T.Euler(lean,turn,tilt,'YXZ')
      const floor=[]
      for(const [i,[thigh,shin]] of capturePose.limbs.entries()){
        feet[i].set((i?1:-1)*.092*(1+frame*.8),-.032,0).applyAxisAngle(up,hipYaw)
          .addScaledVector(thigh,.451*legScale).addScaledVector(shin,.443*legScale)
        knees[i].copy(thigh).sub(shin).normalize()
        footYaw[i]=hipYaw*.52+(i?1:-1)*.11
        roll[i]=Math.min(.83,Math.max(0,-shin.z-.17))
        floor.push(.069+.117*Math.sin(roll[i])-feet[i].y)
      }
      hip.set(0,Math.max(...floor),0)
      for(const [i,[,,upper,fore]] of capturePose.limbs.entries()){
        feet[i].add(hip)
        fists[i].set((i?1:-1)*shoulderWidth,.401*torsoScale,0).applyEuler(rot).add(hip)
          .addScaledVector(upper,.32*torsoScale).addScaledVector(fore,.321*torsoScale)
        poles[i].copy(upper).sub(fore).normalize()
        grips[i]?.(capturePose.grip)
      }
    }
    const reaction=burst?(.82+.15*Math.sin(t*4.6+signature)):0
    const mood=T.MathUtils.clamp(Math.max(celebrate,emotion,reaction)+Math.min(0,emotion),-1,1)
    const blinkClock=t+variant*4.6+signature*2+.24*Math.sin(.74*t+variant)+.18*Math.sin(.37*t+signature)
    const period=3.15+variant*2
    const blink=((blinkClock%period)+period)%period
    const effort=hit&&!bunt?ease(swing,.115,.395)*(1-ease(swing,.57,.96))*(1-recover):
      pitch&&!live?ease(wind,.55,.935)*(1-ease(wind,1.03,1.45)):0
    const focusEyes=clamp(Math.max(reach,Math.min(1,wind||0),load||0,effort,ease(throwing,.1,.36)*(1-ease(throwing,1.16,1.53)),Math.abs(trackY)*.62,Math.max(0,-emotion)*.85))
    // Hold the eyes open through the tracking window. Close quickly and
    // reopen more slowly when the gaze is free to shift.
    const blinkAt=u=>ease(u,0,.053)*(1-ease(u,.061,.168))
    const doubleBlink=Math.sin(blinkClock*.42+signature)>.87?blinkAt(blink-.253):0
    const flinch=Math.max(shield,stumble,duck)*.72
    // Briefly track the ball after contact, then look up the line.
    if(hit&&!bunt&&!walk){
      const follow=ease(swing,.46,.69)*(1-recover)
      gaze+=follow*(.105+.065*signature)
      nod-=follow*(.072+.038*variant)
    }
    const shut=portrait?0:Math.max(flinch,Math.max(blinkAt(blink),doubleBlink)*(1-focusEyes))
    // Distinct pre-pitch resets with both feet planted. Cancel on a live play.
    if(!live&&!studio&&!portrait&&readyTime>=0&&role==='glove'){
      const reset=ease(readyTime,.08,.49)*(1-ease(readyTime,.85,1.34))
      const side=signature<.5?-1:1
      // Repeat a player's characteristic reset with occasional variation.
      const habit=(seed%7+(sequence%3===2?1:0))%7
      if(habit===0){turn+=.09*reset*side;gaze+=.38*side*reset}
      if(habit===1){hip.y-=.054*reset;lean+=.085*reset}
      if(habit===2){hip.x+=.045*side*reset;tilt-=.047*side*reset}
      if(habit===3){nod+=.095*reset;fists[1].z+=.067*reset}
      if(habit===4){turn-=.12*side*reset;gaze+=.58*side*reset;hip.x-=.045*side*reset}
      if(habit===5){
        const pat=reset*(.5-.5*Math.cos(readyTime*13))
        fists[0].lerp(point(-.04,1.02,.32),pat*.86)
        fists[1].lerp(point(.048,1.02,.34),pat*.86)
        nod+=pat*.08
      }
      if(habit===6){
        const bounce=reset*Math.sin(readyTime*9)
        hip.y-=.045*(reset+bounce);lean+=.048*reset
        fists[1].y-=.074*bounce
      }
    }
    const adjust=role==='glove'&&!live&&readyTime>=0&&!portrait&&!studio&&
      (sequence+seed)%6===0?relax*ease(readyTime,.19,.64)*(1-ease(readyTime,.77,1.17)):0
    if(adjust){
      fists[0].lerp(point(-.079,hip.y+.71*torsoScale,.166),adjust)
      poles[0].lerp(point(-.78,.03,.15),adjust)
      nod+=.091*adjust
    }
    if(shield){
      fists[1].lerp(point(.12,1.77,.32),shield)
      nod-=.34*shield
    }
    if(frustrated){
      nod+=frustrated*(.38+.13*Math.cos(t*3.2))
      gaze+=frustrated*.45*Math.sin(8*t);lean+=.15*frustrated
      fists[0].lerp(point(-.12,1.63,.24),ease(frustrated,.36,.92)*ease(t,.16,.66))
      fists[1].lerp(point(.25,.81,.08),frustrated)
    }
    if(talk&&!reporter&&!guest&&!answer&&!dispute){
      nod+=talk*.09*Math.sin(t*6.5)
      if(!calm&&!frustrated&&!celebrate)fists[0].lerp(point(-.31,1.18+.17*Math.sin(t*4.6),.34),talk)
    }
    if(calm){
      fists[0].lerp(point(-.27,1.26+.1*Math.sin(t*6),.37),calm)
      fists[1].lerp(point(.1,1.39,.36),calm)
    }
    if(dispute){
      fists[0].lerp(point(-.48,1.19+.09*Math.sin(t*9),.28),dispute)
      fists[1].lerp(point(.43,1.01,.21),dispute*.65)
      gaze-=1.22*dispute
      turn-=.32*dispute
    }
    const syllable=talk*(.62+.24*Math.sin(t*25)+.14*Math.sin(t*13.7))
    hat.rotation.x=pitchAngle+.048*adjust
    hat.rotation.z=0
    hat.position.set(0,seat,hatOffset)
    // The cage shares the hard shell and stays fastened during pop-ups.
    if(catcher&&unmask&&!calm&&!sprint)nod-=.28*unmask*(1-clamp(throwing))
    if(hit&&emotion<0){gaze+=Math.sin(t*8)*.21*-emotion;nod-=emotion*.21}
    lastFacing=root.rotation.y
    previousThrow=throwing
    if(web){
      // The pocket faces +Z in its own frame. Let it hang thumb-up at
      // rest, square to the incoming ball and turn in toward the ribs as
      // the throwing hand takes over. Body mirroring handles lefties.
      if(pitch&&!live){
        const pointOut=ease(wind,.52,.78)*(1-ease(wind,.79,1.04))
        const pull=ease(wind,.81,1.05)*(1-ease(wind,1.65,2.29))
        const offer=catchAge<-.56?0:ease(catchAge,-.56,-.08)*(1-ease(catchAge,.09,.38))
        glove.rotation.set(mix(-.24,.22,pull),mix(-1.88,-.64,pointOut)*(1-offer)-.49*pull,
          .36-.93*pointOut+.32*pull,'YXZ')
        close=Math.max(close,.42*pull)
      }else if(catcher&&!live){
        const tuck=ease(returnThrow,.02,.24)*(1-ease(returnThrow,.68,.99))
        glove.rotation.y+=-.49*(1-reach)-1.46*tuck-.57*sign
        glove.rotation.x=-.21*(1-reach)+.42*tuck
        glove.rotation.z+=.32*tuck
      }else if(!tag){
        const gather=ease(exchange,.07,.83)
        const present=clamp(reach*(1-gather)+firstStretch*(1-gather))
        const tucked=Math.max(gather,throwing>0?1-ease(throwing,1.24,2.12):0)
        const resting=(1-present)*(1-tucked)
        const dip=receive?1-ease(receive.y,.3,1):0
        const sway=.046*Math.sin(t*2.1+variant*3)
        glove.rotation.set(mix(-.31+sway,-.14-.19*dip,present)+.33*tucked,
          mix(-1.13+sway,-.1,present)-.94*tucked,
          glove.rotation.z*present+(.7+sway)*(1-present)-.41*tucked,'YXZ')
        close=Math.max(close,.24*resting+.48*tucked)
        const cradle=resting*(1-jog)*(1-ease(dive))*(1-ease(slide,0,.33))
        if(fielder){
          const loose=point(hip.x+.263+.01*variant,handHeight(hip.y)+.019-.014*shift,.135+.039*Math.cos(phase-.49))
          loose.lerp(point(.094,hip.y+.018+breathe,.312),gatherAtBelt)
          loose.lerp(point(.105,.768,.436),readyLoad)
          const drop=throwing?ease(throwing,1.27,2.21):1
          const carry=cradle*drop*(1-clamp(Math.max(shield,calling,unmask,jump)))
          fists[1].lerp(loose,carry)
          // Let the pocket clear the ribs before dropping by the hip.
          if(throwing){
            const fold=ease(throwing,.54,.961)*(1-drop)
            const ahead=.234+.187*strideScale*ease(throwing,.76,1.16)*(1-ease(throwing,1.62,2.24))
            fists[1].lerp(point(.28+.044*Math.sin(drop*pi),1.106-.115*drop,ahead),fold)
          }
          const hang=carry*(1-readyLoad)
          glove.rotation.x+=.18*hang
          glove.rotation.y-=.34*hang
          glove.rotation.z+=hang*(1.89+.105*shift-1.56*gatherAtBelt)
          glove.rotation.x+=.12*hang*Math.sin(phase*.63)
          if(!live)fists[1].z+=.025*hang*(1+shift)
          glove.rotation.y-=.52*gatherAtBelt*hang
          close+=.115*hang
        }else fists[1].lerp(point(.196+sway,.992+breathe,.217),cradle)
      }
      // Shut on impact and yield at the wrist and shoulder. The ball follows
      // the glove through this recoil and stays hidden inside the pocket.
      const trap=catchAge<0?0:ease(catchAge,0,catcher?.038:.052)*
        (1-ease(catchAge,live?.096:.223,live?.197:.441))
      if(live&&catchAge>=0&&!bare&&!throwing){
        const secure=ease(catchAge,0,.06)*(1-ease(exchange,.44,.94))
        close=Math.max(close,.85*secure*(1-ease(catchAge,.38,.65)))
      }
      pocket.scale.z=1-.32*trap
      pocket.scale.x=1-.115*trap
      pocket.position.z=-.029*trap
      close=Math.max(close,trap)
      if(recoil){
        fists[1].z-=(catcher?.089:.072)*recoil
        fists[1].y-=.026*recoil*(1-dive)
        glove.rotation.x-=.322*recoil
        glove.rotation.y+=.127*recoil
        lean-=.048*recoil
      }
      // A receiving catcher brings the pocket back towards the zone
      // after impact. Keep the hand clear of the face and release on toss.
      if(catcher&&!live&&catchAge>=0){
        const frame=ease(catchAge,.079,.195)*(1-ease(catchAge,.34,.56))*(1-ease(returnThrow,.01,.14))
        fists[1].x-=T.MathUtils.clamp(fists[1].x,-.42,.42)*.145*frame
        fists[1].y+=T.MathUtils.clamp(1-fists[1].y,-.23,.38)*.135*frame
        nod+=.065*frame
        close=Math.max(close,.69*frame)
      }
      const size=catcher?.94:.81
      // Fold the fingers first, then pinch the thumb across the pocket.
      const curl=close*(1.24-.24*close),pinch=close*(.68+.32*close)
      web.rotation.set(.78*curl,-.46*curl,.12*curl)
      thumb.rotation.set(.19*pinch,.82*pinch,-.36*pinch)
      mitt.flex()
      glove.scale.set(size*(1-.22*close),size*(1-.109*close),size*(1+.12*close))
    }
    if(catcher&&plateRise<1){
      if(live){
        hip.lerp(point(0,.469+breathe,-.18),1-plateRise)
        lean=mix(.288,lean,plateRise)
        for(let i=0;i<2;i++){
          const s=i?1:-1
          feet[i].x=mix(s*.296,feet[i].x,plateRise)
          knees[i].lerp(point(s*.42,.12,1),1-plateRise)
          fists[i].lerp(i?point(.019,.92,.5):point(-.30,.48,-.076),1-plateRise)
          footYaw[i]=mix(s*.57,footYaw[i],plateRise)
        }
      }else if(plateRise>0)hip.lerp(point(0,.925,0),plateRise)
    }
    if(!captureGrip)hip.y+=height*.606*ease(hip.y,.22,.92)
    // Bring the shoulder into range before extending the arm. The
    // outgoing ball stays at the same physics origin for every height.
    if(throwing>0){
      const push=ease(throwing,.68,.99)*(1-ease(throwing,1.07,1.49))
      hip.z+=(.108-.202*strideScale)*push
    }
    const followThrough=pitch&&!live?ease(wind,.88,1.21)*(1-ease(wind,1.32,1.8)):0
    if(take&&!batting){
      const w=moving?gaitWeight:take.weight
      const decel=throwing?ease(throwing,1.06,1.52)*(1-ease(throwing,1.65,2.49)):0
      // Keep the capture intact through release. Carry momentum over the
      // front knee while the throwing shoulder follows across the body.
      hip.z+=decel*(.043+.04*strideScale)
      hip.y-=decel*(.021+.018*strideScale)
      if(decel){
        const trail=decel*strideScale
        feet[0].z+=.18*trail
        feet[0].y+=.067*trail
        footYaw[0]+=.23*trail
        pelvicRoll-=.045*trail
        // Carry the rear foot through on a long throw. Keep the lead
        // foot planted and permit a smaller step on a short exchange.
        feet[0].x+=.068*trail
        knees[0].z+=.14*trail
        nod-=.055*decel
        hip.x+=.018*decel
      }
      const scale=throwing?take.field?1-.27*(1-strideScale)*(1-ease(throwing,.59,.98)): .58+.42*strideScale:1
      turn=mix(turn,take.turn*scale,w)
      hipYaw=mix(hipYaw,take.yaw*scale,w)
      lean=mix(lean,take.lean*scale,w)+decel*.096*strideScale
      tilt=mix(tilt,take.tilt*scale,w)
      // Restore the path-specific lean that an upright captured run replaces.
      // The uncaptured share is already present in the blended pose.
      if(moving&&run&&sprint){
        const brake=sprint.brake||0
        const push=1-ease(sprint.meters,.1,4.4)
        lean+=w*(.14*push*(1-brake)-.18*brake+.04*gait.drive)
        tilt+=w*.218*(sprint.bank||0)
      }
      for(const [i,[thigh,shin,u,f]] of take.limbs.entries()){
        knees[i].lerp(thigh.clone().sub(shin).normalize(),w*(moving?1:.61))
        poles[i].normalize().lerp(u.clone().sub(f).normalize(),w)
      }
    }
    if(pitch&&!live&&postPitch<1){
      // Keep the release and original arm track. Finish over the front
      // leg before planting at field depth after the ball is in play.
      const recover=ease(postPitch,.02,.999)
      hip.lerp(point(0,.94+height*.606,0),recover)
      lean=mix(lean,.19,recover);tilt*=1-recover;turn*=1-recover;hipYaw*=1-recover
      for(let i=0;i<2;i++){
        feet[i].lerp(point(i?.2:-.2,.069,0),recover)
        footYaw[i]=mix(footYaw[i],i?.18:-.18,recover);roll[i]*=1-recover
      }
    }
    pelvis.position.copy(hip)
    pelvis.rotation.set(lean*(.76*followThrough+.72*(pile?.weight||0))+(hit?.115+.21*lean:0),hipYaw*(1-.44*followThrough),tilt*.28*followThrough+pelvicRoll,'YXZ')
    if(throwing&&sidearm)tilt+=sidearm*.22*ease(throwing,.26,.86)*(1-ease(throwing,1,1.65))
    if(pitch&&!live){
      const tension=clamp((64-confidence)/40,-.6,1)*(1-ease(wind,0,.48))
      lean+=tension*.045
      nod+=tension*.056
    }
    if(pitch&&!live&&fatigue){
      const heavy=1-ease(wind,.05,.55)+ease(wind,1.13,1.65)
      lean+=.105*fatigue*heavy
      nod+=.12*fatigue*heavy
    }
    trunk.position.copy(hip);trunk.rotation.set(lean,turn,tilt,'YXZ')
    head.rotation.set(-lean*.81+nod,Math.max(-1.42,Math.min(1.61,gaze-turn)),-tilt*.77,'YXZ')
    if(role==='lineup'){
      const lift=ease(salute,.29,.49),rest=ease(salute,.49,1)
      hat.position.set(.023*rest,seat+.205*lift,hatOffset+.09*lift+.211*rest)
      hat.position.y-=rest*(.205+.31)
      hat.rotation.x=rest*1.42+pitchAngle*(1-lift)
      hat.rotation.z=-.12*rest
    }
    if(hit){
      const yaw=turn+T.MathUtils.clamp(gaze-turn+trackX*.105,-1.39,1.52)
      nod-=trackY*.088
      const look=new T.Quaternion().setFromEuler(new T.Euler(nod,yaw,tilt*.31,'YXZ'))
      head.quaternion.copy(trunk.quaternion).invert().multiply(look)
    }
    head.position.copy(headHome)
    const throwingPose=pitch||throwing>0
    if(throwingPose){
      // Counter-rotate in world space to keep the eyes on the mitt as the
      // shoulders turn sideways and the trunk folds over the stride leg.
      const focus=1-ease(throwing||wind,.82,1.18)
      const look=new T.Quaternion().setFromEuler(new T.Euler(nod+.12*lean-.14*trackY*focus,
        gaze+turn*.12+.19*trackX*focus,tilt*.26,'YXZ'))
      head.quaternion.copy(trunk.quaternion).invert().multiply(look)
      // The eyes can finish tracking the target. Share the last few
      // degrees with the chest instead of wringing the neck around.
      const angle=head.quaternion.angleTo(neutralHead)
      if(angle>.78){
        const limit=.78+.38*Math.tanh((angle-.78)/.38)
        head.quaternion.slerp(neutralHead,1-limit/angle)
      }
      if(league){
        // Rotate about the neck socket, not the center of the skull.
        const offset=pivotOffset.clone().applyQuaternion(head.quaternion).sub(pivotOffset)
        head.position.add(offset.divide(trunk.scale))
      }
    }
    if(!hit&&!throwingPose&&(trackX||trackY)){
      head.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.2*trackY,.21*trackX,0,'YXZ')))
    }
    // Resolve the equipment transform only after the final gaze correction.
    // The GLB skull and the hat must read exactly the same quaternion.
    if(league){
      const inv=point(1,1,1).divide(trunk.scale)
      head.matrix.makeScale(inv.x,inv.y,inv.z).multiply(gripFrame.makeRotationFromQuaternion(head.quaternion))
      head.matrix.scale(point(skullScale,skullScale,skullScale)).setPosition(head.position)
      head.matrixWorldNeedsUpdate=true
    }
    if(tail){
      // Secondary motion follows the stride and the pitch or swing, with a
      // small phase lag at the tip. It stays deterministic during replays.
      const follow=hit?Math.sin(pi*clamp(swing)):pitch&&!live?Math.sin(pi*clamp((wind-.75)/.72)):0
      const bounce=jog*Math.sin(2*stride)
      const drift=(.025+.035*variant)*Math.sin(phase*2.3+.6)*breeze
      const settle=(1-ease(throwing,1.39,1.97))*ease(throwing,.63,1.2)
      tail.rotation.x=.1+.2*lean+.112*bounce+(hit?.13:.39)*follow+.37*dive
      const lag=Math.sin(phase*2.14-.71)*.058*breeze
      const trail=hit?.09*ease(swing,.31,.62)*(1-ease(swing,.65,.99)):0
      tail.rotation.y=lag-trail+.037*Math.sin(phase*2.14-1.4)*Math.min(1,Math.abs(motion))
      const tipLag=.13*breeze*Math.sin(phase*2.14-1.62)-trail*1.35
      tail.rotation.z=.17*breeze*Math.sin(t*5.4+variant)+.13*motion-.2*tilt-(hit?.085:.24)*follow
      tip.rotation.y=tipLag+drift-.097*settle+.044*jog*Math.sin(stride-1.36)
      tip.rotation.x=.077+.057*settle+.08*jog*Math.sin(2*stride-.83)-(hit?.028:.075)*follow
      tip.rotation.z=.136*jog*Math.sin(stride-.78)-(hit?.06:.18)*follow+.024*breeze*Math.sin(3.3*t+variant)
    }
    // Keep the glove within the arm span, including high catches and dives.
    if(!run&&!hit&&live){
      const shoulder=point(shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(hip)
      fists[1].sub(shoulder).clampLength(0,.635).add(shoulder)
    }
    shadow.position.z=hip.z
    shadow.position.x=hip.x*body.scale.x
    for(let i=0;i<2;i++){
      const f=feet[i]
      contacts[i].set((f.x+.042*Math.sin(footYaw[i]))*body.scale.x-shadow.position.x,
        f.z+.042*Math.cos(footYaw[i])-hip.z,.83*(1-ease(f.y,.075,.245)))
    }
    const clock=throwing||returnThrow/.55||wind
    throwGrip=hit||run||studio?0:throwing?ease(throwing,0,.26)*(1-ease(throwing,1,1.32)):
      pitch&&!live?ease(wind,.32,.54)*(1-ease(wind,1,1.13)):
      catcher&&!live?ease(returnThrow,.15,.32)*(1-ease(returnThrow,.55,.71)):0
    if(throwGrip>0){
      const curl=({Splitter:.51,Changeup:.74,'Circle change':.78,Curveball:.69,Slurve:.68,Slider:.66,
        'Two-seam':.61,'12-6 curve':.71,'Knuckle curve':.79,'Gyro slider':.67,Forkball:.47,Screwball:.76,Palmball:.82,Knuckleball:.88}[pitchType]??.64)
      grips[0]?.(mix(curl,.15,ease(clock,.952,1.064)))
    }
    if(pitch&&!live&&!studio)fists[0].addScaledVector(point(...ballOffset),throwGrip)
    const socketAt=i=>point((i?1:-1)*shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(hip)
    const upper=.311*torsoScale,lower=.272*torsoScale
    if((guest||reporter||answer)&&!greeting?.signing){
      // Drive the hand and the sleeve from one anatomical wrist. The target
      // is the centre of the palm, not the end of the forearm.
      arms=fists.map((palm,i)=>{
        const shoulder=socketAt(i)
        palm.sub(shoulder).clampLength(.19,upper+lower+.032).add(shoulder)
        return freeArm(shoulder,palm,poles[i],upper,lower,null,0,0,1,i)
      })
    }
    if(run&&embrace)for(let i=0;i<2;i++){
      fists[i].lerp(point(i?.21:-.21,1.42,.53),embrace)
      poles[i].lerp(point(i?.62:-.62,1.28,.2),embrace)
      arms??=[]
      arms[i]=freeArm(socketAt(i),fists[i],poles[i],upper,lower,null,0,0,1,i)
    }
    if(run&&(celebrate||pile||embrace))for(let i=0;i<2;i++){
      const origin=socketAt(i)
      fists[i].sub(origin).clampLength(0,upper+lower+.024).add(origin)
    }
    if(hit){
      const sockets=[socketAt(0),socketAt(1)]
      const impact=ease(swing,.24,.445)*(1-ease(swing,.52,.7))*(1-recover)
      sockets[1].z-=.022*impact
      sockets[0].z+=.022*impact
      if(walk){
        const carry=ease(walk,0,.75)
        poles[0].lerp(point(-.64,-.51,-.8).applyQuaternion(trunk.quaternion),carry)
        for(const i of [0,1]){
          const v=fists[i].clone().sub(sockets[i])
          const safe=v.clone().clampLength(.305*torsoScale,upper+lower-.014)
          fists[i].lerp(safe.add(sockets[i]),carry)
        }
      }
      const guides=[0,1].map(i=>{
        const tangent=point(handle.z,0,-handle.x).normalize()
        const down=handle.clone().cross(tangent).normalize()
        // The bat rolls in both palms as the barrel wraps the shoulder.
        // Keep the reference perpendicular to the handle across the roll.
        const gripRoll=(i?.503:-.503)-(i?3.36:2.85)*ease(swing,i?.608:.55,i?.935:.919)*(1-recover)
        const guide=tangent.multiplyScalar((i?-1:1)*Math.cos(gripRoll))
        guide.addScaledVector(down,(i?-1:1)*Math.sin(gripRoll))
        return guide.normalize()
      })
      if(take?.adobe){
        const release=ease(swing,.53,.69)*(1-ease(recover,.57,.98))
        arms=recordedSwing(take,sockets,fists,poles,upper,lower,release)
        const grip=arms[1].grip
        grip.premultiply(new T.Quaternion().setFromUnitVectors(point(-1,0,0).applyQuaternion(grip),handle))
        grips[0]?.(1-.73*ease(release,.03,.81))
      }else arms=batArms(sockets,fists,poles,handle,upper,lower,guides,1-ease(swing,.02,.21),ease(swing,.47,.68)*(1-recover))
      if(walk){
        // During entry only the carrying arm belongs to the bat.
        // Let the other wrist follow the gait and keep its elbow behind it.
        const carry=ease(walk,0,.75)
        const elbow=point(.56,-.22,-.84).applyQuaternion(trunk.quaternion)
        const pole=poles[1].clone().lerp(elbow,carry)
        arms[1]=freeArm(sockets[1],fists[1],pole,upper,lower,null,0,0,1,1)
      }
    }else if(take){
      const w=moving?gaitWeight:take.weight
      const release=moving?0:ease(clock,throwing?.875:.745,1)*(1-ease(clock,1,throwing?1.154:1.19))
      arms=take.limbs.map(([,,u,f],i)=>{
        const shoulder=socketAt(i)
        if(moving&&gait.run){
          const weight=gait.run*(.55+.45*gait.drive)
          ;[u,f]=runningArm(u,f,i?1:-1,weight,!!(fielder&&i))
          poles[i].lerp(u,w*.65)
        }
        const goal=shoulder.clone().addScaledVector(u,upper).addScaledVector(f,lower+.044)
        const grip=i?0:throwGrip
        const q=take.adobe&&!moving?take.palms[i]:null
        if(grip)goal.addScaledVector(f,.057*grip)
        if(throwing&&!i){
          // Compact the wind-back for an infield exchange. Leave the
          // captured forward sweep and the exact release socket alone.
          const quick=(1-strideScale)*ease(throwing,.04,.29)*(1-ease(throwing,.5,.84))
          goal.lerp(shoulder.clone().add(point(-.232,.245,.133)),quick*1.04)
        }
        // The walking clip owns the stride, but the greeting owns the contact hand.
        const reachWeight=moving&&greeting?.hand===i?greeting.weight:0
        fists[i].lerp(goal,w*(1-reachWeight))
        if(!i&&release){
          const target=point(...(throwing?armRelease(sidearm):releaseFor(kit.armSlot)))
          target.addScaledVector(point(throwing?2.3:.84,throwing?-3.64:-1.13,throwing?1.36:4.08),clock-1)
          fists[i].lerp(target,release)
          const delta=fists[i].clone().sub(shoulder)
          shoulder.addScaledVector(delta.clone().normalize(),Math.min(.082,Math.max(0,delta.length()-upper-lower-.065)))
        }
        // Use the same wrist solver on both sides of a running catch.
        // This keeps the palm and glove from jumping by the hand offset.
        if(moving&&fielder)return null
        return freeArm(shoulder,fists[i],poles[i],upper,lower,q,grip,i?0:release,pitching?1:w*(1-reachWeight),i)
      })
      if(pitching){
        ball.position.copy(fists[0])
        if(mirrored)ball.position.x*=-1
      }
    }
    if(catcher&&!live){
      // The ball target is the pocket. The forearm ends at the heel strap,
      // behind the pocket, even when the glove rolls over for a low block.
      const heel=point(0,-.089,-.131).multiply(glove.scale).applyQuaternion(glove.quaternion)
      const shoulder=socketAt(1)
      const wrist=fists[1].clone().add(heel)
      const reach=wrist.clone().sub(shoulder)
      const over=Math.max(0,reach.length()-upper-lower)
      shoulder.addScaledVector(reach.clone().normalize(),Math.min(over,.047))
      const pole=point(.74,-.91,-.44).applyQuaternion(trunk.quaternion)
      wrist.sub(shoulder).clampLength(.19,upper+lower-.001).add(shoulder)
      const elbow=joint(shoulder,wrist,upper,lower,pole)
      const q=new T.Quaternion().setFromUnitVectors(up,wrist.clone().sub(elbow).normalize())
      fists[1].copy(wrist).sub(heel)
      const gloveArm={shoulder,elbow,wrist,q,position:wrist}
      const release=ease(returnThrow,.46,.55)*(1-ease(returnThrow,.55,.69))
      const bareArm=freeArm(socketAt(0),fists[0],poles[0],upper,lower,null,throwGrip,release,1,0)
      arms=[bareArm,gloveArm]
    }
    const solve=i=>limbs[i](feet[i],fists[i],poles[i],knees[i],footYaw[i],roll[i],sign)
    solve(1)
    // The socket is fixed to the lower glove. Both grips use the same
    // shaft direction and knob origin, including in batFrame() and replays.
    solve(0)
    held.copy(fists[1]).lerp(fists[0],throwing>0||bare?1:transfer)
    if(studio&&pitch){
      // Rotate the palm toward the sky and seat the ball in its pocket.
      const hand=palms[0]
      hand.rotation.set(Math.PI/2,Math.PI,.17,'XYZ')
      grips[0]?.(.52)
      ball.position.set(0,.001,.039).applyQuaternion(hand.quaternion).add(hand.position)
      if(mirrored)ball.position.x*=-1
    }
    // Quick eye shifts followed by a held fixation. Contact, throws and
    // portraits always take precedence over idle scanning.
    const alert=Math.max(focusEyes,ease(throwing,.12,.55)*(1-ease(throwing,1.15,1.56)),sign)
    const glance=portrait?0:1-alert
    const beat=t/(1.16+signature*.93)+signature*14
    const step=Math.floor(beat),next=ease(beat-step,.02,.115)
    const scan=mix(Math.sin(2.41*step),Math.sin(2.41*(step+1)),next)
    const scanY=mix(Math.cos(1.72*step),Math.cos(1.72*(step+1)),next)
    const lookX=T.MathUtils.clamp(trackX+glance*(.128*scan+.18*(answer?.glance||0)),-1,1)
    const lookY=T.MathUtils.clamp(trackY+.062*glance*scanY-.067*shut,-1,1)
    const smile=clamp(mood+syllable*.29+((studio||portrait)?.56:.08)-.062*alert)
    animateScan?.(smile,shut,lookX,syllable,alert)
    imported(capturePose?.bindPose,shut,smile,alert,
      throwingPose?ease(throwing||wind,0,.35)*(1-ease(throwing||wind,1.55,2.21)):0,
      lookX,lookY,T.MathUtils.clamp(.49*breeze*Math.sin(t*4.55+variant)+.69*(turn-hipYaw)+.2*motion,-1,1),
      clamp(fatigue*.81+wear.marks.z*.25+jog*.18+wear.exertion),clamp(syllable),breath)
    if(role==='lineup'&&salute>.29){
      // Use the solved hand, including the shorter reach of some rigs.
      const grip=point(.009,-.035,-.064)
      palms[0].localToWorld(grip)
      hat.parent.worldToLocal(grip)
      hat.position.lerp(grip,ease(salute,.29,.54))
    }
    syncDistant?.()
  }
  // Expose body-space bat coordinates for replay tools and contact tests.
  function batFrame(){
    const q=socket.parent.quaternion.clone().multiply(socket.quaternion)
    return {position:bat.position.clone().applyQuaternion(q).add(socket.parent.position),quaternion:q.multiply(bat.quaternion)}
  }
  return {root,pose,prepareMotion,body,head,heldBall:ball,ballPosition,bat,batFrame,stain:wear.stain,clean:wear.clean}
}

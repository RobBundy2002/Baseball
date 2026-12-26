import {articulatedHand} from './athlete-rig.js'
import {leagueFace,anatomicalFace} from './athlete-face.js'
import {capStitching,cleat,leatherwork,trimBatch} from './athlete-gear.js'
import {fittedTorso,fittedLimbs,trouserMaterial} from './athlete-body.js'
import {likenessFor} from './local-likeness.js'
import {contactGrip,impactPhase} from './batting.js'
import {kitColors,gearColors} from './kits.js'
import {plant,batterySigns,batterRoutine,fieldThrow,returnHand} from './player-motion.js'
import {appearanceSeed,skinTones,hairColors,defaultAppearance} from './appearance.js'
import {uniformArt} from './uniform-art.js'
import {uniformWear} from './player-uniform.js'
import * as T from 'three'
import {pitchingPose,ballOffset} from './pitching.js'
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

function jerseyMap(team,person,home,cloth,trim,ink,fitted){
  return canvasTex(1024,512,c=>{
    c.fillStyle=cloth;c.fillRect(0,0,1024,512)
    const art=uniformArt(team)
    const light=team.kit==='throwback'||(team.kit!=='alternate'&&home)
    const edge=light?trim:team.kit==='alternate'?ink:'#f8f4e6',letters=light?ink:team.kit==='alternate'?'#faf7ec':trim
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
      c.font='italic 900 '+size+'px "Barlow Condensed",sans-serif'
      c.textAlign='center';c.lineJoin='round'
      c.strokeStyle=outline;c.fillStyle=color;c.lineWidth=weight
      if(weight)c.strokeText(txt,x,y,width)
      c.fillText(txt,x,y,width)
    }
    stitch((person.lastName||person.name.split(' ').at(-1)).toUpperCase(),768,142,64,240,0)
    stitch(person.number,768,406,310,262,11)
    c.save();c.translate(256,235);c.transform(1,-.085,0,1,0,0)
    if(home)c.drawImage(art.lettering,-154,-94,308,102)
    else stitch(team.state.toUpperCase(),0,0,94,292,7)
    c.restore()
    c.drawImage(art.mascot,137,250,99,113)
    c.drawImage(art.shield,745,6,46,53)
    stitch(person.number,324,355,125,108,5)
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
    for(const index of geo.index.array)indices.push(start+index)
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
export function player(team,home,role,person,detail=true){
  const root=new T.Group(),body=new T.Group()
  root.add(body)
  const reporter=role==='reporter',guest=role==='guest'
  const hit=role==='bat',pitch=role==='pitch',catcher=role==='catch',run=role==='run'||role==='lineup'||role==='relief'||reporter||guest
  // Use the persistent roster slot for appearance. Renaming a player or
  // changing their jersey number shouldn't change their face or build.
  const woman=person.model==='woman'
  const mirrored=!run&&(hit?person.bats:person.throws)==='L'
  if(mirrored)body.scale.x=-1
  const seed=appearanceSeed(person.id??person.number)
  const kit={...defaultAppearance(person.id??person.number),...person}
  const wear=uniformWear(person,seed)
  // Size the legs and trunk separately so the hand, glove and bat can
  // continue to target the same points in the strike zone.
  const height=(kit.height-72)*.0254
  const frame=Math.max(-.12,Math.min(.19,(kit.weight-185-(kit.height-72)*3)*.00186))
  const legScale=1+height*.61,torsoScale=1+height*.51
  const athlete=!reporter
  const local=import.meta.env?.DEV&&athlete&&!person.staff?likenessFor(team,person):null
  const likeness=detail?local:null
  const skin=local?.skin??skinTones[person.skinTone]??skinTones[(seed>>>2)%6]
  const hair=local?.hair??hairColors[person.hairColor]??hairColors[(seed>>>12)%6]
  const ink='#0c192c',white='#faf7ec'
  const {cloth,pants,cap,trim}=person.official?{cloth:'#16253b',pants:'#606775',cap:ink,trim:'#eff5f9'}:reporter?{cloth:'#153350',pants:'#263041',cap:ink,trim:'#5ccbd9'}:kitColors(team,home)
  const {gloveLeather,gloveLaces,battingGloves,armSleeve}=gearColors(kit,team,home)
  const variant=((seed>>>7)%7)/6
  const fabric=detail?new T.MeshStandardMaterial({vertexColors:true,roughness:.82}):
    new T.MeshLambertMaterial({vertexColors:true})
  const parts=[]
  const poly=detail?16:8
  const sphere=new T.SphereGeometry(1,detail?14:7,detail?10:5)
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
  function shapes(parent,parts){
    const pos=[],nrm=[],rgb=[],idx=[]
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
        rgb.push(color.r,color.g,color.b)
      }
      for(const i of sphere.index.array)idx.push(offset+i)
    }
    const geo=new T.BufferGeometry()
    for(const [key,arr] of [['position',pos],['normal',nrm],['color',rgb]])
      geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
    geo.setIndex(idx)
    return mesh(parent,geo)
  }
  const pelvis=group(body),trunk=group(body),head=group(trunk,0,.676,0)
  const shirt=detail&&!reporter&&!person.official?new T.MeshStandardMaterial({map:jerseyMap(team,person,home,cloth,trim,ink,athlete),roughness:.96,vertexColors:true}):fabric
  if(mirrored&&detail&&shirt.map){
    // Keep each half of the jersey atlas readable from its original side.
    shirt.map.wrapS=T.RepeatWrapping
    shirt.map.repeat.x=-1
    shirt.map.offset.x=.5
  }
  const color=detail&&!reporter&&!person.official?'#ffffff':cloth
  // Both uniforms use the same UVs and skeleton. Fit the pattern to the
  // athlete without moving the pitching hand, strike zone or grip.
  const build=.017*(variant-.5)
  const shoulderWidth=((woman?.184:.205)+build-(athlete?.006:0))*(1+frame)
  trunk.scale.set(1+frame,torsoScale,1+frame*1.12)
  head.scale.set(1/(1+frame),1/torsoScale,1/(1+frame*1.12))
  if(athlete)head.scale.multiplyScalar(local?.scale??(woman?.77:.8))
  pelvis.scale.set(1+frame*.8,1,1+frame)
  let updateNeck,uniform
  if(athlete){
    const torso=fittedTorso({trunk,pelvis,head,mesh,wear,shirt,cloth,trim,ink,skin,pants,woman,detail})
    uniform=torso.uniform
    updateNeck=torso.updateNeck
  }else{
    uniform=shell(trunk,woman?[
      [-.01,.159,.12,color],[.035,.164,.123,color],[.058,.178,.135,color],
      [.074,.175,.13,color],[.093,.179,.133,color],[.126,.163,.125,color],
      [.18,.16,.123,color],[.259,.177,.136,color],[.335,.193+build,.149,color,.008],
      [.401,.209+build,.132,color,.005],[.444,.206+build,.116,color],[.473,.19,.107,color],
      [.494,.139,.091,color],[.514,.088,.078,color]
    ]:[
      [-.01,.163,.124,color],[.035,.17,.126,color],[.058,.187,.14,color],
      [.071,.184,.135,color],[.092,.19,.141,color],[.122,.178,.133,color],
      [.18,.177,.13,color],[.265,.191,.138,color],[.34,.211+build,.145,color],
      [.409,.233+build,.133,color],[.447,.229,.119,color],[.474,.206,.109,color],
      [.494,.149,.094,color],[.514,.095,.081,color]
    ],detail?32:10,shirt)
    wear.add(uniform.geometry,'chest',1,detail?cloth:null)
    const belt=shell(pelvis,[[-.139,.055,.051,pants],[-.113,.155,.105,pants],[-.038,woman?.191:.186,.139,pants],
      [.014,woman?.174:.179,.135,pants],[.022,woman?.172:.178,.134,ink],[.058,woman?.167:.176,.134,ink],[.061,.164,.127,pants]])
    wear.add(belt.geometry,'hip')
    if(detail)shapes(pelvis,[['#b6b7bb',0,.037,.137,.034,.019,.007],[ink,0,.037,.141,.025,.013,.005]])
    const neck=woman?.068:.078
    shell(trunk,[[.482,.091,.093,trim],[.516,.104,.099,trim],[.529,.086,.084,ink],[.53,neck,neck,skin],[.63,neck*.96,neck*.96,skin]])
  }
  const facial=kit.facialHair==='Auto'?(!woman&&seed%3===1?'Beard':'Clean shave'):kit.facialHair
  const haircut=kit.hairStyle==='Auto'?(woman?((seed>>>18)%2?'Ponytail':'Braid'):['Fade','Cropped','Curls'][seed%3]):kit.hairStyle
  const beard=facial==='Beard'||facial==='Stubble'
  const beardColor=facial==='Stubble'?'#'+new T.Color(skin).lerp(new T.Color(hair),.55).getHexString():hair
  const boxy=kit.faceShape==='Angular',round=kit.faceShape==='Rounded'
  const eyes={Brown:'#583524',Hazel:'#89703b',Green:'#557356',Blue:'#3e6993',Gray:'#646f71'}[kit.eyeColor]
  const lip='#'+new T.Color(skin).lerp(new T.Color('#82382f'),.38).getHexString()
  const width=round?1.065:kit.faceShape==='Long'?.99:1.025
  const length=kit.faceShape==='Long'?1.03:round?.975:1
  const face=group(head)
  if(!likeness)face.scale.set(width,length,1)
  const features={parent:face,mesh,seed,skin,hair,eyes,woman,boxy,detail,facial,haircut,likeness,eyeWear:kit.eyeWear}
  const sculpt=detail&&athlete
  const expression=sculpt?anatomicalFace(features):leagueFace(features)
  if(sculpt)trunk.getObjectByName('Neck').visible=false
  const chin=beard?beardColor:skin
  const jaw=(woman?.082:.093)+.005*(variant-.5)+(boxy?.009:round?.005:0)
  if(!expression)shell(face,woman?[
    [-.147,.026,.052,chin,.034],[-.136,.056,.079,chin,.028],[-.111,jaw,.105,chin,.017],
    [-.085,.091,.116,skin,.011],[-.05,.102,.126,skin,.008],[-.024,.109,.13,skin,.004],
    [.004,.105,.125,skin,.001],[.04,.108,.129,skin],[.111,.096,.113,skin],[.137,.065,.078,skin]
  ]:[[-.157,.036,.058,chin,.027],[-.141,.069,.087,chin,.025],
    [-.112,jaw,.111,chin,.013],[-.089,.097,.122,skin,.009],[-.047,.105,.128,skin,.006],
    [-.019,.11,.133,skin,.003],[.012,.108,.126,skin],[.048,.108,.131,skin],[.11,.095,.11,skin],[.137,.067,.076,skin]],detail?24:8)
  const faceParts=sculpt?[]:expression?[[haircut==='Shaved'?skin:hair,0,.033,-.044,.107,.11,.11],
    ...[-1,1].map(s=>[skin,s*.102,-.039,.006,.014,.034,.02,.08])]:[[haircut==='Shaved'?skin:hair,0,.002,-.045,.116,haircut==='Fade'?.091:.134,.111]]
  if(sculpt&&haircut==='Curls'){
    for(let j=0;j<106;j++){
      const a=1.81*Math.sin(j*2.4),edge=Math.abs(a)/1.81
      const h=.5+.5*Math.sin(j*5.31),r=.012+.006*Math.cos(j*3.31)
      faceParts.push([hair,(.101+.008*h)*Math.sin(a),.032-h*(.12-.084*edge**3),
        -.025-(.1+.013*h)*Math.cos(a),r,r*1.25,r])
    }
  }else if(haircut==='Curls'){
    for(let j=-5;j<=5;j++){
      const a=j*.31
      faceParts.push([hair,.113*Math.sin(a),-.039+.013*Math.cos(j*2),-.123*Math.cos(a),.041,.067,.041])
    }
  }
  if(haircut==='Bun')faceParts.push([hair,0,-.005,-.144,.075,.061,.076],
    [trim,0,.001,-.176,.071,.062,.025],[hair,0,.015,-.205,.088,.075,.067])
  if(!expression&&(facial==='Goatee'||facial==='Beard')){
    faceParts.push([hair,0,-.132,.101,facial==='Goatee'?.042:.079,.041,.027])
  }
  const eyesOpen=group(face,0,-.009,0)
  const iris=[],brows=group(face,0,0,0),arches=[]
  const contour='#'+new T.Color(skin).lerp(new T.Color('#562721'),.13).getHexString()
  if(expression&&!likeness){
    for(const s of [-1,1]){
      if(!sculpt)faceParts.push([contour,s*.104,-.031,.013,.008,.017,.009])
      if(!sculpt&&kit.eyeWear==='Eye black')faceParts.push([ink,.056*s,-.034,.116,.027,.006,.006,0,s*.48])
      if(kit.eyeWear==='Shades')faceParts.push([ink,.053*s,0,.135,.054,.027,.014,0,s*.36],
        ['#316183',.053*s,.004,.141,.051,.022,.009,0,s*.36],[ink,.106*s,.004,.063,.005,.007,.07,0,-s*.17])
    }
  }
  if(!expression&&(detail||role==='lineup')){
    faceParts.push([skin,0,-.037,.134,woman?.015:.019,.035,.021,-.35],[skin,0,-.055,.147,woman?.017:.021,.012,.016])
    for(const s of [-1,1]){
      faceParts.push([skin,s*.109,-.024,-.005,.021,.037,.025],
        [haircut==='Shaved'||haircut==='Fade'?skin:hair,s*.108,.012,.018,.008,woman?.031:.043,.026],
        [lip,s*.013,-.059,.149,.006,.004,.005],
        [contour,s*.046,-.019,.117,.020,.002,.005,0,s*.42,-s*.09],
        [contour,s*.109,-.021,.013,.009,.02,.012],
        [skin,s*.028,-.041,.128,.010,.011,.007])
      arches.push([hair,s*.046,woman?.013:.007,.12,.029,woman?.004:.0055,.009,0,s*.43,s*(.055+.19*variant)])
      iris.push(['#e6dbca',s*.046,0,.119,.018,.006,.008,0,s*.4],
        [eyes,s*.045,0,.125,.008,.007,.005],
        [ink,s*.045,0,.129,.004,.004,.002],
        [hair,s*.046,.006,.119,.018,.0014,.006,0,s*.4],
        ['#fff6df',s*.044,.002,.131,.0018,.0018,.0018])
      if(facial==='Mustache'||facial==='Goatee'||facial==='Beard'){
        faceParts.push([hair,.021*s,-.078,.133,.025,.007,.007,0,s*.23,-s*.21])
      }
      if(facial==='Beard')faceParts.push([hair,.083*s,-.087,.029,.021,.072,.076,.66])
      if(kit.eyeWear==='Eye black')faceParts.push([ink,.057*s,-.039,.114,.032,.008,.009,0,s*.52])
      if(kit.eyeWear==='Shades'){
        faceParts.push([ink,.056*s,-.009,.132,.057,.031,.014,0,s*.38],
          ['#316183',.055*s,-.01,.14,.052,.025,.011,0,s*.38],
          [ink,.11*s,.003,.064,.005,.008,.07,0,-s*.17])
      }
    }
  }
  if(detail&&kit.eyeWear==='Shades')faceParts.push([ink,0,-.002,.151,.026,.006,.005])
  const helmet=hit||role==='run'||catcher
  let tail=null,tip=null
  if(haircut==='Long curls'||haircut==='Silver streaks'){
    const silver=haircut==='Silver streaks'
    // Layer tapered ringlets from the cap rim to the shoulders. The inner
    // layer fills the nape, leaving the front of the jersey unobstructed.
    faceParts.push([hair,0,-.025,-.081,.117,.103,.089])
    for(const s of [-1,1])faceParts.push([hair,s*.101,-.018,-.027,.027,.08,.062,.34])
    tail=group(head,0,-.008,-.09)
    tip=group(tail)
    const pos=[],rgb=[],idx=[],sides=detail?7:4,steps=detail?48:14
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
          pos.push(x+radius*Math.cos(a),.047-u*length,z+radius*Math.sin(a))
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
  }else if(haircut==='Braid'||haircut==='Ponytail'){
    const braided=haircut==='Braid'
    const length=.88+variant*.22
    const sheen='#'+new T.Color(hair).multiplyScalar(1.56).getHexString()
    // The tie exits under the rear rim of the helmet or through the cap.
    const anchor=helmet?-.012:.048
    faceParts.push([hair,0,-.046,-.095,.106,.102,.074],
      [hair,0,anchor,-.141,.066,.053,.059],[trim,0,anchor,-.178,.046,.043,.017])
    for(const s of [-1,1])faceParts.push([hair,s*.087,-.042,-.057,.034,.089,.061,.57])
    tail=group(head,0,anchor,-.18)
    tip=group(tail,0,-.098*length,-.066)
    if(braided){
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
  if(faceParts.length)shapes(face,faceParts)
  if(iris.length){shapes(eyesOpen,iris);shapes(brows,arches)}
  const mouth=group(face,0,-.091,woman?.126:.132)
  const smile=[],sweat=group(face),chain=group(trunk,0,.488,0)
  if(detail||role==='lineup'){
    if(!expression){
      shapes(mouth,[[lip,0,0,0,.026,.008,.007],['#552a24',0,.002,.005,.023,.003,.004]])
      for(const s of [-1,1]){
        const corner=group(mouth,s*.018,0,0)
        shapes(corner,[[lip,s*.009,0,-.002,.012,.004,.005]])
        smile.push(corner)
      }
    }
    shapes(sweat,[[white,.085,.028,.091,.0025,.007,.003],[white,-.077,-.038,.102,.003,.006,.002]])
    if(!expression&&person.number%3===0&&kit.eyeWear!=='Eye black')
      shapes(face,[[-1,1].map(s=>[white,s*.049,-.035,.119,.024,.004,.004,0,s*.46])].flat())
    if(!catcher&&kit.chain!=='None'&&seed%4===1){
      shapes(chain,[['#ddb958',0,-.188,.179,.024,.031,.008],[trim,0,-.187,.188,.013,.016,.005]])
    }
    if(!catcher&&kit.chain!=='None')shapes(chain,Array.from({length:19},(_,j)=>{
      const u=(j-9)/9
      return [kit.chain==='Silver'?(j%2?'#afbccc':'#f7ffff'):j%2?'#d3a550':'#ffe69a',.12*u,-.158+.147*u*u,.167-.085*u*u,.009,.009,.006]
    }))
  }
  const hat=group(head),cage=group(head)
  const hatOffset=sculpt&&!helmet?.012:0
  if(hatOffset){
    hat.position.z=hatOffset
    hat.scale.set(.95,.97,.90)
  }
  const capMat=detail?new T.MeshStandardMaterial({vertexColors:true,roughness:helmet?.33:.8}):fabric
  const capEdge=helmet?.137:.127
  shell(hat,[[.036,capEdge,.157,ink],[.047,capEdge,.158,cap],[.108,capEdge*.976,.154,cap],
    [.149,.111,.131,cap],[.176,.078,.095,cap],[.19,.043,.05,cap],[.194,0,0,cap]],athlete&&detail?48:detail?24:10,capMat)
  if(sculpt){
    // Close the underside of the cap above the ears, including when lifted.
    const lining=mesh(hat,new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:ink,side:T.DoubleSide}))
    lining.rotation.x=Math.PI/2
    lining.scale.set(capEdge,.157,1)
    lining.position.y=.036
  }
  const visor=[[trim,0,.042,.156,.128,.012,.096,.087],[cap,0,.195,0,.015,.008,.015]]
  if(helmet)for(const s of [-1,1]){
    visor.push([cap,s*.119,.006,.011,.023,.082,.075],[ink,s*.141,-.014,.016,.003,.021,.021])
  }
  if(athlete&&detail&&!helmet){
    visor.shift()
    capStitching(hat,mesh,cap,trim,ink)
  }else if(detail)visor.push([ink,0,.036,.159,.126,.009,.094,.087])
  shapes(hat,visor)
  if(person.official){
    shapes(trunk,[[white,.101,.383,.128,.046,.052,.01],[ink,.101,.385,.137,.034,.041,.009],
      [white,0,.435,.13,.012,.054,.008]])
  }else if(detail){
    const tex=canvasTex(192,192,c=>c.drawImage(uniformArt(team).shield,0,0,192,192))
    if(mirrored){tex.repeat.x=-1;tex.offset.x=1}
    const m=mesh(hat,new T.PlaneGeometry(.09,.089),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
    m.position.set(0,.107,.156);m.rotation.x=-.245;m.castShadow=false
  }
  if(role==='lineup'&&!sculpt)shapes(head,[[haircut==='Shaved'?skin:hair,0,.099,-.012,.113,.069,.127]])
  if(reporter){
    hat.visible=false
    shapes(head,[[hair,0,.095,-.022,.119,.084,.147],[hair,0,.058,-.069,.122,.108,.104]])
    for(const side of [-1,1])shapes(head,[[ink,.125*side,-.006,0,.031,.059,.059],[ink,.114*side,.092,0,.011,.105,.015,0,0,side*.22]])
    shapes(head,[[ink,0,.181,0,.104,.011,.017]])
    shapes(trunk,[[white,.092,.396,.124,.047,.017,.006],[trim,.092,.385,.13,.047,.005,.005]])
  }
  if(catcher){
    const pad=[[ink,0,.312,.13,.238,.219,.042]]
    for(let j=0;j<6;j++)pad.push([j===0?trim:'#283949',0,.15+j*.052,.171,.163+j*.008,.025,.011])
    shapes(trunk,pad)
    const mask=[]
    for(let j=0;j<5;j++)mask.push([ink,0,.046-j*.048,.167,.152,.008,.034])
    for(const s of [-1,1])mask.push([ink,s*.087,-.043,.176,.008,.119,.01],[ink,s*.128,-.04,.103,.012,.126,.089])
    shapes(cage,mask)
  }
  const glove=group(body),bat=group(body)
  glove.name='mitt'
  let web,thumb,pocket
  if(!hit&&(!run||role==='relief')){
    const leather=gloveLeather,seam=gloveLaces
    const shade=(color,f)=>'#'+new T.Color(color).multiplyScalar(f).getHexString()
    const tan=shade(leather,1.38)
    pocket=group(glove)
    shapes(pocket,[[shade(leather,.61),0,0,0,.131,.124,.073],
      [leather,0,.016,.031,.131,.113,.068],[tan,.009,.016,.086,.095,.092,.015],
      [ink,0,-.076,-.073,.084,.021,.011],[seam,0,-.071,-.083,.063,.008,.01]])
    // Two independent hinges curl the leather around the pocket. The
    // fingers and lacing travel together, including on distant defenders.
    thumb=group(glove,-.077,-.018,.04)
    shapes(thumb,[[leather,-.031,.05,0,.052,.123,.063,0,0,.46],
      [seam,-.058,.112,.009,.04,.009,.058,0,0,.46]])
    web=group(glove,.044,.025,.019)
    const items=[[tan,-.124,.075,.011,.043,.069,.03,0,0,.32]]
    for(let j=0;j<4;j++){
      const x=-.093+j*.051
      items.push([leather,x,.067,.009,.037,.108,.056,0,0,.16-j*.14],
        [seam,x,.122,.053,.029,.006,.009,0,0,j*.13])
      if(detail)items.push([seam,x,.141,-.019,.028,.009,.012,0,0,j*.13],
        [seam,x+.017,.136,.024,.007,.012,.037,0,0,j*.13])
    }
    shapes(web,items)
    if(athlete&&detail)leatherwork(pocket,web,thumb,mesh,leather,seam)
  }
  if(hit){
    const wood={Maple:'#d09a58',Walnut:'#673b26',Ash:'#e4c797',Black:'#231f26','Two tone':'#211c22'}[kit.batColor]
    const barrel=kit.batColor==='Two tone'?'#c99c6b':wood
    const tape=[[0,0,0,wood],[.003,.027,.027,wood],[.021,.026,.026,wood],[.024,.016,.016,ink]]
    for(let j=0;j<15;j++)tape.push([.028+j*.012,.017,.017,j%2?ink:'#354055'])
    shell(bat,[...tape,[.209,.016,.016,trim],[.225,.016,.016,trim],[.229,.016,.016,wood],
      [.33,.017,.017,wood],[.34,.018,.018,barrel],[.52,.027,.027,barrel],[.603,.032,.032,barrel],[.61,.032,.032,ink],
      [.62,.032,.032,ink],[.623,.032,.032,barrel],[.846,.034,.034,barrel],[.856,.031,.031,barrel],[.858,0,0,barrel]])
  }
  const down=point(0,-1,0)
  function bone(rings,width=1,area,side){
    const patch=detail&&!reporter&&!person.official&&area==='arm'
    const m=shell(body,rings,patch?24:detail?14:7),axis=point()
    if(patch){
      // The shoulder is at the top of the cloth. The elbow is at the bottom.
      // Center the mark on the outside of each sleeve, clear of the seam.
      const map=canvasTex(512,512,c=>{
        c.fillStyle=cloth;c.fillRect(0,0,512,512)
        c.fillStyle='#fff';c.fillRect(0,0,512,210)
        c.translate(256,345)
        c.scale(mirrored?1:-1,-1)
        c.drawImage(uniformArt(team).mascot,-57,-63,114,126)
      })
      map.wrapS=T.RepeatWrapping
      if(side<0)map.offset.x=.5
      m.material=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.91})
      const {color,uv}=m.geometry.attributes
      for(let i=0;i<color.count;i++)if(uv.getY(i)<.58)color.setXYZ(i,1,1,1)
    }
    if(area)wear.add(m.geometry,area,side)
    m.scale.x=m.scale.z=width
    return (a,b)=>{
      m.position.copy(a)
      axis.subVectors(b,a)
      m.scale.y=axis.length()
      if(patch){
        // A hanging arm sits near -Y. Resolve roll from that rest pose.
        m.quaternion.setFromUnitVectors(down,axis.normalize())
        m.rotateX(pi)
      }else m.quaternion.setFromUnitVectors(up,axis.normalize())
    }
  }
  const signFingers=[],palms=[],grips=[]
  const trousers=athlete&&detail?trouserMaterial(pants,trim,ink):null
  const limbs=[-1,1].map(s=>{
    const sleeve=armSleeve??skin
    const brace=hit&&s>0&&kit.guards.includes('Elbow')
    const leather=hit||role==='run'?battingGloves:skin
    let fitted,thigh,shin,upper,fore
    if(athlete){
      fitted=fittedLimbs({body,pelvis,trunk,mesh,wear,team,mirrored,side:s,woman,frame,trousers,
        cloth,trim,ink,pants,sleeve,leather,brace,detail,seatDepth:local?.seatDepth})
    }else{
      thigh=bone([[-.15,.029,.03,pants],[-.061,.096,.1,pants],[.19,.102,.109,pants],
        [.59,.093,.094,pants],[.88,.076,.081,pants],[1,.074,.078,pants],[1.116,.055,.058,pants],[1.17,0,0,pants]],1+frame*.68,'thigh',s)
      shin=bone([[-.1,.04,.04,pants],[-.03,.074,.076,pants],[.17,.082,.084,pants],[.21,.079,.08,pants],
        [.24,.084,.084,pants],[.31,.08,.081,pants],[.35,.073,.072,ink],[.4,.07,.071,ink],
        [.419,.07,.07,trim],[.48,.065,.069,trim],[.496,.065,.068,ink],[.547,.061,.063,ink],
        [.555,.061,.062,trim],[.582,.058,.061,trim],[.59,.058,.06,ink],[1.03,.046,.047,ink]],1+frame*.5,'shin',s)
      const sleeveWidth=((woman?.91:1)+build*2)*(1+frame*.77)
      upper=bone([[-.26,0,0,cloth],[-.22,.056,.06,cloth],[-.11,.083,.086,cloth],[.12,.089,.092,cloth],
        [.39,.083,.086,cloth],[.56,.077,.078,cloth],[.571,.077,.078,trim],[.62,.077,.078,trim],
        [.63,.077,.078,cloth],[.665,.075,.076,cloth],[.685,.067,.067,sleeve],[.98,.052,.054,sleeve],
        [1.1,.044,.043,sleeve],[1.155,0,0,sleeve]],sleeveWidth,'arm',s)
      const cuff=armSleeve??skin
      fore=bone([[-.09,.032,.032,sleeve],[0,.053,.054,sleeve],[.21,.062,.061,sleeve],
        [.22,.063,.06,seed%5===2?trim:sleeve],[.26,.061,.059,seed%5===2?ink:sleeve],
        [.31,.058,.057,sleeve],[.324,.058,.057,brace?trim:cuff],[.54,.049,.05,brace?ink:cuff],
        [.73,.038,.039,brace?ink:cuff],[.748,.043,.046,hit?trim:ink],[.84,.043,.045,hit?trim:ink],
        [.85,.038,.038,hit||run?battingGloves:skin],[1,.037,.037,hit||run?battingGloves:skin]],sleeveWidth)
    }
    const shoe=group(body)
    shoe.name=s>0?'leadCleat':'rearCleat'
    const upperColor=kit.cleats==='White'?white:kit.cleats==='Team color'?trim:ink
    if(athlete)cleat(shoe,mesh,upperColor,ink,white,trim,detail)
    else{
      const boot=[[upperColor,0,.003,.035,.066,.061,.133],[upperColor,0,-.014,.11,.066,.044,.097],
        [trim,0,-.048,.051,.069,.014,.155]]
      if(detail)for(const side of [-1,1]){
        boot.push([home?trim:white,side*.056,.004,.056,.011,.013,.064,.3])
        for(const v of [-.058,.078,.135])boot.push([ink,side*.035,-.06,v,.012,.011,.012])
      }
      shapes(shoe,boot)
    }
    const hand=group(body)
    hand.name=s>0?'leadHand':'rearHand'
    if(athlete&&detail&&!(catcher&&s<0)){
      grips[s>0?1:0]=articulatedHand(hand,mesh,woman,s,leather,leather!==skin)
    }else{
      const fingers=athlete?[[leather,0,-.006,0,.04,.051,.028]]:[[leather,0,0,0,.046,.059,.042]]
      if(athlete&&detail){
        fingers.push([leather,-s*.029,-.003,.016,.015,.034,.015,-.45],
          [leather,-s*.022,.014,.035,.013,.021,.012,-.8,0,-s*.51])
      }else if(detail){
        fingers.push([leather,-s*.031,-.004,.023,.024,.047,.02,-.48])
        if(!catcher||s>0)for(let i=-1;i<=1;i++)fingers.push([leather,.027*s,.022*i,.023,.019,.014,.026])
      }
      shapes(hand,fingers)
    }
    palms.push(hand)
    if(catcher&&s<0){
      for(let j=0;j<3;j++){
        const finger=group(hand,(j-1)*.025,.036,.007)
        shapes(finger,[[skin,0,.033,0,.012,.043,.012]])
        signFingers.push(finger)
      }
    }
    const pad=hit&&s>0&&kit.guards.toLowerCase().includes('shin')
      ?shapes(body,[[ink,0,0,0,.025,.142,.086],[trim,.021,0,0,.012,.031,.08]]):null
    const guards=catcher?shapes(body,[[ink,0,0,0,.104,.093,.093],[trim,0,0,.078,.071,.046,.02]]):null
    return (foot,fist,pole,kneePole,yaw=0,roll=0,gesture=0,snap=0)=>{
      const hip=point(.092*s*(1+frame*.8),-.032,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const knee=joint(hip,foot,.451*legScale,.443*legScale,kneePole)
      if(fitted)fitted.leg(hip,knee,foot)
      else{thigh(hip,knee);shin(knee,foot)}
      if(pad){
        pad.position.copy(knee).lerp(foot,.51)
        pad.position.x+=.068
        pad.quaternion.setFromUnitVectors(up,knee.clone().sub(foot).normalize())
      }
      if(guards)guards.position.copy(knee)
      shoe.position.copy(foot)
      shoe.rotation.set(roll,yaw,0,'YXZ')
      const shoulder=point(s*shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(trunk.position)
      const elbow=joint(shoulder,fist,.32*torsoScale,.321*torsoScale,pole)
      if(fitted)fitted.arm(shoulder,elbow,fist)
      else{upper(shoulder,elbow);fore(elbow,fist)}
      hand.position.copy(fist)
      hand.quaternion.setFromUnitVectors(up,fist.clone().sub(elbow).normalize())
      if(s<0&&snap){
        hand.rotateY(.98*snap)
        hand.rotateX(-.53*snap)
      }
      if(catcher&&s<0&&gesture)hand.quaternion.slerp(new T.Quaternion().setFromAxisAngle(point(1,0,0),pi-.12),gesture)
      if(s>0)glove.position.copy(fist)
    }
  })
  sphere.dispose()
  const syncDistant=detail?null:bindDistantPlayer(body,parts,fabric)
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
  const shadow=mesh(root,new T.CircleGeometry(1,22),new T.MeshBasicMaterial({color:0x130f13,transparent:true,opacity:.25,depthWrite:false}))
  shadow.rotation.x=-pi/2;shadow.scale.set(.39,.25,1);shadow.position.y=.024;shadow.castShadow=false

  wear.sync()
  const held=point()
  const ballPosition=()=>body.localToWorld(held.clone())
  let stride=0,prevTime,jog=0,lastFacing,pivotFacing,previousThrow=0
  let walkedIn=false
  let staining=''
  const signature=((seed>>>8)%997)/997
  function pose(t,{wind=0,portrait=false,studio=false,stretch=false,swing=-1,aim=[0,0],speed=0,reach=0,throwing=0,live=false,
    replay=false,calm=0,frustrated=0,bare=false,backhand=false,pivot=0,calling=0,breeze=0,shield=0,dispute=0,seated=false,salute=-1,waveHello=0,talk=0,mic=0,cup=null,greeting=null,emotion=0,slideStyle="",jump=0,wallPlant=false,stumble=0,unmask=0,sprint=null,watch=0,lookUp=0,celebrate=0,gesture=0,lift=0,carrySide=0,duck=0,walk=0,returnThrow=0,throwDown=false,load=0,slide=0,readyTime=-1,sequence=0,distance=36,firstStretch=0,catchAge=-1,bunt=false,dive=0,power=false,receive=null,transfer=0,tag=0,tagPoint=null,recover=0}={}){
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
    const velocity=sprint?sprint.pace:speed/Math.max(.001,dt)
    const cadence=Math.min(14.7,6.9+.91*velocity)*(1+(pace-1)*.52)
    stride+=walk?speed*4.48:Math.min(speed*3.6,cadence*dt)
    jog+=((speed>0?clamp(speed/(Math.max(dt,.001)*4.2)):0)-jog)*(1-Math.exp(-19*dt))
    const cycle=sprint?Math.min(4.18,Math.max(3.24,sprint.top*.448/pace)):0
    if(sprint){
      stride=sprint.meters*2*pi/cycle
      jog=clamp(velocity/3.6)
    }
    if(live&&!run&&!speed&&!sprint)jog=0
    const wave=Math.sin(stride),motion=wave*jog
    const breathe=Math.sin(2.96*t+person.number)*.006
    let hipYaw=0,lean=.08,tilt=0,turn=0,gaze=0,nod=0
    const hip=point(0,.984+breathe,0)
    const feet=[point(-.174,.069,0),point(.174,.069,0)]
    const fists=[point(),point()]
    const poles=[point(-.58,-1,-.5),point(.58,-1,-.5)]
    const knees=[point(-.28,0,1),point(.28,0,1)]
    const footYaw=[-.17,.17],roll=[0,0]
    const signals=(catcher||pitch)&&!live?batterySigns(readyTime,sequence):null
    const sign=signals?.show||0
    for(const [j,finger] of signFingers.entries())
      finger.rotation.x=1.67*(1-(j<signals?.count?sign:0))
    const recoil=catchAge<0?0:ease(catchAge,0,.06)*(1-ease(catchAge,.062,.192))
    let close=0
    const exchange=transfer
    glove.rotation.set(0,0,0)
    if(ball)ball.visible=false
    if(hit){
      // Stances converge into the same hitting plane as the front foot plants.
      const s=clamp(swing),cock=ease(load,.28,1),active=1-recover
      const stance=1-ease(s,0,.37)*active
      const open=person.stance==='Open'?stance:0
      const compact=person.stance==='Compact'?stance:0
      const upright=person.stance==='Upright'?stance:0
      const step=ease(s,.06,.39)*active,finish=ease(s,.48,1)*active
      const strike=ease(s,.08,impactPhase)*(1-ease(s,.48,1))*active
      const square=bunt?ease(s,0,.37)*active:0
      const coil=cock*(1-step)*(1-square)
      const pull=ease(s,.03,.735)*(1-square)*active
      const weight=step*(1-square)
      hip.set(-.023-.057*coil+.129*weight,.926+breathe-.028*coil+.029*weight,-.021)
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
      feet[1].set(.295+.026*variant-.062*coil+.114*weight,.069+.124*coil,.032)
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
        feet[1].y+=.169*coil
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
      footYaw[0]+=.94*weight;footYaw[1]+=.59*weight
      roll[0]=.47*weight
      plant(feet[0],-.31-.02*variant,-.048,-.17,footYaw[0],roll[0])
      // Keep the stride shoe up while traversing the box, including a
      // checked swing with no prior leg load and the reset between pitches.
      feet[1].y+=.059*Math.sin(pi*step)
      feet[1].y=Math.max(feet[1].y,.069+.13*Math.sin(roll[1]))
      knees[0].x+=.87*weight;knees[1].x+=.53*weight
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
      let tug=0
      if(walk)walkedIn=true
      else if(readyTime<0)walkedIn=false
      if(readyTime>=0&&swing<0&&!walk){
        const routine=batterRoutine(readyTime,sequence,seed%2,walkedIn)
        const {tap}=routine
        tug=routine.tug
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
        hip.lerp(point(0,.966+.021*Math.abs(wave),0),weight)
        hipYaw=mix(hipYaw,.15*wave,weight)
        turn=mix(turn,-.21*wave,weight);gaze=mix(gaze,0,weight)
        for(const i of [0,1]){
          const side=i?1:-1
          feet[i].lerp(point(side*.114,.069+.12*clamp(side*Math.cos(stride)),side*wave*.332),weight)
        }
        grip.lerp(point(-.295,1.16,.285-.143*wave),weight)
        dir.lerp(point(-.105,.77,-.628),weight).normalize()
      }
      bat.position.copy(grip);bat.quaternion.setFromUnitVectors(up,dir)
      fists[0].copy(grip).addScaledVector(dir,.155+square*.257)
      fists[1].copy(grip).addScaledVector(dir,.059)
      if(tug){
        // Peel the top hand off the handle and retighten the lead cuff.
        const cuff=fists[1].clone().add(point(.044,.007,-.062))
        cuff.x-=.065*(.5+.5*Math.cos(22*readyTime))
        fists[0].lerp(cuff,tug)
      }
      if(walk)fists[1].lerp(point(.29,.871,.119+.31*wave),clamp(walk))
      poles[0].set(-1,-.37-strike,-.55)
      poles[1].set(.13,-1,-.46)
    }else if(studio&&pitch){
      hip.set(-.022,.991+breathe*.24,.012)
      hipYaw=.12;turn=-.086;tilt=-.025;lean=.019
      gaze=.075;nod=.022+.008*Math.sin(t*1.3)
      feet[0].set(-.124,.069,-.09);feet[1].set(.17,.069,.096)
      footYaw[0]=-.34;footYaw[1]=.18
      knees[0].set(-.36,0,1);knees[1].set(.18,0,1)
      fists[0].set(-.251,1.116+breathe,.249)
      fists[1].set(.26,.824+breathe,.166)
      poles[0].set(-.53,-.96,-.72);poles[1].set(.51,-.1,-.94)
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
      knees[0].set(-.89,.14,1);knees[1].set(.89,.14,1)
      feet[0].x=-.296;feet[1].x=.296
      footYaw[0]=-.57;footYaw[1]=.57
      fists[0].set(-.174,.48,.075)
      fists[1].set(.019,.793+breathe,.508)
      if(readyTime>=0){
        fists[0].lerp(point(-.042,.347,.077),sign)
        fists[1].lerp(point(.265,.587,.241),sign)
        fists[1].y+=.072*signals.target
        fists[1].z+=.088*signals.target
        nod=.12*sign
        glove.rotation.z=.19*sign
        close=.38*sign
      }
      if(receive){
        hip.x=(clamp((receive.x+.29)*1.4)*.21-.116)*reach
        hip.y+=Math.min(.38,Math.max(-.104,(receive.y-.85)*.64))*reach
        fists[1].lerp(receive,reach)
        glove.rotation.z=-2.39*(1-ease(receive.y,.43,.91))*reach
        nod=(.98-receive.y)*.34*reach
      }
      if(receive&&receive.y<.49){
        const block=reach*clamp((.49-receive.y)*5)
        hip.y-=.082*block
        lean+=.22*block
        fists[0].lerp(point(-.09,.26,.32),block)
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
        const chest=point(0,.781+.38*rise,.375)
        fists[1].lerp(chest,meet*(1-settle))
        fists[0].lerp(chest,meet*(1-settle))
        fists[0].lerp(returnHand(phase),ease(phase,.18,.283)*(1-settle))
        fists[1].lerp(point(.235,1.08,.149),toss*(1-settle))
        transfer=ease(meet,.59,.96)
        close=.96*(1-cock)
        roll[0]=.35*toss*(1-settle)
        footYaw[0]+=.56*toss*(1-settle)
        plant(feet[0],-.296,0,-.57,footYaw[0],roll[0])
      }
    }else{
      const slideT=ease(slide,0,.9),sprawl=ease(dive)
      const low=receive?1-ease(receive.y,.16,1.04):0
      const down=reach*low*(1-sprawl)*(1-slideT)
      const running=jog*(1-slideT)*(1-sprawl)*(1-reach*.62)
      hip.set(0,.925-.39*down+.05*Math.abs(motion)+breathe,0)
      hip.lerp(point(0,.145,-.891),slideT).lerp(point(0,.17,.19),sprawl)
      lean=(run?.087:.242)+.174*running+.714*down-.798*slideT
      if(kit.runningStyle==='Forward lean')lean+=.198*running
      lean=mix(lean,1.462,sprawl);nod=-.61*sprawl
      turn=.17*motion+.107*slideT
      hipYaw=-.145*motion
      if(run){
        gaze=watch*(1-slideT)
        nod=-lookUp*(1-slideT)
        turn+=gaze*(.38-.24*running)
        hip.y-=.038*running*Math.cos(2*stride)
        if(sprint){
          const brake=(sprint.brake||0)*running
          hip.y-=.073*brake
          lean-=.18*brake
          tilt+=.218*(sprint.bank||0)*running
        }
      }
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const phase=side*wave*running
        const swing=clamp(.22+side*Math.cos(stride)*.96)
        const lift=running*swing
        const length=(.39+.098*clamp((velocity-4)/4))/pace
        feet[i].set(side*(.202-.098*running+.078*down),.069+lift*(.34-.135*phase),length*phase-.23*lift-.11*down)
        knees[i].z+=.25*lift
        if(sprint&&running){
          // Each foot supports the body for about one quarter of a cycle.
          // Its backward travel cancels forward motion while planted.
          const u=(stride/(2*pi)+(i?.5:0)+.122)%1
          const f=clamp((u-.244)/.756),arc=Math.sin(pi*f)
          const travel=cycle*(.122-Math.min(u,.244)+.244*ease(f,.13,.91))
          const heel=arc*(1-f)
          feet[i].set(side*(.19-.092*running),.069+running*arc*(.59-.47*f),
            running*(travel/(sprint.scale||1)-.31*heel+.086*arc*f))
          roll[i]=running*(1.91*heel-.26*arc*f)
          footYaw[i]=side*.045
          knees[i].z+=arc*.43
        }
        feet[i].lerp(point(i?.067:-.186,.079,i?0:-.421),slideT)
        feet[i].lerp(point(side*.225,.125+.163*i,-.639),sprawl)
        roll[i]=(sprint&&running?roll[i]:lift*(.98-.64*phase))-.89*slideT+1.16*sprawl
        fists[i].set(side*.262,.974,.294)
        // Swing from the shoulder with a bent elbow. The hand follows an
        // arc from the hip toward the ribs, opposite the advancing knee.
        if(running){
          const drive=-side*Math.sin(stride-.18)
          const a=-.27+.74*drive,b=a+1.55+.09*drive
          const wrist=point(side*(shoulderWidth+.005-.06*drive),
            .401*torsoScale-.313*(Math.cos(a)+Math.cos(b)),
            .313*(Math.sin(a)+Math.sin(b)))
          wrist.applyEuler(new T.Euler(lean*.56,turn,tilt,'YXZ')).add(hip)
          fists[i].lerp(wrist,running)
        }
        fists[i].lerp(point(.112*side,.181,.694),down)
        fists[i].lerp(point(side*.472,.242,-1),slideT)
        fists[i].lerp(point(side*.174,.194,i?1.377:1.11),sprawl)
        poles[i].set(side*.37,-.64,-1)
      }
      if(receive){
        // Shift weight over the glove before extending the catching arm.
        const extend=clamp((receive.z-.47)*1.7)*reach
        hip.z+=.31*extend*(1-sprawl)
        hip.x+=Math.max(-.29,Math.min(.27,(receive.x-.15)*.54))*reach
        lean+=.17*extend*(1-down)*(1-sprawl)-.32*ease(receive.y,1.1,1.79)*reach
        nod=(1-receive.y)*.32*reach-.55*sprawl
        fists[bare?0:1].lerp(receive,catchAge>=0&&!tag?1:reach)
        glove.rotation.z=-2.5*down-1.16*sprawl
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
        feet[1].lerp(point(.397-.232*long,.069,.79+.114*long),firstStretch)
        feet[1].y+=.092*Math.sin(firstStretch*pi)
        footYaw[1]=mix(footYaw[1],-.31,firstStretch)
        roll[1]*=1-firstStretch
        hip.lerp(point(.25-.21*long,.651,.174+.05*long),firstStretch)
        hipYaw=mix(hipYaw,-.85,firstStretch)
        turn=mix(turn,.183-.782*long,firstStretch)
        lean=mix(lean,.16,firstStretch)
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
        const settle=1-ease(throwing,0,.29)
        hip.x+=motion.weight
        hip.y-=.05*settle*(1-hop)
        nod+=.066*scale*drive*effort
        hip.z+=(.216*drive+.079*cross-.062*ease(throwing,.14,.55)*(1-drive))*scale*effort
        hip.y+=.117*hop-.079*effort*ease(throwing,0,.52)+.058*drive*effort
        hipYaw+=motion.hipYaw
        turn+=motion.turn
        lean+=motion.lean
        tilt=motion.tilt

        // Pivot around a planted forefoot even as the whole player turns
        // toward a new target. A long throw unweights it during the hop.
        if(!previousThrow||throwing<previousThrow)pivotFacing=lastFacing??root.rotation.y
        const delta=(pivotFacing-root.rotation.y)*(mirrored?-1:1)
        const angle=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-ease(throwing,.849,1.57))
        const heel=.656*drive*scale*effort
        const backYaw=-.17+angle
        footYaw[0]=backYaw+1.059*drive*scale*effort
        roll[0]=heel
        plant(feet[0],-.202*Math.cos(angle),.202*Math.sin(angle),backYaw,footYaw[0],heel)
        feet[0].x+=.137*cross
        feet[0].z+=.097*cross+.273*rearLift*scale
        feet[0].y+=.17*hop+.221*rearLift*scale
        const land=ease(throwing,.01,.27)
        feet[1].lerp(point(.202-.064*scale*stride*effort,.069,.476*scale*stride*effort),land)
        feet[1].y+=.109*step+.185*hop
        footYaw[1]=.17-.27*scale*stride*effort
        roll[1]*=1-land
        knees[0].x+=.63*drive*effort
        fists[0].lerp(motion.wrist,effort)
        fists[1].lerp(motion.pocket,effort)
        // Lead with the elbow and let it fold down as the hand decelerates.
        const lift=ease(throwing,.1,.63)*(1-ease(throwing,.86,1.42))
        poles[0].lerp(point(-1,motion.flip?-.93:-.65+lift*(motion.side?.815:.605),
          -.47+(motion.flip?.29:1.36)*ease(throwing,.406,.87)),effort)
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
          hip.y-=Math.max(0,.34-tagPoint.y)*tag
          close=.86*tag
        }
        fists[1].lerp(tagPoint??point(.059,.244,.781),tag)
        glove.rotation.z=-2.44*tag
      }
    }
    if(slide&&run&&slideStyle==='head'){
      const s=ease(slide,0,.9)
      hip.lerp(point(0,.205,-1.03),s);lean+=(1.46-lean)*s
      nod+=.52*s
      for(const [i,side] of [-1,1].entries()){
        feet[i].lerp(point(side*.16,.124,-1.88),s)
        roll[i]+=s*(1.42-roll[i])
        fists[i].lerp(point(side*.159,.116,i?.005:-.12),s)
        knees[i].set(side*.16,-1,0)
      }
    }else if(slide&&run&&slideStyle==='hook'){
      hip.x+=slide*.31;tilt-=slide*.42;hipYaw-=slide*.47
      feet[0].lerp(point(.68,.077,-.37),slide);footYaw[0]=1.23
      knees[0].set(1,.4,0)
    }
    if(jump){
      fists[1].lerp(point(.06,2.03,.11),jump)
      poles[1].set(.8,.38,-.3)
      feet[0].y+=jump*(wallPlant?.59:.23)
      if(wallPlant){feet[0].z+=jump*.31;fists[1].z+=jump*.21}
      lean-=jump*.14
    }
    if(calling){fists[0].lerp(point(-.61,1.91,.27),calling);gaze-=.47*calling}
    if(pivot){feet[0].y+=.23*pivot;feet[1].y+=.39*pivot;roll[1]+=.58*pivot;hip.y+=.11*pivot}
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
      const phase=t*(2.4+person.number%5*.22)+person.number
      const sway=Math.sin(phase),beat=Math.sin(phase*1.37)
      for(let i=0;i<2;i++){
        const side=i?1:-1
        let goal=point(side*.29,1.63+.124*beat,.25)
        if(gesture===1)goal=i?point(.28,1.75+.12*beat,.31):point(-.32,1.08,.21)
        if(gesture===2)goal=point(side*(.047+.128*(1+Math.cos(phase*2.88))),1.38+.043*sway,.44)
        if(gesture===3)goal=point(side*.49,1.49+side*.061*sway,.30)
        if(gesture===5)goal=i?point(.24,.92,.15):point(-.095,1.71,.209)
        if(gesture===4)goal=point(side*.265,1.04+.042*beat,.265)
        fists[i].lerp(goal,celebrate)
        poles[i].set(side,-.55,-.31)
      }
      lean+=celebrate*(gesture===4?.024:-.07)
      turn+=celebrate*.062*sway
      tilt+=celebrate*.028*beat
      hip.x+=celebrate*.024*sway
      hip.y-=celebrate*.013*(1+beat)
    }
    for(const [i,palm] of palms.entries()){
      palm.scale.set(1,1,1)
      const open=greeting?.high&&greeting.hand===i?greeting.weight:waveHello||gesture===2&&celebrate||0
      let grip=.36
      if(hit||carrySide||guest)grip=.98
      else if(pitch&&!i&&!live)grip=1-ease(wind,.955,1.09)*.86
      else if(i&&pocket)grip=.76
      else if(run)grip=.21+.51*jog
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
      if(waveHello)fists[0].lerp(point(-.42+.105*Math.sin(10*t),1.805,.265),waveHello)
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
    if(greeting){
      const {hand,high,weight,target}=greeting
      fists[hand].lerp(target,weight)
      poles[hand].set(hand?1:-1,high?-.62:-1,-.52)
      if(high&&!grips[hand])palms[hand].scale.set(1,1+.54*weight,1-.25*weight)
      gaze+=weight*Math.atan2(target.x,target.z)*.48
    }
    if(reporter||guest){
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
      }else fists[1].y+=talk*.08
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
    const mood=celebrate||emotion
    const blink=(t+variant*4.6+signature*2)%(3.2+variant*2)
    eyesOpen.scale.y=(1-.91*Math.sin(pi*clamp(blink/.135)))*(1-.31*Math.abs(mood))
    const focusEyes=Math.max(reach,Math.min(1,wind||0),load||0)
    brows.position.y=.0045*mood+.0028*talk-.0037*focusEyes
    brows.rotation.z=.023*Math.sin(t*4+variant*7)*(talk+.3*dispute)
    eyesOpen.position.x=.0026*Math.sin(gaze)+.0008*Math.sin(2.7*t+variant*3)
    eyesOpen.scale.y*=1-.15*focusEyes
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
    if(talk&&!reporter&&!guest&&!dispute){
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
    mouth.position.y=-.091-.004*syllable+.002*mood
    mouth.scale.set(1+.18*mood-.09*syllable,1+.34*Math.abs(mood)+syllable*1.6,1)
    for(let i=0;i<smile.length;i++)smile[i].rotation.z=(i?1:-1)*mood*.59
    expression?.(mood+syllable*.56,Math.sin(pi*clamp(blink/.135)),eyesOpen.position.x*64,syllable)
    sweat.visible=!likeness&&(sequence>9||jog>.51)
    sweat.scale.y=1+Math.min(.42,sequence*.012)
    sweat.position.y=-.012*(1+Math.sin(t*2.5))
    if(!athlete)uniform.scale.z=1+.017*breeze*Math.sin(t*7.4+variant)+.026*motion+.012*Math.sin(t*4.2)*jog
    chain.rotation.z=.158*motion+.24*tilt
    chain.rotation.x=-.13*jog*(1+Math.cos(stride*2))
    if(athlete)hat.rotation.x=-.062
    hat.rotation.z=run?.22*slide:0
    hat.position.y=run?.025*slide:0
    cage.rotation.x=-1.49*unmask
    cage.position.y=.08*unmask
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
        glove.rotation.y=-.49*(1-reach)-1.46*tuck-.57*sign
        glove.rotation.x=-.21*(1-reach)+.42*tuck
        glove.rotation.z+=.32*tuck
      }else if(!tag){
        const gather=ease(exchange,.07,.83)
        const present=clamp(reach*(1-gather)+firstStretch*(1-gather))
        const tucked=Math.max(gather,throwing>0?1-ease(throwing,1.45,2.49):0)
        const resting=(1-present)*(1-tucked)
        const dip=receive?1-ease(receive.y,.3,1):0
        const sway=.046*Math.sin(t*2.1+variant*3)
        glove.rotation.set(mix(-.31+sway,-.14-.19*dip,present)+.33*tucked,
          mix(-1.13+sway,-.1,present)-.94*tucked,
          glove.rotation.z*present+(.7+sway)*(1-present)-.41*tucked,'YXZ')
        close=Math.max(close,.24*resting+.48*tucked)
        const cradle=resting*(1-jog)*(1-ease(dive))*(1-ease(slide,0,.33))
        fists[1].lerp(point(.196+sway,.992+breathe,.217),cradle)
        if(throwing>0){
          const fold=ease(throwing,.54,.961)*(1-ease(throwing,1.45,2.49))
          fists[1].lerp(point(.21,1.106,.189),fold)
        }
      }
      // Shut on impact and yield at the wrist and shoulder. The ball follows
      // the glove through this recoil and stays hidden inside the pocket.
      const trap=catchAge<0?0:ease(catchAge,0,.044)*
        (1-ease(catchAge,live?.096:.223,live?.197:.441))
      pocket.scale.z=1-.25*trap
      pocket.position.z=-.029*trap
      close=Math.max(close,trap)
      if(recoil){
        fists[1].z-=(catcher?.089:.072)*recoil
        fists[1].y-=.026*recoil*(1-dive)
        glove.rotation.x-=.322*recoil
        glove.rotation.y+=.127*recoil
        lean-=.048*recoil
      }
      const size=catcher?1.15:athlete?.81:.89
      web.rotation.set(.78*close,-.46*close,.12*close)
      thumb.rotation.set(.19*close,.82*close,-.36*close)
      glove.scale.set(size*(1-.22*close),size*(1-.109*close),size*(1+.12*close))
    }
    hip.y+=height*.606*ease(hip.y,.22,.92)
    // Let the hips tip over the planted leg during deceleration. Keeping
    // the belt level here drives the trail thigh through the back panel.
    const followThrough=pitch&&!live?ease(wind,.88,1.21)*(1-ease(wind,1.32,1.8)):0
    pelvis.position.copy(hip)
    pelvis.rotation.set(lean*.76*followThrough,hipYaw*(1-.44*followThrough),tilt*.28*followThrough,'YXZ')
    trunk.position.copy(hip);trunk.rotation.set(lean,turn,tilt,'YXZ')
    head.rotation.set(-lean*.81+nod,Math.max(-1.42,Math.min(1.61,gaze-turn)),-tilt*.77,'YXZ')
    if(role==='lineup'){
      const lift=ease(salute,.29,.49),rest=ease(salute,.49,1)
      hat.position.set(.023*rest,.205*lift,hatOffset+.09*lift+.211*rest)
      hat.position.y-=rest*(.205+.31)
      hat.rotation.x=rest*1.42
      hat.rotation.z=-.12*rest
    }
    if(pitch&&!live){
      // Counter-rotate in world space to keep the eyes on the mitt as the
      // shoulders turn sideways and the trunk folds over the stride leg.
      const look=new T.Quaternion().setFromEuler(new T.Euler(nod,gaze+turn*.075,tilt*.19,'YXZ'))
      head.quaternion.copy(trunk.quaternion).invert().multiply(look)
    }
    updateNeck?.()
    expression?.bindNeck?.()
    if(tail){
      // Secondary motion follows the stride and the pitch or swing, with a
      // small phase lag at the tip. It stays deterministic during replays.
      const follow=hit?Math.sin(pi*clamp(swing)):pitch&&!live?Math.sin(pi*clamp((wind-.75)/.72)):0
      const bounce=jog*Math.sin(2*stride)
      tail.rotation.x=.1+.2*lean+.112*bounce+.39*follow+.37*dive
      tail.rotation.z=.17*breeze*Math.sin(t*5.4+variant)+.13*motion-.2*tilt-.24*follow
      tip.rotation.x=.077+.08*jog*Math.sin(2*stride-.83)-.075*follow
      tip.rotation.z=.136*jog*Math.sin(stride-.78)-.18*follow
    }
    // Keep the glove within the arm span, including high catches and dives.
    if(!run&&!hit&&live){
      const shoulder=point(shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(hip)
      fists[1].sub(shoulder).clampLength(0,.635).add(shoulder)
    }
    held.copy(fists[1]).lerp(fists[0],throwing>0||bare?1:transfer)
    shadow.position.z=hip.z
    const clock=throwing||returnThrow/.55||wind
    const snap=ease(clock,.91,1.095)*(1-ease(clock,1.21,1.64))
    for(let i=0;i<2;i++)limbs[i](feet[i],fists[i],poles[i],knees[i],footYaw[i],roll[i],sign,snap)
    if(studio&&pitch){
      // Rotate the palm toward the sky and seat the ball in its pocket.
      const hand=palms[0]
      hand.rotation.set(Math.PI/2,Math.PI,.17,'XYZ')
      grips[0]?.(.52)
      ball.position.set(0,.001,.039).applyQuaternion(hand.quaternion).add(hand.position)
      if(mirrored)ball.position.x*=-1
    }
    syncDistant?.()
  }
  return {root,pose,body,head,ballPosition,bat,stain:wear.stain,clean:wear.clean}
}

import {contactGrip,impactPhase} from './batting.js'
import {throwRelease} from './fielding.js'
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

function jerseyMap(team,person,home,cloth,trim,ink){
  return canvasTex(1024,512,c=>{
    c.fillStyle=cloth;c.fillRect(0,0,1024,512)
    const art=uniformArt(team)
    const edge=home?trim:'#f8f4e6',letters=home?ink:trim
    for(const x of [0,512,1024]){
      c.fillStyle=trim;c.fillRect(x-5,0,10,512)
      c.fillStyle=ink;c.fillRect(x-1,0,2,512)
    }
    c.strokeStyle=home?'#c3c2bc':'#415365';c.lineWidth=2
    for(const x of [246,266]){
      c.beginPath();c.moveTo(x,88);c.lineTo(x,512);c.stroke()
    }
    for(let y=110;y<500;y+=55){
      c.fillStyle=home?'#c4c0b7':'#0a1523'
      c.beginPath();c.arc(257,y,5,0,2*pi);c.fill()
      c.fillStyle=home?'white':'#506173'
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
    c.beginPath();c.moveTo(181,0);c.quadraticCurveTo(256,155,331,0);c.stroke()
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
      geometry.attributes[attr].array.set(geo.attributes[attr].array,start*3)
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
}

// Athlete-local forward is +Z. Close players use a smooth articulated mesh,
// with rigid pieces of each bone batched together to limit draw calls.
export const catcherRelease=[-.30,1.47,.52]
export function player(team,home,role,person,detail=true){
  const root=new T.Group(),body=new T.Group()
  root.add(body)
  const hit=role==='bat',pitch=role==='pitch',catcher=role==='catch',run=role==='run'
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
  const skin=skinTones[person.skinTone]??skinTones[(seed>>>2)%6]
  const hair=hairColors[person.hairColor]??hairColors[(seed>>>12)%6]
  const ink='#0c192c',white='#faf7ec',trim=team.primary
  const cloth=home?'#f8f6ef':'#192e49',pants=home?'#f2f0e8':'#b9c2ce'
  const cap=home?ink:trim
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
  const shirt=detail?new T.MeshStandardMaterial({map:jerseyMap(team,person,home,cloth,trim,ink),roughness:.96,vertexColors:true}):fabric
  if(mirrored&&detail){
    // Keep each half of the jersey atlas readable from its original side.
    shirt.map.wrapS=T.RepeatWrapping
    shirt.map.repeat.x=-1
    shirt.map.offset.x=.5
  }
  const color=detail?'#ffffff':cloth
  // Both uniforms use the same UVs and skeleton. Fit the pattern to the
  // athlete without moving the pitching hand, strike zone or grip.
  const build=.017*(variant-.5)
  const shoulderWidth=((woman?.184:.205)+build)*(1+frame)
  trunk.scale.set(1+frame,torsoScale,1+frame*1.12)
  head.scale.set(1/(1+frame),1/torsoScale,1/(1+frame*1.12))
  pelvis.scale.set(1+frame*.8,1,1+frame)
  const uniform=shell(trunk,woman?[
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
  const facial=kit.facialHair==='Auto'?(!woman&&seed%3===1?'Beard':'Clean shave'):kit.facialHair
  const haircut=kit.hairStyle==='Auto'?(woman?((seed>>>18)%2?'Ponytail':'Braid'):['Fade','Cropped','Curls'][seed%3]):kit.hairStyle
  const beard=facial==='Beard'||facial==='Stubble'
  const beardColor=facial==='Stubble'?'#'+new T.Color(skin).lerp(new T.Color(hair),.55).getHexString():hair
  const boxy=kit.faceShape==='Angular',round=kit.faceShape==='Rounded'
  const eyes={Brown:'#583524',Hazel:'#89703b',Green:'#557356',Blue:'#3e6993',Gray:'#646f71'}[kit.eyeColor]
  const lip='#'+new T.Color(skin).lerp(new T.Color('#82382f'),.38).getHexString()
  const width=round?1.05:kit.faceShape==='Long'?.945:1
  const length=kit.faceShape==='Long'?1.075:round?.975:1
  const face=group(head)
  face.scale.set(width,length,1)
  const chin=beard?beardColor:skin
  const jaw=(woman?.082:.093)+.005*(variant-.5)+(boxy?.009:round?.005:0)
  shell(face,woman?[
    [-.147,.026,.052,chin,.034],[-.136,.056,.079,chin,.028],[-.111,jaw,.105,chin,.017],
    [-.085,.091,.116,skin,.011],[-.05,.102,.126,skin,.008],[-.024,.109,.13,skin,.004],
    [.004,.105,.125,skin,.001],[.04,.108,.129,skin],[.111,.096,.113,skin],[.137,.065,.078,skin]
  ]:[[-.157,.036,.058,chin,.027],[-.141,.069,.087,chin,.025],
    [-.112,jaw,.111,chin,.013],[-.089,.097,.122,skin,.009],[-.047,.105,.128,skin,.006],
    [-.019,.11,.133,skin,.003],[.012,.108,.126,skin],[.048,.108,.131,skin],[.11,.095,.11,skin],[.137,.067,.076,skin]],detail?24:8)
  const faceParts=[[haircut==='Shaved'?skin:hair,0,.002,-.045,.116,haircut==='Fade'?.091:.134,.111]]
  if(haircut==='Curls'){
    for(let j=-5;j<=5;j++){
      const a=j*.31
      faceParts.push([hair,.113*Math.sin(a),-.039+.013*Math.cos(j*2),-.123*Math.cos(a),.041,.067,.041])
    }
  }
  if(haircut==='Bun')faceParts.push([hair,0,-.005,-.144,.075,.061,.076],
    [trim,0,.001,-.176,.071,.062,.025],[hair,0,.015,-.205,.088,.075,.067])
  if(facial==='Goatee'||facial==='Beard'){
    faceParts.push([hair,0,-.132,.101,facial==='Goatee'?.042:.079,.041,.027])
  }
  if(detail){
    faceParts.push([skin,0,-.037,.134,woman?.015:.019,.035,.021,-.35],[skin,0,-.055,.147,woman?.017:.021,.012,.016],
      [lip,0,-.094,woman?.123:.129,.031,.007,.007],
      ['#512e25',0,-.089,woman?.129:.134,.029,.0023,.004])
    for(const s of [-1,1]){
      faceParts.push([skin,s*.109,-.024,-.005,.021,.037,.025],
        [haircut==='Shaved'||haircut==='Fade'?skin:hair,s*.108,.012,.018,.008,woman?.031:.043,.026],
        [lip,s*.013,-.059,.149,.006,.004,.005],
        ['#e6dbca',s*.046,-.009,.119,.018,.006,.008,0,s*.4],
        [eyes,s*.045,-.009,.125,.008,.007,.005],
        [ink,s*.045,-.009,.129,.004,.004,.002],
        [hair,s*.046,-.003,.119,.018,.0014,.006,0,s*.4],
        [hair,s*.046,woman?.013:.007,.12,.029,woman?.004:.0055,.009,0,s*.43,s*.15],
        ['#fff6df',s*.044,-.007,.131,.0018,.0018,.0018])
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
  const helmet=hit||run||catcher
  let tail=null,tip=null
  if(haircut==='Braid'||haircut==='Ponytail'){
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
  shapes(face,faceParts)
  const capMat=detail?new T.MeshStandardMaterial({vertexColors:true,roughness:helmet?.33:.8}):fabric
  const capEdge=helmet?.137:.127
  shell(head,[[.036,capEdge,.157,ink],[.047,capEdge,.158,cap],[.108,capEdge*.976,.154,cap],
    [.149,.111,.131,cap],[.176,.078,.095,cap],[.19,.043,.05,cap],[.194,0,0,cap]],detail?24:10,capMat)
  const visor=[[trim,0,.042,.156,.128,.012,.096,.087],[cap,0,.195,0,.015,.008,.015]]
  if(helmet)for(const s of [-1,1]){
    visor.push([cap,s*.119,.006,.011,.023,.082,.075],[ink,s*.141,-.014,.016,.003,.021,.021])
  }
  if(detail)visor.push([ink,0,.036,.159,.126,.009,.094,.087])
  shapes(head,visor)
  if(detail){
    const tex=canvasTex(192,192,c=>c.drawImage(uniformArt(team).shield,0,0,192,192))
    if(mirrored){tex.repeat.x=-1;tex.offset.x=1}
    const m=mesh(head,new T.PlaneGeometry(.09,.089),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
    m.position.set(0,.107,.156);m.rotation.x=-.245;m.castShadow=false
  }
  if(catcher){
    const pad=[[ink,0,.312,.13,.238,.219,.042]]
    for(let j=0;j<6;j++)pad.push([j===0?trim:'#283949',0,.15+j*.052,.171,.163+j*.008,.025,.011])
    shapes(trunk,pad)
    const mask=[]
    for(let j=0;j<5;j++)mask.push([ink,0,.046-j*.048,.167,.152,.008,.034])
    for(const s of [-1,1])mask.push([ink,s*.087,-.043,.176,.008,.119,.01],[ink,s*.128,-.04,.103,.012,.126,.089])
    shapes(head,mask)
  }
  const glove=group(body),bat=group(body)
  if(!hit&&!run){
    const leather={Saddle:'#8a4325',Blonde:'#dbac71',Black:'#251e1d','Team color':trim}[kit.gloveColor]
    const tan='#'+new T.Color(leather).lerp(new T.Color('#cc9769'),.25).getHexString(),seam='#edb468'
    const items=[['#53291a',0,0,0,.132,.131,.083],[leather,0,.031,.036,.132,.128,.068],[tan,0,.025,.093,.095,.095,.014]]
    if(detail){
      items.push([leather,-.106,.02,.031,.043,.114,.069,0,0,.54])
      for(let j=0;j<4;j++){
        const x=-.049+j*.051
        items.push([leather,x,.092,.028,.037,.108,.056,0,0,.16-j*.14],
          [seam,x,.148,.071,.027,.006,.008,0,0,j*.13])
      }
      items.push([tan,-.092,.112,.019,.043,.069,.03,0,0,.32],[ink,0,-.076,-.083,.084,.021,.01])
    }
    shapes(glove,items);glove.scale.setScalar(catcher?1.15:.89)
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
    const patch=detail&&area==='arm'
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
  const limbs=[-1,1].map(s=>{
    const thigh=bone([[-.15,.029,.03,pants],[-.061,.096,.1,pants],[.19,.102,.109,pants],
      [.59,.093,.094,pants],[.88,.076,.081,pants],[1,.074,.078,pants],[1.116,.055,.058,pants],[1.17,0,0,pants]],1+frame*.68,'thigh',s)
    const shin=bone([[-.1,.04,.04,pants],[-.03,.074,.076,pants],[.17,.082,.084,pants],[.21,.079,.08,pants],
      [.24,.084,.084,pants],[.31,.08,.081,pants],[.35,.073,.072,ink],[.4,.07,.071,ink],
      [.419,.07,.07,trim],[.48,.065,.069,trim],[.496,.065,.068,ink],[.547,.061,.063,ink],
      [.555,.061,.062,trim],[.582,.058,.061,trim],[.59,.058,.06,ink],[1.03,.046,.047,ink]],1+frame*.5,'shin',s)
    const sleeveWidth=((woman?.91:1)+build*2)*(1+frame*.77)
    const sleeve=kit.sleeves==='Team color'?trim:kit.sleeves==='Short'?skin:ink
    const upper=bone([[-.26,0,0,cloth],[-.22,.056,.06,cloth],[-.11,.083,.086,cloth],[.12,.089,.092,cloth],
      [.39,.083,.086,cloth],[.56,.077,.078,cloth],[.571,.077,.078,trim],[.62,.077,.078,trim],
      [.63,.077,.078,cloth],[.665,.075,.076,cloth],[.685,.067,.067,sleeve],[.98,.052,.054,sleeve],
      [1.1,.044,.043,sleeve],[1.155,0,0,sleeve]],sleeveWidth,'arm',s)
    const brace=hit&&s>0&&kit.guards.includes('Elbow')
    const fore=bone([[-.09,.032,.032,sleeve],[0,.053,.054,sleeve],[.21,.062,.061,sleeve],
      [.31,.058,.057,sleeve],[.324,.058,.057,brace?trim:skin],[.54,.049,.05,brace?ink:skin],
      [.73,.038,.039,brace?ink:skin],[.748,.043,.046,hit?trim:ink],[.84,.043,.045,hit?trim:ink],
      [.85,.038,.038,hit?white:skin],[1,.037,.037,hit?white:skin]],sleeveWidth)
    const shoe=group(body)
    const upperColor=kit.cleats==='White'?white:kit.cleats==='Team color'?trim:ink
    const boot=[[upperColor,0,.003,.035,.066,.061,.133],[upperColor,0,-.014,.11,.066,.044,.097],
      [trim,0,-.048,.051,.069,.014,.155]]
    if(detail)for(const side of [-1,1]){
      boot.push([home?trim:white,side*.056,.004,.056,.011,.013,.064,.3])
      for(const v of [-.058,.078,.135])boot.push([ink,side*.035,-.06,v,.012,.011,.012])
    }
    shapes(shoe,boot)
    const hand=group(body),leather=hit||run?white:skin
    const fingers=[[leather,0,0,0,.046,.059,.042]]
    if(detail){
      fingers.push([leather,-s*.031,-.004,.023,.024,.047,.02,-.48])
      for(let i=-1;i<=1;i++)fingers.push([leather,.027*s,.022*i,.023,.019,.014,.026])
    }
    shapes(hand,fingers)
    const pad=hit&&s>0&&kit.guards.toLowerCase().includes('shin')
      ?shapes(body,[[ink,0,0,0,.025,.142,.086],[trim,.021,0,0,.012,.031,.08]]):null
    const guards=catcher?shapes(body,[[ink,0,0,0,.104,.093,.093],[trim,0,0,.078,.071,.046,.02]]):null
    return (foot,fist,pole,kneePole,yaw=0,roll=0)=>{
      const hip=point(.092*s*(1+frame*.8),-.032,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const knee=joint(hip,foot,.451*legScale,.443*legScale,kneePole)
      thigh(hip,knee);shin(knee,foot)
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
      upper(shoulder,elbow);fore(elbow,fist)
      hand.position.copy(fist)
      hand.quaternion.setFromUnitVectors(up,fist.clone().sub(elbow).normalize())
      if(s>0)glove.position.copy(fist)
    }
  })
  sphere.dispose()
  if(!detail)bindDistantPlayer(body,parts,fabric)
  const ball=pitch?mesh(root,new T.SphereGeometry(.038,12,9),new T.MeshStandardMaterial({color:'#fff9e2'})):null
  const shadow=mesh(root,new T.CircleGeometry(1,22),new T.MeshBasicMaterial({color:0x130f13,transparent:true,opacity:.25,depthWrite:false}))
  shadow.rotation.x=-pi/2;shadow.scale.set(.39,.25,1);shadow.position.y=.024;shadow.castShadow=false

  wear.sync()
  const held=point()
  const ballPosition=()=>body.localToWorld(held.clone())
  let stride=0,prevTime,jog=0
  function pose(t,{wind=0,stretch=false,swing=-1,aim=[0,0],speed=0,reach=0,throwing=0,live=false,
    walk=0,returnThrow=0,load=0,slide=0,bunt=false,dive=0,power=false,receive=null,transfer=0,tag=0,recover=0}={}){
    if(slide>.62)wear.stain('slide')
    if(dive>.72)wear.stain('dive')
    wear.sync()
    const dt=prevTime==null?1/60:Math.min(.12,Math.max(0,t-prevTime))
    prevTime=t
    const pace=kit.runningStyle==='Long stride'?.83:kit.runningStyle==='Quick feet'?1.18:1
    stride+=speed*(walk?4.48:3.15*pace)
    jog+=((speed>0?clamp(speed/(Math.max(dt,.001)*4.2)):0)-jog)*(1-Math.exp(-19*dt))
    const wave=Math.sin(stride),motion=wave*jog
    const breathe=Math.sin(2.96*t+person.number)*.006
    let hipYaw=0,lean=.08,tilt=0,turn=0,gaze=0,nod=0
    const hip=point(0,.984+breathe,0)
    const feet=[point(-.174,.069,0),point(.174,.069,0)]
    const fists=[point(),point()]
    const poles=[point(-.58,-1,-.5),point(.58,-1,-.5)]
    const knees=[point(-.28,0,1),point(.28,0,1)]
    const footYaw=[-.17,.17],roll=[0,0]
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
      hip.y+=.029*upright-.068*compact
      hipYaw=.28*open-.18-.22*coil+1.27*ease(s,0,.54)*(1-square)*active+.65*square
      lean=.159+.105*compact-.094*upright+.049*coil-.078*finish-.061*strike*aim[1]
      tilt=-.037-.082*pull
      turn=.31*open-.45-.16*variant-.235*coil+2.02*pull+1.5*square
      gaze=1.33+.16*finish;nod=.067+.069*strike
      feet[0].set(-.31-.02*variant,.069+.052*weight,-.048)
      feet[1].set(.295+.026*variant-.062*coil+.114*weight,.069+.124*coil,.032)
      feet[1].z-=.171*open;footYaw[1]+=.44*open
      if(kit.battingStyle==='Leg kick'){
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
      knees[0].x+=.87*weight;knees[1].x+=.53*weight
      const grip=point(-.242-.066*coil+.326*step+.249*finish,
        1.356+.039*variant+.045*coil+.093*finish+breathe*2,.328-.056*coil+.023*step-.32*finish)
      grip.y+=.087*upright-.081*compact
      grip.z-=.052*compact
      const plane=contactGrip(aim[0],aim[1],bunt)
      grip.lerp(point(plane.x,plane.y,plane.z),bunt?square:strike)
      const arc=2.13+.15*Number(power)*ease(s,0,.27)
      const sweep=arc*(2*ease(s,.087,impactPhase*2-.087)-1)
      const angle=mix(sweep,2*pi-2.13,recover)+(1.24+.38*Number(power))*finish
      const rest=.965+.123*variant-.31*finish+.083*upright+(kit.battingStyle==='Quiet hands'?.004:.054)*Math.sin(4.3*t)*(1-cock)
      const raise=mix(rest,plane.angle+.28*(s-impactPhase),strike)+.49*Math.sin(pi*recover)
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
      if(walk)fists[1].lerp(point(.29,.871,.119+.31*wave),clamp(walk))
      poles[0].set(-1,-.37-strike,-.55)
      poles[1].set(.13,-1,-.46)
    }else if(pitch&&!live){
      const p=pitchingPose(wind,stretch)
      const idle=breathe*(1-ease(wind,0,.18)+ease(wind,2.13,2.38))
      hip.fromArray(p.hip);hip.y+=idle
      hipYaw=p.hipYaw;turn=p.turn;lean=p.lean;tilt=p.tilt
      for(const [i,step] of [p.rear,p.lead].entries()){
        feet[i].fromArray(step)
        footYaw[i]=step[3];roll[i]=step[4]
      }
      // Delivery styles affect the preparatory movement only. Every arm
      // returns to the tracked path before foot strike and release.
      const gather=ease(wind,0,.37)*(1-ease(wind,.41,.795))
      if(kit.pitchingStyle==='High kick'){
        feet[1].y+=.147*gather
        feet[1].x-=.078*gather
        hip.x-=.035*gather
      }else if(kit.pitchingStyle==='Slide step'){
        feet[1].y-=.67*p.lift*(stretch?.315:.56)
        feet[1].x+=.124*gather
        turn+=.365*gather
      }else if(kit.pitchingStyle==='Rock back'){
        hip.z-=.154*gather
        lean-=.18*gather
        turn-=.19*gather
      }
      const drive=ease(wind,.71,1.14)*(1-ease(wind,1.4,1.83))
      knees[0].set(-.83+.94*drive,-.83*drive,1)
      knees[1].set(.18-.99*p.lift,.54*p.lift,1)
      fists[0].fromArray(p.hand);fists[1].fromArray(p.glove)
      for(const fist of fists){
        fist.y+=idle
        if(kit.pitchingStyle==='Rock back'){
          fist.y+=.27*gather;fist.z-=.172*gather
        }else if(kit.pitchingStyle==='Slide step')fist.y-=.164*gather
      }
      poles[0].fromArray(p.elbow)
      poles[1].set(1,-.8+.44*drive,-.73)
      const split=ease(wind,.49,.796)*(1-ease(wind,1.83,2.38))
      glove.rotation.set(-.13+.41*drive,.84-.96*split,-.49*split-.82*drive,'YXZ')
      ball.position.fromArray(ballOffset).add(fists[0])
      if(mirrored)ball.position.x*=-1
      ball.visible=wind>.51&&wind<=1
      nod=.038+.075*drive
    }else if(catcher&&!live){
      hip.set(0,.469+breathe,-.18)
      lean=.288
      knees[0].set(-.89,.14,1);knees[1].set(.89,.14,1)
      feet[0].x=-.296;feet[1].x=.296
      footYaw[0]=-.57;footYaw[1]=.57
      fists[0].set(-.174,.48,.075)
      fists[1].set(.019,.793+breathe,.508)
      if(receive){
        hip.x=(clamp((receive.x+.29)*1.4)*.21-.116)*reach
        hip.y+=Math.min(.38,Math.max(-.104,(receive.y-.85)*.64))*reach
        fists[1].lerp(receive,reach)
        glove.rotation.z=-2.39*(1-ease(receive.y,.43,.91))*reach
        nod=(.98-receive.y)*.34*reach
      }
      if(returnThrow>0){
        // Pop up, transfer at the chest and toss back to the mound.
        const phase=clamp(returnThrow)
        const rise=ease(phase,0,.37)*(1-ease(phase,.67,1))
        const meet=ease(phase,0,.18),cock=ease(phase,.18,.39)
        const toss=ease(phase,.39,.55),finish=ease(phase,.55,.73)
        const settle=ease(phase,.73,1)
        hip.y+=.384*rise;hip.z+=.128*rise
        turn=(-.69*cock+.94*toss+.36*finish)*(1-settle)
        lean+=(-.19*cock+.27*toss+.14*finish)*(1-settle)
        const chest=point(0,.781+.38*rise,.375)
        fists[1].lerp(chest,meet*(1-settle))
        fists[0].lerp(chest,meet*(1-settle))
        const arm=point(-.46,1.316,-.105).lerp(point(...catcherRelease),toss)
          .lerp(point(.225,.84,.617),finish)
        fists[0].lerp(arm,cock*(1-settle))
        transfer=meet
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
      turn=-.313*motion+.107*slideT
      hipYaw=.231*motion
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const phase=side*wave*running
        const lift=running*clamp(side*Math.cos(stride))
        feet[i].set(side*(.202-.086*running+.078*down),.069+(.347/pace)*lift,.375*phase/pace-.12*lift-.11*down)
        feet[i].lerp(point(i?.067:-.186,.079,i?0:-.421),slideT)
        feet[i].lerp(point(side*.225,.125+.163*i,-.639),sprawl)
        roll[i]=.96*lift-.89*slideT+1.16*sprawl
        fists[i].set(side*.262,.974+.238*running-.169*phase/pace,.294-.33*phase/pace)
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
        fists[1].lerp(receive,reach)
        glove.rotation.z=-2.5*down-1.16*sprawl
        glove.rotation.y=-.22*reach
      }
      if(transfer){
        fists[0].lerp(point(.043,1.112,.371),transfer)
        fists[1].lerp(point(.124,1.116,.356),transfer)
      }
      if(throwing>0){
        // Hands separate, elbow leads, and the wrist crosses the lead hip.
        const coil=ease(throwing,0,.55),drive=ease(throwing,.53,1)
        const follow=ease(throwing,1,1.72),reset=ease(throwing,1.64,2.57)
        const effort=1-reset
        hip.z+=.12*drive*effort
        hip.y-=.092*effort*coil
        hipYaw+=(-.82*coil+1.32*ease(throwing,.41,.91))*effort
        turn+=(-1.04*coil+1.23*drive+.71*follow)*effort
        lean+=(-.19*coil+.21*drive+.49*follow)*effort
        tilt=-.221*drive*effort
        feet[1].z+=.438*ease(throwing,.16,.81)*effort
        feet[1].y+=.107*Math.sin(pi*ease(throwing,.13,.75))
        roll[0]+=.63*drive*effort
        feet[0].y+=.109*drive*effort
        const wrist=point(.043,1.112,.371).lerp(point(-.46,1.34,-.364),coil)
        const rise=ease(throwing,.48,.86)
        wrist.lerp(point(-.495,1.671,.008),rise)
        wrist.lerp(point(...throwRelease),ease(throwing,.749,1))
        wrist.lerp(point(.35,.851,.709),follow)
        fists[0].lerp(wrist,effort)
        const pocket=point(.124,1.116,.356).lerp(point(.04,1.225,.606),coil)
        fists[1].lerp(pocket.lerp(point(.38,.979,.258),drive),effort)
        poles[0].set(-1,-.3,.52)
      }
      if(tag){
        lean+=.523*tag
        hip.y-=.319*tag
        fists[1].lerp(point(.059,.244,.781),tag)
        glove.rotation.z=-2.44*tag
      }
    }
    hip.y+=height*.606*ease(hip.y,.22,.92)
    pelvis.position.copy(hip);pelvis.rotation.y=hipYaw
    trunk.position.copy(hip);trunk.rotation.set(lean,turn,tilt,'YXZ')
    head.rotation.set(-lean*.81+nod,Math.max(-1.42,Math.min(1.61,gaze-turn)),-tilt*.77,'YXZ')
    if(pitch&&!live){
      // Counter-rotate in world space to keep the eyes on the mitt as the
      // shoulders turn sideways and the trunk folds over the stride leg.
      const look=new T.Quaternion().setFromEuler(new T.Euler(nod,turn*.075,tilt*.19,'YXZ'))
      head.quaternion.copy(trunk.quaternion).invert().multiply(look)
    }
    if(tail){
      // Secondary motion follows the stride and the pitch or swing, with a
      // small phase lag at the tip. It stays deterministic during replays.
      const follow=hit?Math.sin(pi*clamp(swing)):pitch&&!live?Math.sin(pi*clamp((wind-.75)/.72)):0
      const bounce=jog*Math.sin(2*stride)
      tail.rotation.x=.1+.2*lean+.112*bounce+.39*follow+.37*dive
      tail.rotation.z=.13*motion-.2*tilt-.24*follow
      tip.rotation.x=.077+.08*jog*Math.sin(2*stride-.83)-.075*follow
      tip.rotation.z=.136*jog*Math.sin(stride-.78)-.18*follow
    }
    // Keep the glove within the arm span, including high catches and dives.
    if(!run&&!hit&&live){
      const shoulder=point(shoulderWidth,.401*torsoScale,0).applyQuaternion(trunk.quaternion).add(hip)
      fists[1].sub(shoulder).clampLength(0,.635).add(shoulder)
    }
    held.copy(fists[1]).lerp(fists[0],throwing>0?1:transfer)
    shadow.position.z=hip.z
    for(let i=0;i<2;i++)limbs[i](feet[i],fists[i],poles[i],knees[i],footYaw[i],roll[i])
  }
  return {root,pose,body,ballPosition,bat,stain:wear.stain,clean:wear.clean}
}

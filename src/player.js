import * as T from 'three'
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
    stitch((home?team.nickname:team.state).toUpperCase(),0,0,96,293,6)
    c.restore()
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
export function player(team,home,role,person,detail=true){
  const root=new T.Group(),body=new T.Group()
  root.add(body)
  const hit=role==='bat',pitch=role==='pitch',catcher=role==='catch',run=role==='run'
  // Use the persistent roster slot for appearance. Renaming a player or
  // changing their jersey number shouldn't change their face or build.
  const woman=person.model==='woman'
  const seed=Array.from(String(person.id??person.number)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
  const skin=['#b47048','#dd9d74','#925338','#793c2d','#c38155','#60382c'][person.skinTone??((seed>>>2)%6)]
  const hair=['#281a18','#493023','#241e21','#6c4330','#382624','#8d6037'][(seed>>>12)%6]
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
  const shirt=detail?new T.MeshStandardMaterial({map:jerseyMap(team,person,home,cloth,trim,ink),roughness:.96}):fabric
  const color=detail?'#ffffff':cloth
  // Both uniforms use the same UVs and skeleton. Fit the pattern to the
  // athlete without moving the pitching hand, strike zone or grip.
  const build=.017*(variant-.5)
  const shoulderWidth=(woman?.184:.205)+build
  shell(trunk,woman?[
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
  shell(pelvis,[[-.139,.055,.051,pants],[-.113,.155,.105,pants],[-.038,woman?.191:.186,.139,pants],
    [.014,woman?.174:.179,.135,pants],[.022,woman?.172:.178,.134,ink],[.058,woman?.167:.176,.134,ink],[.061,.164,.127,pants]])
  if(detail)shapes(pelvis,[['#b6b7bb',0,.037,.137,.034,.019,.007],[ink,0,.037,.141,.025,.013,.005]])
  const neck=woman?.068:.078
  shell(trunk,[[.482,.091,.093,trim],[.516,.104,.099,trim],[.529,.086,.084,ink],[.53,neck,neck,skin],[.63,neck*.96,neck*.96,skin]])
  const beard=!woman&&seed%3===1
  const jaw=(woman?.082:.093)+.005*(variant-.5)
  shell(head,woman?[
    [-.147,.026,.052,skin,.034],[-.136,.056,.079,skin,.028],[-.111,jaw,.105,skin,.017],
    [-.085,.091,.116,skin,.011],[-.05,.102,.126,skin,.008],[-.024,.109,.13,skin,.004],
    [.004,.105,.125,skin,.001],[.04,.108,.129,skin],[.111,.096,.113,skin],[.137,.065,.078,skin]
  ]:[[-.157,.036,.058,beard?hair:skin,.027],[-.141,.069,.087,beard?hair:skin,.025],
    [-.112,jaw,.111,beard?hair:skin,.013],[-.089,.097,.122,skin,.009],[-.047,.105,.128,skin,.006],
    [-.019,.11,.133,skin,.003],[.012,.108,.126,skin],[.048,.108,.131,skin],[.11,.095,.11,skin],[.137,.067,.076,skin]],detail?24:8)
  const faceParts=[[hair,0,.002,-.045,.116,.134,.111]]
  if(detail){
    faceParts.push([skin,0,-.037,.134,woman?.015:.019,.035,.021,-.35],[skin,0,-.055,.147,woman?.017:.021,.012,.016],
      ['#66362a',0,-.089,woman?.127:.132,.031,.0038,.004])
    for(const s of [-1,1]){
      faceParts.push([skin,s*.109,-.024,-.005,.021,.037,.025],
        [hair,s*.108,.012,.018,.008,woman?.031:.043,.026],
        ['#e6dbca',s*.046,-.009,.119,.018,.006,.008,0,s*.4],
        [ink,s*.045,-.009,.125,.008,.007,.005],
        [hair,s*.046,woman?.013:.007,.12,.029,woman?.004:.0055,.009,0,s*.43,s*.15],
        ['#fff6df',s*.044,-.007,.13,.0018,.0018,.0018])
    }
  }
  const helmet=hit||run||catcher
  let tail=null,tip=null
  if(woman){
    const braided=(seed>>>18)%2===0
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
  shapes(head,faceParts)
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
    const tex=canvasTex(192,128,c=>{
      c.fillStyle=home?trim:ink;c.font='italic 900 116px "Barlow Condensed",sans-serif'
      c.textAlign='center';c.fillText(team.id,96,99,148)
    })
    const m=mesh(head,new T.PlaneGeometry(.112,.069),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
    m.position.set(0,.104,.156);m.rotation.x=-.16;m.castShadow=false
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
    const leather='#8a4325',tan='#c48143',seam='#edb468'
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
    const wood=person.number%2?'#d09a58':'#673b26'
    const tape=[[0,0,0,wood],[.003,.027,.027,wood],[.021,.026,.026,wood],[.024,.016,.016,ink]]
    for(let j=0;j<15;j++)tape.push([.028+j*.012,.017,.017,j%2?ink:'#354055'])
    shell(bat,[...tape,[.209,.016,.016,trim],[.225,.016,.016,trim],[.229,.016,.016,wood],
      [.33,.017,.017,wood],[.52,.027,.027,wood],[.603,.032,.032,wood],[.61,.032,.032,ink],
      [.62,.032,.032,ink],[.623,.032,.032,wood],[.846,.034,.034,wood],[.856,.031,.031,wood],[.858,0,0,wood]])
  }
  function bone(rings,width=1){
    const m=shell(body,rings,detail?14:7),axis=point()
    m.scale.x=m.scale.z=width
    return (a,b)=>{
      m.position.copy(a)
      axis.subVectors(b,a)
      m.scale.y=axis.length()
      m.quaternion.setFromUnitVectors(up,axis.normalize())
    }
  }
  const limbs=[-1,1].map(s=>{
    const thigh=bone([[-.15,.029,.03,pants],[-.061,.096,.1,pants],[.19,.102,.109,pants],
      [.59,.093,.094,pants],[.88,.076,.081,pants],[1,.074,.078,pants],[1.116,.055,.058,pants],[1.17,0,0,pants]])
    const shin=bone([[-.1,.04,.04,pants],[-.03,.074,.076,pants],[.17,.082,.084,pants],[.21,.079,.08,pants],
      [.24,.084,.084,pants],[.31,.08,.081,pants],[.35,.073,.072,ink],[.4,.07,.071,ink],
      [.419,.07,.07,trim],[.48,.065,.069,trim],[.496,.065,.068,ink],[.547,.061,.063,ink],
      [.555,.061,.062,trim],[.582,.058,.061,trim],[.59,.058,.06,ink],[1.03,.046,.047,ink]])
    const sleeveWidth=(woman?.91:1)+build*2
    const upper=bone([[-.26,0,0,cloth],[-.22,.056,.06,cloth],[-.11,.083,.086,cloth],[.12,.089,.092,cloth],
      [.39,.083,.086,cloth],[.56,.077,.078,cloth],[.571,.077,.078,trim],[.62,.077,.078,trim],
      [.63,.077,.078,cloth],[.665,.075,.076,cloth],[.685,.067,.067,ink],[.98,.052,.054,ink],
      [1.1,.044,.043,ink],[1.155,0,0,ink]],sleeveWidth)
    const brace=hit&&s>0
    const fore=bone([[-.09,.032,.032,ink],[0,.053,.054,ink],[.21,.062,.061,ink],
      [.31,.058,.057,ink],[.324,.058,.057,brace?trim:skin],[.54,.049,.05,brace?ink:skin],
      [.73,.038,.039,brace?ink:skin],[.748,.043,.046,hit?trim:ink],[.84,.043,.045,hit?trim:ink],
      [.85,.038,.038,hit?white:skin],[1,.037,.037,hit?white:skin]],sleeveWidth)
    const shoe=group(body)
    const boot=[[ink,0,.003,.035,.066,.061,.133],[ink,0,-.014,.11,.066,.044,.097],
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
    const guards=catcher?shapes(body,[[ink,0,0,0,.104,.093,.093],[trim,0,0,.078,.071,.046,.02]]):null
    return (foot,fist,pole,kneePole,yaw=0,roll=0)=>{
      const hip=point(.092*s,-.032,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const knee=joint(hip,foot,.451,.443,kneePole)
      thigh(hip,knee);shin(knee,foot)
      if(guards)guards.position.copy(knee)
      shoe.position.copy(foot)
      shoe.rotation.set(roll,yaw,0,'YXZ')
      const shoulder=point(s*shoulderWidth,.401,0).applyQuaternion(trunk.quaternion).add(trunk.position)
      const elbow=joint(shoulder,fist,.32,.321,pole)
      upper(shoulder,elbow);fore(elbow,fist)
      hand.position.copy(fist)
      hand.quaternion.setFromUnitVectors(up,fist.clone().sub(elbow).normalize())
      if(s>0)glove.position.copy(fist)
    }
  })
  sphere.dispose()
  if(!detail)bindDistantPlayer(body,parts,fabric)
  const ball=pitch?mesh(root,new T.SphereGeometry(.038,12,9),new T.MeshStandardMaterial({color:'#fff9e2'})):null
  // Keep the arm in motion through release, then sweep across the lead hip.
  // The fourth knot is the ball's exact launch point in pitcher coordinates.
  const releasePath=pitch?new T.CatmullRomCurve3([
    point(-.571,1.482,-.211),point(-.56,1.68,-.045),point(-.473,1.759,.309),
    point(-.34,1.64,.83),point(-.052,1.28,1.216),point(.244,.858,1.198),
    point(.334,.704,1.068)
  ]):null
  const shadow=mesh(root,new T.CircleGeometry(1,22),new T.MeshBasicMaterial({color:0x130f13,transparent:true,opacity:.25,depthWrite:false}))
  shadow.rotation.x=-pi/2;shadow.scale.set(.39,.25,1);shadow.position.y=.024;shadow.castShadow=false

  let stride=0,prevTime,jog=0
  function pose(t,{wind=0,swing=-1,aim=[0,0],speed=0,reach=0,throwing=0,live=false,
    load=0,slide=0,bunt=false,dive=0}={}){
    const dt=prevTime==null?1/60:Math.min(.12,Math.max(0,t-prevTime))
    prevTime=t
    stride+=speed*3.15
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
      // The shoulders lead the barrel through the hitting plane, then the
      // hands unwind over the front shoulder. Contact occurs 176 ms in.
      const s=clamp(swing),cock=ease(load,.28,1)
      const step=ease(s,.06,.39),finish=ease(s,.48,1)
      const strike=ease(s,.08,.451)*(1-finish)
      const square=bunt?ease(s,0,.33):0
      const coil=cock*(1-step)*(1-square)
      const pull=ease(s,.03,.735)*(1-square)
      const weight=step*(1-square)
      hip.set(-.023-.057*coil+.129*weight,.926+breathe-.028*coil+.029*weight,-.021)
      hipYaw=-.18-.22*coil+1.27*ease(s,0,.54)*(1-square)+.65*square
      lean=.159+.049*coil-.078*finish-.061*strike*aim[1]
      tilt=-.037-.082*pull
      turn=-.45-.16*variant-.235*coil+2.02*pull+1.5*square
      gaze=1.33+.16*finish;nod=.067+.069*strike
      feet[0].set(-.31-.02*variant,.069+.052*weight,-.048)
      feet[1].set(.295+.026*variant-.062*coil+.114*weight,.069+.124*coil,.032)
      footYaw[0]+=.94*weight;footYaw[1]+=.59*weight
      roll[0]=.47*weight
      knees[0].x+=.87*weight;knees[1].x+=.53*weight
      const grip=point(-.242-.066*coil+.326*step+.249*finish,
        1.356+.039*variant+.045*coil+.093*finish+breathe*2,.328-.056*coil+.023*step-.32*finish)
      grip.y=mix(grip.y,1.116+.22*aim[1],strike)
      grip.z+=aim[0]*.124*strike
      // Match the depth and height of the crossing point, even on low pitches.
      const attack=Math.atan2(1.027+.432*aim[1]-grip.y,.857+.284*aim[0]-grip.z)
      const angle=-2.16+4.32*ease(s,.09,.812)+1.55*finish
      const raise=mix(.972+.133*variant-.37*finish+.042*Math.sin(4.3*t)*(1-cock),attack,strike)
      const dir=point(Math.sin(angle)*Math.cos(raise),Math.sin(raise),Math.cos(angle)*Math.cos(raise))
      if(square){
        grip.lerp(point(.237,1.07+aim[1]*.34,.24),square)
        dir.lerp(point(.05,-.025,.998),square).normalize()
      }
      bat.position.copy(grip);bat.quaternion.setFromUnitVectors(up,dir)
      fists[0].copy(grip).addScaledVector(dir,.155+square*.257)
      fists[1].copy(grip).addScaledVector(dir,.059)
      poles[0].set(-1,-.37-strike,-.55)
      poles[1].set(.13,-1,-.46)
    }else if(pitch&&!live){
      const w=wind
      const lift=ease(w,.09,.44)*(1-ease(w,.485,.816))
      const coil=ease(w,0,.43)*(1-ease(w,.64,1))
      const step=ease(w,.45,.86),drive=ease(w,.605,1.04)
      const reachBack=ease(w,.466,.79)*(1-ease(w,.81,1.012))
      const drop=ease(w,.432,.607)*(1-ease(w,.606,.81))
      const release=ease(w,.795,1)
      const follow=ease(w,1,1.29)
      const settle=ease(w,1.36,1.99)
      const keep=1-settle
      const kick=ease(w,.89,1.22)*(1-ease(w,1.22,1.69))
      hip.set(-.103*coil+.037*drive*keep,.983+.046*lift-.154*step*keep-.018*settle+breathe,.422*drive+.19*follow+.037*settle)
      lean=.091-.112*coil+.287*drive*keep+.547*follow*keep
      tilt=.103*coil+.124*drive*keep-.286*follow*keep
      hipYaw=-.31-.64*coil+.73*drive-.42*settle
      turn=-.18-1.006*coil+.767*release*keep+.47*follow*keep
      feet[0].set(-.149-.109*kick,.069+.44*kick+.106*drive*keep,.046*drive-.076*kick+.715*settle)
      feet[1].set(.135-.226*lift+.008*step,.069+.515*lift,.146*lift+.869*step)
      footYaw[0]=-.76*coil+.26*drive;footYaw[1]=.16-.81*lift
      roll[0]=.98*kick+.316*drive*keep;roll[1]=.42*lift
      knees[1].set(-.91*lift+.26,.6*lift,1)
      fists[0].set(-.083-.18*coil-.337*reachBack-.102*drop,
        1.319+.178*coil-.516*drop+.432*reachBack,.313-.106*coil-.546*reachBack-.1*drop)
      if(w>.735){
        const arm=w<1?clamp((w-.78)/.22)*.5:.5+.5*clamp((w-1)/.29)
        fists[0].lerp(releasePath.getPoint(arm),ease(w,.735,.805))
      }
      fists[0].lerp(point(-.245,.97,.886),settle)
      fists[1].set(.048-.16*coil+.172*reachBack,1.335+.188*coil,.352+.425*reachBack)
      fists[1].lerp(point(.352,1,.554),release)
      fists[1].lerp(point(.315,.885,.794),follow)
      const reset=ease(w,1.86,2.67)
      hip.lerp(point(0,.983+breathe,0),reset)
      hipYaw=mix(hipYaw,-.31,reset)
      feet[0].lerp(point(-.149,.069,0),ease(w,1.86,2.31))
      feet[1].lerp(point(.135,.069,0),ease(w,2.17,2.67))
      feet[0].y+=.105*Math.sin(pi*ease(w,1.86,2.31))
      feet[1].y+=.105*Math.sin(pi*ease(w,2.17,2.67))
      fists[0].lerp(point(-.083,1.319,.313),reset)
      fists[1].lerp(point(.048,1.335,.352),reset)
      ball.position.copy(fists[0])
      ball.position.z+=.037*(1-release)
      ball.visible=w>.42&&w<=1
      poles[0].set(-1,-.56+reachBack, -.82)
      poles[1].set(1,-1,-.8)
      glove.rotation.y=.83-.76*step
    }else if(catcher&&!live){
      hip.set(0,.469+breathe,-.18)
      lean=.288
      knees[0].set(-.89,.14,1);knees[1].set(.89,.14,1)
      feet[0].x=-.296;feet[1].x=.296
      footYaw[0]=-.57;footYaw[1]=.57
      fists[0].set(-.174,.48,.075)
      fists[1].set(.019,.793+breathe,.508)
    }else{
      const slideT=ease(slide,0,.9),sprawl=ease(dive)
      const down=reach*(1-sprawl)*(1-slideT)
      const running=jog*(1-slideT)*(1-sprawl)
      const follow=throwing?Math.sin((1-throwing)*pi):0
      hip.set(0,.925-.214*down+.056*Math.abs(motion)+breathe,0)
      hip.lerp(point(0,.145,-.891),slideT).lerp(point(0,.17,.19),sprawl)
      lean=(run?.087:.242)+.174*running+.561*down-.798*slideT+.263*follow
      lean=mix(lean,1.462,sprawl);nod=-.61*sprawl
      turn=-.313*motion+.107*slideT-.39*throwing+.735*follow
      hipYaw=.231*motion
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const phase=side*motion
        const lift=running*clamp(-side*Math.cos(stride))
        feet[i].set(side*(.202-.086*running+.023*down),.069+.364*lift,.428*phase-.107*lift)
        feet[i].lerp(point(i?.067:-.186,.079,i?0:-.421),slideT)
        feet[i].lerp(point(side*.225,.125+.163*i,-.639),sprawl)
        roll[i]=.96*lift-.89*slideT+1.16*sprawl
        fists[i].set(side*.262,.974+.186*running-.17*phase,.294-.414*phase)
        fists[i].lerp(point(.112*side,.181,.694),down)
        fists[i].lerp(point(side*.472,.242,-1),slideT)
        fists[i].lerp(point(side*.174,.194,i?1.377:1.11),sprawl)
        poles[i].set(side*.37,-.64,-1)
      }
      if(throwing>0){
        fists[0].lerp(point(-.382,1.658,.12),throwing)
        fists[0].lerp(point(.312,.869,.678),follow)
        fists[1].lerp(point(.247,1.187,.545),throwing)
      }
      glove.rotation.z=-2.36*down
    }
    pelvis.position.copy(hip);pelvis.rotation.y=hipYaw
    trunk.position.copy(hip);trunk.rotation.set(lean,turn,tilt,'YXZ')
    head.rotation.set(-lean*.81+nod,Math.max(-1.42,Math.min(1.61,gaze-turn)),-tilt*.77,'YXZ')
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
    shadow.position.z=hip.z
    for(let i=0;i<2;i++)limbs[i](feet[i],fists[i],poles[i],knees[i],footYaw[i],roll[i])
  }
  return {root,pose}
}

import * as T from 'three'
import {equipmentMaterial} from './equipment-surface.js'

const {sin,cos,PI}=Math
const vec=(...p)=>new T.Vector3(...p)
const mix=(x,y,u)=>x+(y-x)*u

// Model in the open glove's frame (+Z faces the ball). Each moving piece
// has one indexed draw including the laces, piping and leather panels.
function panel(parent,mesh,material,detail){
  const xyz=[],uv=[],colors=[],index=[],weights=[]
  function surface(rows,cols,color,at){
    const start=xyz.length/3
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const [x,y,z,shade=1,w=0]=at(j,2*PI*i/cols)
      xyz.push(x-parent.position.x,y-parent.position.y,z-parent.position.z)
      uv.push((x+.45*z)*3.8,(y+.32*z)*3.8)
      colors.push(color.r*shade,color.g*shade,color.b*shade)
      weights.push(w)
      if(j){
        const a=start+(j-1)*cols+i,b=start+(j-1)*cols+(i+1)%cols
        index.push(a,a+cols,b,b,a+cols,b+cols)
      }
    }
  }
  // Sweep elliptical sections along a centerline, parallel transporting
  // the width axis so the seam stays on one side around a curved tip.
  function strip(color,path,width,depth=width,n=detail?6:4){
    const points=path.map(p=>vec(...p.slice(0,3)))
    let right
    const profile=points.map((p,j)=>{
      const t=points[Math.min(j+1,path.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize()
      if(!right)right=t.clone().cross(Math.abs(t.z)>.95?vec(0,1,0):vec(0,0,1))
      right=right.clone().addScaledVector(t,-right.dot(t)).normalize()
      const up=right.clone().cross(t)
      return [p,right.clone().multiplyScalar(path[j][3]??width),up.multiplyScalar(path[j][4]??depth),path[j][5]]
    })
    const start=xyz.length/3
    surface(path.length,n,color,(j,a)=>{
      const [p,u,v,w]=profile[j]
      return [...p.clone().addScaledVector(u,cos(a)).addScaledVector(v,sin(a)).toArray(),1,w]
    })
    const last=start+n*(path.length-1)
    for(let i=1;i<n-1;i++)index.push(start,start+i,start+i+1,last,last+i+1,last+i)
  }
  function finish(name,dynamic=false){
    const g=new T.BufferGeometry()
    for(const [key,array,size] of [['position',xyz,3],['color',colors,3],['uv',uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,size))
    g.setIndex(index);g.computeVertexNormals()
    if(dynamic){
      for(const key of ['position','normal'])g.attributes[key].setUsage(T.DynamicDrawUsage)
      g.boundingSphere=new T.Sphere(vec(),.4)
    }
    mesh(parent,g,material).name=name
    return g
  }
  return {surface,strip,finish,weights}
}

export function createMitt({glove,mesh,detail=true,leather,seam,kind='infield'}){
  const catcher=kind==='catcher',first=kind==='first',deep=kind==='outfield'||first
  const hide=new T.Color(leather),laces=new T.Color(seam)
  const dark=hide.clone().multiplyScalar(.42)
  const edge=hide.clone().lerp(laces,.37).multiplyScalar(1.23)
  const stitching=laces.clone().lerp(new T.Color('#ffe1ae'),.43)
  const material=detail?equipmentMaterial('leather'):undefined
  function hinge(name,x,y,z){
    const part=new T.Group()
    part.name=name;part.position.set(x,y,z);glove.add(part)
    return part
  }
  const pocket=hinge('Pocket',0,0,0)
  const web=hinge('Finger hinge',.044,.025,.019)
  const thumb=hinge('Thumb hinge',-.077,-.018,.04)
  const base=panel(pocket,mesh,material,detail)
  const fingers=panel(web,mesh,material,detail)
  const heel=panel(thumb,mesh,material,detail)
  const W=catcher?.136:first?.126:.114
  const Y=catcher?.121:.109
  // From dished center via the raised heel to a convex back. The finger
  // stalls overlap the upper rim while the heel stays clear of the wrist.
  const palm=(a,r,z)=>[W*r*cos(a)*(1+.086*sin(a)),Y*r*sin(a)-.005,z]
  const inset=catcher?.016:deep?.012:.006
  const rings=[[.001,.038-inset,.47],[.31,.04-inset*.79,.61],[.62,.052-inset*.32,.85],[.83,.072,.94],
    [.946,.082,1],[1,.063,.9],[1,.015,.79],[.91,-.014,.66],[.66,-.043,.85],[.001,-.061,1]]
  base.surface(rings.length,detail?32:14,hide,(j,a)=>{
    const [r,z,shade]=rings[j]
    return [...palm(a,r,z-(z>0?.027*r*Math.max(0,sin(a)):0)),shade]
  })
  const arc=(n,a,b,point)=>Array.from({length:n+1},(_,j)=>point(mix(a,b,j/n)))
  base.strip(edge,arc(detail?24:11,PI*.96,PI*2.04,a=>palm(a,.938,.081)),.0058)
  if(detail){
    // Parallel running stitches and a darker break-in crease.
    for(let j=0;j<26;j++){
      const a=3.23+j*.111
      base.strip(stitching,[palm(a,.89,.079),palm(a+.067,.89,.079)],.00085)
    }
    base.strip(dark,arc(17,2.49,5.05,a=>palm(a,.56,.051-inset*.38)),.0013)
    for(let i=0;i<15;i++){
      const a=PI+.204*i
      base.strip(laces,[palm(a,.826,.073),palm(a+.032,.95,.089),palm(a+.075,1.025,.052),
        palm(a+.112,1.02,.014),palm(a+.152,.91,-.017)],.0037)
      base.strip(stitching,[palm(a,.75,.067),palm(a+.132,.75,.067)],.0013)
    }
  }
  // Rolled binding on the back of the hand and a stitched wrist tab.
  const strap=arc(8,-1,1,u=>[u*.083,-.066+.015*u*u,-.052+.031*u*u])
  base.strip(hide,strap,.025,.012,detail?12:6)
  for(const s of [-1,1])base.strip(laces,strap.map(([x,y,z])=>[x,y+s*.023,z-.004]),.003)
  base.strip(dark,[[-.035,-.066,-.063],[0,-.066,-.066],[.035,-.066,-.063]],.017,.004)
  if(detail)for(const x of [-.014,0,.014])
    base.strip(stitching,[[x-.006,-.075,-.07],[x+.006,-.057,-.07]],.002)
  if(detail){
    // Double line of embossed stitching on the pocket heel.
    for(const r of [.60,.64])base.strip(dark,arc(14,3.24,6.13,a=>palm(a,r,.053+(r-.60)*.07)),.0014)
    // A thin gilt maker stamp recessed in the heel.
    const gold=new T.Color('#d7a364')
    base.strip(gold,arc(18,0,PI*2,a=>[.024*cos(a),-.031+.011*sin(a),.0425-.002*sin(a)]),.0014)
    for(const x of [-.009,0,.009])
      base.strip(gold,[[x-.002,-.036,.0437],[x+.002,-.026,.0414]],.0013)
  }
  base.finish('Dished leather palm')

  // The first-base and catcher mitts use a continuous padded rail in
  // place of four separated finger channels.
  const tips=[],count=first||catcher?1:4
  const crown=catcher?.157:deep?.244:kind==='pitcher'?.211:.203
  for(let j=0;j<count;j++){
    const solid=count===1
    const x=solid?.049:-.011+.039*j
    const fan=solid?.012:(j-.83)*.012
    const len=crown-(solid?0:[0,.006,.024,.053][j])
    const width=solid?(catcher?.087:.093):.0285
    const raised=solid?.018:0
    const path=[[x*.77,-.046,-.017,width*.75,.019],[x*.91,.012,-.022,width,.034],
      [x,.063,-.006,width*1.05,.039],[x+fan*.35,len*.56,.021,width,.043+raised],
      [x+fan*.78,len*.79,.044,width*.96,.041+raised],[x+fan,len*.93,.066,width*.88,.032+raised],
      [x+fan,len,.088,width*.63,.019],[x+fan,len+.007,.095,.004,.004]]
    fingers.strip(hide,path,0,0,detail?12:7)
    if(detail)for(const s of [-1,1]){
      const piping=path.slice(0,-1).map(([a,b,z,w,d])=>[a+s*w*.68,b,z-d*.81])
      fingers.strip(edge,piping,.0032)
      fingers.strip(dark,piping.map(([a,b,z])=>[a+s*.004,b,z+.002]),.0017)
    }
    tips.push([x+fan,len,.09])
    if(!solid){
      for(const k of [-1,1]){
        const a=x+fan*.91
        fingers.strip(laces,[[a+k*.026,len-.029,.049],[a+k*.018,len-.039,.006],[a-k*.023,len-.032,.009]],.0034)
      }
    }
  }
  if(count===1){
    const rail=arc(detail?24:10,-.16,1.9,a=>[.036+.1*cos(a),.008+(crown-.008)*sin(a),.081])
    fingers.strip(hide,rail,catcher?.026:.019,.028,detail?12:6)
    fingers.strip(edge,rail.map(([x,y,z])=>[x,y,z+.026]),.004)
    if(detail)for(let i=1;i<rail.length-1;i+=2){
      const [x,y,z]=rail[i]
      fingers.strip(laces,[[x-.013,y-.016,z+.016],[x,y,z+.032],[x+.008,y+.018,z+.014]],.004)
    }
  }else for(let i=1;i<tips.length;i++){
    const [x,y]=tips[i-1],[u,v]=tips[i]
    fingers.strip(laces,[[x,y-.021,.099],[x+.011,y+.001,.108],[u-.01,v-.005,.109],[u,v-.024,.091]],.0045)
    if(detail)fingers.strip(laces,[[x-.005,y-.013,.094],[x+.01,y-.028,.105],[u-.006,v-.028,.102],[u+.004,v-.014,.094]],.0032)
  }
  fingers.finish('Rolled finger stalls')

  const top=catcher?.119:first?.164:.151
  const part=[[-.046,-.087,.017,.023,.025],[-.08,-.048,.032,.042,.044],
    [-.108,.002,.038,catcher?.055:.044,.051],[-.138,top*.49,.066,.038,.042],
    [-.144,top*.86,.09,.032,.031],[-.142,top,.112,.022,.018],[-.138,top+.007,.117,.005,.004]]
  heel.strip(hide,part,0,0,detail?14:8)
  for(const s of [-1,1])heel.strip(edge,part.slice(1,-1).map(([x,y,z,w,d])=>[x+s*.72*w,y,z-.71*d]),.004)
  if(detail)for(let i=0;i<3;i++){
    const y=top-.024-.019*i
    heel.strip(laces,[[-.123,y,.096],[-.148,y+.007,.13-i*.006],[-.179,y+.005,.105-i*.011],[-.166,y-.01,.066-i*.011]],.0036)
  }
  heel.finish('Thumb bolster')

  // Span the two moving hinges. Each vertex carries a thumb weight. Keep
  // the insert on the finger joint, then update its opposite end in that
  // joint's local coordinates. No per-frame reallocation or extra skeleton.
  const insert=panel(web,mesh,material,detail)
  const span=(u,v,offset=0)=>[mix(-.135,-.009,u),
    mix(.06,top,v)+u*(crown-top)*v,
    mix(.062,.098,v)+.009*(1-u)-.014*sin(PI*u)+offset,undefined,undefined,1-u]
  const across=(v,offset=0)=>arc(4,0,1,u=>span(u,v,offset))
  const up=u=>arc(4,0,1,v=>span(u,v))
  if(kind==='pitcher'||catcher){
    // Closed basket hides the pitcher's grip.
    for(let j=0;j<6;j++)insert.strip(j%2?hide:edge,across(.09+j*.16),.016,.009)
    for(const u of [.24,.52,.8])insert.strip(hide,arc(7,0,1,v=>span(u,v,.008*cos(6*PI*v))),.01,.007)
  }else if(kind==='outfield'){
    for(const u of [.25,.75])insert.strip(hide,up(u),.013,.008)
    insert.strip(hide,across(.47),.015,.01)
  }else{
    insert.strip(hide,up(.5),first?.021:.016,.009)
    if(detail)for(const u of [.405,.595])insert.strip(edge,arc(3,0,1,v=>span(u,v,.007)),.002)
    if(first)for(let j=0;j<6;j++)insert.strip(laces,across(.18+j*.12,.006),.003)
  }
  for(const v of [.085,.92]){
    insert.strip(hide,across(v),.015,.013)
    insert.strip(edge,across(v,.012),.0036)
    if(detail)for(const u of [.1,.23,.77,.9])
      insert.strip(laces,[span(u-.04,v-.09,.012),span(u,v,.017),span(u+.04,v+.086,.012)],.0033)
  }
  insert.strip(laces,across(1,.009),.005)
  const bridge=insert.finish('Laced web',true)
  const {position,normal}=bridge.attributes
  const source=position.array.slice(),normals=normal.array.slice()
  const origin=new T.Matrix4().makeTranslation(web.position.x-thumb.position.x,web.position.y-thumb.position.y,web.position.z-thumb.position.z)
  const delta=new T.Matrix4(),rotation=new T.Quaternion(),tmp=vec()
  let updated=false
  function flex(){
    if(!updated&&web.quaternion.w===1&&thumb.quaternion.w===1)return
    updated=web.quaternion.w!==1||thumb.quaternion.w!==1
    web.updateMatrix();thumb.updateMatrix()
    delta.copy(web.matrix).invert().multiply(thumb.matrix).multiply(origin)
    rotation.setFromRotationMatrix(delta)
    for(let i=0;i<insert.weights.length;i++){
      const k=i*3,w=insert.weights[i]
      if(!w)continue
      tmp.fromArray(source,k).applyMatrix4(delta)
      position.setXYZ(i,mix(source[k],tmp.x,w),mix(source[k+1],tmp.y,w),mix(source[k+2],tmp.z,w))
      tmp.fromArray(normals,k).applyQuaternion(rotation)
      normal.setXYZ(i,mix(normals[k],tmp.x,w),mix(normals[k+1],tmp.y,w),mix(normals[k+2],tmp.z,w))
    }
    position.needsUpdate=normal.needsUpdate=true
  }
  return {thumb,web,pocket,flex}
}

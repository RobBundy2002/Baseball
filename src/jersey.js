import * as T from 'three'
import kit from './data/jersey.json' with {type:'json'}

// Blender's evaluated control cage, in metres in the trunk's local frame.
// UV cuts duplicate a few points. Keep their original smooth normals.
const {lerp,smoothstep}=T.MathUtils
const layouts=new Map()
function pattern(woman){
  if(layouts.has(woman))return layouts.get(woman)
  const v=kit.vertices,n=v.length/14
  const xyz=new Float32Array(n*3),normals=xyz.slice(),rgb=xyz.slice()
  const uv=new Float32Array(n*2),ids=new Uint16Array(n*4),weights=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    const k=i*14
    const x=v[k]*.0001,y=v[k+1]*.0001,z=v[k+2]*.0001
    const fit=smoothstep(y,.07,.27)*(1-smoothstep(y,.46,.514))
    const waist=Math.exp(-(((y-.153)/.097)**2))
    const chest=Math.exp(-(((y-.352)/.082)**2))
    const width=(woman?1-.076*fit:1+.014*fit)-.062*waist*smoothstep(y,.056,.109)
    const cut=woman?Math.exp(-(((y-.324)/.076)**2+(x/.138)**2))*smoothstep(z,.03,.10):0
    const sleeve=(v[k+10]+v[k+11]+v[k+12]+v[k+13])*.001
    const stretch=1-(woman?.16:.098)*sleeve-(woman?.073:.039)*fit+.033*chest
    xyz.set([x*width,y,z*(stretch-.071*waist*smoothstep(y,.059,.111))+.019*cut-.005*waist],3*i)
    normals.set([v[k+3]*.0001,v[k+4]*.0001,v[k+5]*.0001],3*i)
    uv.set([v[k+6]*.0001,v[k+7]*.0001],2*i)
    let slot=i*4,sum=0
    for(let j=0;j<6;j++)sum+=v[k+8+j]
    for(let j=0;j<6;j++)if(v[k+8+j]>0){
      ids[slot]=j
      weights[slot++]=v[k+8+j]/sum
    }
    const pit=Math.exp(-(((Math.abs(x)-.186)/.055)**2+((y-.29)/.087)**2))
    const tuck=Math.exp(-(((y-.06)/.037)**2))
    // Tension folds radiate away from the side seams and break at
    // the belt. Keep the team lettering clear across the upper chest.
    const torso=(1-sleeve)*smoothstep(y,.067,.1)*(1-smoothstep(y,.285,.372))
    const seam=smoothstep(Math.abs(x),.052,.156)
    const fold=torso*(.0039*Math.sin(13*Math.atan2(z,x)+y*18)*Math.exp(-(((y-.105)/.067)**2))+
      .0032*seam*Math.sin(91*y+14*z+2*Math.sin(25*y))+.0017*Math.sin(49*y+28*x+21*z)+.00125*seam*Math.cos(111*y-29*z+7*x))
    xyz[3*i]+=fold*x/.155
    xyz[3*i+2]+=fold*z/.116
    const shade=.985-.32*pit-.21*tuck-.12*Math.max(0,-normals[3*i+1])+fold*22
    rgb.fill(shade,3*i,3*i+3)
  }
  const layout={xyz,normals,uv,ids,weights,rgb,index:Uint16Array.from(kit.indices)}
  layouts.set(woman,layout)
  return layout
}

export function riggedJersey({trunk,pelvis,shirt,wear,cloth,woman,shoulderWidth,fit}){
  const {xyz,normals,uv,ids,weights,rgb,index}=pattern(woman)
  const geo=new T.BufferGeometry()
  const pos=xyz.slice(),pivot=shoulderWidth/trunk.scale.x
  const inhale=new Float32Array(pos.length),pull=inhale.slice()
  const gather=[inhale.slice(),inhale.slice()]
  // Keep the sleeve opening centered on each individual upper arm.
  for(let i=0;i<pos.length;i+=3){
    const k=i/3*4
    let blend=0
    for(let j=k;j<k+4;j++)if(ids[j]>=2)blend+=weights[j]
    const x=pos[i],center=.188*(woman?.936:1.017)
    pos[i]+=Math.sign(x)*blend*(pivot-center)
    const y=pos[i+1],z=pos[i+2]
    if(fit){
      // Keep sleeve pivots, neckline and belt attachment in bind space.
      const ease=(1-blend)*smoothstep(y,.063,.147)*(1-smoothstep(y,.39,.49))
      const t=smoothstep(y,.195,.345)
      pos[i]*=1+ease*lerp(fit[1][0],fit[0][0],t)
      pos[i+2]*=1+ease*lerp(fit[1][1],fit[0][1],t)
    }
    // At the sternum a breath lifts the fabric. The lower diagonal
    // folds reverse direction as the shoulders rotate past the belt.
    const free=smoothstep(y,.064,.122)*(1-blend)
    const ribs=Math.exp(-(((y-.308)/.102)**2))*free
    inhale[i]=.018*x*ribs
    inhale[i+1]=.003*ribs
    inhale[i+2]=.039*z*ribs
    const tuck=Math.exp(-(((y-.15)/.074)**2))*free
    const drape=.0048*tuck*Math.sin(y*78+5*x+2*z)
    pull[i]=drape*Math.abs(x)/.15
    pull[i+1]=.026*x*tuck
    pull[i+2]=drape*z*x/.017
    if(blend>0){
      // Trim the sleeve radius across the upper arm without shortening it.
      const s=Math.sign(x)
      const across=.8*(s*pos[i]-pivot)+.6*(pos[i+1]-.401)
      const ease=across*blend*(woman?.146:.095)
      pos[i]-=s*.8*ease
      pos[i+1]-=.6*ease
      // Bunch fabric where the upper arm draws into the chest. Fade
      // across both sides of the raglan seam and leave the cuff fixed.
      const along=.6*(s*pos[i]-pivot)-.8*(y-.401)
      const shoulder=Math.exp(-(((along-.065)/.066)**2))
      const underarm=1-smoothstep(across,-.057,.066)
      const front=smoothstep(z,-.071,.044)
      const amount=blend*shoulder*(.2+.8*underarm)
      const wrinkle=amount*(.002+.005*Math.sin(108*along+z*36+across*9))
      const target=gather[s<0?0:1]
      target[i]=s*(wrinkle*.52-.007*amount*front)
      target[i+1]=.009*amount*front+wrinkle
      target[i+2]=.007*amount+wrinkle*z/.063
    }
  }
  const attr=(name,array,size)=>geo.setAttribute(name,new T.BufferAttribute(array,size))
  attr('position',pos,3)
  attr('normal',normals,3)
  attr('uv',uv,2)
  attr('color',rgb.slice(),3)
  // Interpolate rotations along the waist rather than pulling opposite
  // sides of the cloth through each other on a full follow-through.
  const joints=ids.slice(),influences=weights.slice()
  const spine=[0,6,7,8,1]
  for(let i=0;i<ids.length;i+=4){
    if(ids[i]!==0||ids[i+1]!==1||weights[i+1]===0)continue
    const total=weights[i]+weights[i+1]
    // The lettering sits on one back panel held by the shoulder yoke.
    // Transfer twist below it, towards the tucked portion of the shirt.
    const y=pos[i/4*3+1],z=pos[i/4*3+2]
    const back=smoothstep(-z,.01,.095)
    const anchor=lerp(weights[i+1]/total,1-smoothstep(y,.068,.212),back)
    const step=Math.min(3.999999,4*anchor),j=Math.floor(step)
    joints[i]=spine[j];joints[i+1]=spine[j+1]
    influences[i]=total*(1-step+j)
    influences[i+1]=total*(step-j)
  }
  attr('skinIndex',joints,4)
  attr('skinWeight',influences,4)
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[inhale,pull,...gather].map(a=>new T.BufferAttribute(a,3))
  const mesh=new T.SkinnedMesh(geo,shirt)
  mesh.name='Tailored jersey'
  mesh.frustumCulled=false
  mesh.castShadow=true
  trunk.add(mesh)
  wear.add(geo,'chest',1,cloth)
  const bones=[...kit.bones,'Ribs','Abdomen','Lumbar'].map(name=>{
    const b=new T.Bone()
    b.name=name
    mesh.add(b)
    return b
  })
  const inverses=bones.map((_,i)=>i<2||i>=6?new T.Matrix4():
    new T.Matrix4().makeTranslation(i<4?pivot:-pivot,-.401,0))
  const skeleton=new T.Skeleton(bones,inverses)
  mesh.bind(skeleton,new T.Matrix4())
  const relative=new T.Matrix4(),inverse=new T.Quaternion()
  const angle=new T.Quaternion(),stretch=new T.Vector3(),delta=new T.Vector3()
  bones[1].matrixAutoUpdate=false
  function torso(){
    relative.copy(trunk.matrix).invert()
    bones[1].matrix.multiplyMatrices(relative,pelvis.matrix)
    bones[1].matrixWorldNeedsUpdate=true
    bones[1].matrix.decompose(delta,angle,stretch)
    for(let i=6;i<=8;i++){
      const f=(i-5)*.25
      bones[i].quaternion.identity().slerp(angle,f)
      bones[i].position.copy(delta).multiplyScalar(f)
      bones[i].scale.setScalar(1).lerp(stretch,f)
    }
    inverse.copy(trunk.quaternion).invert()
  }
  const axis=new T.Vector3(),rest=new T.Vector3(),swing=new T.Quaternion()
  const origin=new T.Vector3()
  function arm(side,shoulder,elbow){
    const j=side<0?2:4
    const cap=bones[j],sleeve=bones[j+1]
    axis.subVectors(elbow,shoulder).applyQuaternion(inverse).divide(trunk.scale)
    const length=axis.length()
    axis.normalize()
    rest.set(.6*side,-.8,0)
    swing.setFromUnitVectors(rest,axis)
    origin.subVectors(shoulder,trunk.position).applyQuaternion(inverse).divide(trunk.scale)
    sleeve.position.copy(origin).addScaledVector(axis,.51*(length-.32))
    sleeve.quaternion.copy(swing)
    const lift=smoothstep(axis.y,-.75,.62)
    const reach=smoothstep(axis.z,-.03,.82)
    mesh.morphTargetInfluences[side<0?2:3]=.39*lift+.61*reach
    cap.position.set(side*pivot,.401+.011*smoothstep(axis.y,-.24,.92),0).lerp(origin,.64)
    cap.quaternion.identity().slerp(swing,.47)
  }
  function tension(breath,twist){
    mesh.morphTargetInfluences[0]=breath
    mesh.morphTargetInfluences[1]=Math.sin(twist)
  }
  return {mesh,torso,arm,tension}
}

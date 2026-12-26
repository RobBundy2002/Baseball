import {riggedJersey} from './jersey.js'
import {anatomy,backPanel} from './athlete-rig.js'
import {trimBatch} from './athlete-gear.js'
import * as T from 'three'
import {equipmentMaterial} from './equipment-surface.js'
import {canvasTex} from './ground.js'
import {uniformArt} from './uniform-art.js'

const {PI,sin,cos,abs,exp,pow}=Math
const V=T.Vector3
const {lerp,smoothstep}=T.MathUtils
const bell=(x,w)=>exp(-((x/w)**2))
const down=new V(0,-1,0)

// Vertices are shared between rows so the light rolls smoothly over the
// shoulders and elbows. The extra column is only for the UV wrap.
function surface(rows,sides,sample,reverse=false){
  const pos=[],uv=[],rgb=[],indices=[],c=new T.Color()
  for(let j=0;j<rows;j++)for(let i=0;i<=sides;i++){
    const u=i/sides,a=(u-.25)*2*PI
    const [x,y,z,color,shade=1,v=j/(rows-1)]=sample(j,a,sin(a),cos(a))
    pos.push(x,y,z);uv.push(u,v)
    c.set(color).multiplyScalar(shade)
    rgb.push(c.r,c.g,c.b)
    if(i&&j){
      const n=j*(sides+1)+i
      if(reverse)indices.push(n-sides-2,n-1,n-sides-1,n-1,n,n-sides-1)
      else indices.push(n-sides-2,n-sides-1,n-1,n-1,n-sides-1,n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  normals(g,sides)
  return g
}

function normals(g,sides){
  g.computeVertexNormals()
  const n=g.attributes.normal,v=new V(),w=new V()
  for(let i=0;i<n.count;i+=sides+1){
    v.fromBufferAttribute(n,i).add(w.fromBufferAttribute(n,i+sides)).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
    n.setXYZ(i+sides,v.x,v.y,v.z)
  }
}

function section(table,t){
  let j=1
  while(j<table.length-1&&t>table[j][0])j++
  const a=table[j-1],b=table[j],f=(t-a[0])/(b[0]-a[0])
  return a.slice(1).map((n,k)=>lerp(n,b[k+1],f))
}

export function fittedTorso({trunk,pelvis,head,mesh,wear,shirt,cloth,trim,ink,skin,pants,woman,detail=true,shoulderWidth,fit}){
  const rig=detail&&shirt?.map&&shoulderWidth?riggedJersey({trunk,pelvis,shirt,wear,cloth,woman,shoulderWidth,fit}):null
  const width=woman?.955:1.055,measure=anatomy(woman)
  const outline=[
    [.03,.158,.124,0],[.066,.166,.131,0],[.091,.174,.133,.001],
    [.127,.162,.118,.002],[.19,.145,.102,.001],[.245,.149,.107,.003],
    [.30,.161,.123,.006],[.345,.169,.128,.008],[.397,.181,.116,.007],
    [.443,.185,.102,.002],[.461,.171,.095,0],[.475,.151,.091,-.002],
    [.489,.128,.088,-.006],[.509,.085,.078,-.008],[.517,.073,.069,-.008]
  ]
  const neckline=c=>.51-.059*pow(Math.max(0,c),4)
  const rows=detail?70:14,sides=detail?96:12,neckSides=detail?48:8
  const jersey=rig?null:surface(rows,sides,(j,a,s,c)=>{
    const t=j/(rows-1),y=.03+t*.482-(.512-neckline(c))*pow(t,9),[w,d,offset]=section(outline,y)
    const underarm=bell(y-.364,.099)*pow(abs(s),5)
    const tuck=bell(y-.105,.064)
    const diagonal=y+.054*s+.012*sin(a*4+y*14)
    const tension=bell(diagonal-.182,.102)
    const fold=.0039*tuck*sin(142*y+3*sin(5*a)+sin(a*9))
      +.0025*tension*sin(89*diagonal+1.1*sin(5*a))
      +.0042*underarm*sin(109*y+5*c)
      +.0015*sin(13*a+3*y)*bell(y-.26,.15)
    // Fit the garment to the sampled rib cage. The sleeve cap covers
    // the armhole, where a horizontal measurement can enter the arm.
    const radius=Math.hypot(w*s,d*c)
    const angle=Math.atan2(w*s,d*c)
    const row=(y-.03)/.48
    const skinRadius=measure('torso',row,angle)
    const slack=.013+.009*abs(s)-.004*bell(y-.125,.05)
    const fit=smoothstep(y,.065,.14)*(1-smoothstep(y,.39,.45))
    const armhole=pow(abs(s),7)*smoothstep(y,.286,.34)
    const delta=T.MathUtils.clamp(skinRadius+slack-radius,-.025,.019)
    const strain=delta*fit*(.79-.72*armhole)
    const sweep=.006*bell(y-.38,.073)*sin(a*2)
    const placket=bell(a,.067)*.002
    const shade=.98-.26*underarm-.12*tuck+fold*16-.21*bell(y-.514,.026)
      -.094*bell(y-.271,.034)*Math.max(0,c)
    return [(w*lerp(1,width,smoothstep(y,.065,.26))+fold)*s+strain*sin(angle),
      y+fold*.35+sweep,(d+fold)*c+offset+strain*cos(angle)+placket,detail?'#ffffff':cloth,shade,(y-.03)/.482]
  })
  const uniform=rig?.mesh??mesh(trunk,jersey,shirt)
  uniform.name='Tailored jersey'
  if(!rig)wear.add(jersey,'chest',1,detail?cloth:null)

  // A fitted undershirt, bound edge and overlapping jersey meet at the
  // collarbone. Both the V and its piping follow the curved chest panel.
  const binding=[
    [0,ink,.48],[.095,ink,.85],[.135,ink,.91],[.16,ink,.68],
    [.73,ink,.45],[.75,cloth,.67],[.78,cloth,.85],[.81,trim,.84],[.89,trim,.92],
    [.908,cloth,.91],[.99,cloth,.91],[1,cloth,.7]
  ]
  // Ribbed crew neck under the opening of the button jersey.
  const collar=rig?surface(6,64,(i,a,s,c)=>{
    const [h,w,d,k]=[[.433,.092,.063,.54],[.488,.079,.060,.77],[.516,.069,.062,.82],
      [.52,.067,.061,.97],[.521,.064,.059,.94],[.518,.05,.048,.63]][i]
    return [w*width*s,h-.014*Math.max(c,0)**2,(d+.013)*c-.004,ink,k]
  }):surface(binding.length,sides,(j,a,s,c)=>{
    const [t,color,shade]=binding[j]
    const edgeY=neckline(c),[w,d,z]=section(outline,edgeY)
    const y=lerp(.521-.021*c,edgeY,t)
    const lift=bell(t-.88,.106)*.003*(1-smoothstep(t,.93,1))
    const x=lerp(.064,w,t)+lift
    const front=lerp(.059*c-.006,d*c+z,t)+lift*c+.006*sin(PI*t)*Math.max(0,c)
    if(t===1){
      const k=(rows-1)*(sides+1)+Math.round((a/(2*PI)+.25)*sides)
      const rim=jersey.attributes.position
      return [rim.getX(k),rim.getY(k),rim.getZ(k),color,shade]
    }
    return [s*x*width,y+lift,front,color,shade]
  },true)
  mesh(trunk,collar).name='Bound neckline'

  // Blend the base of the neck into the trapezius. At the jaw the rings
  // follow the head, including its independent rotation during a delivery.
  const neckRings=[
    [.493,.085,.071,-.009],[.509,.068,.061,-.009],[.519,.058,.054,-.007],
    [.529,.052,.048,-.006],[.541,.047,.046,-.004],[.553,.045,.046,-.003],
    [.568,.044,.048,-.002],[.586,.049,.053,-.002],[.601,.052,.057,-.002],
    [.617,.055,.062,0],[.639,.055,.064,0],[.654,.051,.062,0]
  ]
  const neck=surface(neckRings.length,neckSides,(i,a,s,c)=>{
    const [y,w,d,z]=neckRings[i]
    const muscle=bell(abs(s)-(.29+(y-.528)*5.7),.16)*Math.max(c,0)*bell(y-.564,.049)
    const v=smoothstep(y,.523,.575)
    const shade=(.82+.056*bell(y-.533,.011)-.32*v+.135*muscle-.1*bell(y-.512,.009))*(.76+.24*c)
    // Blend out of the measured throat before the cross sections
    // encounter the underside of the jaw.
    const r=measure('neck',(y-.515)/.117,a)
    const contour=T.MathUtils.clamp(r-.048*width,-.008,.011)
    const contourWeight=smoothstep(y,.509,.527)*(1-smoothstep(y,.56,.598))
    const radius=contour*contourWeight*.72
    const tendon=bell(abs(s)-.56,.13)*bell(y-.548,.029)*Math.max(0,c)
    const fullness=1+(woman?.19:.28)*smoothstep(y,.515,.546)*(1-smoothstep(y,.593,.642))
    return [s*((w+.003*muscle)*width+radius)*fullness,y,
      z+c*(d+radius+.0025*muscle+.002*tendon)*lerp(1,fullness,.48),skin,shade+.065*tendon-.052*bell(abs(s)-.75,.15)*bell(y-.533,.026)]
  })
  const neckMesh=mesh(trunk,neck)
  neckMesh.name='Neck'
  const position=neck.attributes.position,rest=position.clone(),v=new V(),p=new V()
  position.setUsage(T.DynamicDrawUsage)
  head.position.y=.662
  head.position.z=.016
  // The shirt is tucked into the belt. Transfer the low rows to pelvis
  // space even when the follow-through folds the chest forward.
  const clothPos=jersey?.attributes.position,pattern=clothPos?.clone()
  const toTrunk=new T.Matrix4()
  clothPos?.setUsage(T.DynamicDrawUsage)
  const drape=()=>{
    toTrunk.copy(trunk.matrix).invert().multiply(pelvis.matrix)
    for(let i=0;i<clothPos.count;i++){
      v.fromBufferAttribute(pattern,i)
      if(v.y>=.255)break
      const anchored=1-smoothstep(v.y,.061,.255)
      p.copy(v).applyMatrix4(toTrunk)
      v.lerp(p,anchored)
      clothPos.setXYZ(i,v.x,v.y,v.z)
    }
    clothPos.needsUpdate=true
    normals(jersey,sides)
  }
  const update=()=>{
    pelvis.updateMatrix()
    trunk.updateMatrix()
    if(rig)rig.torso()
    else drape()
    if(!neckMesh.visible)return
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(rest,i)
      const f=smoothstep(v.y,.531,.65)
      p.copy(v).sub(head.position).applyQuaternion(head.quaternion).add(head.position)
      v.lerp(p,f)
      position.setXYZ(i,v.x,v.y,v.z)
    }
    position.needsUpdate=true
    normals(neck,neckSides)
  }

  // Belt sits over the trouser waistband, with a rectangular buckle,
  // keeper loops and a tucked hem. The legs share the waist contour.
  const belt=surface(8,detail?64:12,(j,a,s,c)=>{
    const [y,w,d,col,k]=[
      [.008,.179,.137,pants,.9],[.022,.177,.134,pants,.86],
      [.024,.178,.136,ink,.61],[.027,.178,.136,ink,.92],
      [.051,.175,.134,ink,.93],[.055,.174,.133,ink,.7],
      [.056,.17,.131,pants,.92],[.064,.167,.13,pants,.9]
    ][j]
    return [s*w,y,c*d,col,k]
  })
  mesh(pelvis,belt)
  wear.add(belt,'hip')
  if(!detail)return {uniform,updateNeck:update}
  const buckles=[]
  for(const a of [-2.42,-1.26,-.49,.49,1.26,2.42]){
    buckles.push([pants,.178*sin(a),.04,.136*cos(a),.014,.049,.006,a])
  }
  for(const side of [-1,1]){
    buckles.push(['#b4b9bf',.024*side,.04,.139,.004,.03,.005,0],
      ['#c2c5c9',0,.04+.014*side,.139,.05,.004,.005,0])
  }
  buckles.push(['#989da3',0,.04,.141,.026,.003,.005,0])
  const hardware=trimBatch(pelvis,mesh)
  for(const [color,x,y,z,w,h,d,a] of buckles){
    const g=new T.BoxGeometry(w,h,d)
    g.rotateY(a);g.translate(x,y,z)
    hardware.add(g,color)
  }
  hardware.finish()
  return {uniform,updateNeck:update,rig}
}

// Each row uses the same longitudinal parameter as the two-bone IK solve.
// Interpolate the cross-section frames through the bend, keeping one
// continuous fabric surface from the shoulder to the wrist or hip to ankle.
function articulate(m,rows,sides,side,pelvis,trunk,seatDepth=0,woman=false){
  const g=m.geometry,pos=g.attributes.position,rest=pos.clone()
  const upper=new V(),lower=new V(),center=new V(),v=new V(),waist=new V(),bend=new V()
  const hipAxis=new V()
  const q1=new T.Quaternion(),q2=new T.Quaternion(),rot=new T.Quaternion()
  const panels=pelvis&&rows.map(([t])=>{
    const rise=smoothstep(t,-.14,.16)
    // Retain the original garment's depth profile, translated to the
    // in-game belt plane. The individual allowance fades into the thigh.
    const depth=backPanel(woman,t)-backPanel(woman,0)
    const fit=smoothstep(t,-.105,.165)*(1-smoothstep(t,.165,.448))
    return {rise,depth,fit}
  })
  const across=new V(),tangent=new V(),shared=new V()
  const weights=rows.map(([t])=>smoothstep(t,.79,1.21))
  pos.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false
  return (start,joint,end)=>{
    upper.subVectors(joint,start).normalize()
    lower.subVectors(end,joint).normalize()
    // Round off the hinge with a quadratic arc tangent to both bones.
    // Interior fibres compress while the outside of the joint stays full.
    bend.addVectors(start,end).addScaledVector(joint,-2)
    // Start from the pelvis frame. A world-aligned leg twists the inseam
    // through the back pocket when the pitcher turns toward second base.
    if(pelvis){
      hipAxis.copy(down).applyQuaternion(pelvis.quaternion)
      q1.setFromUnitVectors(hipAxis,upper).multiply(pelvis.quaternion)
    }else q1.setFromUnitVectors(down,upper)
    q2.setFromUnitVectors(upper,lower).multiply(q1)
    for(let j=0;j<rows.length;j++){
      const t=rows[j][0],flex=weights[j]
      rot.slerpQuaternions(q1,q2,flex)
      if(t<1)center.lerpVectors(start,joint,t)
      else center.lerpVectors(joint,end,t-1)
      const span=pelvis?.14:.19
      if(abs(1-t)<span)center.addScaledVector(bend,(span-abs(1-t))**2/(4*span))
      const join=pelvis?1-smoothstep(t,-.045,.52):0
      const shoulder=trunk?1-smoothstep(t,-.13,.21):0
      if(shoulder){
        // Blend the sleeve frame before transforming the ring. Blending
        // opposing vertices directly can flatten a raised sleeve.
        rot.slerp(trunk.quaternion,shoulder)
        const tuck=1-smoothstep(t,-.25,-.03)
        waist.set(-side*.043*tuck,-t*.307,0).applyQuaternion(trunk.quaternion).add(start)
        center.lerp(waist,shoulder)
      }
      for(let i=0;i<=sides;i++){
        const k=j*(sides+1)+i
        v.fromBufferAttribute(rest,k)
        if(shoulder)v.y-=.16*side*v.x*shoulder
        v.applyQuaternion(rot).add(center)
        if(join){
          const a=(i/sides-.25)*2*PI,s=sin(a),c=cos(a)
          const {rise,depth,fit}=panels[j]
          const inner=Math.max(0,-s*side)
          // Evaluate one continuous back contour in pelvis space. Using
          // even powers of the lateral coordinate gives the two UV panels
          // the same position and horizontal tangent at the center line.
          const rear=Math.max(0,-c)
          const outer=Math.max(0,s*side)
          const arc=rear*(1+.18*outer*outer*rise)
          const seat=.69*seatDepth*fit*arc
          const curve=arc*(.46*depth*smoothstep(t,-.14,.06)+.008*rise)
          // The belt is narrower than the greater trochanters. Spread the
          // outer panels below the belt and carry the side seam with them.
          const flare=rise*(1-smoothstep(t,.19,.46))
          waist.set(side*outer*(.176+(woman?.021:.016)*flare),
            -.032-t*.42-inner*.027*rise,c*(.134-.006*rise)-.005*rise-seat-curve)
          waist.multiply(pelvis.scale).applyQuaternion(pelvis.quaternion).add(pelvis.position)
          // Keep the yoke and both welt pockets bound to the pelvis.
          // Rotation enters at the hip crease first, then rolls underneath.
          const seam=smoothstep(inner,0,.48)
          const support=smoothstep(rear,0,.88)
          const anchored=1-smoothstep(t,.16,.52)
          const panel=lerp(1-smoothstep(t,-.056,.43),anchored,support)
          const split=1-smoothstep(t,.20,.345)
          const back=lerp(panel,1,support*split*(1-smoothstep(outer,.08,.72)))
          v.lerp(waist,lerp(back,1-smoothstep(t,.19,.505),seam))
        }
        pos.setXYZ(k,v.x,v.y,v.z)
      }
    }
    pos.needsUpdate=true
    normals(g,sides)
    if(pelvis){
      // The inner leg triangles are folded inside the garment above the
      // crotch. Don't allow their normals to leave a crease on the outside.
      across.set(1,0,0).applyQuaternion(pelvis.quaternion)
      const normal=g.attributes.normal
      for(let j=0;j<rows.length&&rows[j][0]<.32;j++){
        const k=j*(sides+1)+3*sides/4
        tangent.fromBufferAttribute(pos,k+sides+1)
        shared.fromBufferAttribute(pos,j?k-sides-1:k)
        tangent.sub(shared)
        shared.crossVectors(across,tangent).normalize()
        const weight=1-smoothstep(rows[j][0],.21,.32)
        v.fromBufferAttribute(normal,k).lerp(shared,weight).normalize()
        normal.setXYZ(k,v.x,v.y,v.z)
      }
    }
  }
}

export function fittedLimbs({body,pelvis,trunk,mesh,wear,team,mirrored,side,woman,frame,trousers,
  cloth,trim,ink,pants,sleeve,leather,brace,detail=true,compression=false,shortSleeve=false,seatDepth=0}){
  const measure=anatomy(woman)
  const width=(woman?.865:.955)*(1+frame*.73)
  const legProfile=[
    [-.14,.09,.106],[-.077,.094,.111],[0,.099,.116],[.073,.101,.115],
    [.139,.105,.115],[.194,.106,.116],[.25,.106,.117],[.32,.103,.114],
    [.4,.098,.11],[.5,.09,.098],[.62,.08,.089],[.73,.073,.08],[.79,.071,.075],
    [.835,.074,.076],[.856,.071,.074],[.9,.069,.073],[.95,.066,.071],
    [1,.063,.069],[1.06,.062,.068],[1.12,.064,.068],[1.18,.067,.071],
    [1.22,.068,.073],[1.25,.07,.077],[1.265,.066,.072],[1.28,.066,.074],
    [1.30,.064,.07],[1.313,.06,.066],[1.32,.059,.065,ink],
    [1.403,.062,.068,ink],[1.41,.062,.068,trim],[1.451,.061,.067,trim],
    [1.454,.061,.067,ink],[1.482,.06,.066,ink],[1.485,.06,.066,trim],
    [1.498,.059,.065,trim],[1.503,.059,.065,ink],[1.59,.053,.061,ink],
    [1.72,.045,.051,ink],[1.84,.038,.043,ink],[1.97,.037,.04,ink],[2.02,.038,.04,ink]
  ]
  // Distant players keep every joint and the same dimensions. Drop
  // intermediate cloth folds and thin stripes along with the sleeve maps.
  const sides=detail?32:12
  const legs=detail?legProfile:[0,2,3,4,5,6,8,10,12,15,17,20,24,26,27,28,29,30,31,36,38,40].map(i=>legProfile[i])
  if(detail){
    for(let i=25;i>0;i--){
      const a=legs[i-1],b=legs[i]
      if(b[0]-a[0]>.032)legs.splice(i,0,...[.25,.5,.75].map(f=>a.map((v,k)=>lerp(v,b[k],f))))
    }
  }
  const leg=surface(legs.length,sides,(j,a,s,c)=>{
    const [t,w,d,col]=legs[j],sock=!!col
    const rumple=bell(t-.85,.14)+bell(t-1.23,.105)+bell(t-.28,.15)
    const fold=.0021*rumple*sin(t*60+3*sin(2*a)+side*5*s+4*c)+.0017*bell(t-1.12,.17)*sin(t*53+6*s)
      +.0024*bell(t-.54,.26)*sin(7*a+4*t)
    const pipe=!detail&&side*s>.995&&!sock
    const shade=.95+fold*23-.3*bell(t-1.32,.06)-.22*bell(t+.05,.11)-.21*bell(t-.25,.23)*Math.max(0,-s*side)
    const muscle=measure('leg',t*.5,side*a)
    const looseness=sock?.003:.008+.003*bell(t-1.17,.16)
    const blend=smoothstep(t,.24,.44)*(1-smoothstep(t,1.76,1.96))
    const radial=T.MathUtils.clamp(muscle+looseness-Math.hypot(s*w,c*d),-.024,.021)
    const fit=blend*radial*(sock?.71:.61)
    const calf=bell(t-1.47,.17)
    // Carry the back of the thigh down to the hamstring instead of
    // tapering diagonally straight from the pocket to the knee.
    const hamstring=.012*bell(t-.535,.24)*Math.max(0,-c)**2
    const taper=1-.063*bell(t-.39,.29)-.075*bell(t-.923,.167)-.042*bell(t-1.12,.23)
      -.036*bell(t-1.76,.182)
    const quad=.008*bell(t-.548,.22)*Math.max(0,c)
    const kneecap=.007*bell(t-.986,.078)*Math.max(0,c)
    return [s*(w+fit+fold)*taper*(1+frame*.63),0,c*(d+fit+fold)*taper*(1+frame*.51)-.008*calf+quad+kneecap-hamstring,
      pipe?trim:col||(detail?'#ffffff':pants),shade,1-(t+.14)/2.16]
  },true)
  if(detail&&side<0){
    const uv=leg.attributes.uv
    for(let j=0;j<legs.length;j++)for(let i=0;i<=sides;i++){
      const k=j*(sides+1)+i
      uv.setX(k,.5-i/sides)
    }
  }
  const legMesh=mesh(body,leg,detail?trousers:undefined)
  legMesh.name='Baseball trousers'
  wear.add(leg,'thigh',side,detail?pants:null)

  const armProfile=[
    [-.255,.006,.006],[-.24,.029,.029],[-.204,.053,.055],[-.146,.071,.075],
    [-.04,.078,.08],[.039,.081,.082],[.132,.081,.083],[.23,.079,.082],
    [.31,.076,.079],[.39,.074,.076],[.436,.074,.075],[.442,.074,.075,trim],
    [.461,.074,.075,trim],[.466,.074,.075],[.482,.074,.075],[.493,.075,.076,trim],
    [.526,.075,.076,trim],[.532,.075,.076],[.557,.075,.076],[.563,.071,.072],
    [.56,.055,.057,sleeve],[.59,.055,.057,sleeve],[.689,.054,.055,sleeve],
    [.78,.05,.051,sleeve],[.85,.044,.046,sleeve],[.91,.042,.043,sleeve],
    [.961,.042,.041,sleeve],[1,.043,.042,sleeve],[1.047,.044,.043,sleeve],
    [1.101,.047,.047,sleeve],[1.16,.049,.048,sleeve],[1.225,.049,.047,sleeve],
    [1.31,.047,.045,sleeve],[1.32,.047,.045,brace?trim:sleeve],
    [1.4,.044,.042,brace?ink:sleeve],[1.58,.037,.035,brace?ink:sleeve],
    [1.74,.031,.031,sleeve],[1.762,.033,.032,ink],[1.846,.032,.031,ink],
    [1.858,.029,.028,leather],[1.958,.031,.027,leather],[2,.033,.026,leather]
  ]
  const arms=detail?(shortSleeve?[[.36,.052,.052,sleeve],...armProfile.slice(20)]:armProfile):[0,2,4,6,9,14,15,16,18,20,22,24,27,29,31,33,34,35,36,37,38,39,41].map(i=>armProfile[i])
  if(detail){
    for(let i=arms.length-1;i>0;i--){
      const [t,x,z,color]=arms[i-1],[end,w,d,next]=arms[i]
      if(end-t>.055&&color===next){
        arms.splice(i,0,...[.25,.5,.75].map(f=>[lerp(t,end,f),lerp(x,w,f),lerp(z,d,f),color]))
      }
    }
  }
  const arm=surface(arms.length,sides,(j,a,s,c)=>{
    const [t,w,d,col]=arms[j],shirt=!shortSleeve&&(!col||col===trim&&t<.56)
    const fold=shirt?.0042*sin(8*a+t*6)*smoothstep(t,.03,.4)+.0032*sin(32*t+3*c)*bell(t-.37,.15):.0014*sin(75*t+2*s)*bell(t-1,.11)
    const shade=(shirt?.91:compression?.78+.082*sin(a*4+t*1.65):.96+.031*sin(a*4+t*1.65))+fold*24-.24*bell(t-.568,.04)-.12*bell(t-1,.095)-.08*bell(t-1.85,.07)
    // Biceps, olecranon, ulna and the flatter wrist are sampled
    // around the two arm bones. Ease into the cuff at either end.
    const measured=measure('arm',.5*t,side*a)
    const cut=shirt?.012:.0035
    const muscle=T.MathUtils.clamp(measured+cut-(w+d)*width*.5,-.012,.013)
    const forearm=bell(t-1.23,.285)
    const anatomyWeight=smoothstep(t,.17,.42)*(1-smoothstep(t,1.72,1.88))
    const biceps=bell(t-.682,.152)*(.006+.0038*c)
    const shape=muscle*anatomyWeight*(shirt?.42:.61)+.0052*forearm+biceps-.0025*bell(t-.97,.08)
    return [s*((w+fold)*width+shape),0,c*((d+fold)*width+shape),col||(detail?'#ffffff':cloth),detail?shade:1,shirt?.94-(t+.22)*.73:.222*(2-t)]
  },true)
  const armMesh=mesh(body,arm,detail?(shortSleeve&&!compression
    ?new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
    :sleeveMaterial(team,cloth,side,mirrored,compression)):undefined)
  armMesh.name='Pitch sleeve'
  wear.add(arm,'arm',side)
  return {arm:articulate(armMesh,arms,sides,side,null,trunk),leg:articulate(legMesh,legs,sides,side,pelvis,null,seatDepth,woman)}
}

function sleeveMaterial(team,cloth,side,mirrored,compression){
  const map=canvasTex(512,512,c=>{
    c.fillStyle=cloth;c.fillRect(0,0,512,512)
    c.fillStyle='white';c.fillRect(0,390,512,122)
    for(let y=0;y<330;y+=4){
      c.fillStyle='#00000009';c.fillRect(0,y,512,1)
    }
    if(compression){
      c.fillStyle='#ffffff';c.fillRect(0,341,512,171)
      for(let y=347;y<510;y+=2){
        c.fillStyle='#07162526';c.fillRect(0,y,512,1)
      }
      c.fillStyle='#08162540';c.fillRect(130,346,46,152)
      c.fillStyle='#06152473';c.fillRect(130,346,3,152)
      c.fillRect(176,346,3,152)
      c.fillStyle='#111a29b8';c.fillRect(0,407,512,3)
      c.fillStyle='#ecf0f351';c.fillRect(0,411,512,1)
    }
    c.translate(256,180);c.scale(mirrored?1:-1,1)
    c.drawImage(uniformArt(team)[side<0?'flag':'state'],-51,-45,102,90)
  })
  map.wrapS=T.RepeatWrapping
  if(side<0)map.offset.x=.5
  return new T.MeshStandardMaterial({map,roughness:.89,vertexColors:true})
}

// One map for both legs. Mirror the U coordinate of the left leg so the
// braid, welt pockets and knee topstitching stay on their proper panels.
export function trouserMaterial(pants,trim,ink){
  const map=canvasTex(512,1024,c=>{
    c.fillStyle=pants;c.fillRect(0,0,512,690)
    c.fillStyle=ink;c.fillRect(0,690,512,334)
    c.fillStyle=trim;c.fillRect(0,738,512,20);c.fillRect(0,770,512,8)
    for(let x=0;x<512;x+=4){
      c.fillStyle='#1219280b';c.fillRect(x,0,1,690)
      c.fillStyle='#11182833';c.fillRect(x,690,1,334)
    }
    for(let y=0;y<690;y+=3){
      c.fillStyle='#25243c08';c.fillRect(0,y,512,1)
    }
    for(const [w,color] of [[17,'#131d2940'],[13,ink],[10,pants],[7,trim]]){
      c.fillStyle=color;c.fillRect(256-w/2,0,w,690)
    }
    const line=(p,color,w,dash=[])=>{
      c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(p))
    }
    const seam='#18223472'
    line('M128 0 V100',seam,2)
    line('M141 0 V75 Q141 96 128 100',seam,1,[3,2])
    line('M95 76 Q56 97 32 119 M113 88 Q95 107 79 107','#22253126',3)
    line('M302 69 Q336 63 370 69','#11192785',7)
    line('M302 73 Q336 67 370 73',pants,4)
    line('M300 78 Q336 71 372 78',seam,1,[3,2])
    line('M46 630 V439 Q128 422 210 439 V630','#12172a35',1.7,[3,2])
    line('M0 663 H512 M0 682 H512',seam,2)
  })
  map.wrapS=T.RepeatWrapping
  return equipmentMaterial('cloth',map)
}

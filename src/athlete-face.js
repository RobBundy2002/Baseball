import * as T from 'three'
import models from './data/athlete-rig.json' with {type:'json'}

// Colour samples from the fictional CC0 portraits in visualizevalue/headshots.
// The alignment and source revision are in scripts/face-atlas.mjs.
const w=240,h=228,stride=w*h*3
export let library
if(typeof window!=='undefined'&&import.meta.env){
  try{
    const response=await fetch(new URL('./data/league-faces.bin',import.meta.url))
    if(response.ok){
      const bytes=new Uint8Array(await response.arrayBuffer())
      if(bytes.length===14*stride)library=bytes
    }
  }catch{ /* The base player renderer works offline without this optional atlas. */ }
}

const {abs,sin,cos,exp,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const bell=(x,s)=>exp(-((x/s)**2))
const outline=[
  [-151,0,0,54],[-148,23,33,57],[-140,44,58,46],[-124,67,78,31],
  [-105,84,96,17],[-81,92,107,10],[-50,100,117,6],[-28,103,123,3],
  [0,101,120,0],[19,102,125,0],[49,102,128,-3],[82,95,119,-5],
  [112,75,100,-5],[131,45,71,-7],[141,0,0,0]
]
function contour(y){
  let i=1
  while(i<outline.length-1&&y>outline[i][0])i++
  const a=outline[i-1],b=outline[i],t=(y-a[0])/(b[0]-a[0])
  return [1,2,3].map(k=>lerp(a[k],b[k],t))
}

// Concentrate the samples between the chin and cap brim. The back of the
// skull needs far fewer vertices and stays covered by the player's own hair.
const grids=new Map()
function grid(detail){
  if(grids.has(detail))return grids.get(detail)
  const cols=detail?160:40,rows=detail?138:36
  const index=[],points=[]
  for(let j=0;j<=rows;j++){
    const t=j/rows,y=t<.91?-151+198*t/.91:47+94*(t-.91)/.09
    const [w,d,center]=contour(y)
    for(let i=0;i<=cols;i++){
      const u=2*i/cols-1
      const a=abs(u)<.83?u*1.58:Math.sign(u)*lerp(1.3114,PI,(abs(u)-.83)/.17)
      const c=cos(a),x=w*sin(a),ax=abs(x),front=smoothstep(c,.1,.58)
      const f=(h,v,r,s)=>bell(ax-h,r)*bell(y-v,s)*front
      const base=center+d*c+10*f(54,-34,36,23)+4*f(68,-55,28,35)
        -10*f(42,0,25,14)+6*f(45,15,32,10)+5*f(42,-2,15,8)
        +10*f(0,-85,33,19)+3*f(9,-81,23,4)+6*f(0,-91,25,6)
        -3*f(37,-84,7,7)+10*f(0,-126,32,15)-3*f(0,-107,27,6)
      const nose=17*f(0,-24,12,33)+19*f(0,-43,14,12)+10*f(16,-49,8,7)-4*f(11,-54,4,3)
      const lid=f(42,0,20,7),smile=f(34,-84,19,14)
      const weight=smoothstep(c,.28,.6)*(1-smoothstep(y,27,44))*smoothstep(y,-151,-125)
        *(1-smoothstep(ax+.28*Math.max(0,-y-60),68,89))
      const k=points.length
      points.push({x,y,c,ax,nose,base,lid,smile,weight})
      if(i&&j)index.push(k-cols-2,k-cols-1,k-1,k-1,k-cols-1,k)
    }
  }
  const result={points,index:new Uint16Array(index)}
  grids.set(detail,result)
  return result
}

const tone=hex=>new T.Color(hex).convertLinearToSRGB().toArray().map(v=>v*255)
const linear=Float32Array.from({length:256},(_,i)=>new T.Color(i/255,0,0).convertSRGBToLinear().r)
const clamp=v=>Math.min(255,Math.max(0,Math.round(v)))
function offset(x,y){
  return 3*(Math.round((x+104)*(w-1)/208)+w*Math.round((44-y)*(h-1)/195))
}
function cheek(atlas,start){
  const sum=[0,0,0]
  for(const x of [-56,-43,-29,29,43,56])for(const y of [-22,-29,-37]){
    const k=start+offset(x,y)
    for(let j=0;j<3;j++)sum[j]+=atlas[k+j]/18
  }
  return sum
}
// Shared one-channel relief for the GLB uniforms. Keep the original skin
// pigment and lighting across the head and neck, even when the source
// portrait has very different lighting. No per-player texture allocation.
export function portraitRelief(src){
  if(!src)return null
  const pixels=new Uint8Array(14*w*h)
  const luminance=(r,g,b)=>.22*r+.7*g+.08*b
  for(let i=0;i<14;i++){
    const start=i*stride,mean=Math.max(1,luminance(...cheek(src,start)))
    for(let j=0;j<w*h;j++){
      const k=start+j*3
      pixels[i*w*h+j]=Math.min(255,Math.round(128*luminance(src[k],src[k+1],src[k+2])/mean))
    }
  }
  const map=new T.DataTexture(pixels,w,14*h,T.RedFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function leagueFace({parent,mesh,seed,skin,hair,eyes,woman,boxy,detail,facial,atlas=library}){
  if(!atlas)return null
  // The roster slot drives the face, independent of pose, scene and uniform.
  const count=woman?6:8,first=woman?8:0
  const id=first+seed%count,other=first+((id-first+1+(seed>>>16)%(count-1))%count)
  const a=id*stride,b=other*stride,base=cheek(atlas,a),secondary=cheek(atlas,b)
  const skinRGB=tone(skin),hairRGB=tone(hair),iris=tone(eyes||'#473129')
  const {points,index}=grid(detail)
  const geo=new T.BufferGeometry()
  const xyz=new Float32Array(points.length*3),rgb=new Float32Array(xyz.length)
  const grin=detail?new Float32Array(xyz.length):null,blink=detail?new Float32Array(xyz.length):null
  const lids=detail?new Float32Array(xyz.length):null
  const bridge=.82+((seed>>>8)%37)/100,space=.94+((seed>>>15)%13)/100
  const chin=(woman?-2:3)+(boxy?7:0)+(seed>>>22)%9-4
  const smileShape=((seed>>>11)%13-6)*.62
  for(let i=0;i<points.length;i++){
    const {x,y,c,ax,nose,base:z,lid,smile,weight}=points[i]
    const k=i*3,eye=bell(y,21),jaw=bell(y+109,34)
    xyz[k]=(x*(1+(space-1)*eye)+x*.011*chin*jaw)/1000
    xyz[k+1]=(y+smile*smileShape)/1000
    xyz[k+2]=(z+nose*bridge)/1000
    if(detail&&c>0){
      grin[k]=Math.sign(x)*smile*.004
      grin[k+1]=smile*.007
      lids[k+1]=-lid*.003
      lids[k+2]=-lid*.0017
    }
    const loc=weight?offset(x,y):0
    const second=.09+.82*bell(y+84,26)
    const eyeArea=weight?bell(ax-42,13)*bell(y,11):0
    const irisArea=weight?bell(ax-42,6)*bell(y,5):0
    const underCap=.23*smoothstep(y,4,42)
    const facialZone=facial==='Beard'||facial==='Stubble'
      ?smoothstep(-y,85-ax*.44,112-ax*.47)*(1-.91*bell(y+86,12)*bell(x,30))
      :facial==='Goatee'?bell(x,32)*smoothstep(-y,96,118):0
    const beard=c>0?Math.max(facialZone,facial==='Mustache'||facial==='Beard'||facial==='Goatee'
      ?bell(y+73+ax*.19,7)*bell(x,32):0):0
    const stubble=beard*(facial==='Stubble'?.25:.69+.085*sin(i*123.54)+.055*cos(i*51.738))
    const light=(1-underCap)*(1-.28*smoothstep(-y,116,151))
    for(let j=0;j<3;j++){
      const tone=skinRGB[j],ref=lerp(atlas[a+loc+j]/base[j],atlas[b+loc+j]/secondary[j],second)
      const photo=lerp(tone,tone*ref,weight)
      let value=lerp(photo,atlas[a+loc+j],eyeArea*.31)
      value=lerp(value,iris[j],irisArea*.32)
      value=lerp(value,hairRGB[j],stubble)
      rgb[k+j]=linear[clamp(value*light)]
      if(detail&&lid>.002){
        const shut=tone*(.88-.58*bell(y+2,1.7))*light
        blink[k+j]=linear[clamp(lerp(value*light,shut,Math.min(1,lid*2.15)))]-rgb[k+j]
      }
    }
  }
  const attr=values=>new T.BufferAttribute(values,3)
  geo.setAttribute('position',attr(xyz))
  geo.setAttribute('color',attr(rgb))
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.computeVertexNormals()
  if(detail){
    geo.morphTargetsRelative=true
    geo.morphAttributes.position=[attr(grin),attr(lids)]
    geo.morphAttributes.color=[attr(new Float32Array(xyz.length)),attr(blink)]
  }
  const head=mesh(parent,geo)
  head.name='League face'
  return (mood,lids)=>{
    if(!detail)return
    head.morphTargetInfluences[0]=T.MathUtils.clamp(mood,-.6,1)
    head.morphTargetInfluences[1]=T.MathUtils.clamp(lids,0,1)
  }
}

function texture(bytes,w,h){
  const map=new T.DataTexture(bytes,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

function complexion({skin,hair,facial,seed,woman,eyeWear,atlas:src=library}){
  const count=woman?6:8,first=woman?8:0
  const id=first+seed%count,other=first+((id-first+1+(seed>>>16)%(count-1))%count)
  const a=id*stride,b=other*stride
  // Avoid baking a second row of teeth onto moving lips.
  const neutral=(woman?[9,9,10,9,9,9]:[0,1,4,3,4,5,1,7])[id-first]*stride
  const base=src&&cheek(src,a),secondary=src&&cheek(src,b),lips=src&&cheek(src,neutral)
  const skinRGB=tone(skin),hairRGB=tone(hair)
  const clean=facial==='Clean shave'||!facial
  const data=new Uint8Array(w*h*4)
  for(let i=0;i<data.length/4;i++){
    const k=i,x=k%w*208/(w-1)-104,y=44-Math.floor(k/w)*195/(h-1)
    const ax=abs(x),eye=bell(ax-42,17)*bell(y,4.7)
    const weight=(1-smoothstep(ax+.39*Math.max(0,-y-56),53,79))*smoothstep(y,-139,-107)
      *(1-smoothstep(y,30,44))*(1-Math.min(1,eye*1.43))
    const mix=.055+.07*bell(y+84,25)
    const closed=(1-smoothstep(ax,29,54))*(1-smoothstep(abs(y+85),15,34))
    const lip=bell(x,30)*bell(y+85,11)
    const beard=facial==='Beard'||facial==='Stubble'
      ?smoothstep(-y,90-ax*.44,109-ax*.44)*(1-lip)
      :facial==='Goatee'?bell(x,32)*smoothstep(-y,94,112):0
    const moustache=facial==='Mustache'||facial==='Beard'||facial==='Goatee'
      ?bell(y+72+ax*.19,6)*bell(x,30):0
    const stubble=clean?0:Math.max(beard,moustache)*(facial==='Stubble'?.29:.66+.115*sin(389.11*sin(k*4.65)))
      *(1-smoothstep(ax,72,99))*smoothstep(y,-150,-120)
    const flush=bell(ax-54,27)*bell(y+33,19)+.65*bell(x,15)*bell(y+46,12)
    const grain=(sin(711.04*sin(k*7.2+seed%141))+.4*cos(k*24.32))*weight
    const paint=eyeWear==='Eye black'?(1-smoothstep(abs(ax-51),17,25))*
      (1-smoothstep(abs(y+28-.17*(ax-46)),3,6))*(.85+.1*sin(k*6.62)):0
    // Keep the roster complexion. Import only relative luminance, never
    // the portrait's white balance, cheek colour or background.
    const luma=(p,mean)=>src?(.22*src[p+3*k]+.7*src[p+3*k+1]+.08*src[p+3*k+2])/
      (.22*mean[0]+.7*mean[1]+.08*mean[2]):1
    const ratio=lerp(lerp(luma(a,base),luma(b,secondary),mix),luma(neutral,lips),closed)
    const feature=Math.max(bell(ax-40,26)*bell(y-12,17),lip,bell(ax-13,14)*bell(y+52,8))
    const relief=T.MathUtils.clamp(ratio-1,-.44-.37*feature,.118+.12*feature)
    const shade=1+weight*(.43+.55*feature)*relief
    const arch=15+(seed%4)+3.5*bell(ax-47,13)-.19*Math.max(0,ax-48)+.55*Math.sign(x)
    const brow=(1-smoothstep(abs(ax-42),16,25))*bell(y-arch,(woman?3.05:4.05)+.58*grain)
    const lashes=bell(y-5.8+.009*(ax-42)**2,1.65)*bell(ax-42,17)
    const lipWidth=woman?34:31
    const vermilion=(1-smoothstep(ax,lipWidth-9,lipWidth))*
      bell(y+85+1.9*bell(x,5),woman?8.4:7.7)
    for(let c=0;c<3;c++){
      const red=c===0
      const hue=1+flush*(red?.024:-.02)+vermilion*[.047,-.21,-.068][c]
      const detail=skinRGB[c]*(shade*hue*(1-.44*brow-.51*lashes)+grain*.014)
      data[i*4+c]=clamp(lerp(lerp(detail,hairRGB[c],stubble),20,paint))
    }
    data[i*4+3]=255
  }
  const mat=new T.MeshStandardMaterial({map:texture(data,w,h),vertexColors:true,roughness:.76})
  // Keep the color of skin in shadow and soften the falloff on cheeks
  // and ears. The wrap is strongest where the warm key light grazes skin.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = pow(1. - saturate(dot(normal,normalize(vViewPosition))), 3.);
      outgoingLight += diffuseColor.rgb*vec3(.042,.024,.019)*(.16+rim);
      #include <opaque_fragment>
    `)
  }
  return mat
}

// The cornea sits behind the modeled lid margins. Draw both irises with a
// radial limbal ring and pupil, leaving the catchlight to the scene lights.
function eyePair(parent,mesh,eyes,space){
  const rgb=tone(eyes||'#634334'),bytes=new Uint8Array(96*96*4)
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
    const x=(i-47.5)/18.6,y=(j-49.2)/20.3,r=Math.hypot(x,y),theta=Math.atan2(y,x)
    const fibers=1+.14*sin(theta*32+3*r)+.1*cos(theta*71+r*4)
    const shine=bell(x+.31,.144)*bell(y-.15,.145)
    const boundary=smoothstep(r,.91,1.04)
    for(let c=0;c<3;c++){
      const iris=lerp(12,rgb[c]*fibers*(.70-.24*y)*(1-.7*smoothstep(r,.68,.92)),smoothstep(r,.46,.54))
      const sclera=(138-6*c)*(1-.48*smoothstep(r,.92,2.16))*(1-.61*smoothstep(y,-.48,.58))
      bytes[4*(96*j+i)+c]=clamp(lerp(lerp(iris,sclera,boundary),236,shine))
    }
    bytes[4*(96*j+i)+3]=255
  }
  const mat=new T.MeshStandardMaterial({map:texture(bytes,96,96),roughness:.72})
  const geo=new T.SphereGeometry(1,32,24)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),.5+.5*position.getY(i))
  const pair=[-1,1].map(s=>{
    const eye=mesh(parent,geo,mat)
    eye.name='Eye'
    eye.castShadow=false
    eye.position.set(s*.039*space,0,.097)
    return eye
  })
  return (blink,look,track)=>{
    for(const eye of pair){
      eye.rotation.y=look-Math.sign(eye.position.x)*(.068+.038*track)
      eye.rotation.x=.17*track
      eye.scale.set(.0212,.019*(1-blink*.93),.0174-.003*blink)
      eye.position.y=-.002*blink
    }
  }
}

// Hold the lower throat in jersey space. Undo only part of the head
// rotation farther up the neck to keep its volume during a hard turn.
function neckBinding(face,geo,weights,woman){
  const head=face.parent
  const {position,normal}=geo.attributes
  const rest=position.clone(),normals=normal.clone()
  const q=new T.Quaternion(),inverse=new T.Quaternion(),p=new T.Vector3()
  const scale=head.scale.clone().multiply(face.scale)
  // Let the lower throat meet the actual jersey opening regardless of head
  // or face scale. More width under the jaw blends into the trapezius.
  const collar=new T.Vector3(woman?.90:.948,.707,woman?.84:.89).divide(scale)
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  return ()=>{
    inverse.copy(head.quaternion).invert()
    for(const [i,w,fill] of weights){
      q.identity().slerp(inverse,w)
      p.fromBufferAttribute(rest,i)
      p.x*=lerp(1,collar.x,fill)
      p.y*=lerp(1,collar.y,w*w)
      p.z=(p.z+.023)*lerp(1,collar.z,w)-.023
      p.multiply(scale).applyQuaternion(q).divide(scale)
      position.setXYZ(i,p.x,p.y,p.z)
      p.fromBufferAttribute(normals,i).applyQuaternion(q)
      normal.setXYZ(i,p.x,p.y,p.z)
    }
    position.needsUpdate=true
    normal.needsUpdate=true
  }
}

export function anatomicalFace(options){
  const {parent,mesh,seed,skin,hair,woman,boxy,eyes,haircut}=options
  const {pos,tris}=models[woman?0:1].head
  const space=.936+((seed>>>15)%12)*.008
  const bridge=.79+((seed>>>8)%37)*.01
  const jaw=(woman?.895:.936)+(boxy?.061:0)+((seed>>>22)%10)*.009
  const mouth=woman?83:86
  const nasalWidth=((seed>>>6)%19-9)*.018
  const cheekWidth=((seed>>>13)%19-9)*.006
  const chinHeight=((seed>>>21)%15-7)*.85
  const arch=((seed>>>16)%13-6)*.64
  const smileAngle=((seed>>>11)%9-4)*.32
  const profile=((seed>>>19)%11-5)*.92
  const geo=new T.BufferGeometry(),attr=arr=>new T.BufferAttribute(arr,3)
  const xyz=new Float32Array(pos.length),rgb=xyz.slice(),uv=new Float32Array(pos.length/3*2)
  const grin=xyz.slice(),blink=xyz.slice(),talk=xyz.slice(),focus=xyz.slice(),neck=[]
  const tint=new T.Color(hair).toArray(),base=new T.Color(skin).toArray()
  for(let k=0;k<pos.length;k+=3){
    const i=k/3,x=pos[k]/10,y=pos[k+1]/10,z=pos[k+2]/10,ax=abs(x)
    const front=smoothstep(z,47,96)
    const nasal=bell(x,18)*bell(y+37,27)*front
    const chin=bell(y+101,38)*smoothstep(z,-42,65)
    const nape=bell(y+142,49)*(1-smoothstep(z,24,80))
    const socket=bell(ax-39,29)*bell(y,23)*front
    const smile=bell(ax-33,18)*bell(y+mouth,16)*front
    const cheek=bell(ax-55,28)*bell(y+42,26)*front
    const ear=smoothstep(ax,87,111)*(1-smoothstep(z,22,55))
    const lash=front*bell(ax-39,18)*bell(y-5,2.6)
    const lip=front*bell(x,35)*bell(y+mouth,17)
    const temple=smoothstep(ax,58,87)*bell(y+45,68)*smoothstep(z,-22,65)
    const lidFold=front*bell(ax-39,20)*bell(y,12)
    const brow=front*bell(ax-43,27)*bell(y-22,9)
    const tip=front*bell(ax,23)*bell(y+46,14)
    // Round the occiput under the cap and taper into the nape.
    const rear=smoothstep(-z,9,76)*bell(y+12,79)
    const back=(woman?40:31)*rear*(1-smoothstep(-y,60,123))
    xyz[k]=(x*(1+(jaw-1)*chin-(woman?.119:.073)*nape-.073*ear+nasalWidth*tip+cheekWidth*cheek-.047*temple)+Math.sign(x)*39*(space-1)*Math.min(1,1.8*socket))/1000
    xyz[k+1]=(y+(woman?-.146:.096)*y*lidFold+smile*smileAngle+arch*brow+
      chinHeight*chin*smoothstep(-y,95,135)+.8*brow*Math.sign(x)-2.2*chin)/1000
    xyz[k+2]=(lerp(z,(woman?133:130)-.009*x*x,lip*.42)+nasal*27*(bridge-1)-tip*2.7+chin*profile+cheek*((seed>>>18)%7-3)+1.8*brow-back)/1000
    // Only the front plane receives portrait detail. The nape, ears and
    // temples all sample the neutral skin border of the same texture.
    const u=x*(1.074+.083*lip)
    const v=y*(85/mouth)+smile*1.9
    uv[2*i]=T.MathUtils.clamp((u+104)/208,.004,.996)
    const border=1-smoothstep(z,20,64)
    uv[2*i+1]=lerp(T.MathUtils.clamp((44-v)/195,.004,.996),.996,border)
    const throat=smoothstep(-y,93,174)*(1-smoothstep(z,36,82))
    if(throat>0){
      const fill=smoothstep(-y,111,181)*(1-smoothstep(z,24,78))
      neck.push([i,throat,fill])
    }
    const lid=front*smoothstep(z,101,110)*(1-smoothstep(abs(ax-39),13,22))
      *(1-smoothstep(abs(y),6,16))
    const seam=front*bell(y+mouth-ax*.046,2.75)*bell(x,34)
    const shade=(1-.61*seam)*(1-.44*lash)*(1-.23*smoothstep(y,4,37))*(1-.20*socket-.07*ear)
      *(1-.18*smoothstep(-y,120,157))*(1-.09*throat)
    const sideburn=bell(z-44,12)*smoothstep(ax,66,87)*23
    const hairline=-77+(haircut==='Fade'?23:0)+109*smoothstep(z,-35,65)
      +28*smoothstep(z,65,113)-sideburn
    const fringe=haircut==='Shaved'?0:smoothstep(y,hairline-(haircut==='Fade'?31:6),hairline+2)
      *(1-smoothstep(ear,.12,.85))
    for(let c=0;c<3;c++){
      const warm=1+(ear*.057+cheek*.016)*(c===0?1:-1)
      rgb[k+c]=shade*lerp(warm,tint[c]/Math.max(.012,base[c]),fringe)
    }
    focus[k]=-Math.sign(x)*brow*.0022
    focus[k+1]=-.0031*brow+.0015*cheek-.0013*lip*Math.sign(y+mouth)-.0013*lidFold*Math.sign(y)
    focus[k+2]=.0012*brow+.0014*cheek
    grin[k]=Math.sign(x)*smile*.002
    grin[k+1]=smile*.003+cheek*.002+brow*.0014-.00055*lidFold*Math.sign(y)
    grin[k+2]=cheek*.002
    blink[k+1]=(-2-y)*.001*lid
    blink[k+2]=.002*lid
    talk[k+1]=-.011*front*bell(x,39)*smoothstep(-y,mouth-3,mouth+5)+brow*.002
    talk[k+2]=-.002*front*bell(x,40)*smoothstep(-y,mouth,mouth+8)
  }
  geo.setAttribute('position',attr(xyz))
  geo.setAttribute('color',attr(rgb))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(tris),1))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[grin,blink,talk,focus].map(attr)
  geo.computeVertexNormals()
  if(options.detail===false){
    // Distant athletes use the same skull. Bake portrait colours onto
    // vertices so the entire player still fits in one draw call.
    const src=options.atlas??library,id=(woman?8:0)+seed%(woman?6:8)
    const start=id*stride,ref=src&&cheek(src,start),toneRGB=tone(skin)
    for(let i=0;i<pos.length/3;i++){
      const x=uv[2*i]*208-104,y=44-uv[2*i+1]*195
      const weight=(1-smoothstep(abs(x)+.39*Math.max(0,-y-56),53,79))*smoothstep(y,-139,-106)*(1-smoothstep(y,26,43))
      const k=start+offset(x,y)
      const intensity=src?lerp(1,T.MathUtils.clamp(src[k+1]/Math.max(1,ref[1]),.58,1.12),weight*.54):1
      for(let c=0;c<3;c++){
        rgb[i*3+c]*=linear[clamp(toneRGB[c]*intensity)]
      }
    }
    const skull=mesh(parent,geo)
    skull.name='League face'
    for(const s of [-1,1]){
      const eye=new T.SphereGeometry(1,10,8)
      eye.scale(.021,.018,.017)
      const colors=new Float32Array(eye.attributes.position.count*3)
      const iris=new T.Color(eyes||'#493223').toArray()
      for(let i=0;i<eye.attributes.position.count;i++){
        colors.set(eye.attributes.position.getZ(i)>.015?iris:[.112,.093,.074],i*3)
      }
      eye.setAttribute('color',attr(colors))
      mesh(parent,eye).position.set(s*.039*space,0,.097)
    }
    const expression=()=>{}
    expression.bindNeck=neckBinding(parent,geo,neck,woman)
    return expression
  }
  const mat=complexion(options)
  const skull=mesh(parent,geo,mat)
  skull.name='League face'
  const gaze=eyePair(parent,mesh,eyes,space)
  const expression=(mood,lids,look=0,voice=0,intent=0,track=0)=>{
    const smile=T.MathUtils.clamp(mood,-.6,1),closed=smoothstep(lids,0,1)
    skull.morphTargetInfluences[0]=smile
    skull.morphTargetInfluences[1]=closed
    skull.morphTargetInfluences[2]=voice
    skull.morphTargetInfluences[3]=intent
    gaze(closed,look,track)
  }
  expression.bindNeck=neckBinding(parent,geo,neck,woman)
  return expression
}

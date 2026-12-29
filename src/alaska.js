import {grain,terrain,noise} from './alpine.js'
import * as T from 'three'
import {random} from './ground.js'

// Bearings are relative to center field. The saddle between the two main
// summits keeps the flag silhouetted against the sky, even at field level.
const crest=[
  [-480,31],[-395,55],[-318,40],[-280,69],[-233,38],[-208,48],[-172,38],
  [-153,58],[-136,63],[-130,58],[-118,68],[-96,42],[-86,49],[-78,46],
  [-66,58],[-60,52],[-56,54],[-35,39],[-16,35],[0,29],[18,39],[24,38],
  [39,56],[47,51],[57,62],[64,65],[70,73],[77,63],[83,62],[94,50],
  [106,54],[119,41],[128,46],[151,35],[198,61],[218,40],[240,52],
  [263,45],[290,66],[337,35],[410,54],[480,24]
]
function profile(x){
  let i=1
  while(i<crest.length-1&&x>crest[i][0])i++
  const [a,l]=crest[i-1],[b,r]=crest[i]
  return l+(r-l)*(x-a)/(b-a)
}
// Fold the slopes along spurs running toward the valley. Displace the ridges
// at several scales so snow can accumulate in gullies below the main snowline.
export function rangeGeometry(){
  const positions=[],faces=[],layers=[]
  for(let layer=0;layer<3;layer++){
    const cols=[352,840,420][layer],rows=[9,44,12][layer]
    const offset=positions.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=(i/cols-.5)*3.02
      const x=a*300,v=j/rows
      const bend=noise(x*.042,layer+7)*10+noise(x*.12,4)*2
      let r,h
      if(layer===0){
        r=423-v*90+bend
        const saddle=24*Math.exp(-((x+26)**2)/1250)
        h=(77-saddle+noise(x*.046,2)*16+noise(x*.15,1)*7+noise(x*.39,9)*4)*(1-v)-3
      }else if(layer===1){
        const u=x+v*17*Math.sin(x*.051+1)+noise(x*.055,3*v)*3+v*noise(x*.1,7*v)*4
        r=306-v*108+bend
        const flutes=1-Math.abs(noise(u*.15,v*3+11))
        const rough=4*noise(u*.27,v*7)+1.6*noise(u*.66,v*16)+noise(u*1.6,v*26)
        h=profile(u)*(1-v**1.18)+(flutes-.5)*(5+15*v)+rough*.84-7*v
      }else{
        r=203-v*36+bend*.44
        h=foothill(x)*(1-v**1.5)-3*v
      }
      positions.push(r*Math.sin(a),h,-r*Math.cos(a))
      layers.push(layer)
      const k=offset+j*(cols+1)+i
      if(i&&j)faces.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('layer',new T.Float32BufferAttribute(layers,1))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

function foothill(x){
  return 22+4.2*Math.sin(.058*x+.5)+5*noise(x*.033,6)+2*noise(x*.114,8)
}

// The curtain is evaluated in sky directions, so the ribbons do not slide
// with the camera or follow the player. Drift is the game's replay clock.
const polarSky=`
  varying vec3 dir;
  uniform float night,cover,dawn;
  uniform vec2 drift;
  uniform vec3 sun,hi,lo;
  ${grain}
  vec3 curtain(float x,float y,float t,float phase){
    float a=6.6*x+.22*t+phase;
    float fold=sin(a+.7*sin(a*1.85+.13*t))+sin(a*2.13-.31*t)*.32;
    float edge=.183+.055*fold+.039*sin(3.7*x-.22*t+phase)+.064*phase+.012*sin(3.2*a+.52*t)+.006*sin(5.4*a-.3*t);
    float v=y-edge;
    float u=x+(.15+.21*sin(x*5.+t*.15))*v+.008*t;
    float rays=noise(vec2(u*172.,phase+t*.15))*.48+noise(vec2(u*431.,phase+t*.24))*.27
              +noise(vec2(u*801.,phase+t*.33))*.12;
    float density=.29+.87*noise(vec2(x*10.+t*.065,phase+2.3));
    float veil=smoothstep(-.018,.012,v)*exp(-max(v,0.)*13.);
    float fine=smoothstep(-.005,.023,v)*exp(-max(v,0.)*7.5);
    vec3 tone=mix(vec3(.018,.98,.39),vec3(.014,.56,.72),smoothstep(-.013,.073,v));
    tone=mix(tone,vec3(.49,.065,.88),smoothstep(.067,.164,v));
    return density*tone*(veil*.46+fine*rays*1.3+exp(-abs(v)*14.)*.14);
  }
  void main(){
    vec3 d=normalize(dir);
    float y=max(0.,d.y),t=drift.x*6.;
    float x=atan(d.x,-d.z);
    vec3 c=mix(lo,hi,smoothstep(.038,.52,y));
    vec2 uv=d.xz/(y+.1)*vec2(1.6,2.65)+drift*.3;
    float mist=noise(uv)*.53+noise(uv*2.07)*.27+noise(uv*4.4)*.14+noise(uv*10.)*.06;
    float cloud=smoothstep(.48,.76,mist+.05*cover)*smoothstep(.025,.18,y);
    float s=max(0.,dot(d,sun));
    c=mix(c,mix(vec3(.97,.96,.87),vec3(1.,.49,.33),dawn),.6*cloud);
    c+=vec3(1.,.62,.36)*(.42*pow(s,16.)+1.3*pow(s,280.)+smoothstep(.99973,.99985,s)*3.);
    if(night>.001){
      vec3 deep=mix(vec3(.025,.054,.122),vec3(.0015,.003,.019),smoothstep(.02,.39,y));
      vec2 field=vec2(x,asin(min(.99999,y)))*314.;
      vec2 cell=floor(field);
      float seed=hash(cell);
      float star=max(0.,1.-length(fract(field)-.5)*2.3)*smoothstep(.995,1.,seed)*(1.-smoothstep(.85,1.,y));
      deep+=vec3(.81,.91,1.)*(star*smoothstep(.085,.29,y));
      float fade=smoothstep(.02,.125,y)*(1.-smoothstep(.53,.77,y))*(1.-smoothstep(2.3,3.12,abs(x)));
      vec3 glow=curtain(x,y,t,0.)+.57*curtain(x,y,t,1.83);
      deep+=glow*fade*(.84-.39*cover);
      deep=mix(deep,vec3(.048,.059,.12),cloud*(.1+.27*cover));
      deep+=glow*cloud*fade*.19;
      c=mix(c,deep,night);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

export function chugach(root,sky,time,{put,box,beam}){
  const uniforms=sky.material.uniforms
  uniforms.altitudeScale={value:1}
  uniforms.dawn={value:time===0?1:0}
  sky.material.fragmentShader=polarSky
  const ridge=new T.Mesh(rangeGeometry(),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`attribute float layer;
      varying vec3 world,axis;
      varying float band;
      void main(){
        world=position;axis=normal;band=layer;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`#define POLAR_SNOW\nuniform vec2 drift;\n${terrain}`
  }))
  ridge.name='Chugach Mountains'
  root.add(ridge)
  const rnd=random(8412)
  for(let i=0;i<770;i++){
    const a=(rnd()-.5)*2.72,r=194+rnd()*8
    const x=r*Math.sin(a),z=-r*Math.cos(a),h=2.1+rnd()*5.3
    const y=foothill(a*300)-3.6
    const color=['#102e32','#103734','#183f41','#244843'][i%4]
    for(let k=0;k<3;k++){
      const w=(.34-.062*k)*h
      put('needle',color,x,y+h*(.32+.2*k),z,w,h*.59,w,a)
    }
  }
  // A lower belt of spruce breaks up the edge of the terrace.
  for(let i=0;i<470;i++){
    const a=(rnd()-.5)*2.2,r=170+rnd()*17,h=3+rnd()*6
    const x=r*Math.sin(a),z=-r*Math.cos(a),y=10+4*Math.sin(a*13)+2*rnd()
    put('needle',i%3?'#132e31':'#1b4140',x,y,z,h*.52,h*1.8,h*.52)
  }
  if(time!==1){
    for(let j=0;j<205;j++){
      const a=rnd()*1.8-.9,r=179+rnd()*4
      if(Math.sin(a*35)<-.34)continue
      const y=14.5+2.6*Math.sin(12*a)+.82*rnd()
      put('lit',j%3?'#ffd894':'#ff9751',Math.sin(a)*r,y,-Math.cos(a)*r,.19+rnd()*.34,.29,.34)
    }
  }
  root.userData.tram=lift(root,{box,beam},time)
  lodge({box,beam,put},time)
}

// A small tram on the left flank stops short of the center field flags.
function lift(root,{box,beam},time){
  const steel='#172738',glass=time===1?'#396280':'#ffcf81'
  const at=t=>[-95+59*t,43.5-12*t-1.6*Math.sin(Math.PI*t),-168]
  for(const t of [0,1]){
    const [x,y,z]=at(t)
    for(const s of [-1,1])beam(steel,[x+s*2,0,z],[x+s*.5,y,z],.38)
    box(steel,x,y,z,3.5,.67,2)
  }
  for(let j=0;j<16;j++)beam(steel,at(j/16),at((j+1)/16),.109)
  const parts=[
    [steel,0,-.8,0,.14,1.6,.14],['#cd4820',0,-2.75,0,3.65,2.45,2.56],
    [steel,0,-1.51,0,3.87,.22,2.87],[steel,0,-4,0,3.46,.22,2.46],
    ...[-1,0,1].map(j=>[glass,j*1.12,-2.44,1.31,.98,1.16,.08])
  ]
  const cars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length*3)
  cars.frustumCulled=false
  cars.name='Aerial tram'
  root.add(cars)
  const matrix=new T.Matrix4()
  for(let i=0;i<cars.count;i++)cars.setColorAt(i,new T.Color(parts[i%parts.length][0]))
  // A reversible lift, with a gentle stop at the end of each run.
  const update=t=>{
    for(let i=0;i<3;i++){
      const [x,y,z]=at(.23+.27*i+.17*Math.sin(t*.105))
      for(let j=0;j<parts.length;j++){
        const [,dx,dy,dz,w,h,d]=parts[j]
        cars.setMatrixAt(i*parts.length+j,matrix.makeScale(w,h,d).setPosition(x+dx,y+dy,z+dz))
      }
    }
    cars.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}

function lodge({box,beam,put},time){
  const wood='#743c26',slate='#20304a',trim='#bd7950',snow='#dce8fa'
  const glow=time===1?['#45708a','#7492a1']:['#ffad56','#ffdc8d','#ffe2ac']
  for(const wing of [-1,1,0]){
    const x=42+wing*10,z=wing?-161:-158,h=wing?18.2:21
    box(wood,x,h/2,z,10,h,10)
    put('pediment',wood,x,h,z+5,10,5,10)
    for(const side of [-1,1]){
      const a=x+side*5.94
      for(const d of [-6,6]){
        beam(slate,[x,h+5,z+d],[a,h-.6,z+d],.64)
        beam(snow,[x,h+5.41,z+d],[a,h-.19,z+d],.26)
      }
      box(slate,x+side*2.97,h+2.2,z,8.27,.48,12,0,0,-side*.756)
      box(snow,x+side*2.97,h+2.55,z,8.28,.15,12,0,0,-side*.756)
      box(trim,x+side*4.66,h/2,z+5.12,.41,h,.5)
    }
    for(let i=-3;i<=3;i++){
      const top=h+3.75-Math.abs(i)*1.16
      for(let j=0;j<3;j++){
        const y=h-8.35+3*j,ht=j===2?top-y:2.35
        put('lit',glow[(i+4+j)%glow.length],x+i*1.23,y+ht/2,z+5.07,1.01,ht,.12)
        box(slate,x+i*1.23,y+ht*.64,z+5.17,1.08,.09,.1)
        box(trim,x+i*1.23,y+ht*.5,z+5.16,.065,ht,.08)
        if(j===2)box(wood,x+i*1.23,y+ht*.31,z+5.2,1.16,.12,.15)
      }
    }
    for(let j=0;j<2;j++){
      const y=h-5.74-j*3
      box(trim,x,y,z+5.56,10,.36,1.58)
      box(slate,x,y+1,z+6.25,10,.14,.13)
      for(let i=-7;i<=7;i++)box(slate,x+i*.67,y+.5,z+6.25,.09,1,.09)
    }
    for(const e of [-1,1]){
      beam(trim,[x,h+.2,z+5.72],[x+e*4.74,h+.2,z+5.72],.26)
      beam(trim,[x,h+4.7,z+5.72],[x+e*2.86,h+.2,z+5.72],.19)
      for(let j=0;j<11;j++)put('lit',time===1?snow:'#ffd493',x+e*j*.53,h+4.71-j*.5,z+6.37,.125,.125,.125)
    }
    if(wing)box('#554e50',x+wing*3.5,h+2,z,1.27,6.9,1.46)
  }
}

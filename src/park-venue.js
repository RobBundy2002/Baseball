import {chapel} from './chapel.js'
import * as T from 'three'
import {random} from './ground.js'

// The end pavilions use the architectural vocabulary of each home region.
// Each blueprint fixes the end of the park, spans, height, roof and celebration.
const plans={
  AL:['forge',-1,3,25,'truss','sparks'], AK:['lodge',1,3,27,'peak','aurora'],
  AZ:['mission',1,4,23,'step','sun'], AR:['bridge',-1,3,23,'truss','spray'],
  CA:['sail',1,3,29,'wave','surf'], CO:['lodge',-1,4,27,'peak','snow'],
  CT:['clock',-1,2,26,'gable','bells'], DE:['port',1,3,28,'wave','spray'],
  FL:['sail',-1,4,24,'wave','spray'], GA:['spire',1,4,26,'step','sparks'],
  HI:['sail',1,5,26,'peak','lava'], ID:['lodge',1,5,25,'gable','snow'],
  IL:['spire',-1,4,29,'cantilever','sparks'], IN:['garage',1,5,21,'step','checkered'],
  IA:['barn',-1,3,27,'gable','sun'], KS:['silo',1,3,25,'cantilever','stars'],
  KY:['spire',-1,2,26,'peak','roses'], LA:['arcade',1,5,23,'truss','parade'],
  ME:['port',-1,2,25,'gable','spray'], MD:['forge',1,5,24,'gable','bells'],
  MA:['clock',1,3,27,'step','bells'], MI:['garage',-1,4,25,'truss','sparks'],
  MN:['lodge',-1,3,25,'wave','aurora'], MS:['bridge',1,3,26,'wave','surf'],
  MO:['arcade',-1,3,23,'cantilever','stars'], MT:['lodge',1,2,26,'peak','snow'],
  NE:['barn',1,4,24,'step','sun'], NV:['spire',-1,5,28,'wave','stars'],
  NH:['brick',1,2,23,'peak','snow'], NJ:['bridge',-1,4,25,'cantilever','sparks'],
  NM:['mission',-1,3,24,'step','sun'], NY:['spire',1,5,30,'truss','stars'],
  NC:['brick',-1,3,25,'gable','sparks'], ND:['silo',-1,2,27,'gable','snow'],
  OH:['forge',1,4,27,'truss','sparks'], OK:['silo',1,4,23,'wave','sun'],
  OR:['lodge',1,4,29,'cantilever','spray'], PA:['bridge',1,2,29,'truss','sparks'],
  RI:['port',1,2,27,'wave','surf'], SC:['arcade',-1,5,22,'gable','spray'],
  SD:['barn',-1,2,25,'step','sun'], TN:['clock',1,4,23,'truss','stars'],
  TX:['mission',-1,5,26,'cantilever','stars'], UT:['lodge',-1,3,30,'peak','sun'],
  VT:['barn',1,3,26,'gable','snow'], VA:['brick',1,5,20,'gable','stars'],
  WA:['bridge',1,3,26,'truss','surf'], WV:['forge',-1,2,27,'peak','sparks'],
  WI:['clock',-1,3,25,'truss','bells'], WY:['lodge',-1,3,22,'peak','sun']
}
export function blueprint(team){
  const [style,side,bays,height,roof,show]=plans[team.id]
  return {style,side,bays,height,roof,show}
}

// Buildings are inserted into the existing static stadium batches. No
// per-window material, extra shadow render or scene graph needed.
export function pavilion(team,cf,{box,cylinder,beam,put,night}){
  const {style,side,bays,height,roof}=blueprint(team)
  if(team.id==='VA')return chapel(cf,{box,beam,put,night})
  const x=side*(team.id==='NV'?102:team.id==='WV'?10:39),z=-cf-15
  const steel='#20364b',sand='#e3c99c',brick='#913f34',wood='#805035'
  const ink=team.primary,glass=night?'#ffd889':'#7ca7c0',cream='#e8e0ce'
  const width=24/bays
  const roofColor=style==='lodge'||style==='barn'?wood:style==='mission'?brick:steel
  const arch=(x,y,rx,ry,tone,weight)=>{
    const pt=i=>[x+Math.cos(i*Math.PI/14)*rx,y+Math.sin(i*Math.PI/14)*ry,z+3]
    for(let i=0;i<14;i++)beam(tone,pt(i),pt(i+1),weight)
  }
  for(let i=0;i<bays;i++){
    const center=x+(i-(bays-1)/2)*width,offset=Math.abs(i-(bays-1)/2)
    const h=height-1.5*offset
    const left=center-width/2,right=center+width/2
    if(style==='sail'){
      cylinder(cream,left,h/2,z,.28,h+4)
      const base=h-8
      for(let k=0;k<11;k++){
        const f=k/11,len=width*(1-f*f)
        box(k%4?cream:ink,left+len/2,base+f*10,z,len,.98,.33)
      }
      beam(steel,[left,h+2,z],[right,base,z],.19)
    }else if(style==='bridge'){
      for(const dx of [-width/2,width/2])box(steel,center+dx,12,z,.63,24,4)
      arch(center,18,width/2,h-18,ink,.49)
      for(let k=1;k<9;k++){
        const angle=Math.PI*k/9
        const y=(h-18)*Math.sin(angle)
        box(cream,center+width*.5*Math.cos(angle),18+y/2,z+3,.12,y,.12)
      }
      box(steel,center,17.8,z,width,.62,6.6)
    }else if(style==='silo'){
      cylinder('#aeb8b9',center,h*.45,z,width*.9,h*.9)
      for(const j of [10,13,16,h*.9])cylinder(steel,center,j,z,width*.93,.25)
      put('spire',roofColor,center,h*.9+1.6,z,width,3.2,width)
    }else{
      const frame=style==='mission'||style==='arcade'?sand:style==='lodge'?wood:style==='spire'?steel:brick
      box(frame,center,h/2-1,z,width,h-2,5.6)
      const trim=style==='arcade'||style==='clock'?cream:steel
      box(trim,left,h/2,z+2.9,.42,h,.54)
      if(style==='mission'||style==='arcade'){
        box(steel,center,14,z+2.85,width*.69,7,.2)
        arch(center,17.5,width*.36,h-18,cream,.6)
      }else{
        for(let k=0;k<3;k++)for(let j=13;j<h-2;j+=2.3){
          put('lit',glass,center+(k-1)*width*.24,j,z+2.83,width*.167,1.34,.12)
        }
      }
      box(trim,center,h-2,z,width+.34,.5,6.3)
      if(style==='clock'&&i===Math.floor(bays/2)){
        box(brick,center,h,z,width*.9,7,5.6)
        put('round',cream,center,h,z+2.94,4.35,.2,4.35,0,Math.PI/2)
        for(const [dx,dy] of [[-.8,.9],[1.5,.73]])beam(steel,[center,h,z+3.12],[center+dx,h+dy,z+3.12],.23)
      }
      if(style==='forge'){
        cylinder(brick,center,h*.55,z-2,1.4,h*1.16)
        for(let j=0;j<3;j++)cylinder(cream,center,h*1.1-j,z-2,1.44,.35)
      }
      if(style==='spire'||style==='clock'){
        const cap=h+(style==='clock'&&i===Math.floor(bays/2)?3.6:0)
        put('spire',steel,center,cap+1,z,width*.9,6,width*.9)
        cylinder(cream,center,cap+4,z,.15,4)
      }
      if(style==='brick'){
        // A shallow slate roof with a cream cornice and dormer windows.
        box(cream,center,h-2.16,z,width+.39,.45,6.74)
        for(const side of [-1,1])box(steel,center,h-1.21,z+1.58*side,width+.18,.41,3.95,0,side*.42)
        box(cream,center,h-1.26,z+2.58,1.66,1.22,.85)
        box(steel,center,h-1.26,z+3.02,1.22,.89,.08)
      }
      if(style==='barn'||style==='lodge'){
        for(const s of [-1,1]){
          const dy=style==='barn'?3:5
          beam(cream,[center,h+dy-2,z+3],[center+s*width/2,h-2,z+3],.54)
          box(roofColor,center+s*width/4,h-2+dy/2,z,Math.hypot(width/2,dy),.58,6.45,0,0,-s*Math.atan2(dy,width/2))
          beam(cream,[center-width*.38*s,12,z+3],[center+width*.38*s,h-3,z+3],.32)
        }
      }
      if(style==='garage'){
        for(let j=0;j<10;j++)for(let k=0;k<2;k++){
          box((j+k)%2?cream:steel,left+width*(j+.5)/10,h-2.65-k*.58,z+3,width/10,.58,.1)
        }
      }
    }
    if(roof==='truss')beam(ink,[left,12,z+3.25],[right,17,z+3.25],.2)
  }
  box(steel,x,11.2,z+3.7,25,2,1.1)
  for(let i=-10;i<=10;i++)put('lit',i%3===0?cream:ink,x+i,11.4,z+4.35,.81,.42,.08)
}

export function sunCycle(sky,key,fill,rim,fog,team,time){
  const uniforms=sky.material.uniforms
  const firstSky=uniforms.hi.value.clone(),firstHorizon=uniforms.lo.value.clone()
  const twilight=new T.Color('#101835'),amber=new T.Color('#e98155'),afterglow=new T.Color('#324975'),moon=new T.Color('#d5e5ff')
  const startKey=key.color.clone(),warm=new T.Color('#ffbf87')
  const haze=fog.color.clone(),clouds=new T.Color('#9aaec0')
  const seed=team.seed%231
  const dry=['desert','badlands'].includes(team.biome)
  const stormy=['forest','bay','bayou','lake','arctic','coast','tropical','island'].includes(team.biome)
  let previous=-1,sunTime=0
  return function update(t,g){
    const elapsed=g?.time??t
    const progress=g?((g.inning-1)+g.half*.5+(g.outs||0)/6)/(g.opts?.innings||9):0
    const target=g?Math.min(1,Math.max(elapsed/650,progress*1.24)):0
    if(previous<0||elapsed<previous||!g)sunTime=target
    else sunTime+=Math.max(0,Math.min(target-sunTime,(elapsed-previous)*.012))
    previous=elapsed
    const clock=sunTime
    const front=.5+.3*Math.sin(elapsed*.037+seed)+.2*Math.cos(elapsed*.097+seed)
    const cloud=front*(dry?.28:stormy?.94:.68)
    const dusk=time===0?clock:time===1?clock*.23:0
    uniforms.drift.value.set(elapsed*.024,elapsed*.006)
    uniforms.cover.value=cloud
    if(uniforms.night)uniforms.night.value=time===2?1:time===0?dusk*dusk:0
    key.shadow.intensity=1-.42*cloud-.26*dusk
    uniforms.hi.value.copy(firstSky).lerp(twilight,dusk).lerp(clouds,cloud*.22)
    const after=Math.max(0,(dusk-.46)/.54)
    uniforms.lo.value.copy(firstHorizon).lerp(amber,Math.min(1,dusk*2.4)).lerp(afterglow,after)
    if(time!==2){
      uniforms.sun.value.set(time===0?-.32+clock*.42:.5-.58*clock,time===0?.115-clock*.221:.65-clock*.31,-1).normalize()
      key.position.set(-34+clock*58,time===0?35-clock*21:74-clock*30,25-clock*17)
      key.color.copy(startKey).lerp(warm,dusk).lerp(moon,after)
      key.position.y+=after*46
    }
    key.intensity=time===2?1.44:2.05*(1-cloud*.48-dusk*.22)
    fill.intensity=(time===2?1.04:1.95)*(1-dusk*.2)
    rim.intensity=time===2?1.39:1.3-cloud*.42+dusk*.48
    if(time===0)rim.color.set(0xffb267).lerp(moon,after)
    fog.density=(time===2?.0037:.00335)+cloud*.0009
    fog.color.copy(haze).lerp(clouds,time===2?cloud*.05:cloud*.39).lerp(twilight,dusk*.49)
    return cloud
  }
}

// A venue-specific flight for each particle, drawn in one call. The game clock
// drives the effect, so pausing or replaying never spawns another celebration.
// Five rows of three-bit masks per letter. This shell opens into the
// host state's initials without needing a font or a texture on the GPU.
const alphabet=[
  '25755','65656','34443','65556','74647','74644','34553','55755','72227',
  '11152','55655','44447','57755','57775','25552','65644','25573','65655',
  '34216','72222','55557','55552','55775','55255','55222','71247'
]
export function skyLetters(id){
  const dots=[]
  for(const [i,letter] of [...id].entries()){
    const mask=alphabet[letter.charCodeAt(0)-65]
    for(let row=0;row<5;row++)for(let col=0;col<3;col++){
      if(Number(mask[row])&(4>>col))dots.push([i*4+col-3,2-row])
    }
  }
  return dots
}

export function celebration(root,team,cf){
  const {show,side}=blueprint(team),rng=random(team.seed)
  const stream=['spray','surf','lava','sparks'].includes(show)
  const sky=['stars','snow','aurora','bells'].includes(show)
  const accent={spray:'#8edfff',surf:'#38fff0',lava:'#ff5513',roses:'#ff2557',sun:'#ffd847',
    stars:'#fff788',parade:'#a756fb',snow:'#c9efff',checkered:'#ffffff',aurora:'#6df2c9',bells:'#f5de88',sparks:'#ff9435'}
  const geometry=new T.BufferGeometry(),count=640,points=[],tints=[],velocity=[]
  const colors=[team.primary,accent[show],'#fff5cb'].map(c=>new T.Color(c))
  for(let i=0;i<count;i++){
    const x=i%2?1:-1,a=rng()*Math.PI*2
    const surge=stream?6:sky?15:10
    const speed=rng()*surge
    const color=colors[i%3]
    points.push(x*(28+i%5*4),sky?24:11,-cf+3+rng()*5)
    tints.push(color.r,color.g,color.b)
    velocity.push(speed*Math.cos(a),stream?11+rng()*14:sky?7+speed*Math.sin(a):13+rng()*6,rng()*4-2,rng()*.8)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geometry.setAttribute('flight',new T.Float32BufferAttribute(velocity,4))
  const material=new T.ShaderMaterial({
    uniforms:{age:{value:0},side:{value:side},sway:{value:show==='aurora'||show==='surf'?6:0}},
    vertexColors:true,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec4 flight; uniform float age,side,sway; varying vec3 colorOut;
      void main(){
        float t=age-flight.w;
        vec3 p=position+flight.xyz*t;
        p.x+=sway*(sin(t*3.+p.z)-sin(p.z))+side*t;
        p.y-=6.*t*t;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=t>0.&&t<2.3?clamp(480./gl_Position.w,1.,7.):0.;
        if(t<=0.||t>=2.3)gl_Position=vec4(2.,2.,2.,1.);
        colorOut=color;
      }`,
    fragmentShader:`varying vec3 colorOut;void main(){
      if(distance(gl_PointCoord,vec2(.5))>.5)discard;
      gl_FragColor=vec4(colorOut,1.);
      #include <colorspace_fragment>
    }`
  })
  const showpiece=new T.Points(geometry,material)
  showpiece.frustumCulled=false;showpiece.visible=false;root.add(showpiece)
  // Stagger six shells above the fascia. The bright core and trailing
  // particles share one clock, including during a scrubbed replay.
  const sparks=[],rgb=[],delay=[]
  for(let k=0;k<6;k++)for(let j=0;j<98;j++){
    const a=j*2.39996,b=1-2*j/98,r=Math.sqrt(1-b*b),speed=12+7*rng()
    const tint=k%3===0?new T.Color(team.secondary):colors[k%3]
    for(let tail=0;tail<4;tail++){
      sparks.push(Math.cos(a)*r*speed,b*speed,Math.sin(a)*r*speed)
      rgb.push(...tint.toArray())
      delay.push(k,tail*.035)
    }
  }
  for(const [x,y] of skyLetters(team.id)){
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5
      sparks.push(x*3.55+Math.cos(a)*.56,y*3.55+Math.sin(a)*.56,0)
      rgb.push(...(j%2?colors[2]:colors[1]).toArray())
      delay.push(6,j*.007)
    }
  }
  const shells=new T.BufferGeometry()
  for(const [key,data,n] of [['position',sparks,3],['color',rgb,3],['cue',delay,2]])shells.setAttribute(key,new T.Float32BufferAttribute(data,n))
  const age={value:0}
  const burst=new T.Points(shells,new T.ShaderMaterial({
    uniforms:{age,cf:{value:cf},home:{value:0}},transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,
    vertexShader:`uniform float age,cf,home;attribute vec2 cue;varying vec4 light;
    void main(){
      float t=age-.44-.54*cue.x-cue.y;
      vec3 center=vec3((mod(cue.x,2.)*2.-1.)*(45.-floor(cue.x*.5)*12.),32.+mod(cue.x,3.)*5.,-cf-8.);
      if(cue.x>5.5){
        if(home<.5){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;light=vec4(0.);return;}
        t=age-1.-cue.y;
        center=vec3(0.,49.,-cf-8.);
      }
      vec3 p=center+position*(1.-exp(-1.6*max(t,0.)));
      p.y+=t<0.?t*46.:-4.9*t*t;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      float a=(1.-smoothstep(.55,1.55,t))*(1.-cue.y*7.);
      if(t<-.4||t>1.55||(t<0.&&length(position)>12.18))gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=clamp(620./max(1.,gl_Position.w),2.,7.);
      light=vec4(mix(vec3(1.),color,smoothstep(0.,.42,t)),a);
    }`,
    fragmentShader:`varying vec4 light;void main(){gl_FragColor=vec4(light.rgb,light.a*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`
  }))
  burst.frustumCulled=false;burst.visible=false;root.add(burst)
  return g=>{
    age.value=g?.ceremony||g?.age||0
    burst.material.uniforms.home.value=g?.ceremony||g?.half===1?1:0
    burst.visible=age.value<4.9&&!!(g?.ceremony||g?.phase==='result'&&(g.play?.homer||g.play?.insideHomer))
    showpiece.visible=!!g?.ceremony||!!((g?.play?.homer||g?.walkoff)&&g.phase==='result'&&g.half===1)
    if(showpiece.visible)material.uniforms.age.value=g.age
  }
}

// Thin, wind-driven showers appear as a front crosses a humid park.
// Each segment wraps in the shader, keeping the buffer static.
export function showers(root,team){
  if(!['arctic','island','coast','tropical','forest','lake','bayou','bay'].includes(team.biome))return ()=>0
  const rnd=random(team.seed+61),points=[]
  for(let i=0;i<9500;i++){
    const x=rnd()*182-91,z=rnd()*167-139,y=rnd()*43
    points.push(x,y,z,x+.025,y-.165,z-.007)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const time={value:0},strength={value:0}
  const rain=new T.LineSegments(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,strength},
    vertexShader:`uniform float time;varying float fade;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-time*11.,43.);
        if(p.y>42.7)p.y-=43.;
        p.x+=sin(time*.35+p.z*.03)*1.9;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        fade=smoothstep(3.,13.,-eye.z)*(1.-smoothstep(70.,115.,-eye.z))*smoothstep(0.,1.,p.y);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`uniform float strength;varying float fade;
      void main(){gl_FragColor=vec4(.78,.85,.98,fade*strength);}`
  }))
  root.add(rain)
  const pools=new T.InstancedMesh(new T.CircleGeometry(1,24),new T.MeshStandardMaterial({
    transparent:true,depthWrite:false,roughness:.09,metalness:.27,color:'#82a4b4'
  }),12)
  const shape=new T.Object3D()
  for(let i=0;i<12;i++){
    const side=i%2?1:-1,depth=2+Math.floor(i/2)*4.1
    shape.rotation.set(-Math.PI/2,0,side*.77+.18*Math.sin(i*43))
    shape.scale.set(.52+.33*Math.cos(i*32),.18+.12*Math.sin(i*25),1)
    shape.position.set(side*(depth+2.1+.6*Math.sin(i*13)),.018,-depth)
    shape.updateMatrix();pools.setMatrixAt(i,shape.matrix)
  }
  root.add(pools)
  let previous=0,water=0
  return (t,cloud,economy)=>{
    rain.visible=cloud>.69&&!economy
    time.value=t
    strength.value=Math.min(.36,Math.max(0,cloud-.69)*1.5)
    const rate=strength.value/.36
    if(t<previous)water=0
    const dt=Math.max(0,Math.min(t-previous,.25))
    water=Math.max(0,Math.min(1,water+dt*(rate*.105-.008)))
    previous=t
    pools.visible=!economy&&water>.06
    pools.material.opacity=water*(.42+.035*Math.sin(t*8))
    return Math.max(rate,water*.77)
  }
}

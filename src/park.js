import * as T from 'three'
import { fence } from './data/teams.js'
import { bases,canvasTex,field,direction,random } from './ground.js'

const PI=Math.PI
export const times=['Golden hour','Day game','Night game']
export function ballpark(team,time){
  const root=new T.Group(), rng=random(team.seed), night=time===2
  const hue=team.primary, dark='#12263a', white='#fffcdb'
  const V=T.Vector3, v=(...a)=>new V(...a)
  const {biome:b,seed,id}=team
  const sunset=time===0
  const water=['lake','bay','river','tropical','bayou','coast','island'].includes(b)
  const dry=['badlands','desert','red-earth'].includes(b)
  const mountains=['mountain','arctic','island','forest','badlands'].includes(b)||['WA','OR','NC'].includes(id)
  const city=['urban','city','lake','bay','river'].includes(b)||['WA','CA','GA','FL','NV','TX','NJ'].includes(id)
  const skyTop=['#2561ac','#168be0','#041127'][time]
  const horizon=['#ffb087','#c5efff','#31486e'][time]
  const sun=v(sunset?-.32:.5,sunset?.115:.65,-1).normalize()
  const sky=new T.Mesh(new T.SphereGeometry(520,48,24),new T.ShaderMaterial({
    uniforms:{hi:{value:new T.Color(skyTop)},lo:{value:new T.Color(horizon)},sun:{value:sun},night:{value:night?1:0},offset:{value:seed%174}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform vec3 lo,hi,sun;uniform float night,offset;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(dir);float y=max(d.y,0.); float s=max(0.,dot(d,sun));
        vec3 c=mix(lo,hi,smoothstep(.0,.44,y));
        vec2 p=d.xz/(y+.085)*1.55+offset;
        float cloud=noise(p)*.51+noise(p*2.1)*.26+noise(p*4.13)*.135+noise(p*8.)*.064+noise(p*16.)*.03;
        c=mix(c,mix(vec3(1.,.89,.8),vec3(.13,.18,.34),night),smoothstep(.49,.72,cloud)*.5*smoothstep(.01,.08,y));
        c+=vec3(1.,.71,.4)*(pow(s,18.)*.44+pow(s,290.)*.75+smoothstep(.99973,.99985,s)*3.)*(1.-night);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  root.add(sky)
  root.add(new T.HemisphereLight(night?0xd4e5ff:0xfff6e4,night?0x5e7296:0xba9784,night?1.63:1.95))
  const key=new T.DirectionalLight(night?0xe1f1ff:sunset?0xffdeb0:0xfff8e7,night?1.6:2.05)
  key.position.set(-34,night?65:sunset?35:74,25)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:.5,far:165})
  key.shadow.normalBias=.012
  key.shadow.bias=-.0002
  root.add(key)
  const rim=new T.DirectionalLight(sunset?0xffb267:0xc5deff,1.3)
  rim.position.set(10,20,-60);root.add(rim)
  // Static details are grouped by primitive so the crowd and railings cost a few draws.
  const batches=new Map(), temp=new T.Object3D()
  const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,12),
    spire:new T.ConeGeometry(.5,1,8),rock:new T.DodecahedronGeometry(.5),head:new T.IcosahedronGeometry(.5,0),
    mesa:new T.CylinderGeometry(.31,.5,1,9),lit:new T.BoxGeometry()}
  function put(type,color,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    if(!batches.has(type))batches.set(type,[])
    temp.rotation.set(rx,ry,rz,'YXZ');temp.position.set(x,y,z);temp.scale.set(w,h,d)
    temp.updateMatrix()
    batches.get(type).push([temp.matrix.clone(),color])
  }
  const box=(...a)=>put('box',...a)
  const cylinder=(c,x,y,z,w,h)=>put('round',c,x,y,z,w,h,w)
  function beam(color,from,to,width){
    const a=v(...from),dest=v(...to),center=a.clone().lerp(dest,.5)
    temp.position.copy(center);temp.scale.set(width,a.distanceTo(dest),width)
    temp.quaternion.setFromUnitVectors(v(0,1,0),dest.sub(a).normalize())
    temp.updateMatrix();batches.get('box').push([temp.matrix.clone(),color])
  }
  function sign(x,y,z,w,h,angle,texture){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}))
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m)
  }
  root.add(field(team))
  for(let i=1;i<=3;i++)box('#fff9ea',bases[i][0],.055,bases[i][1],.51,.11,.51,PI/4)
  box(white,0,.235,-18.44,.61,.05,.15)
  put('mesa','#be754c',0,.103,-18.44,4.78,.21,4.78)
  const plate=new T.Shape()
  plate.moveTo(0,-.21);plate.lineTo(-.22,0);plate.lineTo(-.22,.22);plate.lineTo(.22,.22);plate.lineTo(.22,0);plate.closePath()
  const plateMesh=new T.Mesh(new T.ShapeGeometry(plate),new T.MeshBasicMaterial({color:0xfffafa,side:T.DoubleSide}))
  plateMesh.rotation.x=-PI/2;plateMesh.position.y=.012;root.add(plateMesh)
  const seats=['#234363','#294057','#20304b','#266568','#335270'][seed%5]
  const people=['#eeeae3','#d6412b','#dd9d36','#cee0ee','#4b6491','#231f29',hue,hue,'#f2f4ee','#2f4966','#3f425d']
  const skin=['#9b6341','#ddb084','#864834','#f3c3a0']
  const adTexts=['SLB  /  BASEBALL','NORTHLINE','HOME OF THE '+team.nickname.toUpperCase(),'FIELDHOUSE','DIAMOND  50',team.city.toUpperCase(),'STATE LEAGUE','NIGHT OWL']
  const banners=adTexts.map((txt,i)=>canvasTex(768,96,ctx=>{
    ctx.fillStyle=[dark,'#19405a',hue,'#92283b','#084d4e',dark,'#3863a6','#282341'][i]
    ctx.fillRect(0,0,768,96);ctx.fillStyle=i===2?dark:'white'
    ctx.font='italic 900 65px "Barlow Condensed",sans-serif';ctx.textAlign='center';ctx.fillText(txt,384,70,704)
  }))
  function stand(x,z,rot,w,count,baseY,roof=false){
    const cs=Math.cos(rot),sn=Math.sin(rot)
    const at=(s,h,r)=>[x+s*cs-r*sn,baseY+h,z-s*sn-r*cs]
    const block=(c,s,h,r,width,height,depth)=>box(c,...at(s,h,r),width,height,depth,rot)
    block('#394258',0,-.8,0,w,1.6,1)
    for(let row=0;row<count;row++){
      const y=row*.57, back=row*.91
      block(seats,0,y-.24,back,z>13?w+back*.23:w,.6,1)
      for(let s=-w/2+.6;s<w/2-.35;s+=.73){
        const close=z>13
        if(rng()<.11||(!close&&Math.abs(s)<.76))continue
        const h=.48+rng()*.34
        const loc=at(s,y+h*.46,back)
        const shirt=people[Math.floor(rng()*people.length)],face=skin[Math.floor(rng()*4)]
        if(close){
          put('rock',shirt,...loc,.55,h*1.26,.42,rot)
          put('rock',face,...at(s,y+h+.085,back),.26,.32,.27)
          put('rock',rng()<.35?hue:'#19273c',...at(s,y+h+.19,back),.31,.18,.32)
          block(dark,s,y+h+.165,back-.14,.235,.037,.2)
          for(const side of [-1,1]){
            put('rock',shirt,...at(s+side*.22,y+h*.7,back),.17,.26,.22)
            put('round',face,...at(s+side*.22,y+h*.44,back-.04),.116,.28,.11,rot,.32)
          }
        }else{
          box(shirt,...loc,.44,h,.39,rot)
          put('head',face,...at(s,y+h+.105,back),.28,.31,.29)
        }
      }
    }
    const y=count*.57
    block('#8193a2',0,y+.45,count*.91,w,.9,.4)
    block(hue,0,y+.65,count*.91,w,.26,.45)
    if(roof){
      for(let s of [-w*.44,w*.44])block(dark,s,y+1.6,count*.88,.24,6,.24)
      block(dark,0,y+4.4,count*.6,w,.55,count*.74)
      block('#e3dcca',0,y+4.45,count*.2,w,.54,.34)
      put('lit','#fff3cb',...at(0,y+4,count*.26),w*.87,.15,.15,rot)
    }
  }
  for(let i=-12;i<12;i++){
    const a=direction(i*PI/48,fence(team,i*PI/48)),end=direction((i+1)*PI/48,fence(team,(i+1)*PI/48))
    const x=(a[0]+end[0])/2,z=(a[1]+end[1])/2
    const w=Math.hypot(end[0]-a[0],end[1]-a[1]),rot=-Math.atan2(end[1]-a[1],end[0]-a[0])
    const h=team.wall, cs=Math.cos(rot),sn=Math.sin(rot)
    box('#143c40',x,h/2-.5,z,w+.15,h+1,.5,rot)
    box('#ffcb43',x,h,z,w+.16,.14,.54,rot)
    const marker=i===-12||i===11||i===0
    const ad=marker?canvasTex(384,96,c=>{
      c.fillStyle='#143c40';c.fillRect(0,0,384,96);c.fillStyle='white';c.textAlign='center'
      c.font='bold 85px sans-serif';c.fillText(team.dims[i===0?1:i<0?0:2],192,80)
    }):banners[(i+12+seed)%8]
    sign(x+sn*.27,h*.53,z+cs*.27,w*.95,marker?2:1.3,rot,ad)
    if(Math.abs(i+.5)>2 && (Math.abs(i+.5)>6 || (i+seed)%4!==0))
      stand(x-sn*1.75,z-cs*1.75,rot,w+.5,6+(seed+Math.abs(i))%9,h,seed%3===1&&Math.abs(i)>7)
  }
  for(let s of [-1,1]){
    const [px,pz]=direction(s*PI/4,fence(team,s*PI/4))
    cylinder('#ffce18',px,11,pz,.29,22)
    for(let r=0;r<32;r++)box('#fecb22',px-s*.45,5+r*.5,pz-.4,1.2,.072,.08,-s*PI/4)
    const endX=s*(12.5+8.5*8.18),endZ=6-8.5*8.18
    const length=Math.hypot(endX-px,endZ-pz)
    const corner=Math.atan2(-s*(endZ-pz),s*(endX-px))
    box('#143c40',(endX+px)/2,1.14,(endZ+pz)/2,length+.35,2.31,.54,corner)
    box('#ffcb43',(endX+px)/2,2.31,(endZ+pz)/2,length+.35,.12,.57,corner)
    stand((endX+px)/2-Math.sin(corner)*2,(endZ+pz)/2-Math.cos(corner)*2,corner,length,10,2.3)
    for(let i=0;i<9;i++){
      const x=s*(12.5+i*8.18),z=6-i*8.18,rot=-s*3*PI/4
      box('#163a3f',x,1,z,11.65,2.1,.6,rot)
      sign(x-.26*s,1,z-.26,11.45,1.42,rot,banners[(seed+i)%8])
      const seatsY=i<3?3.5:2.1
      if(i<3)box('#182539',x+s,3.15,z+1,11.63,.43,4,rot)
      stand(x+s*1.65,z+1.65,rot,11.75,17,seatsY)
      if(i<6)stand(x+s*12.2,z+12.2,rot,11.75,13,14,seed%2===1||i<3)
    }
  }
  for(let i=-3;i<=3;i++){
    const rot=-i*PI/14, x=Math.sin(rot)*14,z=Math.cos(rot)*14
    box(dark,x,1.04,z,3.34,2.1,.56,rot+PI)
    box('#435b62',x,2.12,z,3.34,.12,.64,rot+PI)
    sign(x*.979,1.24,z*.979,3.08,.54,rot+PI,banners[(i+8)%8])
    stand(x*1.065,z*1.065,rot+PI,3.52,19,2.14,true)
  }

  const cf=fence(team,0)
  const boardX=((seed%3)-1)*12,boardZ=-cf-8
  const boardY=12+seed%5
  const boardW=26+seed%8
  box('#0a2932',boardX,5,boardZ+.1,boardW,10,1)
  for(let s of [-1,1])box(dark,boardX+s*9,7,boardZ,1,15,1)
  box('#10202c',boardX,boardY,boardZ,boardW+1,13,1.1)
  box(hue,boardX,boardY+6.4,boardZ,boardW+1,.38,1.3)
  let boardCtx
  const board=canvasTex(1024,416,c=>{boardCtx=c})
  root.userData.board=(away,home,score=[0,0],inning=1)=>{
    const c=boardCtx
    c.fillStyle='#081826';c.fillRect(0,0,1024,416);c.textAlign='center'
    c.fillStyle=hue;c.fillRect(0,0,1024,100);c.fillStyle=dark;c.font='italic 900 72px "Barlow Condensed"'
    c.fillText(team.stadium.toUpperCase(),512,74,972)
    c.fillStyle='#fef9e6';c.font='italic 900 130px "Barlow Condensed"'
    c.fillText(away?away.id+'     '+score[0]+'   -   '+score[1]+'     '+home.id:team.nickname.toUpperCase(),512,268,966)
    c.fillStyle=hue;c.font='700 52px "Barlow"';c.fillText(away?'INNING   '+inning+'    /    STATE LEAGUE':team.state.toUpperCase()+'   /   SLB',512,372,950)
    board.needsUpdate=true
  }
  root.userData.board()
  sign(boardX,boardY,boardZ+.59,boardW,12,0,board)
  for(let i=-1;i<=1;i++){
    cylinder('#bcc9ce',boardX+i*9,boardY+9,boardZ,.15,7)
    put('lit',i?hue:white,boardX+i*9+1.45,boardY+11.55,boardZ,2.9,1.5,.12)
  }
  const lamp=canvasTex(128,128,c=>{
    let grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#fffbe9');grad.addColorStop(.22,'#fff4caa0');grad.addColorStop(1,'#ffefae00')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  for(const s of [-1,1])for(const [d,z] of [[47,-11],[89,-62],[51,-122],[30,32]]){
    const x=d*s,h=33+seed%6
    cylinder('#536579',x,h/2,z,.64,h)
    for(let i=0;i<9;i++){
      beam('#8293a2',[x-1,h-i*3,z],[x+1,h-(i+1)*3,z],.15)
      beam('#8293a2',[x+1,h-i*3,z],[x-1,h-(i+1)*3,z],.15)
    }
    const rot=Math.atan2(-x,-z-12)
    box('#40505b',x,h,z,11,4.9,.65,rot)
    for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++){
      put('lit',time===1?'#c0ced8':'#fffff3',x+Math.cos(rot)*i*.94+Math.sin(rot)*.4,h+j*.87,z-Math.sin(rot)*i*.94+Math.cos(rot)*.4,.76,.69,.24,rot)
    }
    if(time!==1){
      const glow=new T.Sprite(new T.SpriteMaterial({map:lamp,blending:T.AdditiveBlending,opacity:night?.83:.53,depthWrite:false,fog:false}))
      glow.scale.set(28,17,1);glow.position.set(x+Math.sin(rot)*1.2,h,z+Math.cos(rot)*1.2);root.add(glow)
    }
  }
  box(water?'#3d849e':dry?'#b47c52':'#45643c',0,-2,-100,610,2,530)
  // Contiguous ridges with broken snowlines and foothills behind the outfield.
  if(dry)for(let i=0;i<30;i++){
    const h=12+rng()*32
    put('mesa',['#a96143','#c27956','#994c3f'][i%3],(rng()-.5)*620,h*.45-4,-205-rng()*92,35+rng()*84,h,66,rng()*3)
  }
  if(mountains||!city&&!dry){
    const geo=new T.BufferGeometry(),xyz=[],colors=[],indices=[]
    const phase=rng()*6.28,cols=260,rows=34
    const base=new T.Color(b==='island'?'#1f604c':'#2b3e60'),ice=new T.Color('#dfe6ee')
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=(i-cols/2)*2.8,z=-173-j*4.4
      const crest=19+3*Math.sin(x*.056+phase)+1.4*Math.cos(x*.113)
      const u=x+Math.cos(j*.34+phase)*3+j*.58
      const slope=1-Math.abs(j-crest)/14
      const ridge=52+10*Math.sin(u*.055+phase)+6*Math.sin(u*.13)+4*Math.sin(u*.32+phase)
      const y=(ridge*Math.max(0,slope)+rng()*3+3*Math.sin(u*.25+j*.3))*(mountains?1:.34)-3
      xyz.push(x,y,z)
      const snow=b==='island'||dry?0:Math.max(0,Math.min(1,(y-48-5*Math.sin(x*.37)-rng()*5)*.18))
      colors.push(...base.clone().lerp(ice,snow).toArray())
      const n=j*(cols+1)+i
      if(i&&j)indices.push(n-cols-2,n-cols-1,n-1,n-1,n-cols-1,n)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})))
  }
  if(city){
    for(let i=0;i<52;i++){
      const x=(rng()-.5)*344,z=-161-rng()*48,w=5+rng()*11,h=6+rng()*23+(i%11===0?11:0)
      box(['#28425d','#51627b','#384863','#445580'][i%4],x,h/2-1,z,w,h,11)
      box('#293748',x,h,z,w*.7,2,8)
      if(i%4===0)cylinder(dark,x,h+4,z,.25,12)
      for(let k=1;k<h/2;k++)for(let j=-1;j<=1;j++)if(rng()>.35)
        put('lit',night||sunset&&rng()>.76?'#ffd184':'#7094b0',x+j*w*.29,k*2-1,z+5.6,w*.2,.7,.1)
    }
  }
  for(let i=0;i<185;i++){
    const a=rng()*2.2-1.1,[x,z]=direction(a,143+rng()*23)
    const h=5+rng()*13
    if(dry){
      put('rock','#955b45',x,1,z,h,.63*h,h,2*rng());continue
    }
    if(b==='prairie'&&i%4!==0)continue
    cylinder('#574636',x,h*.4,z,.48,h*.92)
    if(['tropical','island'].includes(b)||id==='CA'||id==='SC'){
      for(let j=0;j<7;j++){
        const rot=j*2*PI/7
        put('rock','#217345',x+Math.sin(rot)*2,h*.85,z+Math.cos(rot)*2,1.6,.9,6,rot,.29)
      }
    }else if(mountains||['ME','VT','OR'].includes(id)){
      for(let j=0;j<3;j++)put('spire',j%2?'#215440':'#1d4b3f',x,h*(.38+j*.19),z,h*(.62-j*.09),h*.61,h*.58)
    }else put('rock',['#316648','#497b37','#285740'][i%3],x,h*.51,z,h*.66,h*.86,h*.7)
  }
  // Landmarks framed just outside the batter's eye.
  const x=(seed%2?1:-1)*(34+seed%11),z=-146
  if(['WA','NY','IL','NV','GA','TN','MN','NJ'].includes(id)){
    const h=33+seed%7
    put('mesa','#bac0c6',x,h/2,z,5,h,5)
    cylinder('#bdc6d1',x,h+5,z,.6,23)
    if(['WA','NV'].includes(id)){
      put('mesa','#bec3cc',x,h-5,z,17,5,17)
      cylinder('#263f55',x,h-3,z,14,2)
      cylinder(white,x,h-1,z,18,1)
    }else for(let i=0;i<4;i++)box('#9c9794',x,h*.51-i*6,z,5+i*4,h-i*12,9)
  }else if(id==='MO'){
    for(let i=0;i<24;i++){
      const p=j=>[x+Math.cos(j*PI/24)*25,Math.sin(j*PI/24)*57,z]
      beam('#dee4e6',p(i),p(i+1),2.5)
    }
  }else if(water&&seed%3!==0){
    put('mesa','#f6ead8',x,14,z,9,31,9)
    for(let i=0;i<3;i++)cylinder('#b63339',x,7+8*i,z,8.2-i*.87,3.4)
    cylinder(dark,x,29.5,z,8,1);put('lit','#ffefae',x,32,z,4.4,4,4.4)
    put('spire','#b3443d',x,35,z,8,4,8)
  }else if(water||id==='WV'||id==='CO'){
    const c=id==='CA'?'#b04532':'#46647c'
    box(c,0,17,z,205,2,6)
    for(let s of [-1,1]){
      box(c,s*48,22,z,2,48,6)
      for(let j=0;j<16;j++)beam(c,[s*48,45,z],[s*(j*6),17,z],.32)
    }
  }else if(b==='prairie'||b==='rolling'){
    for(let i=-2;i<=2;i++){
      const dx=i*47,y=32+rng()*16
      cylinder('#dadbd5',dx,y/2,-158,.9,y)
      for(let j=0;j<3;j++){
        const a=i+2*PI*j/3
        beam('#f7efe4',[dx,y,-157],[dx+Math.cos(a)*16,y+Math.sin(a)*16,-157],.82)
      }
    }
  }else{
    for(let i=0;i<4;i++)cylinder(dark,x+(i%2?3:-3),16,z+(i>1?3:-3),.6,34)
    cylinder(hue,x,31,z,12,9);put('spire','#747679',x,37,z,14,5,14)
    sign(x,31,z+6.1,7,5,0,canvasTex(128,96,c=>{c.fillStyle=hue;c.fillRect(0,0,128,96);c.fillStyle=dark;c.font='900 82px "Barlow Condensed"';c.textAlign='center';c.fillText(id,64,78)}))
  }
  for(const [shape,batch] of batches){
    const mesh=new T.InstancedMesh(shapes[shape],shape==='lit'?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),batch.length)
    for(let i=0;i<batch.length;i++){
      mesh.setMatrixAt(i,batch[i][0]);mesh.setColorAt(i,new T.Color(batch[i][1]))
    }
    root.add(mesh)
  }
  root.userData.fog=new T.FogExp2(night?'#152641':sunset?'#e2a891':'#acd9f5',night?.0037:.00335)
  return root
}
export function dispose(group){
  const maps=new Set()
  group.traverse(o=>{
    if(o.isInstancedMesh||o.isLight)o.dispose?.()
    if(o.geometry&&!o.isSprite)o.geometry.dispose()
    if(o.material?.map)maps.add(o.material.map)
    if(o.userData.noise)maps.add(o.userData.noise)
    o.material?.dispose()
  })
  maps.forEach(t=>t.dispose())
  group.removeFromParent()
}

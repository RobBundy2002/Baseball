import {parkGlass,bowlSeats,wallVinyl,diamondHardware} from './park-finish.js'
import {grandstand,sectionSigns} from './grandstand.js'
import {canopyTravel,slidingRoof} from './park-canopy.js'
import {chugach} from './alaska.js'
import {volcano,newYork} from './state-skylines.js'
import {cap,deck,design,harbor} from './data/parks.js'
import {seating,videoWall,rearRail,towerX,signApron} from './video-wall.js'
import {passingScene} from './passing-scene.js'
import {horizon as buildSkyline,panorama,landscape} from './park-horizon.js'
import {sidelines} from './park-sidelines.js'
import {nightLights,breeze,foliage} from './park-lights.js'
import {districtLife} from './neighborhood.js'
import {entrance} from './park-arrival.js'
import {parkPieces} from './park-pieces.js'
import {roofMascot} from './park-mascot.js'
import * as T from 'three'
import {weatherRoof,improvements} from './park-season.js'
import {parkEvents} from './park-events.js'
import {populate} from './crowd.js'
import {parkPeople} from './park-people.js'
import {cityView,cityModel} from './city.js'
import {nationalColors} from './colors.js'
import {chapel} from './chapel.js'
import {groundsTerrace} from './grounds-terrace.js'
import {ridgelines,blueRidgeSky} from './ridgelines.js'
import {streetscape} from './streetscape.js'
import {broadleafCrown,coniferCrown} from './tree-geometry.js'
import {waterfront} from './riverfront.js'
import {blueprint,celebration,sunCycle,showers} from './park-venue.js'
import {boardReplay,scoreboard,sponsorPanels,parkSponsors,ribbonFeed} from './stadium-graphics.js'
import { fence } from './data/teams.js'
import { canvasTex,field,direction,random,foulTerritory } from './ground.js'

const PI=Math.PI
export const times=['Golden hour','Day game','Night game']
export function ballpark(team,time,density=16){
  const root=new T.Group(), rng=random(team.seed), night=time===2
  const hue=team.primary, dark='#12263a', white='#fffcdb'
  const V=T.Vector3, v=(...a)=>new V(...a)
  const {biome:b,seed,id}=team
  const sunset=time===0
  const plan=blueprint(team)
  const {alpine,dry}=landscape(team)
  const water=waterfront(id)
  const scene=panorama(team)
  const skyTop=[scene.sky[0],'#168be0','#030b24'][time]
  const horizon=[scene.sky[1],scene.sky[2],scene.palette==='neon'?'#842963':'#324975'][time]
  const sun=v(sunset?-.32:.5,sunset?.115:.65,-1).normalize()
  const sky=new T.Mesh(new T.SphereGeometry(520,48,24),new T.ShaderMaterial({
    uniforms:{hi:{value:new T.Color(skyTop)},lo:{value:new T.Color(horizon)},sun:{value:sun},night:{value:night?1:0},offset:{value:seed%174},
      drift:{value:new T.Vector2()},cover:{value:0},polar:{value:scene.polar?1:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform vec3 lo,hi,sun;uniform float night,offset,cover,polar;uniform vec2 drift;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(dir);float y=max(d.y,0.); float s=max(0.,dot(d,sun));
        vec3 c=mix(lo,hi,smoothstep(.0,.44,y));
        vec2 p=d.xz/(y+.085)*1.55+offset+drift;
        float cloud=noise(p)*.51+noise(p*2.1)*.26+noise(p*4.13)*.135+noise(p*8.)*.064+noise(p*16.)*.03;
        vec3 moisture=mix(vec3(1.,.89,.8),vec3(.55,.64,.72),cover);
        c=mix(c,mix(moisture,vec3(.13,.18,.34),night),smoothstep(.45,.72,cloud+cover*.135)*.68*smoothstep(.01,.08,y));
        c+=vec3(1.,.71,.4)*(pow(s,18.)*.44+pow(s,290.)*.75+smoothstep(.99973,.99985,s)*3.)*(1.-night);
        c+=vec3(.37,.106,.032)*pow(s,12.)*exp(-abs(d.y)*8.)*(1.-cover)*(1.-night)*exp(-abs(sun.y)*12.);
        if(night>.02){
          vec2 skyUV=d.xy/(.2+abs(d.z));
          float star=hash(floor(skyUV*340.+offset));
          c+=vec3(smoothstep(.99925,1.,star)*smoothstep(.12,.42,y))*(1.-cover)*night;
          vec3 moon=normalize(vec3(-.46+.06*sin(offset),.35+.04*sin(drift.x*.15),-1.));
          float alignment=max(0.,dot(d,moon));
          float lunar=night*(1.-smoothstep(.43,.72,cloud+cover*.145));
          c+=vec3(.24,.33,.53)*pow(alignment,270.)*.32*lunar;
          c=mix(c,vec3(.89,.94,1.),smoothstep(.99974,.99982,alignment)*lunar);
          if(polar>.5){
            float wave=d.x*6.+drift.x*.28;
            float v=y-.29-.05*sin(wave)-.055*sin(wave*1.83);
            float sheet=exp(-abs(v)*9.)*smoothstep(-.04,.03,v);
            float filaments=.42+.72*noise(vec2(wave*23.,v*1.8));
            c+=mix(vec3(.025,.75,.39),vec3(.33,.062,.55),smoothstep(.01,.21,v))*sheet*filaments*night*(1.-.63*cover);
          }
        }
        ${id==='VA'?blueRidgeSky:''}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  root.add(sky)
  const fill=new T.HemisphereLight(night?0xd4e5ff:0xfff6e4,night?0x5e7296:0xba9784,night?1.63:1.95)
  root.add(fill)
  const key=new T.DirectionalLight(night?0xe1f1ff:sunset?0xffdeb0:0xfff8e7,night?1.6:2.05)
  key.position.set(-34,night?65:sunset?35:74,25)
  key.castShadow=true
  key.shadow.mapSize.set(density*128,density*128)
  Object.assign(key.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:.5,far:165})
  key.shadow.radius=night?3.1:sunset?2.45:1.65
  key.shadow.normalBias=night?.009:.006
  key.shadow.bias=-.0002
  root.add(key)
  const rim=new T.DirectionalLight(sunset?0xffb267:0xc5deff,1.3)
  rim.position.set(10,20,-60);root.add(rim)
  if(night||sunset)root.userData.floodShadows=nightLights(root,key,rim,sunset)
  const wind={value:new T.Vector2()}
  // Static details are grouped by primitive so the crowd and railings cost a few draws.
  const batches=new Map(), temp=new T.Object3D()
  const shapes={shell:new T.SphereGeometry(.5,16,10),box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,32),
    globe:new T.SphereGeometry(.5,24,14),spire:new T.ConeGeometry(.5,1,8),rock:new T.DodecahedronGeometry(.5),
    leaf:broadleafCrown(density),needle:coniferCrown(density),
    mesa:new T.CylinderGeometry(.31,.5,1,9),lit:new T.BoxGeometry()}
  {
    const front=new T.Shape()
    front.moveTo(-.5,0);front.lineTo(.5,0);front.lineTo(0,1);front.closePath()
    shapes.pediment=new T.ExtrudeGeometry(front,{depth:1,bevelEnabled:false}).translate(0,0,-1)
  }
  if(id==='VA'){
    const profile=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24)
    shapes.bell=profile([[0,0],[.51,0],[.51,.065],[.42,.15],[.34,.37],[.31,.78],[.32,.82],[.29,.9],[.22,.96],[0,1]])
    shapes.coat=profile([[0,0],[.47,.01],[.41,.19],[.31,.59],[.39,.93],[.29,.985],[0,1]])
    shapes.cupola=new T.SphereGeometry(.5,56,18,0,2*PI,0,PI/2)
    shapes.drum=new T.CylinderGeometry(.5,.5,1,48)
  }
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
  function sign(x,y,z,w,h,angle,texture,led=false){
    // Keep distant graphics separate from their backing even on lower
    // precision depth buffers when viewed from home plate.
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
      map:texture,fog:!led,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
    }))
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m);return m
  }
  const turf=field(team,density)
  root.add(turf)
  diamondHardware(root,team)
  box(white,0,.235,-18.44,.61,.05,.15)
  const plate=new T.Shape()
  plate.moveTo(0,-.21);plate.lineTo(-.22,0);plate.lineTo(-.22,.22);plate.lineTo(.22,.22);plate.lineTo(.22,0);plate.closePath()
  const border=new T.Mesh(new T.ShapeGeometry(plate),new T.MeshLambertMaterial({color:'#342b29',side:T.DoubleSide}))
  border.rotation.x=-PI/2;border.position.y=.007;border.scale.setScalar(1.074);root.add(border)
  // Rubber takes the stadium light and scuffs darken toward the bevel.
  const rubber=canvasTex(384,384,(c,w,h)=>{
    const rng=random(team.seed+19)
    c.fillStyle='#e8e2d2';c.fillRect(0,0,w,h)
    for(let i=0;i<2400;i++){
      const x=rng()*w,y=rng()*h,edge=Math.min(x,w-x,y,h-y)
      c.fillStyle=edge<16?'#76432551':'#73513524'
      c.fillRect(x,y,1+rng()*4,1+rng()*2)
    }
    for(let j=0;j<36;j++){
      const x=rng()*w,y=rng()*h
      c.strokeStyle='#734d3329';c.lineWidth=1+rng()*4
      c.beginPath();c.moveTo(x,y);c.lineTo(x+6+rng()*40,y-10-rng()*46);c.stroke()
    }
  })
  const face=new T.ShapeGeometry(plate)
  const coords=face.attributes.position
  for(let i=0;i<coords.count;i++)face.attributes.uv.setXY(i,coords.getX(i)/.44+.5,coords.getY(i)/.43+.49)
  const plateMesh=new T.Mesh(face,new T.MeshLambertMaterial({map:rubber,side:T.DoubleSide}))
  plateMesh.receiveShadow=true
  plateMesh.rotation.x=-PI/2;plateMesh.position.y=.012;root.add(plateMesh)
  const seats=team.customPark?.seats|| (team.historic?'#204c37':['#234363','#294057','#20304b','#266568','#335270'][seed%5])
  const chairs=bowlSeats(root,team,seats)
  const people=['#fff5e5','#aa3142','#e1a349','#aabbc9','#4b6491','#253548',hue,hue,'#f2f4ee','#263c56','#809a9d',hue,'#324467','#ddd7c9']
  const skin=['#9b6341','#ddb084','#864834','#f3c3a0','#643c31','#bb7954','#df9970']
  const banners=sponsorPanels(team),ribbon=ribbonFeed(team,plan)
  // A single closed wall runs from the left pole to the right, around the
  // bullpens, along the dugouts and through the arc behind home plate.
  const wall=[],aisles=[],fans=[],dugouts=[],pens=[]
  const cf=fence(team,0)
  const site=cityView(team,cf,plan.side)
  let signal
  const {screen,ads,open,terrace}=seating(team),{w:boardW,h:boardH,y:boardY,point}=screen
  const {stakes}=team.customPark??design(id,team.historic)
  const wallColor=({lodge:'#174333',forge:'#26374a',clock:'#254a44',mission:'#633b36',sail:'#104665',bridge:'#193254',garage:'#343841',barn:'#532c30',silo:'#284850'})[plan.style]||'#143c40'
  const foam=[],quads=[],padUV=[]
  const pressure={value:new T.Vector4()}
  const sections=24,curve=6,straight=8,backstop=8
  const radius=foulTerritory(team)
  const node=(x,z,height,depth,base,zone)=>{
    const distance=Math.hypot(x,z+49)
    wall.push({x,z,height,depth,base,zone,dx:x/distance,dz:(z+49)/distance})
  }
  for(let i=0;i<sections;i++){
    const a=(i/sections-.5)*PI/2
    node(...direction(a,fence(team,a)),cap(team,i),2.2,cap(team,i)+.2,'fence')
  }
  // Quarter-circle returns keep the seats continuous past each foul pole.
  const firstLeft=sections+curve+straight+backstop
  // Reserve the infield fascia on the two foul lines. Years are saved in
  // the league yearbook, so they also appear on ordinary game days.
  const victories=team.universeCity?.champs||[]
  const honors=team.affiliateLevel?[]:victories.slice(-straight*2).reverse().map(year=>
    canvasTex(1024,96,(ctx,w,h)=>{
      ctx.fillStyle=team.primary;ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#ffc862';ctx.fillRect(0,0,w,5);ctx.fillRect(0,h-5,w,5)
      for(const x of [58,w-58]){
        ctx.beginPath()
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5,r=k%2?15:34
          ctx.lineTo(x+Math.sin(a)*r,h/2-Math.cos(a)*r)
        }
        ctx.fill()
      }
      ctx.textAlign='center';ctx.fillStyle='#fff5d7';ctx.font='italic 900 69px "Barlow Condensed"'
      ctx.fillText(year+'   STATES CUP CHAMPIONS',w*.5,72,w-206)
    }))
  function foulLine(s){
    const dist=fence(team,s*PI/4)
    const add=(u,w,h,d,y,zone)=>node(s*(u+w)/Math.SQRT2,(w-u)/Math.SQRT2,h,d,y,zone)
    for(let i=0;i<curve+straight;i++){
      const index=s===1?i:curve+straight-i
      if(index<curve||(s===-1&&index===curve)){
        const t=index/curve,end=cap(team,s===1?24:0)
        add(dist-radius+radius*Math.cos(t*PI/2),radius*Math.sin(t*PI/2),
          end+(1.65-end)*t,2.2+t*5.1,end+.2+(2.9-end)*t,'corner')
      }else{
        const t=(index-curve)/straight
        add((dist-radius)*(1-t),radius,t<.5?1.65:t>.89?2.04:1.14,7.3-Math.max(0,t-.5)*8.2,3.1-.72*t,'line')
      }
    }
  }
  foulLine(1)
  for(let i=0;i<backstop;i++){
    const theta=PI/4-i*PI/(2*backstop)
    node(radius*Math.sin(theta),radius*Math.cos(theta),2.04,3.2,2.38,'plate')
  }
  foulLine(-1)
  // Keep shared vertices at every section boundary. This closes the gaps
  // caused by rotating rectangular seating blocks independently at each bend.
  const vertices=[],tints=[],indices=[],palette=new Map()
  const tint=c=>{
    if(!palette.has(c))palette.set(c,new T.Color(c))
    return palette.get(c)
  }
  function panel(c,a,b,d,e){
    const k=vertices.length/3
    vertices.push(...a,...b,...d,...e)
    const {r,g,b:blue}=tint(c)
    for(let i=0;i<4;i++)tints.push(r,g,blue)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const leaves=[],travel=canopyTravel(team)
  const rowPitch=.86,rise=.51
  const edge=(a,y,offset=0)=>[a.x+a.dx*offset,y,a.z+a.dz*offset]
  const seat=(a,y,step)=>edge(a,a.base+y,a.depth+step)
  const distance=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2])
  const along=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f)
  const facing=(a,b)=>-Math.atan2(b[2]-a[2],b[0]-a[0])
  const masonry=team.historic?'#833e2c':['#733f32','#293d53','#27474b','#73503c'][seed%4]
  const signage=sectionSigns(root,team)
  const glazing=parkGlass(root,sky)
  const stands=grandstand(team,plan,{panel,beam,put,seat,night,sunset,pane:glazing.pane})
  for(let i=0;i<wall.length;i++){
    const a=wall[i],b=wall[(i+1)%wall.length]
    const out=i<sections,plate=a.zone==='plate'
    const A=edge(a,0),B=edge(b,0),len=distance(A,B),rot=facing(A,B)
    const [x,,z]=along(A,B,.5)
    const h=Math.min(a.height,b.height),n=[Math.sin(rot),Math.cos(rot)]
    const strip=(c,h1,r1,h2,r2)=>panel(c,seat(a,h1,r1),seat(b,h1,r1),seat(b,h2,r2),seat(a,h2,r2))
    const lineIndex=i>=firstLeft?i-firstLeft:i-sections-curve
    const dugout=a.zone==='line'&&lineIndex>0&&lineIndex<straight-1
    const pen=dugout&&((i>=firstLeft&&lineIndex>=4)||(i<firstLeft&&lineIndex<=3))
    if(!dugout||pen){
      if(out){
        // A continuous pad follows the surveyed wall. Keep this separate
        // from rigid seats and caps so only the foam yields on impact.
        const pads=Math.max(2,Math.round(len/(1.14+plan.bays*.041)))
        const offset=foam.length/3,cols=Math.ceil(len/.24),rows=Math.ceil(Math.max(a.height,b.height)/.26)
        for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
          const u=k/cols,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
          padUV.push(i*32+u*pads,j/rows)
          foam.push(x,(a.height+(b.height-a.height)*u+.35)*j/rows-.35,z)
          const m=offset+j*(cols+1)+k
          if(j&&k)quads.push(m-cols-2,m-cols-1,m,m-cols-2,m,m-1)
        }
      }else panel(plate?'#0c2430':'#183c3d',edge(a,-.35),edge(b,-.35),edge(b,b.height),edge(a,a.height))
      beam(out?'#ffcb43':plate?'#46636b':dark,edge(a,a.height),edge(b,b.height),.16)
    }
    // Keep bright sponsor artwork clear of the ball in both pitch cameras.
    const behindPlate=plate&&Math.abs(x)<1.6
    if(plate){
      const pad=(color,d,y,w,thick,t)=>box(color,x+n[0]*d,y,z+n[1]*d,w,thick,t,rot)
      // Keep the catcher's sightline dark, frame both camera-side corners.
      pad('#102337',.046,1,len-.014,2,.115)
      pad(hue,.09,1.94,len,.14,.13)
      pad('#ccad70',.12,1.81,len,.026,.074)
      pad('#091722',.11,.083,len,.17,.13)
      pad('#16212a',.107,1.75,len,.054,.083)
      pad('#405668',.132,.204,len,.025,.094)
      for(const k of [-1,0,1]){
        const f=.5+k/3
        box('#1a3547',...along(edge(a,.96,-.105),edge(b,.96,-.105),f),len/3-.025,1.56,.05,rot)
      }
      for(const y of [2.28,2.79])beam('#384754',edge(a,y,1.43),edge(b,y,1.43),.058)
      beam('#485766',edge(a,2,1.43),edge(a,2.81,1.43),.068)
      const bay=i-(firstLeft-backstop)
      // Two adjacent curved bays per screen, leaving the center dark.
      if([1,2,5,6].includes(bay)){
        const left=bay<4,part=bay-(left?1:5)
        const shift=(part?.5:-.5)*.018
        pad('#08111d',.175,1,len-.01,1.15,.095)
        const screen=sign(x+n[0]*.228+n[1]*shift,1,z+n[1]*.228-n[0]*shift,len-.036,1.035,rot,banners.atlas,true)
        banners.attach(screen,left?0:1,part)
      }
    }
    if(!plate&&(!dugout||pen)&&!behindPlate&&i!==sections/2-1){
      const marker=[0,6,12,18,23].includes(i)
      if(out){
        const retired=team.universeCity?.retired
        const plaques=[3,20,7,16,8,15,9,14,10,13,11,17]
        const retiredIndex=plaques.indexOf(i)
        if(retiredIndex>=0&&retired?.length>retiredIndex){
          const group=retired.filter((_,j)=>j%plaques.length===retiredIndex)
          const honor=canvasTex(1024,256,c=>{
            c.fillStyle='#0a2039';c.fillRect(0,0,1024,256);c.textAlign='center'
            c.strokeStyle='#e8b763';c.lineWidth=9;c.strokeRect(7,7,1010,242)
            const span=1024/group.length
            group.forEach((person,k)=>{
              c.fillStyle='#ffd379';c.font='italic 900 156px "Barlow Condensed"'
              c.fillText('#'+person.number,(k+.5)*span,155,span-26)
              c.fillStyle='white';c.font='bold 55px Barlow'
              c.fillText(person.name.toUpperCase(),(k+.5)*span,221,span-26)
            })
          })
          sign(x+n[0]*.086,h*.5,z+n[1]*.086,len*.93,Math.min(h*.79,len*.25),rot,honor)
        }
        // Individual foam panels hang from a continuous safety cap.
        const seams=Math.max(2,Math.round(len/(1.14+plan.bays*.041)))
        for(let k=1;k<seams;k++){
          const u=k/seams
          const low=along(edge(a,.04,-.013),edge(b,.04,-.013),u)
          const high=along(edge(a,a.height-.13,-.013),edge(b,b.height-.13,-.013),u)
          beam('#0c202a',low,high,.027)
        }
        beam('#102635',edge(a,.09,-.045),edge(b,.09,-.045),.15)
      }
      if(out&&h>4){
        for(let k=0;k<5;k++){
          const m=k/5
          beam('#0f2733',along(edge(a,.11),edge(b,.11),m),along(edge(a,a.height-.18),edge(b,b.height-.18),m),.075)
        }
        beam(team.secondary,edge(a,a.height-.32),edge(b,b.height-.32),.07)
      }
      // Keep the distance markers and leave the padding under the skyline
      // clear. The corner bays carry the remaining wall sponsors.
      const wallSponsor=out?[2,4,19,21].includes(i):i%2===0
      if(marker||wallSponsor){
        const ad=marker?canvasTex(384,96,c=>{
          c.fillStyle='#fff4d9';c.textAlign='center'
          c.font='italic 900 80px "Barlow Condensed",sans-serif';c.fillText(stakes[i===23?8:i/3],192,75)
          for(const k of [-1,1]){
            c.fillStyle='#ffffff8c';c.fillRect(192+k*71,49,k*42,3)
            c.fillStyle='#f4bb4d';c.fillRect(192+k*71,43,k*21,3)
          }
        }):banners.atlas
        const boardFace=sign(x+n[0]*.04,h*.52,z+n[1]*.04,len*.97,Math.min(h*.84,marker?2.2:len*.18),rot,ad,!marker)
        if(marker)boardFace.material.alphaTest=.36
        else{
          const corner=[2,4,19,21].indexOf(i)
          banners.attach(boardFace,corner<0?i%8:corner+2)
        }
      }
    }
    // Ground-level dugout with a bench, padded rail, open front and team roof.
    const P=(s,y,d)=>[x+s*n[1]-n[0]*d,y,z-s*n[0]-n[1]*d]
    panel(pen?'#884d38':'#303f48',edge(a,.016),edge(b,.016),edge(b,.016,b.depth),edge(a,.016,a.depth))
    if(dugout&&!pen){
      dugouts.push({P,rot,len,side:x>0?1:0,panel:lineIndex})
    }else if(pen){
      if(lineIndex===2||lineIndex===5)pens.push({P,rot,len,side:x>0?1:0})
    }else{
      panel('#172d38',edge(a,a.height),edge(b,b.height),seat(b,-.08,0),seat(a,-.08,0))
    }
    strip(masonry,-3.95,0,-rise,0)
    // Whole center bays are reserved. No seat, aisle, spectator or vendor
    // geometry is placed in the eye, including the end panels on either side.
    if(out&&(i===11||i===12)){
      const top=rearRail(team,12)[1],ink='#0b2329'
      const lo=edge(a,a.height+.05,1.1),ro=edge(b,b.height+.05,1.1)
      const hi=edge(a,top,1.1),right=edge(b,top,1.1)
      panel(ink,lo,ro,right,hi)
      panel(ink,hi,right,rearRail(team,i+1),rearRail(team,i))
      beam('#1a3036',hi,right,.2)
      const fins=plan.bays*3
      for(let j=0;j<fins;j++){
        const u=(j+.5)/fins
        beam(plan.style==='lodge'?'#19342d':'#142c30',along(lo,ro,u),along(hi,right,u),.12)
      }
      const end=i===11?a:b,lip=i===11?hi:right
      const rear=rearRail(team,i===11?11:13)
      panel(ink,edge(end,end.height,1.1),lip,rear,[rear[0],end.height,rear[2]])
      continue
    }
    const {upper,rows:count}=deck(team,out?i:-1)
    const tier=(rows,start,base,upper)=>{
      // Four risers cut through to a recessed concourse. Both surfaces
      // and the crowd leave a continuous opening at the same column.
      const entry=upper?rows-5:rows-7
      const row=start+entry*rowPitch
      const width=distance(seat(a,0,row),seat(b,0,row))
      const portal=width>6.1&&(!upper||i%2===0)
      if(portal)stands.tunnel(a,b,row,base+entry*rise,i,upper,signage)
      for(let j=0;j<rows;j++){
        const y=base+j*rise,r=start+j*rowPitch
        const access=portal&&j>=entry&&j<entry+4
        if(access){
          for(const side of [0,1]){
            const rim=(y,r)=>{
              const l=seat(a,y,r),q=seat(b,y,r)
              return along(l,q,.5+(side?1:-1)*1.2/distance(l,q))
            }
            const node=side?b:a
            panel(seats,seat(node,y-rise,r),rim(y-rise,r),rim(y,r),seat(node,y,r))
            panel('#415362',seat(node,y,r),rim(y,r),rim(y,r+rowPitch),seat(node,y,r+rowPitch))
          }
        }else{
          strip(upper?'#17232d':'#1d2c35',y-rise,r,y,r)
          strip('#485962',y,r,y,r+rowPitch)
          strip('#273743',y+.004,r+.55,y+.004,r+rowPitch)
        }
        const L=seat(a,y,r+.45),R=seat(b,y,r+.45)
        const close=!upper&&(plate||z>5&&Math.abs(x)<16||dugout&&!pen&&x>0&&lineIndex===4&&j<6)
        const w=distance(L,R),dir=facing(L,R)
        const aisle=portal||i%2===0||w>10
        if(aisle&&!access){
          const frac=.42/w
          const x1=seat(a,y+.015,r),x2=seat(b,y+.015,r)
          const x3=seat(a,y+.015,r+rowPitch),x4=seat(b,y+.015,r+rowPitch)
          panel('#97a3a8',along(x1,x2,.5-frac),along(x1,x2,.5+frac),along(x3,x4,.5+frac),along(x3,x4,.5-frac))
          if(!upper){
            const p=along(x1,x2,.5-frac),q=along(x1,x2,.5+frac)
            beam(j%4?'#dfd8b9':'#ffbb45',p,q,.051)
            if(night&&j%3===0)put('lit','#ffe4ad',...along(p,q,.5),.34,.038,.057,dir)
          }
          if(w>3&&j%2===0&&(!out||upper||a.zone==='corner')){
            const low=along(x1,x2,.5),high=along(x3,x4,.5)
            const rail=(p,h)=>[p[0],p[1]+h,p[2]]
            beam('#9caaaf',low,rail(low,.77),.054)
            beam('#9caaaf',rail(low,.77),rail(high,1.05),.06)
            beam('#9caaaf',rail(high,1.05),high,.054)
          }
        }
        const columns=Math.floor(w/.65)
        for(let col=0;col<columns;col++){
          const frac=(col+.5)/columns
          if(aisle&&Math.abs(frac-.5)*w<.5)continue
          if(access&&Math.abs(frac-.5)*w<1.56)continue
          const pos=along(L,R,frac)
          chairs.add(pos,dir,j,i,col,upper)
          if(close){
            const [x,y,z]=pos
            const dx=Math.sin(dir),dz=Math.cos(dir)
            box('#122336',x,y+.112,z,.18,.21,.29,dir)
            for(const side of [-1,1]){
              box('#132535',x+side*.28*dz,y+.37,z-side*.28*dx,.054,.065,.48,dir)
            }
          }
          if(rng()<(close?.055:.11))continue
          fans.push([pos,dir,rng()*.31+.83,people[Math.floor(rng()*people.length)],skin[Math.floor(rng()*skin.length)],close])
        }
      }
      const end=start+rowPitch*rows,top=base+rise*rows
      // Continue fascia and recessed lighting across shared section boundaries.
      const band=stands.profile.kind==='timber'?'#614535':stands.profile.kind==='mill'?'#413839':'#354655'
      strip(band,top-rise,end,top+.72,end)
      strip(night?'#ffdfaa':'#b8bec0',top+.49,end+.012,top+.55,end+.012)
      strip('#162634',top+.55,end+.012,top+.67,end+.012)
      strip(hue,top+.72,end,top+.92,end)
      strip(stands.profile.edge,top+.7,end-.03,top+.76,end-.03)
      strip('#0d1d26',top+.87,end-.03,top+.94,end-.03)
      // Open rail above the last occupied row. Keep sightlines to the board clear.
      if(!upper&&!out)strip(stands.profile.frame,top+.14,end-.02,top+.22,end-.02)
      if(upper||!deck(team,out?i:-1).upper){
        const rail=(t,y)=>along(seat(a,top+y,end),seat(b,top+y,end),t)
        for(const h of [1.22,1.56])beam('#536772',rail(0,h),rail(1,h),.055)
        const posts=Math.max(1,Math.ceil(distance(rail(0,0),rail(1,0))/2.4))
        for(let j=0;j<posts;j++)beam('#36454e',rail(j/posts,.88),rail(j/posts,1.56),.069)
      }
      return [top,end]
    }
    const [top,end]=tier(count,0,0,false)
    if(i===terrace){
      const pool=['AZ','FL','HI','CA','NV','TX'].includes(id)
      const party=!pool&&['GA','IL','LA','MA','MD','MN','MO','NY','OH','PA','TN','WA','WI'].includes(id)
      const lawn=!pool&&!party&&['AR','IA','ID','KS','MT','NC','NE','OK','OR','VT','WY'].includes(id)
      const [x,y,z]=along(seat(a,top,end),seat(b,top,end),.5)
      const w=Math.min(8,distance(seat(a,top,end),seat(b,top,end))-.21)
      const B=(color,u,h,d,s,k,l)=>box(color,x+Math.cos(rot)*u-n[0]*d,y+h,z-Math.sin(rot)*u-n[1]*d,s,k,l,rot)
      B('#394352',0,-1.9,3.56,w,4.9,7.12)
      B(lawn?'#518644':'#dbc19b',0,.61,3.56,w,.18,7.12)
      B('#34445a',0,1.62,6.92,w,2,.18)
      if(lawn){
        // Terrace turf climbs in shallow steps to a standing rail.
        for(let j=0;j<5;j++){
          const d=1.58+j*1.07,h=.78+.24*j
          B(j%2?'#578a44':'#619a4f',0,(h+.69)/2,d,w,h-.69,1.08)
          for(let k=-2;k<=2;k++){
            if((j+k+seed)%4===0)continue
            const u=w*k*.167
            fans.push([[x+Math.cos(rot)*u-n[0]*d,y+h,z-Math.sin(rot)*u-n[1]*d],rot,.94,people[(j*5+k+2)%people.length],skin[(j+k+2)%skin.length],false])
          }
        }
        B('#c4d6ce',0,2.83,6.63,w,.095,.095)
        for(const k of [-1,0,1])B('#708186',k*w*.46,2.2,6.63,.1,1.26,.1)
      }
      if(pool){
        B('#f5f4e9',0,.73,3.26,w-.44,.12,5.4)
        B('#1bafce',0,.804,3.26,w-.86,.05,4.89)
        for(let j=0;j<8;j++)B('#8cebea',Math.cos(j*17)*w*.22,.841,1.3+j*.536,w*.27,.018,.046)
      }
      for(const s of [-1,1]){
        B('#647387',s*(w*.5-.03),1.16,3.5,.069,1.17,7)
        if(lawn)continue
        if(party){
          for(const j of [1.1,5.78])B(hue,s*(w*.5-.23),2.48,j,.18,3.56,.18)
          B('#975834',s*w*.248,1.38,5.45,w*.49,1.39,1.46)
          B('#eed0a4',s*w*.248,2.13,5.45,w*.49,.15,1.61)
          for(const j of [1.73,3.29]){
            B('#344455',s*w*.24,1.15,j,.13,.94,.13)
            B('#f4c784',s*w*.24,1.7,j,1.37,.15,1.11)
            B('#dc4a35',s*w*.24,1.89,j,.15,.24,.15)
          }
          if(s===1){
            for(let j=-5;j<=5;j++)B(j%2?hue:team.secondary,w*j/11,4.31,3.41,w/11,.14,5.44)
            B('#ffc870',0,4.19,.74,w,.12,.16)
          }
          continue
        }
        const u=s*w*.23,d=pool?6.2:3.58
        B('#233343',u,1.87,d,.09,2.49,.09)
        put('spire',s>0?hue:team.secondary,x+Math.cos(rot)*u-n[0]*d,y+3.24,z-Math.sin(rot)*u-n[1]*d,2.85,.61,2.85)
        if(!pool){
          B('#9d6a42',u,1.47,d,1.89,.12,1.26)
          for(const j of [-1,1]){
            B('#704329',u,1,d+j*.78,1.91,.14,.32)
            B('#413a37',u,1,d+j*.5,.86,.62,.11)
          }
        }
      }
      aisles.push([seat(a,top+.73,end+.55),seat(b,top+.73,end+.55)])
    }
    if(i%6===2){
      const row=end-1.05
      aisles.push([seat(a,top-.43,row),seat(b,top-.43,row)])
      strip('#626970',top-.45,row-.5,top-.45,row+.5)
    }
    // Glass-fronted suites run above the continuous field level. The open
    // center-field sightline preserves each city's skyline behind the board.

    if(upper&&(!out||!open.has(i))){
      stands.suites(a,b,top,end,i)
      const lip=end-2.5
      strip('#253546',top+2.95,end,top+2.95,lip)
      strip('#112032',top+2.88,lip,top+2.96,lip)
      strip(stands.profile.edge,top+3.04,lip-.015,top+3.1,lip-.015)
      for(const k of [.125,.375,.625,.875]){
        const A=seat(a,top+2.89,lip+.33),B=seat(b,top+2.89,lip+.33)
        put('lit',night?'#ffdc99':'#c5d1d3',...along(A,B,k),.47,.049,.16,facing(A,B))
      }
      strip(hue,top+2.95,lip,top+3.14,lip)
      strip(dark,top+3.14,lip,top+3.82,lip)
      strip('#b6cfd1',top+3.82,lip,top+3.91,lip)
      {
        const L=seat(a,top+3.47,lip-.06),R=seat(b,top+3.47,lip-.06)
        const [sx,sy,sz]=along(L,R,.5)
        const n=i<firstLeft?2*(firstLeft-backstop-1-i):2*(i-firstLeft)+1
        const title=honors[n]
        const face=sign(sx,sy,sz,distance(L,R)*.985,.65,facing(L,R),title||ribbon.maps[i%2],!title)
        if(title)face.name='States Cup '+victories.at(-1-n)
      }
      const [y,r]=tier(stands.profile.rows,lip,top+4.28,true)
      stands.bay({a,b,top,end,y,r,i,leaves,travel})
    }
  }
  if(id==='VA'&&!team.affiliateLevel)groundsTerrace(team,cf,{panel,beam,put,along,night})
  for(const layout of [screen,...ads])signApron(team,layout,{panel,beam})
  chairs.finish()
  signage.finish()
  const moveRoof=slidingRoof(root,team,leaves)
  sidelines({team,dugouts,pens,root,box,beam,cylinder,put})
  const outsideLife=districtLife(team,{root,box,beam,cylinder,put,sign,night,sunset})
  const streamers=entrance(team,{root,box,beam,cylinder,put,sign,night,glazing})
  glazing.finish()
  root.userData.wet=0
  const custom=parkPieces(root,team,{box,put,sign,night})
  const mascot=roofMascot(root,team,dugouts)
  root.userData.tour={team,site,screen,dugouts,pens,cf,arrival:root.userData.arrival,stretch:root.userData.stretch}
  const padding=new T.BufferGeometry()
  padding.setAttribute('position',new T.Float32BufferAttribute(foam,3))
  padding.setIndex(quads);padding.computeVertexNormals()
  padding.setAttribute('uv',new T.Float32BufferAttribute(padUV,2))
  const vinyl=wallVinyl(pressure,wallColor,seed)
  const pads=new T.Mesh(padding,vinyl)
  pads.name='Outfield padding';root.add(pads)
  const concrete=new T.BufferGeometry()
  concrete.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  concrete.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  concrete.setIndex(indices);concrete.computeVertexNormals()
  root.add(new T.Mesh(concrete,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})))
  // The same pole position is shared by the chalk stripe, seating and wall.
  for(let s of [-1,1]){
    const [px,pz]=direction(s*PI/4,fence(team,s*PI/4))
    const poleHeight=team.historic?18:20+plan.bays
    cylinder('#ffce18',px,poleHeight/2,pz,.26,poleHeight)
    cylinder('#e6a618',px,1.43,pz,.48,2.86)
    for(const y of [.21,2.62])cylinder('#ffe78b',px,y,pz,.49,.085)
    for(let r=0;r<(poleHeight-5)*2;r++)box('#fecb22',px-s*.45,5+r*.5,pz-.4,1.2,.062,.08,-s*PI/4)
    cylinder('#ffce18',px-s*.9,(poleHeight+5)/2,pz-.8,.09,poleHeight-5)
  }
  populate(root,fans,tint,hue,team.id)
  const staff=parkPeople(root,team,dugouts,pens,aisles)
  root.userData.entries=[0,1].map(side=>dugouts.filter(d=>d.side===side)
    .map(d=>d.P(0,0,-1.1)).sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]))[0])
  const fireworks=celebration(root,team,cf)
  root.userData.fog=new T.FogExp2(night?'#152641':sunset?'#e2a891':'#acd9f5',night?.0037:.00335)
  const weather=showers(root,team)
  const daylight=sunCycle(sky,key,fill,rim,root.userData.fog,team,time)
  videoWall(team,screen,plan,{box,beam,put,night})
  // Paired roof signs sit above the lower bowl, outside the batter's eye.
  const sponsors=parkSponsors(team)
  for(const [index,texture] of sponsors.entries()){
    const {point:at,y,a,w,h}=ads[index]
    box('#0c1e2a',...at(0,y),w,h,.74,-a)
    for(const k of [-1,1]){
      box('#8495a0',...at(0,y+k*(h/2-.032)),w,.12,.84,-a)
      box('#304553',...at(k*(w/2-.062),y),.144,h,.86,-a)
    }
    for(let j=-2;j<=2;j++){
      const u=w*j*.19
      box('#1a2836',...at(u,y+h/2+.11,.36),.105,.217,.79,-a)
      box('#425564',...at(u,y+h/2+.084,.787),.72,.162,.32,-a)
      put('lit',night?'#ffe6b6':'#a1b2b9',...at(u,y+h/2-.016,.781),.63,.052,.241,-a)
    }
    sign(...at(0,y,.393),w-.34,h-.22,-a,texture,true)
  }
  const board=scoreboard(team,density===8?1.25:2)
  board.texture.anisotropy=16
  board.texture.colorSpace=T.SRGBColorSpace
  root.userData.board=board.update
  root.userData.boardCanvas=board.texture.image
  root.userData.boardReady=board.ready
  const display=sign(...point(0,boardY,.9),boardW,boardH,-screen.yaw,board.texture,true)
  const replayFeed=boardReplay(display.material,team,board.texture)
  // Home colors flank the league pennant. Move the free edge in the wind.
  const flyColors=nationalColors(root,screen,cylinder,put)
  const pennants=[]
  for(const i of [-1,1]){
    const [px,py,pz]=point(i*boardW*.31,boardY+boardH/2+3.5)
    cylinder('#bcc9ce',px,py,pz,.15,7)
    const map=canvasTex(192,96,c=>{
      c.fillStyle=i>0?hue:white;c.fillRect(0,0,192,96)
      c.fillStyle=dark;c.fillRect(0,0,192,8);c.fillRect(0,88,192,8)
      c.textAlign='center';c.font='italic 900 74px "Barlow Condensed"'
      const winner=team.universeCity?.champs?.at(-1)
      if(i<0&&winner){
        c.fillStyle=dark;c.font='italic 900 44px "Barlow Condensed"'
        c.fillText('CUP '+winner,96,64,173)
      }else c.fillText(i>0?id:'SLB',96,73,158)
    })
    const cloth=new T.Mesh(new T.PlaneGeometry(3.7,1.85,10,2),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    cloth.position.set(...point(i*boardW*.31+1.85,py+2.45));cloth.rotation.y=-screen.yaw
    root.add(cloth);pennants.push(cloth.geometry.attributes.position)
  }
  const postseason=[]
  for(const side of [-1,1]){
    const map=canvasTex(768,112,c=>{
      c.fillStyle='#091d38';c.fillRect(0,0,768,112)
      c.fillStyle='#ffce6b';c.font='italic 900 71px "Barlow Condensed"';c.textAlign='center'
      const titles=team.universeCity?.champs||[]
      c.fillText(titles.length?team.id+'   /   CUP WINNERS   '+titles.slice(-4).join('   '):'CHAMPIONSHIP   /   '+team.id,384,82,744)
    })
    const flag=new T.Mesh(new T.PlaneGeometry(13,1.9),new T.MeshBasicMaterial({map}))
    flag.position.set(side*23,11.61,46.74);flag.rotation.y=PI;flag.visible=false;root.add(flag);postseason.push(flag)
  }
  const seasonal=!dry&&!['island','tropical','arctic'].includes(b)&&!['CA','FL','HI','AK'].includes(id)
  const autumn=new T.Color(['VT','NH','ME','NY','PA','VA','MI','WI'].includes(id)?'#ff9139':'#fabb62')
  const spring=new T.Color('#cffc8c')
  const deciduous=[]
  const glows=[],events=parkEvents(root,fans)
  const passing=passingScene(root,water,seed,id,site,hue)
  const crowdMotion=root.userData.animate
  const roof=weatherRoof(root,team),build=improvements(root,team)
  let previousTime
  root.userData.animate=(t,cheer,game,economy)=>{
    const play=game?.play
    pressure.value.w=0
    if(play?.wallContact||play?.impact){
      const now=game.active?game.age:play.elapsed+game.age
      const contact=play.wallContact
      const body=contact&&now>=contact.at&&now-contact.at<.47
      const age=now-(body?contact.at:play.impact?.time)
      if(age>=0&&age<.47){
        const angle=body?contact.angle:play.angle
        const [x,z]=direction(angle,body?fence(team,angle):play.wall)
        const force=body?.86:.56
        pressure.value.set(x,body?1.21:Math.max(.15,play.impact.height),z,force*Math.sin(Math.min(1,age/.14)*Math.PI/2)*Math.exp(-age*6))
      }
    }
    const preview=!game&&root.userData.preview
    if(preview){
      preview.start??=t
      preview.cycle=preview.reduced?2:(t-preview.start)%(preview.moment==='rain'?8:7)
      preview.celebration.age=preview.cycle
    }
    const eventGame=preview?.moment==='rain'?{phase:'change',rainDelay:true,age:preview.cycle,time:t,half:1}:game
    build(preview?.year||team.universeCity?.seasonNumber||game?.opts?.seasonYear||1)
    const previewHomeRun=preview?.moment==='homer'
    crowdMotion(t,cheer,game,economy)
    replayFeed(game)
    for(const flag of postseason)flag.visible=!!(team.universeCity?.champs?.length||game?.opts?.postseason||game?.opts?.championship||preview?.moment==='playoffs')
    const record=game?.opts?.records?.[1]
    const games=record?record.w+record.l:0
    const fall=game?.opts?.championship?.82:Math.max(0,Math.min(.7,(games-32)/24))
    const season=root.userData.preview?.season
    const color=season==='spring'?spring:autumn
    const amount=season==='spring'?.54:season==='autumn'?.86:fall
    for(const mat of deciduous)mat.color.set(0xffffff).lerp(color,seasonal?amount:amount*.14)
    const skyCover=daylight(t,game)
    const cloud=root.userData.cover=preview?.moment==='rain'||preview?.weather==='storm'?1:preview?.weather==='clear'?0:skyCover
    if(preview)sky.material.uniforms.cover.value=cloud
    const shut=root.userData.roof=roof(cloud,Math.max(0,Math.min(.12,t-(previousTime??t))),preview)
    previousTime=t
    if(shut>0){
      key.intensity*=1-.75*shut;fill.intensity+=.36*shut
      if(game&&!game.replay)root.userData.roof=shut
    }
    const light=sky.material.uniforms
    root.userData.night=light.night.value
    const reach=16/Math.max(19,key.position.y)*(1-shut)
    turf.userData.daylight.value.set(-key.position.x*reach,-key.position.z*reach,(1-light.night.value)*(1-shut))
    turf.userData.windOffset.value.copy(light.drift.value)
    turf.userData.weather.value.set(game?.time??t,cloud*(1-shut)*(1-light.night.value),light.sun.value.x,light.sun.value.y)
    moveRoof(game?.time??t,cloud)
    root.userData.tram?.(game?.time??t)
    passing(game?.time??t,economy,previewHomeRun||game?.phase==='result'&&game.half===1&&game.play?.homer)
    events(t,eventGame,economy)
    glows.forEach((glow,i)=>{
      const fade=Math.max(0,Math.min(1,(sky.material.uniforms.night.value-.045-i*.042)*7))
      glow.material.opacity=night?.67+.067*cloud:.018+.68*fade*fade*(3-2*fade)+.077*cloud
    })
    root.userData.wet=weather(t,cloud*(1-shut),economy)
    outsideLife(t,game);custom(t,game)
    staff(t,game,economy);fireworks(previewHomeRun?preview.celebration:game);mascot(t,game)
    const gust=breeze(game?.time??t,team.seed,cloud)
    gust.strength*=1-.87*shut
    root.userData.gust=gust.strength*(travel?.48:.81)
    wind.value.set(gust.phase,gust.strength)
    const flashTime=game?.age??(root.userData.preview?.reduced?0:t)
    if(signal){
      const score=previewHomeRun||game?.phase==='result'&&game.half===1&&(game.walkoff||game.play?.homer||game.play?.insideHomer)
      signal.color.setScalar(score?1.6+.8*Math.sin(flashTime*(4.6+plan.bays*.64)):night?.85:.38)
    }
    const glow=root.userData.caldera
    if(glow){
      const pulse=previewHomeRun||game?.phase==='result'&&game.half===1&&game.play?.homer
      glow.visible=!!pulse
      if(pulse)glow.material.opacity=.39+.24*Math.cos(flashTime*5.4)
    }
    banners.update(game)
    ribbon.update(game?.warming?game.time:t,game)
    flyColors({phase:gust.phase,strength:Math.min(1.28,gust.strength*1.18)})
    streamers({phase:gust.phase*.82,strength:gust.strength*.57})
    pennants.forEach((pos,j)=>{
      for(let k=0;k<pos.count;k++){
        const u=(k%11)/10,phase=gust.phase-u*6.8+j*.38
        pos.setZ(k,.54*Math.sin(phase)*u*gust.strength)
        pos.setY(k,(1-Math.floor(k/11))*.925+u*(Math.cos(phase*.8)*.2-.13))
      }
      pos.needsUpdate=true
    })
  }
  const lamp=canvasTex(128,128,c=>{
    let grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#fffbe9');grad.addColorStop(.22,'#fff4caa0');grad.addColorStop(1,'#ffefae00')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  // Root the baseline masts outside the actual back rail. Hard-coded
  // offsets used to run steel pylons through occupied seats and roofs.
  const mast=(side,i)=>{
    const node=wall[side===1?i:wall.length+sections-i]
    const deck=(14+seed%3+stands.profile.rows)*rowPitch-2.5
    const [x,,z]=seat(node,0,deck+5.8)
    return [x,z]
  }
  for(const s of [-1,1])for(const [x,z] of [mast(s,34),mast(s,29),[towerX(team)*s,-122],mast(s,37)]){
    const h=33+seed%6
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
      glow.scale.set(28,17,1);glow.position.set(x+Math.sin(rot)*1.2,h,z+Math.cos(rot)*1.2);root.add(glow);glows.push(glow)
    }
  }
  box(water?'#3d849e':dry?'#b47c52':'#45643c',0,-2,-100,1600,2,1600)
  if(id==='AK')chugach(root,sky,time,{put,box,beam})
  else{
    ridgelines(root,team,sky)
    streetscape(root,team,site,sky,{box,beam,cylinder,put})
    buildSkyline(team,{box,beam,cylinder,put,night,sunset,animated:true})
  }
  if(id==='HI')volcano(root,night)
  if(id==='NY'&&!team.affiliateLevel)newYork(root,{box,put,cylinder,beam,night})
  for(let i=0;i<185;i++){
    const a=rng()*2.2-1.1,[x,z]=direction(a,143+rng()*23)
    const h=5+rng()*13
    if(water&&z< -140)continue
    if(id==='AK'&&z<-113&&x>26&&x<61)continue
    if(id==='VA'&&z<-113&&x>-80&&x<65)continue
    if(site.width&&Math.abs(x-site.x)<site.width*.44&&z< -109)continue
    if([screen,...ads].some(({point,w,y})=>{
      const [cx,,cz]=point(0,y)
      return Math.hypot(x-cx,z-cz)<w/2+6
    }))continue
    if(harbor(team)*Math.atan2(x,-z)>.45&&harbor(team)*Math.atan2(x,-z)<.87&&Math.hypot(x,z)<181)continue
    if(dry){
      put('rock','#955b45',x,1,z,h,.63*h,h,2*rng())
      if(i%3===0){
        const u=x+h*.39,v=z+h*.23
        if(id==='AZ'){
          cylinder('#416c53',u,2.68,v,.42,5.36)
          for(const s of [-1,1]){
            const y=2+s*.54
            beam('#446d52',[u,y,v],[u+s*.75,y+.32,v],.31)
            cylinder('#446d52',u+s*.75,y+1,v,.32,1.54)
          }
        }else for(const s of [-1,1])put('leaf','#777e4c',u+s*.78,1.8,v,3.4,2.1,2.8,s)
      }
      continue
    }
    if(b==='prairie'&&i%4!==0)continue
    cylinder('#574636',x,h*.4,z,.48,h*.92)
    if(['tropical','island'].includes(b)||id==='CA'||id==='SC'){
      for(let j=0;j<7;j++){
        const rot=j*2*PI/7
        put('leaf','#217345',x+Math.sin(rot)*2,h*.85,z+Math.cos(rot)*2,1.6,.9,6,rot,.29)
      }
    }else if(alpine||['ME','VT','OR','WA','NH'].includes(id)){
      for(let j=0;j<3;j++)put('needle',j%2?'#215440':'#1d4b3f',x,h*(.38+j*.19),z,h*(.62-j*.09),h*.61,h*.58)
    }else{
      const willow=['LA','MS','GA','AL'].includes(id),prairie=b==='prairie'
      const shade=['#316648','#497b37','#285740'][i%3]
      const wide=willow?.94:prairie?.44:.71
      put('leaf',shade,x,h*.6,z,h*wide,h*.75,h*.64)
      for(const side of [-1,1]){
        beam('#624a3c',[x,h*.29,z],[x+side*h*wide*.31,h*.53,z+side*.54],.18)
        put('leaf',side<0?shade:'#3e713c',x+side*h*wide*.29,h*(willow?.41:.54),z+side*.64,h*wide*.49,h*(willow?.72:.46),h*.46)
      }
    }
  }
  // Landmarks framed just outside the batter's eye.
  if(id==='VA'){
    // Low, layered tree lines leave the middle open to the Blue Ridge.
    const grove=random(1919)
    for(let row=0;row<3;row++)for(let j=0;j<23;j++){
      const x=-9+j*1.58+grove(),z=-cf-43-row*8-grove()*3
      const h=13.5+row*1.46+Math.sin(x*.16+row*1.78)*1.8+grove()*1.12
      const shade=['#295334','#375f3c','#32594b'][row]
      put('leaf',shade,x,h-4.6,z,6+grove()*4,9.2,8,grove()*3)
    }
  }
  if(id==='VA'&&!team.affiliateLevel)chapel(cf,{box,beam,put,night})
  function ridge(profile,palette,snow){
    const points=[],tints=[],triangles=[],rng=random(team.seed+873)
    const rows=30,cols=208
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/16,k=Math.min(profile.length-2,Math.floor(u)),f=u-k
      const peak=profile[k]+(profile[k+1]-profile[k])*f
      const v=j/rows,r=i+v*7*Math.sin(i*.078),fold=Math.sin(r*.46+v)+Math.sin(r*.155+v)*2
      const h=peak*(1-v**1.3)+fold*(.44+v)+rng()*.8-1
      points.push(site.x+(i-cols/2)*.383*(1+v*.32),h,site.z-19+v*26+fold)
      const strata=.5+.5*Math.sin(h*1.2+Math.sin(i*.16))
      const tone=new T.Color(palette[0]).lerp(new T.Color(palette[1]),strata*.52)
      tone.lerp(new T.Color(palette[2]),v**1.5)
      if(snow)tone.lerp(new T.Color('#ecf4ff'),Math.max(0,Math.min(1,(h-33+fold+rng()*4)*.146)))
      tints.push(...tone.multiplyScalar(.94+rng()*.14).toArray())
      const a=j*(cols+1)+i
      if(i&&j)triangles.push(a-1,a-cols-2,a,a,a-cols-2,a-cols-1)
    }
    const mesh=new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(points,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    mesh.setIndex(triangles);mesh.computeVertexNormals()
    root.add(new T.Mesh(mesh,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true})))
  }
  // Fit tall silhouettes to the upper edge of the plate camera. Apply one
  // uniform transform to the whole model including its signs and trim.
  if(team.affiliateLevel){
    const district=random(team.seed+320)
    for(let i=-9;i<=9;i++){
      const h=5+district()*(team.affiliateLevel===1?14:7),x=i*10.6,z=-cf-35-district()*18
      box(i%3?'#965644':'#b99a75',x,h*.5,z,9.86,h,9)
      box('#565052',x,h,z,10.08,.46,9.1)
      for(let j=-2;j<=2;j++)for(let y=2.7;y<h-.9;y+=3)put('lit',night?'#ffdc92':'#5b686a',x+j*1.83,y,z+4.55,1.18,1.45,.11)
    }
  }
  const fit=site.fit??1
  const anchored=new T.Matrix4().makeScale(fit,fit,fit)
  anchored.setPosition(site.x*(1-fit),0,site.z*(1-fit))
  const offsets=new Map(Array.from(batches,([key,items])=>[key,items.length]))
  if(id!=='AK'&&!team.affiliateLevel)cityModel(site,{box,beam,cylinder,put,night,ridge,sign:(x,y,z,w,h,canvas)=>{
    const texture=new T.CanvasTexture(canvas)
    texture.colorSpace=T.SRGBColorSpace
    sign(site.x+(x-site.x)*fit,y*fit,site.z+(z-site.z)*fit,w*fit,h*fit,0,texture,true)
  }})
  for(const [shape,batch] of batches){
    if(fit<1)for(let i=offsets.get(shape)??0;i<batch.length;i++)batch[i][0].premultiply(anchored)
    const leaves=shape==='leaf'||shape==='needle'
    if(leaves){
      // Cull whole groves outside the lens. Keep the same curved crown at
      // every distance, so pans don't pop between different tree models.
      const trees=new Map(),material=foliage(wind)
      // Only reduce tessellation beyond the playable field and stands.
      // Reuse the same lobed silhouette, normals, colors and wind shader.
      const distant=density===12?(shape==='leaf'?broadleafCrown(8):coniferCrown(8)):null
      if(shape==='leaf')deciduous.push(material)
      for(const row of batch){
        const e=row[0].elements
        // Separate nearby landscaping from distant hills in the same direction.
        const sector=Math.floor(e[12]/52)+':'+Math.floor(e[14]/52)
        if(!trees.has(sector))trees.set(sector,[])
        trees.get(sector).push(row)
      }
      for(const rows of trees.values()){
        const far=distant&&rows.every(([m])=>Math.hypot(m.elements[12],m.elements[14]+45)>145)
        const grove=new T.InstancedMesh(far?distant:shapes[shape],material,rows.length)
        rows.forEach(([matrix,color],i)=>{grove.setMatrixAt(i,matrix);grove.setColorAt(i,new T.Color(color))})
        grove.computeBoundingBox()
        grove.boundingSphere=grove.boundingBox.getBoundingSphere(new T.Sphere())
        grove.boundingSphere.radius+=1
        grove.name='Ballpark grove'
        root.add(grove)
      }
      continue
    }
    const lamps=shape==='festival'
    const mesh=new T.InstancedMesh(lamps?shapes.lit:shapes[shape],shape==='shell'?new T.MeshStandardMaterial({roughness:.28,metalness:.13}):shape==='lit'||lamps?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),batch.length)
    if(lamps)signal=mesh.material
    for(let i=0;i<batch.length;i++){
      mesh.setMatrixAt(i,batch[i][0]);mesh.setColorAt(i,new T.Color(batch[i][1]))
    }
    root.add(mesh)
  }
  return root
}
export function dispose(group){
  const maps=new Set(),buffers=new Set(),materials=new Set()
  group.traverse(o=>{
    if(o.isSkinnedMesh)o.skeleton.dispose()
    // GLB buffers and embedded maps belong to the shared athlete template.
    if(o.userData.sharedAthlete){
      if(o.userData.kitMap){maps.add(o.userData.kitMap);o.material.dispose()}
      return
    }
    if(o.isInstancedMesh||o.isLight)o.dispose?.()
    if(o.geometry&&!o.isSprite)buffers.add(o.geometry)
    if(o.userData.noise)maps.add(o.userData.noise)
    if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m.map)maps.add(m.map)
      materials.add(m)
    }
  })
  buffers.forEach(g=>g.dispose())
  materials.forEach(m=>m.dispose())
  maps.forEach(t=>t.dispose())
  group.removeFromParent()
}

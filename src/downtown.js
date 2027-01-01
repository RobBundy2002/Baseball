import {towers} from './tower-profiles.js'
import {streetFronts,foliageMaterial,haloMaterial} from './street-fronts.js'
import {roadCars} from './road-cars.js'
import {createFan} from './plaza-fans.js'
import {dressCity} from './universe-city.js'
import * as T from 'three'
import {broadleafCrown,coniferCrown} from './tree-geometry.js'
import {cityModel,cityView} from './city.js'
import {townOrigin,arteryZ,sideRoad} from './park-approach.js'
import {crossings} from './riverfront.js'
import {district} from './data/districts.js'
import {random,canvasTex} from './ground.js'

const palettes={
  brick:['#aa5c42','#813d31','#ba8061','#955743','#f3d7ad'],
  iron:['#9d4a32','#904d3b','#775449','#d6b084','#6b4040'],
  stone:['#ab9078','#c9b9a5','#8c6855','#e6d1b4','#ab765a'],
  sand:['#eee0c8','#ca7858','#e1a670','#e1c1a8','#c88155'],
  glass:['#7498ae','#9fa9ab','#4b697a','#566679','#ced3d1'],
  bay:['#fee5ad','#bb6754','#5e928f','#c0d6d3','#f6f3e1'],
  creole:['#d6c368','#f0b296','#c1dbd2','#efdebd','#c77563'],
  north:['#9c6250','#c8a36e','#7e4835','#968b7e','#d4bca6'],
  neon:['#8b5a72','#40829e','#995050','#55617e','#d5a985']
}
const sides=[-1,1],pi=Math.PI
const cream='#ffe6b6',metal='#223339',brass='#eba344',water='#4599a4'

// The broadcast and the park tour share this set. It owns no stadium meshes.
export function downtown(team,time){
  const scene=new T.Scene(),rng=random(team.seed+147)
  const {palette,height,feature,sign:label}=district(team),colors=palettes[palette]
  const night=time===2,sunset=time===0,mall=feature==='mall'
  const midtown=feature==='midtown'
  const glass=palette==='glass',coast=['river','harbor'].includes(feature)
  const plaza=mall||['circle','rail','tram'].includes(feature)||['plaza','market','canopy','balcony','green','skyway'].includes(feature)
  const fronts=streetFronts(scene,team,colors,palette,night,sunset)
  const palms=feature==='palm'||['FL','HI','SC','NV'].includes(team.id)
  const paradeDay=team.universeCity?.parade
  const avenue=mall?10:feature==='boulevard'?17:plaza?11:13
  const pick=a=>a[Math.floor(rng()*a.length)]
  const horizon=night?'#544465':sunset?'#ffcb96':'#cce7f7'
  scene.fog=new T.FogExp2(horizon,.0052)
  const sky=new T.Mesh(new T.SphereGeometry(450,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{haze:{value:new T.Color(horizon)},zenith:{value:new T.Color(night?'#080f30':sunset?'#4774ad':'#186cbc')}},
    vertexShader:'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 ray; uniform vec3 haze,zenith;
      void main(){
        vec3 d=normalize(ray);
        float light=max(0.,dot(d,normalize(vec3(-.42,${night?'.41':sunset?'.21':'.56'},-1.))));
        vec3 col=mix(haze,zenith,pow(smoothstep(-.04,.68,d.y),.5));
        col+=vec3(1.,.83,.58)*(pow(light,140.)*${night?'.13':'.72'}+smoothstep(.9994,.9996,light));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky,new T.HemisphereLight(night?0x98baff:0xfffaff,night?0xa37587:0xd7bdac,night?.95:1.92))
  const sun=new T.DirectionalLight(night?0x7298ff:sunset?0xffc38a:0xfff4db,night?.75:2.15)
  sun.position.set(-48,sunset?30:65,26);scene.add(sun)

  // Batch the street furniture and facades by shape, including landmark details.
  const batches=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0)
  function add(kind,c){
    if(!batches.has(kind))batches.set(kind,[])
    dummy.updateMatrix();batches.get(kind).push([dummy.matrix.clone(),c])
  }
  function put(kind,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
    dummy.rotation.set(rx,ry,rz,'YXZ');add(kind,c)
  }
  const box=(...a)=>put('box',...a)
  const cylinder=(c,x,y,z,w,h)=>put('round',c,x,y,z,w,h,w)
  function beam(c,a,b,w){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    dummy.position.set(...a).addScaledVector(v,.5)
    dummy.scale.set(w,v.length(),w)
    dummy.quaternion.setFromUnitVectors(up,v.normalize());add('box',c)
  }
  function sign(x,y,z,w,h,canvas,rot=0){
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    mesh.rotation.y=rot;mesh.position.set(x,y,z);scene.add(mesh)
  }
  function panel(x,y,z,w,h,text,bg,ink,rot=0,vertical=false){
    const canvas=document.createElement('canvas')
    const width=canvas.width=vertical?156:768,len=canvas.height=vertical?1024:Math.min(352,Math.max(74,Math.round(768*h/w)))
    const ctx=canvas.getContext('2d')
    const neon=feature==='canopy'||feature==='neon'||feature==='market'||vertical
    const finish=ctx.createLinearGradient(0,0,0,len)
    finish.addColorStop(0,'#ffffff30');finish.addColorStop(.48,'#ffffff00');finish.addColorStop(1,'#0000005c')
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,len)
    ctx.fillStyle=finish;ctx.fillRect(0,0,width,len)
    ctx.strokeStyle=neon?ink:'#c5ab78';ctx.lineWidth=vertical?5:3
    ctx.strokeRect(7,7,width-14,len-14)
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
    if(vertical){
      ctx.font='900 '+Math.min(118,Math.floor(982/text.length))+'px "Barlow Condensed", sans-serif'
      ctx.shadowColor=ink;ctx.shadowBlur=night?13:3
      ;[...text].forEach((ch,i)=>ctx.fillText(ch,width/2,(i+.5)*(len-52)/text.length+26,width-30))
    }else{
      const size=Math.floor(Math.min(len*.72,122))
      ctx.font=(neon?'900 '+size+'px "Barlow Condensed", sans-serif':'bold '+size+'px Georgia, serif')
      ctx.letterSpacing=Math.min(12,size*.085)+'px'
      ctx.shadowColor=night&&neon?ink:'#00000090';ctx.shadowBlur=night&&neon?16:4
      ctx.fillText(text,width/2,len*.52,width-62)
      ctx.shadowBlur=0
      for(const x of [18,width-18])for(const y of [18,len-18]){
        ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill()
      }
    }
    // Solid painted returns behind every plaque, including angled pennants.
    box(metal,x-.065*Math.sin(rot),y,z-.065*Math.cos(rot),w+.055,h+.055,.106,rot)
    sign(x,y,z,w,h,canvas,rot)
  }
  const windowTone=()=>night&&rng()<.58?'#ffcf80':pick(['#254153','#40545c','#52687a','#2e414f'])
  const pane=(...a)=>put(night?'lit':'box',...a)
  const shadow=(x,z,w,d)=>put('shade','#090e15',x,.036,z,w*1.6,d*1.6,1,0,-pi/2)
  function leaves(x,y,z,w,h,c,angle){
    for(let i=0;i<3;i++)put('leaf',c,x,y,z,w,h,1,angle+i*pi/3,i===2?1.08:.14)
  }
  const green=()=>pick(['#375d35','#55813f','#6c933e','#497139'])
  box('#727367',0,-.62,-5,420,1,285)
  for(let i=0;i<30;i++){
    const x=(i-15)*13,h=(mall?14:20)+rng()*11+Math.sin(i*.83)*6
    put('ridge',mall?'#547966':'#5b7480',x,0,-150-rng()*15,66,h*2,72,i)
  }
  const profiles=towers(scene,{night:{value:night?1:0},sun:{value:sun.position.clone().normalize()}},{box,cylinder,put,beam})
  function roof(x,y,z,w,d,style){
    if(!midtown&&style%3===0&&y<22){
      const rise=Math.min(w,d)*.24
      const pitch=Math.atan(2*rise/w)
      for(const e of sides){
        box('#405061',x+e*w/4,y+rise/2,z,Math.hypot(w/2,rise)+.48,.26,d+.43,0,0,-e*pitch)
        put('pediment',colors[style%colors.length],x,y,z+e*d/2+.06,w,rise,.12)
      }
      box('#8c5444',x+w*.24,y+rise*.62,z-1,.84,rise+.9,.83)
      box(cream,x+w*.24,y+rise+1,z-1,1.06,.14,1.04)
      return
    }
    box('#38414c',x,y+.17,z,w-.52,.25,d-.58)
    for(const side of sides){
      box('#afa697',x+side*(w/2-.08),y+.37,z,.21,.59,d)
      box('#afa697',x,y+.37,z+side*(d/2-.08),w,.59,.21)
    }
    const count=style%3+1
    for(let i=0;i<count;i++){
      const u=x+(i-(count-1)/2)*2.1,v=z+d*.27
      box('#98968d',u,y+.61,v,1.8,.69,1.68)
      cylinder('#3a4148',u,y+.99,v,1.23,.1)
    }
    if(style%5===1){
      cylinder('#3d4145',x-w*.26,y+1.29,z-d*.18,1.61,2)
      cylinder('#785945',x-w*.26,y+3,z-d*.18,2.76,2.6)
      for(const level of [2,3.93])cylinder(metal,x-w*.26,y+level,z-d*.18,2.82,.12)
      put('spire',metal,x-w*.26,y+4.78,z-d*.18,3,1,3)
    }
  }
  for(let i=0;i<86;i++){
    const x=pick(sides)*(24+rng()*115),z=-128+rng()*155
    if(Math.abs(x)<115||z< -50)continue
    const h=height*(.24+rng()),w=6+rng()*12,d=8+rng()*9
    if(h>20&&i%3){profiles.build(x,z,w,h,d,i);continue}
    box(pick(colors),x,h/2,z,w,h,d)
    box('#63737b',x,h+.8,z,w*.64,1.6,d*.74)
    fronts.block(x,z,w,h,d,i)
    roof(x,h,z,w,d,i)
  }
  // Parallel blocks, cross streets and a green edge at the end of the mall.
  // Keep the cross streets clear of buildings and connect each block to
  // the same two stadium approach lanes used by the park flyover.
  const cross=arteryZ-townOrigin
  const streets=[avenue+20,sideRoad,107]
  const asphalt='#454d56'
  for(const z of [cross,53]){
    box(asphalt,0,.01,z,285,.055,8)
    for(let x=-138;x<=138;x+=5){
      if(Math.abs(x)<10||streets.some(s=>Math.abs(Math.abs(x)-s)<6))continue
      box(cream,x,.047,z,2.55,.01,.108)
    }
  }
  for(const s of sides)for(const [row,street] of streets.entries()){
    const start=street===sideRoad||(!coast&&street===107)?cross:-60
    box(asphalt,s*street,-.003,(start+57)/2,8,.055,57-start)
    for(let j=-49;j<49;j+=7)box(cream,s*street,.042,j,.12,.01,3.2)
    for(const d of sides)box('#baafa1',s*street+d*4.7,.018,-2,1.39,.11,101)
    for(const z of [-50.7,47.2])for(let i=-3;i<=3;i++)box(cream,s*street+i,.046,z,.5,.012,1.9)
    const x=s*(street+(row===0?(sideRoad-street)/2:row===1?18.5:15))
    for(let k=0;k<6;k++){
      const z=39-k*16
      const h=(.39+rng()*.68)*height,w=row===2?13:14+rng()*5
      if(h>20&&(k+row+s)%3){
        profiles.build(x,z,w,h,13.4,k+row*4+s*3)
        continue
      }
      box(pick(colors),x,h*.5,z,w,h,13.4)
      box('#665f59',x,h,z,w+.15,.34,13.6)
      box('#918983',x,h+.68,z,w*.47,1.4,7)
      fronts.block(x,z,w,h,13.4,k+row*3,0,true)
      roof(x,h,z,w,13.4,k+row)
    }
  }
  const site={...cityView(team,120,1),x:0,z:-86}
  if(!team.affiliateLevel)cityModel(site,{put,box,cylinder,beam,night,sign})
  if(night&&team.universeCity?.lit){
    // Illuminate the landmark itself and echo the colors down the avenue.
    const radius=Math.max(20,site.width||32)
    for(const side of [-1,1]){
      const color=side<0?team.primary:team.secondary
      const wash=new T.PointLight(new T.Color(color).lerp(new T.Color('#ffffff'),.18),4,radius*2.2,0)
      wash.position.set(side*radius*.32,site.top*.42,site.z+radius*.62)
      scene.add(wash)
      for(let i=0;i<10;i++){
        const x=side*(avenue-.82),z=24-i*8
        box(metal,x,1.9,z,.09,3.8,.09)
        put('lit',color,x,3.1,z,.19,1.6,.19)
        put('lit','#ffdc83',x,3.94,z,.26,.12,.26)
      }
    }
  }
  // The civic district is shared by the standalone downtown shot and
  // the flyover. Its local coordinates meet the stadium road at z=159.5.
  // Frame the hero landmark with a second skyline, leaving the central
  // sightline clear. Low-rise towns get stepped roofs instead of towers.
  for(const side of sides)for(let i=0;i<9;i++){
    const x=side*((site.width||32)/2+8+i*11.3),z=-128+Math.sin(i*7+side)*5
    const h=height*(.36+.72*rng()),w=9+rng()*3
    if(h>19&&i%4!==0){profiles.build(x,z,w,h,11,i+side*2);continue}
    box(pick(colors),x,h/2,z,w,h,11)
    fronts.block(x,z,w,h,11,i)
    box(metal,x,h,z,w+.3,.38,11.3)
    roof(x,h,z,w,11,i)
    if(i%3===0)cylinder(metal,x,h+3,z,.09,5)
  }
  const limit=Math.max(19,(site.width??33)*.5+3)
  // A setback beyond the civic district. Use its own random stream so the
  // added roofs don't reshuffle club landmarks or the existing street grid.
  const back=random(team.seed+891)
  for(const side of sides)for(let i=0;i<8;i++){
    const x=side*(limit+9+i*13),z=-147-back()*5
    const h=height*(.56+back()*(midtown?1.05:.73)),w=9+back()*3
    box(colors[(i+team.index)%colors.length],x,h/2,z,w,h,11)
    fronts.block(x,z,w,h,11,i+2)
    box(metal,x,h,z,w+.22,.35,11.22)
    box('#425361',x-w*.12,h+.74,z,w*.52,1.35,6)
    if(h>20){
      box('#243c4f',x-w*.12,h+2.2,z,w*.44,2.1,5.5)
      cylinder(metal,x,h+4.5,z,.11,3.8)
      if(night){
        put('lit','#ff624e',x,h+6.45,z,.26,.27,.26)
        put('halo','#ff4c36',x,h+6.45,z,1.6,1.6,1)
        put('lit',i%2?'#ffeeaa':'#91ceff',x,h-.43,z+5.55,w-.21,.17,.13)
      }
    }
  }
  if(night||sunset)for(const side of sides)for(const [row,street] of streets.entries()){
    for(let i=0;i<5;i++){
      const x=side*(street+4.33),z=-41+i*20.7,lamp=x-side*.85
      const color=(row+i)%3===1?'#a8d6ff':'#ffce83'
      cylinder(metal,x,2.19,z,.1,4.4)
      box(metal,x-side*.45,4.35,z,1.03,.085,.13)
      put('lit',color,lamp,4.28,z,.49,.1,.31)
      put('halo',color,lamp,4.24,z,2.1,2.1,1)
      put('halo',color,lamp-side*.98,.055,z,6.2,10.1,1,0,-pi/2)
    }
  }
  const garden=(x,z,i)=>{
    cylinder('#6a5038',x,1.96,z,.39,3.92)
    leaves(x,4.3,z,7,6.9+i%3,i%2?'#417148':'#70964e',i)
    shadow(x,z,6,5)
  }
  if(!coast){
    const civic=feature==='circle'
    box('#b7aa95',0,-.032,-86,128,.14,54)
    box('#64824d',0,.042,-86,123,.022,49)
    box('#d3c8ac',0,.074,-86,8,.043,53)
    box('#c4b89f',0,.056,-86,129,.043,4.5)
    if(midtown){
      // Continue Broadway toward the tower, with sidewalks on both sides.
      for(let j=-6;j<=6;j++)box(cream,j,.17,-65,.54,.04,2.44)
      box(asphalt,0,.123,-71,77,.075,7.5)
      for(const x of [-9,9]){
        cylinder(metal,x,2.6,-64,.19,5.2)
        box(metal,x,4.73,-64,.74,1.9,.51)
        put('lit','#ef4234',x,5.25,-63.72,.4,.4,.1)
      }
      box(asphalt,0,.12,-68,14,.06,22)
      for(const side of sides){
        box(cream,.2*side,.156,-68,.12,.02,22)
        for(let i=0;i<4;i++){
          const x=side*(21+15*i),z=-61-i*7,h=25+14*i+side*5
          box('#435a69',x,h/2,z,13,h,12)
          fronts.block(x,z,13,h,12,i,0,true)
          roof(x,h,z,13,12,i)
        }
      }
    }
    if(civic){
      cylinder(asphalt,0,.079,-70,20,.07)
      cylinder('#d5c7ab',0,.128,-70,15,.043)
      cylinder('#567845',0,.151,-70,13.4,.035)
      for(let i=0;i<4;i++)box('#d4c9b6',0,.176,-70,1.34,.016,13.6,i*pi/4)
      for(const [w,y,h] of [[5,.32,.4],[3.65,.76,.56],[2.13,1.41,.83],[1.12,5.31,7.1],[1.72,8.96,.31]])
        cylinder('#e2d9bf',0,y,-70,w,h)
      put('globe',brass,0,9.68,-70,1,1.2,1)
    }
    for(const side of sides){
      for(const z of [-64,-75,-97,-107])for(let j=0;j<4;j++){
        const x=side*(13+j*6.8)
        if((Math.abs(x)<limit&&Math.abs(z+86)<15)||Math.abs(Math.abs(x)-streets[0])<5)continue
        garden(x,z,j)
      }
      const road=side*streets[0]
      if(Math.abs(road)>limit+4){
        box(asphalt,road,.072,-87.75,6,.04,55.5)
        for(let k=-108;k< -61;k+=6)box(cream,road,.104,k,.08,.016,2.7)
      }
      for(const [j,z] of [-69,-86,-103].entries()){
        const x=side*51,w=19,d=13,h=4+height*(.27+.14*((team.index+j+Number(side>0))%4))
        box('#a79882',x,.04,z,w+4,.067,d+3)
        const paint=colors[(team.index+j)%colors.length]
        box(paint,x,h*.5,z,w,h,d)
        fronts.block(x,z,w,h,d,j+team.index,0,true)
        roof(x,h,z,w,d,j)
        for(let n=-3;n<=3;n++)box(paint,x+2.81*n,h*.5,z,.66,h,d+.19)
        box('#d6c7a7',x,h,z,w+.52,.5,d+.54)
        box('#655f57',x,h+.45,z,w-1,.46,d-1)
        box('#a59483',x-2,h+1.48,z,9,2.41,6)
        box(team.primary,x,3.26,z+7.21,w-.92,.27,1.55)
      }
      if(streets[0]<34)for(let i=0;i<5;i++)garden(side*38,-65-i*10,i)
      for(const z of [-66,-104]){
        box('#c8bea6',side*22,.077,z,36,.023,2.14)
        for(let j=0;j<3;j++){
          const x=side*(10+j*7)
          cylinder(metal,x,1.82,z+1.45,.18,3.6)
          put('lit','#ffe8b7',x,3.76,z+1.45,.51,.5,.49)
          box('#985b39',x,.55,z-1.53,3.4,.86,1)
        }
      }
    }
    box('#c7bcaa',0,.026,-111,130,.067,3)
  }
  if(coast){
    // Quays, slips and boats leave the channel open between the bridges.
    for(const side of sides){
      const z=side>0?-62:-104
      box('#a19383',0,.04,z,127,.18,2.7)
      for(let k=0;k<6;k++){
        const x=side*(10+9*k)
        if(x*side<(site.width??40)*.5+4)continue
        garden(x,-109,k)
        box('#8f6e4b',x,.16,-100,1.5,.26,8)
        for(const dir of sides)cylinder(metal,x+dir*.81,.54,-96,.24,1.38)
      }
    }
    box(water,0,-.08,-81,300,.14,50)
    if(!crossings.has(team.id)&&team.id!=='HI'){
      // Inland buildings stand on the far bank, with a navigable channel
      // between the front of the landmark and the downtown promenade.
      const w=(site.width??40)+5
      box('#786e64',0,-.48,-96,w,1.36,36)
      box('#bdaf96',0,.26,-96,w+.5,.18,36)
      for(const side of sides)for(let i=0;i<4;i++)garden(side*(w/2-2.8),-83-i*7,i)
    }
    for(let i=0;i<160;i++)box('#99c8ca',rng()*150-75,0,-58-rng()*44,1+rng()*5,.02,.14)
    for(const x of [-37,-23,21,33]){
      const z=-64-rng()*8
      box(cream,x,.65,z,7,1.4,2.8);box(metal,x,1.6,z,3,.75,2.1)
      cylinder(cream,x,4,z,.14,7)
      if(feature==='harbor')put('pediment',cream,x,5,z,4,5,.18)
    }
  }
  const paving=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle=plaza?'#915e49':'#ada291';c.fillRect(0,0,w,h)
    const step=plaza?32:128
    for(let j=0;j<h;j+=step)for(let i=-step;i<w;i+=step*2){
      c.fillStyle=plaza?pick(['#b36d51','#c18160','#b4775c','#a97058','#c88567']):pick(['#beb4a4','#c4bbab','#b5ac9e'])
      c.fillRect(i+(j/step%2)*step,j,step*2-2,step-2)
    }
  })
  paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(9,28)
  const floor=new T.Mesh(new T.PlaneGeometry(40,101),new T.MeshLambertMaterial({map:paving}))
  floor.rotation.x=-pi/2;floor.position.z=-1.5;scene.add(floor)
  const curb=[]
  if(paradeDay){
    box('#464953',0,.022,-1,9,.029,95)
    for(const side of sides){
      box(cream,side*4.55,.046,-1,.12,.071,94)
      box('#eac067',side*.14,.038,-1,.067,.002,95)
      for(let j=-35;j<=28;j+=2.6){
        box(metal,side*4.52,.59,j,.054,1.08,.048)
        box(metal,side*4.52,1.1,j,.092,.06,2.6)
        box(j%2?team.primary:cream,side*4.52,.62,j,.035,.71,2.51)
      }
    }
  }else if(!plaza){
    const road=canvasTex(512,512,c=>{
      c.fillStyle='#444951';c.fillRect(0,0,512,512)
      for(let i=0;i<24000;i++){
        c.fillStyle=i%2?'#09152419':'#dee4eb16'
        c.fillRect(rng()*512,rng()*512,2,2)
      }
      for(const x of [0,256,512]){
        const f=c.createLinearGradient(x-85,0,x+85,0)
        f.addColorStop(0,'#03091700');f.addColorStop(.5,'#03091742');f.addColorStop(1,'#03091700')
        c.fillStyle=f;c.fillRect(x-85,0,170,512)
      }
    })
    road.wrapT=T.RepeatWrapping;road.repeat.y=8
    const lane=new T.Mesh(new T.PlaneGeometry(14,109),new T.MeshLambertMaterial({map:road}))
    lane.rotation.x=-pi/2;lane.position.set(0,.015,-1);scene.add(lane)
    for(const s of sides){
      box('#e1d5bd',s*7,.08,-1,.2,.17,100)
      box('#efc362',s*.16,.024,-1,.08,.01,100)
      for(let j=-49;j<45;j+=6)box(cream,s*3.5,.023,j,.12,.01,2.5)
      for(let j=-6;j<=6;j++)box(cream,j,.023,s*10,.52,.01,2.3)
      for(let j=-45;j<=35;j+=16){
        const x=s*5.8,z=j+s*2
        const model=Math.floor(rng()*6)
        if(Math.abs(Math.abs(z)-10)<3.5)continue
        curb.push([model,x,.024,z,s===1?pi:0])
        shadow(x,z,2.02,4.5)
      }
    }
  }
  for(const s of sides)for(let i=0;i<10;i++){
    const z=40-i*9.55,front=s*avenue,x=front+8*s
    const theater=mall&&s===1&&i===4
    const h=theater?14:7.8+3*Math.floor(rng()*(glass?7:mall?2:4))+(i===4&&s>0&&!mall?3:0)
    const facade=theater?'#e8c897':pick(colors),trim=pick([cream,'#bda995','#d4b488'])
    box(facade,x,h/2,z,16,h,9.42)
    box('#5c5450',x,h+.18,z,16,.35,9.85)
    box(trim,x,h-.24,z,16.6,.44,10)
    if(!midtown&&i%3===2)box('#837872',x,h+.83,z,4,1.4,3)
    if(!midtown)roof(x,h,z,16,9.42,i+(s>0?1:0))
    fronts.face(i%8,x,2.16,z+4.73,15.98,4.31)
    for(let y=1.53;y<h-1.22;y+=3){
      fronts.face(24+i%8,front+s*16.04,y,z,9.38,3,s*pi/2)
      fronts.face(8+i%8,x,y,z-4.74,15.98,3,pi)
    }
    if(midtown){
      const rise=17+((i*17+(s>0?23:0))%42)
      profiles.build(x,z,13.8,h+rise,8.72,i+(s>0?2:4),h)
      if(i>=3&&i<9){
        const px=front-s*1.3,py=10+(i%3)*1.54
        const text=['EMPIRE','BROADWAY','NEW YORK','KNIGHTS','42ND ST','MANHATTAN'][i-3]
        const color=['#b72451','#154dc1','#076761','#ae3721'][(i+(s>0?2:0))%4]
        for(const y of [py-3,py+3])box(metal,front-s*.72,y,z,1.5,.17,6.9)
        box(metal,px,py,z,.35,8,8.29)
        panel(px-s*.21,py,z,8.1,2.85,text,color,'#ffecd9',-s*pi/2)
        for(const e of sides)for(let k=0;k<4;k++)
          put('lit',k%2?color:cream,px-s*.2,py+e*(1.75+k*.53),z,.12,.25,7.94)
      }
    }
    const style=(team.index+3*i+(s>0?2:0))%8
    const face=(tile,y,high)=>fronts.face(tile,front-s*.085,y,z,9.39,high,-s*pi/2)
    face(style,1.81,3.62)
    const frame=glass&&style%2===0?'#34414a':trim
    for(const e of sides){
      box(frame,front-s*.09,h*.5,z+e*4.52,.39,h,.34)
      box(frame,front-s*.18,.45,z+e*4.52,.53,.9,.63)
    }
    for(let k=-2;k<=2;k++)box(metal,front-s*.104,1.71,z+k*1.8-.9,.12,3.42,.06)
    box(frame,front-s*.22,3.91,z,.8,.28,9.5)
    box(metal,front-s*.19,4.56,z,.52,.12,9.49)
    for(let y=5.87,j=0;y<h-.83;y+=3,j++){
      if(theater&&j>0)continue
      face(style+(j%2?16:8),theater?8:y,theater?6.5:3)
      if(!theater)fronts.face(8+style,x,y,z+4.73,15.92,3)
      if(style%3===1||palette==='iron')box(frame,front-s*.12,y-1.47,z,.42,.12,9.46)
      if(theater||palette==='creole'||(style===3&&j===0)){
        box(metal,front-s*.76,y-1.34,z,1.58,.11,9.21)
        box(metal,front-s*1.51,y-.39,z,.086,.075,9.23)
        for(let k=-18;k<=18;k++)box(metal,front-s*1.51,y-.85,z+.25*k,.035,.97,.035)
        for(const k of [-4,0,4])beam(metal,[front-s*.1,y-2.1,z+k],[front-s*1.43,y-1.4,z+k],.088)
      }
    }
    for(const d of [0,.21,.41])box(frame,front-s*(.3-d*.5),h-d,z,.73-d,.12,9.62)
    if(style%2===1)for(let q=-4;q<=4;q++)box(frame,front-s*.37,h-.45,z+q,.47,.39,.22)
    if(style===2||style===6){
      box(facade,front,h+.56,z,.5,1.4,5.5)
      box(frame,front,h+1.29,z,.78,.21,5.88)
    }
    if(style%3===0)for(let k=-1;k<=1;k++)cylinder(metal,x+3,h+.59,z+k*1.24,.63,1.2)
    shadow(front-s*.95,z,4.8,11)
    if(theater){
      box('#ac2720',8,4.15,z,4.6,1.54,8.2)
      panel(8,4.17,z+4.12,4.4,1.12,'GAME DAY',cream,metal)
      panel(5.68,4.17,z,7.95,1.12,'STATE LEAGUE BASEBALL',cream,metal,-pi/2)
      for(let j=0;j<19;j++)for(const y of [3.5,4.8]){
        put('lit',cream,5.77+j*.235,y,z+4.14,.09,.09,.08)
        put('lit',cream,5.66,y,z+4-j*.44,.08,.09,.09)
      }
      box(brass,7.83,10.15,z,1.68,10.5,.53)
      panel(7.83,10.15,z+.28,1.56,10.38,'PARAMOUNT','#ad1d18','#fff3bc',0,true)
      for(const y of [6,13])box(metal,9,y,z,2,.2,.18)
    }else{
      const color=pick([team.primary,'#732c30','#245041','#976133','#2b485a'])
      const shop=['BREAD & BUTTER','THE RECORD SHOP','CORNER CAFÉ','BOOKSELLERS','BALLPARK GRILL','FLOWERS','COFFEE HOUSE','THE OUTFITTER'][style]
      if(style%3===2){
        box(metal,front-s*.85,3.41,z,1.8,.12,8.98)
        for(const e of sides)beam(metal,[front,4.45,z+e*3.88],[front-s*1.65,3.41,z+e*3.88],.06)
      }else{
        for(let k=-8;k<=8;k++){
          const fabric=style%2&&k%2?cream:color
          box(fabric,front-s*.91,3.24,z+k*.52,1.75,.072,.524,0,0,s*.36)
          box(fabric,front-s*1.72,2.81,z+k*.52,.055,.25,.524)
        }
      }
      if(i>0&&i<9){
        const title=i===3?(team.universeCity?(s===1?team.universeCity.farm:'CLUB MUSEUM'):
          s===1?'THE BALLPARK GRILL':team.city.toUpperCase()+' KITCHEN'):shop
        panel(front-s*.68,4.07,z,7.48,.93,title,metal,cream,-s*pi/2)
        if(i%3===2){
          const a=z+3.33
          box(metal,front-s*1.08,5.76,a,2.23,.09,.108)
          beam(metal,[front,6.41,a],[front-s*1.98,5.76,a],.065)
          for(const d of [-.49,.49])cylinder(metal,front-s*(1.31+d),5.61,a,.045,.36)
          panel(front-s*1.31,5.07,a+.067,1.54,.88,shop.split(' ').at(-1),color,cream)
        }
      }
      if(night||sunset){
        put('lit','#ffce88',front-s*.85,3.05,z,.055,.04,7.91)
        put('halo','#ef9b48',front-s*1.45,.047,z,5,11,1,0,-pi/2)
      }
    }
    if(!mall&&feature!=='market'&&i===4&&s===1){
      const blade=['neon','theater','deco','canopy'].includes(feature),text=label.toUpperCase()
      box(metal,front-3,7,z,6,.18,.18)
      beam(metal,[front,8.37,z],[front-5.87,7,z],.088)
      for(const d of [1.1,5.7])box(brass,front-d,6.89,z,.09,.38,.09)
      if(blade){
        box(brass,front-4,8,z,2.14,9.2,.55)
        box(metal,front-1.7,10.86,z,3.5,.18,.17)
        for(const e of sides)for(let k=0;k<27;k++)put('lit',cream,front-1.025*e-4,3.62+k*.338,z+.38,.065,.065,.065)
        panel(front-4,8,z+.3,2,9,text,'#99243d',cream,0,true)
      }else{
        box(metal,front-3,6,z,5.85,1.84,.4)
        for(const y of [5.12,6.88])box(brass,front-3,y,z,5.86,.075,.47)
        panel(front-3,6,z+.22,5.74,1.7,text,team.primary,'#fff5ce')
      }
    }
    const path=s*(avenue-(plaza?3.6:4.1))
    if(!(i===4&&s===1)&&!(i===3&&s===1&&!mall)&&!(mall&&i===3&&s===1)&&!(feature==='market'&&i>=3&&i<=6)){
      const a=z+1.29+s*.89
      shadow(path,a,4.5,3.2)
      cylinder('#694733',path,2.9,a,.34,5.8)
      if(palms){
        for(let k=0;k<13;k++){
          const r=k*2.4,dx=Math.sin(r),dz=Math.cos(r),size=1.92+.65*Math.cos(k)
          for(let j=0;j<4;j++){
            const q=(j+.5)*.25,leafY=5.78+2.4*q-3*q*q+k*.057
            put('globe',green(),path+q*size*dx,leafY,a+q*size*dz,.62-.32*q,.12,.91,r,Math.atan((6*q-2.4)/size))
          }
        }
      }else if(feature==='pine'){
        put('needle',green(),path,6.72,a,5.92,8.36,5.92)
      }else for(let k=0;k<6;k++){
        const b=k*pi*.4,dx=Math.sin(b)*1.42,dz=Math.cos(b)*1.44
        beam('#624231',[path,2.6,a],[path+dx,5.4,a+dz],.18)
        leaves(path+dx,5.24+rng()*1.36,a+dz,4.58,4.72,green(),k)
        if(k%2===0)leaves(path+dx*.6,7.26,a+dz*.6,4.7,4.4,'#739c4a',k+.35)
      }
      const lamp=path-.58*s
      cylinder(metal,lamp,1.94,z-1,.11,3.9)
      cylinder(metal,lamp,.33,z-1,.33,.64)
      put('globe',night||sunset?'#ffdc8b':cream,lamp,4.08,z-1,.55,.72,.55)
      put('spire',metal,lamp,4.53,z-1,.78,.36,.78)
      if(night){
        put('halo','#ffd688',lamp,4.08,z-1,3.2,3.2,1)
        put('halo','#ffc268',lamp,.05,z-1,6.7,7.3,1,0,-pi/2)
        put('lit','#ffda97',lamp,4.12,z-1,.49,.77,.52)
        put('lit','#e3b172',front-s*.24,3.58,z,.08,.055,7.46)
      }
      if(i%2===1){
        for(const y of [2.31,3.48])box(metal,lamp+s*.51,y,z-1,1.13,.045,.07)
        panel(lamp+s*.55,2.9,z-.935,.88,1.15,team.id,team.primary,cream)
      }
    }
    if(!paradeDay&&plaza&&i%3===0){
      const u=path-s*(feature==='rail'||feature==='tram'?1.13:1.64)
      for(let k=0;k<2;k++){
        const a=z-2-k*3.6
        shadow(u,a,3,2.5)
        cylinder(metal,u,1.2,a,.08,2.45);cylinder('#e6c89b',u,.94,a,1.54,.12)
        put('spire',k?'#ab3d29':team.primary,u,2.55,a,3.27,.7,3.27)
        for(const q of sides){
          cylinder(metal,u+q,.27,a,.12,.5)
          cylinder('#bd7242',u+q,.53,a,.53,.12)
        }
      }
    }
  }
  if(!paradeDay&&(mall||feature==='circle'||feature==='green')){
    const x=mall?-1.55:0,z=mall?-.5:-19
    cylinder('#746456',x,.28,z,5,.56);cylinder(cream,x,.56,z,5.2,.21)
    cylinder(water,x,.68,z,4.83,.08)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      beam('#b2e5ee',[x+2*Math.sin(a),.71,z+2*Math.cos(a)],[x,1.59,z],.07)
    }
    cylinder('#986445',x,1,z,.63,1.26);cylinder(water,x,1.71,z,1.55,.18)
    put('globe','#c1e9e7',x,1.99,z,.52,.8,.52)
  }
  if(!paradeDay&&['rail','tram'].includes(feature)){
    for(const x of [-2.4,-.85,.85,2.4])box('#aeb1ae',x,.043,0,.13,.08,108)
    for(let j=0;j<3;j++){
      const z=-42+11*j
      box(team.primary,-1.63,1.69,z,2.95,3.29,10.77)
      pane('#729393',-1.63,2.26,z,3,1.55,10.85)
      box(cream,-1.63,3.38,z,3.15,.3,11)
    }
  }
  // A curved LED vault, suspended on ribs instead of individual tiles.
  if(feature==='canopy'){
    const pixels=canvasTex(512,1024,c=>{
      c.fillStyle='#27225c';c.fillRect(0,0,512,1024)
      for(let y=0;y<1024;y+=4){
        for(let x=0;x<512;x+=4){
          const a=x*.025+Math.sin(y*pi/256)*2.4
          const v=.5+.5*Math.cos(a+y*pi/128)
          c.fillStyle='hsl('+(192+136*v)+',96%,'+(38+35*v)+'%)'
          c.fillRect(x,y,3.4,3.4)
        }
      }
    })
    pixels.wrapT=T.RepeatWrapping
    const shell=new T.PlaneGeometry(22,76,48,1)
    const points=shell.attributes.position
    for(let j=0;j<points.count;j++){
      const a=points.getX(j)*.106
      points.setXYZ(j,11.8*Math.sin(a),7.65+8.2*Math.cos(a),points.getY(j)-2)
    }
    const roof=new T.Mesh(shell,new T.MeshBasicMaterial({map:pixels,side:T.DoubleSide}))
    scene.add(roof)
    for(let j=0;j<=8;j++){
      const z=-40+j*9.5
      for(const e of sides){
        cylinder(metal,e*10.69,5.52,z,.27,11.04)
        beam(metal,[e*10.69,8.62,z],[e*8.4,13.15,z],.17)
      }
      for(let k=-12;k<12;k++){
        const point=i=>[11.8*Math.sin(i*.097),7.49+8.2*Math.cos(i*.097),z]
        beam(metal,point(k),point(k+1),.12)
      }
    }
  }else if(feature==='market'){
    const z=-19
    for(const e of sides){
      for(const h of [-.44,.44])cylinder(metal,e*7.7+h,4.61,z,.16,9.22)
      for(let j=0;j<9;j++)beam(metal,[e*7.7-.44,j,z],[e*7.7+.44,j+1,z],.072)
      beam(metal,[e*7.7,5.62,z],[e*5.18,8.4,z],.15)
      beam(metal,[e*7.7,9.22,z],[e*3.8,10.49,z],.115)
    }
    for(const y of [8,10.53])box(metal,0,y,z,16.75,.17,.36)
    panel(0,9.26,z+.25,15.68,2.42,label.toUpperCase(),'#8e151b','#ffde9d')
    for(let j=-21;j<=21;j++)for(const y of [8,10.53])put('lit','#ff9d4a',j*.37,y,z+.28,.095,.095,.09)
  }else if(feature==='skyway'){
    box(metal,0,9,-19,avenue*2,3,4)
    fronts.face(26,0,9,-16.98,avenue*2,2.73)
    panel(0,7.5,-16.81,10,1.05,label.toUpperCase(),metal,cream)
  }else if(plaza||palette==='creole'){
    for(let i=0;i<5;i++){
      const point=k=>[avenue*k/12,7.35+k*k*.009,-36+i*11]
      for(let k=-12;k<12;k++){
        beam(metal,point(k),point(k+1),.028)
        const [x,y,z]=point(k)
        if(k===-12)continue
        cylinder(metal,x,y-.084,z,.046,.16)
        put('lit','#ffe6aa',x,y-.21,z,.145,.18,.145)
        if(night||sunset)put('halo','#ffb857',x,y-.21,z,1.12,1.12,1)
      }
    }
  }
  // Shoppers stay on the sidewalks, clear of the road and tram tracks.
  const people=[]
  for(let i=0;i<(paradeDay?32:22);i++){
    const side=i%2?1:-1,dir=i%4<2?1:-1
    const gathering=paradeDay||i%5===0
    const lane=paradeDay?3.25:plaza?1.66:7.31
    const x=side*(lane+(gathering?1.83:dir===1?.08:1.05)+.25*rng())
    const z=paradeDay?-20+Math.floor(i/2)*2.12:-32+Math.floor(i/2)*4.27+rng()
    if(!paradeDay&&mall&&side<0&&Math.abs(z)<13)continue
    const speed=.91+.245*rng()
    const fan=createFan(team,{id:2210+i,x,y:.024,z,speed,
      act:paradeDay?'cheer':gathering?'talk':'walk',yaw:gathering?-side*pi/2:dir===1?0:pi})
    if(fan){
      people.push({...fan,z,velocity:gathering?0:speed*dir})
      scene.add(fan.mesh)
    }
  }
  // The east-west artery runs behind the pedestrian district.

  for(const side of sides){
    for(let j=-3;j<=3;j++)box(cream,side*8,.05,-56.5+j,2,.018,.45)
    cylinder(metal,side*9,2.6,-52.3,.15,5.2)
    box(metal,side*9,4.72,-52.3,.62,1.48,.46)
    put('lit','#fd5d41',side*9,5.1,-52,.34,.34,.14)
  }
  fronts.finish()
  profiles.finish()
  const parade=dressCity(team,{scene,avenue,box,panel})
  const fleet=roadCars(scene,true,night,false,midtown)
  function walk(t){
    parade?.(t)
    fleet.begin()
    for(const row of curb)fleet.put(...row)
    for(let n=0;n<24;n++){
      const sign=n%2?1:-1
      const u=((t*8.6+Math.floor(n/2)*26+sign*5+104)%104)-52
      if(n<8)fleet.put(n,sign*u*2.6,.044,cross+sign*1.87,sign*pi/2)
      else if(n<16){
        if(!plaza&&!paradeDay)fleet.put(n,-sign*2.3,.044,sign*u,sign===1?0:pi)
      }else{
        const street=streets[0]*(n<20?-1:1)
        fleet.put(n,street-sign*1.87,.043,sign*u,sign===1?0:pi)
      }
    }
    // The two outer boulevards carry through traffic on their own clocks.
    for(let n=0;n<16;n++){
      const sign=n%2?1:-1,street=streets[1+Math.floor(n/8)]*(n%8<4?-1:1)
      const z=((t*(7.5+Math.floor(n/8)*1.6)+Math.floor(n/2)*55+street*3+420)%110)-55
      fleet.put(24+n,street-sign*1.86,.044,sign*z,sign===1?0:pi)
    }
    fleet.finish()
    for(const {mesh,z,velocity,pose} of people){
      mesh.position.z=z+velocity*t
      pose(t)
    }
  }
  const shapes={
    box:()=>new T.BoxGeometry(),lit:()=>new T.BoxGeometry(),
    leaf:()=>broadleafCrown(),needle:()=>coniferCrown(),halo:()=>new T.PlaneGeometry(),shade:()=>new T.PlaneGeometry(),
    round:()=>new T.CylinderGeometry(.5,.5,1,18),mesa:()=>new T.CylinderGeometry(.31,.5,1,12),
    ridge:()=>new T.DodecahedronGeometry(.5),rock:()=>new T.DodecahedronGeometry(.5),spire:()=>new T.ConeGeometry(.5,1,12),
    globe:()=>new T.SphereGeometry(.5,12,8),
    pediment:()=>new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-.5,0),new T.Vector2(.5,0),new T.Vector2(0,1)]),{depth:1,bevelEnabled:false}).translate(0,0,-1)
  }
  for(const [kind,items] of batches){
    const material=kind==='lit'?new T.MeshBasicMaterial():kind==='leaf'||kind==='needle'?foliageMaterial():
      kind==='halo'||kind==='shade'?haloMaterial():new T.MeshLambertMaterial()
    if(kind==='shade'){material.blending=T.NormalBlending;material.opacity=.76}
    const mesh=new T.InstancedMesh(shapes[kind](),material,items.length)
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))})
    mesh.name=kind;scene.add(mesh)
  }
  const blocks=new T.Group()
  blocks.add(...scene.children.filter(o=>(o.isMesh||o.isGroup)&&o!==sky&&o.name!=='ridge'))
  scene.add(blocks)
  const path=points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  // Keep street level centered until we clear the storefronts, then
  // swing over the waterfront or inland side of the park to its gate.
  const turn=(coast?-1:1)*(team.index%2?1:-1)*(.73+(team.seed%31)/53)
  const eye=path([[-1,5,299],[1,7,286],[5,37,264],[28*turn,61,237],[58*turn,77,199],[51*turn,74,158],[29*turn,66,108],[11*turn,62,64],[0,40,34]])
  const aim=path([[mall?5:0,7,mall?271:231],[1,10,236],[19*turn,12,208],[53*turn,9,159],[31*turn,8,104],[0,9,55],[0,6,4],[0,3,-28],[0,3,-45]])
  function fly(view,t){
    walk(t+4)
    const u=Math.max(0,Math.min(1,t/9))
    // Match the street lens at the handoff and ease into the bowl.
    const p=u*(.62+u*(1.14-.76*u))
    view.scene.add(blocks);blocks.position.z=townOrigin
    const lens=Math.max(55,Math.min(82,66/view.camera.aspect))
    const blend=T.MathUtils.smoothstep(p,0,.118)
    const [start,focus]=[new T.Vector3(mall?-.8:-2,5.4,townOrigin+24),new T.Vector3(mall?5.3:0,mall?7.35:midtown?21:Math.min(15,site.top*.31),townOrigin+(mall?-4:-44))]
    const field=mall?60:56
    view.shot(start.lerp(eye.getPoint(p),blend),focus.lerp(aim.getPoint(p),blend),T.MathUtils.lerp(Math.min(90,Math.max(field,field*1.35/view.camera.aspect)),lens,blend))
    view.renderer.render(view.scene,view.camera)
    scene.add(blocks);blocks.position.z=0
  }
  function shot(camera,t){
    const wide=t<4,k=wide?t/4:(t-4)/5.5,focus=new T.Vector3()
    walk(t)
    if(parade){
      const z=-14+1.42*t
      camera.position.set(3.72*Math.cos(t*.43),2.61+.69*Math.sin(t*.57),z+12.1)
      focus.set(0,2.28,z+2.5)
    }else if(team.universeCity){
      camera.position.set(Math.sin(t*.37)*2.7,5.4,16+Math.cos(t*.32)*2)
      focus.set(0,parade?4:5.8,-8)
    }else if(wide&&midtown){
      camera.position.set(-5+k*9,68-k*19,67-k*23)
      focus.set(0,36,-52)
    }else if(wide&&coast){
      camera.position.set(-32+k*24,17-k*4,-58.5)
      focus.set(1,site.top*.39,-86)
    }else if(wide){
      camera.position.set(-19+k*18,36+height*.38-k*10,54-k*21)
      focus.set(0,mall?5:site.top*.26,-50)
    }else{
      camera.position.set(mall?-.8:-2+k*3,5.4-2.3*k,24-(mall?6:10)*k)
      focus.set(mall?5.3:0,mall?7.35:midtown?21:Math.min(15,site.top*.31),mall?-4:-44)
    }
    const field=wide?(midtown?72:coast?80:47):midtown?67:mall?60:56
    camera.fov=Math.min(90,Math.max(field,field*1.35/camera.aspect))
    // Downtown flyover shots can place skylines several hundred metres from
    // the lens. A farther near plane improves depth precision in those views.
    camera.near=Math.max(.048,Math.min(.2,camera.position.distanceTo(focus)*.0012))
    camera.lookAt(focus)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    sky.position.copy(camera.position)
  }
  return {scene,shot,fly}
}

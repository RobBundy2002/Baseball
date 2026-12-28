import {createFan} from './plaza-fans.js'
import {dressCity} from './universe-city.js'
import * as T from 'three'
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
  const glass=palette==='glass',coast=['river','harbor'].includes(feature)
  const plaza=mall||['circle','rail','tram'].includes(feature)||['plaza','market','canopy','balcony','green','skyway'].includes(feature)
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
    const width=canvas.width=vertical?128:768,len=canvas.height=vertical?1024:156
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,len);ctx.fillStyle=ctx.strokeStyle=ink
    ctx.lineWidth=5;ctx.strokeRect(6,6,width-12,len-12)
    ctx.font='900 94px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
    if(vertical)[...text].forEach((ch,i)=>ctx.fillText(ch,width/2,(i+.55)*(len-28)/text.length+14,width-24))
    else ctx.fillText(text,width/2,len*.56,width-38)
    sign(x,y,z,w,h,canvas,rot)
  }
  const windowTone=()=>night&&rng()<.58?'#ffcf80':pick(['#254153','#40545c','#52687a','#2e414f'])
  const pane=(...a)=>put(night?'lit':'box',...a)
  const shadow=(x,z,w,d)=>put('round',plaza?'#865343':'#857e71',x,.031,z,w,.008,d)
  const green=()=>pick(['#375d35','#55813f','#6c933e','#497139'])
  box('#727367',0,-.62,-5,420,1,285)
  for(let i=0;i<30;i++){
    const x=(i-15)*13,h=(mall?14:20)+rng()*11+Math.sin(i*.83)*6
    put('ridge',mall?'#547966':'#5b7480',x,0,-150-rng()*15,66,h*2,72,i)
  }
  for(let i=0;i<86;i++){
    const x=pick(sides)*(24+rng()*115),z=-128+rng()*155
    if(Math.abs(x)<115||z< -50)continue
    const h=height*(.24+rng()),w=6+rng()*12,d=8+rng()*9
    box(pick(colors),x,h/2,z,w,h,d)
    box('#63737b',x,h+.8,z,w*.64,1.6,d*.74)
    for(let y=3;y<h-1;y+=3)pane(windowTone(),x,y,z,w+.12,1.56,d+.13)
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
      box(pick(colors),x,h*.5,z,w,h,13.4)
      box('#665f59',x,h,z,w+.15,.34,13.6)
      box('#918983',x,h+.68,z,w*.47,1.4,7)
      for(let y=3;y<h-.67;y+=3)pane(windowTone(),x,y,z,w+.11,1.39,13.49)
    }
  }
  const site={...cityView(team,120,1),x:0,z:-86}
  if(!team.affiliateLevel)cityModel(site,{put,box,cylinder,beam,night,sign})
  // The civic district is shared by the standalone downtown shot and
  // the flyover. Its local coordinates meet the stadium road at z=159.5.
  const limit=Math.max(19,(site.width??33)*.5+3)
  const garden=(x,z,i)=>{
    cylinder('#6a5038',x,1.96,z,.39,3.92)
    put('rock',i%2?'#355b3c':'#568042',x,4.1,z,5.46,5.6+i%3,5.18,i)
  }
  if(!coast){
    const civic=feature==='circle'
    box('#b7aa95',0,-.032,-86,128,.14,54)
    box('#64824d',0,.042,-86,123,.022,49)
    box('#d3c8ac',0,.074,-86,8,.043,53)
    box('#c4b89f',0,.056,-86,129,.043,4.5)
    // Build a pedestrian square with a paved ring and radial walks in
    // front of City Hall, leaving its steps and the stadium axis open.
    if(team.id==='NY'){
      // The square faces the lower arcade, beneath the stepped crown.
      for(let k=0;k<4;k++)box('#c2ad91',0,.17+.19*k,-78.55-k*.48,19-k,.23,1.25)
      box('#463f39',0,4.5,-80.92,17,9,.46)
      for(let k=-4;k<=4;k++)box('#efd6ae',k*2,4.49,-80.42,.61,9,.97)
      for(let k=-3;k<=3;k++)box('#a38555',k*2,2.76,-80.47,1.08,4.17,.49)
      box('#d5bb94',0,9,-80.52,18.42,.76,2)
      panel(0,8.11,-79.89,10.5,1.38,'CITY   HALL','#594534',cream)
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
        for(let y=2;y<h-.58;y+=3.24)pane(windowTone(),x,y,z,w+.13,1.52,d+.1)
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
    box('#474951',0,.009,-1,14,.014,109)
    for(const s of sides){
      box('#e1d5bd',s*7,.08,-1,.2,.17,100)
      box('#efc362',s*.16,.024,-1,.08,.01,100)
      for(let j=-49;j<45;j+=6)box(cream,s*3.5,.023,j,.12,.01,2.5)
      for(let j=-6;j<=6;j++)box(cream,j,.023,s*10,.52,.01,2.3)
      for(let j=-45;j<=35;j+=16){
        const x=s*5.8,z=j+s*2
        box(pick([team.primary,'#ecb655','#9b4336','#b8caca']),x,.59,z,1.96,.84,4.3)
        box('#2f404d',x,1.19,z,1.74,.57,2.4);box('#afb7b6',x,1.5,z,1.76,.12,2.46)
        for(const k of sides){
          put('lit',s===1?cream:'#f8543e',x+k*.69,.66,z+2.16,.4,.16,.08)
          for(const q of sides)put('round',metal,x+k*.95,.37,z+1.36*q,.7,.2,.7,0,0,pi/2)
        }
      }
    }
  }
  for(const s of sides)for(let i=0;i<10;i++){
    const z=40-i*9.55,front=s*avenue,x=front+8*s
    const theater=mall&&s===1&&i===4
    const h=theater?14:7.8+3*Math.floor(rng()*(glass?7:mall?2:4))
    const facade=theater?'#e8c897':pick(colors),trim=pick([cream,'#bda995','#d4b488'])
    box(facade,x,h/2,z,16,h,9.42)
    box('#5c5450',x,h+.18,z,16,.35,9.85)
    box(trim,x,h-.24,z,16.6,.44,10)
    box('#837872',x,h+.83,z,4,1.4,3)
    box(metal,front,1.88,z,.26,3.65,9.4)
    for(let k=-2;k<=2;k++)pane(windowTone(),front-s*.18,1.73,z+1.81*k,.18,2.98,1.65)
    box(trim,front-s*.22,3.94,z,.8,.29,9.77)
    for(let y=5.8;y<h-.84;y+=3)for(let k=-1;k<=1;k++){
      const a=z+k*2.9
      if(theater&&y>6)continue
      const cy=theater?8:y
      if(theater){
        put('round',metal,front,10,a,2.3,.42,2.3,0,0,pi/2)
        box(trim,front,12,a,.7,.2,2.4)
      }
      box(metal,front,cy,a,.35,theater?4:2,theater?2.3:1.58)
      pane(windowTone(),front-s*.18,cy,a,.09,theater?3.76:1.78,1.38)
      box(trim,front-s*.25,cy-(theater?2:1),a,.38,.15,1.98)
      box(trim,front-s*.23,cy,a,.1,theater?4:1.9,.09)
      if(palette==='creole'){
        box(metal,front-s*.75,y-1,a,1.67,.12,2.98)
        box(metal,front-s*1.52,y,a,.1,.1,2.98)
        for(let j=-4;j<=4;j++)box(metal,front-s*1.52,y-.5,a+.33*j,.04,1,.04)
      }
    }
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
      const color=pick([team.primary,'#97312d','#235e55','#c68133'])
      box(color,front-s*.77,3.34,z,1.74,.25,8.8,0,0,s*.31)
      box(color,front-s*1.56,2.98,z,.14,.35,8.8)
      if(i===4||i===6||i===2)panel(front-s*.65,4.19,z,6.65,.95,i===4&&s===-1?team.city.toUpperCase():pick(['COFFEE','BOOKS','MARKET','CAFE']),metal,cream,-s*pi/2)
    }
    if(!mall&&feature!=='market'&&i===4&&s===1){
      const blade=['neon','theater','deco'].includes(feature),text=label.toUpperCase()
      box(metal,front-3,7,z,6,.26,.25)
      if(blade){
        box(brass,front-4,8,z,2.14,9.2,.55)
        panel(front-4,8,z+.3,2,9,text,'#99243d',cream,0,true)
      }else{
        box(metal,front-3,6,z,5.85,1.84,.4)
        panel(front-3,6,z+.22,5.74,1.7,text,team.primary,'#fff5ce')
      }
    }
    const path=s*(avenue-4.2)
    if(!(i===4&&s===1)&&!(mall&&i===3&&s===1)&&!(feature==='market'&&i>=3&&i<=6)){
      const a=z+2
      shadow(path,a,4.5,3.2)
      cylinder('#694733',path,2.9,a,.34,5.8)
      if(palms){
        for(let k=0;k<9;k++){
          const r=k*.698
          put('rock',green(),path+1.14*Math.sin(r),5.74,a+1.14*Math.cos(r),.89,.54,3.63,r,.31)
        }
      }else if(feature==='pine'){
        for(let k=0;k<3;k++)put('spire',green(),path,3+k*1.66,a,4.5-k,5,4.5-k)
      }else for(let k=0;k<6;k++){
        const b=k*pi*.4,dx=Math.sin(b)*1.42,dz=Math.cos(b)*1.44
        beam('#624231',[path,2.6,a],[path+dx,5.4,a+dz],.18)
        put('rock',green(),path+dx,5.6+rng()*1.38,a+dz,4,3.73,4,k)
      }
      const lamp=path-.58*s
      cylinder(metal,lamp,1.94,z-1,.11,3.9)
      cylinder(metal,lamp,.33,z-1,.33,.64)
      put('globe',night||sunset?'#ffdc8b':cream,lamp,4.08,z-1,.55,.72,.55)
      put('spire',metal,lamp,4.53,z-1,.78,.36,.78)
      if(i%2===1)panel(lamp+s*.58,2.85,z-.97,1,.68,team.id,team.primary,cream)
    }
    if(!paradeDay&&plaza&&i%3===0){
      const u=path-s*1.64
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
  if(feature==='canopy'||feature==='skyway'||feature==='market'){
    const count=feature==='canopy'?32:1
    for(let j=0;j<count;j++){
      const z=-19+j*1.66
      if(count>1){
        for(let i=-6;i<=6;i++)put('lit',pick(['#de4dab','#43b8e1','#efc36b']),i*1.8,15-i*i*.11,z,1.83,.32,1.7,0,0,-i*.12)
      }else{
        box(metal,0,9,z,avenue*2,3,4)
        panel(0,9,z+2.04,avenue*1.8,2.88,label.toUpperCase(),feature==='market'?'#b71c21':'#2e6674',cream)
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
    panel(side*avenue-side*.64,4.2,9,7,1,team.universeCity?(side===1?team.universeCity.farm:'CLUB MUSEUM'):side===1?'THE BALLPARK GRILL':team.city.toUpperCase()+' KITCHEN',team.primary,cream,-side*pi/2)
  }
  const parade=dressCity(team,{scene,avenue,box,panel})
  const cars=[]
  for(let n=0;n<(plaza||paradeDay?8:16);n++){
    const side=n%2?1:-1
    const car=new T.Group(),paint=pick([team.primary,cream,'#bc4239','#5695b8','#eeb448'])
    function part(color,x,y,z,w,h,d){
      const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
      m.position.set(x,y,z);car.add(m)
    }
    part(paint,0,.61,0,1.88,.78,4.28)
    part('#314859',0,1.24,-.24,1.68,.53,2.37)
    part(paint,0,1.54,-.24,1.72,.1,2.4)
    for(const s of sides){
      part('#fff2ba',s*.67,.72,2.15,.41,.22,.05)
      part('#ed3f2f',s*.67,.72,-2.15,.41,.22,.05)
      for(const d of sides)part(metal,s*.91,.34,d*1.34,.2,.61,.66)
    }
    car.rotation.y=n<8?side*pi/2:side===1?0:pi
    cars.push(t=>{
      const u=((t*7+Math.floor(n/2)*26+side*5+104)%104)-52
      car.position.set(...(n<8?[side*u*2.6,0,cross+side*1.87]:[-side*2.3,0,side*u]))
    })
    scene.add(car)
  }
  function walk(t){
    parade?.(t)
    cars.forEach(fn=>fn(t))
    for(const {mesh,z,velocity,pose} of people){
      mesh.position.z=z+velocity*t
      pose(t)
    }
  }
  const shapes={
    box:()=>new T.BoxGeometry(),lit:()=>new T.BoxGeometry(),
    round:()=>new T.CylinderGeometry(.5,.5,1,18),mesa:()=>new T.CylinderGeometry(.31,.5,1,12),
    ridge:()=>new T.DodecahedronGeometry(.5),rock:()=>new T.DodecahedronGeometry(.5),spire:()=>new T.ConeGeometry(.5,1,12),
    globe:()=>new T.SphereGeometry(.5,12,8),
    pediment:()=>new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-.5,0),new T.Vector2(.5,0),new T.Vector2(0,1)]),{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  }
  for(const [kind,items] of batches){
    const material=kind==='lit'?new T.MeshBasicMaterial():new T.MeshLambertMaterial()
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
    const [start,focus]=[new T.Vector3(mall?-.8:-2,5.4,townOrigin+24),new T.Vector3(mall?5.3:0,mall?7.35:Math.min(15,site.top*.31),townOrigin+(mall?-4:-44))]
    const field=mall?60:56
    view.shot(start.lerp(eye.getPoint(p),blend),focus.lerp(aim.getPoint(p),blend),T.MathUtils.lerp(Math.min(90,Math.max(field,field*1.35/view.camera.aspect)),lens,blend))
    view.renderer.render(view.scene,view.camera)
    scene.add(blocks);blocks.position.z=0
  }
  function shot(camera,t){
    const wide=t<4,k=wide?t/4:(t-4)/5.5
    walk(t)
    if(parade){
      const z=-14+1.42*t
      camera.position.set(3.72*Math.cos(t*.43),2.61+.69*Math.sin(t*.57),z+12.1)
      camera.lookAt(0,2.28,z+2.5)
    }else if(team.universeCity){
      camera.position.set(Math.sin(t*.37)*2.7,5.4,16+Math.cos(t*.32)*2)
      camera.lookAt(0,parade?4:5.8,-8)
    }else if(wide&&coast){
      camera.position.set(-32+k*24,17-k*4,-58.5)
      camera.lookAt(1,site.top*.39,-86)
    }else if(wide){
      camera.position.set(-19+k*18,36+height*.38-k*10,54-k*21)
      camera.lookAt(0,mall?5:site.top*.26,-50)
    }else{
      camera.position.set(mall?-.8:-2+k*3,5.4-2.3*k,24-(mall?6:10)*k)
      camera.lookAt(mall?5.3:0,mall?7.35:Math.min(15,site.top*.31),mall?-4:-44)
    }
    const field=wide?(coast?80:47):mall?60:56
    camera.fov=Math.min(90,Math.max(field,field*1.35/camera.aspect))
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    sky.position.copy(camera.position)
  }
  return {scene,shot,fly}
}

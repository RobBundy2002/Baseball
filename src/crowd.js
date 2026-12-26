import * as T from 'three'
import {departures} from './park-events.js'
import {canvasTex} from './ground.js'

// Use the scoring frame, so replay seeking cannot restart a second wave.
export function homeRunWave(g){
  const p=g?.play
  if(g?.walkoff&&g.phase==='result'&&!p?.homer)return {x:0,z:0,age:g.age}
  if(!p?.homer||g.phase!=='result')return null
  if(p.landing){
    const [x,,z]=p.landing.point
    return {x,z,age:g.age-Math.max(0,p.landing.time-p.elapsed-.35)}
  }
  const [x,z]=p.pos||[g.ball?.[0]||0,g.ball?.[2]??-120]
  const r=Math.max(1,Math.hypot(x,z))
  const projected=p.flight&&p.air?p.flight(p.air):r+6
  const scale=Math.min(r+17,Math.max(r+3,projected))/r
  return {x:x*scale,z:z*scale,age:g.age}
}
export function responseAt(wave,x,z){
  if(!wave)return 0
  const elapsed=wave.age-Math.hypot(x-wave.x,z-wave.z)/66
  const smooth=x=>x*x*(3-2*x)
  const clamp=x=>Math.min(1,Math.max(0,x))
  return smooth(clamp(elapsed/.32))*(1-smooth(clamp((elapsed-1.09)/.86)))
}
const easeFoul=t=>Math.max(0,Math.sin(Math.min(1,t/1.45)*Math.PI))

// The lower terrace behind home gets seated figures with jointed arms.
// Grouping the rest by section keeps the cost to nine instanced draws.
export function standFor(g){
  if(!g||g.cage)return false
  if(g.pregame?.part==='anthem')return true
  if(g.warming)return false
  const close=g.runs&&Math.abs(g.runs[0]-g.runs[1])<=1
  return !!(g.walkoff||g.phase==='change'&&g.half===1||close&&g.inning>=g.opts?.innings&&(g.strikes===2||g.on?.[2]||g.outs===2))
}
export function attendance(g){
  if(!g)return 1
  const record=g.opts?.records?.[1],played=record?record.w+record.l:0
  const interest=g.opts?.championship?1:played?.73+.27*record.w/played:.943
  const away=g.opts?.records?.[0]
  const draw=away?.w+away?.l?away.w/(away.w+away.l):.5
  const rivalry=g.rivalry
  const seats=g.opts?.championship?1:Math.min(1,interest+.13*(draw-.5)+(rivalry?.035:0))
  return seats*(1-departures(g))*(g.warming?.63+.37*Math.min(1,(g.time||0)/45):1)
}

export function populate(root,fans,tint,hue,id='SLB'){
  const numbers={value:new T.Vector3(7,23,42)}
  const occupied={value:1},standing={value:0},chant={value:0},rally={value:-1}
  const clock={value:0},cheers={value:0}
  const target={value:new T.Vector3()},contact={value:0}
  const visitors={value:new T.Color(hue)},awaySection={value:0},awayPlay={value:0}
  const crowd=[],impact={value:new T.Vector3(0,0,-1)}
  const showSigns=supporters(root,fans,hue,id)
  let last,landing
  // Choose a real seat once for each souvenir, then aim the incoming ball
  // at that fan's raised hand. A board strike takes precedence over seats.
  root.userData.souvenir=g=>{
    const p=g.play
    const foul=p.foul&&g.msg==='Foul ball'&&g.ball?.[1]>1.8&&p.elapsed<p.air
    const catchable=p.homer&&p.landing?.kind==='stands'
    if(!foul&&!catchable)return null
    if(last!==(p.token||p)){
      last=p.token||p
      const x=catchable?p.landing.point[0]:g.ball[0]+Math.sign(g.ball[0])*5,z=catchable?p.landing.point[2]:g.ball[2]+3
      let distance=catchable?1.65:12
      landing=null
      for(const [[a,b,c],,size] of fans){
        const d=Math.hypot(x-a,z-c,catchable?p.landing.point[1]-b-1.43*size:0)
        if(d<distance){landing=[a+.22,b+1.43*size,c];distance=d}
      }
    }
    return landing
  }
  root.userData.animate=(t,cheer=0,g,economy=false)=>{
    for(const {mesh,detail,simple} of crowd)mesh.geometry=economy?simple:detail
    const dt=Math.max(0,Math.min(.1,t-clock.value))
    clock.value=t;occupied.value+=(attendance(g)-occupied.value)*(g?.warming||!g?1:1-Math.exp(-dt*.21))
    const rival=g?.teams?.[0]
    if(rival)visitors.value.set(rival.primary)
    awaySection.value=rival?(g.rivalry?.72:.35):0
    awayPlay.value=g?.half===0?1:0
    const lineup=g?.teams?.[1]?.roster
    if(lineup)numbers.value.set(lineup[0].number,lineup[3].number,lineup[9].number)
    standing.value+=(Number(standFor(g))-standing.value)*(1-Math.exp(-dt*4.7))
    chant.value=g?.phase==='change'&&g.half===1?g.age*(.86+(g.teams[1].index%5)*.12):0
    rally.value=g?.phase==='change'&&g.inning===7&&g.half===1?g.age:t-(root.userData.rallyAt??-10)
    cheers.value+=(Number(cheer)-cheers.value)*(1-Math.exp(-dt*3.6))
    // The nearest sections stand and track the ball over the railing.
    const play=g?.play,ball=g?.ball,hit=homeRunWave(g)
    if((play?.foul||play?.homer&&g.age+play.elapsed>play.landing?.time-.29)&&g.phase==='result'&&root.userData.souvenir(g)){
      target.value.set(...landing)
      contact.value=1
      impact.value.set(landing[0],landing[2],g.age)
      return
    }
    if(hit)impact.value.set(hit.x,hit.z,hit.age)
    else impact.value.z=-1
    showSigns(t,cheers.value,hit,occupied.value)
    if(play&&ball&&!play.throw&&play.holder<0&&ball[1]>1.7){
      target.value.set(...ball)
      contact.value=1
    }else if(g?.msg?.includes('Foul')&&g.phase==='result'){
      const side=(g.pitch?.x||0)<0?-1:1
      target.value.set(20*side,4,-2)
      contact.value=easeFoul(g.age)
    }else contact.value=Math.max(0,contact.value-3.2*dt)
  }
  const groups=Array.from({length:9},()=>[])
  for(const fan of fans){
    const [[x,,z],,,,,close]=fan
    const section=Math.floor((Math.atan2(z+45,x)+Math.PI)*4/Math.PI)%8
    groups[close?8:section].push(fan)
  }
  const material=new T.MeshLambertMaterial({vertexColors:true})
  material.onBeforeCompile=shader=>{
    shader.uniforms.visitors=visitors
    shader.uniforms.awaySection=awaySection
    shader.uniforms.awayPlay=awayPlay
    shader.uniforms.favorites=numbers
    shader.uniforms.occupied=occupied
    shader.uniforms.stadiumTime=clock
    shader.uniforms.cheers=cheers
    shader.uniforms.standing=standing;shader.uniforms.chant=chant
    shader.uniforms.hitPoint=target;shader.uniforms.rallyTime=rally
    shader.uniforms.contactStrength=contact
    shader.uniforms.homerImpact=impact
    shader.vertexShader=`
      attribute vec3 skinTone;
      attribute vec4 headwear;
      attribute vec2 part;
      uniform float occupied, stadiumTime, cheers, contactStrength, standing, chant, rallyTime;
      uniform vec3 hitPoint,homerImpact,favorites,visitors;
      uniform float awaySection,awayPlay;
    `+shader.vertexShader
      .replace('#include <color_vertex>',`
        vec3 accent=part.y>0.5 ? headwear.rgb : vec3(.019,.033,.065);
        vColor=vec4(instanceColor*color.r + skinTone*color.g + accent*color.b,1.);
        float style=fract(dot(instanceMatrix[3].xz,vec2(.3127,.7241)));
        // The visitors cluster behind the third-base dugout. A nearby
        // rivalry fills a larger portion of the section with away colors.
        float visitor=step(style,awaySection)*step(6.,-instanceMatrix[3].x)*step(-36.,instanceMatrix[3].z);
        if(visitor>.5&&(color.r>.92||(part.y>.5&&part.y<2.5&&headwear.a>.5)))vColor.rgb=visitors;
        if(color.r>.92&&part.y<.5){
          if(style<.19&&fract(position.y*13.)<.31)vColor.rgb=mix(vColor.rgb,vec3(.94),.5);
          if(style>.7&&part.x!=0.)vColor.rgb=mix(vColor.rgb,headwear.rgb,.75);
          if(style>.36&&style<.6&&abs(position.x)<.06)vColor.rgb*=.61;
        }
        if(part.y>2.5)vColor.rgb=color;
        if(part.y>3.5)vColor.rgb=mix(vec3(.94,.88,.66),vec3(.015,.025,.047),step(.39,instanceColor.g));
        if(part.y>4.5){
          float number=style<.36?favorites.x:style<.7?favorites.y:favorites.z;
          float digit=part.y<12.?floor(number/10.):mod(number,10.);
          int masks[10]=int[10](63,6,91,79,102,109,125,7,127,111);
          int segment=int(mod(part.y-5.,7.));
          if((masks[int(digit)]&(1<<segment))==0||(number<10.&&part.y<12.))vColor.rgb=instanceColor;
        }
      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float phase=dot(instanceMatrix[3].xz,vec2(8.21,17.91));
        float wave=sin(phase+stadiumTime*(1.6+fract(phase)));
        float impulse=max(0.,sin(phase+stadiumTime*6.3));
        vec3 toward=hitPoint-instanceMatrix[3].xyz;
        float reach=contactStrength*(1.-smoothstep(3.,12.,length(toward)));
        float surge=0.;
        if(homerImpact.z>=0.){
          float delay=distance(instanceMatrix[3].xz,homerImpact.xy)/66.;
          float lag=homerImpact.z-delay;
          surge=smoothstep(0.,.32,lag)*(1.-smoothstep(1.09,1.95,lag));
        }
        float backing=abs(visitor-awayPlay);
        float ordinary=cheers*smoothstep(.1,.78,fract(phase*.47))*(1.-.56*backing);
        float energy=max(reach,max(surge,ordinary*(homerImpact.z>=0.?.34:1.)));
        float stand=standing*smoothstep(.05,.64,fract(phase*.314));
        if(rallyTime>=0.&&rallyTime<6.){
          vec2 p=instanceMatrix[3].xz+vec2(0.,49.);
          float phaseAngle=atan(p.y,p.x);
          float ripple=smoothstep(.77,.998,cos(phaseAngle-.91+rallyTime*1.24));
          float waveFront=ripple*smoothstep(.0,.45,rallyTime)*(1.-smoothstep(5.,5.9,rallyTime));
          energy=max(energy,waveFront);
          stand=max(stand,waveFront);
        }
        if(chant>0.){
          float call=sin(chant*6.25-1.1-instanceMatrix[3].x*.087)*.5+.5;
          energy=max(energy,stand*(.26+.74*call));
        }
        if(part.y>1.5&&part.y<2.5&&headwear.a<.5)transformed=vec3(0.,.951,.036);
        if(part.y>2.5&&part.y<3.5&&fract(phase*.66)<.64)transformed=vec3(.132,.418,.22);
        if(part.x!=0.){
          // Pivot around the shoulder. Some fans clap, others reach overhead.
          vec3 shoulder=vec3(part.x*.198,.73,.01);
          vec3 arm=transformed-shoulder;
          float clap=sin(phase+stadiumTime*(6.8+2.6*style))*.5+.5;
          float rise=mix(energy*(2.08+impulse*.45),1.13+clamp(toward.y*.16,-.45,1.12),reach);
          float bend=.15+clap*.22+rise;
          arm.yz=mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*arm.yz;
          arm.x-=part.x*max(0.,arm.z)*(.28+.31*clap)*(1.-energy);
          arm.x+=part.x*max(0.,arm.y)*energy*.28;
          transformed=shoulder+arm;
        }
        float lift=smoothstep(.15,.74,position.y);
        transformed.y+=stand*.375*smoothstep(.04,.39,position.y);
        transformed.z-=stand*.166*(1.-lift);
        transformed.y+=(wave*.017+energy*(.19+.16*impulse))*lift;
        transformed.x+=wave*(.033+energy*.034)*lift;
        float chat=(1.-energy)*(1.-standing)*smoothstep(.54,.92,sin(phase+stadiumTime*.69));
        float turn=.48*chat*sign(sin(phase))*smoothstep(.69,.95,position.y);
        transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;
        transformed.x+=chat*.074*sign(sin(phase))*lift;
        vec2 toBall=homerImpact.xy-instanceMatrix[3].xz;
        float hustle=surge*(1.-smoothstep(1.,6.,length(toBall)));
        float across=dot(toBall,normalize(instanceMatrix[0].xz));
        transformed.x+=clamp(across,-1.,1.)*hustle*(.58+.19*wave);
        transformed.y+=hustle*(.13*impulse+.19*lift);
        float gapX=homerImpact.x-instanceMatrix[3].x;
        transformed.x+=sign(gapX)*.32*surge*lift*(1.-smoothstep(.4,4.,distance(instanceMatrix[3].xz,homerImpact.xy)));
        transformed.z+=.043*lift*sin(phase+stadiumTime*1.27);
        transformed.z+=reach*.27*lift;
        transformed.x+=reach*clamp(dot(toward,instanceMatrix[0].xyz)*.08,-.23,.23)*lift;
        transformed.y+=(reach*.22+surge*(.25+.12*impulse))*lift;
        if(fract(phase*13.738)>occupied)transformed=vec3(0.);
      `)
  }
  const caps=[hue,'#0c1d32','#f0e8d2','#183359',hue]
  const hair=['#291d17','#261b16','#7a4930','#623321','#cd9c5c','#a6a4a3','#171418']
  for(const [j,rows] of groups.entries()){
    if(!rows.length)continue
    const geometry=spectator(j===8)
    const mesh=new T.InstancedMesh(geometry,material,rows.length)
    const faces=new T.InstancedBufferAttribute(new Float32Array(rows.length*3),3)
    const hats=new T.InstancedBufferAttribute(new Float32Array(rows.length*4),4)
    geometry.setAttribute('skinTone',faces)
    geometry.setAttribute('headwear',hats)
    const transform=new T.Object3D()
    rows.forEach(([pos,rot,size,shirt,skin],i)=>{
      const phase=pos[0]*12.37+pos[2]*6.85
      const cap=Math.cos(phase*2.4)>.04
      const cloth=cap?caps[i%caps.length]:hair[i%hair.length]
      const hat=tint(cloth)
      hats.setXYZW(i,hat.r,hat.g,hat.b,cap?1:0)
      transform.position.set(...pos)
      transform.scale.set(.96+.105*Math.sin(phase),size,.94)
      transform.rotation.y=rot+Math.sin(i*6.86)*.29
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      mesh.setColorAt(i,tint(shirt))
      const {r,g,b}=tint(skin);faces.setXYZ(i,r,g,b)
    })
    // Small projected crowds share the same instance positions and colors.
    const simple=j===8?spectator(false):terrace()
    simple.setAttribute('skinTone',faces)
    simple.setAttribute('headwear',hats)
    crowd.push({mesh,detail:geometry,simple})
    mesh.addEventListener('dispose',()=>{(mesh.geometry===simple?geometry:simple).dispose()})
    root.add(mesh)
  }
}

function spectator(close){
  const points=[],colors=[],indices=[],parts=[]
  const shirt=[1,0,0],face=[0,1,0],navy=[0,0,1],trim=[.18,0,.82]
  // Cross sections allow the chin, elbows and knees to move forward.
  function form(color,rings,n,x=0,arm=0,hat=0){
    const start=points.length/3
    for(const [y,w,d,z=0,dx=0] of rings)for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n
      points.push(x+dx+w*Math.sin(a),y,z+d*Math.cos(a))
      colors.push(...color)
      parts.push(arm,hat)
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
      const a=start+i*n+j,b=start+i*n+(j+1)%n
      indices.push(a,b,b+n,a,b+n,a+n)
    }
  }
  if(close){
    form(shirt,[[.24,.18,.128],[.44,.19,.142],[.68,.23,.143],[.74,.211,.118],[.79,.1,.09]],10)
    form(trim,[[.752,.141,.111],[.794,.099,.094]],9)
    form(face,[[.763,.067,.065],[.86,.073,.072]],8)
    form(face,[[.806,.047,.052,.064],[.844,.084,.088,.045],[.91,.107,.116,.032],[1.014,.109,.11,.026]],10)
    form(face,[[.876,.021,.016,.143],[.899,.018,.023,.148],[.94,.01,.008,.135]],6)
    form([0,.24,.16],[[.846,.022,.006,.134],[.853,.028,.006,.135]],6)
    form(navy,[[.954,.12,.125,.025],[1.016,.119,.129,.025],[1.067,.094,.107,.026],[1.092,.03,.033,.02],[1.093,.001,.001,.02]],10,0,0,1)
    form(navy,[[.959,.126,.084,.147],[.972,.132,.086,.144],[.98,.008,.011,.146]],9,0,0,2)
    form(navy,[[.839,.079,.066,-.028],[.98,.116,.09,-.019]],9,0,0,1)
    // Contrasting placket, team chest stripe and sewn sleeve cuffs.
    form(navy,[[.417,.007,.006,.147],[.696,.008,.005,.145]],4,0,0,4)
    form(navy,[[.613,.206,.138,.011],[.643,.215,.139,.011]],10,0,0,4)
    form(navy,[[.651,.037,.007,.139],[.696,.032,.007,.128]],5,.085,0,4)
    // Two stitched digits on the close crowd mesh. Segment masks follow
    // the current leadoff hitter, cleanup hitter and starting pitcher.
    for(let k=0;k<2;k++){
      const x=k?.053:-.053
      const bars=[[0,.065],[.036,.033],[.036,-.033],[0,-.065],[-.036,-.033],[-.036,.033],[0,0]]
      bars.forEach(([dx,dy],i)=>{
        const y=.531+dy,w=dx?.009:.043,h=dx?.034:.009
        form(navy,[[y-h,w,.006,.152],[y+h,w,.006,.152]],4,x+dx,0,5+i+7*k)
      })
    }
    form([.245,.074,.02],[[.369,.037,.021,.246],[.425,.08,.063,.254],[.513,.073,.046,.265]],6,.126,1,3)
    for(let i=0;i<4;i++)form([.36,.119,.035],[[.464,.023,.026,.269],[.534,.023,.029,.266],[.56,.012,.018,.262]],5,.071+i*.038,1,3)
    for(const s of [-1,1]){
      form(navy,[[.903,.003,.004,.14],[.911,.012,.01,.14],[.924,.004,.003,.14]],5,s*.045)
      form(navy,[[.931,.022,.01,.135],[.94,.027,.008,.134]],5,s*.046)
      form([.18,.36,.14],[[.857,.009,.007,.137],[.87,.043,.007,.133]],5,s*.053)
      form(face,[[.857,.009,.01,.023],[.893,.024,.022,.015],[.922,.008,.007,.02]],5,s*.105)
      form(shirt,[[.537,.073,.077,.036],[.683,.085,.086,.016],[.728,.069,.066],[.757,.016,.02]],7,s*.206,s)
      form(trim,[[.533,.076,.081,.04],[.56,.079,.083,.033]],7,s*.206,s)
      form(face,[[.397,.038,.047,.212,-s*.069],[.433,.051,.069,.158,-s*.044],[.476,.061,.098,.09],[.559,.063,.065,.032]],7,s*.207,s)
      form(face,[[.368,.026,.026,.244],[.402,.055,.071,.235],[.454,.032,.048,.235],[.465,.005,.01,.235]],6,s*.126,s)
      form(navy,[[.04,.058,.06,.32],[.24,.084,.078,.308],[.32,.097,.206,.162],[.385,.079,.184,.146],[.393,.017,.014,.196]],7,s*.112)
      form([.5,0,.28],[[.003,.07,.111,.359],[.049,.072,.116,.353],[.092,.056,.058,.313]],6,s*.116)
    }
  }else{
    form(shirt,[[.06,.188,.16],[.65,.237,.148],[.775,.112,.093]],5)
    form(face,[[.75,.073,.078,.036],[.964,.129,.127,.035]],5)
    form(navy,[[.944,.138,.139,.031],[1.098,.033,.033,.031]],5,0,0,1)
    for(const s of [-1,1]){
      form(face,[[.37,.044,.052,.122,-s*.036],[.566,.067,.072,.044]],4,s*.205,s)
      form(shirt,[[.533,.08,.079,.04],[.71,.063,.08]],4,s*.204,s)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

// Low-detail, forward-facing shirts, faces, ball caps and arms. Retains
// the same color and motion channels as the full spectator mesh.
function terrace(){
  const vertices=[],colors=[],parts=[],indices=[]
  function panel(x,y,z,w,h,color,arm=0,hat=0){
    const n=vertices.length/3
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      vertices.push(x+u*w,y+v*h,z+.012*v)
      colors.push(...color);parts.push(arm,hat)
    }
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  panel(0,.05,0,.206,.71,[1,0,0])
  panel(0,.75,.044,.102,.225,[0,1,0])
  panel(0,.95,.06,.13,.112,[0,0,1],0,1)
  for(const side of [-1,1])panel(side*.209,.398,.08,.047,.33,[0,1,0],side)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

// Signs are kept outside the center pitch sightline. The holders' cards
// bob above the rail on the same delayed reaction as their neighbors.
function supporters(root,fans,hue,id){
  const rows=fans.filter(([[x,y,z],,,,,close])=>{
    const index=Math.sin(x*89.31+y*67.43+z*33.25)*4289
    return close&&Math.abs(x)>4.6&&index-Math.floor(index)<.032&&y>3.1
  })
  if(!rows.length)return ()=>{}
  rows.forEach((fan,i)=>{if(i%4===3)fan[2]*=.73})
  const map=canvasTex(1024,128,c=>{
    for(let i=0;i<4;i++){
      c.fillStyle='#fff3c5';c.fillRect(0,0,256,128)
      c.fillStyle=hue;c.fillRect(5,5,246,118)
      c.fillStyle=['#122039','#ffed9b','#f2f3fe','#fff7ec'][i];c.fillRect(14,16,228,96)
      c.fillStyle=['#fff4df','#803148','#22314e','#e53e52'][i];c.textAlign='center'
      c.font='italic 900 81px sans-serif'
      c.fillText(['GO '+id,'K !','LET’S GO','BALL PLEASE!'][i],126,93,212)
      c.translate(256,0)
    }
  })
  const material=new T.MeshBasicMaterial({map})
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv.x=(vMapUv.x+float(gl_InstanceID%4))/4.;')
  }
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.716,.351),material,rows.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const temp=new T.Object3D()
  root.add(mesh)
  return (t,cheer,wave,attendance)=>{
    rows.forEach(([[x,y,z],rot,size],j)=>{
      const rank=(x*8.21+z*17.91)*13.738
      temp.scale.setScalar(rank-Math.floor(rank)>attendance?0:1)
      const phase=t*2.63+j*.74
      const lift=wave?responseAt(wave,x,z):cheer*(.68+.32*Math.cos(phase))
      temp.rotation.set(-.053,rot,Math.sin(phase)*.121,'YXZ')
      temp.position.set(x+.38*Math.sin(rot),y+size*(.614+lift*.71+.022*Math.sin(phase)),z+.38*Math.cos(rot))
      temp.updateMatrix()
      mesh.setMatrixAt(j,temp.matrix)
    })
    mesh.instanceMatrix.needsUpdate=true
  }
}

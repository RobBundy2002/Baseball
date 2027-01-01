import {chantRate} from './field-audio.js'
import {billPoint} from './headwear.js'
import * as T from 'three'
import {seatVisitors} from './seat-visitors.js'
import {crowdSeat,souvenirHand,standPortraits,portraitVertex,portraitFragment} from './stand-detail.js'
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
// Spatial batches keep off-camera sections out of the draw list.
export function playReaction(g){
  const p=g?.play
  if(g?.ceremony||g?.walkoff||p?.homer||p?.insideHomer)return 1
  if(g?.cage||g?.warming)return 0
  const defense=g?.half===0
  if(p?.robbed||p?.outs>1)return defense?.96:.61
  if(p?.runs)return defense?.57:.88
  if(p?.caught&&(p.dive||p.jump))return defense?.81:.48
  if(p?.hit)return defense?.31:.56
  if(g?.phase==='result'&&g.msg==='Strikeout')return defense?(g.outs===3?.86:.54):.19
  if(!g?.active||!p||p.dash)return 0
  if(p.tag||p.throw?.base===4)return .68
  if(p.throw)return p.throw.relay?.28:.22
  if(p.ground)return .13
  if(p.foul)return .17
  // Build anticipation on a deep drive before the umpire makes a call.
  return .14+.5*T.MathUtils.smoothstep(p.rangeFeet||0,266,405)*T.MathUtils.smoothstep(g.age,.25,1.49)
}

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
  const primetime=g.opts?.time===2?.024:0
  const city=g.opts?.home?.universeCity
  const place=city?.place
  const form=record?.last||[]
  const momentum=form.length>=5?.012*(form.reduce((n,result)=>n+Number(result),0)-form.length*.5):0
  const drawBonus=played>20&&draw>.585?.029:0
  const race=played>=32&&place!=null?(place<=2?.061:place>=4?-.085:0):0
  const rings=city?.champs?.includes(city.year-1)?.055:0
  const races=race+momentum+drawBonus+rings+(played>=32&&record.w>=played*.51?.04:0)
  const weekday=played?0:(((g.opts?.home?.index??0)*7+(g.opts?.away?.index??0)*3)%11)*.006
  const seats=g.opts?.championship||g.opts?.postseason?1:Math.min(1,interest+.13*(draw-.5)+(rivalry?.061:0)+primetime+races-weekday)
  return seats*(1-departures(g))*(g.warming?.63+.37*Math.min(1,(g.time||0)/45):1)
}

export function populate(root,fans,tint,hue,id='SLB'){
  const playoffs={value:0},homeColor={value:new T.Color(hue)}
  const numbers={value:new T.Vector3(7,23,42)}
  const occupied={value:1},standing={value:0},solemn={value:0},chant={value:0},rally={value:-1}
  const clock={value:0},cheers={value:0}
  const target={value:new T.Vector3()},contact={value:0}
  const visitors={value:new T.Color(hue)},awaySection={value:0},awayPlay={value:0}
  const crowd=[],impact={value:new T.Vector3(0,0,-1)}
  const showSigns=supporters(root,fans,hue,id)
  const winner={value:new T.Vector4()}
  let last,recipient
  // Choose a real seat once for each souvenir, then aim the incoming ball
  // at that fan's raised hand. A board strike takes precedence over seats.
  root.userData.souvenir=g=>{
    const p=g.play
    const foul=p.foul&&g.msg==='Foul ball'&&g.ball?.[1]>1.8&&p.elapsed<p.air
    const catchable=p.homer&&p.landing?.kind==='stands'
    if(!foul&&!catchable)return null
    if(last!==(p.token||p)){
      last=p.token||p
      const point=catchable?p.landing.point:[g.ball[0]+Math.sign(g.ball[0])*5,g.ball[1],g.ball[2]+3]
      recipient=crowdSeat(fans,point,catchable?2.3:12,occupied.value,catchable)
    }
    if(!recipient)return null
    const age=catchable?g.age+p.elapsed-p.landing.time:g.age-.67
    root.userData.catchSpot=recipient.pos
    return souvenirHand(recipient.pos,recipient.dir,recipient.size,age)
  }
  root.userData.animate=(t,cheer=0,g,economy=false)=>{
    // From the plate each far spectator is only a few pixels tall. Keep
    // the same rows and reactions without running full rigs across the bowl.
    const stretch=g?.stretch!=null||!g&&root.userData.preview?.moment==='stretch'
    root.userData.stretchSeats=stretch
    const fixed=g&&!g.replay&&!g.warming&&!g.interview&&['ready','meter','delivery'].includes(g.phase)
    // Keep distant rows cheap through contact and stagger their return as
    // the field camera opens up. Never downgrade the nearest section.
    const live=g?.phase==='live'
    for(let i=0;i<crowd.length;i++){
      const {mesh,detail,simple,close,section}=crowd[i]
      const distant=!close&&(fixed||live&&g.age<.32+section*.078)
      const geometry=!stretch&&(economy||distant)?simple:detail
      if(mesh.geometry!==geometry)mesh.geometry=geometry
    }
    const dt=Math.max(0,Math.min(.1,t-clock.value))
    const preview=!g&&root.userData.preview
    const rain=g&&!g.opts?.championship?Math.max(root.userData.wet||0,g.rainDelay?1:0):0
    playoffs.value=Number(!!(g?.opts?.postseason||g?.opts?.championship||preview?.moment==='playoffs'))
    const turnout=preview?preview.occupancy*(preview.moment==='exit'?1-.37*T.MathUtils.smoothstep(preview.cycle,0,6):1):playoffs.value?1:attendance(g)*(1-.136*rain)
    clock.value=t
    occupied.value+=(turnout-occupied.value)*(g?.warming||!g?1:1-Math.exp(-dt*.21))
    root.userData.occupancy=occupied.value
    const moment=preview?.moment
    const cycle=preview?.cycle??0
    if(moment==='homer')cheer=1-T.MathUtils.smoothstep(cycle,3.7,6.2)
    if(stretch)cheer=.55+.17*Math.sin((g?.stretch??cycle)*5.45)
    if(moment==='tension')cheer=.25
    if(moment==='playoffs')cheer=.74+.22*Math.cos(cycle*7)
    root.userData.reaction=cheer
    const rival=g?.teams?.[0]
    if(rival)visitors.value.set(rival.primary)
    awaySection.value=rival?(g.rivalry?.72:.35):0
    awayPlay.value=g?.half===0?1:0
    const lineup=g?.teams?.[1]?.roster
    if(lineup)numbers.value.set(lineup[0].number,lineup[3].number,lineup[9].number)
    standing.value+=(Number(standFor(g)&&(g.phase!=='change'||g.inning===7)||moment==='playoffs'||moment==='tension'||moment==='stretch'||moment==='homer'&&cycle<4.5)-standing.value)*(1-Math.exp(-dt*4.7))
    solemn.value+=(Number(g?.pregame?.part==='anthem')-solemn.value)*(1-Math.exp(-dt*3.8))
    const chantAge=(t-(root.userData.chantAt??-10))*chantRate(g?.teams?.[1]?.index??0)
    chant.value=chantAge>=0&&chantAge<6.3?chantAge:moment==='stretch'||moment==='playoffs'?cycle:g?.phase==='change'&&g.half===1&&g.inning===7?g.age*(.86+(g.teams[1].index%5)*.12):0
    rally.value=moment==='stretch'?cycle:g?.phase==='change'&&g.inning===7&&g.half===1?g.age:t-(root.userData.rallyAt??-10)
    cheers.value+=(Number(cheer)-cheers.value)*(1-Math.exp(-dt*(cheer>cheers.value?5.6:2.35)))
    // The nearest sections stand and track the ball over the railing.
    const play=g?.play,ball=g?.ball,hit=moment==='homer'?{x:7,z:-114,age:cycle}:homeRunWave(g)
    const landing=g?.phase==='result'&&play&&(play.foul||play.homer&&g.age+play.elapsed>play.landing?.time-.31)&&root.userData.souvenir(g)
    winner.value.w=0
    if(!landing)root.userData.catchSpot=null
    showSigns(t,cheers.value,hit,occupied.value)
    if(landing){
      const age=play.homer?g.age+play.elapsed-play.landing.time:g.age-.67
      winner.value.set(...recipient.pos,T.MathUtils.smoothstep(age,-.31,-.04))
      target.value.set(...landing)
      contact.value=1-T.MathUtils.smoothstep(age,.04,.82)
      impact.value.set(landing[0],landing[2],age)
      return
    }
    if(hit)impact.value.set(hit.x,hit.z,hit.age)
    else impact.value.z=-1
    if(play&&ball&&!play.throw&&play.holder<0&&ball[1]>1.7){
      target.value.set(...ball)
      if(play.foul){
        const h=Math.max(1,Math.hypot(ball[0],ball[2]))
        const anticipate=Math.min(2.9,h*.14)
        target.value.x+=ball[0]/h*anticipate
        target.value.z+=ball[2]/h*anticipate
      }
      contact.value=1
    }else if(g?.msg?.includes('Foul')&&g.phase==='result'){
      const side=(g.pitch?.x||0)<0?-1:1
      target.value.set(20*side,4,-2)
      contact.value=easeFoul(g.age)
    }else contact.value=Math.max(0,contact.value-3.2*dt)
  }
  // Use small spatial batches around the backstop. A single bounding sphere
  // for both foul lines intersects the batting camera even behind the lens.
  const groups=new Map(),ordinals=Array(9).fill(0)
  for(const fan of fans){
    const [[x,,z],,,,,close]=fan
    const angle=(Math.atan2(z+45,x)+Math.PI)*4/Math.PI
    const section=close?8:Math.floor(angle)%8
    const key=close?'box:'+Math.floor(x/11)+':'+Math.floor(z/11):Math.floor(angle*2)%16
    if(!groups.has(key))groups.set(key,{rows:[],indices:[],close,section})
    const group=groups.get(key)
    group.rows.push(fan)
    // The previous section-wide ordinal controls cap, hair and yaw.
    group.indices.push(ordinals[section]++)
  }
  function shirtSheet(){
    return canvasTex(768,128,(c,w,h)=>{
      c.fillStyle='#000';c.fillRect(0,0,w,h)
      c.fillStyle='white';c.textAlign='center';c.textBaseline='middle'
      c.font='900 108px "Barlow Condensed",sans-serif'
      for(let i=0;i<10;i++)c.fillText(String(i),32+i*64,64,62)
      c.font='italic 900 88px "Barlow Condensed",sans-serif'
      c.fillText(id,704,64,116)
    })
  }
  function shaderMaterial(atlas){
  const material=new T.MeshLambertMaterial({vertexColors:true})
  material.customProgramCacheKey=()=>atlas?'crowd-front':'crowd-upper'
  if(atlas){
    material.userData.print=shirtSheet()
    material.addEventListener('dispose',()=>material.userData.print.dispose())
  }
  material.onBeforeCompile=shader=>{
    shader.uniforms.winner=winner
    if(atlas){
      shader.uniforms.lettering={value:material.userData.print}
      shader.uniforms.spectators={value:atlas}
      shader.fragmentShader='uniform sampler2D spectators,lettering; varying vec3 portraitUV; varying vec4 shirtTexel;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+portraitFragment)
    }
    shader.uniforms.visitors=visitors;shader.uniforms.playoffs=playoffs;shader.uniforms.homeColor=homeColor
    shader.uniforms.awaySection=awaySection
    shader.uniforms.awayPlay=awayPlay
    shader.uniforms.favorites=numbers
    shader.uniforms.occupied=occupied
    shader.uniforms.stadiumTime=clock
    shader.uniforms.cheers=cheers
    shader.uniforms.standing=standing;shader.uniforms.solemn=solemn;shader.uniforms.chant=chant
    shader.uniforms.hitPoint=target;shader.uniforms.rallyTime=rally
    shader.uniforms.contactStrength=contact
    shader.uniforms.homerImpact=impact
    shader.vertexShader=`
      ${atlas?'varying vec3 portraitUV; varying vec4 shirtTexel;':''}
      uniform vec4 winner;
      attribute vec3 skinTone;
      attribute vec4 headwear;
      attribute vec2 part;
      uniform float occupied, stadiumTime, cheers, contactStrength, standing, solemn, chant, rallyTime;
      uniform vec3 hitPoint,homerImpact,favorites,visitors;
      uniform float awaySection,awayPlay,playoffs; uniform vec3 homeColor;
    `+shader.vertexShader
      .replace('#include <color_vertex>',`
        vec3 accent=part.y>0.5 ? headwear.rgb : vec3(.019,.033,.065);
        vColor=vec4(instanceColor*color.r + skinTone*color.g + accent*color.b,1.);
        float style=fract(dot(instanceMatrix[3].xz,vec2(.3127,.7241)));
        // The visitors cluster behind the third-base dugout. A nearby
        // rivalry fills a larger portion of the section with away colors.
        float visitorsBay=1.-smoothstep(8.,23.,distance(instanceMatrix[3].xz,vec2(-29.,-6.)));
        float visitor=step(style,awaySection*(.54+1.2*visitorsBay))*step(6.,-instanceMatrix[3].x)*step(-36.,instanceMatrix[3].z);
        if(visitor>.5&&(color.r>.92||(part.y>.5&&part.y<2.5&&headwear.a>.5)))vColor.rgb=visitors;
        if(playoffs>.5&&visitor<.5&&color.r>.92&&part.y<.5&&style<.94){
          float bay=mod(floor(atan(instanceMatrix[3].z+49.,instanceMatrix[3].x)*4.),3.);
          vColor.rgb=bay<1.?vec3(.95,.93,.86):homeColor;
        }
        if(color.r>.92&&part.y<.5){
          float fabricTint=fract(dot(instanceMatrix[3].xz,vec2(.787,.533)));
          vColor.rgb*=.76+.28*fabricTint;
          float stripe=smoothstep(.705,.718,position.y)*(1.-smoothstep(.733,.75,position.y));
          vColor.rgb=mix(vColor.rgb,vec3(.96,.93,.82),stripe*.63*step(.66,style));
          vec3 trim=visitor>.5?visitors:homeColor;
          if(style>.22&&style<.44&&position.y>.705)
            vColor.rgb=mix(vColor.rgb,trim,.7*smoothstep(.05,.18,abs(position.x)));
          if(style>.55&&style<.75&&part.x!=0.&&abs(position.y-.62)<.035)
            vColor.rgb=mix(vColor.rgb,vec3(.94,.89,.8),.78);
          if(style<.19&&part.x!=0.)vColor.rgb=mix(vColor.rgb,vec3(.94),.51);
          if(style>.7&&part.x!=0.)vColor.rgb=mix(vColor.rgb,headwear.rgb,.75);
          if(style>.36&&style<.6&&abs(position.x)<.004)vColor.rgb*=.83;
          if(style>.82&&part.x==0.){
            float seam=1.-smoothstep(.002,.009,abs(abs(position.x)-.075));
            vColor.rgb=mix(vColor.rgb,trim,.8*seam);
          }
          if(style<.105&&part.x==0.&&position.y>.67)
            vColor.rgb=mix(vColor.rgb,trim,.77);
        }
        if(part.y>2.5)vColor.rgb=color;

      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float phase=dot(instanceMatrix[3].xz,vec2(8.21,17.91));
        float catchWeight=distance(instanceMatrix[3].xyz,winner.xyz)<.05?winner.w:0.;
        ${atlas?'portraitUV=vec3(0.);'+portraitVertex:''}
        if(part.y==2.&&style<.4&&visitor<.5)vColor.rgb=mix(headwear.rgb,instanceColor,.85);
        if(part.y==20.)vColor.rgb=skinTone;
        if(part.y==0.&&color.g>.95&&part.x==0.&&position.y>.75){
          vColor.rgb*=.77+.28*smoothstep(.78,.91,position.y);
          transformed.x*=.89+.19*style;
        }
        if(part.y==1.&&position.y>1.01)vColor.rgb*=1.18;
        if(part.y==25.)vColor.rgb=skinTone;
        if(part.y==26.)vColor.rgb=visitor>.5?visitors:style>.73?mix(instanceColor,headwear.rgb,.78):instanceColor;
        if(part.y==27.)vColor.rgb=mix(vec3(.96),instanceColor,.25);
        if(part.y==21.){
          if(headwear.a>.5||fract(phase*.723)<.57)transformed=vec3(0.,.94,.012);
          vColor.rgb=headwear.rgb;
        }
        if(part.y==22.){
          if(fract(phase*.537)<.82)transformed=vec3(0.,.94,.012);
          vColor.rgb=vec3(.012,.024,.044);
        }
        float wave=sin(phase+stadiumTime*(1.6+fract(phase)));
        float enthusiasm=fract(phase*3.718);
        float impulse=max(0.,sin(phase+stadiumTime*(4.9+enthusiasm*2.6)));
        vec3 toward=hitPoint-instanceMatrix[3].xyz;
        float reach=contactStrength*(1.-smoothstep(2.,11.+7.*enthusiasm,length(toward)));
        reach*=mix(.55,1.,smoothstep(.05,.56,enthusiasm))+.12*impulse;
        reach=min(reach,1.);
        float flinch=reach*(1.-smoothstep(.9,3.5,length(toward)))*step(enthusiasm,.43);
        reach*=1.-.86*flinch;
        float surge=0.,lookAcross=0.;
        if(homerImpact.z>=0.){
          float delay=distance(instanceMatrix[3].xz,homerImpact.xy)/66.;
          float lag=homerImpact.z-delay-.23*enthusiasm;
          lookAcross=clamp((homerImpact.x-instanceMatrix[3].x)*.092,-1.,1.)*
            smoothstep(-.25,.12,lag)*(1.-smoothstep(.77,1.72,lag))*
            (1.-smoothstep(.12,.42,delay))*(1.-catchWeight);
          surge=smoothstep(0.,.32,lag)*(1.-smoothstep(1.09,1.95,lag));
          // When the ball is secured, the next few rows turn to the
          // souvenir and celebrate with its owner a second time.
          float neighbors=(1.-smoothstep(.035,.132,delay))*(1.-catchWeight);
          float reaction=neighbors*smoothstep(1.2,1.77,lag)*(1.-smoothstep(2.26,3.24,lag));
          surge=max(surge,reaction);
          lookAcross+=reaction*clamp((homerImpact.x-instanceMatrix[3].x)*.44,-1.,1.);
        }
        float backing=abs(visitor-awayPlay);
        float section=fract(sin(dot(floor(instanceMatrix[3].xz/8.),vec2(5.7,13.1)))*123.);
        float lag=.21*section+.31*fract(phase*.71);
        float ordinary=smoothstep(lag,lag+.57,cheers)*smoothstep(.21,.86,fract(phase*.47))*(1.-.56*backing);
        float energy=max(reach,max(surge,ordinary*(homerImpact.z>=0.?.34:1.)));
        float stand=smoothstep(lag,lag+.55,standing)*smoothstep(.05,.64,fract(phase*.314));
        // Pocket celebrations in the sections supporting the play. Let
        // the opposite fans settle back while a nearby group jumps up.
        float bounce=sin(stadiumTime*(5.2+section)+phase*.07)*.5+.5;
        float groupRise=ordinary*smoothstep(.37,.86,section)*(1.-backing);
        stand=max(stand,groupRise*(.76+.24*bounce));
        if(rallyTime>=0.&&rallyTime<6.){
          vec2 p=instanceMatrix[3].xz+vec2(0.,49.);
          float phaseAngle=atan(p.y,p.x);
          float ripple=smoothstep(.77,.998,cos(phaseAngle-.91+rallyTime*1.24));
          float waveFront=ripple*smoothstep(.0,.45,rallyTime)*(1.-smoothstep(5.,5.9,rallyTime));
          energy=max(energy,waveFront);
          stand=max(stand,waveFront);
        }
        if(chant>0.){
          float call=sin(chant*6.25-1.1+enthusiasm*1.62-instanceMatrix[3].x*.087)*.5+.5;
          float response=sin(chant*3.14+enthusiasm*1.14+sign(instanceMatrix[3].x)*1.57+.32*section)*.5+.5;
          stand=max(stand,response*smoothstep(.12,.68,enthusiasm)*smoothstep(.0,.32,chant)*(1.-smoothstep(5.7,6.3,chant)));
          energy=max(energy,stand*(.26+.74*call));
        }
        // Lift the crown and bill together, then tip the opening toward the chest.
        float respect=smoothstep(.02+.12*style,.97,solemn);
        float doff=smoothstep(.15,.92,respect);
        vec3 heart=vec3(.074,.639,.185);
        vec3 brim=vec3(-.055,.977,.167);
        float grip=step(.5,headwear.a);
        if(part.y==2.&&grip<.5)transformed=vec3(0.,.951,.036);
        if(part.y==23.)vColor.rgb=mix(vec3(.038,.018,.009),vec3(.27,.135,.06),style*style);
        if(grip>.5&&(part.y==1.||part.y==2.)){
          vec3 capOffset=transformed-vec3(0.,.952,.015);
          float tip=doff*1.44;
          capOffset.yz=mat2(cos(tip),sin(tip),-sin(tip),cos(tip))*capOffset.yz;
          transformed=mix(vec3(0.,.952,.015),heart,doff)+capOffset+
            vec3(0.,.19,.22)*sin(doff*3.141593);
        }
        energy*=1.-respect;
        wave*=1.-.92*respect;
        // Knees extend as the supporter stands. Keep the upper body rigid
        // instead of stretching the jersey with the rising shoulders.
        stand=max(stand,max(surge,reach)*smoothstep(.07,.52,fract(phase*.28)));
        stand=max(respect,max(stand,ordinary*.83));
        bool glovePart=part.y>2.5&&part.y<3.5;
        bool handPart=part.y==24.;
        if(handPart)vColor.rgb=skinTone;
        if(part.x!=0.){
          // A relaxed upper arm, then a separate forearm that meets the
          // opposite palm during claps. Individual fans choose different beats.
          float side=part.x;
          float clap=.5+.5*sin(phase+stadiumTime*(13.+4.5*style));
          float clapFan=step(.54,fract(phase*.3));
          float applause=clapFan*energy*(1.-reach);
          float flex=(.07+.12*wave)*(1.-energy);
          float cheer=energy*(1.-clapFan)+reach*clapFan;
          float speed=.5+.5*sin(phase+stadiumTime*4.8+side);
          vec3 shoulder=vec3(side*.195,.691,.01);
          vec3 elbow=vec3(side*.216,.447+.045*flex,.061+.05*flex);
          vec3 wrist=vec3(side*(.12+.053*style),.401+flex*.16,.261);
          elbow=mix(elbow,vec3(side*.216,.506,.154),applause);
          wrist=mix(wrist,vec3(side*(.041+.082*clap),.658+.067*speed,.286),applause);
          elbow=mix(elbow,vec3(side*.261,.834+.084*speed,.127),cheer);
          wrist=mix(wrist,vec3(side*(.212+.081*speed),1.066+.099*speed,.205),cheer);
          if(side>0.&&catchWeight>0.){
            vec3 destination=transpose(mat3(instanceMatrix))*toward;
            destination/=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
            wrist=mix(wrist,destination-vec3(0.,.454,.064),catchWeight);
            elbow=mix(elbow,(wrist+shoulder)*.5+vec3(.078,-.05,.046),catchWeight);
          }
          if(side<0.&&respect>0.){
            float take=smoothstep(0.,.22,respect);
            vec3 hand=mix(heart,brim,grip);
            hand=mix(hand,heart+vec3(-.065,-.096,.043),doff*grip);
            hand+=grip*vec3(0.,.19,.22)*sin(doff*3.141593);
            elbow=mix(elbow,vec3(-.215,.51,.147)+grip*(1.-doff)*vec3(-.049,.248,.076),take);
            wrist=mix(wrist,hand,take);
          }
          if(part.y==28.){
            // The short edge stays in the raised hand. Let the loose
            // corner lag behind the wrist as this section rallies.
            float show=step(.75-.59*playoffs,fract(phase*.359))*(1.-clapFan)*(1.-reach)*smoothstep(.19,.66,energy);
            float u=clamp((position.y-.4)*2.5,0.,1.);
            float spin=stadiumTime*7.4+phase-u*1.12;
            vec3 ribbon=vec3(cos(spin)*u*.31+position.x,sin(spin)*u*.34+.13*u,position.z+.064*sin(spin*2.)*u);
            transformed=wrist+show*ribbon;
            vColor.rgb=mix(instanceColor,vec3(.96,.92,.79),u>.8?.23:.91);
          }else if(glovePart){
            vec3 anchor=position.z<.2?vec3(.164,.427,.159):vec3(.125,.468,.297);
            transformed=wrist+vec3(0.,.055,.064)+position-anchor;
            if(respect>.01||fract(phase*.66)<.76&&catchWeight<=0.)transformed=wrist;
          }else if(handPart)transformed=wrist+position-vec3(side*.126,.399,.235);
          else if(part.y>=25.){
            bool sleeve=part.y>25.;
            vec3 a=sleeve?shoulder:elbow,b=sleeve?elbow:wrist;
            vec3 tangent=normalize(b-a),normal=normalize(cross(tangent,vec3(1.,0.,0.)));
            float u=(.7-position.y)/.25;
            transformed=mix(a,b,u)+normal*position.z+cross(normal,tangent)*(position.x-side*.2);
          }
          else if(color.g>.9){
            float u=1.-smoothstep(.396,.554,position.y);
            vec3 offset=position-mix(vec3(side*.207,.554,.032),vec3(side*.138,.396,.212),u);
            vec3 direction=normalize(wrist-elbow);
            vec3 normal=normalize(cross(direction,vec3(1.,0.,0.)));
            transformed=mix(elbow,wrist,u)+vec3(offset.x,0.,0.)+normal*(offset.z-offset.y*.32);
          }else{
            float u=1.-smoothstep(.536,.716,position.y);
            vec3 offset=position-mix(vec3(side*.206,.716,0.),vec3(side*.206,.536,.036),u);
            vec3 direction=normalize(elbow-shoulder);
            vec3 normal=normalize(cross(direction,vec3(1.,0.,0.)));
            transformed=mix(shoulder,elbow,u)+vec3(offset.x,offset.y*.54,0.)+normal*offset.z;
          }
        }
        bool legs=part.x==0.&&position.y<.403&&color.b>.2;
        float rise=mix(.371*stand+.042*energy*impulse,.399,catchWeight);
        transformed.y+=rise*(legs?smoothstep(.04,.39,position.y):1.);
        if(legs)transformed.z-=stand*.18*smoothstep(.24,.32,position.z);
        float lift=legs?0.:smoothstep(.24,.74,position.y)*(1.-catchWeight);
        transformed.x+=(wave*.019+.097*lookAcross)*lift;
        transformed.z+=.043*lift*stand*(1.-energy);
        float brace=smoothstep(.25,.97,transformed.y)*flinch;
        transformed.y-=brace*.18;
        transformed.z-=brace*.135;
        transformed.y+=wave*.007*lift;
        float chat=(1.-energy)*(1.-standing)*smoothstep(.54,.92,sin(phase+stadiumTime*.69));
        float turn=(.49*chat*sign(sin(phase))+.53*lookAcross)*smoothstep(.762,.855,position.y);
        transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;
        transformed.x+=chat*.042*sign(sin(phase))*lift;
        vec2 toBall=homerImpact.xy-instanceMatrix[3].xz;
        float hustle=surge*(1.-smoothstep(1.,6.,length(toBall)));
        float across=dot(toBall,normalize(instanceMatrix[0].xz));
        transformed.x+=clamp(across,-1.,1.)*hustle*.093*lift;
        transformed.z+=(.027*sin(phase+stadiumTime*1.27)+reach*.089)*lift;
        transformed.x+=reach*clamp(dot(toward,instanceMatrix[0].xyz)*.06,-.071,.071)*lift;
        if(headwear.a<0.||(fract(phase*13.738)>occupied&&catchWeight<=0.))transformed=vec3(0.);
      `)
  }
  return material
  }
  const distant=shaderMaterial(null),near=shaderMaterial(standPortraits())
  const caps=[hue,'#0c1d32','#f0e8d2','#183359',hue]
  const hair=['#291d17','#261b16','#7a4930','#623321','#cd9c5c','#a6a4a3','#171418']
  // Build each fan silhouette once per park. Batches need independent
  // instanced attributes but do not need to tessellate the same body again.
  const detailedFan=spectator(true),standFan=spectator(false),farFan=terrace()
  // All batches leave the scene with the park. Share immutable vertex
  // buffers and give each batch its own per-seat attributes.
  const batchGeometry=source=>{
    const geometry=new T.BufferGeometry()
    geometry.setIndex(source.index)
    for(const key in source.attributes)geometry.setAttribute(key,source.attributes[key])
    return geometry
  }
  for(const {rows,indices,close,section} of groups.values()){
    const geometry=batchGeometry(close?detailedFan:standFan)
    const mesh=new T.InstancedMesh(geometry,close?near:distant,rows.length)
    mesh.name=close?'Field box seats':'Upper seats'
    const faces=new T.InstancedBufferAttribute(new Float32Array(rows.length*3),3)
    const hats=new T.InstancedBufferAttribute(new Float32Array(rows.length*4),4)
    geometry.setAttribute('skinTone',faces)
    geometry.setAttribute('headwear',hats)
    const transform=new T.Object3D()
    rows.forEach(([pos,rot,size,shirt,skin],i)=>{
      const phase=pos[0]*12.37+pos[2]*6.85
      const cap=Math.cos(phase*2.4)>.04
      const ordinal=indices[i]
      const cloth=cap?caps[ordinal%caps.length]:hair[ordinal%hair.length]
      const hat=tint(cloth)
      hats.setXYZW(i,hat.r,hat.g,hat.b,cap?1:0)
      transform.position.set(...pos)
      transform.scale.set(.96+.105*Math.sin(phase),size,.94)
      transform.rotation.y=rot+Math.sin(ordinal*6.86)*.29
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      mesh.setColorAt(i,tint(shirt))
      const {r,g,b}=tint(skin);faces.setXYZ(i,r,g,b)
    })
    // Small projected crowds share the same instance positions and colors.
    const simple=batchGeometry(close?standFan:farFan)
    simple.setAttribute('skinTone',faces)
    simple.setAttribute('headwear',hats)
    // Pad for shader-driven standing fans, outstretched hands and catches.
    mesh.computeBoundingBox()
    mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new T.Sphere())
    mesh.boundingSphere.radius+=1.35
    crowd.push({mesh,detail:geometry,simple,rows,faces,hats,close,section})
    mesh.addEventListener('dispose',()=>{(mesh.geometry===simple?geometry:simple).dispose()})
    root.add(mesh)
  }
  seatVisitors(root,crowd,()=>{
    const geo=batchGeometry(detailedFan),capacity=448
    geo.setAttribute('skinTone',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3))
    geo.setAttribute('headwear',new T.InstancedBufferAttribute(new Float32Array(capacity*4),4))
    const mesh=new T.InstancedMesh(geo,near,capacity)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
    mesh.frustumCulled=false
    mesh.name='Explorer midrange supporters'
    return mesh
  })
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
  // Keep the brim separate from hair so bare heads never get a visor.
  // Reuse the players' arch with a smaller vertex budget for each tier.
  function visor(n,scale,base,z0){
    const first=points.length/3
    for(let i=0;i<=n;i++)for(const v of [0,1]){
      const [x,y,z]=billPoint(i*2/n-1,v)
      points.push(x*scale,base+y*scale,z0+z*scale)
      colors.push(...navy);parts.push(0,2)
      if(i&&v){
        const k=first+i*2
        indices.push(k-2,k-1,k,k-1,k+1,k,k,k-1,k-2,k,k+1,k-1)
      }
    }
  }
  if(close){
    form(navy,[[.208,.156,.111],[.27,.179,.144],[.335,.168,.135]],10)
    form(shirt,[[.29,.172,.128],[.34,.19,.14],[.394,.193,.13],[.44,.183,.142],[.55,.195,.147],[.64,.21,.15],[.68,.219,.143],[.732,.208,.113],[.76,.142,.093],[.771,.086,.074]],14)
    form(trim,[[.752,.115,.096],[.77,.094,.081]],9)
    form(face,[[.749,.064,.067],[.86,.067,.068]],8)
    form(face,[[.802,.023,.035,.078],[.804,.047,.061,.064],[.823,.073,.083,.039],[.85,.086,.101,.025],[.889,.095,.115,.019],[.913,.098,.107,.019],[.929,.098,.113,.017],[.966,.102,.114,.014],[1.018,.094,.102,.005]],14,0,0,20)
    // A tied-back silhouette, lenses and temples only appear on some seats.
    form(navy,[[.627,.036,.034,-.11],[.728,.073,.053,-.114],[.882,.083,.061,-.084],[.981,.093,.072,-.048]],7,0,0,21)
    for(const s of [-1,1])form(navy,[[.892,.02,.005,.133],[.913,.042,.012,.134],[.929,.045,.011,.133],[.936,.025,.005,.132]],7,s*.04,0,22)
    form(navy,[[.918,.018,.005,.14],[.926,.02,.006,.141]],5,0,0,22)
    form(face,[[.865,.014,.008,.131],[.88,.016,.016,.139],[.921,.009,.006,.123]],6)
    if(!standPortraits())form([0,.24,.16],[[.839,.022,.006,.128],[.847,.028,.006,.127]],6)
    form(navy,[[.953,.109,.12,.015],[1.007,.108,.119,.014],[1.054,.096,.102,.011],[1.078,.064,.071,.009],[1.089,.008,.008,.008],[1.092,0,0,.008]],14,0,0,1)
    visor(10,1.15,.96,.015)
    form(navy,[[.839,.079,.046,-.028],[.98,.102,.09,-.019]],9,0,0,23)
    form(navy,[[.95,.101,.109,.013],[1.004,.099,.11,.011],[1.048,.076,.08,.008],[1.071,0,0,.008]],10,0,0,23)
    form([1,.92,.76],[[.4,.019,.009],[.53,.056,.008],[.68,.064,.008],[.8,.063,.008]],4,0,-1,28)
    form([.245,.074,.02],[[.369,.037,.021,.246],[.425,.08,.063,.254],[.513,.073,.046,.265]],6,.126,1,3)
    for(let i=0;i<4;i++)form([.36,.119,.035],[[.464,.023,.026,.269],[.534,.023,.029,.266],[.56,.012,.018,.262]],5,.071+i*.038,1,3)
    for(const s of [-1,1]){
      if(!standPortraits()){
        form(navy,[[.903,.003,.004,.128],[.911,.012,.01,.129],[.919,.004,.003,.128]],5,s*.04)
        form(navy,[[.929,.022,.004,.13],[.937,.026,.007,.129]],5,s*.04)
      }
      form(face,[[.857,.009,.01,.023],[.893,.024,.022,.015],[.922,.008,.007,.02]],5,s*.105)
      // Closed sleeve and elbow ends remain joined as the arm flexes.
      form(shirt,[[.43,.002,.002],[.442,.074,.073],[.497,.074,.074],[.64,.079,.079],[.701,.073,.071],[.735,.052,.05],[.751,.002,.002]],8,s*.2,s,26)
      form(trim,[[.45,.076,.076],[.47,.076,.076]],8,s*.2,s,27)
      form(face,[[.419,.003,.003],[.444,.035,.035],[.52,.043,.045],[.624,.059,.055],[.691,.052,.051],[.718,.003,.003]],8,s*.2,s,25)
      form(face,[[.351,.009,.008,.244],[.367,.032,.045,.244],[.402,.048,.056,.235],[.427,.037,.055,.235],[.442,.006,.009,.235]],7,s*.126,s,24)
      form(navy,[[.04,.058,.06,.32],[.24,.084,.078,.308],[.32,.097,.206,.162],[.385,.079,.184,.146],[.393,.001,.001,.196]],7,s*.112)
      form([.5,0,.28],[[.003,.07,.111,.359],[.049,.072,.116,.353],[.092,.056,.058,.313]],6,s*.116)
    }
  }else{
    form([1,.92,.76],[[.4,.018,.003],[.797,.069,.005]],3,0,-1,28)
    form(shirt,[[.06,.188,.16],[.65,.237,.148],[.775,.112,.093]],5)
    form(face,[[.75,.073,.078,.036],[.964,.129,.127,.035]],5)
    form([.28,.094,.023],[[.36,.038,.032,.116],[.438,.071,.046,.124],[.48,.066,.051,.127]],4,.164,1,3)
    form(navy,[[.944,.133,.136,.031],[1.031,.128,.125,.031],[1.089,.022,.024,.025]],6,0,0,1)
    form(navy,[[.942,.121,.124,.031],[1.011,.11,.112,.031],[1.068,0,0,.025]],6,0,0,23)
    visor(4,1.33,.952,.031)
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
  panel(0,.4,0,.048,.4,[1,.92,.76],-1,28)
  // Shape shoulders, neckline, jaw and crown even in the distant rows.
  function silhouette(rings,color,z){
    let first=vertices.length/3
    for(const [y,width] of rings){
      const i=vertices.length/3
      vertices.push(-width,y,z,0,y,z+.059,width,y,z)
      for(let k=0;k<3;k++){colors.push(...color);parts.push(0,0)}
      if(i>first)indices.push(i-3,i-2,i,i-2,i+1,i,i-2,i-1,i+1,i-1,i+2,i+1)
    }
  }
  panel(0,.06,0,.17,.255,[0,0,1])
  silhouette([[.267,.165],[.68,.215],[.747,.154],[.77,.072]],[1,0,0],.046)
  silhouette([[.755,.048],[.87,.098],[.974,.096]],[0,1,0],.077)
  panel(0,.95,.046,.091,.087,[0,0,1],0,23)
  panel(0,.95,.06,.108,.073,[0,0,1],0,1)
  panel(0,1.021,.063,.081,.034,[0,0,1],0,1)
  panel(0,.948,.09,.116,.02,[0,0,1],0,2)
  for(const side of [-1,1]){
    panel(side*.2,.54,.064,.06,.177,[1,0,0],side)
    panel(side*.19,.398,.128,.043,.155,[0,1,0],side)
  }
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

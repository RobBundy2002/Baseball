import * as T from 'three'
import {player,catcherRelease} from './player.js'
import {trimBatch} from './athlete-gear.js'
import {benchSpot,moundHeight} from './park-sidelines.js'
import {teams} from './data/teams.js'
import {rival} from './data/heritage.js'
import {rosterFor} from './rosters.js'
import {appearanceKey} from './appearance.js'
import {coachAt} from './plays.js'
import {releaseFor} from './pitching.js'
import {bases} from './ground.js'
import {hasFinish,cutAt} from './finish.js'
import {dispose} from './park.js'

const v=(...p)=>new T.Vector3(...p)
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>{const x=clamp(t);return x*x*(3-2*x)}
const ink='#0d182b'
const staff=(id,name,number,official=false)=>({id,staff:true,official,name,number,model:'man',
  height:72,weight:official?206:193,hairColor:official?2:8,hairStyle:'Cropped',eyeWear:'None',sleeves:'Short'})

function explorerTeam(club){
  const roster=rosterFor(club)
  return {...club,roster:roster.slice(0,10),bench:roster.slice(10,13),pen:roster.slice(13,16)}
}

// Each reserve has one seat. A substitution, jog to a base, or trip to the
// pitching lane immediately frees that player's place in the dugout.
export function benchPlayers(club,side,g){
  const manager=staff('skipper-'+club.id,club.manager,side?80:86)
  const players=[...(club.bench||[]),manager]
  if(g&&!g.warming&&side!==g.half)return players
  const field=new Set([g?.hitter?.id,
    g?.phase==='change'&&side&&g.half&&g.inning!==7?club.roster[0].id:null,...(g?.on||[]).map(p=>p?.id),
    ...(g?.play?.runners||[]).map(r=>r.player?.id)])
  return [...players,...club.roster.filter(p=>!field.has(p.id))].slice(0,15)
}

// Local targets feed the same two-bone solvers as the hitting and throwing
// rigs. Keep the center of gravity over the knees when making a call.
export function crewPose({base,coach,runner,signal,crouch=0,rest,conversation=0,attention=0,watch=0,rise=0,signing,exchange},time,phase){
  return ({hip,feet,fists,poles,knees,lean,turn,nod,gaze})=>{
    const breath=Math.sin(phase+time*1.76)
    const amount=signal?.weight||0,action=signal?.action
    const sway=Math.sin(phase+time*.83)
    if(signing){
      const {stroke,signing:write,exchange:pass}=exchange
      lean=.39+.11*write
      nod=.53;gaze=0;turn=.05
      fists[1].set(.084+stroke,1.235,.554+write*.054)
      fists[0].set(-.061,1.029,.704+.115*pass)
      poles[0].set(-1,-.72,-.34);poles[1].set(1,-.72,-.34)
    }else if(rest){
      if(crouch===1){
        const side=Math.sign(conversation)||(phase%2<1?-1:1)
        const look=Math.abs(conversation)*(1-attention)
        const talk=look*ease(.5+.69*Math.sin(time*2.68+side*1.57))
        // Lean onto the thighs, then occasionally bring the hands together.
        const clasp=ease((Math.sin(.54*time+phase*1.3)+.18)*1.32)
        hip.y=.565
        lean=.39+.15*clasp+.044*sway
        for(const [i,s] of [-1,1].entries()){
          feet[i].set(s*(.175+.024*side*s),.07,.369+.071*side*s)
          knees[i].set(s*.37,.07,1)
          fists[i].set(s*(.184-.133*clasp),.613+.012*side*s+.008*breath,
            .38+.05*side*s*(1-clasp)+.134*clasp)
          poles[i].set(.27*s,-1,-.34)
        }
        const hand=fists[side>0?1:0]
        hand.y+=.224*talk
        hand.x+=side*.078*talk
        hand.z+=.04*talk
        turn=.115*sway+.19*side*look
        nod=.026+.06*breath+.087*look*Math.sin(time*4.35+side)
        gaze=.34*sway-.13+.56*side*look
      }else{
        hip.y-=.045;hip.x=.025*sway
        lean=.28+.042*breath
        gaze=.27*sway
        nod=.045+.03*breath
        turn=.11*sway
        for(const [i,s] of [-1,1].entries()){
          const together=ease(.38+.73*Math.sin(phase+time*.5))
          fists[i].set(hip.x+s*(.207-.148*together),1.204+.007*breath,.544+.043*together)
          poles[i].set(s*.33,-1,-.37)
        }
      }
    }else if(base||coach){
      const squat=base===4?crouch:crouch*.65
      hip.y-=.43*squat;hip.z=-.25*squat
      lean=.15+.54*squat+.02*breath
      gaze=.085*sway;turn=.065*sway
      nod=base===4?-.09:.034
      for(const [i,s] of [-1,1].entries()){
        feet[i].x=s*(.22+squat*.19)
        feet[i].z=.068*s
        knees[i].set(s*.82,.05,1)
        const tuck=(1-squat)*ease(1.45*Math.sin(phase+time*.61+s*1.67))
        fists[i].set(s*(.25+.071*squat-.05*tuck),hip.y-.201+.24*squat+.219*tuck,
          .104+.32*squat+.034*tuck+.024*s*breath)
        poles[i].set(s,-.64,-.6)
        if(coach){
          if(runner==='Hold')fists[i].set(s*.34,1.57,.46)
          else if(runner==='Tag up')fists[i].set(s*.36,1.12,.41)
          else if(runner&&i===0)fists[i].set(-.44,1.37+.43*Math.sin(time*6),.42*Math.cos(time*6))
          else fists[i].y+=.012*breath
        }
      }
    }
    if(rest&&attention){
      gaze+=attention*(watch-gaze)
      turn+=(watch*.34-turn)*attention
      nod-=.07*attention
      if(crouch===1){
        const lift=ease(rise)
        lean+=attention*.134+.21*Math.sin(lift*Math.PI)-.36*lift
        hip.y+=.39*lift
        hip.z+=.29*lift
        for(const [i,s] of [-1,1].entries()){
          fists[i].lerp(v(.246*s,.752,.39),lift)
          poles[i].lerp(v(.22*s,-.34,-1),lift)
        }
      }
    }
    if(amount){
      for(const [i,s] of [-1,1].entries()){
        const clap=.5+.5*Math.cos(time*11.2+phase)
        const goal=action==='applaud'?v(s*(.05+.142*clap),1.34+.062*sway,.415):
          action==='punch'?v(s*.24,i?1.65+.18*clap:1.04,.26):
          action==='safe'?v(s*.77,1.402,.10):
          action==='foul'?v(s*.47,1.89,.075):
          action==='homer'?v(s*.32+.15*Math.cos(time*8),1.864+.07*Math.sin(time*8),.16):
          v(-.29,1.704,.27)
        if((action==='out'||base&&action==='homer')&&i===1)continue
        fists[i].lerp(goal,amount)
        poles[i].lerp(v(s,-.62,-.36),amount)
      }
    }
    return {lean,turn,nod,gaze}
  }
}

function plateMask(head){
  const mask=trimBatch(head,(parent,geo)=>{
    const cage=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.34}))
    cage.name='Umpire face guard';parent.add(cage)
    return cage
  })
  const steel='#485462'
  for(const s of [-1,1]){
    mask.cord(ink,.018,[s*.127,.077,.057],[s*.132,-.053,.103],[s*.081,-.157,.115],[0,-.177,.125])
    mask.cord(steel,.006,[s*.082,.061,.156],[s*.088,-.031,.176],[s*.074,-.108,.17],[s*.026,-.174,.151])
    mask.cord(ink,.013,[s*.131,.025,.076],[s*.136,.014,-.03],[s*.101,.004,-.11],[0,.008,-.158])
  }
  for(const y of [.054,-.032,-.064,-.106,-.145]){
    const x=y<-.12?.102:.143
    mask.cord(steel,.005,[-x,y,.065],[-x*.8,y,.154],[0,y,.195],[x*.8,y,.154],[x,y,.065])
  }
  mask.finish()
}

// The pitch, catch and return are presentation-only. Their clock never
// advances the live count or the players' bullpen readiness.
function warmLane(place,team,pen,ready,t,ball){
  const {side,P,rot,layout}=pen,d=layout?.lanes[layout.active]??1.22
  const clock=(t+side*.91)%4.4
  const release=1.1,receive=1.62,back=1.75+.94*.55,arrive=3.28
  const pitcher=P(-9.15,moundHeight+.018,d),catcher=P(9.15,.07,d)
  const partner=staff('pen-catcher-'+team.id,'Bullpen catcher',91)
  place(team,side,ready,pitcher,rot+Math.PI/2,'pitch',{wind:Math.max(0,clock-.1),catchAge:clock-arrive})
  place(team,side,partner,catcher,rot-Math.PI/2,'catch',{
    receive:v(.055,1.04,.49),reach:ease((clock-1.14)/.46)*(1-ease((clock-1.72)/.31)),
    catchAge:clock-receive,returnThrow:clamp((clock-1.75)/.94)})
  if(clock<=release||clock>arrive)return
  const from=(xyz,yaw,offset)=>v(...offset).applyAxisAngle(v(0,1,0),yaw).add(v(...xyz))
  const pitch=clock<receive
  const [x,y,z]=releaseFor(ready.armSlot)
  const a=pitch?from(pitcher,rot+Math.PI/2,[ready.throws==='L'?-x:x,y,z]):from(catcher,rot-Math.PI/2,catcherRelease)
  const b=pitch?from(catcher,rot-Math.PI/2,[.055,1.04,.49]):from(pitcher,rot+Math.PI/2,[.19,1.38,.52])
  if(clock>=receive&&clock<back)return
  const f=pitch?(clock-release)/(receive-release):(clock-back)/(arrive-back)
  a.lerp(b,f);a.y+=4*f*(1-f)*(pitch?.14:1.05)
  ball(a.toArray(),.038)
}

export function sidelineCrew(root,home,dugouts,pens,build=player){
  const visitors=teams.find(c=>c.id===rival(home.id))||teams[(home.index+1)%teams.length]
  const tour=[explorerTeam(visitors),explorerTeam(home)]
  const cache=new Map(),jobs=[]
  const cameraClip=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(v(),1.48)
  let time=0,economyMode=false,playing=false
  const place=(team,side,person,point,yaw,role,pose,phase=0)=>{
    if(!person)return
    jobs.push({team,side,person,point,yaw,role,pose,phase})
  }
  const lineup=(team,side,person,point,yaw,options)=>{
    if(!person)return
    const phase=person.number*.75
    place(team,side,person,point,yaw,'lineup',{seated:!!options.rest&&options.crouch===1,mask:options.base===4,signing:options.signing,hidden:options.hidden,
      sideline:crewPose(options,time,phase)},phase)
  }
  // Queue cheap descriptors during simulation. Allocate actual skinned
  // athletes only after the director has positioned this frame's camera.
  function create(job,key,id,detail){
    const {team,person,side,role,pose}=job
    const actor=build(team,!!side,role,person,detail)
    if(pose.mask)plateMask(actor.head)
    actor.root.name='Sideline '+role+' '+person.id
    actor.root.visible=false
    actor.root.traverse(o=>o.castShadow=false)
    root.add(actor.root)
    cache.set(key,{actor,id,detail})
  }
  const identity=({team,person})=>appearanceKey(person)+'/'+team.kit+'/'+team.primary
  root.userData.visitCrew=(camera,prepare=false)=>{
    for(const {actor} of cache.values())actor.root.visible=false
    camera.updateMatrixWorld()
    cameraClip.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let builds=0,next=null,nearest=Infinity
    const prime=prepare&&!playing&&cache.size<48
    for(const job of jobs){
      const {team,person,point,yaw,side,role,pose,phase}=job
      bounds.center.set(...point);bounds.center.y+=.99
      const dist=bounds.center.distanceTo(camera.position)
      const visible=!pose.hidden&&dist<=(economyMode?84:135)&&cameraClip.intersectsSphere(bounds)
      if(!visible&&!prime)continue
      const key=[team.id,side,role,person.id,pose.signing?'autograph':''].join('/')
      const prior=cache.get(key)
      if(!visible){
        // Prepare the closest unseen field-side actors between pitches.
        const priority=person.official?dist-135:dist
        if(!prior&&priority<nearest&&dist<=(economyMode?84:135)){
          nearest=priority
          next={job,key}
        }
        continue
      }
      const detailed=person.official||(playing&&prior?prior.detail:dist<(economyMode?(prior?.detail?23:18):(prior?.detail?34:28)))
      const id=identity(job)
      if(!prior||prior.id!==id||prior.detail!==detailed){
        if(playing&&!person.official&&builds>=1)continue
        builds++
        if(prior)dispose(prior.actor.root)
        create(job,key,id,detailed)
      }
      const record=cache.get(key),{actor}=record
      actor.root.visible=true
      actor.root.position.set(...point);actor.root.rotation.y=yaw
      if(playing&&!person.official&&dist>24&&time>=record.last&&time-record.last<(economyMode?.125:.075))continue
      if(record.last!==time||record.pose!==pose){
        actor.pose(time+phase,pose)
        record.last=time;record.pose=pose
      }
    }
    let prepared
    if(next&&!builds){
      create(next.job,next.key,identity(next.job),!!next.job.person.official)
      prepared=cache.get(next.key).actor.root
    }
    // Limit off-screen storage when switching opponents in the same park.
    if(cache.size>54)for(const [key,{actor}] of cache){
      if(!actor.root.visible){dispose(actor.root);cache.delete(key)}
    }
    return prepared
  }

  return (t,g,economy,calls,exchange,ball)=>{
    jobs.length=0;time=t;economyMode=economy
    if(g?.handshakes!=null)return
    // A replay cut can reveal the entire dugout at once. Keep the cached
    // detail level and the same one-build budget used during live action.
    playing=!!g&&!g.warming&&(g.replay||g.active||g.phase==='delivery'||g.phase==='result'&&g.age<.5)
    const sides=g?.teams?.[0]?.bench?g.teams:tour
    const scene=g?.pregame?.part
    const empty=['meeting','anthem','field'].includes(scene)
    const intro=['team','lineup','manager'].includes(scene)
    if((!g||g.warming)&&!economy){
      lineup(sides[1],1,sides[1].roster[2],[-26.72,.06,73],Math.PI/2,{signing:true,exchange})
    }
    if(!empty)for(const side of [0,1]){
      const club=sides[side],relief=club.pen||[]
      if(!(intro&&g.pregame.side===side)){
        const clearing=side===g?.half&&hasFinish(g)&&g.age>=cutAt(g)
        const roster=benchPlayers(club,side,g).filter(p=>!clearing||p.staff||club.bench?.includes(p))
        const cheering=side===g?.half&&(g.play?.homer||g.walkoff||g.play?.runs||g.play?.hit)
        const tracking=!!g?.ball&&(g.active||g.phase==='result'&&g.play)
        const rounding=side===g?.half&&g?.active&&g.play?.runners.some(r=>!r.out&&r.pos>2.79)
        const sections=dugouts.filter(d=>d.side===side).sort((a,b)=>Math.abs(a.panel-(side?5:2))-Math.abs(b.panel-(side?5:2)))
        for(const [j,section] of sections.entries()){
          const {P,rot,panel}=section
          for(let k=0;k<5;k++){
            const n=j*5+k,person=roster[n]
            if(!person)continue
            const lean=(k+panel)%3===0||person.staff
            const f=Math.sin(t*(1.19+.075*(n%6))+n*2.39)
            const reaction=.07+(n*7+side*3+panel)%11*.036
            const age=g?.active?g.age:(g?.play?.elapsed||0)+(g?.age||0)
            const attention=tracking?ease((age-reaction)*3):0
            const tight=tracking&&g.inning>=g.opts.innings-1&&Math.abs(g.runs[0]-g.runs[1])<2
            const rise=attention*(cheering||rounding?ease((age-.35-reaction)*1.63):
              tight&&n%3!==0?.63*ease((age-.46-reaction)*1.8):0)
            // A pair at the rail starts the response and the bench picks
            // it up in small groups instead of one synchronized gesture.
            const elapsed=age-(g?.play?.elapsed??0)-reaction-.065*j
            const clap=elapsed>0?Math.sin(elapsed*(6.2+n%4)+panel):0
            const weight=cheering?(.75+.18*clap)*ease(elapsed*3.6)*Number(n%3!==1):0
            const spot=benchSpot(section,k,lean)
            if(lean)spot[2]=.535
            const partner=cheering?ease((elapsed-.73)*2)*(1-ease((elapsed-1.38)*1.8)):0
            const pos=P(...spot),yaw=rot+(lean?.038:.14)*Math.sin(n*4.3)+.023*f+
              (k%2?-1:1)*partner*(lean?.18:.54)
            const delta=tracking?Math.atan2(g.ball[0]-pos[0],g.ball[2]-pos[2])-yaw:0
            const watch=Math.max(-1.13,Math.min(1.13,Math.atan2(Math.sin(delta),Math.cos(delta))))
            lineup(club,side,person,pos,yaw,{attention,watch,rise,
              conversation:k===4||tracking?0:(k%2?-1:1)*ease((Math.cos(t*.55+panel*3+side+Math.floor(k/2)*4)-.47)/.38),
              crouch:lean?.12:1,rest:1,signal:weight>0?{action:!g.play?.homer||n%4===0?'applaud':n%2?'punch':'homer',weight:weight*(lean?1:rise)}:null})
          }
        }
      }
      const pen=pens.find(p=>p.side===side)
      if(!pen||!side&&g?.pregame?.source>=24.6&&g.pregame.source<27.95)continue
      const {P,rot,len=11}=pen
      const ready=relief.find(p=>p.id===g?.warmingArm)
      const seated=relief.filter(p=>p!==ready)
      for(const [i,person] of seated.entries()){
        const s=i<2?-1:1
        const x=s*(len*1.5+10.42)/2+(i%2?.72:-.72)
        const watchPlay=g?.active&&g.ball&&g.age>.25+i*.09
        const track=watchPlay?Math.sin(Math.atan2(g.ball[0]-P(x,0,3)[0],g.ball[2]-P(x,0,3)[2])-rot):0
        lineup(club,side,person,P(x,.05,(s<0?pen.layout?.left:pen.layout?.right)?.depth??3.24),rot-s*.21+.058*Math.sin(time*.78+i*2),{crouch:1,rest:.86,
          conversation:watchPlay||ready||!seated[i^1]?0:(i%2?-1:1)*ease((Math.cos(time*.49+side*4+s)-.48)/.35),
          attention:watchPlay?.82:ready?.48:.12,watch:watchPlay?track:ready?s*.53:.08*Math.sin(time+i)})
      }
      if(ready)warmLane(place,club,pen,ready,time,ball)
    }
    if(g&&g.phase==='change'&&g.half&&g.inning!==7){
      const bay=dugouts.find(d=>d.side&&d.panel===5)
      if(bay){
        const {P,rot}=bay,age=g.age
        // Plant at the rail throughout the toss and the crowd response.
        const f=clamp((age-.74)/1.13),x=-1.24
        lineup(sides[1],1,sides[1].roster[0],P(x,.04,-1.21),rot+Math.PI,
          {signal:{action:'homer',weight:ease((age-.18)/.37)*(1-ease((age-1.28)/.5))+
            .8*ease((age-1.82)/.42)*(1-ease((age-2.76)/.48))}})
        if(f>0&&f<1)ball(P(-1.24+f*3.11,1.82+f*9.64+6.28*f*(1-f),-1.08+f*9.64),.038)
      }
    }
    if(!g||g.ceremony||g.phase==='change'||g.cage||g.warming||hasFinish(g)&&g.age>=cutAt(g))return
    for(const s of [-1,1]){
      const club=sides[g.half],runner=coachAt(g,s===1?1:3)
      lineup(club,g.half,staff('coach-'+s, 'Coach',s===1?82:85),[s*23.16,.025,-15.32],-s*1.48,{coach:true,runner})
    }
    const live=!!g.play
    for(let base=1;base<=4;base++){
      // The plate umpire is just behind the batter's camera. Prepare the
      // rig while hidden so it can step into view on the first cut to play.
      const hidden=base===4&&g.hitting&&!g.replay&&(!live||g.active&&g.age<.48)
      const [x,z]=bases[base]
      const point=base===4?[g.hitter?.bats==='L'?.055:-.055,.015,2.13]:
        base===2?[2.91,.015,z-4.26]:[x+Math.sign(x)*3.5,.015,z-1.13]
      const yaw=base===4?Math.PI:Math.atan2(x-point[0],z-point[2])
      const official=staff(base===4?'plate-umpire':'umpire-'+base,'Umpire',base===4?42:20+base,true)
      lineup(sides[1],1,official,point,yaw,{base,hidden,signal:calls[base],crouch:base===4&&!live?.58*(1-(calls[4]?.weight||0)):.12})
    }
  }
}

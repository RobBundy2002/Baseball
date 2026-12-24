import {canvasTex} from './ground.js'
import {pregameField} from './pregame-field.js'
import {pitcherLine} from './pregame-plan.js'
import {player} from './player.js'
import {Vector3,Mesh,SphereGeometry,BoxGeometry,MeshStandardMaterial,CylinderGeometry,Group,MeshBasicMaterial,PlaneGeometry} from 'three'
import {parkCamera} from './park-tour.js'
import {batPhase,boxOffset,boxDepth} from './batting.js'
import {moundHeight,release} from './pitching.js'
import {introDuration} from './broadcast.js'
const v=(...args)=>new Vector3(...args)
export const chapters=[0,4,9.5,13,17.3,21.2,24.6,27.95,31.36,34.94,37.95,40.95]

export function introCard(g,index){
  const {away,home}=g.opts
  const hitter=g.offense.roster[0],arm=g.pitcher
  if(index===7||index===8)return [away,'Earlier · Batting practice · '+away.id,hitter.name,'#'+hitter.number+' · '+hitter.contact+' contact · '+hitter.power+' power']
  if(index===9||index===10)return [home,'Starting pitcher · '+arm.throws+'HP',arm.name,arm.season?.outs?pitcherLine(arm):g.arsenal.map(p=>p.name).join(' · ')]
  if(index===4)return [home,'Before the game',g.teams[1].roster[2].name,'Signing autographs']
  if(index===5)return [home,'Meet the mascot',home.mascot,home.nickname]
  if(index===6)return [away,'Visiting bullpen',away.nickname,'Relief staff · '+g.teams[0].pen.length+' available']
  if(index===2&&g.opts.records)return [home,'State League standings',away.id+' at '+home.id,
    g.opts.records.map((r,i)=>(i?home.id:away.id)+'  '+r.w+'–'+r.l).join('   ·   ')]
  if(index===2||index===11)return [home,'State League Baseball',away.id+' at '+home.id,away.nickname+' · '+home.nickname]
  return [home,home.city+', '+home.state,home.stadium,home.dims.map((d,j)=>['LF','CF','RF'][j]+' '+d+'′').join(' · ')]
}
export function inCage(progress){
  const time=progress*introDuration
  return time>=chapters[7]&&time<chapters[9]
}

function autographs(view,g,t){
  const key='finish|autograph'
  if(!view.models.has(key)){
    const root=new Group(),pro=player(g.teams[1],true,'guest',g.teams[1].roster[2])
    const fan=new Group()
    // A spectator in a pullover and jeans on the raised first-row landing.
    const part=(color,x,y,z,w,h,d,roll=0,round=true,parent=fan)=>{
      const piece=new Mesh(round?new SphereGeometry(.5,18,14):new BoxGeometry(),new MeshStandardMaterial({color}))
      piece.scale.set(w,h,d);piece.position.set(x,y,z);piece.rotation.z=roll;parent.add(piece)
    }
    const skin='#ba7851',shirt=g.teams[1].secondary,denim='#344e72',hair='#3b221a'
    part('#526575',1.56,.279,0,2.9,.19,2.35,0,false)
    fan.position.y=-.178
    for(const k of [-1,1]){
      part(denim,.58,.81,k*.1,.17,.9,.18,0,false)
      part('#f5e7cd',.51,.43,k*.1,.29,.11,.17)
      part(shirt,.334,1.42,k*.231,.53,.155,.17,.54)
      part(skin,.157,1.302,k*.249,.132,.113,.117)
    }
    part(shirt,.48,1.412,0,.375,.636,.49,-.32)
    part(shirt,.538,1.673,0,.315,.21,.416)
    part(skin,.353,1.835,0,.287,.37,.261)
    part(hair,.405,1.946,0,.315,.233,.302)
    part(hair,.48,1.81,0,.118,.23,.242)
    part(skin,.21,1.813,0,.07,.05,.049)
    for(const k of [-1,1]){
      part(hair,.225,1.852,k*.052,.018,.024,.022)
      part(skin,.379,1.814,k*.132,.036,.055,.03)
    }
    part('#733f39',.225,1.757,0,.02,.013,.072)
    const club=g.teams[1],signer=club.roster[2]
    // A small field-side shelf keeps the card in front of the actual wall.
    part('#162b44',.286,.53,0,.12,1.06,1.92,0,false,root)
    part(club.primary,.158,1.04,0,.51,.086,1.94,0,false,root)
    part('#c8d4d6',.15,1.09,0,.52,.023,1.93,0,false,root)
    const card=new Mesh(new BoxGeometry(.252,.012,.398),new MeshStandardMaterial({color:0xfff8df}))
    card.position.set(.061,1.11,0)
    const autograph=canvasTex(768,480,()=>{})
    const face=new Mesh(new PlaneGeometry(.398,.252),new MeshBasicMaterial({map:autograph}))
    face.rotation.set(-Math.PI/2,-Math.PI/2,0,'YXZ')
    face.position.y=.007;card.add(face)
    const ctx=autograph.image.getContext('2d')
    // Sample the pen path once from the lettering, including custom names.
    const font='italic 125px "Snell Roundhand", "Brush Script MT", cursive'
    ctx.font=font
    const span=Math.min(649,ctx.measureText(signer.name).width)
    const origin=(768-span)/2
    ctx.save();ctx.translate(origin,328);ctx.rotate(-.066)
    ctx.fillText(signer.name,0,0,649);ctx.restore()
    const pixels=ctx.getImageData(0,0,768,480).data
    const path=new Float32Array(769)
    for(let x=0;x<768;x++){
      let sum=0,count=0
      for(let y=125;y<398;y++)if(pixels[(y*768+x)*4+3]>100){sum+=y;count++}
      path[x]=count?sum/count:303-.066*(x-origin)
    }
    function write(f){
      const u=Math.min(1,f/.83),line=Math.max(0,(f-.83)/.17)
      const x=origin+span*u
      const y=path[Math.round(x)]
      ctx.fillStyle='#fff7df';ctx.fillRect(0,0,768,480)
      ctx.fillStyle=club.primary;ctx.fillRect(0,0,768,100)
      ctx.fillStyle='#ffffff';ctx.font='italic 900 52px "Barlow Condensed"'
      ctx.fillText(club.nickname.toUpperCase(),40,69,505)
      ctx.fillText('#'+signer.number,626,69)
      ctx.fillStyle=club.secondary;ctx.fillRect(0,100,768,12)
      ctx.fillStyle='#1a3045';ctx.font='700 28px Barlow'
      ctx.fillText('STATE LEAGUE BASEBALL',282,446)
      ctx.save();ctx.beginPath();ctx.rect(0,120,f?x+20:0,282);ctx.clip()
      ctx.translate(origin,328);ctx.rotate(-.066);ctx.fillStyle='#15396f'
      ctx.font=font
      ctx.fillText(signer.name,0,0,649)
      ctx.beginPath();ctx.moveTo(span,34);ctx.lineTo(span*(1-line),34-11*Math.sin(line*Math.PI))
      ctx.lineWidth=5;ctx.strokeStyle=ctx.fillStyle;ctx.stroke()
      ctx.restore();autograph.needsUpdate=true
      return line>0?[origin+span*(1-line),362-11*Math.sin(line*Math.PI)-.066*span*(1-line)]:[x,y]
    }
    const pen=new Mesh(new CylinderGeometry(.009,.004,.19,12),new MeshStandardMaterial({color:0x12294b}))
    pro.root.rotation.y=Math.PI/2
    pro.root.position.x=-.396
    root.position.set(13.44,.015,3.535)
    root.rotation.y=-Math.PI/4
    root.add(pro.root,fan,card,pen)
    view.models.set(key,{root,pro,fan,card,pen,write});view.crew.add(root)
  }
  const {root,pro,fan,card,pen,write}=view.models.get(key)
  root.visible=true
  const ease=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)}
  const f=Math.max(0,Math.min(1,(t-.41)/2.14)),lift=ease((t-2.55)/.6),lower=ease(t/.41)
  const [x,y]=write(f)
  const tip=v(.061+.252*(.5-y/480),1.117+.092*(1-lower)+.093*lift,.398*(x/768-.5))
  const hand=pro.body.scale.x
  const axis=v(-.56,.82,hand*.56).normalize()
  pen.quaternion.setFromUnitVectors(v(0,1,0),axis)
  pen.position.copy(tip).addScaledVector(axis,.095)
  pen.position.x-=.166*lift
  const grip=pen.position.clone().addScaledVector(axis,-.019)
  const target=pro.body.worldToLocal(root.localToWorld(grip))
  pro.pose(t,{emotion:.51,greeting:{hand:0,weight:1-.88*lift,target,signing:true}})
  const close=t>=.94
  // Keep the cap out of the overhead insert on taller player models.
  pro.head.visible=!close
  const eye=close?v(.047,1.65+.014*(t-.94),0):v(-.8+t*.12,1.76,2.48)
  const aim=close?card.position:v(0,1.35,0)
  view.shot(root.localToWorld(eye),root.localToWorld(aim.clone()),close?Math.max(39,55/view.camera.aspect):Math.max(33,45/view.camera.aspect))
}

// These shots run on the opening clock and never touch the real pitch,
// box score, player stamina or the batter's place in the order.
export function warmup(view,g,progress,dt){
  const cue=view.pregame
  const age=cue?.source??progress*introDuration
  const chapter=chapters.findLastIndex(t=>age>=t)
  const t=age-chapters[chapter],aspect=view.camera.aspect
  const bp=chapter===7||chapter===8,mound=chapter===9||chapter===10
  for(const model of view.crew.children)model.visible=false
  if(cue&&cue.source==null)return pregameField(view,g,cue)
  if(chapter===4)return autographs(view,g,t)
  const arm=bp?g.offense.roster[9]:g.pitcher
  if(bp&&!view.models.has('finish|bpPitcher')){
    const model=player(g.offense,false,'pitch',arm)
    view.models.set('finish|bpPitcher',model)
    view.crew.add(model.root)
  }
  const pitch=bp?view.models.get('finish|bpPitcher'):view.fielders[0],catcher=view.fielders[1]
  for(let i=0;i<9;i++){
    const actor=view.fielders[i],[x,z]=g.fielders[i]
    actor.root.visible=mound&&i<2
    actor.root.position.set(x,i===0?moundHeight:.012,z)
    actor.root.rotation.y=i===1?Math.PI:Math.atan2(-x,-z)
    actor.root.scale.setScalar(1)
    if(i>1)actor.pose(age,{})
  }
  if(bp){
    pitch.root.visible=true
    pitch.root.position.set(0,moundHeight,-18.44)
  }
  const pitchTime=t-.36
  const flight=(pitchTime-1)/.58
  const ball=view.baseball
  const thrown=bp||mound
  pitch.pose(age,{wind:thrown?Math.max(0,pitchTime):0,readyTime:thrown?-1:t%2})
  catcher.pose(age,{receive:v(0,1,.48),reach:thrown?Math.max(0,1-Math.abs(flight-1)*3):0,catchAge:mound&&flight>1?(flight-1)*.58:-1})
  if(thrown&&flight>=0&&(bp||flight<=1)){
    const side=arm.throws==='L'?-1:1
    ball.visible=true;ball.scale.setScalar(.044)
    ball.position.set(side*release[0],moundHeight+release[1],-18.44+release[2]).lerp(v(0,1,mound?.79:0),flight)
    ball.position.y+=.6*flight*(1-flight)
    if(flight>1){
      const s=(flight-1)*.58
      const pull=g.hitter.bats==='L'?1:-1
      ball.position.set(s*(chapter===8?14*pull:1.2),1+(chapter===8?16:9)*s-4.9*s*s,-35*s)
    }
  }
  if(bp){
    const actor=view.batter
    const side=g.hitter.bats==='L'?-1:1
    actor.root.visible=true;actor.root.position.set(-side*boxOffset,.01,boxDepth)
    actor.root.rotation.y=side*Math.PI/2
    actor.bat.visible=true
    actor.pose(age,{swing:batPhase({at:1.58-.176,duration:.176},pitchTime),load:Math.max(0,1-Math.abs(flight-.59)*2)})
    if(chapter===7&&t<1.28)view.shot(v(3.65-.33*t,1.58,-10.5),v(0,1.21,-18.3),23)
    else if(chapter===7)view.shot(v(side*(3.4-.25*t),1.36,-5.36),v(-.4*side,1.04,0),Math.max(30,44/aspect))
    else{
      // Inside the net, over the hitter's shoulder, then follow the pull.
      const follow=Math.min(1,Math.max(0,(t-1.94)/1.22))
      view.shot(v(.78*side,1.82+.26*follow,3.18-.2*t),
        v(-side*(.46+1.46*follow),1.13+2.28*follow,-.3-5*follow),Math.max(40,50/aspect))
    }
  }else if(mound){
    const side=g.pitcher.throws==='L'?1:-1
    view.shot(chapter===9?v(side*(4.48-t*.39),1.76,-14.36):v(-side*2.14,2.13,-23.9+t*.26),
      v(0,1.29,-17.86),Math.max(29,41/aspect))
  }else if(chapter===6){
    // A quiet bullpen cutaway before the lineups. The visiting relief
    // staff follow the action from the seats beside the throwing lanes.
    const {P,len,rot}=view.park.userData.tour.pens.find(b=>!b.side)
    const x=(len*1.5+10.42)/2
    g.teams[0].pen.forEach((pitcher,i)=>{
      const key='finish|relief-'+i
      if(!view.models.has(key)){
        const model=player(g.teams[0],false,'lineup',pitcher)
        view.models.set(key,model);view.crew.add(model.root)
      }
      const model=view.models.get(key)
      model.root.visible=true
      model.root.position.set(...P(x+(i-1)*1.03,.05,3.21))
      model.root.rotation.y=rot
      model.pose(age+i*2.2,{seated:true})
    })
    view.shot(v(...P(x-1.1+t*.56,1.25,.46)),v(...P(x-.16+.09*t,1.06,3.19)),Math.max(39,67/aspect))
  }else{
    const angle=cue?.angles[chapter]??[7,5,g.opts.home.id==='VA'?6:1,0,4,8,3,0,0,0,0,0][chapter]
    const shot=parkCamera(view.park.userData.tour,angle,chapter===0?t*.83:(t-1.8)*2.2,aspect)
    view.shot(...shot)
  }
}

import {heritage,rivalry} from './data/heritage.js'
import {district} from './data/districts.js'
import {canvasTex} from './ground.js'
import {pregameField} from './pregame-field.js'
import {player} from './player.js'
import {Vector3,Mesh,SphereGeometry,BoxGeometry,MeshStandardMaterial,CylinderGeometry,Group,MeshBasicMaterial,PlaneGeometry} from 'three'
import {parkCamera} from './park-tour.js'
import {honorScene} from './cutscenes.js'
const v=(...args)=>new Vector3(...args)
export const chapters=[0,4,9.5,13,17.3,21.2,24.6]

export function introCard(g,index){
  const {away,home}=g.opts
  const archive=heritage[home.id]
  if(index===0&&g.rivalry){
    const cup=rivalry(home.id)
    let score=''
    try{
      const wins=JSON.parse(localStorage.getItem('slb:rivals:'+cup.clubs.slice().sort().join('-'))||'{}')
      if(!g.opts.franchise)score=[away,home].map(c=>c.id+' '+(Number(wins[c.id])||0)).join(' – ')
    }catch{}
    return [home,home.city+' · Rivalry',cup.trophy,score||away.nickname+' at '+home.nickname]
  }
  if(index===0)return [home,'State League Baseball',home.city,home.state+' · Game day']
  if(index===1&&g.lastMeeting){
    const winner=[home,away].find(team=>team.id===g.lastMeeting.winner)
    if(winner)return [home,district(home).name,home.city,'Last meeting · '+winner.nickname+' by '+Number(g.lastMeeting.margin)]
  }
  if(index===1)return [home,home.city+', '+home.state,district(home).name,'Home of the '+home.nickname]
  if(index===4)return [home,'Before the game',g.teams[1].roster[2].name,'Signing autographs']
  if(index===5)return [home,'Meet the mascot',home.mascot,archive?.slogan||home.nickname]
  if(index===3&&home.titleOpener)return [home,'Defending champions',home.nickname,'Season '+home.titleSeason+' · States Cup']
  if(index===3&&archive&&!g.rivalry)return [home,home.city+' · '+archive.slogan,home.nickname,archive.tradition]
  if(index===3&&archive&&g.rivalry)return [home,'Retired #'+archive.number,archive.legend,home.nickname+' · Founding captain']
  if(index===6)return [away,'Visiting bullpen',away.nickname,'Relief staff · '+g.teams[0].pen.length+' available']
  if(index===2&&g.opts.records)return [home,'State League standings',away.id+' at '+home.id,
    g.opts.records.map((r,i)=>(i?home.id:away.id)+'  '+r.w+'–'+r.l).join('   ·   ')]
  if(index===2)return [home,'State League Baseball',away.id+' at '+home.id,away.nickname+' · '+home.nickname]
  return [home,home.city+', '+home.state,home.stadium,home.dims.map((d,j)=>['LF','CF','RF'][j]+' '+d+'′').join(' · ')]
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
  const age=cue?.source??0
  const chapter=chapters.findLastIndex(t=>age>=t)
  const t=age-chapters[chapter],aspect=view.camera.aspect
  for(const model of view.crew.children)model.visible=false
  if(cue&&cue.source==null)return pregameField(view,g,cue)
  if(chapter===3&&g.opts.home.titleOpener){
    const club=g.opts.home,key='finish|pennant'
    if(t>2.1&&club.ringRecipients?.length){
      const [player,...guests]=club.ringRecipients
      return honorScene(view,g,t-2.1,{player,guests,ceremony:'ring'})
    }
    let banner=view.models.get(key)
    if(!banner){
      const cloth=canvasTex(768,512,ctx=>{
        ctx.fillStyle=club.primary;ctx.fillRect(0,0,768,512)
        ctx.strokeStyle=club.secondary;ctx.lineWidth=17;ctx.strokeRect(15,15,738,482)
        ctx.textAlign='center';ctx.fillStyle='#fff3d5'
        ctx.font='600 47px Barlow';ctx.fillText('S T A T E S   C U P',384,110)
        ctx.font='italic 900 124px "Barlow Condensed"'
        ctx.fillText('CHAMPIONS',384,264,694)
        ctx.font='italic 900 74px "Barlow Condensed"'
        ctx.fillText(club.nickname.toUpperCase(),384,361,680)
        ctx.font='600 45px Barlow';ctx.fillText('SEASON '+club.titleSeason,384,443)
      })
      const root=new Group()
      const flag=new Mesh(new PlaneGeometry(3.6,2.4),new MeshBasicMaterial({map:cloth}))
      const rail=new Mesh(new CylinderGeometry(.048,.048,3.93,16),new MeshStandardMaterial({color:0xdbc389}))
      rail.rotation.z=Math.PI/2
      root.add(flag,rail);view.crew.add(root)
      banner={root,flag};view.models.set(key,banner)
    }
    const {P,rot}=view.park.userData.tour.dugouts.find(d=>d.side===1&&d.panel===5)
    const reveal=1-(1-Math.min(1,t/2.15))**3
    banner.root.visible=true;banner.root.position.set(...P(0,3.04,.12));banner.root.rotation.y=rot
    banner.flag.scale.y=Math.max(.002,reveal);banner.flag.position.y=-1.2*reveal
    view.shot(v(...P(.34-t*.12,1.84,-6.6)),v(...P(0,1.81,.12)),Math.max(30,43/aspect))
    return
  }
  if(chapter===4)return autographs(view,g,t)
  if(chapter===6){
    // A quiet bullpen cutaway before the lineups. The visiting relief
    // staff follow the action from the seats beside the throwing lanes.
    const {P,len,rot,layout}=view.park.userData.tour.pens.find(b=>!b.side)
    const depth=layout.right.depth
    const x=(len*1.5+10.42)/2
    g.teams[0].pen.forEach((pitcher,i)=>{
      const key='finish|relief-'+i
      if(!view.models.has(key)){
        const model=player(g.teams[0],false,'lineup',pitcher)
        view.models.set(key,model);view.crew.add(model.root)
      }
      const model=view.models.get(key)
      model.root.visible=true
      model.root.position.set(...P(x+(i-1)*1.03,.05,depth))
      model.root.rotation.y=rot
      model.pose(age+i*2.2,{seated:true})
    })
    view.shot(v(...P(x-1.1+t*.56,1.25,.46)),v(...P(x-.16+.09*t,1.06,depth)),Math.max(39,67/aspect))
  }else{
    const angle=cue?.angles[chapter]??[7,5,g.opts.home.id==='VA'?6:1,0,4,8,3,0,0,0,0,0][chapter]
    const shot=parkCamera(view.park.userData.tour,angle,chapter===0?t*.83:(t-1.8)*2.2,aspect)
    view.shot(...shot)
  }
}

import * as T from 'three'
import {looseBat} from './field-effects.js'
import {player} from './player.js'
import {manager,bay} from './pregame-field.js'
import {cutAt,plateTime} from './finish.js'
import {smooth} from './fielding.js'
import {canvasTex} from './ground.js'

const v=(...p)=>new T.Vector3(...p)
const pi=Math.PI
const clear=view=>{for(const o of view.crew.children)o.visible=false}
function cast(view,g,side,person,role='lineup'){
  const key=`finish|shot-${role}-${person.id}`
  if(!view.models.has(key)){
    const actor=player(g.teams[side],!!side,role,person,true)
    view.models.set(key,actor);view.crew.add(actor.root)
  }
  return view.models.get(key)
}
function place(actor,pos,yaw,t,pose={}){
  actor.root.visible=true
  actor.root.position.copy(pos);actor.root.rotation.y=yaw
  actor.pose(t,pose)
}
function label(view,text){
  view.sceneTag.hidden=!text
  view.sceneTag.textContent=text
}
function prop(view,team){
  const key='finish|sign-'+team.id
  if(!view.models.has(key)){
    const root=new T.Group()
    const texture=canvasTex(512,192,c=>{
      c.fillStyle=team.primary;c.fillRect(0,0,512,192)
      c.lineWidth=12;c.strokeStyle=team.secondary;c.strokeRect(6,6,500,180)
      c.fillStyle='white';c.font='italic 900 82px "Barlow Condensed"';c.textAlign='center'
      c.fillText(team.nickname.toUpperCase(),256,99,472)
      c.font='700 44px Barlow';c.fillText(['ALL RISE','GO DEEP','BRING IT HOME','LIGHT IT UP','MAKE NOISE'][team.index%5],256,157,470)
    })
    const panel=new T.Mesh(new T.BoxGeometry(1.09,.41,.05),new T.MeshBasicMaterial({map:texture}))
    const handle=new T.Mesh(new T.CylinderGeometry(.028,.028,.46),new T.MeshStandardMaterial({color:team.secondary}))
    panel.position.y=.41;handle.position.y=.03
    root.add(panel,handle);view.crew.add(root);view.models.set(key,{root})
  }
  const obj=view.models.get(key).root;obj.visible=true
  return obj
}

function benches(view,g,t,offenseWins){
  const {renderer,camera}=view
  const size=renderer.getSize(new T.Vector2()),aspect=camera.aspect
  const half=Math.floor(size.x/2)
  renderer.setScissorTest(true)
  try{
    for(const side of [0,1]){
      clear(view)
      const width=side?size.x-half:half
      camera.aspect=width/size.y
      renderer.setViewport(side*half,0,width,size.y)
      renderer.setScissor(side*half,0,width,size.y)
      const happy=(side===g.half)===offenseWins
      const team=g.teams[side],{P,rot}=bay(view,side)
      const center=v(...P(0,.05,-.52))
      const coach=manager(view,g,side)
      place(coach,center,rot,t,{waveHello:happy?.94:0,salute:0,frustrated:happy?0:.94,emotion:happy?.86:-.83,talk:.53})
      for(const j of [-1,1]){
        const a=cast(view,g,side,team.roster[4+j])
        const f=smooth((t+.32-.15*j)/.62)
        const pos=v(...P(j*.93,.05,-.42))
        const pose={celebrate:happy?f:0,gesture:j===1?2:1,frustrated:happy?0:.65*f}
        if(happy&&j===(side===0?1:-1)){
          const sign=prop(view,team)
          const hand=v(.23*j,1.61+.095*Math.sin(t*7),.31)
          pose.greeting={hand:j===1?1:0,weight:1,target:hand,high:false}
          sign.position.copy(pos).add(hand.clone().multiplyScalar(a.body.scale.y).applyAxisAngle(v(0,1,0),rot))
          sign.rotation.set(0,rot,.09*Math.sin(7*t),'YXZ')
        }
        place(a,pos,rot,t+j*.17,pose)
      }
      view.shot(v(...P(.32-t*.22,1.59,-5.86)),center.add(v(0,1.25,0)),Math.max(30,32/camera.aspect))
      renderer.render(view.scene,camera)
    }
  }finally{
    renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y)
    camera.aspect=aspect;camera.updateProjectionMatrix()
  }
  label(view,`${g.teams[0].nickname}   /   ${g.teams[1].nickname}`)
}

function mound(view,g,t,dt,visit){
  const side=1-g.half
  const pitcher=cast(view,g,side,g.pitcher,'relief')
  const which=g.pitcher.number%3
  const amount=smooth(t/.51)
  const approach=visit?smooth(t/3.97):0
  const x=.46*approach,z=-.18-16.8*approach
  place(pitcher,v(0,.22,-18.44),visit?.29:(which-1)*.72*amount,t,{
    frustrated:visit?.42*(1-approach):which===0?.2:which===1?.66:1,
    talk:visit?approach*.44:0,emotion:visit?-.28:-.81,watch:!visit&&which===0?1.1:0})
  if(visit){
    const c=cast(view,g,side,g.defender(1),'catch')
    const pace=t<3.97?16.8*6*t/3.97*(1-t/3.97)/3.97:0
    place(c,v(x,.02+.16*approach,z),pi+.29,t,{live:true,unmask:1,speed:pace*dt,
      sprint:{meters:16.8*approach,top:6.4,pace,scale:1},talk:approach*.7,calm:approach})
    label(view,'Mound visit · '+g.defender(1).lastName+' & '+g.pitcher.lastName)
    view.shot(v(7.8-approach*4.45,2.51,-9-8.1*approach),v(.22,1.47,(z-18.44)/2),46-14*approach)
  }else view.shot(v(1.03-t*.38,1.88,-15.7),v(0,1.61,-18.44),26)
}
function flip(view,g,t){
  const side=g.hitter.bats==='L'?-1:1
  const actor=cast(view,g,g.half,g.hitter,'bat')
  const release=.57,elapsed=t-release
  const frame=time=>place(actor,v(-side*.857,.01,.066),side*pi/2,time,{
    swing:.51+.49*smooth(time/.62),power:true,aim:[0,0],recover:smooth((time-release)/.73)})
  frame(Math.min(t,release))
  actor.bat.visible=elapsed<0
  if(elapsed>=0){
    const center=actor.bat.localToWorld(v(0,.5,0))
    const axis=actor.bat.localToWorld(v(0,1,0)).sub(center).normalize()
    // One copy of the real barrel, with its original wood grain and tape.
    view.released??=actor.bat.getObjectByName('Turned bat').clone()
    if(!view.released.parent)view.crew.add(view.released)
    view.released.visible=true
    looseBat(view.released,center,axis,side,elapsed*.79,true)
    frame(t)
  }
  view.shot(v(side*2.24,1.41,-3.95+t*.34),v(-side*.66,1.34,0),36)
  label(view,'Replay · '+g.hitter.name)
}

export function souvenir(view,g,t){
  const {P}=bay(view,g.half)
  const mate=g.offense.roster.find(p=>p.id!==g.hitter.id)
  const offer=smooth((t-.14)/.82),take=smooth((t-1.07)/.18)
  const inspect=smooth((t-1.34)/.81),show=smooth((t-2.34)/.76)
  const meeting=v(...P(0,1.34,-1.1))
  const anchors=[]
  for(const j of [-1,1]){
    const receiving=j>0
    const actor=cast(view,g,g.half,receiving?g.hitter:mate,receiving?'run':'lineup')
    const pos=v(...P(j*.543,.02,-1.23))
    const d=meeting.clone().sub(pos)
    actor.root.position.copy(pos)
    actor.root.rotation.y=Math.atan2(d.x,d.z)
    actor.root.visible=true
    const hand=receiving?0:1
    const weight=receiving?smooth((t-.36)/.58):1-smooth((t-1.32)/.53)
    // Offer from above into the open, upturned palm. Both local sockets
    // coincide for the entire handover interval, even at different heights.
    const ball=actor.body.worldToLocal(meeting.clone())
    if(receiving){
      ball.lerp(v(-.14,1.47,.37),inspect).lerp(v(-.3,1.86,.21),show)
    }else ball.lerp(v(.18,1.16,.31),1-offer)
    const q=new T.Quaternion()
    // Roll around the finger axis for a palm-up receive.
    q.setFromAxisAngle(v(1,0,0),receiving?1.27-.84*show-.16*inspect:.86+.44*offer)
    if(receiving)q.multiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),pi))
    const socket=v(0,.037,.046)
    const target=ball.sub(socket.clone().applyQuaternion(q))
    actor.pose(t,{emotion:.88,greeting:{hand,target,weight,presentation:q,
      grip:receiving?.08+.54*take:.59-.48*take,nod:.26-.14*inspect-.29*show}})
    anchors.push(actor.body.getObjectByName(hand?'leadHand':'rearHand').localToWorld(socket))
  }
  view.baseball.visible=true
  view.baseball.scale.setScalar(.037)
  view.baseball.position.lerpVectors(anchors[0],anchors[1],take)
  const focus=meeting.clone().lerp(view.baseball.position,.52)
  focus.y+=.08
  view.shot(v(...P(.13-.4*inspect,1.52,-3.42-.46*show)),focus,Math.max(32,48/view.camera.aspect))
  label(view,'First career home run · '+g.hitter.name)
}

// Each insert runs off the existing result clock. Skipping it never advances
// a runner, publishes a second score or alters the replay samples.
export function insert(view,g,dt){
  if(g.phase==='visit'){clear(view);mound(view,g,g.age,dt,true);return true}
  if(g.opts.onlineDerby||g.phase!=='result'||g.replay||g.opts.practice||g.interview||g.ceremony||g.reliefEntry!=null)return false
  const p=g.play,t=g.age-cutAt(g)
  const visit=g.moundVisit&&g.age>1.3
  const big=p?.outs>1||p?.robbed||p?.runs>=2
  const toss=view.autoReplay&&p?.homer&&g.hitter.celebration==='Bat toss'
  const gift=p?.firstHomer&&!g.walkoff&&g.age>plateTime(g)+1.61
  const cutaway=p?.homer?t>=0&&t<4.98:big&&!g.walkoff&&!p?.insideHomer&&t>.55&&t<2.51
  if(visit||gift||view.autoReplay&&cutaway){
    clear(view)
    if(visit)mound(view,g,g.age-1.3,dt,true)
    else if(gift)souvenir(view,g,g.age-plateTime(g)-1.61)
    else if(toss&&t<1.59)flip(view,g,t)
    else if(p.homer&&t<3.11)mound(view,g,t-(toss?1.59:0),dt,false)
    else{
      benches(view,g,t-(p.homer?3.11:.55),!!(p.homer||p.runs))
      return true
    }
    view.renderer.render(view.scene,view.camera)
    return true
  }
  return false
}

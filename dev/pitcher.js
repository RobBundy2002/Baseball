import * as T from 'three'
import '@fontsource/barlow-condensed/900-italic.css'
import '@fontsource/barlow/600.css'
import {teams} from '../src/data/teams.js'
import {player} from '../src/player.js'
import {motionSource} from '../src/baseball-mocap.js'
import {throwPhase} from '../src/player-motion.js'
import {throwSetup,gatherTime,throwRelease} from '../src/fielding.js'
import {motionDeck} from '../src/capture-rig.js'
import {logo} from '../src/art.js'

import {batPhase,impactTime} from '../src/batting.js'

await document.fonts.ready
const team=teams.find(t=>t.id===new URLSearchParams(location.search).get('team'))??teams[0]
const query=new URLSearchParams(location.search)
const slot=Number(query.get('slot')??9)
const stance=query.get('view')==='stance'
const person=team.roster[slot]??team.roster[9]
const $=s=>document.querySelector(s)
$('#club').innerHTML=logo(team)
$('#team').textContent=team.state+' '+team.nickname
$('#num').textContent='#'+person.number+'   /   '+team.city
const words=person.name.split(' ')
$('h1').append(words.shift(),document.createElement('br'),words.join(' '))
const canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(25,1,.025,50)
const pitcher=player(team,true,'pitch',person)
if(pitcher.body.getObjectByName('Private performance mesh')||pitcher.body.getObjectByName('League performance mesh'))$('#num').textContent+='   /   Meshy 3D'
let hitter,runner,captureActor,fielder,throwRange,actor=pitcher
const deck=motionDeck()
const fieldBall=new T.Mesh(new T.SphereGeometry(.038,24,16),new T.MeshStandardMaterial({color:0xfffaf1}))
scene.add(fieldBall)
actor.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
scene.add(actor.root,new T.HemisphereLight(0xfff7ed,0x99accc,.94))
const floor=new T.Mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.38}))
floor.rotation.x=-Math.PI/2
floor.receiveShadow=true
scene.add(floor)
function light(c,strength,x,y,z){
  const l=new T.DirectionalLight(c,strength)
  l.position.set(x,y,z);scene.add(l)
  if(z>0){
    l.target.position.set(0,1,0)
    scene.add(l.target)
    l.castShadow=true
    Object.assign(l.shadow.camera,{left:-1.5,right:1.5,top:1.4,bottom:-1.4,near:.1,far:12})
    l.shadow.mapSize.set(2048,2048)
    l.shadow.intensity=.56
    l.shadow.bias=-.00016
    l.shadow.normalBias=.002
    l.shadow.radius=3
  }
}
light(0xffeee4,2.32,-4,4.5,5)
light(0xb1efea,2.12,2,1,-3)
light(0xffc393,2.02,-2,2,-3)
function resize(){
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
  cam.aspect=innerWidth/innerHeight
  cam.updateProjectionMatrix()
}
resize()
window.addEventListener('resize',resize)
let angle=.08,drag=null,mode=0,start=0,zoom=1
canvas.onwheel=e=>{
  e.preventDefault()
  zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.46,1.4)
}
canvas.ondblclick=()=>{zoom=1}
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
  if(drag===null)return
  angle+=(e.clientX-drag)*.008
  drag=e.clientX
}
canvas.onlostpointercapture=()=>{drag=null}
const buttons=[...document.querySelectorAll('nav button')]
const clock=$('#time'),play=$('#play'),rate=$('#rate')
const swing={at:.35,duration:impactTime}
let period=1.93,pace=1.46
let cursor=0,paused=false,speed=.25,last
function pause(value){
  paused=value
  play.textContent=value?'Play':'Pause'
}
clock.oninput=()=>{cursor=period*clock.value/1000;pause(true)}
play.onclick=()=>pause(!paused)
$('#impact').onclick=()=>{cursor=mode===6?gatherTime+throwSetup(throwRange,person.arm??70):swing.at+impactTime;pause(true)}
$('#finish').onclick=()=>{cursor=.975;pause(true)}
$('#gait').onclick=()=>{
  pace=pace<2?3.9:pace<5?8:1.46
  $('#gait').textContent=pace<2?'Walk':pace<5?'Jog':'Sprint'
  cursor=0
}
rate.onclick=()=>{
  speed=speed===1?.25:1
  rate.textContent=speed===1?'1× speed':'¼ speed'
}
const takes=$('#takes')
const selectTake=btn=>{
  const modeFor={pitch:2,swing:3,run:4,idle:5}
  if(btn.dataset.take in modeFor){
    buttons[modeFor[btn.dataset.take]].click()
    return
  }
  if(btn.dataset.view)angle=Number(btn.dataset.view)
  throwRange=Number(btn.dataset.distance)||0
  if(throwRange&&!fielder){
    fielder=player(team,true,'glove',person)
    fielder.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
    scene.add(fielder.root)
  }
  if(fielder)fielder.root.visible=!!throwRange
  captureActor.root.visible=!throwRange
  actor=throwRange?fielder:captureActor
  start=performance.now()/1000
  if(!throwRange)deck.play(btn.dataset.take??'fit')
  $('#transport').hidden=!throwRange
  if(throwRange){
    angle=person.throws==='L'?1.15:-1.15
    cursor=0;speed=.25;period=gatherTime+1.86*throwSetup(throwRange,person.arm??70)+1.46
    rate.textContent='¼ speed';pause(false)
    $('#impact').hidden=false;$('#impact').textContent='Release'
    clock.setAttribute('aria-label','Throw timeline')
    $('#role').textContent=motionSource('Throw')+' · '+btn.textContent
  }else $('#role').textContent='Motion lab · In-place captures'
  for(const choice of takes.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===btn))
}
for(const btn of takes.querySelectorAll('button'))btn.onclick=()=>selectTake(btn)
buttons.forEach((btn,i)=>btn.onclick=()=>{
  zoom=1;mode=i;start=performance.now()/1000;angle=[.08,.32,-1.04,.57,1.17,person.bats==='L'?-.11:.39][i]
  if((i===3||i===5)&&!hitter){
    hitter=player(team,true,'bat',person)
    hitter.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
    scene.add(hitter.root)
  }
  if(i===4&&!runner){
    runner=player(team,true,'run',person)
    runner.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
    scene.add(runner.root)
  }
  if(fielder)fielder.root.visible=false
  takes.hidden=i!==6
  if(i===6){
    if(!captureActor){
      captureActor=player(team,true,'lineup',person)
      captureActor.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
      scene.add(captureActor.root)
    }
    selectTake(takes.querySelector('button'))
  }
  if(captureActor)captureActor.root.visible=i===6
  actor=i===6?captureActor:i===4?runner:i===3||i===5?hitter:pitcher
  pitcher.root.visible=i<3
  if(hitter)hitter.root.visible=i===3||i===5
  if(runner)runner.root.visible=i===4
  $('#transport').hidden=i<3||i>=5
  $('#role').textContent=i===6?'Motion lab · In-place captures':i===5?'Batting stance':i===4?'Base running':i===3?'Batting practice':person===team.roster[9]?'Starting pitcher':'Player studio'
  $('#gait').hidden=i!==4
  if(i>=2&&i<=5)$('#role').textContent=motionSource(['Pitch_Windup','Swing','Run','Idle_Stance'][i-2])+' · '+$('#role').textContent
  $('#impact').textContent='Contact'
  $('#impact').hidden=i!==3
  $('#finish').hidden=i!==3
  period=i===4?8:1.93
  speed=i===4?1:.25
  rate.textContent=i===4?'1× speed':'¼ speed'
  clock.setAttribute('aria-label',i===4?'Movement timeline':'Swing timeline')
  cursor=0;pause(false)
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
})
function frame(now){
  const t=now*.001,wide=cam.aspect>1
  const wind=mode===2?Math.min(2.38,(t-start)%3.2):0
  if(mode===3||mode===4||mode===6&&throwRange){
    if(!paused)cursor+=Math.min(.1,t-(last??t))*speed
    if(mode!==4&&cursor>period)cursor%=period
    clock.value=1000*(cursor%period)/period
  }
  fieldBall.visible=false
  if(mode===6&&throwRange){
    const setup=throwSetup(throwRange,person.arm??70)
    const throwing=throwPhase(cursor-gatherTime,setup)
    actor.pose(cursor,{live:true,distance:throwRange,
      transfer:cursor<=gatherTime?T.MathUtils.smoothstep(cursor,0,gatherTime):0,
      throwing})
    fieldBall.visible=cursor<gatherTime+setup+.31
    fieldBall.position.copy(actor.ballPosition())
    if(throwing>1){
      // Keep the release frame visible in the studio as the ball accelerates
      // away from the fingers. Game throws use the live trajectory.
      const dt=cursor-gatherTime-setup
      const travel=dt*(5+19*T.MathUtils.smoothstep(dt,0,.21))
      fieldBall.position.set((person.throws==='L'?-1:1)*throwRelease[0],throwRelease[1]+.12*travel-4.9*dt*dt,throwRelease[2]+travel)
    }
  }else if(mode===6){
    actor.pose(t,{capturePose:deck.update(Math.min(.09,t-(last??t))),emotion:.65})
  }else if(mode===4){
    actor.pose(cursor,{sprint:{meters:pace*cursor,pace,top:pace}})
  }else if(mode===5){
    actor.pose(t,{showcase:true,load:.22+.12*Math.sin(t*1.33),emotion:.15})
  }else if(mode===3){
    const load=T.MathUtils.smoothstep(cursor,.01,swing.at)*(1-T.MathUtils.smoothstep(cursor,.39,.60))
    const recover=T.MathUtils.smoothstep(cursor,1.08,period)
    actor.pose(cursor,{swing:batPhase(swing,cursor),load,recover,aim:[0,0]})
  }else actor.pose(t,{wind,studio:mode!==2,emotion:mode===2?0:1,breeze:.13})
  last=t
  actor.root.updateMatrixWorld(true)
  const center=mode===0?new T.Vector3(0,-.108,0).applyMatrix4(actor.head.matrixWorld):new T.Vector3(0,mode===5?.88+.84*(1-zoom):mode===3?.98+.72*(1-zoom):mode===2?.94:.85,mode===2?.52:0)
  const size=(mode===0?.63:mode===5?2.38:mode===6?2.27:mode===1?2.27:mode===3?2.72:2.75)*(wide?1:1.25)*zoom
  const range=size/(2*Math.tan(cam.fov*Math.PI/360))
  const offset=wide?Math.min(size*.36,size*.15*cam.aspect):0
  const a=mode>=3?angle:angle+Math.sin(t*.68)*.022
  center.x-=offset*Math.cos(a)
  center.z+=offset*Math.sin(a)
  cam.position.set(center.x+range*Math.sin(a),center.y+(mode===0?.09:.22),center.z+range*Math.cos(a))
  cam.lookAt(center)
  renderer.render(scene,cam)
}
actor.pose(0,{})
actor.root.updateMatrixWorld(true)
const view=['portrait','body','windup','swing','move'].indexOf(query.get('view'))
if(query.get('view')==='finish'){
  buttons[3].click()
  $('#finish').click()
  angle=person.bats==='L'?2.67:-2.67
}else if(query.get('view')==='lab'){
  buttons[6].click()
  const field=[...takes.querySelectorAll('[data-distance]')].find(btn=>btn.dataset.distance===query.get('distance'))
  if(field){angle=-1.21;selectTake(field)}
}
else if(stance)buttons[5].click()
else if(view>=0)buttons[view].click()
else if(person!==team.roster[9])$('#role').textContent='Player studio'
// Display the selected pose even when a background tab is waiting for its first RAF.
function paintPose(){
  const now=performance.now()
  last=now*.001
  frame(now)
}
document.addEventListener('click',paintPose)
clock.addEventListener('input',paintPose)
paintPose()
renderer.setAnimationLoop(frame)

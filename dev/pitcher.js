import * as T from 'three'
import '@fontsource/barlow-condensed/900-italic.css'
import '@fontsource/barlow/600.css'
import {teams} from '../src/data/teams.js'
import {player} from '../src/player.js'
import {logo} from '../src/art.js'

await document.fonts.ready
const team=teams.find(t=>t.id===new URLSearchParams(location.search).get('team'))??teams[0]
const person=team.roster[9]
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
const actor=player(team,true,'pitch',person)
actor.root.traverse(node=>{if(node.isMesh)node.receiveShadow=true})
scene.add(actor.root,new T.HemisphereLight(0xfff7ed,0x99accc,1.11))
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
light(0xffeee4,2.06,-4,4,5)
light(0xb1efea,1.43,2,1,-3)
light(0xffb77f,1.45,-2,2,-3)
function resize(){
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
  cam.aspect=innerWidth/innerHeight
  cam.updateProjectionMatrix()
}
resize()
window.addEventListener('resize',resize)
let angle=.08,drag=null,mode=0,start=0
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
  if(drag===null)return
  angle+=(e.clientX-drag)*.008
  drag=e.clientX
}
canvas.onlostpointercapture=()=>{drag=null}
const buttons=[...document.querySelectorAll('button')]
buttons.forEach((btn,i)=>btn.onclick=()=>{
  mode=i;start=performance.now()/1000;angle=[.08,.32,-1.04][i]
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
})
function frame(now){
  const t=now*.001,wide=cam.aspect>1
  const wind=mode===2?Math.min(2.38,(t-start)%3.2):0
  actor.pose(t,{wind,studio:mode!==2,emotion:mode===2?0:1,breeze:.13})
  actor.root.updateMatrixWorld(true)
  const center=mode===0?new T.Vector3(0,-.108,0).applyMatrix4(actor.head.matrixWorld):new T.Vector3(0,mode===2?.94:.85,mode===2?.52:0)
  const size=(mode===0?.63:mode===1?2.27:2.75)*(wide?1:1.25)
  const range=size/(2*Math.tan(cam.fov*Math.PI/360))
  const offset=wide?Math.min(size*.36,size*.15*cam.aspect):0
  const a=angle+Math.sin(t*.68)*.022
  center.x-=offset*Math.cos(a)
  center.z+=offset*Math.sin(a)
  cam.position.set(center.x+range*Math.sin(a),center.y+(mode===0?.09:.22),center.z+range*Math.cos(a))
  cam.lookAt(center)
  renderer.render(scene,cam)
}
actor.pose(0,{})
actor.root.updateMatrixWorld(true)
if(new URLSearchParams(location.search).get('view')==='body')buttons[1].click()
renderer.setAnimationLoop(frame)

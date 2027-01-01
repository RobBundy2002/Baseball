import * as T from 'three'
import {player} from './player.js'
import {kitStyle} from './kits.js'
import {appearanceKey} from './appearance.js'
import {batPhase} from './batting.js'
import {dispose} from './park.js'

// Use the same face, cap and jersey as the game. Only draw on edits.
export function createPortrait(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(384,384,false)
  const camera=new T.PerspectiveCamera(25,1,.1,8)
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xf4f8ff,0x9e8291,1.36))
  const key=new T.DirectionalLight(0xfff0df,2.3)
  key.position.set(3,3,3.8)
  const edge=new T.DirectionalLight(0xb2ddff,2.1)
  edge.position.set(-2,1,-3)
  const softbox=new T.DirectionalLight(0xfff7ec,.76)
  softbox.position.set(-2.5,.25,3.5)
  scene.add(key,edge,softbox)
  let actor,previous,frame
  function stop(){cancelAnimationFrame(frame)}
  return {
    reset(){
      stop()
      if(actor)dispose(actor.root)
      actor=null
      previous=null
    },
    draw(container,team,person,side,angle='Face'){
      stop()
      const size=container.closest('.is-studio')?880:400
      if(renderer.domElement.width!==size)renderer.setSize(size,size,false)
      const role={Bat:'bat',Pitch:'pitch',Run:'run'}[angle]||'glove'
      const key=[team.id,team.primary,team.secondary,angle,team.kit,JSON.stringify(team.uniforms),person.name,person.localId??person.id,appearanceKey(person)].join('|')
      if(key!==previous){
        // A failed rebuild must not leave a disposed actor under the
        // previous key when the user undoes an edit or switches views.
        if(actor)dispose(actor.root)
        actor=null
        previous=null
        actor=player(team,true,role,person)
        actor.pose(0,{portrait:angle==='Headshot'||angle==='Face'})
        if(role==='pitch')actor.pose(.05,{wind:.418})
        if(role==='run')for(let i=1;i<=6;i++)actor.pose(i*.04,{speed:.15})
        if(role==='bat')actor.pose(.022,{load:.8})
        scene.add(actor.root)
        previous=key
      }
      const lift=(person.height-72)*.0254
      if(angle==='Headshot'){
        const h=actor.head.getWorldPosition(new T.Vector3())
        camera.position.set(h.x+.38,h.y+.065,h.z+1.13)
        camera.lookAt(h.x,h.y-.05,h.z)
      }else if(angle==='Face'){
        camera.position.set(side?1.34:.41,1.57+lift,side?.47:1.23)
        camera.lookAt(0,1.53+lift,.135)
      }else{
        camera.position.set(side?5.9:2.67,1.27,side?-.57:5.13)
        camera.lookAt(0,angle==='Bat'?1.15:1,.074)
      }
      renderer.render(scene,camera)
      if(renderer.domElement.parentNode!==container)container.replaceChildren(renderer.domElement)
    },
    play(angle,done){
      stop()
      if(!actor)return
      const start=performance.now()
      const duration={Bat:1.7,Pitch:2.55,Run:3}[angle]||2.5
      function tick(now){
        const time=Math.min(duration,(now-start)*.00084)
        const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
        const pose=angle==='Pitch'?{wind:Math.min(2.4,time)}:
          angle==='Run'?{speed:.15*smooth(time*6)*smooth((duration-time)*5)}:
          angle==='Bat'?{load:smooth(time/.48)*(1-smooth((time-.49)/.23)),swing:batPhase({at:.49},time),recover:smooth((time-1.19)/.5)}:{}
        actor.pose(time,pose)
        renderer.render(scene,camera)
        if(time<duration)frame=requestAnimationFrame(tick)
        else done()
      }
      frame=requestAnimationFrame(tick)
    },
    close(){
      stop()
      if(actor)dispose(actor.root)
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

// One portrait context for all UI surfaces. Cache pixels only in memory.
// Include the name because a locally edited player can share a roster slot.
let studio,stage
const photos=new Map()
export function clearPortraitCache(){photos.clear();studio?.reset()}
export function headshot(team,person,home){
  if(typeof window==='undefined'||!window.WebGL2RenderingContext)return
  const kit=kitStyle(team.kit,home)
  const key=JSON.stringify([team.id,team.primary,team.secondary,team.uniforms,kit,person.name,person.localId??person.id,appearanceKey(person)])
  if(photos.has(key)){
    const image=photos.get(key)
    photos.delete(key)
    photos.set(key,image)
    return image
  }
  studio??=createPortrait()
  stage??=document.createElement('div')
  studio.draw(stage,{...team,kit},person,false,'Headshot')
  const image=document.createElement('canvas')
  image.width=image.height=400
  image.getContext('2d').drawImage(stage.firstChild,0,0)
  // One active roster plus the opposing lineup. Drop older canvases on
  // eviction without resizing an image that a scoreboard may still use.
  if(photos.size>=26)photos.delete(photos.keys().next().value)
  photos.set(key,image)
  return image
}

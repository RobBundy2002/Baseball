import * as T from 'three'
import {player} from './player.js'
import {dispose} from './park.js'

// One offscreen WebGL context, shared by two individually rotatable previews.
export function kitPreview(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(25,.85,.1,12)
  renderer.setSize(680,800,false)
  const fill=new T.HemisphereLight(),key=new T.DirectionalLight(),edge=new T.DirectionalLight()
  const cross=new T.DirectionalLight(0xfff2d7,.87)
  cross.position.set(47,36,-11)
  scene.add(fill,key,edge,cross)
  // Match the field's opening key, sky, reflected ground and floodlight rig.
  function lighting(time){
    const night=time===2,sunset=time===0
    fill.color.set(night?0xd4e5ff:0xfff6e4)
    fill.groundColor.set(night?0x5e7296:0xba9784)
    fill.intensity=night?1.63:1.95
    key.color.set(night?0xe1f1ff:sunset?0xffdeb0:0xfff8e7)
    key.intensity=night?1.6:2.05
    key.position.set(night?-47:-34,night?36:sunset?35:74,night?-11:25)
    edge.color.set(sunset?0xffb267:0xc5deff)
    edge.intensity=1.3
    edge.position.set(night?18:10,night?36:20,night?38:-60)
    cross.visible=night
  }
  const records=[]
  function render(row){
    const {actor,canvas,mid}=row
    lighting(row.time)
    camera.position.set(0,mid+.2,5.35*mid)
    camera.lookAt(0,mid,0)
    actor.root.rotation.y=row.yaw
    scene.add(actor.root)
    renderer.render(scene,camera)
    scene.remove(actor.root)
    const c=canvas.getContext('2d')
    c.clearRect(0,0,680,800)
    c.drawImage(renderer.domElement,0,0)
    canvas.setAttribute('aria-valuenow',String((Math.round(row.yaw*180/Math.PI)%360+360)%360))
  }
  function turn(row,delta,smooth){
    cancelAnimationFrame(row.raf)
    const start=row.yaw,now=performance.now()
    row.target+=delta
    const animate=smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.hasAttribute('data-quiet')
    function frame(t){
      const u=animate?Math.min(1,Math.max(0,t-now)/300):1
      row.yaw=start+(row.target-start)*(1-(1-u)**3)
      render(row)
      if(u<1)row.raf=requestAnimationFrame(frame)
    }
    row.raf=requestAnimationFrame(frame)
  }
  return {
    draw(container,team,person,i,angle,time=1,helmet=false){
      let row=records[i]
      const identity=[team.id,person.id,helmet,team.kit,team.primary,team.secondary,JSON.stringify(team.uniforms?.[team.kit])].join('|')
      if(!row||row.kit!==identity){
        if(row){cancelAnimationFrame(row.raf);dispose(row.actor.root)}
        const actor=player(team,!!i,helmet?'run':'glove',person)
        actor.pose(0)
        const canvas=document.createElement('canvas')
        canvas.width=680;canvas.height=800
        canvas.tabIndex=0
        container.removeAttribute('aria-hidden')
        canvas.setAttribute('role','slider')
        canvas.setAttribute('aria-label',team.nickname+' uniform angle')
        canvas.setAttribute('aria-valuemax','359')
        canvas.setAttribute('aria-valuemin','0')
        canvas.title='Drag or use arrow keys to rotate'
        canvas.style.cursor='grab'
        const yaw=row?.target??(i?-.21:.21)+angle*Math.PI/2
        row=records[i]={time,actor,canvas,kit:identity,mid:.93+(person.height-72)*.0127,yaw,target:yaw,angle}
        container.replaceChildren(canvas)
        let last
        canvas.onpointerdown=e=>{
          canvas.setPointerCapture(e.pointerId)
          last=e.clientX
          canvas.style.cursor='grabbing'
        }
        canvas.onpointermove=e=>{
          if(!canvas.hasPointerCapture(e.pointerId))return
          turn(row,(e.clientX-last)*6.28/canvas.clientWidth,false)
          last=e.clientX
        }
        canvas.onlostpointercapture=()=>canvas.style.cursor='grab'
        canvas.onkeydown=e=>{
          const delta={ArrowLeft:-15,ArrowRight:15,ArrowDown:-15,ArrowUp:15,Home:-row.target*180/Math.PI,End:359-row.target*180/Math.PI}[e.key]
          if(delta==null)return
          e.preventDefault();turn(row,delta*Math.PI/180,true)
        }
        render(row)
      }
      if(row.time!==time){row.time=time;render(row)}
      if(angle!==row.angle){row.angle=angle;turn(row,Math.PI/2,true)}
    },
    close(){
      for(const row of records)if(row){cancelAnimationFrame(row.raf);dispose(row.actor.root)}
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

import * as T from 'three'
import {player} from './player.js'
import {dispose} from './park.js'

// One offscreen WebGL context, shared by two individually rotatable previews.
export function kitPreview(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(25,.85,.1,12)
  renderer.setSize(680,800,false)
  scene.add(new T.HemisphereLight(0xfff9f5,0xc9d9ec,1.95))
  const key=new T.DirectionalLight(0xfff0df,2.4)
  key.position.set(2,2,4)
  const edge=new T.DirectionalLight(0xb2ddff,2.1)
  edge.position.set(-2,2,-3)
  scene.add(key,edge)
  const records=[]
  function render(row){
    const {actor,canvas,mid}=row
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
    draw(container,team,person,i,angle){
      let row=records[i]
      const identity=[team.id,team.kit,team.primary,team.secondary,JSON.stringify(team.uniforms?.[team.kit])].join('|')
      if(!row||row.kit!==identity){
        if(row){cancelAnimationFrame(row.raf);dispose(row.actor.root)}
        const actor=player(team,!!i,'glove',person)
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
        row=records[i]={actor,canvas,kit:identity,mid:.93+(person.height-72)*.0127,yaw,target:yaw,angle}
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
      if(angle!==row.angle){row.angle=angle;turn(row,Math.PI/2,true)}
    },
    close(){
      for(const row of records)if(row){cancelAnimationFrame(row.raf);dispose(row.actor.root)}
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

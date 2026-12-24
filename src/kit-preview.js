import * as T from 'three'
import {player} from './player.js'
import {dispose} from './park.js'

// One offscreen WebGL context, copied to two stills only when the selection changes.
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
  return {
    draw(container,team,person,i,angle){
      let row=records[i]
      if(!row||row.kit!==team.kit){
        if(row)dispose(row.actor.root)
        const actor=player(team,!!i,'glove',person)
        actor.pose(0)
        const canvas=document.createElement('canvas')
        canvas.width=680;canvas.height=800
        row=records[i]={actor,canvas,kit:team.kit}
        container.replaceChildren(canvas)
      }
      if(row.angle===angle)return
      const {actor,canvas}=row
      const mid=.93+(person.height-72)*.0127
      camera.position.set(0,mid+.2,5.35*mid)
      camera.lookAt(0,mid,0)
      actor.root.rotation.y=(i?-.21:.21)+angle*Math.PI/2
      scene.add(actor.root)
      renderer.render(scene,camera)
      scene.remove(actor.root)
      const c=canvas.getContext('2d')
      c.clearRect(0,0,680,800)
      c.drawImage(renderer.domElement,0,0)
      row.angle=angle
    },
    close(){
      for(const row of records)if(row)dispose(row.actor.root)
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

import * as T from 'three'
import {player} from './player.js'
import {appearanceKey} from './appearance.js'
import {dispose} from './park.js'

// Use the same face, cap and jersey as the game. Only draw on edits.
export function createPortrait(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(384,384,false)
  const camera=new T.PerspectiveCamera(25,1,.1,8)
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xfff9f5,0xc9d9ec,1.8))
  const key=new T.DirectionalLight(0xfff0df,2.3)
  key.position.set(2,2,4)
  const edge=new T.DirectionalLight(0xb2ddff,2.1)
  edge.position.set(-2,2,-3)
  scene.add(key,edge)
  let actor,previous
  return {
    draw(container,team,person,side,angle='Face'){
      const role={Bat:'bat',Pitch:'pitch',Run:'run'}[angle]||'glove'
      const key=[team.id,angle,appearanceKey(person)].join('|')
      if(key!==previous){
        if(actor)dispose(actor.root)
        actor=player(team,true,role,person)
        actor.pose(0)
        if(role==='pitch')actor.pose(.05,{wind:.418})
        if(role==='run')for(let i=1;i<=6;i++)actor.pose(i*.04,{speed:.15})
        if(role==='bat')actor.pose(.022,{load:.8})
        scene.add(actor.root)
        previous=key
      }
      const lift=(person.height-72)*.0254
      if(angle==='Face'){
        camera.position.set(side?1.34:.41,1.57+lift,side?.47:1.23)
        camera.lookAt(0,1.53+lift,.135)
      }else{
        camera.position.set(side?5.9:2.67,1.27,side?-.57:5.13)
        camera.lookAt(0,angle==='Bat'?1.15:1,.074)
      }
      renderer.render(scene,camera)
      if(renderer.domElement.parentNode!==container)container.replaceChildren(renderer.domElement)
    },
    close(){
      if(actor)dispose(actor.root)
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

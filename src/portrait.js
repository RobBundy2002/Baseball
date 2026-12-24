import * as T from 'three'
import {player} from './player.js'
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
    draw(container,team,person,side){
      const key=[person.id,person.model,person.skinTone,person.hairColor,person.number].join('|')
      if(key!==previous){
        if(actor)dispose(actor.root)
        actor=player(team,true,'glove',person)
        actor.pose(0)
        scene.add(actor.root)
        previous=key
      }
      camera.position.set(side?1.24:.41,1.57,side?.37:1.23)
      camera.lookAt(0,1.53,.135)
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

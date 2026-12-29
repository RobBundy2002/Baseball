import * as T from 'three'
import {canvasTex} from './ground.js'

// Three translucent penumbras in a single instanced draw complement the
// moving key-light shadow. Subdivision keeps the shadows on the mound.
export function nightLights(root,key,rim,twilight=false){
  const cross=new T.DirectionalLight(0xfff2d7,.87)
  cross.position.set(47,36,-11)
  if(!twilight){
    key.position.set(-47,36,-11)
    key.shadow.intensity=.55
    rim.position.set(18,36,38)
  }else cross.intensity=0
  root.add(cross)
  const silhouette=canvasTex(96,192,c=>{
    c.filter='blur(5px)'
    c.fillStyle='#091024'
    c.beginPath()
    c.ellipse(48,28,14,17,0,0,Math.PI*2)
    c.ellipse(48,78,21,45,0,0,Math.PI*2)
    c.fill()
    c.strokeStyle='#091024';c.lineWidth=14;c.lineCap='round'
    for(const s of [-1,1]){
      c.beginPath()
      c.moveTo(48+s*10,113);c.lineTo(48+s*16,179)
      c.moveTo(48+s*16,59);c.lineTo(48+s*29,101)
      c.stroke()
    }
  })
  const mat=new T.MeshBasicMaterial({map:silhouette,transparent:true,opacity:.157,depthWrite:false})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      vec3 world=(instanceMatrix*vec4(position,1.)).xyz;
      float slope=smoothstep(.63,2.76,length(world.xz-vec2(0.,-18.44)));
      transformed.y+=.219*(1.-slope);
    `)
  }
  const geometry=new T.PlaneGeometry(1,1,4,12).rotateX(-Math.PI/2)
  const shadows=new T.InstancedMesh(geometry,mat,60)
  shadows.count=0;shadows.frustumCulled=false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const temp=new T.Object3D()
  root.add(shadows)
  const lamps=[[-30,32],[30,32],[51,-122]]
  return crew=>{
    const strength=twilight?T.MathUtils.smoothstep(root.userData.night??0,.13,.88):1
    cross.intensity=strength*(.78+.09*(root.userData.cover||0))
    mat.opacity=.146*strength
    shadows.count=0
    if(strength<.01)return
    if(!crew?.visible)return
    for(const actor of crew.children){
      if(!actor.visible||shadows.count+lamps.length>shadows.instanceMatrix.count)continue
      const {x,z}=actor.position
      for(const [lx,lz] of lamps){
        const dx=x-lx,dz=z-lz,d=Math.max(.01,Math.hypot(dx,dz))
        const length=actor.scale.y*Math.min(2.94,1.02+d*.021)
        temp.position.set(x+.44*length*dx/d,.012,z+.44*length*dz/d)
        temp.rotation.y=Math.atan2(-dx,-dz)
        temp.scale.set(1.06*actor.scale.y,1,length)
        temp.updateMatrix()
        shadows.setMatrixAt(shadows.count++,temp.matrix)
      }
    }
    shadows.instanceMatrix.needsUpdate=true
  }
}

export function breeze(t,seed,cloud){
  const p=seed%59
  const gust=.64+.24*Math.sin(t*1.17+p)+.12*Math.cos(t*.45+p)
  return {phase:t*4.55+p+gust,strength:gust*(.72+cloud*.75)}
}

// Only foliage batches receive the wind uniforms. The trunk and structural
// elements sharing the underlying primitive shapes remain stationary.
export function foliage(wind){
  const mat=new T.MeshLambertMaterial()
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform vec2 wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float gust=sin(wind.x+dot(instanceMatrix[3].xz,vec2(.032,.017)));
      vec3 sway=vec3(.215*gust,.035*gust,.115*gust)*wind.y*(position.y+.62);
      transformed+=vec3(dot(sway,instanceMatrix[0].xyz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
                        dot(sway,instanceMatrix[1].xyz)/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
                        dot(sway,instanceMatrix[2].xyz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    `)
  }
  return mat
}

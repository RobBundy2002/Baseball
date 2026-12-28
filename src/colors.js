import * as T from 'three'
import {canvasTex} from './ground.js'

// The navy union occupies the top seven stripes. Six-star and five-star
// rows alternate so the cloth has 50 stars even in a close camera shot.
export function nationalColors(root,screen,cylinder,put){
  const map=canvasTex(988,520,(c,w,h)=>{
    c.fillStyle='#fffaf3';c.fillRect(0,0,w,h)
    c.fillStyle='#b22234'
    for(let i=0;i<13;i+=2)c.fillRect(0,i*40,w,40)
    c.fillStyle='#213361';c.fillRect(0,0,w*.4,280)
    c.fillStyle='white'
    for(let j=0;j<9;j++)for(let i=0;i<6-j%2;i++){
      c.beginPath()
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5,r=k%2?6.2:15.9
        c.lineTo((i*2+1+j%2)*w/30+r*Math.sin(a),28*(j+1)-r*Math.cos(a))
      }
      c.fill()
    }
  })
  const y=screen.y+screen.h/2+10.6
  const [x,,z]=screen.point(-.3,y)
  cylinder('#c5cad0',x,y-4.95,z,.164,13.7)
  put('globe','#e9b64d',x,y+2.12,z,.46,.46,.46)
  const geo=new T.PlaneGeometry(6.84,3.6,32,10).translate(3.42,0,0)
  const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.87,emissive:0x29252a,emissiveMap:map}))
  root.add(cloth);cloth.position.set(x,y,z);cloth.rotation.y=-screen.yaw
  root.userData.colors=cloth
  const p=geo.attributes.position,uv=geo.attributes.uv
  return ({phase,strength})=>{
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i),a=phase-u*8+v*.74
      const wave=.43*Math.sin(a)+.15*Math.sin(a*2.4+v)
      p.setXYZ(i,u*(6.67+.134*strength+.065*Math.cos(a)),(v-.5)*3.6+u*(.18*Math.sin(a)-.43*(1-strength)),u*(.32+strength)*wave)
    }
    p.needsUpdate=true;geo.computeVertexNormals()
  }
}
export function flagShot(screen,t,aspect){
  const y=screen.y+screen.h/2+10.6
  return [new T.Vector3(...screen.point(-.8+Math.sin(t*.36)*1.7,y-1,12.5)),
    new T.Vector3(...screen.point(2.87,y-.26)),Math.min(88,Math.max(26,47/aspect))]
}

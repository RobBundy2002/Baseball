import * as T from 'three'
import {canvasTex} from './ground.js'
import {heritage} from './data/heritage.js'

// A pedestrian loop above the upper rim. Station distance, sideways offset
// and heading are independent, so a visitor can keep looking in at the field.
const radius=96,level=29,n=96,step=Math.PI*2/n
export const circuit=radius*2*Math.PI
export const promenades=['Home plate','First base','Right field','Right center','Center field','Left center','Left field','Third base']
export function wayPoint(meters,offset=0){
  const a=meters/radius,r=radius+Math.max(-2.9,Math.min(2.9,offset))
  return new T.Vector3(r*Math.sin(a),level+1.64,r*Math.cos(a)-51)
}
export function skywalk(root,club){
  if(root.userData.walk)return root.userData.walk
  const group=new T.Group(),pieces=[],unit=new T.Object3D()
  group.name='Club promenade'
  const archive=heritage[club.id]
  const names=[club.nickname+' • Club shop',club.city+' Grill','The '+club.id+' Press Box',archive.owner,
    'Heritage Gallery',club.state+' Kitchen','Bullpen Market','Section '+archive.number]
  const palette=[club.primary,club.secondary,'#f7c85c','#f9f2d9','#172940','#435363','#907258']
  const paints=palette.map(x=>new T.Color(x))
  for(let i=0;i<n;i++){
    const a=i*step
    function place(o,x,y,z){
      o.position.set(Math.sin(a)*(radius+z)+Math.cos(a)*x,level+y,Math.cos(a)*(radius+z)-Math.sin(a)*x-51)
      o.rotation.y=a
    }
    function block(c,x,y,z,w,h,d){
      place(unit,x,y,z);unit.scale.set(w,h,d);unit.updateMatrix()
      pieces.push([unit.matrix.clone(),paints[c]])
    }
    block(5,0,-.24,0,7.92,.46,10)
    for(const side of [-1,1]){
      block(2,0,.002,side*3.17,7.76,.012,.085)
      for(const h of [.26,.65,1.06])block(h===1.06?3:4,0,h,side*4.11,7.8,.06,.07)
      for(const x of [-3.6,0])block(4,x,.53,side*4.11,.082,1.08,.082)
      block(0,0,-.44,side*4.85,7.92,.51,.3)
    }
    if(i%3===0){
      block(4,3.47,1.86,3.92,.16,3.74,.16)
      block(4,3.47,3.72,2.93,.19,.18,2.22)
      block(3,3.47,3.6,2,.48,.084,.72)
    }
    if(i%6)continue
    const k=i/6,station=Math.floor(k/2)
    block(0,0,1.64,4.42,6.3,3.28,1.72)
    block(4,0,1.71,3.52,5.96,1.52,.18)
    block(6,0,.99,3.38,6.17,.16,.63)
    block(3,0,3.34,3.92,6.64,.14,2.55)
    for(let j=-5;j<=5;j++){
      block(j%2?1:3,j*.56,2.52,3.14,.56,.14,.78)
      if(k%2===0)block(j%3?2:1,j*.45,1.28,3.36,.17,.39,.14)
    }
    const art=canvasTex(1024,128,(ctx,w,h)=>{
      ctx.fillStyle='#09172b';ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#ffcf62';ctx.font='italic 900 64px Barlow Condensed';ctx.fillText(String(301+k),24,87)
      ctx.fillStyle='#fff9e5';ctx.font='italic 900 74px Barlow Condensed'
      ctx.fillText((k%2?promenades[station]+'   ›   '+promenades[(station+1)%8]:names[station]).toUpperCase(),165,88,837)
    })
    const sign=new T.Mesh(new T.PlaneGeometry(6.25,.78),new T.MeshBasicMaterial({map:art}))
    place(sign,0,2.97,3.52);sign.rotation.y+=Math.PI;group.add(sign)
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),pieces.length)
  pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  group.add(mesh);root.add(group);root.userData.walk=group
  return group
}

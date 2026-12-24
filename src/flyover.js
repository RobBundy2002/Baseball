import * as T from 'three'

const v=(...xyz)=>new T.Vector3(...xyz)
function aircraft(){
  const jet=new T.Group()
  function mesh(geometry,color,lit=false){
    const material=lit?new T.MeshBasicMaterial({color,fog:false}):
      new T.MeshStandardMaterial({color,side:T.DoubleSide,fog:false,roughness:.51,metalness:.15,emissive:color,emissiveIntensity:.18})
    const m=new T.Mesh(geometry,material);jet.add(m)
    return m
  }
  const navy=0x183258,red=0xce2d38,white=0xe1edfa
  const body=[[.64,-6.7],[.84,-5.2],[.98,-2],[.79,2],[.54,4.4],[.29,6.3],[0,7.5]]
  mesh(new T.LatheGeometry(body.map(p=>new T.Vector2(...p)),18),white).rotation.x=Math.PI/2
  const cockpit=mesh(new T.SphereGeometry(1,12,10),navy)
  cockpit.position.set(0,.67,2.22);cockpit.scale.set(.55,.55,1.91)
  const nozzle=mesh(new T.CylinderGeometry(.66,.54,1.21,16),0x363b44)
  nozzle.rotation.x=Math.PI/2;nozzle.position.z=-6.48
  mesh(new T.SphereGeometry(.395,10,8),0xffbe78,true).position.z=-7.02
  for(const sign of [-1,1]){
    // Swept wing, stabilizer, vertical fin and the painted wing tips.
    function panel(points,color){
      const g=new T.BufferGeometry().setFromPoints(points.map(([x,y,z])=>v(sign*x,y,z)))
      g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals()
      return mesh(g,color)
    }
    panel([[.36,0,2.6],[5.7,.23,-2.28],[5.7,.23,-3.57],[.4,0,-3.14]],navy)
    panel([[3.66,.145,-.37],[4.36,.175,-1.03],[4.36,.175,-3.48],[3.66,.145,-3.42]],white).position.y=-.04
    panel([[5.68,.23,-2.28],[6.35,.23,-2.89],[6.35,.23,-3.61],[5.68,.23,-3.57]],red)
    panel([[.41,0,-4],[3.42,.08,-5.37],[3.18,.09,-6.67],[.43,0,-6.04]],red)
    panel([[.41,.26,-2.8],[1.24,2.98,-5.4],[1.21,2.78,-6.67],[.38,.21,-6.18]],navy)
    const intake=mesh(new T.CylinderGeometry(.38,.52,6,12),navy)
    intake.position.set(sign*.59,-.36,-1.22);intake.rotation.x=Math.PI/2
    mesh(new T.SphereGeometry(.132,8,6),sign===1?0x6cffc8:0xff7667,true).position.set(sign*6.32,.23,-3.14)
  }
  const vapor=new T.CylinderGeometry(.12,1.28,180,9,1,true)
  const p=vapor.attributes.position,colors=[]
  for(let i=0;i<p.count;i++)colors.push(1,1,1,(p.getY(i)+90)/180*.64)
  vapor.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const trail=new T.Mesh(vapor,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,fog:false}))
  trail.position.z=-97;trail.rotation.x=Math.PI/2;jet.add(trail)
  return jet
}

export function flyover(view,t){
  const key='finish|flyover'
  if(!view.models.has(key)){
    const root=new T.Group(),lead=aircraft()
    for(const i of [0,-1,1,-2,2]){
      const jet=i?lead.clone():lead
      jet.position.set(16*i,-1.6*Math.abs(i),-14*Math.abs(i))
      root.add(jet)
    }
    view.models.set(key,{root});view.crew.add(root)
  }
  const {root}=view.models.get(key)
  root.visible=true
  root.rotation.y=1.24
  root.position.set(0,137,-48)
  root.translateZ((t-4.5)*57+14)
  const focus=root.localToWorld(v(0,-4,-14))
  const eye=v(0,20,-16)
  const fov=2*Math.atan(Math.max(52,54/view.camera.aspect)/eye.distanceTo(focus))*180/Math.PI
  view.shot(eye,focus,Math.max(21,fov))
}

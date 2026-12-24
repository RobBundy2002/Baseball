import * as T from 'three'

// One draw for distant moving silhouettes. Keep their paths behind the bowl.
export function passingScene(root,water,seed){
  const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),50)
  const obj=new T.Object3D()
  parts.frustumCulled=false;root.add(parts)
  const piece=(color,x,y,z,w,h,d,bank=0)=>{
    obj.position.set(x,y,z);obj.rotation.z=bank;obj.scale.set(w,h,d);obj.updateMatrix()
    parts.setColorAt(parts.count,new T.Color(color))
    parts.setMatrixAt(parts.count++,obj.matrix)
  }
  return (t,economy)=>{
    parts.visible=!economy
    if(economy)return
    const clock=t+seed%120
    parts.count=0
    const x=clock*11%890-445
    piece('#dddfe4',x,98,-276,16,1.5,1.75)
    piece('#c3d1dc',x,98,-276,3,.35,17)
    piece('#b44828',x-7,99,-276,1.7,3.1,.63,-.32)
    for(let i=0;i<7;i++){
      const y=37+i*.42+1.1*Math.sin(clock*.72+i)
      const a=.46*Math.sin(clock*5.4+i)
      for(const side of [-1,1])piece('#343d45',((clock*4.3)%555-272)-i*2+side*.38,y,-198+(i%2)*i,.84,.105,.25,a*side)
    }
    if(!water)piece('#485564',0,6,-208,440,1,11)
    for(let i=0;i<(water?3:7);i++){
      const side=i%2?1:-1
      const x=side*((clock*(water?2.2:11)+i*53)%394-197),z=-208+side*2
      if(water){
        piece('#d9e7f1',x,0,z,10,1.8,4)
        piece('#536575',x,1.6,z,4,1.44,3)
        piece('#f5efeb',x,5.2,z,.27,10,.23)
        piece('#eff1df',x+side*1.54,6,z,2.92,6,.23)
      }else{
        piece(i%3?'#dbe2d9':'#884335',x,7.28,z,4.51,1.19,1.8)
        piece('#304153',x,7.96,z,2.48,.6,1.62)
        piece('#ffe6ad',x+side*2.1,7.21,z+.92,.4,.3,.3)
      }
    }
    parts.instanceColor.needsUpdate=parts.instanceMatrix.needsUpdate=true
  }
}

import * as T from 'three'

// Smooth, wind-ready canopy surfaces. The crown profile is sampled densely
// and gently varied around each ring so distant trees read as foliage rather
// than as repeated low-poly solids.
function crownGeometry(kind='broadleaf',quality=12){
  // Sample above the nine-lobe silhouette's Nyquist limit. The tapered
  // evergreens need more vertical samples for their seven tiers.
  const radial=quality>=16?44:quality<=8?24:32
  const rings=(quality>=16?24:quality<=8?12:16)+(kind==='conifer'?6:0)
  const positions=[],uvs=[],indices=[]
  const conifer=kind==='conifer'
  for(let j=0;j<=rings;j++){
    const t=j/rings, y=t-.5
    for(let i=0;i<=radial;i++){
      const a=i/radial*Math.PI*2
      const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),conifer?.52:.76)
      const lobes=1+(conifer?.075:.105)*Math.sin(a*5+Math.sin(t*8)*.75)
        +(conifer?.032:.043)*Math.cos(a*9-t*5)
      const tier=conifer?1+.12*Math.sin(t*Math.PI*7)*Math.sin(t*Math.PI):1
      const radius=.5*envelope*lobes*tier
      const crownY=y+(conifer?.009:.016)*Math.sin(a*4+t*8)*envelope
      positions.push(Math.cos(a)*radius,crownY,Math.sin(a)*radius)
      uvs.push(i/radial,t)
      const p=j*(radial+1)+i
      if(j<rings&&i<radial){
        indices.push(p,p+radial+1,p+1,p+1,p+radial+1,p+radial+2)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals=geo.attributes.normal,v=new T.Vector3(),u=new T.Vector3()
  for(let j=0;j<=rings;j++){
    const left=j*(radial+1),right=left+radial
    if(!j||j===rings){
      for(let i=left;i<=right;i++)normals.setXYZ(i,0,j?1:-1,0)
    }else{
      v.fromBufferAttribute(normals,left).add(u.fromBufferAttribute(normals,right)).normalize()
      for(const i of [left,right])normals.setXYZ(i,v.x,v.y,v.z)
    }
  }
  geo.computeBoundingSphere()
  return geo
}

export const broadleafCrown=quality=>crownGeometry('broadleaf',quality)
export const coniferCrown=quality=>crownGeometry('conifer',quality)

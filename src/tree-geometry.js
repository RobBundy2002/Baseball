import * as T from 'three'

// Smooth, wind-ready canopy surfaces. The crown profile is sampled densely
// and gently varied around each ring so distant trees read as foliage rather
// than as repeated low-poly solids.
function crownGeometry(kind='broadleaf'){
  const radial=72,rings=40,positions=[],uvs=[],indices=[]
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
  geo.computeBoundingSphere()
  return geo
}

export const broadleafCrown=()=>crownGeometry('broadleaf')
export const coniferCrown=()=>crownGeometry('conifer')

import * as T from 'three'

// Sliding shade leaves ride under the fixed truss along the two baselines.
// Travel is in metres and stops short of the field-level rail.
const travel={AZ:10.4,FL:9.8,TX:11.2,WA:9.2,WI:8.6}
export function canopyTravel(team){
  return team.historic?0:travel[team.id]||0
}
export function canopyPosition(team,time,cloud){
  const shade=team.id==='AZ'||team.id==='TX'
  const demand=shade?.48+.4*Math.sin(time*.034+team.index):.12
  return T.MathUtils.smoothstep(Math.max(demand,cloud),.18,.83)
}

export function slidingRoof(root,team,panels){
  if(!panels.length)return ()=>{}
  const xyz=[],colors=[],indices=[],color=new T.Color()
  const point=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
  const shift=(p,h)=>[p[0],p[1]+h,p[2]]
  function quad(c,a,b,d,e){
    const n=xyz.length/3
    xyz.push(...a,...b,...d,...e)
    color.set(c)
    for(let i=0;i<4;i++)colors.push(color.r,color.g,color.b)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  // The panel retracted edge and extended edge are supplied by the same
  // bowl function. Shared corners stay aligned around turns in the stands.
  const closed=[],opened=[]
  for(const fraction of [.01,1]){
    for(const [a,b,c,d] of panels){
      const l=point(a,c,fraction),r=point(b,d,fraction)
      for(let j=0;j<6;j++){
        const u=j/6,v=(j+1)/6
        quad(j%2?'#dde4dc':'#bfd1d4',point(a,b,u),point(a,b,v),point(l,r,v),point(l,r,u))
        const p=point(a,b,u),q=point(l,r,u)
        quad('#4e6174',p,q,shift(q,-.27),shift(p,-.27))
      }
      quad(team.primary,l,r,shift(r,-.48),shift(l,-.48))
      quad(team.secondary,shift(l,-.48),shift(r,-.48),shift(r,-.57),shift(l,-.57))
    }
    if(fraction===1)opened.push(...xyz)
    else{closed.push(...xyz);indices.length=xyz.length=colors.length=0}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(closed,3))
  geo.morphAttributes.position=[new T.Float32BufferAttribute(opened,3)]
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const roof=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  roof.name='Retractable grandstand roof'
  root.add(roof)
  return (time,cloud)=>{roof.morphTargetInfluences[0]=canopyPosition(team,time,cloud)}
}

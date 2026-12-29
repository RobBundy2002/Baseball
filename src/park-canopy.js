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
  const xyz=[],colors=[],indices=[],color=new T.Color(),glazing=[]
  const point=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
  const shift=(p,h)=>[p[0],p[1]+h,p[2]]
  function quad(c,a,b,d,e,isGlass=false){
    const mask=isGlass?1:0;glazing.push(mask,mask,mask,mask)
    const n=xyz.length/3
    xyz.push(...a,...b,...d,...e)
    color.set(c)
    for(let i=0;i<4;i++)colors.push(color.r,color.g,color.b)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  // Three rigid leaves stack vertically inside each roof pocket. All
  // translation is along the shared raked rails, so the bays stay joined
  // around the bends and the glass panes never stretch while opening.
  const positions=[]
  for(const fraction of [0,1]){
    for(const [a,b,c,d] of panels)for(let stage=0;stage<3;stage++){
      const origin=stage*fraction/3
      const corner=(start,end,along)=>shift(point(start,end,origin+along),-.17*stage)
      const p=corner(a,c,0),q=corner(b,d,0)
      const l=corner(a,c,1/3),r=corner(b,d,1/3)
      for(let j=0;j<6;j++){
        const u=j/6,v=(j+1)/6
        const near=point(p,q,u),far=point(l,r,u)
        const glass=j===1||j===4
        quad(glass?'#92b8c7':stage%2?'#dee8ec':'#f5f2de',near,point(p,q,v),point(l,r,v),far,glass)
        quad('#435968',near,far,shift(far,-.13),shift(near,-.13))
      }
      quad(stage===2?team.primary:'#4c6171',l,r,shift(r,-.14),shift(l,-.14))
      if(stage===2){
        quad(team.primary,shift(l,-.14),shift(r,-.14),shift(r,-.39),shift(l,-.39))
        quad(team.secondary,shift(l,-.39),shift(r,-.39),shift(r,-.47),shift(l,-.47))
      }
    }
    positions.push(new T.Float32BufferAttribute(xyz,3))
    if(!fraction)glazing.length=indices.length=xyz.length=colors.length=0
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',positions[0])
  geo.morphAttributes.position=[positions[1]]
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const roof=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  geo.setAttribute('glazing',new T.Float32BufferAttribute(glazing,1))
  roof.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float glazing; varying float pane;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pane=glazing;')
    shader.fragmentShader='varying float pane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      float fresnel=pow(1.-abs(dot(eye,normal)),3.);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.54,.71,.82)+vec3(.42,.59,.69)*fresnel,pane);
      #include <opaque_fragment>`)
  }
  roof.name='Retractable grandstand roof'
  root.add(roof)
  return (time,cloud)=>{roof.morphTargetInfluences[0]=canopyPosition(team,time,cloud)}
}

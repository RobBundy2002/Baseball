import * as T from 'three'

// Cross sections run from the trunk to the nose. The same three chassis
// serve the street camera, the flyover and distant roads behind the park.
function chassis(style,paint,close,night,cab){
  const vertices=[],colors=[],indices=[]
  const black='#141c26',glass='#234050',chrome='#a2afb9'
  const tall=style===1,sport=style===2
  function vertex(x,y,z,color){
    vertices.push(x,y,z)
    colors.push(...new T.Color(color).toArray())
    return vertices.length/3-1
  }
  function quad(a,b,c,d){indices.push(a,b,d,b,c,d)}
  function band(profile,material){
    let prev
    for(const [z,w,base,top] of profile){
      const ring=[]
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8
        const curve=u=>Math.sign(u)*Math.abs(u)**.48
        const y=(1+curve(Math.sin(a)))/2
        ring.push(vertex(curve(Math.cos(a))*w*(1-(material===glass?.136:.045)*y),base+(top-base)*y,z,material))
      }
      if(prev)for(let i=0;i<16;i++)quad(prev[i],prev[(i+1)%16],ring[(i+1)%16],ring[i])
      else for(let i=2;i<16;i++)indices.push(ring[0],ring[i],ring[i-1])
      prev=ring
    }
    for(let i=2;i<16;i++)indices.push(prev[0],prev[i-1],prev[i])
  }
  function bar(c,x,y,z,w,h,d,lean=0){
    const q=[]
    for(const k of [-1,1])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      q.push(vertex(x+u*w/2,y+v*h/2,z+k*d/2+lean*v,c))
    quad(...q.slice(0,4).reverse());quad(...q.slice(4))
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(q[i],q[j],q[j+4],q[i+4])}
  }
  const roof=tall?1.69:sport?1.33:1.48,belt=tall?1.04:.93
  const rear=tall?-1.52:sport?-.62:-.91,front=sport?.09:.26
  band([[-2.21,.67,.36,belt-.09],[-2.12,.87,.25,belt],[-1.76,.936,.2,belt+.045],
    [-1.29,.96,.19,belt+.05],[0,.925,.18,belt],[1.36,.953,.19,belt-.034],[1.94,.88,.22,belt-.12],[2.19,.65,.32,belt-.22]],paint)
  band([[-1.79,.761,belt-.097,belt+.05],[rear,.867,belt-.084,roof-.01],[-.36,.864,belt-.09,roof],
    [front,.85,belt-.094,roof-.034],[1.15,.813,belt-.126,belt-.027]],glass)
  band([[rear-.11,.65,roof-.075,roof-.028],[rear+.14,.737,roof-.048,roof+.042],
    [-.27,.742,roof-.027,roof+.058],[front+.056,.66,roof-.069,roof-.02]],paint)
  bar(black,0,.521,2.156,1.02,.193,.104)
  bar(chrome,0,.616,2.19,1.03,.023,.04)
  bar('#ece9dc',0,.56,-2.209,.41,.153,.022)
  for(const side of [-1,1]){
    bar(night?'#fffcec':'#d1e5ed',side*.641,.695,2.134,.34,.113,.07)
    bar('#ef281e',side*.602,.763,-2.178,.44,.148,.061)
    bar(black,side*.918,.269,0,.071,.102,2.18)
    bar(black,side*.793,(roof+belt)/2,-.255,.123,roof-belt,.108,-.023)
    if(close){
      bar(paint,side*.974,belt+.131,.69,.238,.095,.142)
      bar(chrome,side*.904,belt+.012,-.197,.032,.026,2.81)
      for(const d of [-1,1])bar(chrome,side*.926,belt-.131,d*.627-.219,.034,.026,.158)
      if(tall)bar(black,side*.566,roof+.058,-.638,.047,.053,1.48)
    }
    for(const axis of [-1,1]){
      const steps=close?20:10
      let prev
      for(const [dx,r,c] of [[.761,.31,black],[.838,.353,black],[.953,.347,black],[.983,.302,black],[.985,.222,black],[.994,.209,chrome],[.996,.167,'#39424b'],[1,.068,chrome],[1,0,chrome]]){
        const ring=[]
        for(let j=0;j<steps;j++){
          const a=2*Math.PI*j/steps
          ring.push(vertex(side*dx,.358+Math.sin(a)*r,axis*1.378+Math.cos(a)*r,c))
        }
        if(prev)for(let j=0;j<steps;j++){
          const k=(j+1)%steps
          if(side>0)quad(prev[j],ring[j],ring[k],prev[k])
          else quad(prev[k],ring[k],ring[j],prev[j])
        }
        prev=ring
      }
      if(close)for(let j=0;j<6;j++){
        const a=Math.PI*j/3
        bar(chrome,side*.998,.358+.118*Math.sin(a),axis*1.378+.118*Math.cos(a),.013,.068,.068)
      }
    }
  }
  if(cab){
    bar(black,0,roof+.04,-.08,.79,.095,.42)
    bar('#fff6d6',0,roof+.155,-.08,.68,.17,.3)
    for(const side of [-1,1])for(let k=0;k<6;k++)bar(black,.953*side,.75+.07*(k%2),k*.1-.32,.044,.073,.09)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

export function roadCars(root,close=false,night=false,parked=false,cabs=false){
  const obj=new T.Object3D()
  const fleet=['#a63432','#cdd6dc','#1a4564','#596673','#e8e6dc','#28565a'].map((paint,i)=>{
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.17,side:T.DoubleSide})
    if(night)mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.805,.89,diffuseColor.r);')
    }
    const cab=cabs&&i%3===0
    const mesh=new T.InstancedMesh(chassis(i%3,cab?'#ffb210':paint,close,night,cab),mat,24)
    mesh.count=0;mesh.name=['Touring sedan','Crossover','Sport coupe'][i%3]
    mesh.frustumCulled=parked
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  })
  return {
    begin(visible=true){for(const m of fleet){m.visible=visible;m.count=0}},
    put(i,x,y,z,yaw,grade=0,size=1){
      const m=fleet[i%fleet.length]
      obj.position.set(x,y,z)
      obj.rotation.set(0,yaw,grade,'ZYX')
      obj.scale.setScalar(size*(i%3===2?.94:1))
      obj.updateMatrix()
      m.setMatrixAt(m.count++,obj.matrix)
    },
    finish(){for(const m of fleet)m.instanceMatrix.needsUpdate=true}
  }
}

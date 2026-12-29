import * as T from 'three'

// Longitudinal sections run tail to nose along +Z. Fuse the painted
// surfaces into a single indexed mesh for each aircraft type.
export function airframe(display=false){
  const xyz=[],colors=[],indices=[],inks=new Map()
  const white=0xf2f6f9,navy=0x142e52,red=0xc93336,glass=0x143347,
    silver=0x92a6b3,dark=0x111926,alloy=0x526574,gold=0xf9ab40
  function vertex(x,y,z,ink){
    if(!inks.has(ink))inks.set(ink,new T.Color(ink))
    const c=inks.get(ink)
    colors.push(c.r,c.g,c.b)
    xyz.push(x,y,z)
  }
  function strip(rings,n,emit){
    const start=xyz.length/3
    for(let i=0;i<rings.length;i++)for(let j=0;j<n;j++){
      emit(rings[i],j*2*Math.PI/n)
      if(!i)continue
      const a=start+i*n+j,b=start+i*n+(j+1)%n
      indices.push(a-n,b-n,a,b-n,b,a)
    }
  }
  // Each station carries its own radius, height and vertical offset.
  function hull(x,stations,ink,n=28){
    strip(stations,n,([z,w,h,y,c],a)=>vertex(x+w*Math.cos(a),y+h*Math.sin(a),z,c??ink))
  }
  function oval(x,y,z,w,h,d,c,n=10){
    hull(x,Array.from({length:9},(_,i)=>{
      const t=Math.PI*(i/8-.5)
      return [z+d*Math.sin(t),w*Math.cos(t),h*Math.cos(t),y]
    }),c,n)
  }
  // Cambered airfoil, swept leading edge, thin trailing edge. Rotate the
  // cross-section with the span so winglets have real thickness too.
  function foil(side,sections,vertical=false){
    strip(sections,18,([span,y,z,chord,depth,color],a)=>{
      const f=(1+Math.cos(a))/2
      const thickness=depth*Math.sin(a)*(.47+.53*f)
      const offset=thickness+.025*chord*f*(1-f)
      vertex(side*(span+(vertical?offset:0)),y+(vertical?0:offset),z+chord*f,color)
    })
  }
  if(display){
    hull(0,[[-6.4,.58,.54,.03],[-5,.81,.64,.04],[-3,1.1,.76,.07],[-1,1.18,.77,.07],
      [.8,.98,.71,.1],[2,.74,.63,.1],[3.62,.57,.54,.08],[4.85,.43,.405,.015],
      [6.12,.252,.242,-.085],[7.28,.032,.03,-.22],[7.36,0,0,-.227]],white)
    oval(0,.659,2.02,.545,.613,2.068,navy,24)
    oval(0,.75,2.04,.507,.547,1.845,glass,24)
    oval(0,-.573,.25,.42,.193,4.12,navy,20)
  }else{
    hull(0,[[-9.54,.012,.01,.43],[-9.22,.24,.165,.41],[-8.15,.52,.453,.29],
      [-6.53,.794,.733,.14],[-5.67,.9,.868,.064],[-4,.969,.959,0],
      [5.94,.969,.959,0],[6.88,.927,.9,-.037],[7.48,.845,.771,-.094],
      [7.91,.712,.607,-.193],[8.38,.53,.439,-.295],[8.66,.329,.242,-.324],
      [8.79,.167,.108,-.33],[8.83,0,0,-.335]],white)
    oval(0,-.666,.34,.736,.361,6.78,navy,20)
    foil(1,[[0,.37,-9,4.32,.16,navy],[0,.98,-8.94,2.98,.13,navy],[0,2.81,-9.56,1.8,.093,navy],
      [0,2.94,-9.6,1.74,.09,red],[0,3.22,-9.66,1.59,.073,red],[0,3.27,-9.6,1.44,.004,white]],true)
    oval(0,.311,7.76,.749,.215,.485,glass,18)
  }
  for(const side of [-1,1]){
    if(display){
      foil(side,[[.47,0,-3.86,7.69,.27,navy],[1.47,.006,-3.74,5.67,.222,navy],
        [2.54,.062,-3.67,4.52,.164,navy],[3.78,.129,-3.56,3.31,.126,navy],
        [3.85,.135,-3.56,3.24,.123,white],[4.47,.18,-3.5,2.62,.104,white],
        [4.54,.184,-3.5,2.55,.1,navy],[5.66,.26,-3.46,1.53,.078,navy],
        [5.72,.267,-3.46,1.47,.077,red],[6.32,.31,-3.47,.923,.056,red],[6.38,.32,-3.42,.81,.01,red]])
      foil(side,[[.5,-.03,-6.42,3.13,.123,white],[2.45,.06,-6.69,1.93,.068,white],
        [2.53,.07,-6.69,1.87,.06,red],[3.82,.129,-6.89,.83,.023,red]])
      foil(side,[[.72,.21,-6.36,3.82,.117,navy],[1.43,2.35,-6.78,1.94,.078,navy],
        [1.46,2.44,-6.8,1.88,.071,white],[1.54,2.7,-6.83,1.67,.063,red],[1.61,2.9,-6.87,1.47,.021,red]],true)
      hull(.675*side,[[-6.79,.4,.404,.02,alloy],[-6,.526,.53,.01,silver],[-5.94,.536,.54,.01,navy],
        [-3.52,.614,.62,-.13,navy],[-1.12,.556,.527,-.253,white],[1.37,.423,.474,-.26,white],
        [1.55,.405,.438,-.243,silver],[1.57,.356,.38,-.243,dark],[1.4,.001,.001,-.242,dark]],navy,24)
      oval(side*.675,.021,-6.791,.369,.369,.037,dark)
      oval(side*.675,.021,-6.824,.224,.224,.023,gold)
      oval(side*6.34,.312,-2.972,.067,.063,.59,red)
    }else{
      foil(side,[[.35,-.34,-2.93,5.29,.221,silver],[2.1,-.27,-2.87,4.06,.167,white],
        [3.55,-.15,-2.95,3.231,.135,white],[7.92,.25,-4.31,1.11,.064,silver],
        [8.56,.38,-4.58,.82,.058,navy],[8.79,.57,-4.71,.69,.048,red],[9.02,1.29,-5,.39,.009,red]])
      foil(side,[[.16,.438,-9.08,2.64,.103,silver],[3.84,.92,-9.62,.912,.032,white],[4,.957,-9.69,.71,.006,red]])
      const x=side*3.14
      oval(x,-.45,.3,.116,.39,1.39,alloy)
      hull(x,[[-.921,.3,.304,-.939,alloy],[-.44,.433,.442,-.939,alloy],[-.38,.51,.507,-.939,navy],
        [.98,.607,.602,-.939,navy],[1.46,.554,.557,-.939,navy],[1.55,.529,.535,-.939,silver],
        [1.57,.459,.45,-.939,white],[1.51,.411,.405,-.939,dark],[1.34,.001,.001,-.939,dark]],navy,20)
      oval(x,-.938,1.383,.099,.099,.138,silver)
      for(let i=0;i<25;i++)oval(side*.941,.233,-5.08+i*.45,.045,.099,.071,glass,6)
      oval(side*.92,-.25,0,.042,.067,6.34,red)
      oval(side*.64,.302,7.44,.119,.148,.34,glass)
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:.41,
    metalness:.17,side:T.DoubleSide,fog:!display,emissive:0x242931,emissiveIntensity:.37}))
  m.name=display?'Display jet':'Regional airliner'
  return m
}

import * as T from 'three'
import {trimBatch} from './athlete-gear.js'

const {sin,cos,PI,sqrt}=Math
const tau=2*PI
const dark='#101820'
const tint=(c,k)=>new T.Color(c).multiplyScalar(k)

// Dimensions in metres relative to the centre of the sweatband. Each level
// uses the same profile for the shell, embroidered mark and panel seams.
function crown(a,t,helmet){
  const f=cos(a),s=sin(a),rear=Math.max(0,-f)
  const roll=Math.max(0,(t-.26)/.74)
  const r=sqrt(Math.max(0,1-roll**(helmet?2:2.44)))
  const taper=1-.035*t
  const ear=helmet?1-T.MathUtils.smoothstep(Math.abs(f-.034),.13,.58):0
  const extension=helmet?.035*rear+.097*ear:.008*rear
  const y=(helmet?.124:.118)*t-extension*(1-t)**3
  const w=(helmet?.102:.096)*r*taper+.004*ear*(1-t)
  const z=(helmet?.115:.109)*r*f-.004*t
  return [s*w,y,z]
}

// The two corners ease into the band. Carry the same arch all the way
// around the edge to close the bill, even at a low camera angle.
export function billPoint(u,v,helmet=false){
  const span=helmet?.083:.081
  const x=span*u*(1-.145*v**4)
  const inner=(helmet?.110:.104)*sqrt(1-(x/(helmet?.102:.095))**2)
  const outer=(helmet?.171:.178)-.033*u*u-.029*u**8
  return [x,.009-.004*u*u-(.007+.013*u*u)*v,inner+(outer-inner)*v]
}

function grid(cols,rows,point,reverse=false){
  const p=[],uv=[],idx=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows
    p.push(...point(u,v));uv.push(u,v)
    const n=j*(cols+1)+i
    if(i&&j){
      const a=n-cols-2,b=a+1,d=n-1
      if(reverse)idx.push(a,d,b,b,d,n)
      else idx.push(a,b,d,b,n,d)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  return geo
}

export function headwear({cap,trim=cap,helmet=false,catcher=false,detail=true}){
  const {add,cord,finish}=trimBatch(null,(_,g)=>g)
  const segments=detail?48:16
  const thread=new T.Color(cap).lerp(new T.Color('#9da7b0'),.064)
  const edge=(u,t)=>crown(tau*u,t,helmet)
  add(grid(segments,detail?15:6,edge),cap)
  // Rolled under-edge and a dark sweatband. No flat disk across the ears.
  add(grid(segments,1,(u,v)=>{
    const [x,y,z]=edge(u,0)
    return [x*(1-.096*v),y-.002*v,z*(1-.096*v)]
  },true),tint(cap,.46))
  add(grid(segments,1,(u,v)=>{
    const [x,y,z]=edge(u,0)
    return [x*.904,y-.002+.023*v,z*.904]
  },true),dark)
  if(!catcher){
    const top=helmet?cap:trim,cols=detail?32:10
    const bill=(u,v,q)=>{const p=billPoint(2*u-1,v,helmet);p[1]+=.0025*q;return p}
    add(grid(cols,detail?7:3,(u,v)=>bill(u,v,1),true),top)
    add(grid(cols,detail?7:3,(u,v)=>bill(u,v,-1)),dark)
    add(grid(cols,1,(u,v)=>bill(u,1,2*v-1)),tint(top,.82))
    for(const s of [0,1])add(grid(detail?7:3,1,(u,v)=>bill(s,u,2*v-1),s===1),top)
    if(detail&&!helmet)for(const v of [.72,.81,.9]){
      cord(new T.Color(trim).lerp(new T.Color('#e8ded3'),.22),.00039,
        ...Array.from({length:19},(_,j)=>bill(j/18,v,1.07)))
    }
  }
  if(!helmet){
    add(new T.SphereGeometry(.008,12,6).scale(1,.51,1).translate(0,.118,-.004),trim)
    if(detail)for(let i=0;i<6;i++){
      const a=i*PI/3
      cord(thread,.00086,...Array.from({length:15},(_,k)=>crown(a,Math.sin(k*PI/28),false)))
      const b=a+PI/6,p=crown(b,.618,false)
      add(new T.TorusGeometry(.00335,.00094,5,12).rotateX(-.54).rotateY(b).translate(...p),thread)
      add(new T.SphereGeometry(.0031,9,5).translate(...p),dark)
    }
  }else for(const s of [-1,1]){
    // Integrated ear guard with a recessed port and moulded channels.
    // Cushion follows the curved ear flap instead of extending below it.
    if(detail){
      add(grid(12,6,(u,v)=>{
        const [x,y,z]=crown(s*(Math.PI*.5+(u-.5)*.89),v*.285,true)
        return [x*.932,y+.002,z*.955]
      },s>0),tint(dark,1.55))
      cord(tint(dark,1.43),.0029,...Array.from({length:17},(_,i)=>{
        const [x,y,z]=crown(s*(1.08+.058*i),.005,true)
        return [x*.955,y,z*.96]
      }))
    }
    const port=[s*.106,-.044,.003]
    add(new T.CylinderGeometry(.014,.014,.003,18).rotateZ(PI/2).translate(...port),dark)
    if(detail){
      add(new T.TorusGeometry(.015,.0022,6,28).rotateY(PI/2).translate(...port),tint(cap,.58))
      cord(tint(cap,.8),.0022,...Array.from({length:14},(_,k)=>crown(s*(.86+k*.123),.03,true)))
      for(const f of [-1,1]){
        // Follow the curved shell instead of laying a planar vent over it.
        add(grid(10,2,(u,v)=>{
          const a=s*(PI/2+f*.49+(u-.5)*.43)
          const t=.8+(v-.5)*.047*sqrt(1-(2*u-1)**2)
          const [x,y,z]=crown(a,t,true)
          return [x*1.009,y+.00073,z*1.009]
        },s<0),dark)
      }
      cord(cap,.0032,...Array.from({length:16},(_,k)=>{
        const a=.75+k*.123
        const t=.62+.29*sin(k*PI/15)
        return crown(a*s,t,true)
      }))
    }
  }
  return finish()
}

export function crestPatch(helmet=false){
  return grid(14,10,(u,v)=>{
    const t=.155+.555*v
    const [x,y,z]=crown((u-.5)*.78,t,helmet)
    return [x*1.012,y+.0009,z+.00165]
  })
}

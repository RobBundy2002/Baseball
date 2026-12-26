import * as T from 'three'
const {cos,sin,PI,sqrt}=Math
const {smoothstep}=T.MathUtils

// Each lock follows a curved centerline. Taper the tips and vary the
// pigmentation along and between locks, all in one draw per moving joint.
function locks(parent,mesh,hair,n,steps,curve){
  const p=[],rgb=[],index=[]
  const tint=new T.Color(hair)
  const sides=5
  for(let i=0;i<n;i++){
    const phase=2.399963*i
    const brightness=.73+.25*sin(phase)+.18*cos(i*1.15)
    for(let j=0;j<=steps;j++){
      const f=j/steps
      const [x,y,z,width]=curve(i,phase,f)
      for(let k=0;k<sides;k++){
        const angle=2*PI*k/sides
        const tone=brightness*(1+.22*cos(2*angle+2*f+phase)+.19*sin(PI*f))
        const a=p.length/3,b=a+(k===sides-1?1-sides:1)
        p.push(x+width*cos(angle),y,z+width*sin(angle))
        rgb.push(tint.r*tone,tint.g*tone,tint.b*tone)
        if(j)index.push(a-sides,b-sides,a,b-sides,b,a)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const strands=mesh(parent,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.56}))
  strands.name='Hair locks'
}

export function croppedHair(parent,mesh,hair,curly,seed){
  const count=curly?142:96
  locks(parent,mesh,hair,count,curly?18:7,(i,a,t)=>{
    const angle=(i/(count-1)-.5)*3.72
    const side=Math.abs(angle)/1.86
    const fullness=.5+.5*sin(a+seed%31)
    const h=(curly?.138:.107)*(.76+.32*fullness)*(1-.75*side**3)
    const bend=curly?(.005+fullness*.003):.001
    const wave=a+t*(curly?13:2)
    const radius=(curly?.0085:.005)*(.68+.54*fullness)*(1-.95*smoothstep(t,.62,1))
    return [sin(angle)*(.099+.006*fullness-.014*t*t)+bend*sin(wave),.047-h*t,
      -.006-cos(angle)*(.125+.013*fullness-.053*t*t)+bend*cos(wave),radius]
  })
}

export function tiedHair(parent,mesh,hair,length,braid){
  const count=braid?45:74
  locks(parent,mesh,hair,count,braid?41:21,(i,a,t)=>{
    const fraction=sqrt((i+.5)/count)
    const size=1-.9*smoothstep(t,.61,1)
    const phase=i%3*2*PI/3+t*22
    const radius=fraction*size*(braid?.018:.032+.012*sin(4*t))
    const bend=braid?.014*size:.006*sin(a+7*t)
    const x=cos(a)*radius+bend*sin(phase)
    const z=-.089*(1-Math.exp(-7*t))+sin(a)*radius+bend*cos(phase)+.038*t**3
    return [x,.014-length*t*(braid?.318:.328+.038*sin(a)),z,
      (braid?.007:.0064)*(.8+.22*cos(a))*size]
  })
}

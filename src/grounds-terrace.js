import {lawnPoint} from './rotunda.js'
import {chapelPoint} from './chapel.js'
import {rearRail} from './video-wall.js'

// Stitch the two courtyards to the actual last row. Each cross-section runs
// from the rail to a matching point on the campus, including both side returns.
export function groundsTerrace(team,cf,{panel,beam,put,along,night}){
  const lawn=x=>lawnPoint(x,11.295,47.58)
  const chapel=x=>chapelPoint(cf,x,8.82,18.97)
  const back=[
    lawnPoint(-29,11.19,42),lawn(-24.5),lawn(-15),lawn(-5),lawn(5),lawn(15),lawn(24.5),
    [1,13.3,-159],[13,12.25,-156],[22,12.2,-148],
    chapel(-14.1),chapel(-3),chapel(8.5),chapel(20.1),chapelPoint(cf,22,8.6,15)
  ]
  const lift=([x,y,z],h)=>[x,y+h,z]
  const ground=([x,,z])=>[x,-.3,z]
  const spans=back.map((end,j)=>{
    const start=lift(rearRail(team,j+4),-.18)
    const length=Math.hypot(end[0]-start[0],end[2]-start[2])
    return [start,along(start,end,Math.min(2.8/length,.56)),end]
  })
  // Grade both sides back down into the wooded hillside behind the park.
  for(const side of [-1,1]){
    const start=side<0?back[0]:back.at(-1)
    const inner=side<0?back[1]:back.at(-2)
    const rear=side<0?lawnPoint(-24,11.2,5):chapelPoint(cf,20,8.8,-10)
    const toe=p=>[p[0]+side*15,-.1,p[2]-9]
    panel('#4b6d38',inner,start,toe(start),inner)
    panel('#436238',inner,rear,toe(rear),toe(start))
    for(let k=0;k<11;k++){
      const p=along(inner,rear,k/10)
      put('leaf',k%2?'#3d5c2f':'#304f32',p[0]+side*2.6,p[1]-.4,p[2],7,6+Math.sin(k)*2,7,k)
    }
  }
  const stone='#c7b396',brick='#904837'
  for(let j=0;j<spans.length-1;j++){
    const [a,b,c]=spans[j],[d,e,f]=spans[j+1]
    const chapelSide=j>=10
    panel(stone,a,d,e,b)
    // Split the sloping surface at the path edges. Overlaying a separate
    // quad would let the grass cut through on the diagonal of a bend.
    if(j===2||j===4||j===11){
      const center=j===2?.47:j===4?.53:3/11.5
      const half=chapelSide?.21:.075
      const l=along(b,e,center-half),r=along(b,e,center+half)
      const L=along(c,f,center-half),R=along(c,f,center+half)
      const fill=chapelSide?'#b6a48d':'#56763c'
      panel(fill,b,l,L,c)
      panel(chapelSide?'#d2c3aa':brick,l,r,R,L)
      panel(fill,r,e,f,R)
      beam(stone,l,L,.12)
      beam(stone,r,R,.12)
    }else panel(chapelSide?'#b6a48d':'#56763c',b,e,f,c)
    beam('#e1d0ac',a,d,.24)
    beam(chapelSide?'#947662':brick,b,e,.18)
    panel('#714431',c,f,ground(f),ground(c))
    if(j===0||j===spans.length-2){
      const [l,m,n]=j===0?[a,b,c]:[d,e,f]
      const side=j===0?-1:1
      const bank=([x,,z])=>[x+side*15,-.1,z-9]
      for(const [p,q] of [[l,m],[m,n]]){
        panel(brick,p,q,ground(q),ground(p))
        panel('#466537',p,q,bank(q),bank(p))
        beam(stone,p,q,.22)
      }
    }
    if(j===0||j===13){
      const side=j===0?-1:1
      const [m,n]=side<0?[b,c]:[e,f]
      for(let i=0;i<=9;i++){
        const p=along(m,n,i/9)
        put('leaf',i%2?'#31512e':'#3d6335',p[0]+side*1.6,p[1]-.52,p[2]-1,4.7,3.7,5,i)
      }
    }
    if(j===3||j===11)continue
    for(let k=0;k<9;k++){
      const t=.1+.1*k
      if((j===2||j===4)&&Math.abs(t-.48)<.21)continue
      const p=along(along(b,e,t),along(c,f,t),.18)
      put('leaf',k%3?'#34572e':'#47663a',...lift(p,.29),1.52,.97+.1*Math.sin(k+j),1.38,k)
    }
    if(j%2===0&&j!==10){
      put('box',brick,...lift(b,.45),.58,.94,.58)
      put('box',stone,...lift(b,.98),.73,.15,.73)
      put('round','#273136',...lift(b,1.24),.17,.46,.17)
      put('lit',night?'#ffe3a3':'#fff2cf',...lift(b,1.62),.37,.51,.37)
      put('spire','#253137',...lift(b,1.99),.62,.29,.62)
    }
  }
}

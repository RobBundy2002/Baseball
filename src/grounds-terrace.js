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
    [.5,13.35,-154],[10.5,13.35,-154],[20.5,13.35,-154],
    chapel(-14.1),chapel(-3),chapel(8.5),chapel(20.1),chapelPoint(cf,22,8.6,15)
  ]
  // Carry the lawn around the end of the Range to the chapel forecourt.
  const ridge=[lawnPoint(24.5,12.12,24),[.5,14.74,-184],[10.5,14.74,-184],
    [20.5,14.74,-184],chapelPoint(cf,-14.1,8.82,-10)]
  for(let i=0;i<4;i++){
    const a=back[i+6],b=back[i+7],c=ridge[i],d=ridge[i+1]
    const strip=(s,t,color)=>panel(color,along(a,c,s),along(b,d,s),along(b,d,t),along(a,c,t))
    strip(0,.11,'#56763c')
    strip(.11,.16,'#a65c45')
    strip(.16,1,'#50743b')
    // Follow the grade from one terrace to the next, returning both
    // ends of the serpentine wall into existing buildings.
    const place=(u,t)=>along(along(a,c,t),along(b,d,t),u)
    const up=([x,y,z],h)=>[x,y+h,z]
    const cream='#f7ecd6',iron='#18242a'
    const point=u=>place(u,.34+.031*Math.sin((u+i)*Math.PI*2))
    for(let k=0;k<20;k++){
      if(i===1&&k>=16||i===2&&k<4)continue
      const l=point(k/20),r=point((k+1)/20)
      for(let j=0;j<5;j++)beam(j%2?'#903d2e':'#9f4939',up(l,.1+j*.414),up(r,.1+j*.414),.43)
      beam(cream,up(l,2.06),up(r,2.06),.23)
      const bush=place((k+.5)/20,.237+.022*Math.sin(k*Math.PI/10))
      put('leaf',k%3?'#294a28':'#416238',...up(bush,.48),1.14,1.21,1.32,k)
      if((i===1||i===2)&&k>=5&&k<=14)continue
      for(let j=0;j<2;j++)put('leaf',['#ce685e','#ffd0ad','#fff1cd'][(i+k+j)%3],
        bush[0]+.22*j,bush[1]+.43+.13*j,bush[2]+.65,.57,.46,.59,k)
    }
    const lamp=(at,h)=>{
      put('box','#924431',...up(at,h/2-.08),.91,h+.16,.91)
      put('box',cream,...up(at,h),1.12,.23,1.12)
      put('round',iron,...up(at,h+.37),.22,.56,.22)
      put('lit',night?'#ffcc7a':'#fff3c5',...up(at,h+.85),.53,.71,.53)
      put('spire',iron,...up(at,h+1.38),.84,.44,.84)
    }
    if(i!==2)lamp(point(0),2.56)
    if(i===3)lamp(point(1),2.56)
    const base=place(i===1?.32:i===2?.68:.54,.43)
    const at=(x,y,z)=>[base[0]+x,base[1]+y,base[2]+z]
    beam('#513421',base,at(0,3.1,0),.29)
    for(let k=0;k<13;k++){
      const x=Math.sin(k*2.4)*2.1,z=Math.cos(k*2.4)*1.93,h=3.49+k*.207
      beam('#624232',at(0,1.68,0),at(x,h,z),.16)
      put('leaf',k%2?'#617d39':'#759049',...at(x,h,z),2.93,1.6,2.71,k)
      for(let j=0;j<6;j++)put('leaf',j%2?'#ffdcd9':'#fff2d9',...at(x+.88*Math.sin(j*2),h+.58,z+.89*Math.cos(j*2)),1.09,.62,1.04,k)
    }
    if(i===1||i===2){
      const left=i===1,sgn=left?-1:1
      lamp(point(left?.8:.2),3.42)
      const bench=place(left?.44:.56,.192)
      for(const sign of [-1,1])put('box',iron,bench[0]+sign*.84,bench[1]+.24,bench[2],.14,.53,.57)
      for(let j=0;j<4;j++)put('box','#78452a',bench[0],bench[1]+.5+j*.15,bench[2]-(j?.28:0),2.24,.13,j?.084:.61)
      const path=(x,t)=>up(place((left?1:0)+sgn*x,t),.04)
      panel('#a65c45',path(0,.159),path(.156,.159),path(.156,.75),path(0,.75))
      for(let j=0;j<10;j++){
        const p=path(.016*j+.008,.34),h=2.44+.6*Math.cos(j*.17)
        beam(iron,p,up(p,h),.076)
        put('spire',iron,...up(p,h+.11),.167,.27,.167)
      }
      for(const h of [.19,1.98,2.33])beam(iron,up(path(0,.34),h),up(path(.16,.34),h),.097)
      // White pergola just behind the wrought-iron gates.
      for(const t of [.42,.59]){
        const foot=path(.236,t)
        put('box',cream,...up(foot,2.38),.31,4.86,.31)
        for(const h of [.33,4.58])put('box',cream,...up(foot,h),.49,.29,.49)
      }
      beam(cream,up(path(.236,.399),4.84),up(path(.236,.61),4.84),.31)
      for(let j=0;j<=11;j++){
        const t=.394+j*.02
        beam(cream,up(path(0,t),5.03),up(path(.313,t),5.03),.171)
        if(j%3)put('leaf','#406031',...up(path(.256,t),5.18),1.31,.62,1.41,j)
      }
    }
    panel('#47623a',c,d,[d[0],0,d[2]-20],[c[0],0,c[2]-20])
    for(const j of [0,1,2]){
      const [x,y,z]=along(along(a,b,(j+.5)/3),along(c,d,(j+.5)/3),.67+.1*Math.cos(j+i))
      put('round','#543c2c',x,y+1.35,z,.35,3.3,.35)
      for(let k=0;k<4;k++)put('leaf',['#34542f','#507839','#406437','#537739'][k],
        x+Math.cos(k*2)*1.12,y+3.9+(k%2)*.81,z+Math.sin(k*2)*1.08,3.9,4.6,3.7,k+i)
    }
  }
  // Keep a wooded bank behind both buildings, including the high tour angle.
  for(const s of [-1,1]){
    const edge=s<0?lawnPoint(-24,11.6,10):chapelPoint(cf,20,8.6,-10)
    const mid=s<0?ridge[0]:ridge.at(-1)
    const far=([x,,z])=>[x,4,z-93]
    const outer=[edge[0]+s*78,2,edge[2]+26]
    panel('#385b32',mid,edge,far(edge),far(mid))
    panel('#3c5f35',edge,outer,far(outer),far(edge))
  }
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
      const fill='#56763c'
      panel(fill,b,l,L,c)
      panel(chapelSide?'#d2c3aa':brick,l,r,R,L)
      panel(fill,r,e,f,R)
      beam(stone,l,L,.12)
      beam(stone,r,R,.12)
    }else panel('#56763c',b,e,f,c)
    beam('#e1d0ac',a,d,.24)
    beam(brick,b,e,.18)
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

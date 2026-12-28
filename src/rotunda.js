// Virginia's left-center landmark, facing home plate across the terraces.
// The portico, clock and dome reference UVA's Historic Structure Report,
// figures 172–173. All geometry is original and shares the park batches.
// Scale about home plate to preserve the dome's angular size and bearing.
// The extra setback opens a strip of ground between the steps and the seats.
export const campusScale=1.23
const foundation=.36
const yaw=.27,s=Math.sin(yaw),c=Math.cos(yaw)
export const lawnPoint=(x,y,z)=>[
  -43+c*x+s*z,y+foundation,-166-s*x+c*z
].map(n=>n*campusScale)
export const rotundaCenter=lawnPoint(0,25,0)
export function rotunda({beam,put:instance,night}){
  const local=lawnPoint
  const put=(shape,color,x,y,z,w,h,d,angle=0,rx=0,rz=0)=>
    instance(shape,color,x,y,z,w*campusScale,h*campusScale,d*campusScale,angle,rx,rz)
  const box=(...args)=>put('box',...args)
  const ivory='#fffdf3',stone='#d4c9b8',brick='#963927',shade='#69271c'
  const glass=night?'#ffcf80':'#2e4050'
  const block=(color,x,y,z,w,h,d,rot=0)=>box(color,...local(x,y,z),w,h,d,yaw+rot)
  const rod=(color,a,b,r)=>beam(color,local(...a),local(...b),r*campusScale)
  const disc=(color,y,d,h)=>put('drum',color,...local(0,y,0),d,h,d)
  const column=(x,y,z,d,h)=>put('round',ivory,...local(x,y,z),d,h,d)
  const lit=(x,y,z,w,h,a=0)=>put('lit',glass,...local(x,y,z),w,h,.09,yaw+a)
  // Raised terrace with the low ranges returning on each side.
  block(brick,0,6.04,4.5,53,12.08,42)
  block('#416438',0,12.11,17,52,.1,18)
  for(const side of [-1,1]){
    const x=side*18.7
    block(brick,x,14.72,4,13.1,6.7,8)
    block(ivory,x,18.11,4,13.47,.48,8.7)
    block(stone,x,18.69,7.9,13.44,.17,.34)
    for(let j=-12;j<=12;j++)column(x+j*.53,18.44,7.9,.21,.52)
    for(let j=-2;j<=2;j++){
      const dx=x+j*2.4
      block(stone,dx,15.48,8,1.94,3.86,.32)
      lit(dx,15.48,8.2,1.55,3.51)
      block(ivory,dx,15.51,8.28,.091,3.51,.09)
    }
  }
  disc(brick,20.8,26.4,16.8)
  for(const [y,d,h] of [[17.7,26.9,.48],[27.72,26.8,.41],[28.61,27.13,.42],[29.18,27.65,.62],[29.68,26.1,.55]]){
    disc(ivory,y,d,h)
  }
  // Window frames follow the cylinder. Leave space for the central doors.
  for(let i=2;i<=16;i++){
    const a=i*Math.PI/9,dx=Math.sin(a),dz=Math.cos(a)
    const trim=(r,y,w,h)=>block(ivory,dx*r,y,dz*r,w,h,.14,a)
    trim(13.21,22.66,2.68,5.43)
    lit(dx*13.32,22.66,dz*13.32,2.15,4.93,a)
    trim(13.42,22.66,.105,5.04)
    for(const y of [21.48,22.66,23.84])trim(13.42,y,2.15,.102)
    trim(13.31,25.48,2.92,.27)
  }
  // Shallow copper-clad dome with its radial seams and skylight.
  put('cupola',ivory,...local(0,29.88,0),25.94,16.34,25.94)
  const point=(a,t)=>[13.01*Math.cos(t)*Math.sin(a),29.88+8.19*Math.sin(t),13.01*Math.cos(t)*Math.cos(a)]
  for(let i=-7;i<=7;i++){
    const a=i*Math.PI/14
    for(let j=0;j<9;j++)rod(stone,point(a,j*.16),point(a,(j+1)*.16),.067)
  }
  disc(stone,38.06,3.42,.29)
  disc(ivory,38.28,3.12,.22)
  // Broad steps, six columns, cornice and clock on the Lawn side.
  block(brick,0,14.79,14.01,19.7,5.4,7.97)
  block(ivory,0,17.75,14.01,19.72,.52,8)
  const steps=18,run=.425,rise=.325
  for(let i=0;i<steps;i++){
    const y=18.01-(i+1)*rise,z=18.01+(i+.5)*run
    block(stone,0,y-.18,z,17,.36,run+.025)
    block(ivory,0,y-.034,z+run*.48,17.07,.068,.088)
    for(const side of [-1,1])block(brick,side*8.96,(y+12.6)/2,z,.92,y-11.96,run+.016)
  }
  for(const side of [-1,1]){
    const x=side*8.96
    rod(ivory,[x,18.48,17.89],[x,12.53,25.67],.99)
    block(brick,x,12.52,25.72,1.21,1.03,1.29)
    block(ivory,x,13.07,25.72,1.42,.16,1.46)
    block(ivory,x,18.79,17.47,1.25,.19,1.31)
  }
  block(shade,0,22.74,11.5,17.32,9.34,3.4)
  for(const x of [-6.37,0,6.37]){
    block(ivory,x,20.86,13.34,2.78,6.15,.29)
    block('#33251f',x,20.72,13.54,2.22,5.38,.21)
    block(ivory,x,25.84,13.37,2.32,1.71,.15)
    lit(x,25.84,13.5,2.03,1.39)
    block(ivory,x,25.84,13.6,.098,1.48,.09)
    block(ivory,x,25.84,13.6,2.16,.098,.09)
    block(brick,x,20.64,13.71,.09,5.27,.11)
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*3.34
    column(x,22.93,16.31,1.02,9.87)
    for(const [y,d,h] of [[18.26,1.53,.39],[18.6,1.24,.28],[27,1.29,.42],[27.38,1.56,.33]])column(x,y,16.31,d,h)
    block(ivory,x,27.66,16.32,1.72,.29,1.72)
  }
  block(ivory,0,28.53,13.9,19.3,1.74,6.96)
  block(stone,0,28.28,17.41,19.29,.18,.18)
  block(ivory,0,29.42,14.08,19.72,.41,7.43)
  put('pediment',ivory,...local(0,29.55,17.48),19.67,3.81,6.92,yaw)
  for(const side of [-1,1])rod(stone,[0,33.38,17.62],[side*9.94,29.55,17.62],.32)
  const face=(col,r,z)=>put('drum',col,...local(0,31.02,z),r*2,.19,r*2,yaw,Math.PI/2)
  face(stone,1.4,17.73);face('#132739',1.21,17.86)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    block(ivory,Math.sin(a)*.98,31.02+Math.cos(a)*.98,18,.13,.13,.11)
  }
  rod(ivory,[0,31.02,18],[-.64,31.37,18],.15)
  rod(ivory,[0,31.02,18],[.39,31.78,18],.15)

  // Compress the Lawn into three terraces. Leave the central axis open
  // from the edge of the upper deck to the bottom step of the portico.
  const green=['#598241','#527b3d','#4b733b'],walk='#ab6250',slate='#4e5354'
  for(let j=0;j<3;j++){
    const level=12.1-j*.42,z=29.6+7.2*j
    block('#5d4938',0,level/2,z,49,level,7.22)
    block(green[j],0,level,z,49,.09,7.21)
    for(let k=-3;k<=3;k+=2)block(['#537b38','#4f773a','#497037'][j],k*2.32,level+.047,z,2.32,.009,7.18)
    block(walk,0,level+.06,z-3.05,28,.075,1.11)
    for(const side of [-1,1]){
      block(walk,side*10.3,level+.06,z,1.49,.084,7.21)
      block(stone,side*11.12,level+.09,z,.14,.125,7.2)
      if(j<2)for(let k=0;k<3;k++)
        block(stone,side*10.3,level+.08-.14*k,z+3.55+.24*k,1.68,.15,.25)
    }
  }
  // Field-facing interpretation of the 1910 Ezekiel memorial.
  const bronze='#34453e',patina='#536b59',shadow='#273834'
  const cast=(shape,color,x,y,z,w,h,d,angle=0,rx=0,rz=0)=>
    put(shape,color,...local(x,12.16+y,28.75+z),w,h,d,yaw+angle,rx,rz)
  for(const [y,r,h,color] of [[.014,4.15,.09,walk],[.099,3.44,.099,stone],[.22,2.89,.16,'#918674'],
    [.36,2.59,.14,stone],[.51,2.35,.16,'#aa9d88'],[.62,2.45,.08,ivory],
    [.713,2.14,.12,shadow],[2.24,1.15,.15,bronze],[2.35,.91,.1,patina]])
    cast('drum',color,0,y,0,r,h,r)
  cast('bell',bronze,0,.76,0,2,1.46,2)
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,x=Math.sin(a),z=Math.cos(a)
    cast('coat',patina,x*.78,.83,z*.78,.53,.88,.39,a)
    cast('globe',patina,x*.75,1.794,z*.75,.202,.26,.217)
    for(const s of [-1,1])cast('globe',bronze,x*.77+s*z*.178,1.47,z*.77-s*x*.178,.105,.51,.131,a,.27,s*.37)
  }
  const oval=(x,y,z,w,h,d,rx=0,rz=0,col=bronze)=>cast('globe',col,x,y,z,w,h,d,0,rx,rz)
  for(const s of [-1,1]){
    cast('globe',shadow,.161*s,2.466,.07,.21,.16,.43,-s*.21)
    oval(.16*s,2.86,0,.188,.89,.232,0,.051*s)
    oval(s*.336,3.958,0,.23,.59,.261,-.18,s*.23)
    oval(s*.36,3.617,.237,.184,.503,.198,-1.13,-.37*s,patina)
  }
  cast('coat',bronze,0,3.04,-.05,.795,1.21,.524)
  oval(0,3.48,-.224,.654,1.52,.239,.11,0,shadow)
  oval(0,4.13,.13,.184,.31,.096,0,0,patina)
  cast('round',bronze,0,4.27,0,.21,.26,.21)
  oval(0,4.506,.029,.339,.465,.369,0,0,patina)
  oval(-.036,4.607,-.056,.389,.362,.374)
  oval(-.066,4.452,-.175,.306,.378,.229)
  oval(.052,4.515,.2,.073,.11,.09,0,0,patina)
  oval(-.157,3.58,.419,.238,.177,.158)
  oval(.25,3.568,.434,.193,.191,.157)
  cast('round','#85927a',.087,3.64,.466,.091,.674,.091,0,0,1.3)
  for(const side of [-1,1]){
    // Shaded student rooms, a covered walk and tall pavilion porches.
    // Local +z faces the green on both sides.
    const rot=-side*Math.PI/2
    const row=(color,u,y,v,w,h,d)=>block(color,side*(16-v),y,u,w,h,d,rot)
    const post=(u,y,v,r,h)=>column(side*(16-v),y,u,r,h)
    const pane=(u,y,v,w,h)=>lit(side*(16-v),y,u,w,h,rot)
    row(brick,29,6.01,-4.5,37,12,8)
    row('#813629',29,13.72,-3.9,37,4.22,6.4)
    row(ivory,29,15.89,.16,37,.29,2.84)
    row(slate,29,16.16,-2.92,37.4,.24,9.42)
    row(stone,29,12.11,.3,37,.22,2.83)
    for(let j=0;j<20;j++){
      const u=11.1+j*1.88
      post(u,13.95,1.38,.22,3.58)
      row(ivory,u,15.63,1.38,.4,.24,.39)
      row(stone,u,12.29,1.38,.4,.18,.39)
      if(j===19)continue
      row(ivory,u+.94,13.62,-.65,.97,2.94,.19)
      if(j%2)pane(u+.94,13.9,-.52,.78,2.03)
      else row('#332622',u+.94,13.54,-.51,.82,2.68,.13)
    }
    for(const [i,station] of [18.2,34.7].entries()){
      const u=station+side*.63
      const width=i?8.3:9.3,top=i?20.25:21.38
      const facade=i?'#9a4834':'#943c2e'
      row(facade,u,(top+11.77)/2,-3.84,width,top-11.77,9.5)
      row(stone,u,12.33,.73,width+.44,.44,3.65)
      row(ivory,u,top,.5,width+.54,.53,4.19)
      row(slate,u,top+.4,-2.98,width+.75,.31,11.52)
      for(const k of [-1,0,1]){
        const at=u+k*width*.297
        for(const level of [14.16,top-2.07]){
          row(ivory,at,level,.99,1.27,2.89,.14)
          pane(at,level,1.11,1,2.58)
          row(ivory,at,level,1.18,.067,2.58,.08)
          row(ivory,at,level,1.18,1,.09,.08)
          for(const flank of [-1,1])row('#243e36',at+.82*flank,level,.99,.31,2.68,.11)
        }
      }
      for(let k=0;k<4;k++){
        const at=u+(k-1.5)*width*.278
        post(at,(top+12.4)/2,2.13,.49,top-12.4)
        for(const h of [12.6,top-.54])row(ivory,at,h,2.13,.75,.34,.77)
      }
      // Continue the sash windows around the otherwise blank end wall.
      const end=u+width/2
      for(const j of [-1,0,1]){
        const x=side*(19.78+j*2.54)
        for(const h of [14.33,top-2.02]){
          block(ivory,x,h,end+.09,1.36,2.59,.17)
          lit(x,h,end+.21,1.1,2.35)
          block(stone,x,h,end+.29,.069,2.4,.078)
          block(stone,x,h,end+.29,1.14,.088,.078)
        }
      }
      block(stone,side*19.84,top-.22,end+.11,9.6,.33,.25)
      if((side>0)===!!i){
        put('pediment',ivory,...local(side*13.27,top+.53,u),width+.67,1.77,11.35,yaw+rot)
        put('pediment',facade,...local(side*13.2,top+.72,u),width-.88,1.23,.14,yaw+rot)
      }else{
        for(let k=-10;k<=10;k++)post(u+k*width/21,top+.9,2.37,.13,.78)
        row(ivory,u,top+1.31,2.37,width+.39,.19,.39)
        row(ivory,u,16.21,1.8,width,.25,1.57)
      }
    }
    // South-facing ends of the Range. Keep the masonry trim visible from the field.
    const x=side*20.55
    block(ivory,x,15.29,47.59,7.96,.22,.33)
    block(stone,x,11.98,47.58,8.05,.34,.38)
    for(const offset of [-2.42,0,2.42]){
      const u=x+offset
      block(ivory,u,13.72,47.58,1.47,2.41,.19)
      lit(u,13.72,47.71,1.23,2.17)
      block(stone,u,13.72,47.79,.06,2.17,.08)
      block(stone,u,13.72,47.79,1.22,.07,.08)
    }
    // Small trees bracket the views between pavilions.
    for(const [j,u] of [29.1,41.83].entries()){
      const x=side*(j?8.68:12.03),h=j?11.28:12.12
      put('round','#5b4230',...local(x,h+2.84,u),.43,5.64,.43)
      for(let k=0;k<6;k++){
        const a=k*2.4+j,dx=Math.sin(a)*1.28,dz=Math.cos(a)*1.29
        rod('#503f34',[x,h+3.26,u],[x+dx,h+5.49,u+dz],.145)
        put('leaf',['#365a31','#507538','#41683d'][k%3],...local(x+dx,h+5.7+.57*(k%3),u+dz),2.94,3.16,3.02,a)
      }
      for(const end of [-1,1]){
        const z=u+end*2.6
        put('round','#233035',...local(side*11.38,h+1.55,z),.095,3.22,.095)
        put('lit',night?'#ffe4ac':'#eee5ce',...local(side*11.38,h+3.39,z),.36,.52,.36)
        put('spire',slate,...local(side*11.38,h+3.78,z),.62,.32,.62)
      }
    }
  }
}

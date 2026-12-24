// Virginia's left-center landmark, facing home plate across the terraces.
// The portico, clock and dome reference UVA's Historic Structure Report,
// figures 172–173. All geometry is original and shares the park batches.
export const rotundaCenter=[-43,26.6,-166]
export function rotunda({box,beam,put,night}){
  const [cx,cy,cz]=rotundaCenter
  const ivory='#fffdf3',stone='#d4c9b8',brick='#963927',shade='#69271c'
  const glass=night?'#ffcf80':'#2e4050'
  const yaw=.27,s=Math.sin(yaw),c=Math.cos(yaw)
  const local=(x,y,z)=>[cx+c*x+s*z,y+cy-25,cz-s*x+c*z]
  const block=(color,x,y,z,w,h,d,rot=0)=>box(color,...local(x,y,z),w,h,d,yaw+rot)
  const rod=(color,a,b,r)=>beam(color,local(...a),local(...b),r)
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
}

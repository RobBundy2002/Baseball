// Virginia's right-center skyline. The nave, bell tower, tracery and
// steeple use the ballpark's shared primitive batches.
export function chapel(cf,{box,beam,put,night}){
  const slate='#374655',stone='#978978',trim='#d9c9ac',iron='#29323c'
  const yaw=-.25,c=Math.cos(yaw),s=Math.sin(yaw)
  const P=(x,y,z)=>[43+c*x+s*z,y,-cf-24-s*x+c*z]
  const B=(color,x,y,z,w,h,d,roll=0)=>box(color,...P(x,y,z),w,h,d,yaw,0,roll)
  const bar=(a,b,w=.16)=>beam(trim,P(...a),P(...b),w)
  function lancet(x,y,z,w,h){
    B(iron,x,y,z,w,h,.25)
    const colors=night?['#efa348','#ffc96c','#ffe7ab']:['#467a91','#854547','#537985']
    for(let j=-1;j<=1;j++){
      const u=x+j*w*.3
      put('lit',colors[j+1],...P(u,y,z+.14),w*.237,h-.24,.06,yaw)
      bar([u-w*.14,y-h/2,z+.2],[x,y+h*.68,z+.2],.09)
    }
    B(trim,x,y-h/2,z,w+.48,.25,.68)
    for(const k of [-1,1])bar([x+k*w*.55,y+h*.48,z+.2],[x,y+h*.73,z+.2],.23)
  }
  B(stone,0,11.6,0,15,23.2,23)
  put('pediment',stone,...P(0,23,11.5),15,7.7,23,yaw)
  for(const k of [-1,1]){
    B(slate,k*3.92,26.8,0,11.53,.54,24.2,-k*.79)
    bar([0,30.95,12.2],[k*8,22.87,12.2],.39)
    for(const z of [-11,-6,-1,4,9,11])B(trim,k*7.5,17,z,.8,12,1)
    B(trim,k*7,18.3,11.7,1.12,10,1.32)
    lancet(4.95*k,20,11.63,2.1,4.9)
  }
  lancet(0,21.9,11.66,5.34,7.54)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    bar([0,27.24,11.95],[1.3*Math.sin(a),27.24+1.3*Math.cos(a),11.95],.18)
  }
  const x=9,z=8
  B(stone,x,15,z,6.8,30,7)
  for(const y of [18,23,29.5,30.3])B(trim,x,y,z,7.4,.37,7.6)
  for(const k of [-1,1]){
    lancet(x+k*1.36,26.3,11.65,1.8,3.51)
    for(const j of [-1,1]){
      B(trim,x+k*3.27,22,z+j*3.39,.61,18,.66)
      put('spire',slate,...P(x+k*3.27,32,z+j*3.39),1.12,3,1.12)
    }
  }
  put('spire',slate,...P(x,36.35,z),8.4,12.3,8.4,yaw+Math.PI/8)
  B(trim,x,43,z,.15,1.93,.15)
  B(trim,x,43.3,z,.97,.15,.15)
  put('drum',iron,...P(x,21,11.63),3.24,.3,3.24,yaw,Math.PI/2)
  put('drum','#fff1cc',...P(x,21,11.82),2.87,.12,2.87,yaw,Math.PI/2)
  for(const [dx,dy] of [[-.94,.48],[.67,.82]])beam(iron,P(x,21,11.94),P(x+dx,21+dy,11.94),.14)
}

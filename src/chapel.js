import {random} from './ground.js'

// Front elevation reference: UVA Today, "Renovations Slated for University Chapel".
// All distances are scaled to the right-field plaza.
const yaw=-.25,c=Math.cos(yaw),s=Math.sin(yaw)
export const chapelPoint=(cf,x,y,z)=>[46+c*x+s*z,y+3.06,-cf-32.4-s*x+c*z]
export function chapel(cf,{box,beam,put,night}){
  const rng=random(1889)
  const P=(x,y,z)=>chapelPoint(cf,x,y,z)
  const B=(color,x,y,z,w,h,d,roll=0)=>box(color,...P(x,y,z),w,h,d,yaw,0,roll)
  const trim='#c8b595',wall='#79695c',iron='#262833',slate='#404856'
  const bar=(a,b,w=.16,col=trim)=>beam(col,P(...a),P(...b),w)
  const block=['#927e6e','#887969','#a28b75','#988c7a','#9a8876','#847364']
  function masonry(left,right,y0,top,z,peak=0){
    for(let y=y0;y<top-.2;y+=.46){
      const inset=peak?Math.max(0,(y+.23-peak)/(top-peak))*(right-left)/2:0
      for(let x=left+inset;x<right-inset-.11;){
        const w=Math.min(.49+rng()*1.1,right-inset-x)
        B(block[Math.floor(rng()*block.length)],x+w*.5,y+.22,z,w-.032,.425,.055+rng()*.08)
        x+=w
      }
    }
  }
  function arch(x,y,z,w,h,col=trim){
    for(const side of [-1,1]){
      let last=[x+side*w/2,y,z]
      for(let i=1;i<=7;i++){
        const a=i/7
        const next=[x+side*w/2*(1-a*a),y+a*h,z]
        bar(last,next,.132,col);last=next
      }
    }
  }
  const glass=night?'#ffd388':'#222b3b'
  function window(x,y,w,h,z=11.66){
    const peak=.61*w
    B(iron,x,y+h/2,z,w,h,.19)
    for(let j=0;j<7;j++){
      const u=j/7
      B(iron,x,y+h+(u+.06)*peak,z,w*(1-u*u),peak/7+.02,.17)
    }
    put('lit',glass,...P(x,y+h/2,z+.109),w*.84,h-.08,.04,yaw)
    for(const k of [-1,1])B(trim,x+k*w*.52,y+h*.5,z+.117,.12,h,.17)
    B(trim,x,y,z+.1,w+.32,.14,.32)
    B(iron,x,y+h*.52,z+.15,.055,h,.07)
    for(const f of [.3,.65])B(iron,x,y+h*f,z+.15,w,.055,.07)
    arch(x,y+h,z+.14,w*1.04,peak)
  }
  // The nave ends at x = 8. The four belfry piers start beyond the eave.
  B(wall,0,12,0,16,24,23)
  put('pediment',wall,...P(0,24,11.5),16,12,23,yaw)
  masonry(-8,8,17.6,36,11.52,24)
  for(const k of [-1,1]){
    B(slate,k*4,30,0,14.42,.34,23.3,-k*Math.atan(1.5))
    bar([0,36.22,11.84],[k*8.09,24,11.84],.32)
    for(const z of [-11,-6,-1,4,9])B(wall,k*7.94,16,z,.38,16,.77)
    for(const dx of [1.68,3.52])window(k*dx,19,1.28,4.4)
    window(k*.78,29.62,.91,2.05)
  }
  for(const x of [-2.7,0,2.7]){
    const size=x?1.28:2.75,y=x?25:25.82
    for(const [dz,col,scale] of [[0,trim,1.13],[.12,glass,1]]){
      put('drum',col,...P(x,y,11.68+dz),size*scale,.16,size*1.39*scale,yaw,Math.PI/2)
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      bar([x,y,11.94],[x+.49*size*Math.sin(a),y+.68*size*Math.cos(a),11.94],.056,iron)
    }
  }
  B(wall,0,9,13.1,15.8,18,3.2)
  masonry(-7.9,7.9,.12,18,14.725)
  for(const k of [-1,1]){
    B(slate,k*5.45,18.27,13.3,5.1,.28,4.2)
    B(trim,k*5.45,18.02,14.83,5,.18,.28)
    for(const x of [3.25,7.52]){
      B(wall,k*x,9.02,14.98,.63,17.98,.6)
      masonry(k*x-.32,k*x+.32,.12,17.98,15.3)
      B(trim,k*x,17.86,15.08,.76,.18,.79)
    }
    window(k*5.39,12,1.36,3.52,14.87)
  }
  put('pediment',wall,...P(0,17,15),6.8,4.8,3.4,yaw)
  masonry(-3.4,3.4,17,21.8,15.025,17)
  for(const side of [-1,1])bar([side*3.45,17,15.2],[0,21.93,15.2],.35,slate)
  window(0,10,3.52,7.53,15.16)
  B(trim,0,37.1,11.8,.21,2.38,.27)
  B(trim,0,37.55,11.8,1.44,.24,.27)
  // A raised forecourt separates the entry from the last occupied row.
  B('#776d62',3,4.32,4.4,34,8.64,29)
  B(trim,3,8.7,4.4,34.2,.27,29.2)
  for(let i=0;i<6;i++)B(i%2?'#b6a997':'#cdc2b2',0,9.92-i*.195,15.3+i*.47,5,.195,.52)
  for(const k of [-1,1]){
    B(iron,k*.84,10.98,15.34,1.62,2.02,.18)
    B('#633b26',k*.84,10.98,15.46,1.45,1.92,.14)
    B(trim,k*.26,10.93,15.58,.085,.28,.12)
    for(let i=0;i<8;i++)put('leaf',i%2?'#27482c':'#365e36',...P(k*(3.2+i*.86),9.32,17),1.45,1.67,1.51)
  }
  // Recessed open bell chamber with a level, crenellated parapet.
  const x=11.15,z=4.3,w=5.9
  B(wall,x,14.22,z,w,28.44,w)
  masonry(x-w/2,x+w/2,.12,28.4,z+w/2+.02)
  for(const y of [21,28.48,34.63,35.32])B(trim,x,y,z,6.18,.22,6.18)
  for(const k of [-1,1])for(const j of [-1,1]){
    B(wall,x+k*2.53,31.58,z+j*2.53,.84,6.19,.84)
    B(trim,x+k*2.53,33.74,z+j*2.53,1.08,.19,1.08)
  }
  for(const k of [-1,1]){
    const f=z+2.88*k
    arch(x,31.3,f,4.25,3.35)
    B(wall,x,30.13,f,.24,3.1,.25)
    for(const side of [-1,1])arch(x+side*1.06,31.2,f,2.12,1.4)
    for(let j=-3;j<=3;j++){
      B(wall,x+j*.85,35.85,f,.55,.95,.55)
      if(Math.abs(j)<3)B(wall,x+2.68*k,35.85,z+j*.85,.55,.95,.55)
    }
  }
  B(iron,x,33.82,z,.27,1.52,.27)
  put('globe','#806039',...P(x,31.74,z),1.53,2.63,1.53)
  put('drum','#55402d',...P(x,30.77,z),2.16,.39,2.16)
  B(wall,x,34.98,z,5.91,.76,5.91)
}

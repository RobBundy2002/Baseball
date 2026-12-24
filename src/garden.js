import {random} from './ground.js'

// A shallow serpentine garden wall on the upper terrace. Keep the central
// opening and the dark eye clear of bright foliage, signage and lamps.
export function garden(cf,{box:solid,beam:bar,put:detail,cylinder:post,night}){
  const world=([x,y,z])=>[x*.86+5.3,12+(y-12)*.91,z]
  const box=(c,x,y,z,w,h,d,a)=>solid(c,...world([x,y,z]),w*.88,h*.91,d,a)
  const beam=(c,a,b,w)=>bar(c,world(a),world(b),w*.91)
  const put=(type,c,x,y,z,w,h,d,a)=>detail(type,c,...world([x,y,z]),w*.86,h*.91,d,a)
  const cylinder=(c,x,y,z,w,h)=>post(c,...world([x,y,z]),w*.86,h*.91)
  const rand=random(1876),z=-cf-26,limestone='#dac9a6',brick='#984738',coping='#ad5c46'
  const line=x=>z+1.32*Math.sin((Math.abs(x)-4)*.49)
  const leaf=(c,x,y,z,w,h,d)=>put('leaf',c,x,y,z,w,h,d,rand()*3)
  box('#406636',0,5.9,z-5,50,13.6,22)
  for(let i=0;i<22;i++){
    const x=23+i*2.4
    leaf(i%2?'#26462f':'#355732',x,9,z-3+Math.sin(i)*2,8,14+3*Math.sin(i*2),9)
  }
  box('#b69f82',0,12.77,z-3,7,.16,16)
  for(let i=0;i<7;i++)box('#c5b497',0,12.75+i*.33,z+5.4-i*.67,7.1,.36,.74)
  box('#8b6750',0,14.68,z-7,6.9,.36,16.5)
  for(const s of [-1,1]){
    for(let i=0;i<32;i++){
      const x=s*(4+i*.65),next=x+.65*s
      const A=y=>[x,y,line(x)],B=y=>[next,y,line(next)]
      const len=Math.hypot(.65,line(next)-line(x))+.063
      box(brick,(x+next)/2,13.8,(line(x)+line(next))/2,len,4.32,.63,-Math.atan2(line(next)-line(x),next-x))
      beam(coping,A(15.77),B(15.77),.7)
      beam(limestone,A(16.12),B(16.12),.77)
      if(i%2===0)leaf(i%4?'#254d2e':'#31603a',x,13.68,line(x)+1.12,2,1.96,1.8)
    }
    for(const u of [4,16.8]){
      const x=s*u,d=line(x)
      box(brick,x,14.42,d,1.58,5.2,1.62)
      for(const y of [16.49,17.12])box(limestone,x,y,d,1.91,.3,1.92)
      cylinder('#303632',x,17.62,d,.19,.81)
      put('lit',night?'#ffd489':'#ebdab3',x,18.3,d,.58,.86,.58)
      put('spire','#293937',x,18.96,d,1.21,.57,1.21,Math.PI/4)
    }
    for(const [index,u] of [10,21].entries()){
      const x=s*u,d=z-4-index*4,h=21.4+index*1.85
      cylinder('#593e31',x,15,d,.74,8)
      for(let j=0;j<9;j++){
        const a=j*2.4,r=2.6+rand()*1.82
        const tx=x+Math.cos(a)*r,tz=d+Math.sin(a)*r,ty=h-1.5+rand()*3
        beam('#604636',[x,16.8,d],[tx,ty,tz],.28)
        leaf('#536f3b',tx,ty,tz,4.3,2.77,3.9)
        for(let k=0;k<7;k++){
          const tint=rand()<.45?'#fff3dc':index?'#e3bcb2':'#f4d8d1'
          leaf(tint,tx+2*rand()-1,ty+.61+rand()*1.12,tz+rand()*2,2.5,1.36,2.48)
        }
      }
    }
  }
}

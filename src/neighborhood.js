import * as T from 'three'
import {canvasTex} from './ground.js'
import {fence,harbor,bayAngle} from './data/parks.js'

const ivory='#fff3d6',steel='#162939',gold='#edbb61',bronze='#846137'
const v=(...p)=>new T.Vector3(...p)
function lettering(label,bg,ink=ivory,square=false){
  return canvasTex(512,square?512:104,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle=ink;c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
    c.font='italic 900 '+(h*.84)+'px "Barlow Condensed", sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText(label,w/2,h*.55,w-38)
  })
}
function moving(root,color,w,h,d,box=false){
  const mesh=new T.Mesh(box?new T.BoxGeometry(w,h,d):new T.SphereGeometry(.5,12,8),new T.MeshStandardMaterial({color}))
  if(!box)mesh.scale.set(w,h,d)
  root.add(mesh)
  return mesh
}
export function districtLife(team,{root,box,beam,cylinder,put,sign}){
  const {primary:hue,secondary:trim,index}=team
  const motion=[]
  const ball=(color,x,y,z,w,h=w,d=w)=>put('globe',color,x,y,z,w,h,d)
  const fan=(x,y,z,k,cheer=false)=>{
    const face=y>10?-1:1
    const shirt=[hue,ivory,trim,'#c85838'][k%4],skin=['#c17947','#774831','#f4c393'][k%3]
    for(const s of [-1,1]){
      cylinder(steel,x+s*.107,y+.48,z,.18,.83)
      box('#f4ece4',x+s*.107,y+.1,z+.04,.19,.13,.32)
      if(cheer&&s===1){
        const arm=moving(root,shirt,.14,.7,.14,true)
        motion.push(t=>{
          arm.rotation.z=-.7+.65*Math.sin(3*t+k)
          arm.position.set(x+.22-.35*Math.sin(arm.rotation.z),y+1.36+.35*Math.cos(arm.rotation.z),z)
        })
      }else beam(shirt,[x+s*.2,y+1.35,z],[x+s*.32,y+.96,z+.18],.14)
    }
    ball(shirt,x,y+1.14,z,.56,.81,.4)
    ball(skin,x,y+1.66,z,.34,.41,.35)
    for(const s of [-1,1])ball(steel,x+.068*s,y+1.68,z+.165*face,.027)
    cylinder(hue,x,y+1.84,z,.39,.14)
    box(hue,x,y+1.79,z+face*.19,.32,.04,.24)
  }
  // An animated game feed is shared by the outdoor screen and the club boxes.
  const tv=canvasTex(512,288,()=>{})
  let stamp=-1
  motion.push(t=>{
    if(Math.floor(t*8)===stamp)return
    stamp=Math.floor(t*8)
    const c=tv.image.getContext('2d')
    c.fillStyle='#498537';c.fillRect(0,0,512,288)
    c.fillStyle='#d8965e';c.beginPath();c.moveTo(110,170);c.lineTo(256,65);c.lineTo(402,170);c.lineTo(256,274);c.fill()
    c.fillStyle='#5f9c43';c.beginPath();c.moveTo(150,170);c.lineTo(256,94);c.lineTo(362,170);c.lineTo(256,246);c.fill()
    c.fillStyle=ivory
    const u=(t%3)/3
    for(const [x,y] of [[256,170],[256,258],[357,156],[189,129],[112,52],[394,50],[256+u*170,252-u*209]])c.fillRect(x,y,10,12)
    c.fillStyle=steel;c.fillRect(0,0,512,39);c.fillStyle=ivory;c.font='bold 24px sans-serif';c.fillText('SLB    /    '+team.id+'    •    GAME DAY',18,29)
    tv.needsUpdate=true
  })
  // Park approaches and side streets fill the gap between the two districts.
  box('#484f56',0,-.016,101,360,.061,10)
  for(let x=-165;x<165;x+=6)if(Math.abs(x)>4)box(ivory,x,.021,101,2,.014,.1)
  for(let i=-4;i<=4;i++)box(ivory,0,.023,101+i,4,.015,.48)
  for(const s of [-1,1]){
    box('#aeaaa0',0,.045,101+s*5.85,300,.18,1.69)
    box(ivory,-s*5,.022,101+s*2.35,.28,.016,4.61)
    cylinder(steel,s*4.3,2.24,101+s*5.5,.145,4.5)
    box(steel,s*4.3,4.26,101+s*5.5,.53,1.28,.68)
    for(let j=-4;j<=4;j++){
      const x=9+j*17
      cylinder(steel,x,2.78,101+s*6,.16,5.58)
      box(steel,x,5.51,101+s*5.3,.13,.17,1.65)
      put('lit','#ffeaab',x,5.39,101+s*4.62,.49,.14,.79)
    }
  }
  for(const side of [-1,1]){
    box('#484f56',side*70,-.05,72,8,.07,142)
    for(let i=-4;i<6;i++){
      const z=i*15+15
      const x=side*86,h=7+(i+4+index)%5*2
      box('#925749',x,h/2,z,18,h,13)
      box('#78818a',x,h,z,18.2,.35,13.1)
      for(let j=2;j<h;j+=3)box('#365168',x,j,z,18.23,1.25,13.18)
    }
    for(let i=0;i<9;i++){
      const x=side*(5+i*7)
      box('#42643f',x,-.02,111,7,.15,7)
      cylinder('#705333',x,2,111,.4,4)
      put('leaf','#40713f',x,4.2,111,5,6,5)
    }
  }
  for(let i=0;i<8;i++){
    const x=-20+i*5
    box(ivory,x,.021,86,.08,.03,15)
    for(const s of [-1,1]){
      if((i+s)%3===0)continue
      box([steel,ivory,hue,'#7a857c'][i%4],x+2.5,.58,86+4*s,2.3,1.16,4.7)
      box('#344e5d',x+2.5,1.36,86+4*s,2.1,.55,2.52)
    }
  }
  // West concourse. Shopfronts face east onto the plaza.
  box('#bcaa90',-36,.01,77,29,.08,45)
  for(let k=0;k<3;k++){
    const z=62+12*k
    box(k===1?'#824332':'#9d5538',-46,4,z,10,8,11.9)
    box(steel,-46,8,z,10.5,.36,12)
    for(let n=-2;n<=2;n++){
      box('#284657',-40.9,2,z+n*2,.22,3.7,1.84)
      if(!k){
        box(n%2?ivory:hue,-40.68,2,z+n*2,.11,1.25,.93)
        box(n%2?ivory:hue,-40.68,2.4,z+n*2,.11,.49,1.53)
        sign(-40.6,2,z+n*2,.66,.66,Math.PI/2,lettering(String(21+n),n%2?hue:ivory,n%2?ivory:hue,true))
      }
    }
    for(let i=0;i<16;i++)box(i%2?ivory:hue,-39.8,4.18,z-5.61+i*.75,2.8,.22,.75,0,0,-.18)
    sign(-40.8,6.25,z,10.8,1.81,Math.PI/2,lettering([team.nickname.toUpperCase()+' SHOP','NINTH INNING • GRILL','THE BULLPEN TAP'][k],steel,gold))
    for(const s of [-1,1]){
      const x=-35,a=z+s*2.68
      cylinder(steel,x,.56,a,.1,1);cylinder('#cb9460',x,1.05,a,2,.13)
      cylinder(steel,x,1.79,a,.065,1.55);put('spire',s<0?hue:ivory,x,2.68,a,3.68,.74,3.68)
      fan(x+1.08,.06,a,k+2);fan(x-1,.06,a+.3,k)
    }
  }
  box(steel,-42,11.4,74,.8,6.3,11)
  sign(-41.54,11.4,74,10.4,5.86,Math.PI/2,tv,true)
  for(let j=0;j<14;j++)fan(-32+(j*5%7)*.83,.06,61+j*2.06,j,j%4===0)
  // The autograph table on the shop plaza faces the entrance lane.
  box(hue,-26, .48,73,1.04,.96,2.48)
  box(ivory,-26,.98,73,1.11,.09,2.58)
  sign(-25.45,.54,73,2.31,.53,Math.PI/2,lettering('AUTOGRAPHS',hue,ivory))
  // Lot B. Keep a clear lane between the trucks and the gates.
  box('#515565',43,-.04,86,49,.1,20)
  for(let i=0;i<5;i++){
    const x=24+9*i,z=85,paint=i%2?hue:trim
    box(ivory,x-4.5,.021,z, .09,.015,17)
    box(paint,x,.9,z-5,2.7,1,5.6)
    box('#2d4054',x,1.78,z-5.78,2.52,.88,2.49)
    box(paint,x,2.24,z-5.78,2.7,.18,2.6)
    for(const s of [-1,1])for(const q of [-1,1]){
      put('round',steel,x+s*1.29,.54,z-5+q*1.82,1.04,.3,1.04,0,0,Math.PI/2)
      cylinder(ivory,x+s*2,1.34,z+q*2,.07,2.68)
    }
    put('spire',paint,x,3.17,z,6.65,1.15,6.65,Math.PI/4)
    box(paint,x,2.59,z,4.67,.31,4.67)
    sign(x,2.58,z+2.36,2.7,.38,0,lettering(team.nickname.toUpperCase(),hue))
    for(let j=0;j<4;j++)fan(x-1.6+j*.96,.03,z+Math.sin(j*4),j+i)
    cylinder(steel,x-2.5,.53,z+2,.12,.95)
    ball(steel,x-2.5,.93,z+2,1.22,.67,1.22)
    cylinder('#fc7f29',x-2.5,1.18,z+2,.92,.09)
    for(let j=-2;j<=2;j++)box(steel,x-2.5+j*.18,1.25,z+2,.046,.034,.76)
    const smoke=moving(root,ivory,1,1,1)
    smoke.material.transparent=true;smoke.material.depthWrite=false
    motion.push(t=>{
      const u=(t*.51+i*.22)%1
      smoke.position.set(x-2.5-u,1.33+u*2,z+2)
      smoke.scale.setScalar(.18+u*.8);smoke.material.opacity=.53*(1-u)
    })
    for(const s of [-1,1]){
      fan(x+s*3.4,.02,z+5,i+1)
      if(i%2){
        box(hue,x+s*2.48,.21,z+5,1.3,.18,.79,0,0,s*.2)
        cylinder(steel,x+s*2.77,.39,z+5,.22,.02)
      }
    }
    const toss=moving(root,i%2?gold:ivory,.15,.1,.15,!!(i%2))
    motion.push(t=>{
      const u=(t*.73+i*.24)%1,a=i%2?u:Math.abs(2*u-1)
      toss.position.set(x-3+6*a,1.27+5.3*a*(1-a)-(i%2?a*.92:0),z+5)
      toss.rotation.z=9*t
    })
  }
  // A fictional ring of honor. Never reuse an active uniform number.
  const used=new Set(team.roster.map(p=>+p.number))
  const names=['LOWELL','VALE','PAIGE','SANTOS','KIM','HARPER','NASH','BANKS','MONROE','COLE','VEGA','HART','BELL']
  for(let i=0;i<3;i++){
    const x=29+i*4,z=64-Math.abs(i-1),name=names[(index*3+i)%names.length]
    let num=11+(team.seed+i*17)%79
    while(used.has(num))num=num%99+1
    used.add(num)
    const banner=lettering(String(num),hue,ivory,true)
    sign((i-1)*3.4,26.95,30.97,2.86,2.86,Math.PI,banner)
    box(hue,(i-1)*3.4,26.95,31.1,3,3,.2)
    box(steel,x,.7,z,2.7,1.3,2.45);box('#baa88e',x,1.46,z,2.94,.25,2.68)
    sign(x,.75,z+1.24,2.43,.62,0,lettering(num+'   '+name,gold,steel))
    for(const s of [-1,1]){
      beam(bronze,[x+s*.52,1.55,z],[x+s*.16,2.94,z],.32)
      box(bronze,x+s*.52,1.68,z+.09,.39,.2,.6)
      const end=[x+s*.88,3.72+(i===1?.55:s*(i-1)*.8),z+.35]
      beam(bronze,[x+s*.38,3.78,z],end,.25)
      ball(bronze,...end,s<0?.51:.32)
    }
    ball(bronze,x,3.35,z,1.03,1.54,.79);ball(bronze,x,4.32,z,.6,.77,.64)
    cylinder(bronze,x,4.64,z,.71,.22);box(bronze,x,4.57,z+.34,.67,.08,.51)
    if(i===1)beam(bronze,[x+.88,4.27,z+.35],[x+.28,6.12,z-.25],.16)
  }
  box(steel,0,25.55,33.1,16,5.12,3.7)
  sign(0,24.42,31.19,11,1.41,Math.PI,lettering('RETIRED NUMBERS',steel,gold))
  // Broadcast booth between the suites, above the retired numbers.
  box(steel,0,29.26,34.31,15.8,.41,5.1)
  box(steel,0,32.36,34.31,16.2,.33,5.52)
  box('#4c6170',0,30.78,36.78,15.8,3.03,.27)
  box('#855537',0,30.22,32.54,15.48,.16,.91)
  for(let j=-3;j<=3;j++){
    const x=j*2.12
    box(steel,x-1.01,30.81,31.97,.12,2.96,.12)
    box(steel,x+.46,30.54,32.6,.64,.41,.11)
    box('#8cbbcf',x+.46,30.55,32.53,.56,.32,.041)
    fan(x,29.48,33.24,j+4)
    beam(steel,[x-.34,30.33,32.56],[x-.12,30.94,32.93],.04)
    ball('#101725',x-.12,30.94,32.93,.115)
  }
  sign(0,29.24,31.68,7.4,.67,Math.PI,lettering(team.id+'   /   PRESS BOX',steel,ivory))
  // Glass-fronted club boxes above the entrance, with a view of the infield.
  for(const x of [-16,16]){
    const y=26
    box(steel,x,20.88,36.86,17,10.2,6.1)
    for(let i=0;i<4;i++)box('#446579',x,17.2+i*2.15,36.9,17.3,1.42,6.25)
    box('#a37f56',x,y,36,17,.36,8);box(steel,x,y+4.3,36,17,.4,8.4)
    box('#4b3530',x,y+2,39.9,17,4,.25)
    const glass=new T.Mesh(new T.BoxGeometry(16.8,3.9,.04),new T.MeshStandardMaterial({color:'#92d7ef',transparent:true,opacity:.15,depthWrite:false}))
    glass.position.set(x,y+2.14,32.14);root.add(glass)
    for(let k=-2;k<=2;k++)box(steel,x+k*4.18,y+2,32.12,.13,4,.14)
    for(const s of [-1,1]){
      box('#bb7544',x+s*5,y+.48,36.9,4,.62,1.23)
      box('#dba472',x+s*5,y+1,37.44,4,1.32,.32)
      cylinder(gold,x+s*4.6,y+.68,35,.13,1)
      cylinder(ivory,x+s*4.6,y+1.2,35,1.47,.1)
      for(let j=0;j<3;j++)fan(x+s*(1.3+j*2.44),y+.2,33.1+j%2*1.3,j+index,j!==1)
    }
    sign(x,y+2.36,39.68,5.1,2.86,Math.PI,tv,true)
    sign(x,y+4.36,31.74,6,.55,Math.PI,lettering(team.city.toUpperCase()+'   •   CLUB LEVEL',steel,gold))
  }
  if(team.historic){
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const x=side*(9+i*4)
      box('#924934',x,18,40.6,3.93,4,.7)
      beam('#164337',[x,20,34],[x+side*4,23,34],.29)
      beam('#164337',[x,23,34],[x+side*4,20,34],.29)
      box('#2e5543',x,23,36,4.1,.35,14)
    }
  }
  const coast=harbor(team)
  if(coast)motion.push(cove(team,coast,root,box))
  return (t,g)=>{for(const fn of motion)fn(t,g)}
}

function cove(team,side,root,box){
  const point=(a,d)=>v(Math.sin(a)*(fence(team,a)+d),.056,-Math.cos(a)*(fence(team,a)+d))
  const vertices=[]
  for(let i=0;i<24;i++){
    const a=side*(8+i/6)*bayAngle,b=a+side*bayAngle/6
    for(const p of [point(a,16),point(a,57),point(b,16),point(b,16),point(a,57),point(b,57)])vertices.push(...p.toArray())
    const p=point(a,22+(i*13)%32)
    box('#9bd9de',p.x,.08,p.z,1+i%4,.02,.12,-a)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  root.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:'#237e94',side:T.DoubleSide})))
  const boats=Array.from({length:6},(_,i)=>{
    const craft=new T.Group();root.add(craft)
    moving(craft,[gold,team.primary,'#e95932'][i%3],1.16,.65,4.1)
    moving(craft,'#ef7933',.57,.94,.52).position.y=.62
    moving(craft,'#b48263',.38,.42,.37).position.y=1.23
    const oar=moving(craft,ivory,2.7,.085,.11,true);oar.position.set(0,.78,.16)
    return {craft,oar,start:point(side*(8.5+.61*i)*bayAngle,26+12*(i%2))}
  })
  const spray=Array.from({length:32},()=>moving(root,'#eafaff',.12,.21,.12))
  const ripple=new T.Mesh(new T.RingGeometry(.93,1,48),new T.MeshBasicMaterial({color:'#d7faff',side:T.DoubleSide}))
  ripple.rotation.x=-Math.PI/2;root.add(ripple)
  return (t,g)=>{
    const p=g?.play,hit=p?.landing,age=g?.phase==='result'&&hit?.kind==='water'?g.age+p.elapsed-hit.time:-1
    ripple.visible=age>=0
    if(age>=0){
      ripple.position.set(...hit.point);ripple.position.y=.102;ripple.scale.setScalar(.24+2*age)
    }
    spray.forEach((drop,i)=>{
      const h=age*(4+(i%5)-6*age)
      drop.visible=age>=0&&h>=0
      if(drop.visible)drop.position.set(ripple.position.x+age*2*Math.cos(i*2.4),.15+h,ripple.position.z+age*2*Math.sin(i*2.4))
    })
    boats.forEach(({craft,oar,start},i)=>{
      craft.position.copy(start);craft.rotation.y=side*1.9
      if(age>=0){
        craft.lookAt(ripple.position)
        const dist=start.distanceTo(ripple.position)
        craft.position.lerp(ripple.position,Math.max(0,Math.min(1-2.65/dist,age*5/dist)))
      }
      craft.position.y=.19+.078*Math.cos(t*2+i)
      oar.rotation.z=.51*Math.sin(t*(age>=0?6:2)+i)
    })
  }
}

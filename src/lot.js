import * as T from 'three'
import {canvasTex,random} from './ground.js'

const ivory='#fff1d4',steel='#162530',metal='#bdc4bd',black='#10161b'
const red='#bc3426',gold='#ffb944'

// Each lane has a truck, loaded cooler, folding table and a pair of
// throwing partners. Keep tent poles out of the grill and the throwing lane.
export function parkingLot(team,{root,put,box,beam,cylinder,sign,fan,motion}){
  const {primary:hue,secondary:trim}=team,r=random(team.seed)
  const asphalt=canvasTex(1536,640,c=>{
    c.fillStyle='#535967';c.fillRect(0,0,1536,640)
    for(let i=0;i<54000;i++){
      c.fillStyle=i%2?'#c7c7af24':'#090e2425'
      c.fillRect(r()*1536,r()*640,.6+r()*2,.45+r()*2)
    }
    c.scale(1536/49,32)
    for(let i=0;i<5;i++){
      const x=5.5+i*9
      c.fillStyle='#decf9e';c.fillRect(x-4.5,.5,.1,16)
      c.font='bold 1px Barlow';c.fillText('B 0'+(i+1),x-1,18.6)
      c.fillStyle='#080d2954';c.fillRect(x-2,6.5,4.98,5.1)
      c.fillStyle='#02071485';c.fillRect(x-1.36,.9,2.95,5.9)
    }
  })
  const lot=new T.Mesh(new T.PlaneGeometry(49,20),new T.MeshLambertMaterial({map:asphalt}))
  lot.rotation.x=-Math.PI/2;lot.position.set(43,.013,86);root.add(lot)
  const valance=canvasTex(1024,96,c=>{
    c.fillStyle=hue;c.fillRect(0,0,1024,96)
    c.fillStyle=ivory;c.fillRect(0,3,1024,3);c.fillRect(0,90,1024,3)
    c.font='italic 900 66px "Barlow Condensed", sans-serif';c.textAlign='center'
    c.fillText(team.nickname.toUpperCase(),512,71,728)
    for(const x of [82,942]){
      c.beginPath();c.arc(x,48,33,0,Math.PI*2);c.fill()
      c.fillStyle=steel;c.font='bold 38px "Barlow Condensed"';c.fillText(team.id,x,61)
      c.fillStyle=ivory
    }
  })
  const ball=(c,x,y,z,w,h=w,d=w)=>put('globe',c,x,y,z,w,h,d)
  for(let i=0;i<5;i++){
    const x=24+9*i,z=85,paint=[hue,'#c4c7cd','#315063',red,'#566455'][i]
    const b=(c,u,y,v,w,h,d,...rot)=>box(c,x+u,y,z+v,w,h,d,...rot)
    b(black,0,.47,-5,2.42,.3,5.1)
    b(paint,0,.88,-5,2.56,.84,5.6)
    b(steel,0,1.65,-5.72,2.43,.78,2.63)
    b(paint,0,2.07,-5.72,2.54,.15,2.74)
    b('#4b677a',0,1.65,-4.39,2.12,.59,.04)
    b(black,0,1.32,-3.32,2.34,.04,1.99)
    b(metal,0,.54,-2.13,2.62,.19,.28)
    b(black,0,1.18,-2.18,.43,.09,.09)
    b(steel,0,.64,-1.96,.56,.22,.02)
    b(ivory,0,.64,-1.94,.44,.16,.03)
    b('#cf4144',0,1.97,-4.31,.4,.08,.04)
    for(const s of [-1,1]){
      b(paint,s*1.22,1.29,-3.34,.13,.31,2.28)
      b(paint,s*1.2,1.63,-4.45,.14,.76,.19)
      b(black,s*1.38,1.61,-6.74,.27,.16,.22)
      b('#b51a26',s*1.14,.98,-2.17,.23,.51,.11)
      b(ivory,s*1.14,1.07,-2.1,.21,.073,.035)
      for(const q of [-1,1]){
        const axle=z-5+q*1.82
        for(const [c,dx,size,w] of [[black,1.21,.99,.31],[metal,1.38,.6,.04],[steel,1.41,.41,.04],[metal,1.44,.18,.04]]){
          put('round',c,x+s*dx,.514,axle,size,w,size,0,0,Math.PI/2)
        }
        cylinder(metal,x+s*2.23,1.41,z+q*2.23,.055,2.8)
        cylinder(steel,x+s*2.23,.11,z+q*2.23,.14,.2)
      }
    }
    const roof=i%2?trim:hue
    put('spire',roof,x,3.36,z,6.62,1.02,6.62,Math.PI/4)
    b(roof,0,2.74,0,4.68,.32,4.68)
    sign(x,2.73,z+2.36,4.68,.4,0,valance)
    for(const side of [-1,1]){
      b(ivory,0,2.62,side*2.344,4.69,.046,.018)
      for(let j=-2;j<=2;j++)beam(metal,[x+j*.86-.43,2.61,z+side*2.2],[x+j*.86+.43,2.38,z+side*2.2],.035)
    }
    for(let j=-5;j<=5;j++){
      const y=2.33+.008*j*j
      b(black,j*.42,y,2.19,.43,.021,.02,0,0,.038*j)
      put('lit','#ffe4a1',x+j*.42,y-.043,z+2.19,.055,.075,.055)
    }

    // Vary the host's serving table, refreshments and ice chest.
    const top=.83
    b('#cfac77',.28,top,-1.37,2.66,.092,.78)
    for(const s of [-1,1]){
      for(const q of [-1,1])beam(metal,[x+.28+s*.98,.04,z-1.37+q*.31],[x+.28-s*.64,top,z-1.37+q*.31],.04)
      b(s>0?red:hue,s*1.7,.27,1.26,.79,.49,.51)
      b(ivory,s*1.7,.54,1.26,.81,.11,.54)
      b(steel,s*1.7,.43,1.526,.24,.072,.04)
      b(metal,s*1.7,.44,1.556,.15,.034,.04)
    }
    for(let j=0;j<8;j++){
      const dx=x+.77+.16*(j%4),dz=z-1.43+.18*(j%2)-.18*Math.floor(j/4)
      cylinder(j%2?hue:red,dx,.952,dz,.104,.158)
      cylinder(ivory,dx,1.032,dz,.112,.015)
    }
    cylinder(steel,x-.28,.91,z-1.3,.62,.042)
    for(let n=0;n<5;n++)ball('#c87f32',x-.28+.19*Math.sin(n*1.26),.976,z-1.3+.18*Math.cos(n*1.26),.17,.094,.164)
    fan(x-2.72,.018,z+1.29,i,false,-.05,'grill')
    fan(x-.99,.018,z-.43,i,false,.89)
    fan(x+.19,.018,z+.16,i,false,-.9)
    fan(x+1.35,.018,z+.11,i,i%2===0,-.45)
    fan(x-.94,.018,z+1.09,i,false,1.94)
    const gx=x-2.78,gz=z+1.98
    for(const s of [-1,1])beam(metal,[gx,.79,gz],[gx+.29*s,.05,gz+s*.2],.048)
    beam(metal,[gx,.79,gz],[gx-.24,.05,gz+.23],.048)
    ball(black,gx,.76,gz,.93,.46,.93)
    cylinder(steel,gx,.93,gz,.91,.16)
    cylinder('#9a3818',gx,1.012,gz,.79,.023)
    for(let j=-5;j<=5;j++){
      const offset=j*.073
      box(metal,gx+offset,1.033,gz,.017,.014,2*Math.sqrt(.179-offset*offset))
    }
    for(const s of [-1,1]){
      cylinder('#70331d',gx+.14*s,1.06,gz+.1,.215,.053)
      for(let j=-1;j<=1;j++)box('#381e17',gx+.14*s+.053*j,1.089,gz+.1,.012,.009,.15)
      ball('#bc4b2b',gx+s*.13,1.068,gz-.15,.199,.054,.06)
    }
    const smoke=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:ivory,transparent:true,depthWrite:false}))
    root.add(smoke)
    motion.push(t=>{
      const u=(t*.51+i*.22)%1
      smoke.position.set(gx-u*.29,1.15+u*1.71,gz)
      smoke.scale.set(.07+u*.37,.118+u*.49,.077+u*.22);smoke.material.opacity=.23*(1-u)
    })
    for(const s of [-1,1]){
      fan(x+s*3.4,.018,z+5,i+1,false,-s*Math.PI/2,s<0?'throw':'receive',i)
      if(i%2){
        b(hue,s*2.48,.21,5,1.3,.18,.79,0,0,s*.2)
        cylinder(steel,x+s*2.77,.39,z+5,.22,.02)
      }
    }
    const toss=new T.Mesh(i%2?new T.BoxGeometry(.15,.065,.15):new T.SphereGeometry(.049,12,8),new T.MeshStandardMaterial({color:i%2?gold:ivory}))
    root.add(toss)
    motion.push(t=>{
      const u=(t*.73+i*.24)%1,a=i%2?u:Math.abs(2*u-1)
      toss.position.set(x-2.84+5.68*a,1.15+4.45*a*(1-a)-(i%2?a*.87:0),z+5)
      toss.rotation.z=9*t
    })
  }
}

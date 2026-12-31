import {district} from './data/districts.js'

// Coordinates shared by the downtown blocks, park plaza and aerial shot.
export const townOrigin=275,arteryZ=218.5,sideRoad=70
const south=101
export function parkApproach(team,{box,cylinder,put,sign,lettering,fronts}){
  const {feature,name,palette,height}=district(team)
  const bridge=feature==='river'||feature==='harbor'
  const white='#f5edcf',steel='#253444',brick=palette==='brick'?'#914d37':'#977960'
  // Carry the ground beneath both rows of shops. Beyond the quay the
  // stadium water plane is one metre lower than street level.
  box('#76776d',0,-.68,131,360,1.2,176)
  for(const s of [-1,1]){
    box('#636b71',s*121,-.69,23,118,1.22,118)
    box('#baad98',s*176,.003,60,7,.09,190)
    box('#6b635a',s*179.8,-.41,60,.52,1.62,190)
  }
  // Connect the ends of the side streets with two landscaped walks.
  // Keep plantings outside the wall, lighting towers and bullpen coves.
  for(const side of [-1,1]){
    const x=side*151
    box('#56614a',x,-.53,-83,50,1,94)
    box('#c4b498',x,.025,-83,5,.1,95)
    box('#b7aa94',x,.025,-128,47,.1,4)
    for(let j=0;j<10;j++){
      const z=-42-j*9
      for(const k of [-1,1]){
        const u=x+k*(6.6+1.3*Math.cos(j+team.index))
        box('#70664f',u,.16,z,4.7,.45,4.7)
        box('#63764b',u,.42,z,4.46,.17,4.46)
        cylinder('#634c39',u,2.31,z,.35,3.9)
        const h=3.6+.72*Math.cos(j*5+team.index)
        put('leaf',j%3?'#365b39':'#517348',u,4.56,z,h*1.41,h*1.34,h*1.35)
        if(j%2===0){
          cylinder(steel,x+k*2.78,1.84,z,.12,3.8)
          put('lit','#ffdeb2',x+k*2.78,3.79,z,.42,.48,.42)
        }
      }
    }
  }
  // Continuous walk from the car park to the marquee and the crosswalk.
  box('#b3a596',0,.012,85.3,6,.055,20.1)
  for(const side of [-1,1]){
    const x=sideRoad*side
    box('#454d56',x,-.019,(south+arteryZ)/2,8,.067,arteryZ-south)
    for(let z=110;z<214;z+=5)box(white,x,.027,z,.105,.015,2.65)
    for(const d of [-1,1]){
      const gap=d===side?156:159.5
      for(const [a,b] of [[106,gap-3.5],[gap+3.5,214.5]]){
        box('#b4ab98',x+d*4.84,.026,(a+b)/2,1.64,.145,b-a)
        box('#e7d4a4',x+d*3.81,.031,(a+b)/2,.073,.012,b-a)
      }
      for(let i=-3;i<=3;i++)box(white,x+i,.035,south+d*6,.45,.014,1.77)
      if(bridge){
        const rail=x+d*5.52
        if(d===1)box('#6f797c',x,-.35,194,11.6,.62,51)
        box(steel,rail,-.43,194,.51,.82,51)
        box('#ada999',rail,.09,194,.5,.24,51)
        for(const h of [.57,1.09])box(steel,rail,h,194,.11,.11,51)
        for(let j=0;j<25;j++){
          const z=170+j*2
          box(steel,rail,.64,z,.1,.99,.1)
          if(j%6===0){
            box('#9c9080',rail,.47,z,.69,1.43,.72)
            box('#e0cdb2',rail,1.2,z,.83,.16,.86)
            put('lit','#ffdb94',rail,1.42,z,.42,.29,.43)
            box(steel,rail,1.61,z,.56,.12,.56)
          }
        }
      }
    }
    for(let i=0;i<9;i++){
      if(i===4)continue
      const z=113+i*12
      cylinder(steel,x+side*4.93,2.58,z,.15,5.16)
      box(steel,x+side*4.23,5.17,z,1.62,.1,.16)
      put('lit','#ffdda5',x+side*3.51,5.06,z,.84,.14,.34)
      // Pair the pedestrian approaches with club banners on the lamp posts.
      if(i%2===0){
        box(team.primary,x+side*5.56,3.38,z,1.1,1.96,.047)
        box(white,x+side*5.56,2.58,z,1.1,.09,.052)
        box(steel,x+side*5.52,4.4,z,1.36,.067,.076)
      }
      if(z<154){
        cylinder('#6b5134',x-side*8,1.88,z,.34,3.76)
        put('leaf',i%2?'#345c3c':'#53814c',x-side*8,4,z,4.81,5.2,5.07)
      }
    }
    // The edge lots leave the center of the parkway open for each landmark.
    for(let k=0;k<3;k++){
      const z=121+k*14,store=side*52,h=6+((team.index+k)%3)*2.7
      box(brick,store,h/2,z,13,h,11.6)
      box('#393d41',store,h,z,13.2,.41,11.8)
      box('#907f70',store-1,h+.84,z,6,1.5,4.2)
      for(let i=-2;i<=2;i++)for(let y=1.9;y<h;y+=3)
        box('#374b5a',store+2.43*i,y,z+5.86,1.56,1.65,.16)
      for(let y=2;y<h;y+=3)for(let i=-2;i<=2;i++)
        box('#436178',store+side*6.55,y,z+i*2.07,.16,1.55,1.34)
      box(team.primary,store+side*7.2,3.13,z,1.68,.22,11.5)
      box(steel,store+side*6.6,1.33,z,2*.12,2.58,1.75)
      for(const d of [-1,1]){
        put('lit','#ffd59c',store+side*6.68,1.68,z+d*.4,.105,1.51,.64)
        box(brick,store+side*6.71,1.52,z+d*1.14,.33,3.04,.26)
      }
    }
    for(const [z,title] of [[117,name],[201,team.stadium]]){
      const dir=z===117?-1:1
      const sx=x+side*7.5
      box(steel,sx,2.12,z,.19,4.24,.2)
      sign(sx,3.89,z+dir*.13,6,1.21,dir===1?0:Math.PI,lettering(title.toUpperCase(),'#17503c'))
    }
  }
  // Short building rows, courtyards and alleys continue the street wall on
  // the approach. Reserve the axis of the downtown landmark and the water.
  const walls=palette==='glass'?['#889ba6','#688694','#a49787']:palette==='sand'?
    ['#cfa675','#c58e62','#ccaa87']:['#985441','#b97e5f','#815347']
  const dense=height>=27
  const asphalt='#414851'
  function block(x,z,w,d,levels,i){
    const h=levels*3.08+.8,tone=walls[i%3],edge=i%2?'#c6b296':'#817369'
    box('#afa598',x,-.015,z,w+3,.1,d+3)
    box(tone,x,h/2,z,w,h,d)
    fronts?.block(x,z,w,h,d,i,0,true)
    for(const e of [-1,1]){
      box(edge,x+e*(w/2-.07),h+.34,z,.25,.49,d)
      box(edge,x,h+.34,z+e*(d/2-.07),w,.49,.25)
      const u=x+e*w*.21
      box('#7a8488',u,h+.86,z+d*.29,2.4,1.1,2.12)
      cylinder('#3b434b',u,h+1.45,z+d*.29,1.52,.15)
    }
    for(let k=-2;k<=2;k++)box(edge,x+k*w*.23,h/2,z,.48,h,d+.18)
    box(edge,x,h,z,w+.51,.58,d+.42)
    box('#534e49',x,h+.32,z,w-.68,.17,d-.66)
    box('#9e9a91',x-w*.15,h+1,z+1,w*.46,1.52,d*.42)
    if(i%3===1){
      cylinder(steel,x+4,h+1.2,z-3,2.7,2.4)
      cylinder('#8a5f43',x+4,h+3.7,z-3,3.6,3.1)
      put('spire',steel,x+4,h+5.79,z-3,4,1.25,4)
    }
    box(i%2?team.primary:'#b15a39',x,3.42,z+d/2+.65,w-.44,.27,1.54)
  }
  for(const side of [-1,1]){
    // Continue the cross streets all the way to the quay, with a service
    // lane behind the gate, setbacks for the bowl and room for the tailgate.
    // The last stretch between the ticket offices and the grandstand.
    box('#ada492',side*45,.006,43,39,.05,17)
    box('#c8b69a',side*45,.047,45,38,.052,4.5)
    for(const z of [39,50])for(let k=0;k<4;k++){
      const x=side*(32+k*6)
      box('#786c60',x,.48,z,4.3,.96,3.55)
      put('leaf','#416832',x,1.13,z,4.16,1.53,3.61)
      cylinder('#6b5844',x,2.49,z,.4,4.9)
      put('leaf','#3b7138',x,5,z,5.7,6+k%3,5.6)
    }
    box('#9e968b',side*40,.004,72,50,.051,41)
    box('#b8b2a4',side*86,-.063,34,21,.163,121)
    const X=side*98
    box(asphalt,X,-.015,36,5.7,.067,120)
    for(const z of [6,54])box(asphalt,side*121,.004,z,103,.046,6)
    for(const [i,z] of [-13,18,37,66,85].entries()){
      for(const [j,x] of [113,135,157].entries()){
        const k=(i*7+j*3+team.index+Number(side>0))%13
        block(side*x,z,18,15.5,2+Math.floor(k*(dense?.52:.24)),k)
      }
      for(const x of [102,124,146,171]){
        cylinder('#544635',side*x,2.4,z,.5,4.8)
        put('leaf',i%2?'#426338':'#366047',side*x,5,z,6,7.1,6)
      }
    }
    for(let i=0;i<6;i++){
      const z=39+9*i
      for(const x of [56,63]){
        cylinder('#725843',side*x,2,z,.48,4)
        put('leaf',i%2?'#41603b':'#578245',side*x,4.4,z,6,6.1+i%3,6)
      }
      box('#b6aa95',side*59.5,.005,z,2.25,.055,9)
    }
    for(const [i,z] of [115,130,145].entries()){
      for(const [j,x] of [34,86,109,130,151].entries()){
        const h=5.4+3.05*((team.index+i+j*j+Number(side>0))%4)
        const w=j?16:13,paint=walls[(i+j+team.index)%3]
        box(paint,side*x,h*.5,z,w,h,12.6)
        box('#575356',side*x,h,z,w+.27,.38,13)
        box('#9c9893',side*x+2,h+.57,z+1,3.5,.9,4.7)
        fronts?.block(side*x,z,w,h,12.6,i*3+j,0,true)
        for(const e of [-1,1])box('#b49b7c',side*x+e*(w*.5-.11),h*.5,z,.34,h,12.94)
        box('#3d454b',side*x,h+.22,z,w-.48,.13,12)
        box(team.primary,side*x,3.02,z+6.75,w-.67,.31,1.35)
      }
      for(const x of [16,22,119]){
        cylinder('#74583b',side*x,2.2,z,.48,4.4)
        put('leaf',i%2?'#426338':'#366047',side*x,4.11,z,6,6.94,6)
      }
    }
    box('#464e56',side*98,-.014,130,5.7,.065,48)
    box('#414851',side*122,.004,156,108,.04,7)
    for(let k=0;k<14;k++){
      const x=side*(78+k*7)
      box(white,x,.035,156,2.52,.017,.09)
    }
    if(!bridge){
      // The next city block has the same street centre as downtown.
      box(asphalt,side*107,-.009,187,8,.06,57)
      for(let i=0;i<3;i++){
        for(const [j,x] of [89,124,147,166].entries()){
          const k=team.index+i*5+j+Number(side>0)
          block(side*x,170+i*17,j<3?18:15,13.5,2+k%(dense?7:3),k)
        }
      }
    }
    box('#457444',side*15,-.038,130,20,.18,43)
    box('#bda591',side*15,.067,130,22,.045,2)
    for(let i=0;i<5;i++){
      const z=116+7*i
      put('leaf','#2d5b37',side*8,.58,z,2,1.37,4)
      box('#805132',side*10,.47,z,1.12,.72,3.45)
    }
  }
  // Tree-lined fan promenade meets the crossing at Gate A.
  box('#b09b82',0,.016,131,8,.064,49)
  for(let i=0;i<16;i++){
    box('#948269',0,.052,108+i*3,8,.014,.084)
    if(i%2)for(const s of [-1,1]){
      cylinder(steel,s*3.7,1.83,108+i*3,.12,3.66)
      put('lit','#fce6ba',s*3.7,3.74,108+i*3,.43,.3,.43)
      box(team.primary,s*3.28,2.53,108+i*3,.78,1.57,.04)
    }
  }
  box('#ad9d86',0,.041,154,129,.061,3.34)
  // Curb ramps and low guide lights along the pedestrian boulevard.
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const x=s*(7+j*8)
      box('#e1c897',x,.087,155.24,1.18,.03,.44)
      cylinder(steel,x,.46,155.24,.134,.79)
      put('lit','#ffdfae',x,.83,155.24,.17,.097,.17)
    }
    for(const z of [119,133,147]){
      box(steel,s*4.43,.36,z,.77,.45,2.44)
      for(let i=-1;i<=1;i++)box('#bc8958',s*4.43+i*.22,.615,z,.184,.06,2.58)
      box('#9b6b48',s*4.78,.85,z,.08,.44,2.5)
    }
  }
  // A real cross street joins the central walk to the two arterial roads.
  box(asphalt,0,-.01,159.5,134,.062,6)
  for(let i=-10;i<=10;i++)if(i)box(white,i*6,.039,159.5,2.7,.015,.105)
  for(let j=-3;j<=3;j++)box(white,j,.04,159.5,.46,.017,5.72)
}

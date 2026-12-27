import {district} from './data/districts.js'
import {streetDesign,masonry} from './gatehouse.js'

const iron='#152737',cream='#f8edca',cedar='#975633',honey='#dba25b',gold='#ffce72'
function drinks({box,cylinder},x,y,z){
  for(const s of [-1,1]){
    cylinder(s>0?'#db482d':'#f3c252',x+s*.23,y+.112,z+s*.24,.14,.224)
    cylinder(cream,x+s*.23,y+.23,z+s*.24,.145,.017)
    cylinder('#385271',x+s*.23,y+.284,z+s*.24,.016,.12)
  }
  cylinder(cream,x,y+.023,z,.31,.035)
  box('#c87837',x,y+.078,z,.225,.086,.126)
  box('#a33719',x,y+.11,z,.236,.052,.056)
}

export function diningDeck(team,{root,box,beam,put,sign,cylinder,fan,lettering}){
  const {wall,edge}=streetDesign(team),label=district(team).sign
  const {face,done}=masonry(root,team)
  for(const z of [62,74,86])face(-40.96,4,z,11.9,7.97,Math.PI/2)
  box(iron,-46,8.19,62,10.34,.12,12.1)
  for(let j=0;j<30;j++)box(j%2?'#aa7652':'#b88259',-46,8.27,56.2+j*.4,10.1,.05,.39)
  // Sheltered service counter, stocked back bar and slatted cedar pergola.
  box(wall,-50.76,9.94,62,.53,3.41,11.9)
  face(-50.46,9.94,62,11.9,3.41,Math.PI/2)
  for(const z of [56.44,67.56])for(const x of [-50.3,-46.42])
    box(iron,x,10.05,z,.18,3.59,.18)
  for(const z of [59.94,64.06])box(iron,-50.3,10.05,z,.18,3.59,.18)
  for(const x of [-50.3,-46.42])box(iron,x,11.78,62,.16,.23,11.88)
  for(let k=0;k<23;k++)box(cedar,-48.46,11.94,56.27+k*.524,5.32,.22,.19)
  box(iron,-48,8.85,62,.86,1.16,9)
  box(honey,-47.92,9.48,62,1.1,.12,9.22)
  for(let j=0;j<21;j++)box(cedar,-47.55,8.86,57.78+j*.42,.121,1,.38)
  for(const z of [58.74,65.26]){
    for(const y of [9.47,10.29]){
      box(iron,-50.16,y,z,.56,.088,2.94)
      for(let k=0;k<9;k++){
        const paint=[cream,'#236850','#9f441c','#6c9398'][k%4]
        cylinder(paint,-50.07,y+.21,z+(k-4)*.29,.14,.33)
        cylinder(paint,-50.07,y+.435,z+(k-4)*.29,.077,.134)
      }
      put('lit',gold,-50.05,y-.048,z,.43,.049,2.88)
    }
  }
  sign(-50.19,10.36,62,3.46,1.08,Math.PI/2,lettering(label.toUpperCase()+'   /   CLUB',iron,gold),true)
  for(const z of [57.68,60.27,63.73,66.32]){
    cylinder(iron,-48.22,11.34,z,.047,.9)
    put('spire',iron,-48.22,10.87,z,.68,.35,.68)
    put('lit',gold,-48.22,10.7,z,.42,.075,.42)
  }
  fan(-49.18,8.31,59.1,1,false,Math.PI/2)
  fan(-49.14,8.31,64.84,3,false,Math.PI/2)
  fan(-46.91,8.31,59.28,5,false,-Math.PI/2)
  fan(-46.91,8.31,64.28,9,false,-Math.PI/2)
  // A steel safety rail, integrated planters and festoon lighting.
  for(const x of [-41.18,-46.25])for(const z of [56.24,67.74])
    cylinder(iron,x,9.76,z,.129,3.06)
  for(const z of [56.24,67.74]){
    for(const y of [8.84,9.39])box(iron,-45.82,y,z,9.33,.074,.076)
    for(let j=0;j<8;j++)cylinder(iron,-41.18-j*1.27,8.85,z,.054,1.09)
  }
  for(const y of [8.84,9.39])box(iron,-41.18,y,62,.077,.081,11.53)
  for(let j=1;j<=8;j++)cylinder(iron,-41.18,8.85,56.24+j*1.28,.063,1.09)
  const height=j=>11.29-.56*Math.sin(j*Math.PI/14)
  for(let j=0;j<14;j++){
    const z=56.24+11.5*j/14
    beam(iron,[-41.18,height(j),z],[-41.18,height(j+1),z+11.5/14],.036)
    put('lit','#fff0bd',-41.18,height(j)-.108,z,.114,.18,.114)
  }
  for(const z of [56.93,62,67.07]){
    box(iron,-41.54,8.55,z,.58,.5,1.22)
    for(let j=0;j<4;j++)put('leaf',j%2?'#3b6340':'#476c34',-41.54,8.93,z-.42+.28*j,.54,.63,.54)
  }
  for(let j=0;j<3;j++){
    const z=58.25+j*3.73
    cylinder(iron,-43.69,8.79,z,.118,.99)
    cylinder(iron,-43.69,8.348,z,.6,.073)
    cylinder(edge,-43.69,9.322,z,1.56,.12)
    drinks({box,cylinder},-43.69,9.38,z)
    for(const s of [-1,1]){
      fan(-43.69+s*.35,8.31,z+s*1.06,8+2*j+s,j===2,s>0?Math.PI+.32:.32)
    }
  }
  done()
}

export function suiteLounge(team,x,y,{box,cylinder,put}){
  for(const s of [-1,1]){
    const mid=x+s*5
    box('#232e39',mid,y+.22,36.08,4.86,.026,3.92)
    box(team.primary,mid,y+.237,36.08,4.57,.025,3.64)
    for(let j=-1;j<=1;j++){
      box('#ba7850',mid+j*1.23,y+.86,36.66,1.186,.165,.84)
      box('#dfa877',mid+j*1.23,y+1.34,37.131,1.18,.85,.18,0,.118)
    }
    for(const v of [-1,1]){
      box(cedar,mid+v*2,y+.84,36.92,.237,.94,1.32)
      box(iron,mid+v*2.27,y+2,39.57,.235,3.95,.3)
      put('lit',gold,mid+v*2.27,y+2.06,39.39,.13,3.52,.074)
    }
    drinks({box,cylinder},x+s*4.6,y+1.25,35)
    for(let j=0;j<9;j++)
      box(j%2?honey:cedar,mid+(j-4)*.417,y+2,39.68,.35,3.72,.22)
    cylinder(iron,mid,y+3.74,35.6,.045,.77)
    cylinder(iron,mid,y+3.31,35.6,.72,.258)
    put('lit',cream,mid,y+3.18,35.6,.63,.07,.63)
  }
  box(iron,x,y+2.36,39.76,5.46,3.08,.102)
  for(let i=0;i<13;i++)box(cedar,x,y+4.045,32.28+i*.62,16.6,.134,.56)
  for(const z of [33.22,36.84,39.31])put('lit','#ffe5ae',x,y+3.956,z,15.9,.044,.117)
}

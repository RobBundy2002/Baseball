import {pressHonors} from './press-honors.js'
import {streetFronts} from './street-fronts.js'
import {district} from './data/districts.js'
import {player} from './player.js'
import {parkApproach} from './park-approach.js'
import {heritage,rivalry,rival} from './data/heritage.js'
import {diningDeck,suiteLounge} from './club-terrace.js'
import * as T from 'three'
import {roadCars} from './road-cars.js'
import {parkingLot} from './lot.js'
import {plazaFans} from './plaza-fans.js'
import {canvasTex} from './ground.js'
import {fence,harbor,bayAngle} from './data/parks.js'

const ivory='#fff3d6',steel='#162939',gold='#edbb61'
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
export function districtLife(team,{root,box,beam,cylinder,put,sign,night,sunset}){
  const {primary:hue,secondary:trim,index}=team
  const motion=[]
  const ball=(color,x,y,z,w,h=w,d=w)=>put('globe',color,x,y,z,w,h,d)
  const fan=plazaFans(root,team)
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
  const {palette}=district(team)
  const tones=palette==='glass'?['#707e8c','#9f9a89','#5c7183','#abb4b9']:
    palette==='bay'||palette==='sand'?['#c89070','#e3c595','#73a39b','#fbdbb1']:
    ['#7e4237','#975842','#b27150','#b19678']
  const fronts=streetFronts(root,team,tones,palette,night,sunset,1024)
  parkApproach(team,{box,cylinder,put,sign,lettering,fronts})
  // Park approaches and side streets fill the gap between the two districts.
  box('#484f56',0,-.016,101,360,.061,10)
  for(let x=-165;x<165;x+=6)if(Math.abs(x)>4&&Math.abs(Math.abs(x)-70)>5)box(ivory,x,.021,101,2,.014,.1)
  for(let i=-4;i<=4;i++)box(ivory,0,.023,101+i,4,.015,.48)
  for(const s of [-1,1]){
    for(const [x,width] of [[-138,74],[-84.5,21],[0,132],[84.5,21],[138,74]])box('#aeaaa0',x,.045,101+s*5.85,width,.18,1.69)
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
    box('#484f56',side*70,-.016,48,8,.052,96)
    for(const [i,z] of [-25,-10,18,34,66,83].entries()){
      const x=side*86,h=7+(i+4+index)%5*2
      box('#925749',x,h/2,z,18,h,13)
      box('#78818a',x,h,z,18.2,.35,13.1)
      box('#575454',x,h+.27,z,17.32,.26,12.25)
      box('#98897b',x+side*3,h+1,z,7,1.45,4.71)
      box(hue,x-side*9.6,3,z,1.7,.35,12.81)
      for(let k=-2;k<=2;k++)box('#bb9476',x,h*.5,z+2.83*k,18.4,h,.56)
      fronts.block(x,z,18,h,13,i+team.index,0,true)
      box('#d3bd9e',x,h-.56,z,18.36,.24,13.42)
      for(const e of [-1,1]){
        box('#604c40',x+e*7.9,h*.5,z,.55,h,13.32)
        cylinder('#525d65',x+e*2,h+.8,z-3,1.65,1.09)
      }
    }
    for(let i=0;i<4;i++){
      const x=side*(6+i*6)
      box('#42643f',x,-.02,111,7,.15,7)
      cylinder('#705333',x,2,111,.4,4)
      put('leaf','#40713f',x,4.2,111,5,6,5)
    }
  }
  fronts.finish()
  const parked=roadCars(root,true,night,true,team.id==='NY')
  for(let i=0;i<8;i++){
    const x=-20+i*5
    if(Math.abs(x)>3)box(ivory,x,.021,86,.08,.03,15)
    if(x===-5||x===0)continue
    for(const s of [-1,1]){
      if((i+s)%3===0)continue
      parked.put((i+2+s)%6,x+2.5,.035,86+4*s,s===1?Math.PI:0)
      box('#333a43',x+2.5,.021,86+4*s,1.92,.011,4.26)
    }
  }
  // West concourse. Shopfronts face east onto the plaza.
  diningDeck(team,{root,box,beam,put,sign,cylinder,fan,lettering})
  box('#bcaa90',-36,.01,77,29,.08,45)
  for(let k=0;k<3;k++){
    const z=62+12*k
    box(k===1?'#824332':'#9d5538',-46,4,z,10,8,11.9)
    box(steel,-46,8,z,10.5,.36,12)
    for(const s of [-1,1]){
      box(steel,-40.77,4,z+s*5.8,.33,8,.28)
      box(gold,-40.59,5.93,z+s*5.8,.11,1.95,.14)
    }
    for(const y of [.28,3.83,5,7.56])box(steel,-40.67,y,z,.56,.13,11.69)
    for(let n=-2;n<=2;n++){
      box('#284657',-40.9,2,z+n*2,.22,3.7,1.84)
      box(steel,-40.75,3.12,z+n*2,.12,.104,1.94)
      put('lit','#ffda8a',-40.69,3.54,z+n*2,.08,.063,1.65)
      if(!k){
        box(n%2?ivory:hue,-40.68,2,z+n*2,.11,1.25,.93)
        box(n%2?ivory:hue,-40.68,2.4,z+n*2,.11,.49,1.53)
        sign(-40.6,2,z+n*2,.66,.66,Math.PI/2,lettering(String(21+n),n%2?hue:ivory,n%2?ivory:hue,true))
      }else{
        // Open service hatches with draught handles and stacked cups.
        box(steel,-40.74,1.73,z+n*2,.11,2.6,1.83)
        box('#a96033',-40.57,.6,z+n*2,.86,1.2,1.98)
        box(ivory,-40.42,1.22,z+n*2,1.21,.094,2)
        for(let m=0;m<4;m++){
          const u=z+n*2+(m-1.5)*.295
          cylinder(m%2?'#b13429':'#eda84b',-40.32,1.397,u,.16,.26)
          cylinder(ivory,-40.32,1.536,u,.168,.025)
        }
        box('#cf8949',-40.62,2.64,z+n*2,.33,.23,1.48)
        for(let j=0;j<4;j++)box(steel,-40.41,2.64,z+n*2+(j-1.5)*.37,.11,.08,.245)
      }
    }
    // The queue occupies the lane between the service hatch and the tables.
    if(k)for(let row=0;row<5;row++){
      fan(-39.21+row*.77,.051,z+.12*Math.sin(row*4),row,false,-Math.PI/2,'queue',row)
    }
    for(let i=0;i<16;i++)box(i%2?ivory:hue,-39.8,4.18,z-5.61+i*.75,2.8,.22,.75,0,0,-.18)
    sign(-40.8,6.25,z,10.8,1.81,Math.PI/2,lettering([team.nickname.toUpperCase()+' SHOP','NINTH INNING • GRILL','THE BULLPEN TAP'][k],steel,gold))
    for(const s of [-1,1]){
      const x=-35,a=z+s*2.68
      cylinder(steel,x,.56,a,.1,1);cylinder('#cb9460',x,1.05,a,2,.13)
      cylinder(steel,x,1.79,a,.065,1.55);put('spire',s<0?hue:ivory,x,2.68,a,3.68,.74,3.68)
      for(const side of [-1,1]){
        const u=x+.54*side
        cylinder(ivory,u,1.136,a,.37,.028)
        cylinder('#76412b',u,1.18,a,.221,.08)
        ball('#db8b37',u,1.24,a,.248,.12,.235)
        cylinder(hue,u,1.231,a+.32,.118,.22)
        cylinder(ivory,u,1.345,a+.32,.131,.013)
        fan(x+side*1.33,.044,a+side*.31,k+side,false,-1.84*side)
      }
    }
  }
  box(steel,-42,11.4,74,.8,6.3,11)
  sign(-41.54,11.4,74,10.4,5.86,Math.PI/2,tv,true)
  for(let j=0;j<7;j++){
    const x=-31.62+(j*5%7)*.56,z=60+j*4.26
    for(const s of [-1,1])fan(x+s*.63,.044,z+s*.21,j,j%4===0&&s===1,-1.89*s)
  }
  // The autograph table on the shop plaza faces the entrance lane.
  box(hue,-26, .48,73,1.04,.96,2.48)
  box(ivory,-26,.98,73,1.11,.09,2.58)
  sign(-25.45,.54,73,2.31,.53,Math.PI/2,lettering('AUTOGRAPHS',hue,ivory))
  parkingLot(team,{root,put,box,beam,cylinder,sign,fan,motion,parked})
  parked.finish()
  // A fictional ring of honor. Never reuse an active uniform number.
  const used=new Set(team.roster.map(p=>+p.number))
  const archive=heritage[team.id],honors=[]
  const plaza=new T.Group(),gallery=new T.Group()
  plaza.name='Founders court'
  gallery.name='Hall of Fame court'
  root.add(plaza,gallery)
  const bronze=new T.MeshStandardMaterial({color:'#a57944',metalness:.42,roughness:.47,side:T.DoubleSide})
  function statue({x,z,name,num,person},i,dispose){
    const actor=player(team,true,['pitch','bat','glove'][i],person??{
      id:'honor-'+team.id+i,number:num,staff:true,name,lastName:name,bats:'R',throws:'R',
      model:i===2?'woman':'man',height:74,weight:198
    })
    actor.pose(2.4,[{wind:.41},{swing:.08},{receive:{x:.66,y:1.62,z:.44},reach:.88,live:true}][i])
    actor.root.updateMatrixWorld(true)
    const positions=[],indices=[],p=v()
    actor.root.traverseVisible(o=>{
      if(!o.isMesh||o.geometry.type==='CircleGeometry'||!o.material.visible)return
      const offset=positions.length/3,geometry=o.geometry
      const count=geometry.attributes.position.count
      for(let j=0;j<count;j++){
        o.getVertexPosition(j,p).applyMatrix4(o.matrixWorld)
        positions.push(p.x,p.y,p.z)
      }
      const index=geometry.index
      for(let j=0;j<(index?.count??count);j++)indices.push(offset+(index?index.getX(j):j))
    })
    dispose(actor.root)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const cast=new T.Mesh(geometry,bronze)
    geometry.rotateY([.31,-.38,-.24][i])
    geometry.computeBoundingBox()
    const bounds=geometry.boundingBox,scale=person?Math.min(3.12/bounds.getSize(v()).y,3.8/bounds.getSize(v()).x):i===1?1.93:1.59
    cast.scale.setScalar(scale)
    cast.position.set(x-scale*(bounds.min.x+bounds.max.x)*.5,1.41-scale*bounds.min.y,z-(person?scale*(bounds.min.z+bounds.max.z)*.5:0))
    cast.castShadow=true;cast.receiveShadow=true
    return cast
  }
  // Each league owns its own court. Show three casts at a time to bound
  // geometry and texture memory in long-running leagues.
  const members=team.universeCity?.retired?.slice().reverse()??[]
  const bays=Math.min(3,members.length)
  const spot=n=>({x:42+(n%3)*4.6,z:64})
  for(let n=0;n<bays;n++){
    const {x,z}=spot(n)
    for(const [color,y,w,h,d] of [
      ['#b6ab95',.13,3.78,.24,3.42],['#736859',.31,3.44,.12,3.08],
      ['#223135',.81,3.1,.88,2.76],[gold,1.28,3.21,.06,2.86],['#b6ab95',1.36,3.32,.1,2.96]
    ])box(color,x,y,z,w,h,d)
    for(const side of [-1,1]){
      cylinder(steel,x+side*1.59,.32,z+1.48,.18,.18)
      put('lit','#ffdc95',x+side*1.59,.42,z+1.48,.14,.05,.14)
    }
  }
  let selected=0,shown=-1
  root.userData.focusMonument=n=>{
    selected=n
    return spot(n)
  }
  // The camera above first can be close to the plaza while pointing the
  // opposite way. Never bake bronze player meshes for an offscreen court.
  const court=new T.Sphere(v(40,3,64),17)
  const clip=new T.Matrix4(),frustum=new T.Frustum()
  root.userData.visitMonuments=(camera,dispose,canBuild=true)=>{
    camera.updateMatrixWorld()
    const nearby=camera.position.distanceToSquared(court.center)<72**2
    const visible=nearby&&frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(court)
    gallery.visible=plaza.visible=visible
    if(!visible||!canBuild)return
    if(!plaza.children.length)honors.forEach((honor,i)=>plaza.add(statue(honor,i,dispose)))
    if(!bays)return
    const first=Math.min(Math.floor(selected/3)*3,members.length-bays)
    if(first===shown)return
    shown=first
    for(const child of [...gallery.children]){
      if(child.material===bronze){child.geometry.dispose();child.removeFromParent()}
      else dispose(child)
    }
    for(let j=0;j<bays;j++){
      const n=first+j,person=members[n],{x,z}=spot(n)
      const pose=person.pos===9?0:[0,3,4,5].includes(person.pos)?2:1
      const cast=statue({x,z,person},pose,dispose)
      cast.name='Hall of Fame · '+person.name
      const plaque=canvasTex(1024,288,(c,w,h)=>{
        c.fillStyle='#101f26';c.fillRect(0,0,w,h)
        c.strokeStyle=c.fillStyle='#f4cc83';c.lineWidth=5;c.strokeRect(10,10,w-20,h-20)
        c.textAlign='center';c.font='bold 40px Barlow, sans-serif'
        c.fillText('HALL OF FAME    •    CLASS OF '+(person.inducted??person.retired),w/2,76,w-64)
        c.fillStyle=ivory;c.font='bold 83px Georgia, serif'
        c.fillText(person.name,w/2,169,w-85)
        c.fillStyle='#f4cc83';c.font='bold 48px Barlow, sans-serif'
        c.fillText(team.nickname.toUpperCase()+'    /    #'+person.number,w/2,241,w-64)
      })
      gallery.add(cast,sign(x,.81,z+1.392,2.86,.8,0,plaque))
    }
  }
  used.add(archive.number)
  const names=['LOWELL','VALE','PAIGE','SANTOS','KIM','HARPER','NASH','BANKS','MONROE','COLE','VEGA','HART','BELL']
  for(let i=0;i<3;i++){
    const x=29+i*4,z=64-Math.abs(i-1),name=i===1?archive.legend.split(' ').at(-1).toUpperCase():names[(index*3+i)%names.length]
    let num=11+(team.seed+i*17)%79
    while(used.has(num))num=num%99+1
    if(i===1)num=archive.number
    used.add(num)
    honors.push({x,z,num,name})
    const stone='#b6ab95'
    box(stone,x,.116,z,3.38,.23,3)
    box('#827767',x,.298,z,3.1,.134,2.76)
    box('#303637',x,.804,z,2.73,.916,2.41)
    box('#9d875d',x,1.262,z,2.83,.061,2.51)
    box(stone,x,1.347,z,2.97,.127,2.63)
    const plate=canvasTex(768,224,(c,w,h)=>{
      c.fillStyle='#192526';c.fillRect(0,0,w,h)
      c.strokeStyle=c.fillStyle='#eec588'
      c.lineWidth=4;c.strokeRect(10,10,w-20,h-20)
      c.textAlign='center';c.font='bold 86px Georgia, serif'
      c.fillText(num+'   '+name,w/2,108,w-72)
      c.font='bold 34px Barlow, sans-serif'
      c.fillText(['PITCHING','FOUNDING CAPTAIN   •   '+archive.year,'FIELDING'][i],w/2,176)
    })
    sign(x,.82,z+1.214,2.42,.706,0,plate)
    for(const side of [-1,1]){
      cylinder(steel,x+side*1.37,.27,z+1.32,.19,.203)
      put('lit','#ffdc95',x+side*1.37,.385,z+1.32,.139,.06,.139)
    }
  }
  // The winner of the local exhibition series displays the cup in the plaza.
  const derby=rivalry(team.id)
  let scores
  try{scores=JSON.parse(localStorage.getItem('slb:rivals:'+derby.clubs.slice().sort().join('-')))}catch{}
  if((scores?.[team.id]||0)>(scores?.[rival(team.id)]||0)){
    const X=24.9,Z=65
    box(steel,X,.81,Z,2.09,1.58,1.9)
    box(gold,X,1.62,Z,2.21,.13,2)
    sign(X,.91,Z+.97,2,.42,0,lettering(derby.trophy.toUpperCase(),steel,gold))
    for(const [y,w,h] of [[1.8,1.04,.18],[2.13,.35,.68],[2.57,.88,.26],[2.84,1.26,.39],[3.12,1.44,.17]])cylinder(gold,X,y,Z,w,h)
    for(const side of [-1,1]){
      beam(gold,[X+side*.65,3.03,Z],[X+side*.95,3.03,Z],.106)
      beam(gold,[X+side*.95,3.03,Z],[X+side*.84,2.62,Z],.106)
      beam(gold,[X+side*.84,2.62,Z],[X+side*.29,2.39,Z],.106)
    }
  }
  box(steel,0,26.08,33.1,16,6.18,3.7)
  sign(0,25.77,31.19,13.9,2.56,Math.PI,lettering(team.nickname.toUpperCase(),steel,gold))
  // Broadcast booth between the suites. The retired numbers sit on its roof.
  pressHonors(team,honors,{put,box,beam,sign,night,motion})
  box(steel,0,29.26,34.31,15.8,.41,5.1)
  box(steel,0,32.36,34.31,16.2,.33,5.52)
  box('#1d3443',0,30.78,36.78,15.8,3.03,.27)
  box(steel,0,29.87,32.11,15.76,.8,.21)
  box(hue,0,30.16,31.96,15.76,.14,.12)
  box(gold,0,30.27,31.95,15.76,.043,.11)
  for(const s of [-1,1]){
    box(steel,s*7.78,30.81,34.31,.23,2.96,5.1)
    box(hue,s*7.77,30.81,31.71,.18,2.96,.15)
  }
  box('#855537',0,30.22,32.54,15.48,.16,.91)
  for(let j=-3;j<=3;j++){
    const x=j*2.12
    box(steel,x-1.01,30.81,31.97,.12,2.96,.12)
    box(steel,x+.46,30.54,32.6,.64,.41,.11)
    sign(x+.46,30.55,32.53,.56,.32,Math.PI,tv,true)
    put('lit',night?'#ffe1a6':'#fff0d4',x,32.07,32.27,1.68,.063,.17)
    for(let k=-1;k<=1;k++)box('#345064',x+.54*k,30.77,36.57,.46,2.21,.21)
    box(steel,x,31.61,36.38,1.63,.12,.31)
    put('lit',night?'#dda854':'#687c8c',x,31.48,36.39,1.45,.059,.19)
    fan(x,29.48,33.24,j+4)
    beam(steel,[x-.34,30.33,32.56],[x-.12,30.94,32.93],.04)
    ball('#101725',x-.12,30.94,32.93,.115)
  }
  // Place the whole caption in front of the fascia (z=31.25). The
  // floor projects beyond the windows and would clip a recessed sign.
  box(steel,0,29.45,31.43,8.08,.94,.58)
  sign(0,29.45,31.09,7.72,.78,Math.PI,lettering(team.id+'   /   PRESS BOX',steel,ivory))
  // Glass-fronted club boxes above the entrance, with a view of the infield.
  for(const x of [-16,16]){
    const y=26
    box(steel,x,20.88,36.86,17,10.2,6.1)
    for(let i=0;i<4;i++)box('#446579',x,17.2+i*2.15,36.9,17.3,1.42,6.25)
    box('#a37f56',x,y,36,17,.36,8);box(steel,x,y+4.3,36,17,.4,8.4)
    box('#4b3530',x,y+2,39.9,17,4,.25)
    suiteLounge(team,x,y,{box,cylinder,put})
    const glass=new T.Mesh(new T.BoxGeometry(16.8,3.9,.04),new T.MeshStandardMaterial({color:'#92d7ef',transparent:true,opacity:.15,depthWrite:false}))
    glass.position.set(x,y+2.14,32.14);root.add(glass)
    for(let k=-2;k<=2;k++)if(k)box(steel,x+k*4.18,y+2,32.12,.13,4,.14)
    for(const s of [-1,1]){
      box('#bb7544',x+s*5,y+.48,36.9,4,.62,1.23)
      box('#dba472',x+s*5,y+1,37.44,4,1.32,.32)
      cylinder(gold,x+s*4.6,y+.68,35,.13,1)
      cylinder(ivory,x+s*4.6,y+1.2,35,1.47,.1)
      for(let j=0;j<3;j++)fan(x+s*(1.3+j*2.44),y+.2,33.1+j%2*.63,j+index,j!==1,Math.PI+s*(j===1?-.67:.16))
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
  return (t,g)=>{
    const rush=g?.phase==='change'||root.userData.preview?.moment==='stretch'
    const goal=rush?1:g?.warming?.5:0
    root.userData.concessionRush=(root.userData.concessionRush||0)*.95+goal*.05
    for(const fn of motion)fn(t,g)
  }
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

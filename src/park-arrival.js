import * as T from 'three'
import {canvasTex} from './ground.js'
import {blueprint} from './park-venue.js'
import {masonry,upperHall,streetDesign} from './gatehouse.js'

export function approach(team,t){
  const plan=blueprint(team)
  const p=Math.max(0,Math.min(1,t))
  // Arc in over the district, drop between the trees and finish on the marquee.
  const turn=plan.side*((22+plan.bays*2.7)*(1-p)**1.66-3.3*p)
  const altitude=3.2+(20+plan.height*.23)*(1-p)**1.48
  return [new T.Vector3(turn,altitude,102-30*p),
    new T.Vector3(turn*.14,14.4-7.25*p,43),42-4*p]
}

// Street level is behind home plate. Each gate echoes the corresponding
// outfield landmark's roofline, bay spacing, masonry and tower profile.
export function entrance(team,{root,box,beam,cylinder,put,sign,night,glazing}){
  const {style,roof,bays,height,side,crown,wall:brick,edge}=streetDesign(team)
  const {face,done}=masonry(root,team)
  const industrial=['forge','bridge','garage'].includes(style)
  const arch=['arcade','clock','mission'].includes(style)
  const ivory='#f8e8cd',steel='#172b40',glass=night?'#75573c':'#427588'
  const {primary,secondary}=team
  const lit=(...args)=>put('lit',...args)
  // One instanced pool for each lamp on the plaza. Rain lengthens the
  // reflection toward the entrance camera as the pavement gets wetter.
  const glowMap=canvasTex(128,128,c=>{
    const glow=c.createRadialGradient(64,64,0,64,64,64)
    glow.addColorStop(0,'#fffffff2');glow.addColorStop(.31,'#ffffff62');glow.addColorStop(1,'#ffffff00')
    c.fillStyle=glow;c.fillRect(0,0,128,128)
  })
  const glassLight=new T.MeshBasicMaterial({map:glowMap,color:industrial?'#ffe3b1':arch?'#ffbf70':'#b8dbff',transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const lights=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),glassLight,16)
  lights.name='Gatehouse lamps';lights.count=0;lights.frustumCulled=false
  root.add(lights)
  const matrix=new T.Matrix4()
  const lamps=[]
  function lamp(x,z){
    lights.setMatrixAt(lights.count++,matrix.makeScale(6,1,6).setPosition(x,.058,z))
    lamps.push([x,z])
  }
  box('#605f65',0,-.19,63,166,.35,64)
  box('#b3a596',0,.012,58,106,.055,35)
  for(let x=-49;x<=49;x+=3.5)box('#847d74',x,.045,59,.039,.013,33)
  for(let z=46;z<75;z+=3)box('#847d74',0,.045,z,101,.014,.039)
  for(let i=0;i<5;i++)box('#b4b3af',0,.113+i*.169,46.8-i*.51,39-i*.2,.173,5.72)
  box(steel,0,7.5,39,72,15,7)
  box(glass,0,8.5,42.85,64,14,.55)
  for(let x=-32;x<=32;x+=2)box(steel,x,8,43.2,.12,15,.22)
  for(let y=2;y<=15;y+=2.2)box(steel,0,y,43.2,64,.16,.21)
  box(primary,0,15.45,40.2,68,.66,7.6)
  box(ivory,0,15.84,40.2,68,.16,7.6)
  for(let j=0;j<32;j++)for(let row=0;row<6;row++)
    glazing?.front(glass,-31+j*2,3.1+row*2.2,43.154,1.93,2.14)
  upperHall(team,{put,box,beam,cylinder,sign,night,face,glazing})
  const n=bays+2,pitch=29/n
  root.userData.gates=[]
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*pitch
    box(brick,x,4.21,44.3,.75,6.77,2.67)
    face(x,4.21,45.66,.75,6.77)
    box(steel,x,1.27,44.36,.95,.83,2.77)
    box(ivory,x,7.51,44.32,1.08,.34,2.73)
    if(i===n)continue
    const mid=x+pitch*.5
    root.userData.gates.push(mid)
    box('#0c1424',mid,2.51,43.45,3.3,3.65,.17)
    box(steel,mid,4.24,44.35,3.25,.62,1.94)
    const marker=canvasTex(256,64,c=>{
      c.fillStyle=steel;c.fillRect(0,0,256,64)
      c.fillStyle='#ffeab3';c.textAlign='center';c.font='bold 44px Barlow,sans-serif'
      c.fillText('ENTRY  0'+(i+1),128,48,228)
    })
    sign(mid,4.24,45.36,2.33,.57,0,marker,true)
    for(const dx of [-1.23,1.23]){
      lit('#ffffc6',mid+dx,3.88,44.33,.055,.07,1.57)
      box('#263947',mid+dx,.95,44.58,.22,.175,1.62)
    }
    lit('#91e7c0',mid,4.46,43.66,.83,.16,.29)
    for(const s of [-1,1]){
      const dx=mid+1.51*s
      box(steel,dx,2.46,44.22,.17,3.2,1.66)
      box(glass,dx-s*.102,2.48,44.22,.06,2.88,1.37)
      box(ivory,dx-s*.166,2.12,44.72,.056,.67,.073)
    }
    if(arch){
      const v=j=>[mid+pitch*.47*Math.cos(j*Math.PI/10),4.78+2.1*Math.sin(j*Math.PI/10),45.64]
      for(let j=0;j<10;j++)beam(ivory,v(j),v(j+1),.31)
    }else if(industrial){
      for(const s of [-1,1])beam('#88a1ac',[mid,5.28,45.27],[mid+s*pitch/2,7.27,45.27],.184)
    }
    lit('#ffebaa',mid,4.59,45.23,3.12,.139,.21)
    cylinder(steel,mid,1.14,48.42,.18,1.41)
    cylinder(secondary,mid,1.75,48.42,.19,.11)
  }
  box(steel,0,9.92,44.54,31.06,4.85,3.44)
  for(const y of [7.51,12.31])lit(secondary,0,y,46.27,31.23,.16,.23)
  const marquee=canvasTex(1536,224,c=>{
    c.fillStyle=steel;c.fillRect(0,0,1536,224)
    c.fillStyle=primary;c.fillRect(0,0,186,224)
    c.fillStyle=ivory;c.textAlign='center'
    c.font='italic 900 112px sans-serif';c.fillText(team.id,90,151,146)
    c.font='900 82px "Barlow Condensed",sans-serif';c.fillText(team.stadium.toUpperCase(),869,119,1200)
    c.fillStyle='#efe2af';c.font='bold 34px sans-serif'
    c.fillText((team.city+'   /   '+team.state).toUpperCase().split('').join(' '),869,182,1210)
  })
  sign(0,9.94,46.31,30.86,4.5,0,marquee,true)
  const banners=[]
  const map=canvasTex(128,448,c=>{
    c.fillStyle=primary;c.fillRect(0,0,128,448)
    c.fillStyle=secondary;for(const y of [25,51,374,401])c.fillRect(0,y,128,13)
    c.fillStyle=ivory;c.font='italic 900 125px sans-serif';c.textAlign='center'
    for(let i=0;i<2;i++)c.fillText(team.id[i],62,206+i*121,107)
  })
  for(const s of [-1,1]){
    const x=s*18,h=16.3+(height-20)*.38+(s===side?2:0)
    box(brick,x,h/2,41.87,5.9,h,8.26)
    face(x,h/2,46.036,5.88,h)
    for(const d of [-1,1])face(x+d*2.98,h/2,41.87,8.23,h,d*Math.PI/2)
    for(const top of [1.3,h-.32,h-1.17])box(ivory,x,top,41.91,6.14,.23,8.45)
    for(let k=0;k<5;k++){
      const u=x+(k-2)*.85
      box(steel,u,h-2.58,46.09,.56,1.94,.2)
      lit(night?'#ffcb71':'#60829a',u,h-2.58,46.21,.36,1.62,.098)
    }
    box(steel,x,h+.1,41.88,6.56,.55,8.66)
    for(const d of [-1,1]){
      box(ivory,x+d*2.64,h/2,46,.19,h,.22)
      lit('#fff5bf',x+d*2.37,5,46,.102,8,.15)
    }
    if(roof==='peak'||roof==='gable')put('spire',primary,x,h+2,42,8,4,9)
    else if(roof==='step')for(let j=0;j<3;j++)box(steel,x,h+.85+j,42,5-j,1,7-j)
    else if(roof==='truss'){
      for(const z of [39.7,44]){
        for(const k of [-1,1]){
          beam(ivory,[x-k*2,h+.34,z],[x+k*2,h+2.85,z],.23)
          box(steel,x+k*2.1,h+1.59,z,.19,2.56,.19)
        }
      }
      box(steel,x,h+2.97,41.85,4.84,.32,4.91)
      lit(secondary,x,h+2.95,44.4,4.78,.13,.14)
    }
    else{
      for(const d of [-1,1])beam(steel,[x+d*2.86,h+.18,42],[x,h+3.21,42],.21)
      cylinder(steel,x,h+2.14,42,.22,4.4)
      lit(secondary,x,h+4.35,42,.32,.56,.32)
    }
    for(let k=0;k<4;k++){
      const dx=s*(23+k*4.2)
      box(brick,dx,7.5,42,1.12,15,4)
      face(dx,7.5,44.032,1.12,15)
      box(edge,dx,14.52,42.3,1.52,.48,4.39)
      if(k<3){
        const mid=dx+s*2.1
        for(const y of [4.85,9.35,13.85]){
          box(steel,mid,y,44.15,3.45,.27,2.24)
          box(night?'#dda664':'#598096',mid,y-1.9,43.51,3.03,3.48,.21)
          glazing?.front(night?'#dda664':'#598096',mid,y-1.9,43.636,2.99,3.44)
          box(steel,mid,y-1.9,43.65,.13,3.54,.12)
          box(steel,mid,y-.92,43.65,3.23,.16,.12)
          lit(night?'#ffe3a3':'#a6b7b9',mid,y-.19,45.13,3,.087,.094)
        }
        if(crown==='lodge'||crown==='steel')beam(ivory,[dx,9.39,44.79],[dx+s*4.2,13.78,44.79],.27)
      }
      for(let j=0;j<3;j++)lit('#ffe6a8',dx,3+j*3.77,44.05,.37,1.4,.143)
    }
    for(let i=0;i<4;i++){
      const X=s*(13.6+4*i),Z=53+6*i
      box(steel,X,.56,Z,5.5,1.04,3.4)
      for(const dx of [-1.5,1.5]){
        cylinder('#583a2a',X+dx,2.68,Z,.31,4.3)
        if(crown==='lodge'){
          for(let j=0;j<3;j++)put('needle',j%2?'#214239':'#254c37',X+dx,4.1+j*1.34,Z,3.72-j*.66,3.36,3.72-j*.66)
        }else{
          for(let j=0;j<5;j++){
            const a=1.257*j+dx
            put('leaf',['#30633f','#416d36','#548249','#274c31','#508145'][j],X+dx+Math.cos(a)*.75,4.82+j*.44,Z+Math.sin(a)*.78,2.53,2.94,2.61,a)
          }
        }
      }
      cylinder(steel,X-s*3.1,2.52,Z,.16,5)
      lit('#fff4d0',X-s*3.1,5.23,Z,.55,.89,.55)
      lamp(X-s*3.1,Z)
    }
    box(steel,x,14.77,46.57,4,.113,.18)
    const banner=new T.Mesh(new T.PlaneGeometry(3.24,11,4,12),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    banner.position.set(x,9.22,46.58)
    root.add(banner);banners.push(banner.geometry.attributes.position)
  }
  done()
  root.userData.arrival=t=>approach(team,t)
  return ({phase,strength})=>{
    const wet=root.userData.wet||0
    lights.visible=(root.userData.night||0)+wet>.02
    glassLight.opacity=.43*(root.userData.night||0)+.22*wet
    if(lights.visible){
      lights.count=lamps.length
      if(wet>.02)for(const [x,z] of lamps){
        lights.setMatrixAt(lights.count++,matrix.makeScale(.52*wet,1,4.7*wet).setPosition(x,.061,z+1.6*wet))
      }
      lights.instanceMatrix.needsUpdate=true
    }
    for(const [j,position] of banners.entries()){
      for(let i=0;i<position.count;i++){
        const v=Math.floor(i/5)/12,u=i%5/4
        position.setZ(i,v*strength*(.46+.33*Math.sin(phase-v*8+u+j)))
        position.setX(i,3.24*(u-.5)+v*strength*.21*Math.cos(phase-v*5+j))
      }
      position.needsUpdate=true
    }
  }
}

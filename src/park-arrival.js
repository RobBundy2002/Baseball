import * as T from 'three'
import {canvasTex} from './ground.js'
import {blueprint} from './park-venue.js'

export function approach(team,t){
  const plan=blueprint(team)
  const p=Math.max(0,Math.min(1,t))
  const turn=plan.side*(13-p*17)
  return [new T.Vector3(turn,7.2-4.3*p,86-14*p),
    new T.Vector3(turn*.17,7.2-.69*p,43),37+3*p]
}

// Street level is behind home plate. Each gate echoes the corresponding
// outfield landmark's roofline, bay spacing, masonry and tower profile.
export function entrance(team,{root,box,beam,cylinder,put,sign,night}){
  const {style,roof,bays,height,side}=blueprint(team)
  const pine=['barn','lodge','silo'].includes(style)
  const industrial=['forge','bridge','garage'].includes(style)
  const arch=['arcade','clock','mission'].includes(style)
  const brick=pine?'#885537':industrial?'#80402f':arch?'#d9b677':'#374e65'
  const ivory='#f8e8cd',steel='#172b40',glass=night?'#75573c':'#427588'
  const {primary,secondary}=team
  const lit=(...args)=>put('lit',...args)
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
  const n=bays+2,pitch=29/n
  root.userData.gates=[]
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*pitch
    box(brick,x,4.21,44.3,.75,6.77,2.67)
    box(steel,x,1.27,44.36,.95,.83,2.77)
    box(ivory,x,7.51,44.32,1.08,.34,2.73)
    if(i===n)continue
    const mid=x+pitch*.5
    root.userData.gates.push(mid)
    box('#0c1424',mid,2.51,43.45,3.5,3.65,.17)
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
    lit('#ffebaa',mid,4.59,43.64,3.12,.139,.21)
    cylinder(steel,mid,1.32,48.42,.18,1.04)
    cylinder(secondary,mid,1.75,48.42,.19,.11)
  }
  box(steel,0,9.92,44.54,31.06,4.85,3.44)
  for(const y of [7.51,12.31])lit(secondary,0,y,46.27,31.23,.16,.23)
  const marquee=canvasTex(1536,224,c=>{
    c.fillStyle=steel;c.fillRect(0,0,1536,224)
    c.fillStyle=primary;c.fillRect(0,0,186,224)
    c.fillStyle=ivory;c.textAlign='center'
    c.font='italic 900 112px sans-serif';c.fillText(team.id,90,151,146)
    c.font='900 99px "Barlow Condensed",sans-serif';c.fillText(team.stadium.toUpperCase(),869,124,1260)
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
    box(steel,x,h+.1,41.88,6.56,.55,8.66)
    for(const d of [-1,1]){
      box(ivory,x+d*2.64,h/2,46,.19,h,.22)
      lit('#fff5bf',x+d*2.37,5,46,.102,8,.15)
    }
    if(roof==='peak'||roof==='gable')put('spire',primary,x,h+2,42,8,4,9)
    else if(roof==='step')for(let j=0;j<3;j++)box(steel,x,h+.85+j,42,5-j,1,7-j)
    else if(roof==='truss')for(const k of [-1,1])beam(ivory,[x-k*2,h+.34,44],[x+k*2,h+2.85,44],.23)
    else put('globe',secondary,x,h+.48,42,4.68,3,5)
    for(let k=0;k<4;k++){
      const dx=s*(23+k*4.2)
      box(brick,dx,7.5,42,1.12,15,4)
      for(let j=0;j<3;j++)lit('#ffe6a8',dx,3+j*3.77,44.05,.37,1.4,.143)
    }
    for(let i=0;i<4;i++){
      const X=s*(13.6+4*i),Z=53+6*i
      box(steel,X,.56,Z,5.5,1.04,3.4)
      for(const dx of [-1.5,1.5]){
        cylinder('#583a2a',X+dx,2.68,Z,.31,4.3)
        put('leaf',i%2?'#366942':'#3d795b',X+dx,5.49,Z,4,5.12,3.8)
      }
      cylinder(steel,X-s*3.1,2.52,Z,.16,5)
      lit('#fff4d0',X-s*3.1,5.23,Z,.55,.89,.55)
    }
    box(steel,x,14.77,46.57,4,.113,.18)
    const banner=new T.Mesh(new T.PlaneGeometry(3.24,11,4,12),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    banner.position.set(x,9.22,46.58)
    root.add(banner);banners.push(banner.geometry.attributes.position)
  }
  root.userData.arrival=t=>approach(team,t)
  return ({phase,strength})=>{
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

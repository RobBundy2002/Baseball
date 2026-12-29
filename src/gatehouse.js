import * as T from 'three'
import {district} from './data/districts.js'
import {canvasTex,random} from './ground.js'
import {blueprint} from './park-venue.js'

// The street elevation follows the local district. The pavilion blueprint
// supplies the structure, while the city supplies the finish and street name.
const materials={
  iron:['brick','#903e2b','#452c27','#b27854'],
  brick:['brick','#954431','#5e3029','#c28064'],
  north:['cedar','#986744','#37281d','#c5955f'],
  sand:['adobe','#ce884a','#a2623d','#e9ab72'],
  stone:['ashlar','#cbb592','#87786c','#e9d7b8'],
  glass:['metal','#456481','#172c44','#7697b0'],
  neon:['metal','#37334a','#0e1230','#65476a'],
  creole:['brick','#b9764d','#754236','#de996e'],
  bay:['metal','#456f78','#1d3c51','#8daab3']
}
export function streetDesign(team){
  const {palette,sign}=district(team)
  const plan=blueprint(team)
  const kind=plan.style==='brick'?'brick':palette
  const [finish,wall,mortar,edge]=materials[kind]
  const crown=palette==='neon'?'neon':palette==='creole'?'balcony':
    plan.style==='mission'?'mission':plan.style==='sail'||plan.style==='port'?'sail':
    ['barn','lodge'].includes(plan.style)?'lodge':
    plan.style==='bridge'||plan.style==='forge'||plan.style==='garage'?'steel':
    plan.style==='spire'||plan.style==='silo'?'deco':plan.style==='clock'?'clock':'hall'
  return {...plan,crown,finish,wall,mortar,edge,sign}
}

// Lay one tile of actual courses, aged board or folded metal into the UVs
// of a single batched draw, independent of the size of the facade.
export function masonry(root,team){
  const {finish,edge,wall,mortar}=streetDesign(team),rng=random(team.seed+223)
  const size=finish==='ashlar'?5:3
  const map=canvasTex(256,256,c=>{
    c.fillStyle=mortar;c.fillRect(0,0,256,256)
    const rows={brick:16,ashlar:8,adobe:2,cedar:14,metal:1}[finish]
    const cols={brick:8,ashlar:4,adobe:1,cedar:1,metal:16}[finish]
    const w=256/cols,h=256/rows
    for(let j=0;j<rows;j++)for(let k=-1;k<cols;k++){
      const x=(k+(j%2)*.5)*w,y=j*h
      c.fillStyle=wall;c.fillRect(x+1,y+1,w-1,h-1)
      c.fillStyle=edge;c.fillRect(x+1,y+1,finish==='metal'?3:w-1,finish==='metal'?h-1:1.6)
      c.fillStyle=rng()>.5?edge:mortar;c.globalAlpha=rng()*.42
      c.fillRect(x+1,y+1,w-1,h-1);c.globalAlpha=1
    }
    for(let j=0;j<1600;j++){
      c.fillStyle=j%2?edge:mortar;c.globalAlpha=rng()*.3
      c.fillRect(rng()*256,rng()*256,finish==='cedar'?3+rng()*27:2,finish==='metal'?12:1)
    }
    c.globalAlpha=1
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const points=[],uv=[],indices=[]
  function face(x,y,z,w,h,angle=0){
    const n=points.length/3
    for(const dx of [-w/2,w/2])for(const dy of [-h/2,h/2]){
      points.push(x+dx*Math.cos(angle),y+dy,z-dx*Math.sin(angle))
      uv.push((dx+w/2)/size,(y+dy)/size)
    }
    indices.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  function done(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map}))
    mesh.name='Gatehouse · '+finish
    root.add(mesh)
  }
  return {face,done}
}

const cream='#f3dfba',iron='#132737',zinc='#466275',bronze='#b98445'
export function upperHall(team,{put,box,beam,cylinder,sign,face,night,glazing}){
  const {crown,sign:street,wall,side,bays,height}=streetDesign(team)
  const light=night?'#fad88f':'#d6ba7b'
  const trim=crown==='sail'||crown==='hall'?cream:crown==='neon'?'#ff718e':bronze
  const glow=(...p)=>put('lit',...p)
  // Enclose the backs of the press booth and the suites. The 1.2 m
  // reveal keeps the masonry and roof clear of the field-facing cameras.
  box(iron,0,21.05,39.65,49,10.2,1.1)
  box(night?'#82573a':'#365972',0,20.99,40.26,48.9,9.95,.18)
  for(let j=-12;j<=12;j++){
    const x=j*2
    box(iron,x,21,40.43,.12,10.2,.23)
    if(j<12)for(let r=0;r<3;r++){
      const warm=night&&(j+r+12)%3!==1
      glazing?.front(warm?'#aa7143':'#365972',x+1,17.65+r*3.12,40.37,1.95,3.06)
    }
    if(Math.abs(j)%3!==0)glow(light,x+.89,18.11+(j+12)%3*2.96,40.4,1.42,.084,.1)
  }
  for(const y of [16.1,19.2,22.3,25.5])box(iron,0,y,40.53,49.1,.21,.51)
  for(const s of [-1,1]){
    box(wall,s*16,28.14,40.15,16.95,4.31,.43)
    face(s*16,28.14,40.389,16.95,4.3)
    box(iron,s*16,30.34,40.2,17.33,.35,.87)
    for(let j=0;j<6;j++){
      const x=s*(9.24+j*2.71)
      box(iron,x,28.16,40.52,1.94,2.7,.26)
      box(night?'#b6844e':'#456477',x,28.14,40.67,1.76,2.45,.13)
      glazing?.front(night?'#b6844e':'#456477',x,28.14,40.754,1.76,2.45)
      box(iron,x,28.6,40.75,1.84,.12,.12)
    }
  }
  box(wall,0,29.25,38.21,16,6.4,3.05)
  face(0,29.25,39.763,16,6.4)
  box(iron,0,32.54,37.97,16.64,.45,4.26)
  // The hour and minute hands point to first pitch.
  function clock(x,y,z,r){
    for(const [d,color,f] of [[0,iron,1.13],[.1,bronze,1.06],[.2,cream,1]])
      put('round',color,x,y,z+d,r*f*2,.16,r*f*2,0,Math.PI/2)
    const point=(a,k)=>[x+Math.sin(a)*r*k,y+Math.cos(a)*r*k,z+.34]
    for(let i=0;i<12;i++)beam(iron,point(i*Math.PI/6,.76),point(i*Math.PI/6,.94),r*.065)
    for(const [a,d] of [[(night?7:2)*Math.PI/6+.054,.56],[Math.PI/6,.76]])
      beam(iron,point(0,0),point(a,d),r*.084)
  }
  const name=canvasTex(1024,128,c=>{
    c.fillStyle=iron;c.fillRect(0,0,1024,128)
    c.fillStyle=cream;c.font='bold 77px "Barlow Condensed",sans-serif'
    c.textAlign='center';c.fillText(street.toUpperCase()+'  •  GATE',512,91,954)
  })
  box(iron,0,13.47,44.54,15.47,2.22,3.42)
  sign(0,13.47,46.31,15.3,1.91,0,name,true)
  for(const y of [12.4,14.51])box(trim,0,y,46.33,15.45,.16,.18)
  const arch=(x,y,z,r,h,w,color)=>{
    const point=n=>[x+r*Math.cos(Math.PI*n/18),y+h*Math.sin(Math.PI*n/18),z]
    for(let j=0;j<18;j++)beam(color,point(j),point(j+1),w)
  }
  const ridge=25.2+(height-20)*.26
  if(crown==='sail'||crown==='neon'){
    const profile=x=>20.99+(crown==='neon'?3.5:2.3)*Math.cos(x*.23+side*.62)
    const step=34/(bays+2)
    for(let j=0;j<bays+2;j++){
      const a=-17+j*step,b=a+step,y=profile(a),h=profile(b),slope=Math.atan2(h-y,b-a)
      box(crown==='sail'?cream:iron,(a+b)/2,(y+h)/2-2.02,44,Math.hypot(step,y-h)+.05,.31,6.8,0,0,slope)
      for(const f of [-1,1]){
        const end=[f===1?b:a,f===1?h-2:y-2,47.44]
        beam(zinc,[(a+b)/2,ridge-1,41.3],end,.095)
      }
      beam(iron,[(a+b)/2,16,41.3],[(a+b)/2,ridge,41.3],.22)
      for(let k=0;k<(crown==='neon'?3:1);k++)
        glow(k===1?'#69dff9':trim,(a+b)/2,(y+h)/2-2.02-.31*k,47.45,Math.hypot(step,y-h),.16,.18,0,0,slope)
    }
  }else if(crown==='lodge'||crown==='hall'){
    const peak=ridge+.67,stone=crown==='hall',base=20.25
    put('pediment',stone?wall:'#755638',0,base,43.06,30,peak-base,2.4)
    for(const s of [-1,1]){
      for(const z of [43.28,43.68])beam(z===43.28?iron:cream,[0,peak,z],[s*15.3,base-.1,z],.31)
      if(!stone)for(let i=1;i<=4;i++)beam(cream,[s*i*3,base,43.24],[s*i*3,base+(peak-base)*(1-i*.2),43.24],.22)
    }
    box(cream,0,base,43.13,31,.35,.78)
    if(stone)clock(0,base+2.06,43.39,1.52)
    const n=stone?6:4
    for(let j=0;j<n;j++){
      const x=(j/(n-1)-.5)*28
      cylinder(stone?cream:wall,x,18.01,43.02,.64,4.23)
      for(const y of [16.14,19.76])box(cream,x,y,43.02,.95,.35,.93)
    }
  }else if(crown==='mission'||crown==='clock'){
    const top=crown==='mission'?21.8:23.2
    box(wall,0,(top+16)/2,41.3,10,top-16,2)
    face(0,(top+16)/2,42.33,10,top-16)
    put('round',wall,0,top,41.3,9.97,2,9.97,0,Math.PI/2)
    arch(0,top,42.49,5,5,.48,cream)
    clock(0,top,42.51,2.75)
    for(const s of [-1,1])for(let i=0;i<2;i++){
      const x=s*(7.42+i*4.86)
      arch(x,18.6,42.2,2.41,2.54,.31,cream)
      for(const f of [-1,1])cylinder(cream,x+f*2.41,17.35,42.2,.37,2.51)
    }
  }else if(crown==='steel'){
    for(let i=-2;i<=2;i++)box(zinc,i*6.92,18.45,41.16,.53,5.9,.78)
    for(const y of [20.9,24.78]){
      beam(iron,[-17,y,41.6],[17,y,41.6],.39)
      for(let j=0;j<10;j++){
        const x=-17+j*3.4
        beam(cream,[x,y,41.6],[x+3.4,y+3.88,41.6],.19)
        beam(cream,[x+3.4,y,41.6],[x,y+3.88,41.6],.19)
      }
    }
    box(iron,0,28.66,41.65,34.5,.33,.67)
  }else if(crown==='balcony'){
    for(const y of [16.03,20.3,24.57]){
      box(iron,0,y,42.33,29.8,.33,3.95)
      for(let i=-12;i<=12;i++)cylinder(iron,i*1.21,y+.7,44,.094,1.36)
      box(cream,0,y+1.36,44,29.8,.14,.15)
      if(y<24)for(let i=-4;i<=4;i++)cylinder(iron,i*3.62,y+2.13,43.8,.23,4.26)
    }
  }else{
    for(let j=-4;j<=4;j++){
      const h=(5-Math.abs(j))*1.12+11.3
      box(iron,j*3.12,16+h*.5,41.16,2.92,h,1.66)
      for(const s of [-1,1])glow(light,j*3.12+s,16+h*.5,42.03,.17,h-.22,.11)
      box(trim,j*3.12,16+h,41.16,3.1,.35,1.83)
    }
  }
  // Ventilation louvers below the press booth roof.
  if(crown!=='deco'){
    box(iron,0,30.31,39.88,12,.23,.32)
    for(let i=-6;i<=6;i++)box(zinc,i*.89,31.29,39.84,.44,1.26,.23)
  }
}

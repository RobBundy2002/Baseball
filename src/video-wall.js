import {bearing,design,fence,cap} from './data/parks.js'

// Resolve the geometry against the same rear rail used by the bowl.
// Reserve a full bay at either end so no upper-deck canopy cuts the screen.
export function rearRail(team,i){
  const t=bearing(i),d=fence(team,t),x=d*Math.sin(t),z=-d*Math.cos(t)
  const rows=14+team.seed%3
  const k=(2.2+rows*.86)/Math.hypot(x,z+49)
  return [x+x*k,cap(team,i)+.2+rows*.51+.92,z+(z+49)*k]
}
function mount(team,a,w,h){
  const sin=Math.sin(a),cos=Math.cos(a)
  // Bearing a keeps the center of the video face on its original sightline.
  // The screen itself follows the chord of the occupied seating sections.
  const rails=Array.from({length:25},(_,i)=>rearRail(team,i))
  const across=([x,,z])=>x*cos+z*sin
  const bays=[]
  for(let i=0;i<24;i++){
    if(across(rails[i])<=w/2+4&&across(rails[i+1])>=-w/2-4)bays.push(i)
  }
  const span=rails.slice(bays[0],bays.at(-1)+2)
  const [x,,z]=span[0],[X,,Z]=span.at(-1)
  const yaw=Math.atan2(Z-z,X-x),s=Math.sin(yaw),c=Math.cos(yaw)
  const depth=Math.max(...span.map(([x,,z])=>x*s-z*c))
  const top=Math.max(...span.map(p=>p[1]))
  const radius=(depth+.53)/Math.cos(a-yaw)
  const point=(u,height,v=0)=>[radius*sin+(.9-v)*s+u*c,height,-radius*cos-(.9-v)*c+u*s]
  return {a,yaw,w,h,d:radius+.9,y:top+1.27+h/2,point,bays}
}

// Fill the space between a planar sign and the segmented back rail, including
// the two short returns. Clip each strip at the jambs, clear of the next bay.
export function signApron(team,layout,{panel,beam}){
  const {point,yaw=layout.a,bays,w}=layout
  const [x,,z]=point(0,0)
  const u=([X,,Z])=>(X-x)*Math.cos(yaw)+(Z-z)*Math.sin(yaw)
  const width=w/2+(layout.yaw==null?0:.89)
  for(const i of bays){
    const a=rearRail(team,i),b=rearRail(team,i+1),l=u(a),r=u(b)
    if(r<=-width||l>=width)continue
    const edge=t=>a.map((v,k)=>v+(b[k]-v)*(t-l)/(r-l))
    const L=Math.max(l,-width),R=Math.min(r,width)
    const A=edge(L),B=edge(R),C=point(R,B[1],0),D=point(L,A[1],0)
    panel('#485360',A,B,C,D)
    for(const [t,p,q] of [[L,A,D],[R,B,C]]){
      if(Math.abs(t)<width)continue
      panel('#283946',p,q,[q[0],0,q[2]],[p[0],0,p[2]])
      beam('#879096',p,q,.14)
    }
  }
}
export function boardLayout(team){
  const {angle,width}=design(team.id,team.historic)
  return mount(team,angle,width,width*.4)
}

// Each sponsor occupies a pair of adjacent bays with level rail caps.
// Align to the chord of that rail instead of building a separate pedestal.
export function signLocations(team){
  const right=design(team.id,team.historic).angle<0
  const starts=team.id==='VA'?[3]:team.index%3===0?(right?[16,18]:[6,4]):[right?17:5]
  return starts.map(i=>{
    const [x,y,z]=rearRail(team,i),[X,,Z]=rearRail(team,i+2)
    const a=Math.atan2(Z-z,X-x),sin=Math.sin(a),cos=Math.cos(a)
    const w=Math.hypot(X-x,Z-z)-.55,h=w/4.2
    const offset=([u,,v])=>u*sin-v*cos
    const d=Math.max(offset([x,y,z]),offset(rearRail(team,i+1)))+.41
    const shift=((x+X)*cos+(z+Z)*sin)/2
    const point=(u,height,v=0)=>[(d-v)*sin+(u+shift)*cos,height,-(d-v)*cos+(u+shift)*sin]
    return {a,w,h,d,y:y+h/2,point,bays:[i,i+1]}
  })
}
export function towerX(team){
  const {angle}=design(team.id,team.historic)
  if(team.id==='VA')return 107
  return Math.abs(angle)>.31?99:74
}
export function seating(team){
  const screen=boardLayout(team),ads=signLocations(team)
  const open=new Set([11,12,...screen.bays,...ads.flatMap(ad=>ad.bays)])
  // Only convert a corner with a full empty bay between it and any sign.
  const terrace=team.id==='VA'?undefined:[2,21,1,22].find(i=>![i-1,i,i+1].some(j=>open.has(j)))
  if(terrace!=null)open.add(terrace)
  return {screen,ads,open,terrace}
}

export function videoWall(team,layout,plan,{box,beam,put,night}){
  const {yaw:a,w,h,y,point}=layout
  const top=y+h/2,bottom=y-h/2,trim=team.secondary
  if(team.historic){
    for(const side of [-1,1]){
      const x=side*(w/2-1)
      box('#173a2b',...point(x,y/2,-.8),.84,y,1,-a)
      beam('#2f6045',point(x,bottom,-.8),point(-x,1,-.8),.46)
    }
    box('#13362c',...point(0,y),w+.9,h+.9,1.58,-a)
    box('#d8c29b',...point(0,top+.6),w+1.5,.31,2,-a)
    return
  }
  const timber=['lodge','barn'].includes(plan.style)
  const dock=['port','sail','bridge'].includes(plan.style)
  const stone=['clock','brick','mission','arcade'].includes(plan.style)
  const c=timber?'#785135':dock?'#d2d7d2':stone?'#964c3b':'#374758'
  const B=(color,u,v,r,width,height,depth)=>box(color,...point(u,v,r),width,height,depth,-a)
  const L=(color,u,v,r,t,s,depth)=>beam(color,point(u,v,r),point(t,s,r),depth)
  B('#0a1a2b',0,y,0,w+1.6,h+1.6,1.55)
  B('#182a37',0,bottom/2,-.36,w+2,bottom,.7)
  B('#50616b',0,bottom-.94,.06,w+2,.34,1.5)
  for(const k of [-1,1]){
    const x=k*(w/2+.68)
    B(c,x,top/2,-.42,stone?2.48:1.16,top+1.55,2.12)
    B(trim,x,y,.85,.24,h+.93,.2)
    // Signature light banks sit on the existing jambs, clear of the video
    // image, the flags and the Virginia skyline. The park drives them in
    // sync with the home-run fireworks.
    for(let j=0;j<plan.bays*2;j++){
      const u=(j+.5)/(plan.bays*2)
      const width=dock?.32:stone?.86:timber?.52:.42
      const col=j%2?trim:night?'#ffe5a0':'#fff0d7'
      put('festival',col,...point(x,y+(u-.5)*h,1.02),width,h/(plan.bays*2)*.71,.15,-a)
    }
    B('#637182',0,y+k*(h/2+.57),.7,w+.93,.43,.31)
    if(dock){
      B(c,x,top+3,0,.46,7.3,.52)
      for(let i=1;i<=3;i++)L(c,x,top+6,-.1,x*(1-i*.32),top+.68,.15)
    }else if(timber){
      L(c,x,top+.6,0,0,top+4.35,.65)
      L(c,x,bottom-4,.1,x*.65,bottom-.72,.54)
      L(c,x*.5,top+.58,0,x*.5,top+2.4,.37)
    }else if(stone){
      for(let j=0;j<3;j++)B('#dec19b',x,top+j*.54,0,3.35-j*.66,.51,2.4)
      for(let j=0;j<4;j++)B('#dec19b',x*.29,top+.95+j*.56,0,w*(.34-j*.05),.59,1.2)
    }else{
      for(let j=0;j<3;j++){
        const height=h+6-j*2
        B(team.primary,x+k*(j+1)*.63,y,0,.57,height,1.24)
        put('lit',night?'#f5deaf':trim,...point(x+k*(j+1)*.63,y,.68),.15,height-.4,.18,-a)
      }
    }
    B(c,x*.53,bottom/2,-.54,.7,bottom,1)
    L(c,x*.53,bottom-4,-.5,0,bottom-.72,.36)
  }
  // Continuous layered bezel with a recessed service gallery on the back.
  for(const side of [-1,1]){
    const x=side*(w/2+.14)
    B('#080e15',x,y,.87,.26,h+.44,.27)
    B('#92a4ae',x+side*.11,y,1.03,.058,h+.49,.064)
    B('#0a131b',0,y+side*(h/2+.16),.9,w+.31,.3,.22)
    B(trim,0,y+side*(h/2+.28),1.02,w+.47,.059,.06)
    for(let i=0;i<7;i++)B('#8a999d',x,y+h*(i/6-.5),1.05,.073,.073,.066)
  }
  const ribs=Math.ceil(w/3.4),pitch=w/ribs
  B('#223340',0,bottom-.28,-1.61,w+.83,.28,2.31)
  B('#6e8189',0,bottom+.86,-2.62,w+.86,.08,.08)
  B('#192635',0,top+.94,.04,w+.56,.18,1.94)
  for(let j=0;j<=ribs;j++){
    const x=-w/2+j*pitch
    B('#405364',x,y,-1.03,.19,h+.75,.48)
    B('#5f737e',x,bottom+.35,-2.62,.094,1.18,.094)
    if(j===ribs)continue
    L('#53626e',x,bottom,-1.12,x+pitch,top,.12)
    for(let k=0;k<3;k++)B('#132331',x+pitch*.5,bottom-.78-k*.12,.86,pitch-.08,.06,.17)
  }
  const n=Math.floor(w/2.4)
  for(let j=-n;j<=n;j++)put('lit',night?'#fff2ca':'#cad7d7',...point(j*1.17,top+.6,1),.62,.14,.15,-a)
}

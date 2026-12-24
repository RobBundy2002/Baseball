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
  const point=(u,height,v=0)=>[(d-v)*sin+u*cos,height,-(d-v)*cos+u*sin]
  const bays=[]
  let d=0,top=0
  const rails=Array.from({length:25},(_,i)=>rearRail(team,i))
  const across=([x,,z])=>x*cos+z*sin
  for(let i=0;i<24;i++){
    const ends=[rails[i],rails[i+1]]
    if(Math.min(...ends.map(across))>w/2+4||Math.max(...ends.map(across))< -w/2-4)continue
    bays.push(i)
    for(const [x,y,z] of ends){
      d=Math.max(d,x*sin-z*cos+1.32)
      top=Math.max(top,y)
    }
  }
  return {a,w,h,d,y:top+1.27+h/2,point,bays}
}
export function boardLayout(team){
  const {angle,width}=design(team.id)
  return mount(team,angle,width,width*.4)
}

export function signLocations(team){
  const {angle:a}=design(team.id),dir=Math.sign(a)||-1
  const angles=team.id==='VA'?[.548]:[-dir*.266]
  if(team.index%3===0&&team.id!=='VA')angles.push(Math.abs(a)<.16?dir*.46:-dir*.49)
  return angles.map(t=>mount(team,t,21.52,5.58))
}
export function towerX(team){
  const {angle}=design(team.id)
  if(team.id==='VA')return 51
  return Math.abs(angle)>.31?99:74
}
export function seating(team){
  const screen=boardLayout(team),ads=signLocations(team)
  const open=new Set([11,12,...screen.bays,...ads.flatMap(ad=>ad.bays)])
  return {screen,ads,open}
}

export function videoWall(team,layout,plan,{box,beam,put,night}){
  const {a,w,h,y,point}=layout
  const top=y+h/2,bottom=y-h/2,trim=team.secondary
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
  const n=Math.floor(w/2.4)
  for(let j=-n;j<=n;j++)put('lit',night?'#fff2ca':'#cad7d7',...point(j*1.17,top+.6,1),.62,.14,.15,-a)
}

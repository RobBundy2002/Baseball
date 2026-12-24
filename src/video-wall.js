import {bearing,design,fence,cap} from './data/parks.js'

export function boardLayout(team){
  const {angle:a,width:w}=design(team.id)
  const sin=Math.sin(a),cos=Math.cos(a)
  let distance=0,base=0
  // A flat screen must clear the farthest projecting corner under it.
  for(let i=0;i<=96;i++){
    const t=bearing(i/4),d=fence(team,t)
    if(Math.abs(d*Math.sin(t-a))>w/2+2)continue
    distance=Math.max(distance,d*Math.cos(t-a))
    base=Math.max(base,cap(team,Math.round(i/4)))
  }
  const d=team.id==='VA'?fence(team,0)+3.5:distance+4
  const h=w*.4, y=team.id==='VA'?18:Math.max(base+5,9+team.index%4)+h/2
  const point=(u,height,v=0)=>[(d-v)*sin+u*cos,height,-(d-v)*cos+u*sin]
  return {a,w,h,d,y,point}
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

export function signLocations(team,side){
  const {angle:a}=design(team.id)
  if(team.id==='VA')return [[35,15.4,-fence(team,0)-2,-.16]]
  const dir=Math.sign(a)||side
  return [-dir*.29,Math.abs(a)<.16?dir*.44:-dir*.54].map(t=>{
    const d=fence(team,t)+5
    return [d*Math.sin(t),Math.abs(t)>.4?17:14.4,-d*Math.cos(t),-t]
  })
}

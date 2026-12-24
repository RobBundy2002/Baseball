import {deck,wallPanel} from './data/parks.js'
import {boardLayout} from './video-wall.js'
import {ballRadius,skipHeight,rollDistance} from './fielding.js'
import {blueprint} from './park-venue.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function battedBall(q,power,rating,under,derby,random=Math.random){
  // Positive means the barrel passes under the ball. Above the equator
  // the upper envelope falls quickly, even on a well-timed power swing.
  const attack=(derby?24:12)+(power?5:0)
  const spread=derby?8:12
  const lift=attack+under*48+(random()*2-1)*spread
  const elevation=clamp(under<0?Math.min(lift,attack+spread+under*108):lift,-35,79)
  const barrel=clamp(q,0,1.08)
  const pace=24+barrel*19+(rating-65)*.15+(power?2.5:0)+(derby?1.8:0)
    +(random()-.5)*4.4-Math.abs(under)*2
  const perfect=power&&rating>=90&&q>=.99&&under>=-.04&&under<.24
  const bonus=perfect&&random()<.035?3.8:0
  const speed=clamp(pace+bonus,17,bonus?55.2:Math.min(53.3,48+(rating-65)*.18))
  return {speed,elevation}
}

export function trajectory(speed,degrees,initial,wall){
  const rad=degrees*Math.PI/180
  const vy=speed*Math.sin(rad),vx=speed*Math.cos(rad)
  const gravity=10.6,air=(vy+Math.sqrt(vy*vy+2*gravity*(initial-ballRadius)))/gravity
  const drag=.162+.038*clamp((speed-34)/12,0,1)
  const travel=t=>-vx*Math.expm1(-drag*t)/drag
  const distance=travel(air)
  const roll=clamp(vx*Math.exp(-drag*air)*.74,0,27)
  const up=Math.min(4.6,(gravity*air-vy)*.39)
  const flight=t=>t<=air?travel(t):distance+rollDistance(t-air,roll)
  const range=t=>Math.min(wall-.55,flight(t))
  const elev=t=>t<=air?initial+vy*t-gravity*t*t/2:skipHeight(t-air,up)
  return {flight,elev,range,distance,air}
}

// Intersect the descending flight with a radial profile of the bleachers.
// Beyond the last row the ball can carry all the way to ground level.
export function landing(p,team){
  const {bays,roof}=blueprint(team)
  const {height,i:section,u,length}=wallPanel(team,p.angle)
  const {a,w}=boardLayout(team)
  const layout=deck(team,section),rows=layout.rows
  const upper=layout.upper&&Math.abs(p.wall*Math.sin(p.angle-a))>=w/2+1
  const aisle=(section%2===0||length>10)&&Math.abs(u-.5)*length<.5
  const seatHeight=aisle?.06:1.05
  const upperRows=8+(roof==='step'?section%5:bays%4)
  function surface(d){
    const row=(d-p.wall-2.2)/.86
    if(row<0)return ballRadius
    if(upper&&row>=rows-2.5/.86&&row<rows-2.5/.86+upperRows)
      return height+.2+.51*rows+4.28+.51*Math.floor(row-rows+2.5/.86)+seatHeight
    return row<rows?height+.2+Math.floor(row)*.51+seatHeight:ballRadius
  }
  const end=p.landmark?.time??p.air
  for(let t=p.elapsed;t<end;t+=1/240){
    const d=p.flight(t),y=p.elev(t)
    if(y<=surface(d)){
      return {time:t,point:[d*Math.sin(p.angle),y,-d*Math.cos(p.angle)],kind:'stands'}
    }
  }
  if(p.landmark)return {...p.landmark,kind:'structure'}
  const d=p.flight(p.air)
  return {time:p.air,point:[d*Math.sin(p.angle),ballRadius,-d*Math.cos(p.angle)],kind:'ground'}
}
export function homerPosition(p,age){
  const t=p.elapsed+age,hit=p.landing
  if(!hit||t<hit.time){
    const d=p.flight(t)
    return [d*Math.sin(p.angle),p.elev(t),-d*Math.cos(p.angle)]
  }
  const [x,y,z]=hit.point,u=t-hit.time
  if(hit.kind==='structure'){
    const [nx,nz]=hit.normal??[0,1],bounce=Math.min(7,6*u)
    return [x+nx*bounce,Math.max(ballRadius,y-2*u-4.905*u*u),z+nz*bounce]
  }
  if(hit.kind==='stands')return [x,y+skipHeight(u,1.76)-ballRadius,z]
  const d=p.flight(t)
  return [d*Math.sin(p.angle),p.elev(t),-d*Math.cos(p.angle)]
}

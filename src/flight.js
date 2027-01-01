import {deck,wallPanel,inCove} from './data/parks.js'
import {seating} from './video-wall.js'
import {warningTrack,rollPath} from './playing-surface.js'
import {ballRadius,skipHeight} from './fielding.js'
import {blueprint} from './park-venue.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// A glancing strike retains more of the incoming direction as contact
// moves behind the plate. Top contact skids, undercuts climb into the seats.
export function foulContact(q,angle,under,mph=90,random=Math.random){
  const back=clamp((Math.abs(angle)-1.03)/.62,0,1)
  const lift=clamp(under,-.55,.7)
  const loft=19+back*32+lift*67+(random()-.5)*19
  const speed=(15+q*20+(mph-90)*.11)*(1-.37*back-.23*Math.abs(lift))
  return {speed:clamp(speed,9,37),elevation:clamp(loft,-21,82)}
}
export function battedBall(q,power,rating,under,derby,random=Math.random,mph=90,edge=0){
  // Positive means the barrel passes under the ball. Above the equator
  // the upper envelope falls quickly, even on a well-timed power swing.
  // Well-timed contact through the center previously launched too low
  // to reach even a short porch. Keep the bonus off mishits and tops.
  const quality=clamp((q-.56)/.35,0,1)
  const barrelFit=derby?0:quality*quality*(3-2*quality)*clamp((under+.2)/.19,0,1)*clamp((.7-under)/.34,0,1)
  const attack=(derby?24:12)+(power?5:0)+barrelFit*(power?3.7:5.1)
  const spread=derby?8:12-3.5*barrelFit*(1-edge)
  // Glancing blows lose exit speed and steepen the launch angle in
  // either direction. Leave centered contact and derby pitches alone.
  const glance=derby?0:clamp((edge-.48)/.52,0,1)*(1-quality)
  const lift=attack+under*48+(random()*2-1)*spread
  const launch=under<0?Math.min(lift,attack+spread+under*108):lift
  const elevation=clamp(launch+under*22*glance,-35,79)
  const barrel=clamp(q,0,1.08)
  const pace=24+barrel*19+barrelFit*(power?1.75:2.65)+(rating-65)*.15+(power?2.5:0)+(derby?1.8+1.45*quality:0)
    +(random()-.5)*4.4-Math.abs(under)*2
  const perfect=power&&rating>=90&&q>=.99&&under>=-.04&&under<.24
  const bonus=perfect&&random()<.035?(derby?3.8:2.45):0
  const transfer=derby?0:clamp((mph-90)*.095,-1.7,1.2)*quality*(1-edge)
  const speed=clamp(pace+bonus+transfer-glance*(3+4*Math.min(1,Math.abs(under)*2)),17,bonus?55.2:Math.min(53.3,48+(rating-65)*.18))
  return {speed,elevation}
}

// The projection along a hit's bearing is signed. A short liner spends
// much less time in the wind than a high fly.
export function conditions(team,angle,time=0,wet=0){
  const seed=team.index+1
  const bearing=Math.sin(seed*7.31)*2.6
  const wind=(2.4+1.25*Math.sin(seed*3.4)+.62*Math.cos(time*.25))*Math.cos(bearing-angle)
  const edge=Math.min(1,Math.abs(angle)*4/Math.PI)
  return {wind,track:warningTrack(team),lip:46.8-10.6*edge**2,cutout:35-12*edge,grass:1+.078*Math.sin(seed*2.21)-wet*.13,dirt:1+.06*Math.cos(seed*3.1)-wet*.19}
}

export function trajectory(speed,degrees,initial,wall,env={}){

  const rad=degrees*Math.PI/180
  const vy=speed*Math.sin(rad),vx=speed*Math.cos(rad)
  // Backspin provides lift. Topspin shortens the flight and carries into the first skip.
  const lift=(env.spin||0)*clamp(speed/45,0,1.1)*.000094
  const gravity=10.6-lift,air=(vy+Math.sqrt(vy*vy+2*gravity*(initial-ballRadius)))/gravity
  const drag=.162+.038*clamp((speed-34)/12,0,1)
  const breeze=env.wind||0
  const travel=t=>breeze*t-(vx-breeze)*Math.expm1(-drag*t)/drag
  const distance=travel(air)
  const roll=clamp((breeze+(vx-breeze)*Math.exp(-drag*air))*(.74-lift*.13),0,27)
  const track=env.track??warningTrack({})
  const onTrack=distance>=wall-track.width
  const hop=onTrack?track.hop:distance>(env.cutout??28)&&distance<(env.lip??44)?1.11:1
  // Topspin skids through the first hop. Backspin checks the forward
  // roll and lifts the rebound. Wet soil absorbs more vertical energy.
  const spin=clamp((env.spin||0)/2500,-1,1)
  const soil=distance>(env.cutout??28)&&distance<(env.lip??44)?env.dirt:env.grass
  const bounce=clamp(soil??1,.72,1.12)**.64
  const up=Math.min(4.6,(gravity*air-vy)*.39*hop*bounce*(1+.16*spin))
  const after=rollPath(distance,roll*(onTrack?.87:1),wall,env)
  const flight=t=>t<=air?travel(t):distance+after(t-air)
  const range=t=>Math.min(wall-.55,flight(t))
  const elev=t=>t<=air?initial+vy*t-gravity*t*t/2:skipHeight(t-air,up,clamp(.47*bounce+.024*spin,.32,.54))
  return {flight,elev,range,distance,air}
}

// Intersect the descending flight with a radial profile of the bleachers.
// Beyond the last row the ball can carry all the way to ground level.
export function landing(p,team){
  const {bays,roof}=blueprint(team)
  const {height,i:section,u,length}=wallPanel(team,p.angle)
  const {open,terrace}=seating(team)
  const layout=deck(team,section),rows=layout.rows
  const upper=layout.upper&&!open.has(section)
  const aisle=(section%2===0||length>10)&&Math.abs(u-.5)*length<.5
  const seatHeight=aisle?.06:1.05
  const upperRows=8+(roof==='step'?section%5:bays%4)
  function surface(d){
    const row=(d-p.wall-2.2)/.86
    if(row<0)return ballRadius
    if(terrace===section&&row>=rows&&row<rows+7.1/.86)return height+.2+.51*rows+.81
    if(upper&&row>=rows-2.5/.86&&row<rows-2.5/.86+upperRows)
      return height+.2+.51*rows+4.28+.51*Math.floor(row-rows+2.5/.86)+seatHeight
    return row<rows?height+.2+Math.floor(row)*.51+seatHeight:ballRadius
  }
  const end=p.landmark?.time??p.air
  for(let t=p.elapsed;t<end;t+=1/240){
    const d=p.flight(t),y=p.elev(t)
    if(y<=surface(d)&&!inCove(team,p.angle,d)){
      return {time:t,point:[d*Math.sin(p.angle),y,-d*Math.cos(p.angle)],kind:'stands'}
    }
  }
  if(p.landmark)return {...p.landmark,kind:'structure'}
  const d=p.flight(p.air)
  return {time:p.air,point:[d*Math.sin(p.angle),ballRadius,-d*Math.cos(p.angle)],kind:inCove(team,p.angle,d)?'water':'ground'}
}
export function homerPosition(p,age){
  const t=p.elapsed+age,hit=p.landing
  if(!hit||t<hit.time){
    const d=p.flight(t)
    return [d*Math.sin(p.angle),p.elev(t),-d*Math.cos(p.angle)]
  }
  const [x,y,z]=hit.point,u=t-hit.time
  if(hit.kind==='water')return [x,.085+.028*Math.sin(u*7),z]
  if(hit.kind==='structure'){
    const [nx,nz]=hit.normal??[0,1],bounce=Math.min(7,6*u)
    return [x+nx*bounce,Math.max(ballRadius,y-2*u-4.905*u*u),z+nz*bounce]
  }
  if(hit.kind==='stands'){
    const skip=.48*(1-Math.exp(-u*4))
    return [x+Math.sin(p.angle)*skip,y+skipHeight(u,1.76)-ballRadius,z-Math.cos(p.angle)*skip]
  }
  // Beyond the stands there is no infield wall to rebound off.
  const roll=5.6*(1-Math.exp(-1.55*u))
  return [x+Math.sin(p.angle)*roll,p.elev(t),z-Math.cos(p.angle)*roll]
}

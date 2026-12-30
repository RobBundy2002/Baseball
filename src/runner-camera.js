import {Vector3} from 'three'
import {livePoint,lanePoint,slideTiming} from './basepaths.js'
import {runThroughFirst} from './finish.js'
import {runnerPosition,clamp} from './game.js'
import {smooth} from './fielding.js'

const inPlay=r=>r&&!r.out&&!r.scored
export function runnerToWatch(g){
  const p=g.play
  if(!g.hitting||!g.active||g.replay||!p||p.dash||g.overview)return null
  // Stay with the hitter unless the user selects a runner. After a fly out
  // switch to the lead runner so the player can judge a tag-up.
  if(inPlay(p.runners[p.focus]))return p.runners[p.focus]
  return inPlay(p.runners.at(-1))?p.runners.at(-1):p.runners.find(inPlay)
}
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function runnerShot(g,r,previous,dt,aspect){
  const clock=g.phase==='result'?g.play.elapsed+g.age:g.age
  const through=runThroughFirst(r,clock)
  const [x,z]=through?.position??lanePoint(r)
  const [bx,by,bz]=g.ball
  const distance=Math.hypot(bx-x,bz-z)
  const ballYaw=Math.atan2(bx-x,z-bz)
  const look=runnerPosition(clamp(r.pos+(r.velocity<0?-.09:.09),0,4))
  const course=Math.atan2(look[0]-x,z-look[1])
  const fresh=previous?.runner!==r
  // Keep the shoulder clear of the ball. As a throw arrives, lock the
  // heading rather than orbiting when the ball passes close to the runner.
  const weight=.27*clamp(Math.abs(r.velocity||0)*4)
  const desired=ballYaw+clamp(shortest(course-ballYaw),-1.55,1.55)*weight
  const turn=through?0:smooth((distance-3)/9)*(1-Math.exp(-dt*6))
  const yaw=fresh?desired:previous.yaw+shortest(desired-previous.yaw)*turn
  const elevation=Math.atan2(by-1.4,distance+5)
  const climb=clamp(elevation/.58)
  const pitch=fresh?climb:previous.pitch+(climb-previous.pitch)*(1-Math.exp(-dt*7.8))
  const forward=new Vector3(Math.sin(yaw),0,-Math.cos(yaw))
  const right=new Vector3(-forward.z,0,forward.x)
  const close=smooth((10-distance)/8),slide=slideTiming(r.slide,clock)?.amount||0
  const camera=new Vector3(x,2.58-.31*pitch+.61*close-.22*slide,z)
    .addScaledVector(forward,-5.58-1.08*close).addScaledVector(right,1.83+.53*close)
  const aim=new Vector3(x,1.13+3.5*pitch,z).addScaledVector(forward,6.45-3.65*close)
  const targetFov=Math.min(91,Math.max(49+pitch*26+3*close,53/aspect))
  const fov=fresh||!previous.fov?targetFov:previous.fov+(targetFov-previous.fov)*(1-Math.exp(-dt*6))
  return {camera,aim,yaw,pitch,runner:r,fov}
}

export function basepathGuide(labels){
  const marker=document.createElement('div')
  marker.className='tracked-ball'
  const map=document.createElement('div')
  map.className='runner-map'
  map.innerHTML='<svg viewBox="0 0 150 116" aria-label="Live base paths">'+
    '<path d="M75 106L6 37Q75 -22 144 37Z" fill="#336756" stroke="#e5f4ed99"/>'+
    '<path d="M75 106L95 86L75 66L55 86Z" fill="#9f6955" stroke="#fff"/>'+
    '<path d="M75 99L88 86L75 73L62 86Z" fill="#416854"/>'+
    [1,2,3,4].map(n=>{const [x,z]=runnerPosition(n);return '<circle cx="'+(75+x)+'" cy="'+(106+z)+'" r="3" fill="#fff"/>'}).join('')+
    '<g fill="#ff9f58">'+Array(9).fill('<circle r="2.2"/>').join('')+'</g>'+
    '<g stroke="#051322" stroke-width="1.3">'+Array(4).fill('<circle r="4"/>').join('')+'</g>'+
    '<circle stroke="#192823" stroke-width="1.2" r="3.5" fill="white"/></svg>'
  labels.append(marker,map)
  const fielders=map.querySelectorAll('g:first-of-type circle')
  const runners=map.querySelectorAll('g:last-of-type circle')
  const ball=map.querySelector('svg>circle:last-child')
  const plot=(node,x,z)=>{
    const scale=Math.hypot(x,z)>40?.70+12/Math.hypot(x,z):1
    node.setAttribute('transform','translate('+(75+x*scale)+' '+(106+z*scale)+')')
  }
  return (g,runner,screen)=>{
    marker.hidden=!runner||g.play.holder>=0
    map.hidden=!runner||!g.play.runners.some(r=>inPlay(r)&&Math.abs(r.pos-(r.retouch?r.start:r.goal))>.01)
    if(!runner)return
    const x=clamp(screen.x,19,innerWidth-19),y=clamp(screen.y,20,innerHeight-104)
    marker.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
    if(map.hidden)return
    g.fielders.forEach(([x,z],i)=>plot(fielders[i],x,z))
    runners.forEach((node,i)=>{
      const r=g.play.runners[i]
      node.style.display=inPlay(r)?'':'none'
      if(!inPlay(r))return
      node.setAttribute('fill',r===runner?'#d1fa3f':'#46dcff')
      plot(node,...livePoint(r,g.age))
    })
    plot(ball,g.ball[0],g.ball[2])
  }
}

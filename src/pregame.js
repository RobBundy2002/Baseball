import {player} from './player.js'
import {Vector3} from 'three'
import {parkCamera} from './park-tour.js'
import {batPhase,boxOffset,boxDepth} from './batting.js'
import {moundHeight,release} from './pitching.js'
import {introDuration} from './broadcast.js'
const v=(...args)=>new Vector3(...args)
export const chapters=[0,4,9.5,13,17.3,21.2,24.6,27.95,31.36,34.94,37.95,40.95]

export function introCard(g,index){
  const {away,home}=g.opts
  const hitter=g.offense.roster[0],arm=g.pitcher
  if(index===7||index===8)return [away,'Batting practice · '+away.id,hitter.name,'#'+hitter.number+' · '+hitter.contact+' contact · '+hitter.power+' power']
  if(index===9||index===10)return [home,'Starting pitcher · '+arm.throws+'HP',arm.name,g.arsenal.map(p=>p.name).join(' · ')]
  if(index===5)return [home,'Home dugout',home.state+' '+home.nickname,home.stadium]
  if(index===6)return [home,'Bullpen',home.nickname,home.city+', '+home.state]
  if(index===2||index===11)return [home,'State League Baseball',away.id+' at '+home.id,away.nickname+' · '+home.nickname]
  return [home,home.city+', '+home.state,home.stadium,home.dims.map((d,j)=>['LF','CF','RF'][j]+' '+d+'′').join(' · ')]
}
export function inCage(progress){
  const time=progress*introDuration
  return time>=chapters[7]&&time<chapters[9]
}

// These shots run on the opening clock and never touch the real pitch,
// box score, player stamina or the batter's place in the order.
export function warmup(view,g,progress,dt){
  const age=progress*introDuration
  const chapter=chapters.findLastIndex(t=>age>=t)
  const t=age-chapters[chapter],aspect=view.camera.aspect
  const bp=chapter===7||chapter===8,mound=chapter===9||chapter===10
  for(const model of view.crew.children)model.visible=false
  const arm=bp?g.offense.roster[9]:g.pitcher
  if(bp&&!view.models.has('finish|bpPitcher')){
    const model=player(g.offense,false,'pitch',arm)
    view.models.set('finish|bpPitcher',model)
    view.crew.add(model.root)
  }
  const pitch=bp?view.models.get('finish|bpPitcher'):view.fielders[0],catcher=view.fielders[1]
  for(let i=0;i<9;i++){
    const actor=view.fielders[i],[x,z]=g.fielders[i]
    actor.root.visible=!bp
    actor.root.position.set(x,i===0?moundHeight:.012,z)
    actor.root.rotation.y=i===1?Math.PI:Math.atan2(-x,-z)
    actor.root.scale.setScalar(1)
    if(i>1)actor.pose(age,{})
  }
  if(bp){
    pitch.root.visible=true
    pitch.root.position.set(0,moundHeight,-18.44)
  }
  const pitchTime=t-.36
  const flight=(pitchTime-1)/.58
  const ball=view.baseball
  const thrown=bp||mound
  pitch.pose(age,{wind:thrown?Math.max(0,pitchTime):0,readyTime:thrown?-1:t%2})
  catcher.pose(age,{receive:v(0,1,.48),reach:thrown?Math.max(0,1-Math.abs(flight-1)*3):0,catchAge:mound&&flight>1?(flight-1)*.58:-1})
  if(thrown&&flight>=0&&(bp||flight<=1)){
    const side=arm.throws==='L'?-1:1
    ball.visible=true;ball.scale.setScalar(.044)
    ball.position.set(side*release[0],moundHeight+release[1],-18.44+release[2]).lerp(v(0,1,mound?.79:0),flight)
    ball.position.y+=.6*flight*(1-flight)
    if(flight>1){
      const s=(flight-1)*.58
      const pull=g.hitter.bats==='L'?1:-1
      ball.position.set(s*(chapter===8?14*pull:1.2),1+(chapter===8?16:9)*s-4.9*s*s,-35*s)
    }
  }
  if(bp){
    const actor=view.batter
    const side=g.hitter.bats==='L'?-1:1
    actor.root.visible=true;actor.root.position.set(-side*boxOffset,.01,boxDepth)
    actor.root.rotation.y=side*Math.PI/2
    actor.bat.visible=true
    actor.pose(age,{swing:batPhase({at:1.58-.176,duration:.176},pitchTime),load:Math.max(0,1-Math.abs(flight-.59)*2)})
    if(chapter===7&&t<1.28)view.shot(v(3.65-.33*t,1.58,-10.5),v(0,1.21,-18.3),23)
    else if(chapter===7)view.shot(v(side*(3.4-.25*t),1.36,-5.36),v(-.4*side,1.04,0),Math.max(30,44/aspect))
    else{
      // Inside the net, over the hitter's shoulder, then follow the pull.
      const follow=Math.min(1,Math.max(0,(t-1.94)/1.22))
      view.shot(v(.78*side,1.82+.26*follow,3.18-.2*t),
        v(-side*(.46+1.46*follow),1.13+2.28*follow,-.3-5*follow),Math.max(40,50/aspect))
    }
  }else if(mound){
    const side=g.pitcher.throws==='L'?1:-1
    view.shot(chapter===9?v(side*(4.48-t*.39),1.76,-14.36):v(-side*2.14,2.13,-23.9+t*.26),
      v(0,1.29,-17.86),Math.max(29,41/aspect))
  }else{
    const angle=[7,5,g.opts.home.id==='VA'?6:1,0,4,2,3,0,0,0,0,0][chapter]
    const shot=parkCamera(view.park.userData.tour,angle,chapter===0?t*2.3:(t-1.8)*2.2,aspect)
    view.shot(...shot)
  }
}

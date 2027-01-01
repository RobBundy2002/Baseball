import {bases} from './ground.js'
import {smooth} from './fielding.js'

// The scoring decision is recorded once. The on-field celebration and the
// broadcast scorebug follow this clock and can be skipped or resumed safely.
export const cutTime=.92
export const cutAt=g=>g.play?.homer?(g.play.followTime??cutTime):0
const secondsPerBase=4.5
export const hasFinish=g=>g.phase==='result'&&!(g.walkoff&&g.opts?.homeCanClinch)&&!g.replay&&!g.opts?.practice&&!g.opts?.onlineDerby&&(g.walkoff||g.play?.homer||g.play?.insideHomer)
export function trot(g,age=g.age){
  const progress=Math.min(.78,g.play.runners.at(-1).pos)
  return progress+(age-cutAt(g))/secondsPerBase
}
export function plateTime(g){
  return cutAt(g)+(4-trot(g,cutAt(g)))*secondsPerBase
}
export function resultTime(g){
  if(g.outs===3&&g.inning>=g.opts?.innings&&!g.canReview&&!g.reviewResult&&
     (g.half===0&&g.opts.homeCanClinch&&g.runs[1]>g.runs[0]||
      g.half===1&&g.opts.awayCanClinch&&g.runs[0]>g.runs[1]))return .075
  if(g.walkoff&&g.opts?.homeCanClinch)return g.play?.homer?g.play.followTime||.92:.035
  if(!g.walkoff&&(g.canReview||g.reviewResult||g.pitch?.reviewed))return 4.5
  if(g.moundVisit)return 7.3
  if(hasFinish(g)){
    if(g.play?.homer)return plateTime(g)+(g.walkoff?8.46:g.play.firstHomer?4.98:3.12)
    if(g.play?.insideHomer)return g.walkoff?8.8:3.85
    return 12.4
  }
  return g.play?.homer?4.3:g.play?.foul&&!g.play.caught?1.46:g.play?2.75:1.66
}
export function visibleRuns(g){
  const runs=g.runs
  if(hasFinish(g)&&g.play?.homer){
    const progress=trot(g)
    for(const r of g.play.runners)if(progress+r.start<4)runs[g.half]--
  }
  return runs
}
export function finishSpot(g){
  const hitter=g.play?.runners.at(-1)
  if(g.play?.homer||g.escape)return 4
  if(hitter?.out)return 1
  if(!hitter)return 1
  return Math.max(1,Math.min(4,Math.floor(hitter.pos)))
}
export function finishHero(g){
  return g.escape&&g.winningRunner?g.winningRunner:g.hitter
}


// The retired batter slows down and peels into foul territory after a catch.
// Use the same path in live play and in the close-up when the winning run scores.
export function retiredBatter(r,elapsed){
  const t=Math.max(0,elapsed-r.outAt)
  const step=Math.min(1,r.pos+.08*(1-Math.exp(-t*3)))
  const [x,z]=bases[1]
  const drift=smooth(t/3.8)
  return [step*x+drift*2.1,step*z+drift*4.85]
}
export function celebrationStart(g){
  const p=g.play,r=p?.runners.at(-1)
  if(p?.caught&&r?.out)return retiredBatter(r,p.elapsed)
  if(!p&&!g.escape)return [0,0]
  const pos=p?.finishPos??finishSpot(g)
  const [x,z]=bases[Math.floor(pos)], [u,v]=bases[Math.ceil(pos)]
  return [x+(u-x)*(pos%1),z+(v-z)*(pos%1)]
}

// Carry the runner around the outside of first. The tangent on both
// sides of the bag points upfield, then blends into the next baseline.
export function firstBaseArc(pos){
  const u=Math.min(1,Math.abs(pos-1)/.19)
  return .19*27.432*Math.SQRT1_2*u*(1-u)**2
}

// Continue the stride beyond the force without changing the scoring position.
// Integrate speed analytically so replay scrubbing and live play agree.
function sprintThrough(run,clock){
  const {at,speed,meters,resume}=run.firstStride
  const t=clock-at
  // Hold top speed for two steps. Ease off beyond the bag, check for
  // an overthrow in foul territory, then jog back outside the baseline.
  const u=Math.min(1,Math.max(0,(t-.19)/1.16))
  const back=Math.min(t,(resume??clock)-at)
  const v=Math.min(1,Math.max(0,(back-1.68)/2.62))
  const length=.77*speed
  const distance=speed*(Math.min(.19,t)+1.16*u*(1-.5*u))
  const forward=(distance-length*smooth(v))*Math.SQRT1_2
  const away=.66*smooth((t-.35)/1.03)*(1-smooth(v))
  const advance=smooth((run.pos-1)/.19)
  if(advance>=1)return null
  const progress=27.432*(run.pos-1)*Math.SQRT1_2
  const position=[bases[1][0]+(forward+away)*(1-advance)-progress+firstBaseArc(run.pos)*advance,
    bases[1][1]+(away-forward)*(1-advance)-progress]
  const pace=speed*(1-u)+(resume==null?length*6*v*(1-v)/2.62:0)
  const turn=-.22*smooth((t-.38)/.92)-(Math.PI-.22)*smooth((back-1.32)/.63)
  return {position,pace:Math.max(pace*(1-advance),Math.abs(run.velocity||0)*27.432),
    meters:run.meters??meters,brake:u*(1-advance),straight:true,travel:distance+length*smooth(v),
    turn:turn*(1-advance)+advance*Math.PI/2}
}
function roundFirst(run,clock){
  const {at,speed,meters,resume}=run.firstStride
  const elapsed=Math.max(0,clock-at)
  // Integrate a decelerating arc through the bag. The runner makes a
  // read from the turn, then walks back unless sent to second.
  const coast=.68,walk=1.46
  const returning=Math.min(clock,resume??clock)-at
  const u=Math.min(1,elapsed/coast),v=Math.min(1,Math.max(0,(returning-.89)/walk))
  const length=coast*speed/2
  const d=length*(u*(2-u)-smooth(v))
  const radius=length/(Math.PI*.5),theta=d/radius
  const side=radius*(Math.cos(theta-Math.PI/4)-Math.SQRT1_2)
  const depth=radius*(Math.sin(theta-Math.PI/4)+Math.SQRT1_2)
  const pace=speed*(1-u)+(resume==null?length*6*v*(1-v)/walk:0)
  const advance=smooth((run.pos-1)/.19)
  if(advance>=1)return null
  const progress=27.432*(run.pos-1)*Math.SQRT1_2
  const position=[bases[1][0]+side*(1-advance)-progress+firstBaseArc(run.pos)*advance,bases[1][1]-depth*(1-advance)-progress]
  const moving=Math.abs(run.velocity||0)*27.432
  return {position,pace:Math.max(pace*(1-advance),moving),
    meters:run.meters??meters,brake:u*(1-advance),travel:length*(u*(2-u)+smooth(v)),
    turn:theta*(1-advance)+advance*Math.PI/2+Math.PI*smooth((returning-.64)/.43)*(1-advance)*(1-smooth((returning-2.18)/.49))}
}
export function runThroughFirst(run,clock){
  const stride=run?.firstStride
  if(stride&&!run.out&&run.pos>=1&&!run.slide&&clock>=stride.at&&
      (stride.resume!=null||clock-stride.at<(stride.straight?4.3:2.67))){
    return stride.straight?sprintThrough(run,clock):roundFirst(run,clock)
  }
  if(!run?.throughFirst||!run.out||run.start!==0||run.slide)return null
  const elapsed=Math.max(0,clock-run.outAt)
  const speed=Math.max(.12,run.velocity||run.rate)*27.432
  const toBag=(1-run.pos)*27.432
  const brakeAt=(toBag+1.95)/speed
  const coast=Math.min(1.65,Math.max(0,elapsed-brakeAt))
  const distance=speed*(Math.min(elapsed,brakeAt)+coast*(1-coast/3.3))
  const forward=(distance-toBag)/Math.SQRT2
  const turn=smooth((distance-toBag-1.1)/7)
  return {position:[bases[1][0]+forward+turn,bases[1][1]-forward+turn],
    pace:speed*(1-coast/1.65),meters:(run.meters||0)+distance,brake:coast/1.65,turn}
}

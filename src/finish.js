import {bases} from './ground.js'
import {smooth} from './fielding.js'

// The scoring decision is recorded once. The on-field celebration and the
// broadcast scorebug follow this clock and can be skipped or resumed safely.
export const cutTime=.92
export const cutAt=g=>g.play?.homer?(g.play.followTime??cutTime):0
const secondsPerBase=4.5
export const hasFinish=g=>g.phase==='result'&&!g.replay&&!g.opts?.practice&&!g.opts?.onlineDerby&&(g.walkoff||g.play?.homer||g.play?.insideHomer)
export function trot(g,age=g.age){
  const progress=Math.min(.78,g.play.runners.at(-1).pos)
  return progress+(age-cutAt(g))/secondsPerBase
}
export function plateTime(g){
  return cutAt(g)+(4-trot(g,cutAt(g)))*secondsPerBase
}
export function resultTime(g){
  if(!g.walkoff&&(g.canReview||g.reviewResult||g.pitch?.reviewed))return 4.5
  if(g.moundVisit)return 7.3
  if(hasFinish(g)){
    if(g.play?.homer)return plateTime(g)+(g.walkoff?8.46:g.play.firstHomer?4.98:3.12)
    if(g.play?.insideHomer)return g.walkoff?8.8:3.85
    return 12.4
  }
  return g.play?.homer?4.3:g.play?2.75:1.66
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

// Continue the stride beyond the force without changing the scoring position.
// Integrate speed analytically so replay scrubbing and live play agree.
export function runThroughFirst(run,clock){
  if(!run?.throughFirst||!run.out||run.start!==0||run.slide)return null
  const elapsed=Math.max(0,clock-run.outAt)
  const speed=Math.max(.12,run.velocity||run.rate)*27.432
  const toBag=(1-run.pos)*27.432
  const brakeAt=(toBag+1.65)/speed
  const coast=Math.min(1.65,Math.max(0,elapsed-brakeAt))
  const distance=speed*(Math.min(elapsed,brakeAt)+coast*(1-coast/3.3))
  const forward=(distance-toBag)/Math.SQRT2
  const turn=smooth((distance-toBag-1.1)/7)
  return {position:[bases[1][0]+forward+turn,bases[1][1]-forward+turn],
    pace:speed*(1-coast/1.65),meters:(run.meters||0)+distance,brake:coast/1.65,turn}
}

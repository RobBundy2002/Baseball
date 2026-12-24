// Lessons use the actual match engine, with a repeatable feed for each task.
export const lessons=[
  {name:'Make contact',tip:'Aim at the middle of the zone. Swing as the white ring turns green.',side:0,
    success:g=>!!g.play||g.msg==='Foul ball'},
  {name:'Take an extra base',tip:'Send the batter toward second with W after contact.',side:0,
    success:g=>g.play?.runners[0]?.goal>=2},
  {name:'Paint the zone',tip:'Aim inside the box. Start the meter and release in the green band.',side:1,
    success:g=>g.pitch?.miss<.1&&Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))<=1},
  {name:'Get the out',tip:'Queue a throw to first with 1. Let your fielder chase the grounder.',side:1,
    success:g=>g.play?.outs>0&&g.play?.manualThrow===1}
]
export function feedLesson(g){
  if(!g.opts.tutorial)return
  if([1,3].includes(g.opts.lesson)){
    g.ball=[0,1,0]
    if(g.opts.lesson===1)g.startPlay(-.36,43,15,.94)
    else g.startPlay(.25,21,-5,.3)
  }
}

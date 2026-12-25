// Keep only scorekeeping data. Replays and player objects stay in place.
export function beforeCall(g,kind,margin){
  if(g.opts.practice||g.opts.multiplayer||!((g.reviews??2)>0))return
  g.decision={kind,margin,balls:g.balls,strikes:g.strikes,outs:g.outs,
    score:g.score.map(s=>({...s,byInning:s.byInning.slice()})),on:g.on.map(p=>p?.id??null),
    stats:[...g.stats].map(([id,row])=>[id,{...row}]),events:g.events.slice(),
    atBats:g.atBats?.slice()||[],heat:g.heat.slice(),moundVisit:g.moundVisit}
}
export function eligible(g){
  if(g.opts.multiplayer||g.opts.practice||g.phase!=='result'||g.escape||g.checkedSwing||g.swing&&!g.play||
      g.reviewResult||g.pitch?.reviewed||(g.reviews??2)<=0)return false
  if(g.play)return g.decision?.kind==='first'&&g.hitting
  if(!g.pitch||!['Ball','Called strike','Walk','Strikeout'].includes(g.msg))return false
  const edge=Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))
  const against=g.hitting?['Called strike','Strikeout']:['Ball','Walk']
  return Math.abs(edge-1)<.085&&against.includes(g.msg)&&
    (g.decision?.kind==='zone'||!g.done&&(g.hitting?g.balls<3:g.strikes<2))
}
function rewind(g,d){
  const lineup=new Map(g.players.flat().map(p=>[p.id,p]))
  for(const k of ['balls','strikes','outs','score','events','atBats','heat','moundVisit'])g[k]=d[k]
  g.stats=new Map(d.stats)
  g.on=d.on.map(id=>lineup.get(id)||null)
  g.walkoff=g.walkRun=false;g.winningRunner=null
}
export function decide(g){
  if(!eligible(g))return
  const d=g.decision
  g.decision=null
  const bag=d?.kind==='first'
  const strike=!bag&&Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))<=1
  const change=bag?d.margin<=0:strike!==['Strikeout','Called strike'].includes(g.msg)
  if(g.pitch)g.pitch.reviewed=true
  if(!change)g.reviews=(g.reviews??2)-1
  else if(bag){
    rewind(g,d)
    const p=g.play,r=p.runners[0]
    r.out=false;delete r.outAt;r.pos=r.goal=r.min=1;r.forced=false;r.velocity=0
    p.outs=0;p.log=[];p.ruling.label='Safe at 1B';p.ruling.overturned=true
    g.endPlay()
  }else if(d){
    rewind(g,d)
    g.pitch.framed=false
    if(strike)g.strikes++;else g.balls++
    if(g.balls===4)g.awardFirst('Walk','Ball four')
    else if(g.strikes===3){g.outs++;g.result('Strikeout','Looking',true)}
    else g.result(strike?'Called strike':'Ball','',false)
  }else{
    g.strikes+=strike?1:-1;g.balls+=strike?-1:1
    g.msg=strike?'Called strike':'Ball'
    g.events[0].what=g.msg+' · Overturned'
    g.pitch.framed=false
    g.confidence=Math.min(99,Math.max(10,g.confidence+(strike?2:-2)))
  }
  g.reviewResult={change,bag,margin:d?.margin}
  const gap=bag?' · '+Math.abs(Math.round(d.margin*1000))+' ms':''
  g.detail=(change?'Overturned':'Call stands')+gap+' · '+(g.reviews??2)+' challenges left'
  g.age=0;g.revision++
  return change
}

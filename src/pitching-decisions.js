// IDs and scores only, so a partial simulation, checkpoint and live finish
// share the same decisions without retaining roster or scene references.
export function losingCommand(line,relief,inning){
  // Judge the current arm, so a fresh reliever never inherits the starter's hook.
  const runs=line?.ra??0
  return runs>=(relief?3:inning<=3?4:5)
}

export function pitchingBook(){
  return {arms:[[],[]],lead:null}
}
export function enterPitcher(book,side,id,runs,on=[],inning=1){
  if(!book)return
  const arms=book.arms[side],previous=arms.at(-1)
  if(previous?.id===id)return
  const inherited={}
  if(previous)for(const runner of on)if(runner)
    inherited[runner.id]=previous.inning===inning?previous.inherited[runner.id]??previous.id:previous.id
  arms.push({id,inning,margin:runs[side]-runs[1-side],inherited})
}
export function leadChange(book,side,runner,inning){
  if(!book)return
  const active=book.arms[1-side].at(-1)
  const inherited=active?.inning===inning?active.inherited[runner?.id]:null
  book.lead={side,win:book.arms[side].at(-1)?.id,loss:inherited??active?.id}
}

// The permanent lead determines the pitchers of record. A short start
// goes to the most effective reliever, with entry order breaking ties.
export function pitchingDecisions(book,stats,winner){
  if(!book)return null
  const arms=book.arms[winner],other=book.arms[1-winner]
  if(!arms.length||!other.length)return null
  const lead=book.lead?.side===winner?book.lead:null
  const started=arms[0].id
  let win=lead?.win??started
  const loss=lead?.loss??other.at(-1).id
  if(win===started&&(stats.get(win)?.outs||0)<15&&arms.length>1){
    let best=-Infinity
    for(const arm of arms.slice(1)){
      const line=stats.get(arm.id)
      if(!line?.outs)continue
      const grade=line.outs-4*line.ra-.35*(line.ha+line.bba)+.15*line.so
      if(grade>best){win=arm.id;best=grade}
    }
  }
  const last=arms.at(-1),outs=stats.get(last.id)?.outs||0
  const close=last.margin<=3&&outs>=3
  const tyingRun=last.margin<=Object.keys(last.inherited).length+2
  const save=last.id!==win&&last.id!==started&&last.margin>0&&outs&&(close||tyingRun||outs>=9)?last.id:null
  return {win,loss,save}
}

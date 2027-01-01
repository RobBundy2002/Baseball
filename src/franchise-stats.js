import {enterPitcher,leadChange,losingCommand} from './pitching-decisions.js'

// The first five keys preserve the legacy batting log. Compact arrays keep three saves manageable.
export const statKeys=['ab','h','hr','bb','k','r','rbi','doubles','triples','sb','cs','outs','pitches','ha','ra','er','bba','so','hra','w','l','sv','po','assists','errors','dp','sf','wp','pb','g','hbp','hb','homeAB','homeHits','roadAB','roadHits','sh']
export const newStatLine=()=>({
  ab:0,h:0,hr:0,bb:0,k:0,r:0,rbi:0,doubles:0,triples:0,sb:0,cs:0,outs:0,pitches:0,
  ha:0,ra:0,er:0,bba:0,so:0,hra:0,w:0,l:0,sv:0,po:0,assists:0,errors:0,dp:0,
  sf:0,wp:0,pb:0,g:0,hbp:0,hb:0,homeAB:0,homeHits:0,roadAB:0,roadHits:0,sh:0
})
const add=(line,key,n=1)=>{line[key]=(line[key]||0)+n}
function creditOut(stat,players,double=false){
  const last=players.at(-1)
  if(!last)return
  add(stat(last),'po')
  const involved=new Set(players)
  if(double)for(const p of involved)if(!double.has(p)){add(stat(p),'dp');double.add(p)}
  involved.delete(last)
  for(const p of involved)add(stat(p),'assists')
}

export function recordResult(game,msg,done){
  const stat=p=>game.stat(p), pitcher=stat(game.pitcher), hitter=stat(game.hitter)
  const play=game.play, defender=i=>game.defender(i), catcher=defender(1)
  const out=players=>{add(pitcher,'outs');creditOut(stat,players)}
  if(game.escape==='Wild pitch')add(pitcher,'wp')
  if(game.escape==='Passed ball')add(stat(catcher),'pb')
  if(game.pickoffOut||game.stealResult?.startsWith('Caught stealing')){
    const first=game.pickoffOut?game.pitcher:catcher
    const base=game.pickoffOut?msg:game.stealResult
    out([first,defender(base.includes('1B')?2:base.includes('3B')?4:5)])
  }
  if(!done)return
  if(msg==='Catcher interference'){
    add(stat(catcher),'errors')
    if(game.walkRun)add(pitcher,'ra')
    return
  }
  if(msg==='Walk'||msg==='Hit by pitch'){
    add(hitter,msg==='Walk'?'bb':'hbp');add(pitcher,msg==='Walk'?'bba':'hb')
    if(game.on[0]?.id===game.hitter.id&&game.walkRun){
      add(hitter,'rbi');add(pitcher,'ra');add(pitcher,'er')
    }
    return
  }
  const runs=play?.homer?play.runners.length:play?.runs||0
  const sac=play?.caught&&runs&&play.outs===1
  add(hitter,play?.sacBunt?'sh':sac?'sf':'ab')
  if(play?.dropped){add(hitter,'k');add(pitcher,'so')}
  if(msg==='Strikeout'){
    add(hitter,'k');add(pitcher,'so');out([catcher])
  }
  if(!play||play.dash)return
  const error=Number.isInteger(play.error)&&play.error>=0&&play.error<=8
  if(error)add(stat(defender(play.error)),'errors')
  const extra=play.homer?4:play.hitBases??Math.round(play.runners.at(-1)?.pos||1)
  if(play.hit&&!error){
    add(hitter,'h');add(pitcher,'ha')
    if(extra===2)add(hitter,'doubles')
    if(extra===3)add(hitter,'triples')
    if(extra===4){add(hitter,'hr');add(pitcher,'hra')}
  }
  if(runs){
    if(!error&&play.outs<2)add(hitter,'rbi',runs)
    add(pitcher,'ra',runs)
    if(!error)add(pitcher,'er',runs)
    for(const r of play.runners.filter(r=>play.homer||r.scored).slice(0,runs))add(stat(r.player),'r')
  }
  add(pitcher,'outs',play.outs??0)
  const touches=(play.touches?.length?play.touches:[play.holder]).filter(i=>i>=0).map(defender)
  const double=play.outs>1?new Set():null
  for(let i=0;i<play.outs;i++){
    const end=play.outTouches?.[i]??Math.max(1,touches.length-play.outs+i+1)
    const start=i?Math.max(0,(play.outTouches?.[i-1]??end-1)-1):0
    creditOut(stat,touches.slice(start,end),double)
  }
}

export function unpack(values=[]){
  return Object.fromEntries(statKeys.map((key,i)=>[key,values[i]||0]))
}
export function accumulate(s,id,line){
  for(const log of [s.box,s.career]){
    const totals=log[id]??=statKeys.map(()=>0)
    statKeys.forEach((k,i)=>totals[i]=(totals[i]||0)+(line[k]||0))
  }
  if(line.ab||line.bb||line.sf||line.sh||line.hbp)s.batting[id]=s.box[id].slice(0,5)
}
export const innings=outs=>Math.floor(outs/3)+'.'+outs%3
export function rates(st){
  const obpChances=st.ab+st.bb+st.sf+(st.hbp||0)
  const pa=obpChances+(st.sh||0)
  const avg=st.ab?st.h/st.ab:null
  const obp=obpChances?(st.h+st.bb+(st.hbp||0))/obpChances:null
  const slg=st.ab?(st.h+st.doubles+2*st.triples+3*st.hr)/st.ab:null
  const chances=st.po+st.assists+st.errors
  return {...st,avg,obp,slg,ops:slg===null?null:slg+obp,pa,chances,
    era:st.outs?st.er*27/st.outs:null,whip:st.outs?(st.bba+st.ha)*3/st.outs:null,
    fld:chances?(st.po+st.assists)/chances:null}
}

// Simulate each trip to the plate, advancing real lineup slots and crediting the same lines as live games.
export function simulateGame(away,home,innings,rng=Math.random,onHit,onHalf,tracking){
  const clubs=[away,home],score=[0,0],order=[0,0],stats=new Map()
  const stat=p=>{
    if(!stats.has(p.id))stats.set(p.id,newStatLine())
    return stats.get(p.id)
  }
  const pick=n=>Math.min(n-1,Math.floor(rng()*n))
  const pitchers=clubs.map(t=>t.roster[9])
  let inning=0
  while(++inning<=innings+10){
    for(let side=0;side<2;side++){
      if(side===1&&inning>=innings&&score[1]>score[0])break
      const offense=clubs[side].roster,defense=clubs[1-side].fielders??clubs[1-side].roster
      const mound=clubs[1-side]
      const lead=score[1-side]-score[side]
      const role=lead>=1&&lead<=3&&inning>=innings?'Closer':
        lead>=0&&lead<=3&&inning===innings-1?'Setup':'Long relief'
      const pool=mound.reserves?.filter(p=>p.relief&&!stats.has(p.id))||[]
      const available=pool.filter(p=>(p.load||0)<35)
      const rested=available.length?available:pool
      const specialist=rested.find(p=>p.penRole===role)
      const tired=stat(pitchers[1-side]).pitches>90
      if((inning>6&&tired)||(specialist&&(role!=='Long relief'||tired||inning>=5&&lead<=-5))){
        const arm=specialist??rested.find(p=>!p.penRole||p.penRole==='Middle')??rested[0]
        if(arm)pitchers[1-side]=arm
      }
      let pitcher=pitchers[1-side],p=stat(pitcher)
      enterPitcher(tracking?.book,1-side,pitcher.id,score,[],inning)
      const bases=[null,null,null]
      const earned=new Set()
      if(inning>innings)bases[1]=offense[(order[side]+8)%9]
      let outs=0,batters=0
      while(outs<3){
        if(side===1&&inning>=innings&&score[1]>score[0])break
        if(losingCommand(p,pitcher.relief,inning)){
          const ready=rested.filter(arm=>!stats.has(arm.id))
          const arm=ready.find(a=>a.penRole===role)??ready.find(a=>a.penRole!=='Closer')??
            ready[0]??pool.find(a=>!stats.has(a.id))
          if(arm){
            pitcher=pitchers[1-side]=arm
            p=stat(arm)
            enterPitcher(tracking?.book,1-side,arm.id,score,bases,inning)
          }
        }
        const batter=offense[order[side]++%9],b=stat(batter)
        tracking?.plate?.(batter,pitcher)
        const last=tracking?.book&&inning>=innings?{batter:batter.uid,pitcher:pitcher.uid,inning,side,type:'Walk'}:null
        if(last)tracking.book.lastPlay=last
        const draw=++batters>24?.15:rng()
        const contact=batter.contact-(tracking?.baseline?.contact??0)
        const pop=batter.power-(tracking?.baseline?.power??0)
        const arm=pitcher.arm-(tracking?.baseline?.arm??0)
        const walk=tracking?.baseline ? .089+Math.max(-.019,Math.min(.019,(contact-71)*.00045-(arm-70)*.0002)) : .089
        const k=.235+(arm-contact)*.002
        // Hits occupy their own slice of the plate-appearance draw. Keep
        // power primarily in extra bases, with diminishing returns at the top.
        const park=tracking?.park??0
        const skill=(contact-70)*.0019+(pop-70)*.00065-(arm-70)*.00135
        const hit=.229+park+.086*Math.tanh(skill/.086)
        const reach=walk+hit
        p.pitches+=3+pick(3)
        let playType='Walk'
        function run(player,rbi=true){
          if(side===1&&inning>=innings&&score[1]>score[0]&&playType!=='Home run')return
          if(score[side]===score[1-side]){
            leadChange(tracking?.book,side,player,inning)
            if(tracking?.book)tracking.book.lead.play={inning,side,batter:batter.uid,runner:player.uid,pitcher:pitcher.uid,type:playType}
          }
          score[side]++;stat(player).r++;p.ra++
          if(earned.has(player))p.er++
          if(rbi)b.rbi++
        }
        if(draw<walk){
          b.bb++;p.bba++;earned.add(batter)
          let runner=batter
          for(let i=0;runner&&i<3;i++)[runner,bases[i]]=[bases[i],runner]
          if(runner)run(runner)
          continue
        }
        b.ab++
        if(draw<walk+k){
          if(last)last.type='Strikeout'
          outs++;b.k++;p.so++;p.outs++;stat(defense[0]).po++
          continue
        }
        const actor=defense[1+pick(7)]
        const error=draw>=k+reach&&draw<k+reach+.011+(75-actor.field)*.0002
        if(draw<k+reach||error){
          let distance=1
          if(error){
            stat(actor).errors++
            earned.delete(batter)
          }else{
            b.h++;p.ha++;earned.add(batter)
            const power=rng()
            const homer=.14+park+(pop-70)*.0027
            if(power<homer){distance=4;b.hr++;p.hra++}
            else if(power<homer+.018){distance=3;b.triples++}
            else if(power<homer+.224){distance=2;b.doubles++}
          }
          playType=error?'Error':['','Single','Double','Triple','Home run'][distance]
          if(last)last.type=playType
          for(let i=2;i>=0;i--)if(bases[i]){
            const runner=bases[i]
            bases[i]=null
            const extra=i>0&&distance===1&&!error&&rng()<runner.speed/145?1:0
            const to=i+distance+extra
            if(to>=3)run(runner,!error)
            else bases[to]=runner
          }
          if(distance===4)run(batter)
          else bases[distance-1]=batter
          if(!error)tracking?.hit?.(batter,pitcher,distance,inning,side)
          if(onHit&&!error)onHit({inning,side,batter:batter.name,distance,score:[...score]})
          if(distance===1&&!bases[1]&&!(side===1&&inning>=innings&&score[1]>score[0])&&rng()<.08){
            if(rng()<.72+(batter.speed-70)*.006){bases[1]=batter;b.sb++}
            else{
              b.cs++;p.outs++;outs++;creditOut(stat,[defense[0],defense[4]])
              if(last)last.type='Caught stealing'
            }
            bases[0]=null
          }
          continue
        }
        const ground=actor===defense[1]||rng()<.47
        if(last){
          last.type=ground?'Ground out':'Fly out'
          const slot=defense.indexOf(actor)
          last.fielder=actor.uid
          last.angle=ground?([0,37,16,-36,-19,35,12,-18][slot]??0):([0,27,15,-32,-16,-26,0,26][slot]??0)
          last.feet=ground?95:slot<5?115:284
        }
        if(ground&&bases[0]&&outs<2&&rng()<.27){
          bases[0]=null;outs+=2;p.outs+=2
          creditOut(stat,[actor,defense[2]])
          creditOut(stat,[defense[2],defense[1]])
          for(const player of new Set([actor,defense[2],defense[1]]))stat(player).dp++
        }else{
          if(!ground&&outs<2&&bases[2]&&rng()<.4){
            playType='Sacrifice fly';if(last)last.type=playType;b.ab--;b.sf++;run(bases[2]);bases[2]=null
          }
          outs++;p.outs++
          creditOut(stat,ground?[actor,defense[1]]:[actor])
        }
      }
      onHalf?.(inning,side,[...score])
      if(tracking?.stopAfter===2*inning-1+side)return {runs:score,stats,order,inning,side}
    }
    if(inning>=innings&&score[0]!==score[1])break
  }
  if(score[0]===score[1]){
    // Bound pathological random sources as well as exceptionally long extra-inning ties.
    const side=pick(2),b=stat(clubs[side].roster[order[side]%9]),p=stat(pitchers[1-side])
    leadChange(tracking?.book,side,null,inning)
    score[side]++;b.ab++;b.h++;b.hr++;b.r++;b.rbi++;p.ha++;p.hra++;p.ra++;p.er++;p.pitches++
  }
  return {runs:score,stats}
}

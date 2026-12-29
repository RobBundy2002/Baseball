import {teams} from './data/teams.js'
import {conference,conferences} from './universe-data.js'
import {stats,rating} from './universe-engine.js'

const titles=['All-Star Game','Futures Game','Home Run Derby','Hit to the gaps']
export function weekendPanel(s,club,button,select,panel){
  if(!s.stars)return ''
  const park=select('Weekend venue',teams.map(t=>[t.index,t.city+' · '+t.stadium]),club)
  const entrant=select('Weekend hitter',s.stars.derby.map(([uid,n],i)=>[i,s.people[uid].name+' · '+n+' HR']),0)
  const games=titles.slice(0,2).map((label,i)=>'<div><h4>'+label+'</h4><div class="u-tools">'+
    conferences.map((side,j)=>button('weekend '+i+' '+j,'Play '+side,j?'':'u-primary')).join('')+
    button('weekend '+i+' 2','Watch')+'</div></div>').join('')
  return panel('All-Star Weekend · '+s.year,
    '<p>Play the selected lineups in a three-inning exhibition. Standings, awards and the simulated results below stay unchanged.</p>'+
    '<div class="u-grid">'+games+'</div><h4>Skills competition</h4>'+
    '<p>Choose a Derby finalist. Beat the other seven hitters in ten outs, or take six swings and hit fair balls into the called fields. Takes are free.</p>'+
    '<div class="u-tools">'+entrant+button('weekend 2 0','Play Derby','u-primary')+button('weekend 3 0','Hit to the gaps')+'</div>',park)
}

// Matchups use the selected season's player IDs, not today's exhibition roster.
// Preserve a real host park ID for geometry and use separate conference codes
// for the scorebug. Copy every player so substitutions cannot change the save.
export function weekendGame(s,event,choice,host,hitter=0){
  if(!s.stars||!titles[event]||!teams[host]||![0,1,2].includes(choice))throw Error('Unavailable All-Star event')
  const skill=event===3,derby=event>=2,future=event===1
  const selected=future?s.stars.future:s.stars.all
  const entries=s.stars.derby
  if(derby&&!entries[hitter])throw Error('Choose a Derby finalist')
  const venue=teams[host],log=future?'farm':'lines'
  const member=uid=>({...s.people[uid],season:stats(s,uid,log)})
  const active=new Set(selected.teams.flat())
  const squads=selected.teams.map((ids,side)=>{
    const roster=ids.map(member)
    const source=side?venue:teams.find(t=>t.index!==host&&conference(t.index)===side)
    const reserves=[]
    if(!derby){
      const pool=s.people.filter(p=>p.level===Number(future)&&!p.retired&&!p.injury&&!active.has(p.uid)&&conference(p.club)===side)
      pool.sort((a,b)=>rating(s[log][b.uid]||{})-rating(s[log][a.uid]||{}))
      for(const relief of [false,true])for(const p of pool.filter(p=>(p.pos===9)===relief).slice(0,3)){
        reserves.push({...member(p.uid),relief})
      }
    }
    return {...source,primary:side?'#125396':'#a1243f',secondary:side?'#8dd5ff':'#ffbb91',
      nickname:conferences[side]+(future?' Futures':' All-Stars'),code:side?'NL':'AL',roster,reserves}
  })
  const weekend={event,title:titles[event],year:s.year,skill}
  const result={away:squads[0],home:squads[1],user:choice%2,watching:choice===2,innings:3,
    level:s.difficulty??1,time:future?1:2,universe:'weekend-'+s.year,weekend}
  if(derby){
    const [uid]=entries[hitter],bat=member(uid)
    const side=selected.teams.findIndex(ids=>ids.includes(uid))
    result.user=side<0?conference(bat.club):side
    result.watching=false
    const roster=squads[result.user].roster
    let slot=roster.findIndex(p=>p.uid===uid)
    if(slot<0){slot=0;roster[0]=bat}
    weekend.scores=entries.filter(([id])=>id!==uid).map(([,n])=>n)
    result.derby={slot,club:bat.club,round:skill?'Skills':'All-Star Derby',target:Math.max(...weekend.scores)}
    result.practice='bat';result.innings=1
  }
  return result
}

import {playerName} from './pa.js'
import {teamClip} from './broadcast.js'
import {teams} from './data/teams.js'
import {rates,newStatLine} from './franchise-stats.js'

const key=n=>'story-'+n
export function numberClips(n){
  if(!Number.isSafeInteger(n)||n<0||n>=1000000)return []
  if(n<20)return [key(444+n)]
  const unit=n>=1000?1000:n>=100?100:10
  const high=Math.floor(n/unit)
  return [...(unit===10?[key(462+high)]:[...numberClips(high),key(unit===100?472:473)]),...(n%unit?numberClips(n%unit):[])]
}
// Years live in the chapter graphics. Only baseball stats use the number bank.
// Averages use ballpark shorthand. Keep the last two places together
// so .275 and 3.13 read as "two seventy-five" and "three thirteen".
export function rateClips(value,kind){
  const avg=kind==='avg'
  const [whole,fraction]=value.toFixed(avg?3:2).split('.')
  if(avg&&whole==='1')return numberClips(1000)
  const hundreds=avg?Number(fraction[0]):Number(whole)
  const rest=Number(fraction.slice(-2))
  if(!rest)return avg?numberClips(hundreds*100):numberClips(hundreds)
  if(avg&&!hundreds)return numberClips(rest)
  return [...numberClips(hundreds),...(rest<10?numberClips(0):[]),...numberClips(rest)]
}
const awards={'Most Valuable Player':485,'Cy Young Award':486,'Rookie of the Year':487,'Gold Glove':488,'Silver Slugger':489,
  'All-Star Selection':490,'Batting Champion':491,'States Cup champion':492,'Hall of Fame':493,'Home Run Leader':504,
  'Hits Leader':505,'Strikeout Leader':506,'Saves Leader':507,'Wins Leader':508,'RBI Leader':509,'Stolen Base Leader':510,'ERA Leader':511}
const statIds={h:475,hr:476,rbi:477,so:478,sv:479,w:480}
const stat=(l,k)=>k==='era'?[key(481),...rateClips(l.era,'era')]:k==='avg'?[key(482),...rateClips(l.avg,'avg')]:[...numberClips(l[k]),key(statIds[k])]

export function commentary(slides){
  // The digits were read by a different voice. Keep the career host on
  // the mic and let the stat line carry the exact totals and rates.
  const profile=slides.some(s=>s.intro||s.career||s.totals)
  const used=new Set(),named=new Set()
  function pick(choices){
    const result=choices.find(n=>!used.has(n))
    if(!result)return []
    used.add(result)
    return [typeof result==='string'?result:key(result)]
  }
  return slides.map((s,index)=>{
    const p=s.player,q=s.shot,name=p&&!named.has(p.uid)?playerName(p):[]
    const calls=[],contact=[],lift=[]
    if(s.desk||s.ceremony==='conference')return {calls:s.read?pick([s.read]):[],contact,lift,victory:[]}
    const club=()=>teamClip(teams[s.team])
    const victory=[]
    if(q?.final){
      // A championship is never called in the contact or pre-pitch track.
      const hero=q.people?.[q.walkoff?q.batter:q.pitcher]
      const nameCall=hero&&!named.has(hero.uid)?playerName(hero):[]
      const finish=q.walkoff&&/^home run$/i.test(q.type)?['diamondLive-4',541]:q.walkoff?[541,543]:[541,542,543]
      victory.push(...pick(finish),...nameCall,teamClip(teams[q.banner.team]))
      if(nameCall.length)named.add(hero.uid)
      lift.push(...pick([544,543]))
    }
    if(q){
      if(!s.career&&name.length&&!q.out&&!q.final){calls.push(...name);named.add(p.uid)}
      if(q.walkoff&&!q.final)victory.push(...pick(/^home run$/i.test(q.type)?['diamondLive-4']:q.type==='Walk'||q.type==='Sacrifice fly'||q.type==='Error'?[546]:['diamondLive-17',546]))
      if(/^home run$/i.test(q.type)){
        const dir=q.angle< -14?'diamondLive-0':q.angle>14?'diamondLive-2':'diamondLive-1'
        if(!q.walkoff)contact.push(...pick([dir,...(q.feet>=412?['diamondLive-7']:[]),546]))
        // Distances stay on the score graphic.
      }else if(q.type==='Strikeout'){
        contact.push(...pick(q.final?[538,535,534]:[534,535,536,537]))
        // Keep statistical reads in the chapter breaks so the call can breathe.
      }else if(q.walkoff)contact.push(...pick(q.type==='Sacrifice fly'?[539]:[]))
      else if(q.out)contact.push(...pick(q.type==='Fly out'?[539]:[540]))
      else if(q.type!=='Walk')contact.push(...pick(q.type==='Double'?[558,546]:q.type==='Triple'?[560,546]:[559,546]))
    }else if(s.ceremony){
      if(!s.speech)calls.push(...name,...(s.ceremony==='ring'?[club(),key(543)]:s.ceremony==='record'?[key(564),...(profile?[]:numberClips(s.record))]:s.ceremony==='induction'?[key(493)]:[key(576)]))
      if(name.length)named.add(p.uid)
    }else if(s.game&&s.opponent!=null){
      const [winner,loser]=[...s.game.runs].sort((a,b)=>b-a)
      calls.push(club(),...numberClips(winner),teamClip(teams[s.opponent]),...numberClips(loser))
    }else if(s.intro){
      calls.push(key(name.length?494:516),...name)
      named.add(p.uid)
    }else if(s.line){
      const l=rates({...newStatLine(),...s.line})
      if(s.totals){
        if(p.inducted)calls.push(key(493))
        calls.push(key(495))
      }else{
        if(!s.career&&p)calls.push(...playerName(p))
        for(const award of s.honors||[]){
          const id=awards[award.split(' · ')[0]]
          if(id)calls.push(key(id===490&&used.has(490)?549:id))
          used.add(id)
        }
      }
      const fields=p.pos===9?['w','sv','so','era']:['h','hr','rbi','avg']
      const available=fields.filter(k=>l[k]!=null&&l[k]>0)
      const focus={'Strikeout Leader':'so','Saves Leader':'sv','Wins Leader':'w','ERA Leader':'era','Home Run Leader':'hr','RBI Leader':'rbi','Hits Leader':'h','Batting Champion':'avg'}[s.honors?.[0]]
      const selected=s.totals?available:[...new Set([focus,available[index%available.length],available.at(-1)])].filter(k=>available.includes(k)).slice(0,2).sort((a,b)=>fields.indexOf(a)-fields.indexOf(b))
      if(profile){
        if(!calls.length)calls.push(...pick([517,497,518]))
      }else for(const field of selected)calls.push(...stat(l,field))
    }else if(s.wins!=null)calls.push(key(555),club(),...numberClips(s.wins),key(480))
    else calls.push(club(),...(s.cup?[key(492)]:pick([502,565])))
    return {calls,contact,lift,victory}
  })
}

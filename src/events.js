import {teams,makeRoster,positionCodes} from './data/teams.js'
import {classic} from './data/parks.js'
import {rosterFor} from './rosters.js'
import {simulateGame} from './franchise-stats.js'
import {affiliate,levels} from './universe-data.js'

export const vintage=teams.filter(classic).map(t=>t.index)
export const paths={pitch:'Pitcher',closer:'Closer',both:'Two-way',field:'Position lock'}
export const stages=['AA','AAA','Major league']
export const pathLevel=c=>c.xp>=105?0:c.xp>=40?1:2
const rating=(p,k)=>k===9?p.arm*2+p.field:p.contact+p.power+p.speed*.5+p.field*.5
export function newPath(club,role,slot){
  if(!teams[club]||!Object.hasOwn(paths,role)||!Number.isInteger(slot)||slot<0||(role==='closer'?slot<13||slot>15:slot>9)||role==='field'&&slot>=8)throw Error('Choose a valid position.')
  return {club,role,slot,games:0,xp:0,totals:{},log:[]}
}
function squad(team,players){
  return {...team,roster:players.slice(0,10),reserves:players.slice(10).map((p,i)=>({...p,relief:i>=3}))}
}
export function chapter(c){
  const level=pathLevel(c),player=c.role==='pitch'
  if(c.role==='closer')return {title:'Ninth inning · '+(1+c.games%3)+'-run lead',detail:'Finish the game from the bullpen. A tying run costs you the save.',choices:['Earn the save','Strike out two']}
  const plots=[
    ['The call-up','Earn a place in the big-league lineup.'],
    ['One step away','The staff is watching for consistency at AAA.'],
    ['First impressions','Give the AA coaches something to write home about.']
  ]
  const [title,intro]=plots[level]
  const journal=c.chapters||[]
  const last=journal[0],run=journal.findIndex(x=>!x.met)
  const streak=run<0?journal.length:run
  const detail=last&&last.club!==levels[level]?'Your promotion is official. The new staff wants to see what earned you the call.':
    streak>=3?'The coaching staff has seen you deliver '+streak+' times in a row. Keep the streak alive.':
    last&&!last.met&&journal[1]&&!journal[1].met?'Two missed assignments. The manager wants one clean game to reset.':
    last&&!last.met?'Last time out, the target slipped away. Pick a new approach today.':intro
  const win=c.games%3===2,home=c.games%2===0
  const scene=win?'A series decider':last&&last.club!==levels[level]?'A new clubhouse':home?'In front of the home crowd':'On the road'
  return {title:scene+' · '+title,detail,choices:win?['Win the series finale',player?'Record six outs':'Get on base twice']:
    player?['Strike out two','Throw six scoreless outs']:['Collect a hit','Drive in a run or record two outs']}
}
export function pathGame(c){
  const level=pathLevel(c),side=c.games%2?0:1
  const club=i=>{
    const t=affiliate(i,level)
    const players=level?makeRoster(t.id+'-farm-'+level,16):rosterFor(t)
    return squad(t,players)
  }
  const mine=club(c.club),other=club((c.club+1+(c.games*17)%49)%50)
  const star={...rosterFor(teams[c.club])[c.slot]}
  for(const k of ['contact','speed','arm','power','field'])star[k]=Math.min(99,star[k]+Math.floor(c.xp/35))
  if(!level&&c.role==='both'&&c.slot!==9&&c.slot!==8)mine.roster[c.slot]=mine.roster[8]
  if(c.role==='closer'){
    star.relief=true
    star.penRole='Closer'
    mine.reserves=mine.reserves.filter(p=>p.id!==star.id)
  }
  if(c.role!=='field')mine.roster[9]=star
  if(c.role==='field')mine.roster[c.slot]=star
  if(c.role==='both'){
    mine.roster[8]=star
    // Lead off as the DH and take the mound with the same stat identity.
    mine.order=[8,1,2,3,4,5,6,7,0]
    ;[mine.roster[0],mine.roster[8]]=[mine.roster[8],mine.roster[0]]
  }
  return {away:side?other:mine,home:side?mine:other,user:side,innings:c.role==='closer'?9:3,
    mode:{kind:'path',label:levels[level]+' · '+paths[c.role],role:c.role,star:star.id,lock:c.role==='field'?c.slot+1:0,round:c.games}}
}
export function creditPath(c,g){
  if(c.games!==g.opts.mode.round)return ''
  const s=g.stats.get(g.opts.mode.star)||{}
  const story=chapter(c)
  const won=g.runs[g.opts.user]>g.runs[1-g.opts.user]
  const closer=c.role==='closer'
  const saved=closer&&won&&g.runs[1-g.opts.user]<g.path.entryLead+g.path.entryRuns&&s.outs>=3
  if(closer){
    const key=saved?'sv':'bs'
    c.totals[key]=(c.totals[key]||0)+1
  }
  const targets=closer?[saved,s.so>=2]:c.games%3===2?[won,c.role==='pitch'?s.outs>=6:(s.h||0)+(s.bb||0)>=2]:
    c.role==='pitch'?[s.so>=2,s.outs>=6&&!s.er]:[s.h>=1,s.rbi>=1||s.po>=2]
  const goal=story.choices[c.goal],met=goal&&targets[c.goal]
  const earned=(met?4:0)+5+(s.so||0)*2+(s.outs||0)+(s.h||0)*4+(s.hr||0)*4+(s.assists||0)*3+(s.po||0)*2+
    (g.runs[g.opts.user]>g.runs[1-g.opts.user]?5:0)
  const before=pathLevel(c)
  for(const k of ['h','ab','hr','so','outs','er','po','assists','errors'])c.totals[k]=(c.totals[k]||0)+(s[k]||0)
  if(goal){
    const entries=c.chapters??=[]
    entries.unshift({game:c.games+1,goal,met:!!met,club:levels[before]})
    if(met)c.trust=(c.trust||0)+1
    delete c.goal
  }
  c.games++;c.xp+=earned
  const line=levels[before]+(closer?(saved?' · Save':' · Blown save'):'')+' · '+g.runs.join('–')+' · +'+earned+' XP'+(before!==pathLevel(c)?' · Promoted to '+levels[pathLevel(c)]:'')
  c.log.unshift(line+(goal?(met?' · Goal met (+4 XP)':' · Goal missed') :''));c.log.length=Math.min(6,c.log.length)
  return line
}

export function customPark(team,d){
  const [lf,lc,cf,rc,rf]=d.distances
  if(![lf,lc,cf,rc,rf].every((v,i)=>Number.isInteger(v)&&v>=[295,340,365,340,295][i]&&v<=[365,410,435,410,365][i])||
    !(d.height>=6&&d.height<=30)||!/^#[0-9a-f]{6}$/i.test(d.seats)||!/^[\p{L}\d .'-]{1,32}$/u.test(d.name))throw Error('Check the park name, fence distances and wall height.')
  const stakes=[lf,(lf+lc)/2,lc,(lc+cf)/2,cf,(cf+rc)/2,rc,(rc+rf)/2,rf]
  return {...team,stadium:d.name,customPark:{stakes,caps:Array(5).fill(d.height),seats:d.seats,items:d.items||[]},
    dims:[lf,cf,rf],wall:d.height*.3048,turfCut:d.cut}
}

function series(ids,best){
  return ids.slice(0,ids.length/2).map((high,i)=>({a:ids.at(-1-i),b:high,w:[0,0],best}))
}
export function competition(type,ids,year=1962,innings=3){
  if(type==='heritage')ids=vintage.slice()
  else if(![4,8,16].includes(ids.length)||new Set(ids).size!==ids.length||ids.some(i=>!teams[i]))throw Error('Choose a different club for each seed.')
  const s={type,ids,year,innings,log:[],rounds:[],champion:null}
  if(type==='heritage'){
    s.table=ids.map(id=>({id,w:0,l:0,diff:0}))
    s.schedule=[]
    const wheel=ids.slice()
    for(let day=0;day<ids.length-1;day++){
      for(let i=0;i<ids.length/2;i++)s.schedule.push([wheel[i],wheel.at(-1-i)])
      wheel.splice(1,0,wheel.pop())
    }
    s.schedule.push(...s.schedule.map(([a,b])=>[b,a]))
  }else if(type==='draft')s.picks=[]
  else s.rounds.push(series(ids,type==='post'?3:1))
  return s
}
export function nextFixture(s){
  if(s.champion!=null)return
  if(s.schedule?.length)return s.schedule[0]
  const m=s.rounds.at(-1)?.find(g=>g.winner==null)
  if(m)return m.w[0]+m.w[1]===1?[m.b,m.a]:[m.a,m.b]
}
export function advanceEvent(s,runs){
  const fixture=nextFixture(s)
  if(!fixture||runs[0]===runs[1])return false
  const [a,b]=fixture,winner=runs[0]>runs[1]?a:b
  s.log.push([a,b,...runs])
  if(s.schedule?.length){
    s.schedule.shift()
    for(const row of s.table)if(row.id===a||row.id===b){
      row[row.id===winner?'w':'l']++;row.diff+=(row.id===a?1:-1)*(runs[0]-runs[1])
    }
    s.table.sort((x,y)=>y.w-x.w||y.diff-x.diff||x.id-y.id)
    if(!s.schedule.length)s.rounds.push(series(s.table.slice(0,4).map(t=>t.id),3))
  }else{
    const round=s.rounds.at(-1),m=round.find(g=>g.winner==null)
    if(++m.w[Number(winner===m.b)]>m.best/2)m.winner=winner
    if(round.every(g=>g.winner!=null)){
      if(round.length===1)s.champion=winner
      else s.rounds.push(series(round.map(g=>g.winner),s.type==='cup'?1:3))
    }
  }
  return true
}
const draftOwner=n=>Math.floor(n/4)%2?3-n%4:n%4
export function pool(s,slot){
  return teams.filter(t=>!s.picks.some(([owner,i,k])=>i===t.index&&k===slot))
    .map(t=>({team:t,p:rosterFor(t)[slot]})).sort((a,b)=>rating(b.p,slot)-rating(a.p,slot))
}
export function draft(s,slot,index){
  if(!s.picks||s.picks.length>=40||!Number.isInteger(slot)||slot<0||slot>9||
    s.picks.some(([owner,,k])=>owner===0&&slot===k)||!pool(s,slot).some(x=>x.team.index===index))return false
  s.picks.push([0,index,slot])
  while(s.picks.length<40&&draftOwner(s.picks.length)!==0){
    const cpu=draftOwner(s.picks.length)
    const open=positionCodes.slice(0,10).map((_,i)=>i).filter(k=>!s.picks.some(([owner,,j])=>owner===cpu&&k===j))
    const pick=open[(cpu+s.picks.length)%open.length]
    s.picks.push([cpu,pool(s,pick)[0].team.index,pick])
  }
  if(s.picks.length===40)s.rounds.push(series(s.ids,3))
  return true
}
export function eventTeam(s,index){
  const t=teams[index]
  if(s.type==='heritage'){
    const lineup=makeRoster(t.id+'-vintage-'+s.year,16).map(p=>({...p,
      power:Math.max(32,p.power-(s.year===1938?14:s.year===1947?7:0)),speed:Math.min(98,p.speed+(s.year===1938?8:0))}))
    return squad({...classic(t),stadium:classic(t).stadium.split(' • ').at(-1)},lineup)
  }
  const lineup=rosterFor(t)
  if(s.type==='draft'){
    for(const [owner,source,k] of s.picks)if(s.ids[owner]===index)lineup[k]=rosterFor(teams[source])[k]
  }
  return squad(t,lineup)
}
export function simulateEvent(s){
  const next=nextFixture(s)
  if(!next)return false
  const [a,b]=next.map(i=>eventTeam(s,i))
  return advanceEvent(s,simulateGame(a,b,s.innings).runs)
}

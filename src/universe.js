import {facilities,facilityLevel,credits,upgrade,assign,careerLeaders,broadcastNotes,transactionNotes,matchupMemory,clubStories} from './development.js'
import {staffCard,clubhouse,hireManager,candidates,styles,morale,bestGames,seasonBest} from './universe-staff.js'
import {openClubGuide} from './club-guide.js'
import {scoutVisit,recruit,hallPoints,ballotMinimum,extensionTerms} from './universe-engine.js'
import {beginFantasy,draftScreen,fantasyPick} from './universe-draft.js'
import {weekendPanel,weekendGame} from './all-star-weekend.js'
import {headshot,clearPortraitCache} from './portrait.js'
import './universe.css'
import {logo,icon} from './art.js'
import {teams,refreshLocalRoster,positionCodes} from './data/teams.js'
import {heritage} from './data/heritage.js'
import {innings} from './franchise-stats.js'
import {sprayPoint} from './scouting.js'
import {careerHitLocations} from './universe-archive.js'
import {counterOffer,rivalBids,hireTrainer,rehab,marketEligible,marketQuote,payrollLimit,offerContract,programs,assignStaff,hearings,fileHearing,awardSalary,rivalryRecord,workload,readiness,scout,draftBoard,extend,salary,ballot,milestones,leagueTicker,nextArm,depth,uniqueNames,assessTrade,trade,editCard,isReserve,cardFor,hallThreshold,hallYears,hallRequired,createWorld,updateRotation,restoreHallVotes,syncLocalStarters,advanceDay,range,fixtures,rank,stats,role,value,nextYear,swap,lineup,broadcastLineup,runMatch,rating,seeds} from './universe-engine.js'
import {affiliate,levels,locations,stages,needed,groups,division,divisions,conferences,dateLabel,occasions,calendar} from './universe-data.js'
import {civicData} from './universe-city.js'
import {signAlumnus,alumniPool,playerHistory,allTimeTeam} from './league-legacy.js'
import {finalDay,racePacket} from './league-race.js'
import './league-race.css'
import {gameScenes,gameStory,completed,seasonFilm,historyFilm,playerFilm,honorFilm,ringFilm} from './league-stories.js'
import {archive,film,museum,networkChannel,exportSeason} from './league-theater.js'
import {checkpoint,loadSlot,saveSlot,deleteSlot,usedSlots,slotSummary,slotDirectory} from './universe-save.js'

const yearSteps=[10,20,30]
const leagueSlots=range(10).map(i=>i+1)
const modes=['Today','My players','Standings','Schedule','Leaders','Cities','Farm system','Postseason','All-Stars','Front office','History']
const escape=v=>String(v).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';')
const button=(key,label,cls='')=>`<button type="button" data-u="${key}" class="${cls}">${label}</button>`
const select=(name,values,selected)=>`<select data-filter="${name}" aria-label="${name}">${values.map(([v,title])=>`<option value="${v}" ${v==selected?'selected':''}>${escape(title)}</option>`).join('')}</select>`
const table=(cols,rows,kind='')=>`<div class="u-scroll ${kind}" tabindex="0"><table><thead><tr>${cols.split('|').map(k=>'<th scope="col">'+k+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const panel=(title,content,extra='')=>`<section class="u-panel"><header><h3>${title}</h3>${extra}</header>${content}</section>`
const club=(i,label)=>button('city '+i,logo(teams[i])+(label||teams[i].state),'u-link')
const num=n=>n==null?'–':n.toFixed(3).replace(/^0/,'')
const stamp=s=>s.winner!==null?'Offseason':s.day>=100?stages[s.rounds.length-1]:occasions[s.day]||'Game '+(s.day+1)+' of 100'
const delay=()=>new Promise(resolve=>setTimeout(resolve,0))
const clubs=teams.map(t=>[t.index,t.state])
const posOptions=[['h','Hitters'],['p','Pitchers']]
const years=[['lines','Regular season'],['post','Playoffs'],['career','Career']]
const lineText=st=>st.outs?innings(st.outs)+' IP · '+st.so+' K · '+(st.era?.toFixed(2)??'–')+' ERA':st.h+' H · '+st.hr+' HR · '+st.rbi+' RBI · '+num(st.avg)+' AVG'
const batColumns='AB|R|H|HR|RBI|BB|K'
const armColumns='Dec|IP|H|ER|BB|SO|ERA|WHIP'
function boxValues(row,arm){
  const [,,ab,h,hr,rbi,outs,er,so,bb,k,r,ha,bba]=row
  // Earlier saves kept hits allowed but omitted walks allowed.
  if(!arm)return [ab,r,h,hr,rbi,bb,k]
  return [row[15]||'—',innings(outs),ha??'—',er,bba??'—',so,outs?(er*27/outs).toFixed(2):'—',
    outs&&ha!=null&&bba!=null?((ha+bba)*3/outs).toFixed(2):'—']
}
function boxTable(s,players,player){
  const batting=[],pitching=[]
  for(const row of players){
    const arm=row[14]??(s.people[row[0]]?.pos===9||row[6]>0)
    const line=[player(row[0]),...boxValues(row,arm)]
    if(arm)pitching.push(line)
    else batting.push(line)
  }
  return (batting.length?table('Hitter|'+batColumns,batting):'')+
    (pitching.length?table('Pitcher|'+armColumns,pitching):'')
}
let current,slot=1,cityLevel=0,busy=false,saving=Promise.resolve(),error='',tab='Today',clubId=45,playerId,previous='Today',gameday=null,gameId=0
let directory=new Map()
try{
  const last=Number(localStorage.getItem('slb:last-universe'))
  if(leagueSlots.includes(last))slot=last
}catch{}
function slotLabel(n){
  const row=directory.get(n)
  if(!row)return 'League '+n+(directory.has(n)?' · Saved':' · Empty')
  const label=row.name?n+' · '+row.name:'League '+n
  const club=teams[row.club]?.id
  return [label,row.year,club,row.draft?'Draft':row.champion!=null?'Offseason':row.day>=100?'Playoffs':
    row.record?row.record.w+'–'+row.record.l:'Day '+(row.day+1)].filter(Boolean).join(' · ')
}
const persist=()=>{
  const state=current,n=slot
  saving=saving.catch(()=>{}).then(()=>saveSlot(n,state)).then(()=>{directory.set(n,slotSummary(state));error=''}).catch(e=>{error=e.message})
  return saving
}
import {recordFinish} from './film-recording.js'
export function recordWorldGame(game,clip){
  const s=current
  if(!s||game.opts.universe!==[slot,s.year,s.day].join('-'))return 'Schedule changed · result not recorded'
  const [away,home]=game.teams
  const players=game.players
  const result={book:game.pitchingBook,walkoff:!!game.walkoff,division:game.opts.affiliateLevel||0,a:away.index,b:home.index,runs:game.runs,stats:game.stats,
    teams:game.teams.map((team,i)=>({roster:players[i]})),innings:game.score.map(team=>team.byInning),
    hits:[...(game.opts.leadIn?.hits||[]),...(game.archiveHits||[])],duels:[...(game.opts.leadIn?.duels||[]),...(game.liveDuels||[])]}
  advanceDay(s,result)
  const box=!result.division&&s.boxes.at(-1)?.find(g=>g.a===away.index&&g.b===home.index)
  if(box){
    box.kits={awayKit:away.kit,homeKit:home.kit,time:game.opts.time}
    box.numbers=Object.fromEntries(players.flat().map(p=>[p.uid,p.number]))
    if(s.winner!=null||result.walkoff){
      const recording=recordFinish(clip,box)
      if(recording)box.recording=recording
    }
  }
  if(game.opts.championship)game.opts.championship=s.winner!=null
  gameday=s.day-1;tab=result.division?'Farm system':'Schedule';persist()
  return 'League Universe · '+s.year+' · Full slate complete'
}
export function startInning(g){
  if(current&&g.opts.universe===[slot,current.year,current.day].join('-')&&!g.opts.affiliateLevel){
    g.lastMeeting=matchupMemory(current,g.teams[0].index,g.teams[1].index)
    g.careers=Object.fromEntries(g.players.flat().map(p=>[p.id,{h:0,ab:0,rbi:0,hr:0,...current.career[p.uid]}]))
  }
  const preview=g.opts.leadIn
  if(!preview)return
  g.inning=preview.inning+1
  g.stats=new Map(preview.stats)
  if(preview.book)g.pitchingBook=structuredClone(preview.book)
  g.score.forEach((line,i)=>{
    line.runs=preview.runs[i];line.byInning=[...preview.innings[i]];line.order=preview.order[i]
    line.hits=g.players[i].reduce((n,p)=>n+(g.stats.get(p.id)?.h||0),0)
    line.pitches=g.players[i].reduce((n,p)=>n+(g.stats.get(p.id)?.pitches||0),0)
    const arms=preview.book?.arms[i]||[]
    const team=g.teams[i],active=team.pen.find(p=>p.id===arms.at(-1)?.id)
    if(active){
      team.roster[9]=active
      team.pen=team.pen.filter(p=>!arms.some(a=>a.id===p.id))
    }
    line.stint=g.stats.get(team.roster[9].id)?.pitches??line.pitches
  })
  g.prepare()
}

export async function universe(ui,{exit,tour,play,audio=null}){
  const root=document.createElement('section')
  root.className='universe'
  ui.replaceChildren(root)
  let fantasyRole=9,recordCategory='hr',careerCategory='h'
  let rankPage=0,focus='h',period='lines',metric='h',level=1,filter='',dayRange='all',mode='Divisions',notice='',yearIndex=-1
  let stopped=false,showContenders=false
  const person=id=>current.people[id]
  const player=id=>button('player '+id,escape(person(id).name)+(current.watch.includes(id)?' ★':''),'u-name')
  const teamPick=()=>select('Team',clubs,clubId)
  const watch=id=>button('watch '+id,current.watch.includes(id)?'★ Following':'☆ Follow')
  function bio(id){
    const p=person(id)
    return `<div class="u-byline">${p.retired?'Retired':p.level<0?'Alumni':levels[p.level]} · ${role(p)} · Age ${p.age} · ${p.trait} · ${value(p)} OVR · ${p.potential} POT${p.injury?' · Injured for '+p.injury+' games':''}</div>`
  }
  function playerTable(ids,log='lines',pitch=false){
    return table(pitch?'Pitcher|Club|G|GS|W|L|SV|IP|ERA|WHIP|SO|BB|H':'Hitter|Club|G|H|AB|AVG|HR|RBI|R|OBP|SLG|OPS|SB|BB|K',ids.map(id=>{
      const p=person(id),l=stats(current,id,log)
      return [player(id),teams[p.club].id,l.g,...pitch?[l.gs||0,l.w,l.l,l.sv||0,innings(l.outs),l.era?.toFixed(2)??'–',l.whip?.toFixed(2)??'–',l.so,l.bba,l.ha]:
        [l.h,l.ab,num(l.avg),l.hr,l.rbi,l.r,num(l.obp),num(l.slg),num(l.ops),l.sb,l.bb,l.k]]
    }))
  }
  function board(ids,l=0){
    const rows=rank(current,ids,l)
    return '<div class="u-standings">'+table('Club|W|L|Pct|GB|Diff|Form',rows.map(i=>{
      const row=current.table[l][i],diff=row.rf-row.ra
      return [club(i,l?affiliate(i,l).city:null),row.w,row.l,num(row.w/(row.w+row.l||1)),current.table[l][rows[0]].w-row.w||'–',
        (diff>0?'+':'')+diff,row.streak?(row.streak>0?'W':'L')+Math.abs(row.streak):'–']
    }))+'</div>'
  }
  function feed(entries){
    return entries.map(n=>`<article class="u-news"><small>${dateLabel(n.year,n.day)} · ${n.kind}</small>
      <h4>${n.player!=null?button('player '+n.player,escape(n.title),'u-name'):escape(n.title)}</h4><p>${escape(n.detail)}</p></article>`).join('')||'<p>Updates appear after the first game.</p>'
  }
  function watchlist(s){
    const watched=s.watch
    const clubPlayers=s.clubs[clubId][0]
    const today=(s.boxes.at(-1)||[]).flatMap(g=>g.players).filter(([id])=>watched.includes(id))
    return panel('My players',`<p>Your watchlist follows players through trades, free agency and farm assignments. Custom players are added automatically.</p>
      <div class="u-tools">${teamPick()}${select('Roster',clubPlayers.map(id=>[id,person(id).name]),clubPlayers[0])}${button('open','View player')}
      </div>`)+
      (watched.length?panel('Batting',playerTable(watched.filter(id=>person(id).pos!==9),period),select('Period',years,period))+
      panel('Pitching',playerTable(watched.filter(id=>person(id).pos===9),period,true))+
      (today.length?panel('Latest box scores',boxTable(s,today,player)):'')+
      panel('Milestones & updates',feed(s.news.filter(n=>watched.includes(n.player)).slice(0,12))):panel(teams[clubId].state+' roster',playerTable(clubPlayers.slice(0,9))+playerTable([clubPlayers[9]],'lines',true)))
  }
  function collection(s,id){
    const timeline=milestones(s,id)
    const shelf=timeline.filter(e=>e.detail==='League award'||e.title==='States Cup'||e.title==='Hall of Fame')
    return '<details class="u-collection"><summary>Career timeline · '+timeline.length+' events</summary>'+
      (timeline.length?table('Year|Event|Details',timeline.map(e=>[e.year,e.title,e.detail])):'<p>Events appear as the career progresses.</p>')+'</details>'+
      '<details class="u-collection"><summary>Souvenir shelf · '+shelf.length+'</summary><div class="u-grid">'+
      (shelf.map(e=>'<article class="u-medal"><small>'+e.year+'</small><h3>'+e.title+'</h3>'+e.detail+'</article>').join('')||'<p>League awards, leading seasons, championships, and Hall of Fame honors appear here.</p>')+'</div></details>'
  }
  function previousGameNotes(s,away,home){
    const notes={}
    for(const team of [away,home]){
      const last=s.boxes.findLast(day=>day.some(g=>g.a===team||g.b===team))?.find(g=>g.a===team||g.b===team)
      for(const [id,,ab,h,hr,rbi] of last?.players||[]){
        if(ab)notes[id]='Last game · '+h+' for '+ab+(hr?' · '+hr+' HR':rbi?' · '+rbi+' RBI':'')
      }
    }
    for(const [id,team,row] of s.history.at(-1)?.lines||[]){
      if((team===away||team===home)&&!notes[id]&&row.ab)notes[id]='Last season · '+row.h+' hits · '+row.hr+' HR'
    }
    return {...notes,...broadcastNotes(s,away,home),...transactionNotes(s,away,home)}
  }
  let compareClub=null,comparePeriod='career'
  function comparison(s,id){
    const p=person(id),q=person(compareId)
    const active=compareId!=null&&q&&id!==compareId
    const action=button('compare '+id,compareId===id?'Clear comparison':active?'Pin '+escape(p.name):'Pin for comparison')
    const other=compareClub??(active?q.club:p.club)
    const candidates=s.clubs[other].flat().filter(n=>n!==id)
      .map(n=>[n,role(person(n))+' · '+person(n).name+' · '+levels[person(n).level]])
    const controls='<div class="u-tools">'+select('Comparison club',clubs,other)+
      select('Compare player',[['','Choose a player'],...candidates],active?compareId:'')+
      (active?select('Comparison season',[['career','Career'],['lines',s.year+' season'],['post',s.year+' playoffs'],
        ...s.history.slice().reverse().map(h=>[h.year,h.year+' season'])],comparePeriod):'')+'</div>'
    if(!active)return panel('Player comparison',controls+'<p>Choose another player here or pin this player and open a different profile.</p>',action)
    const archived=s.history.find(h=>String(h.year)===comparePeriod)
    const line=n=>archived?stats({old:{[n]:archived.lines.find(([uid])=>uid===n)?.[2]}},n,'old'):stats(s,n,comparePeriod)
    const rows=[p,q].map(x=>[x,line(x.uid)])
    const metrics=[['Overall',x=>value(x)],['Potential',x=>x.potential],['Contact',x=>x.contact],['Power',x=>x.power],
      ['Speed',x=>x.speed],['Fielding',x=>x.field],['Arm',x=>x.arm]]
    const scores=metrics.map(([name,get])=>{
      const a=get(p),b=get(q)
      return '<div class="u-duel"><b class="'+(a>b?'ahead':'')+'">'+a+'</b><meter min="0" max="99" value="'+a+'" aria-label="'+escape(p.name)+' '+name+'"></meter><span>'+name+'</span><meter min="0" max="99" value="'+b+'" aria-label="'+escape(q.name)+' '+name+'"></meter><b class="'+(b>a?'ahead':'')+'">'+b+'</b></div>'
    }).join('')
    return panel('Player comparison',controls+'<div class="u-pair">'+rows.map(([x,row])=>
      '<article><small>'+teams[x.club].id+' · '+role(x)+' · Age '+x.age+'</small><h4>'+player(x.uid)+'</h4><p>'+(row.ab||row.outs?lineText(row):'No appearances')+'</p></article>').join('')+
      '</div><small>Current ratings</small>'+scores+'<div class="u-tools">'+action+button('compare '+compareId,'Clear comparison')+'</div>')
  }
  function journey(s,id){
    const {years,mates}=playerHistory(s,id),pitch=person(id).pos===9
    if(!years.length)return ''
    const events=years.map(({year,club,line,index,badge,trades})=>[year,line?teams[club].id:'—',index??'—',
      [...trades.map(([day,a,b])=>'Game '+day+' · '+teams[a].id+' → '+teams[b].id),...badge.map(escape)].join(' / ')||'—'])
    return panel('Career timeline','<p>100 is league average for the season. '+(pitch?
      'Lower ERA index is better.':'Higher batting average index is better.')+'</p>'+
      table('Year|Club|'+(pitch?'ERA':'AVG')+' index|Milestones',events))+
      (mates.length?panel('Longest teammate connections',table('Teammate|Shared seasons|Titles together',
        mates.slice(0,5).map(m=>[player(m.id),m.years.join(', '),m.titles]))):'')
  }
  function profile(s){
    const p=person(playerId),id=p.uid,l=stats(s,id),career=stats(s,id,'career')
    const history=s.history.flatMap(h=>h.lines.filter(([n])=>n===id).map(([,i,row])=>[h.year,teams[i].id,lineText(stats({old:{[id]:row}},id,'old'))]))
    const best=bestGames(s,id)
    const fitness=readiness(s,p)
    const logbook=s.boxes.flatMap((day,j)=>day.flatMap(g=>g.players.filter(([n])=>n===id).map(row=>[dateLabel(s.year,j),teams[g.a].id+' at '+teams[g.b].id,...boxValues(row,row[14]??(p.pos===9)),button('box '+j+' '+day.indexOf(g),'Box score')]))).reverse()
    const attacks=p.pos===9?[]:careerHitLocations(s,id)
    const longest=attacks.reduce((best,[bases,,feet])=>bases===4?Math.max(best,feet):best,0)
    const war=p.pos===9?(l.outs*5.4/27-l.er)/10:((l.h*.77+l.doubles*.31+l.triples*.66+l.hr*1.24+l.bb*.56)-l.pa*.27)/10
    return button('back','← '+previous)+`<article class="u-card" style="--team:${teams[p.club].primary}">
      <div class="u-headshot" role="img" aria-label="${escape(p.name)} in uniform">${logo(teams[p.club])}</div><div><small>${teams[p.club].id} · #${p.number} · ${escape(p.hometown)}</small><h2>${escape(p.name)}</h2>${bio(id)}<strong>${lineText(l)}</strong></div>
      <div class="u-tools">${watch(id)}${button('documentary '+id,'Career film')}${p.retired?button('retirement '+id,'Retirement ceremony'):''}${p.inducted?button('induction '+id,'Induction speech'):''}${honorFilm(s,id,'record').length?button('recordFilm '+id,'Record celebrations'):''}${club(p.club)}${p.level===0&&s.day<50?button('vote '+id,s.votes[id]?'✓ Voted':'All-Star vote'):''}</div></article>`+
      comparison(s,id)+journey(s,id)+
      (p.level===0?panel('Game readiness','<p>'+(p.injury?escape(p.diagnosis||'Injured')+' · '+p.injury+' games remaining':
        fitness.easing?'Returning from injury · '+fitness.easing+' games to full recovery':
        fitness.penalty?'Heavy pitching workload':'Available')+
        (p.pos===9?' · Pitching load '+fitness.load.toFixed(0):'')+
        ' · '+(p.missed||0)+' games missed this season</p>'):'')+
      (p.level>=0?panel('Development',`<div class="u-tools"><strong>${value(p)} OVR</strong><span>${p.potential} potential</span><span>${value(p)-(s.openingGrades?.[id]??value(p))>=0?'+':''}${value(p)-(s.openingGrades?.[id]??value(p))} since Opening Day</span>
        ${p.lastDevelopment?'<span>Last offseason · '+p.lastDevelopment.from+' → '+p.lastDevelopment.to+'</span>'+(p.lastDevelopment.changes||[]).map(([key,n])=>'<span>'+escape(key)+' '+(n>0?'+':'')+n+'</span>').join(''):''}</div>`):'')+
      collection(s,id)+panel('Season splits',playerTable([id],p.level>0?'farm':period,p.pos===9),select('Period',years,period))+
      `<div class="u-columns">${panel('Career',`<p>${lineText(career)}</p><p>${s.streak[id]||0} game hit streak · ${s.hall.includes(id)?'Hall of Fame':p.retired?'Retired '+p.retired:'$'+p.salary+'M · '+p.years+' years'}</p><p>Estimated wins above replacement · ${war.toFixed(1)} (simplified run model)</p>`+table('Year|Club|Totals',history))}
      ${p.pos===9?panel('Opposing hitters',table('Player|PA|H|HR',Object.entries(s.meet).filter(([,m])=>m[id]).map(([k,m])=>[player(+k),...m[id]]).sort((a,b)=>b[1]-a[1]).slice(0,15))):
        panel('Career batted balls',`<svg viewBox="0 0 320 175" class="u-spray"><path fill="#22563e" stroke="#7dbe81" d="M160 169L70.2 79.2A127 127 0 0 1 249.8 79.2Z"/><path stroke="#dfc898" fill="none" d="M160 169l-30 -30 30 -30 30 30Z"/>${attacks.map(row=>{const [d,,r]=row,[x,y]=sprayPoint(row);return `<circle cx="${x}" cy="${y}" r="${d===4?2.2:1.35}" opacity="${d===4?0.95:0.55}" fill="${d===4?'#ffc15f':'#fff'}"><title>${r} ft</title></circle>`}).join('')}</svg><p>${attacks.length} of ${career.h} career hits mapped · Regular season${longest?` · Home runs in gold · Scaled to each fence · Longest ${longest} ft`:""}</p>`)}</div>`+
      (p.pos!==9?panel('Pitcher matchups',table('Pitcher|PA|H|HR',Object.entries(s.meet[id]||{}).map(([k,v])=>[player(+k),...v]))):'')+
      panel('Career highlights',best.length?table('Season|Game|Opponent|Score|Line',best.map(g=>[g.year,g.day,g.vs,g.runs,g.text])):'<p>Standout games will appear as box scores accumulate.</p>')+
      panel('Game log',table('Date|Matchup|'+(p.pos===9?armColumns:batColumns)+'|',logbook))
  }
  function raceAction(s){
    if(s.day===99)return button('raceDay','Sim & watch final day','u-primary')
    return s.boxes[99]?button('raceDay','Replay final day'):''
  }
  function slate(s){
    const i=gameday??s.day,done=s.boxes[i]
    const games=done?.map(g=>[g.a,g.b])??(i===s.day?fixtures(s):calendar(s.year,s.scheduleVersion??1)[i]||[])
    const days=range(Math.max(100,s.day+Number(s.winner===null)))
    const rows=games.map(([a,b],n)=>[a,b,n]).filter(([a,b])=>dayRange==='all'||[a,b].includes(clubId))
    return panel('Scoreboard',`<div class="u-tools">${select('Date',days.map(d=>[d,dateLabel(s.year,d)+(d===s.day?' · Next':'')]),i)}
      ${select('Schedule',[['all','All teams'],['one','Selected team']],dayRange)}${teamPick()}${button('now','Today')}${raceAction(s)}</div>`+
      '<div class="u-slate">'+rows.map(([a,b,n])=>{
        const status=done?button('box '+i+' '+n,done[n].runs.join(' – ')+' · Final'):'<span>at</span>'
        return `<div class="u-fixture">
          <div class="u-score-row">${club(a,teams[a].id)}${status}${club(b,teams[b].id)}</div>
          <small>${teams[b].stadium}</small>
          ${!done&&i===s.day?'<div class="u-fixture-actions">'+button('select '+n,'Watch or play')+button('single '+n,'Sim day & see box')+'</div>':''}
        </div>`
      }).join('')+'</div>')+
      (!done&&rows.length&&i===s.day?matchup(s,rows.find(r=>r[2]===gameId)?.[2]??rows[0][2]):'')
  }
  function matchup(s,index){
    const [a,b]=fixtures(s)[index]||[]
    if(a==null)return ''
    const away=lineup(s,a,0,nextArm(s,b).throws),home=lineup(s,b,0,nextArm(s,a).throws)
    return panel(teams[a].state+' at '+teams[b].state,`<p>${escape(away.roster[9].name)} vs. ${escape(home.roster[9].name)} · ${home.stadium}</p>
      <div class="u-tools">${select('Start inning',range(9).map(i=>[i,i?'Inning '+(i+1):'First pitch']),0)}
      ${button('play '+index+' 0','Play away') }${button('play '+index+' 1','Play home','u-primary') }${button('play '+index+' 2','Watch broadcast')}</div>
      <p>The rest of the slate finishes with this game. Earlier innings are simulated if you start late.</p>`)
  }
  function box(s){
    const g=s.boxes[gameday][gameId]
    return button('returnScores','← Scoreboard')+panel(teams[g.a].nickname+' '+g.runs[0]+'  •  '+teams[g.b].nickname+' '+g.runs[1],
      table('Club|'+range(Math.max(...g.innings.map(row=>row.length))).map(i=>i+1).join('|')+'|R',
        [g.a,g.b].map((c,k)=>[club(c),...range(Math.max(...g.innings.map(row=>row.length))).map(i=>g.innings[k][i]??'×'),g.runs[k]])))+
      [g.a,g.b].map((c,side)=>panel(teams[c].state,boxTable(s,g.players.filter(p=>p[1]===side),player))).join('')+
      panel('Scoring highlights',g.hits.filter(h=>h[2]===4).map(([id,p,,n,,,d])=>'<p>Inning '+n+' · '+player(id)+' homered off '+player(p)+' · '+d+' ft</p>').join('')||'<p>No simulated home runs.</p>')
  }

  function cities(s){
    const i=clubId,t=affiliate(i,cityLevel),c=civicData(s,i,cityLevel),q=division(i),legend=heritage[t.id]
    const pickCity=`<div class="u-tools">${select('City level',levels.slice(0,3).map((v,j)=>[j,v]),cityLevel)}
      ${select('City',teams.map(x=>[x.index,affiliate(x.index,cityLevel).city+', '+x.id]).sort((a,b)=>a[1].localeCompare(b[1])),i)}</div>`
    const org=s.clubs[i],titles=c.champs.join(' · ')
    const last=s.boxes.flatMap(slate=>slate.filter(g=>[g.a,g.b].includes(i))).slice(-5).reverse()
    const map=pickCity+`<div class="u-columns u-map">${panel('United States',`<div class="u-mapfield">${locations.map(([x,y],j)=>`<button data-u="map ${j}" style="left:${x}%;top:${y}%;--color:${teams[j].primary}" class="${j===i?'picked':''}" title="${teams[j].state} · ${affiliate(j,cityLevel).city}">${teams[j].id}</button>`).join('')}</div><p>Choose a state to follow its season. Alaska and Hawaii appear in the inset.</p>`)}
      <article class="u-card tall" style="--team:${t.primary}">${logo(t)}<div><small>${divisions[q]} · #${c.place} · ${c.record}</small><h2>${t.city}</h2><strong>${t.nickname}</strong><p>${t.stadium}</p><p>${c.season} · ${s.year}</p></div>
      <div class="u-tools">${button('tour 13',c.parade?'Victory parade':'Visit downtown','u-primary') }${button('tour 14','Fly to the park') }${cityLevel?'':button('tour 17','Founders')+(c.retired.length?button('monument '+c.retired.at(-1).uid,'Monuments'):'') }${button('tour 0','Ballpark')}${cityLevel?'':button('guide '+i,'Club guide')}</div></article></div>`
    if(cityLevel){
      const games=s.minor.slice(-6).reverse().map(day=>day.find(g=>g[0]===i||g[1]===i))
      return map+`<div class="u-columns">${panel(levels[cityLevel]+' · '+t.nickname,
        '<p>Parent club · '+club(i)+'</p><p>Featured prospect · '+player(c.star)+'</p>'+button('org '+cityLevel,'Manage affiliate'))}
        ${panel('Recent finals',table('Away|Home|Runs',games.map(g=>[affiliate(g[0],cityLevel).city,affiliate(g[1],cityLevel).city,g[cityLevel+1].join(' – ')])))}</div>`+
        panel('Batting',playerTable(org[cityLevel].slice(0,9),'farm'))+panel('Pitching',playerTable([org[cityLevel][9]],'farm',true))
    }
    return map+`<div class="u-columns">${panel('Club museum' ,`<p>Established ${legend.year} · Founding captain #${legend.number} ${legend.legend}</p><p>${escape(legend.origin??legend.story??'')}</p>
      <p>States Cup · ${titles||'No titles yet'}</p><p>Retired numbers · #${legend.number} ${c.retired.map(p=>' · #'+p.number+' '+escape(p.name)).join('')}</p>
      ${button('gallery '+i,'Walk through museum','u-primary')} ${button('hall','Hall of Fame')}<p>Manager · ${escape(staffCard(s,i).name)}</p><p>Player spotlight · ${player(c.star)}</p><p>${c.farm}</p>`,teamPick())}
      ${panel('Recent games',last.map(g=>`<p>${club(g.a,teams[g.a].id)} ${g.runs[0]} – ${g.runs[1]} ${club(g.b,teams[g.b].id)}</p>`).join('')||'<p>Opening Day awaits.</p>',button('clubGames','Schedule'))}</div>`+
      panel('Starting rotation',table('Pitcher|Assignment|Starts|IP|ERA',cardFor(s,i).pitching.map(k=>{
        const id=org[0][k],l=stats(s,id)
        return [player(id),lineup(s,i).roster[9].uid===id?'Next start':person(id).injury?'Injured':'Resting',l.gs||0,innings(l.outs),l.era?.toFixed(2)??'–']
      })))+
      panel('Active roster',players(org[0]),button('tab 6','Farm system'))+
      panel('Local headlines',feed(s.news.filter(n=>n.club===i).slice(0,5)))
  }
  function players(ids){
    return table('Name|Pos|Age|OVR|Potential|Club|Contract|Status',ids.map(id=>{
      const p=person(id)
      return [player(id),role(p),p.age,value(p),p.potential,teams[p.club].id,'$'+p.salary+'M / '+p.years+' yr',p.injury?p.injury+' games out':watch(id)]
    }))
  }
  function farmGame(s,division){
    if(division===3||s.day>=100||s.winner!=null)return ''
    if(s.day%2)return panel('Off day',button('affiliateNext','Sim today to next affiliate game')+'<p>Advances the entire league one day.</p>')
    const index=fixtures(s).findIndex(pair=>pair.includes(clubId))
    if(index<0)return ''
    const [a,b]=fixtures(s)[index]
    const prefix='affiliate '+index+' '
    return panel(levels[division]+' · '+affiliate(a,division).city+' at '+affiliate(b,division).city,
      '<p>Seven innings. The rest of today’s games finish automatically.</p><div class="u-tools">'+
      button(prefix+0,'Play away')+button(prefix+1,'Play home','u-primary')+button(prefix+2,'Watch broadcast')+'</div>')
  }
  function farm(s){
    const team=affiliate(clubId,level),org=s.clubs[clubId]
    const roster=org[level],leaders=s.people.filter(p=>p.level===level).sort((a,b)=>b.potential-a.potential||value(b)-value(a)).slice(0,12)
    const opposition=s.minor.slice(-6).reverse().map(slate=>slate.find(g=>g[0]===clubId||g[1]===clubId))
    return panel(team.city+' '+team.nickname,`<p>${team.stadium} · ${teams[clubId].nickname} organization · ${level===3?'Development camp':'50-game season'}</p>
      <div class="u-tools">${teamPick()}${select('Level',[1,2,3].map(l=>[l,levels[l]]),level)}</div>`+
      farmGame(s,level)+table('Prospect|Pos|Age|OVR|Scouted ceiling|Best tool|Development focus|Readiness|Season|Assignment',roster.map((id,j)=>{
        const p=person(id),above=person(org[level-1][j])
        const report=scout(s,p,clubId)
        const tools=(p.pos===9?['arm','field','speed']:['contact','power','speed','field','arm']).sort((a,b)=>p[b]-p[a])
        const gap=value(above)-value(p)
        return [player(id),role(p),p.age,value(p),report.low+'–'+report.high,tools[0],tools.at(-1),gap<=0?'Ready for promotion':gap<=4?'Close':gap+' OVR behind',lineText(stats(s,id,'farm')),
          button('manage '+id,'Choose call-up assignment')]
      })))+
      `<div class="u-columns"><div class="u-prospects">${panel('Top prospects',table('Name|Org|Pos|POT',leaders.map(p=>[player(p.uid),teams[p.club].id,role(p),p.potential])))}</div>
      ${level<3?panel('Latest finals',table('Away|Home|Runs',opposition.map(g=>[affiliate(g[0],level).city,affiliate(g[1],level).city,g[level+1].join(' – ')]))):panel('Academy',feed(s.news.filter(n=>n.kind==='Farm report').slice(0,3)))}</div>`+
      (level<3?panel('Affiliate standings',board(range(50),level)):'')
  }
  function leaders(s){
    const pitching=focus==='p'
    const categories=pitching?['so','w','era','whip','outs']:['h','avg','hr','rbi','ops','sb','bb','r','streak']
    if(!categories.includes(metric))metric=categories[0]
    const scores=new Map()
    let hits=0,atBats=0
    for(const row of Object.values(s[period])){
      hits+=row.h||0;atBats+=row.ab||0
    }
    const direction=['era','whip'].includes(metric)?1:-1
    const ids=Object.keys(s[period]).map(Number).filter(id=>{
      const row=s[period][id],p=person(id),games=period==='lines'?Math.max(0,s.day):1
      // Full-season rate boards use 3.1 PA and one inning per team game.
      // Career and playoff boards use a shorter sample.
      const qualified=pitching?row.outs>=games*3:
        (row.ab||0)+(row.bb||0)+(row.hbp||0)+(row.sf||0)>=(period==='lines'?games*3.1:25)
      scores.set(id,metric==='streak'?s.streak[id]||0:stats(s,id,period)[metric])
      return (pitching?row.outs:(row.ab||0))&&
        (!['avg','ops','era','whip'].includes(metric)||qualified)&&
        (!filter||p.name.toLowerCase().includes(filter.toLowerCase()))
    }).sort((a,b)=>(scores.get(a)-scores.get(b))*direction)
    const size=50,pages=Math.ceil(ids.length/size)
    rankPage=Math.max(0,Math.min(pages-1,rankPage))
    const start=rankPage*size,rows=ids.slice(start,start+size)
    const above=metric==='avg'?ids.filter(id=>scores.get(id)>=.3).length:0
    const summary=!pitching&&atBats?'League AVG '+num(hits/atBats)+(metric==='avg'?' · '+above+' at .300 or better':''):''
    return panel('League leaders',`<div class="u-tools">${select('Type',posOptions,focus)}${select('Period',years,period)}
      ${select('Rank by',categories.map(v=>[v,v==='outs'?'IP':v.toUpperCase()]),metric)}
      <input placeholder="Search players" aria-label="Search players" value="${escape(filter)}" data-filter="Search"></div>`+
      `<div class="u-tools"><strong>${summary}</strong>${pages>1?select('Rankings',range(pages).map(i=>[i,'Ranks '+(1+i*size)+'–'+Math.min(ids.length,(i+1)*size)+' of '+ids.length]),rankPage):''}</div>`+
      (!ids.length?'<p>No qualifying performances yet.</p>':metric==='streak'?table('Player|Hit streak',rows.map(id=>[player(id),s.streak[id]||0])):playerTable(rows,period,pitching)))
  }
  function seriesStatus(m,i){
    const goal=needed[i],game=m.a+m.b+1
    if(m.winner!=null)return teams[m.winner].nickname+' win'+(Math.min(m.a,m.b)===0?' in a sweep':'')
    const tie=m.a===m.b
    const lead=teams[m.a>m.b?m.high:m.low].id
    return 'Game '+game+' · '+(tie?(m.a===goal-1?'Winner advances':m.a?'Series tied':'Best of '+(goal*2-1)):
      lead+(Math.max(m.a,m.b)===goal-1?' can clinch':' leads'))
  }
  function series(rounds,live=false){
    return '<div class="u-grid">'+rounds.map((r,i)=>panel(stages[i],r.map(m=>{
      const games=(m.results||[]).map(([a,b,x,y,day],j)=>{
        const index=live?current.boxes[day]?.findIndex(g=>g.a===a&&g.b===b):-1
        const label='G'+(j+1)+' · '+teams[a].id+' '+x+'–'+y+' '+teams[b].id
        return index>=0?button('box '+day+' '+index,label):'<small>'+label+'</small>'
      })
      return '<div class="u-series"><div class="u-matchup">'+club(m.high,teams[m.high].id)+'<strong>'+m.a+' – '+m.b+'</strong>'+club(m.low,teams[m.low].id)+'</div>'+
        '<small>'+seriesStatus(m,i)+'</small>'+(games.length?'<details><summary>Game results</summary><div class="u-tools">'+games.join('')+'</div></details>':'')+'</div>'
    }).join(''))).join('')+'</div>'
  }
  function race(s){
    if(!s.day)return panel('Wild card race','<p>Play or simulate Opening Day to see the wild card standings.</p>')
    return '<p>Division leaders qualify separately. The top three remaining clubs in each conference earn wild cards. The margin is measured against the third wild card.</p>'+
      '<div class="u-columns">'+conferences.map((name,side)=>{
        const field=groups.slice(side*5,side*5+5)
        const winners=seeds(s,side).slice(0,5)
        const challengers=rank(s,field.flat().filter(i=>!winners.includes(i)))
        const cut=s.table[0][challengers[2]]
        const rows=challengers.map((id,n)=>{
          const r=s.table[0][id],diff=(r.w-r.l-cut.w+cut.l)/2
          const margin=n===2?'Cut line':diff===0?'Tied':diff>0?'+'+diff:String(diff)
          return [club(id),n<3?'<strong class="u-bid">WC '+(n+1)+'</strong>':n+1,r.w+'–'+r.l,margin,
            r.rf-r.ra,r.streak?(r.streak>0?'W':'L')+Math.abs(r.streak):'–']
        })
        return panel(name+' · '+(s.day>=100?'Final field':'Wild card race'),
          '<div class="u-standings u-race">'+table('Club|Rank|W–L|Margin|Diff|Form',rows)+'</div>')
      }).join('')+'</div>'
  }
  function october(s){
    return (s.winner!=null?panel(s.year+' States Cup champions',club(s.winner,teams[s.winner].nickname)+' '+button('parade','Watch the parade','u-primary')+
      table('Award|Winner',s.awards.map(([award,id])=>[award,player(id)]))):'')+
      (s.rounds.length?series(s.rounds,true):'<p>Five division winners and three wild cards per conference qualify. Series are best of three, five, seven and seven.</p>')+
      '<div class="u-columns">'+conferences.map((name,i)=>panel(name+' seeds',table('Seed|Team|W|L',seeds(s,i).map((j,k)=>[k<5?k+1:'WC '+(k-4),club(j),s.table[0][j].w,s.table[0][j].l])))).join('')+'</div>'
  }
  function allstars(s){
    if(!s.stars)return panel('All-Star week',`<p>After game 50 the conferences meet. Vote for a player on their profile. Each vote adds ten selection points to that player’s season performance.</p>
      <p>Eight home run leaders enter the Derby. The Futures Game features the best AAA prospects at each position.</p>`+players(s.clubs[clubId][0].slice(0,10)),teamPick())
    return weekendPanel(s,clubId,button,select,panel)+panel('Home Run Derby',table('Place|Player|HR',s.stars.derby.map(([id,n],i)=>[i+1,player(id),n])))+
      [s.stars.all,s.stars.future].map((event,j)=>panel((j?'Futures':'All-Star')+' Game · '+event.runs.join(' – '),
        table('Pos|American|National',event.teams[0].map((id,i)=>[role(person(id)),player(id),player(event.teams[1][i])])))).join('')
  }
  const sections=['Lineup','Pitching','Roster moves','Trades','Contracts & draft','Staff','Free agents','Development']
  let hand='batting',compareId=null
  let office=0,partner=0,offer=[[],[]],pending=false,moveId=null,moveTo=null
  const clearOffer=()=>{offer=[[],[]];pending=false}
  const money=v=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(1)+'M'
  const assignment=p=>levels[p.level]+' · '+(isReserve(p.slot)&&p.pos!==9?'Bench':role(p))
  const payroll=ids=>ids.reduce((n,id)=>n+person(id).salary,0)
  function cardView(s,pitch){
    const team=s.clubs[clubId][0],card=cardFor(s,clubId)
    const order=pitch?card.pitching:card[hand]??card.batting
    const next=lineup(s,clubId).roster
    const rows=order.map((k,i)=>{
      const id=team[k],p=person(id),l=stats(s,id)
      const status=p.injury?p.injury+' games out':pitch?(id===next[9].uid?'Next start':'Resting'):role(p)
      const move=select('Order '+i,order.map((slot,j)=>[j,(pitch?'SP ':'')+(j+1)]),i)
      const nudge=pitch?'':'<span class="u-order-controls"><button type="button" data-u="orderUp '+i+'" aria-label="Move batter up">↑</button><button type="button" data-u="orderDown '+i+'" aria-label="Move batter down">↓</button></span>'
      return [nudge+move,player(id),status,value(p),...pitch?[l.gs||0,innings(l.outs),l.era?.toFixed(2)??'–',l.so]:[p.contact,p.power,p.speed,num(l.avg),l.hr],
        button('manage '+id,'Change')]
    })
    const reserves=team.filter(id=>isReserve(person(id).slot)&&(person(id).pos===9)===pitch)
    const cover=pitch?[]:order.map(k=>{
      const starter=person(team[k]),sub=depth(s,clubId,k)
      return [role(starter),player(starter.uid),player(sub.uid),player(s.clubs[clubId][1][k])]
    })
    return panel(pitch?'Starting rotation':'Batting order',
      (pitch?'':select('Facing',[['batting','vs right-handed pitchers'],['left','vs left-handed pitchers']],hand))+
      '<p>'+(pitch?'Next start · '+player(next[9].uid)+' · The rotation advances every game.':'Move a player by selecting a new spot. Defensive positions stay in place.')+'</p>'+
      table(pitch?'Slot|Pitcher|Status|OVR|GS|IP|ERA|K|Role':'Order|Batter|Pos|OVR|Contact|Power|Speed|AVG|HR|Role',rows,pitch?'u-rotation':'u-lineup'),
      button('resetCard','Restore default order'))+
      panel(pitch?'Bullpen':'Bench',table(pitch?'Player|Role|OVR|Age|Workload|Salary|Assignment':'Player|Role|OVR|Age|Potential|Salary|Assignment',reserves.map(id=>{
        const p=person(id)
        return [player(id),pitch?select('Pen '+p.slot,['Middle','Long relief','Setup','Closer'].map(k=>[k,k]),card.roles?.[p.slot]||'Middle'):role(p),value(p),p.age,pitch?(workload(s,id)>=35?'Rest recommended':workload(s,id)>15?'Used recently':'Fresh'):p.potential,money(p.salary),button('manage '+id,'Change')]
      }),pitch?'u-bullpen':'u-bench')+(pitch?'<p>Simulation uses setup arms in the eighth, closers with a one to three run lead in the ninth and long relief when the starter tires early.</p>':
        panel('Depth chart',table('Position|Starter|First backup|AAA',cover))))

  }
  const option=id=>{
    const p=person(id)
    return [id,p.name+' · '+assignment(p)+' · '+value(p)+(p.custom?' ★':'')]
  }
  function moves(s){
    const ids=s.clubs[clubId].flat()
    if(!ids.includes(moveId))moveId=ids[0]
    const p=person(moveId)
    // Keep the active roster first and prefer a healthy, eligible substitute.
    const partners=ids.filter(id=>id!==moveId&&(!p.level||!person(id).level))
    if(!partners.includes(moveTo)){
      const eligible=partners.filter(id=>{
        const q=person(id)
        return !q.injury
      })
      moveTo=eligible.find(id=>{
        const q=person(id)
        return !q.level&&(p.level?q.pos===p.pos:
          isReserve(q.slot)!==isReserve(p.slot)&&(p.pos===9)===(q.pos===9))
      })??eligible[0]??partners[0]
    }
    const q=person(moveTo)
    const block=p.injury||q.injury?'Wait for injured players to recover.':''
    return panel(p.level?'Call up from '+levels[p.level]:q.level?'Send to farm system':'Swap active assignments',
      '<div class="u-tools"><label>Move player '+select('Move player',ids.map(option),moveId)+'</label>'+
      '<label>Swap with '+select('Swap with',partners.map(option),moveTo)+'</label></div>'+
      table('Player|From|To|Age|OVR|Potential|Contract',[[p,q],[q,p]].map(([x,y])=>[player(x.uid),assignment(x),assignment(y),x.age,value(x),x.potential,money(x.salary)+' · '+x.years+' yr']))+
      (block?'<p>'+block+'</p>':button('moveNow','Confirm move','u-primary')))+
      panel('Active roster',players(s.clubs[clubId][0]),button('tab 6','Farm system'))
  }
  function market(s){
    if(partner===clubId)partner=(clubId+1)%teams.length
    const teamsInDeal=[clubId,partner]
    const sides=teamsInDeal.map((i,j)=>{
      const ids=s.clubs[i].flat(),picked=offer[j]
      const inputs=[0,1].map(k=>select('Package '+j+' '+k,[[-1,k?'Add a second player':'Select a player'],...ids.filter(id=>id!==picked[1-k]).map(option)],picked[k]??-1))
      const active=s.clubs[i][0]
      return panel(teams[i].nickname,'<div class="u-picks">'+inputs.join('')+'</div>'+
        picked.filter(id=>id!=null).map(id=>{
          const p=person(id)
          return '<div class="u-asset"><div>'+player(id)+' · '+role(p)+' · Age '+p.age+'</div><strong>'+value(p)+' OVR · '+p.potential+' POT</strong><p>'+money(p.salary)+' / '+p.years+' yr · '+lineText(stats(s,id,p.level?'farm':'lines'))+(p.injury?' · Out '+p.injury+' games':'')+'</p></div>'
        }).join(''),'<small>'+money(payroll(active))+' active payroll</small>')
    })
    const [left,right]=offer.map(ids=>ids.filter(id=>id!=null))
    const deal=assessTrade(s,left,right)
    const complete=left.length&&right.length
    let review=''
    if(complete&&deal.ours){
      const rows=teamsInDeal.flatMap((i,j)=>{
        const org=[deal.ours,deal.theirs][j]
        return org.flatMap((row,level)=>row.flatMap((id,k)=>{
          const p=person(id)
          if(p.club===i&&p.level===level&&p.slot===k)return []
          const roleNext=assignment({...p,level,slot:k,pos:k<9?k:p.pos})
          return [[player(id),teams[p.club].id+' · '+assignment(p),teams[i].id+' · '+roleNext]]
        }))
      })
      const summary=teamsInDeal.map((i,j)=>teams[i].id+' · '+money(payroll(s.clubs[i][0])+deal.change[j])+' ('+(deal.change[j]>0?'+':'')+money(deal.change[j])+')').join(' &nbsp; / &nbsp; ')
      const counter=deal.accepted?null:counterOffer(s,left,right)
      review=panel(teams[partner].nickname+(deal.accepted?' would accept':' would decline'),
        '<p>'+deal.reason+'</p><p>Offer '+deal.offered.toFixed(1)+' · Asking '+deal.asking.toFixed(1)+' · Roster fit '+deal.fit.toFixed(1)+' · Net value '+deal.margin.toFixed(1)+'</p>'+
        '<p>Partner needs · '+(deal.needs.map(k=>positionCodes[k]).join(', ')||'Depth')+
          (deal.fills.length?' · Improves '+deal.fills.map(k=>positionCodes[k]).join(', '):'')+
          (deal.timing?' · Deadline push':'')+'</p>'+
        (counter?'<p>Counteroffer · '+counter.map(player).join(' + ')+' '+button('counter','Review counteroffer')+'</p>':'')+
        '<strong>'+summary+'</strong><p>Partner payroll change under contract · '+deal.projection.map(r=>r.year+' '+(r.delta>0?'+':'')+money(r.delta)).join(' / ')+'</p>'+table('Player|Current role|After the trade',rows)+
        (deal.accepted?'<div class="u-tools">'+(pending?button('finalTrade','Confirm trade','u-primary')+button('cancelTrade','Cancel'):button('sendTrade','Submit offer','u-primary'))+'</div>':''),
        '<small>'+(deal.contending?'Win now':'Building for the future')+'</small>')
    }else if(complete)review=panel('Deal unavailable','<p>'+deal.reason+'</p>')
    return panel('Trade desk','<div class="u-tools">Trade with '+select('Trade partner',clubs.filter(([i])=>i!==clubId),partner)+button('clearTrade','Clear offer')+'</div>'+
      '<p>Offer up to two players per club from any level. The receiving club weighs production, potential, age, team control, payroll and depth.</p>')+
      '<div class="u-columns">'+sides.join('')+'</div>'+review
  }
  let premium=0
  function freeAgents(s){
    const last=s.history.at(-1)
    const results=last?.market?.length?panel('Last winter’s signings',table('Player|Destination|Term|Annual salary',last.market.map(o=>[player(o.id),club(o.club),o.years,money(o.amount)]))):''
    if(s.winner==null)return panel('Free agency','<p>Bidding opens after the championship. Review expiring contracts under Contracts & draft.</p>')+results
    const offers=Object.values(s.offers||{}).filter(o=>o.club===clubId)
    const rivals=rivalBids(s)
    const competition=id=>{
      const bids=rivals.filter(o=>o.id===id&&o.club!==clubId).sort((a,b)=>b.amount-a.amount)
      return bids.length?teams[bids[0].club].id+' · '+money(bids[0].amount)+' × '+bids[0].years:'Open'
    }
    const available=s.clubs.flatMap(([ids])=>ids).filter(id=>marketEligible(s,clubId,id)).map(person).sort((a,b)=>value(b)-value(a))
    const annual=(p,years)=>Math.round(marketQuote(s,p,years)*(100+premium)/10)/10
    return panel('Free agency · '+money(payrollLimit(s))+' payroll limit',
      '<p>Bid against an expiring contract in the same roster slot. A new bid replaces your previous one in that slot. The highest qualifying offer wins when the next season starts.</p>'+
      (offers.length?table('Offer|Term|Per year|Status|',offers.map(o=>[player(o.id),o.years,money(o.amount),marketEligible(s,clubId,o.id)?'Pending':'Ineligible',button('withdraw '+person(o.id).slot,'Withdraw')])):''),
      select('Bid premium',[[0,'Asking price'],[5,'Add 5%'],[10,'Add 10%'],[15,'Add 15%']],premium))+
      (available.length?panel('Negotiate a contract','<div class="u-tools">'+
        select('Free agent',available.map(p=>[p.uid,p.name+' · '+teams[p.club].id]),available[0].uid)+
        select('Term',[[1,'1 year'],[2,'2 years'],[3,'3 years']],2)+
        '<label>Annual salary ($M) <input id="u-price" type="number" min=".7" max="55" step=".1" value="5"></label>'+
        button('negotiate','Submit offer')+'</div>'):'')+
      panel('Available players',available.length?table('Player|Club|Role|OVR|Replacing|Top rival|1 year|2 years|3 years',available.map(p=>[
        player(p.uid),teams[p.club].id,role(p),value(p),player(s.clubs[clubId][0][p.slot]),competition(p.uid),...[1,2,3].map(years=>{
          const amount=annual(p,years)
          return button('bid '+p.uid+' '+years+' '+amount,money(amount)+'/yr')
        })])):'<p>No eligible openings. Protected players, arbitration filings and players aged 35 or older are excluded.</p>')+results
  }
  function campus(s){
    const places=Object.entries(facilities),available=credits(s,clubId)
    const roster=s.clubs[clubId].flat().map(person).sort((a,b)=>a.name.localeCompare(b.name))
    const chosen=s.training?.[clubId]||{}
    const gains=roster.flatMap(p=>(p.trainingLog||[]).map(x=>({...x,p}))).sort((a,b)=>b.year-a.year||b.day-a.day)
    return panel('Training facilities · '+available+' upgrades left',
      '<p>Three upgrades per season. Assign one player per station. Every ten games, each tier adds an 8.5% chance of gaining one point. A player can train at one station at a time.</p>'+
      table('Facility|Tier|Upgrade|Assignment',places.map(([key,title])=>{
        const tier=facilityLevel(s,clubId,key)
        const selection=roster.find(p=>p.uid===chosen[key])
        return [title,tier+' / 3',tier<3&&available?button('build '+key,'Upgrade'):tier===3?'Max':'Next year',
          key==='medical'?'Fewer rehab setbacks':tier?'<div class="u-tools">'+
          select(title,[['','Choose player'],...roster.map(p=>[p.uid,p.name+' · '+p[key]])],selection?.uid??'')+
          button('train '+key,'Assign')+(selection?button('rest '+key,'Unassign'):'')+'</div>':'Build to unlock']
      })))+(gains.length?panel('Recent training gains',table('Season|Game|Player|Station|Grade',gains.slice(0,8).map(x=>[x.year,x.day,player(x.p.uid),facilities[x.skill],x.grade]))):'')
  }
  function development(s){
    const org=s.clubs[clubId],injuries=org[0].map(person).filter(p=>p.injury>0)
    const trainer=s.trainers?.[clubId]
    const employed=new Set([...Object.values(s.trainers||{}),...Object.values(s.coaches)])
    const candidates=s.people.filter(p=>p.retired&&!employed.has(p.uid)).sort((a,b)=>b.retired-a.retired)
    const growth=p=>value(p)-(s.openingGrades?.[p.uid]??value(p))
    const prospects=org.slice(1).flat().map(person).sort((a,b)=>growth(b)-growth(a)||b.potential-a.potential)
    return panel('Medical report','<p>Standard rehab shortens the recovery period. Accelerated rehab saves up to two more games with a '+(22-4.5*facilityLevel(s,clubId,'medical'))+'% chance of a three-game setback. Sports medicine tier two saves one game on either plan.</p>'+(injuries.length?table('Player|Diagnosis|Games left|Recovery',injuries.map(p=>[
      player(p.uid),p.diagnosis||'Injury',p.injury,p.rehab?(p.rehab==='fast'?'Accelerated':p.rehab==='rest'?'Reassessment':'Standard'):p.injury>=3&&s.day<100&&!injuries.some(q=>q.rehab)?button('rehab '+p.uid,'Standard')+button('fastRehab '+p.uid,'Accelerated'):'Resting'])):'<p>Everyone on the active roster is healthy.</p>'))+campus(s)+
      panel('Farm specialist','<p>'+(trainer!=null?player(trainer)+' · '+(person(trainer).pos===9?'Pitching':'Hitting'):'Vacant')+' · Retired players improve development, especially in their specialty.</p>'+
      (candidates.length?'<div class="u-tools">'+select('Training specialist',candidates.map(p=>[p.uid,p.name+' · '+(p.pos===9?'Pitching':'Hitting')]),candidates[0].uid)+button('trainer',trainer!=null?'Replace specialist':'Hire specialist')+'</div>':'<p>No retired specialists available yet.</p>'))+
      panel('Farm progress',table('Player|Level|Role|Age|Opening|Now|Change|Potential',prospects.map(p=>[
        player(p.uid),levels[p.level],role(p),p.age,s.openingGrades?.[p.uid]??'–',value(p),(growth(p)>0?'+':'')+growth(p),p.potential])))
  }
  function desk(s){
    const org=s.clubs[clubId][0],last=s.history.at(-1)
    const head=panel(teams[clubId].state+' '+teams[clubId].nickname,
      '<div class="u-tools">'+sections.map((title,j)=>button('office '+j,title,office===j?'active':'')).join('')+'</div>'+
      '<p>'+org.length+' active · '+money(payroll(org))+' payroll · '+org.filter(id=>person(id).injury).length+' injured · '+(s.winner!=null?'Offseason trades open':s.day<75?'Trade deadline after game 75':'Trades closed until offseason')+'</p>',
      '<div class="u-tools">'+teamPick()+'</div>')
    if(office<2)return head+cardView(s,office===1)
    if(office===2)return head+moves(s)
    if(office===3){
      const requests=s.people.filter(p=>!p.retired&&p.request?.year===s.year&&p.club===p.request.club)
      return head+(requests.length?panel('Trade requests',table('Club|Player|Games|Requested',
        requests.map(p=>[teams[p.club].id,player(p.uid),s.lines[p.uid]?.g||0,'Day '+(p.request.day+1)]))+
        '<p>Five additional appearances or a new contract can resolve a playing-time request.</p>'):'')+market(s)
    }
    if(office===6)return head+freeAgents(s)
    if(office===7)return head+development(s)
    if(office===5){
      const staff=s.staff?.[clubId]||[0,0]
      const options=d=>'<div class="u-tools">'+programs[d].map((label,i)=>button('staff '+d+' '+i,label,staff[d]===i?'active':'')).join('')+'</div>'
      const matchups=rivalryRecord(s,clubId)
      const room=clubhouse(s,clubId),boss=room.staff,alumni=alumniPool(s,clubId).slice(0,6)
      return head+panel('Manager · '+escape(boss.name),'<p>'+styles[boss.style]+' · Level '+room.grade+' / 5 · '+boss.xp+' XP · Since '+boss.since+'</p>'+
        '<p>Managers earn experience each game. Their strategy influences the lineup and their experience helps prospects develop.</p>'+
        table('Replacement|Approach|',candidates(s,clubId).map((p,k)=>[p.name,styles[p.style],button('hireBoss '+k,'Replace manager')])) )+
        (alumni.length?panel('Retired players available to manage',table('Alumnus|Approach|Experience|',
          alumni.map(p=>[player(p.alumnus),styles[p.style],p.xp+' XP',button('hireAlum '+p.alumnus,'Hire manager')]))):'')+
        panel('Clubhouse · '+room.chemistry+' / 100','<p>Recent results, roster continuity and staff tenure affect chemistry. Injuries and playing time affect morale.</p>'+
          table('Player|Trait|Morale',org.map(id=>[player(id),person(id).trait,morale(s,person(id),room.chemistry)])))+
        panel('Scouting department','<p>Specialize to narrow projected ratings in one region by two points. Reports elsewhere widen by one point.</p>'+options(0))+
        panel('Development staff','<p>Half of successful farm training sessions follow your focus. All skills prioritizes contact for hitters and arm strength for pitchers.</p>'+options(1))+
        panel('Season rivalries',matchups.length?table('Opponent|W|L|One-run games|Run differential',matchups.slice(0,8).map(r=>[club(r.other),r.w,r.l,r.oneRun,r.diff])):'<p>Series results appear after the first game.</p>')
    }
    const cases=hearings(s,clubId)
    const expiring=s.clubs[clubId][0].map(person).filter(p=>p.years===1)
    return head+panel('Contract extensions',expiring.length?
      '<p>Choose an annual salary and a term. Each button shows the total guarantee the player wants.</p>'+
      table('Player|Current|Offer per year · $M|Years · Asking total',expiring.map(p=>[
        player(p.uid),money(p.salary),'<input aria-label="Annual offer in millions" type="number" min="0.7" max="55" step=".1" style="width:6em" data-annual="'+p.uid+'" value="'+extensionTerms(s,p,2).ask.toFixed(1)+'">',
        '<div class="u-tools">'+[2,3,4].map(years=>{
          const {reason,total}=extensionTerms(s,p,years)
          if(reason)return ''
          return button('extend '+p.uid+' '+years,years+' yr · '+money(total))
        }).join('')+'</div>'
      ])):'<p>No expiring contracts.</p>')+
      (cases.length?panel('Salary arbitration','<p>Keep one expiring player under 28 for one more year. The final salary depends on season performance. A trade or extension voids the filing.</p>'+table('Player|Projected salary|Filing',cases.map(id=>[player(id),money(awardSalary(s,id)),button('hearing '+id,s.filings?.[clubId]===id?'Withdraw':'File',s.filings?.[clubId]===id?'active':'')]))):'')+
      panel('League transactions',feed(s.news.filter(n=>['Contract','Trade','Trade watch','Medical','Farm report'].includes(n.kind)).slice(0,20)))+
      (s.draft.length?panel('Draft class','<p>Clubs pick in reverse standings order at year end. Your scouts estimate a range for each prospect. Set a priority for '+escape(teams[clubId].nickname)+'.</p>'+
        ['Balanced','Needs','Pitching','Bats'].map((plan,k)=>button('draftPlan '+k,plan,plan===(s.plans?.[clubId]||'Balanced')?'active':'')).join(' ')+
        '<p>Scout up to five prospects for tighter projections. Sign one international prospect directly to replace the academy player at that position before the draft.</p>'+
        (s.recruits?.[clubId]!=null?'<p>International signing · '+player(s.recruits[clubId])+'</p>':'')+
        table('Rank|Prospect|Pos|Age|OVR|Projected|Best tool|Needs work|ETA|Region|Report|Recruit',draftBoard(s,clubId).map((id,j)=>{
          const p=person(id),grade=scout(s,p,clubId)
          return [j+1,player(id),role(p),p.age,value(p),grade.low+'–'+grade.high,grade.strength,grade.weakness,grade.eta+' yr',p.international?escape(p.hometown):'Domestic',
            grade.focus?'Scouted':(s.reports?.[clubId]?.length||0)<5?button('scoutVisit '+id,'Scout'):'—',
            p.international&&s.recruits?.[clubId]==null?button('signAcademy '+id,'Sign'):'—']
        }))):'')+
      (last?panel('Draft results',table('Pick|Club|Player',last.picks.map(([i,id],j)=>[j+1,club(i),player(id)])))+
        (last.hearings?.length?panel('Arbitration results',table('Player|Club|Salary',last.hearings.map(([id,i,c])=>[player(id),club(i),money(c)]))):'')+
        panel('Free agency',table('Player|From|To|Salary',last.signings.map(([id,i,j,c])=>[player(id),club(i),club(j),'$'+c+'M']))):'')
  }
  function history(s){
    const h=s.history[yearIndex]||s.history.at(-1)
    const eligible=ballot(s)
    const points=id=>hallPoints(person(id),s.career[id]||{})
    const minimum=id=>ballotMinimum(person(id))
    const contenders=showContenders?Object.keys(s.career).map(Number).filter(id=>person(id).level>=0&&points(id)>0)
      .sort((a,b)=>points(b)-points(a)).slice(0,10):[]
    if(showContenders)return panel('Hall of Fame watch',
      '<p>Ballot eligibility starts at '+ballotMinimum({pos:9})+' points for pitchers and '+hallThreshold+' for hitters after retirement. Election requires '+hallRequired+' votes.</p>'+
      (contenders.length?table('Rank|Player|Club|Points|Needed|Career',contenders.map((id,i)=>
        [i+1,player(id),club(person(id).club),points(id).toFixed(1),points(id)>=minimum(id)?'On track':Math.ceil(minimum(id)-points(id)),lineText(stats(s,id,'career'))])):
        '<p>No points recorded yet. Simulate the first game to start the watch list.</p>'),
      button('contenders','Back to Hall of Fame','u-primary'))
    const legends=allTimeTeam(s,hallPoints,ballotMinimum)
    const careerRow=(r,label)=>[label,player(r.id),club(person(r.id).club),lineText(stats(s,r.id,'career'))]
    const bestEver=panel('All-time team · '+s.year,legends.top.length?
      '<p>Active and retired players ranked by career points relative to the ballot threshold for their role. Updated after every game.</p>'+
      '<h3>Top ten in league history</h3>'+table('Rank|Player|Latest club|Career',legends.top.map((r,i)=>careerRow(r,i+1)))+
      '<h3>All-time lineup</h3>'+table('Position|Player|Latest club|Career',legends.lineup.flatMap((r,i)=>r?[careerRow(r,positionCodes[i])]:[]))+
      '<h3>Starting rotation</h3>'+table('Starter|Player|Latest club|Career',legends.rotation.map((r,i)=>careerRow(r,i+1))):
      '<p>The all-time rankings open after the first regular-season game.</p>')
    const honorRows=[...s.history,s].flatMap(year=>(year.awards||[]).map(([title,id])=>({year:year.year,title,id})))
      .filter(row=>person(row.id)).sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title)||person(a.id).name.localeCompare(person(b.id).name))
    const seasons=s.boxes.length?[...s.history,s]:s.history
    const selected=s.history[yearIndex]||seasons.at(-1)
    return panel('League films','<div class="u-tools">'+button('network','State League Network','u-primary')+button('archive','Championship archive')+
      (selected?(completed(s).length?button('chronicle','League history'):'')+select('Film season',seasons.map((y,i)=>[i,y.year+(y===s&&s.winner==null?' · In progress':'')]),seasons.indexOf(selected))+button('seasonFilm','Play season film','u-primary')+button('seasonTrailer','Export season trailer'):'<p>Play or simulate a day to unlock your first film.</p>')+'</div>')+
      panel('Hall of Fame','<p>Election takes '+hallRequired+' of 100 votes. The 99 simulated voters weigh career production, standout seasons and awards. Your vote is optional and counts once.</p>'+
      [...new Set(s.hall.map(person).map(p=>p.inducted??p.retired))].reverse().map(y=>button('classTour '+y,'Tour class of '+y)).join(' ')+
      (s.hall.length?table('Inductee|Final club|Class|Points|Career|Monument|Ceremony',s.hall.slice().reverse().map(id=>
        [player(id),club(person(id).club),person(id).inducted??person(id).retired,points(id).toFixed(1),lineText(stats(s,id,'career')),button('monument '+id,'View monument'),button('induct '+id,'Watch induction')])):'<p>No inductees yet.</p>'),
      button('contenders','Hall of Fame watch','u-primary'))+
      bestEver+
      panel('Annual ballot · '+s.year,'<p>Eligibility starts at '+hallThreshold+' points for hitters and '+ballotMinimum({pos:9})+' for pitchers. Candidates get up to '+hallYears+' ballots. Each needs '+hallRequired+' votes from the 99 committee members and you.</p>'+
        (eligible.length?table('Candidate|Points|Last club|Ballot|Last vote|Your vote',eligible.map(({p,points,vote,attempt})=>{
          const prior=s.history.at(-1)?.ballot?.find(row=>row[0]===p.uid)
          return [player(p.uid),points,club(p.club),attempt+' of '+hallYears,prior?prior[1]+'%':'First ballot',button('ballot '+p.uid,vote?'✓ Voted':'Vote',vote?'active':'')]
        })):'<p>No eligible retirees yet.</p>'))+
      (h?.ballot?.length?panel(h.year+' voting results',table('Candidate|Points|Top 10% seasons|Committee|Your vote|Total|Result',h.ballot.map(([id,pct,voted,committee,score,peak])=>[player(id),score??'—',peak??'—',committee==null?'—':committee+' / 99',voted?'Yes':'—',pct+'%',pct>=hallRequired?'Elected':(hallRequired-pct)+' votes short']))):'')+
      (s.fantasyLog?panel('Inaugural draft · '+teams[clubId].nickname,table('Pick|Player',s.fantasyLog.flatMap(([owner,id],n)=>owner===clubId?[[n+1,player(id)]]:[])),teamPick()):'')+
      (s.history.length?panel('Championship finances',table('Season|Champions|Payroll|Winning bids',s.history.slice().reverse().map(r=>[r.year,club(r.winner),r.payroll?money(r.payroll[r.winner]):'–',r.market?.filter(o=>o.club===r.winner).length??'–']))):'')+
      (honorRows.length?panel('Award history',table('Season|Award|Player|Inducted',honorRows.map(row=>[row.year,row.title,player(row.id),person(row.id).inducted||'–']))):'')+
      panel('All-time leaders',table('Rank|Player|Years|Seasons|Total',careerLeaders(s,careerCategory).map((r,i)=>[
        i+1,player(r.id),r.start+'–'+r.end,r.seasons,careerCategory==='era'?r.score.toFixed(2):careerCategory==='avg'?num(r.score):r.score])),
        select('Career records',[['h','Hits'],['hr','Home runs'],['rbi','RBI'],['sb','Steals'],['so','Strikeouts'],['w','Wins'],['sv','Saves'],['avg','AVG · 1,000 AB'],['era','ERA · 300 IP']],careerCategory))+
      panel('Best seasons across eras',table('Rank|Year|Player|Club|Total',seasonBest(s,recordCategory).map(([year,id,i,n],j)=>[j+1,year,player(id),teams[i].id,n])),
        select('Compare records',[['hr','Home runs'],['h','Hits'],['rbi','RBI'],['sb','Steals'],['so','Strikeouts'],['w','Wins'],['sv','Saves']],recordCategory))+
      (s.history.length?panel('League trends',table('Year|AVG|HR|ERA|WHIP',s.history.slice().reverse().map(season=>{
        const t=season.leagueTotals||season.lines.reduce((sum,[,,row])=>{
          for(const k in sum)sum[k]+=row[k]||0
          return sum
        },{ab:0,h:0,hr:0,outs:0,er:0,ha:0,bba:0})
        return [season.year,t.ab?num(t.h/t.ab):'—',t.hr,t.outs?(27*t.er/t.outs).toFixed(2):'—',t.outs?(3*(t.ha+t.bba)/t.outs).toFixed(2):'—']
      }))):'')+
      panel('League records',table('Record|Player|Total|Year',Object.entries(s.records).map(([title,v])=>[title,player(v.id),v.amount,v.year])))+
      (h?panel('Yearbook · '+h.year,club(h.winner,teams[h.winner].nickname+' · Champions')+table('Award|Winner',h.awards.map(([title,id])=>[title,player(id)]))+
        series(h.rounds)+table('Retirements|Last club',h.retired.map(id=>[player(id),club(person(id).club)])),
        select('Year',s.history.map((v,i)=>[i,v.year]),s.history.indexOf(h))):'<p>The first yearbook is saved when you advance to a new season.</p>')
  }
  function today(s){
    const champ=s.winner!=null,i=champ?s.winner:clubId,t=teams[i],row=s.table[0][i],q=division(i)
    const next=fixtures(s).findIndex(pair=>pair.includes(i))
    const matchupNow=fixtures(s)[next]
    const featured=matchupNow?teams[matchupNow[0]===i?matchupNow[1]:matchupNow[0]]:null
    const last=s.boxes.at(-1)||[]
    const top=last.flatMap(g=>g.players).filter(([id])=>s.watch.includes(id)).sort((a,b)=>b[3]+b[8]-a[3]-a[8]).slice(0,5)
    return `<div class="u-hero" style="--team:${t.primary}"><div><small>${divisions[q]} · ${row.w}–${row.l} · #${rank(s,groups[q]).indexOf(i)+1}</small>
      <h2>${champ?'States Cup champions':t.nickname}</h2><p>${champ?t.state+' '+t.nickname:featured?(matchupNow[0]===i?'At ':'Hosting ')+featured.nickname+' · '+teams[matchupNow[1]].stadium:'Season complete'}</p>
      <div class="u-tools">${button('network','State League Network','u-primary')}${raceAction(s)}${button('city '+i,champ?'Visit champions':'Explore '+t.city)}${button('guide '+i,'Club guide')}${s.history.at(-1)?.champions?.length?button('ringFilm','Ring ceremony'):''}${s.boxes.length?button('todayFilm','Watch highlights'):''}${champ?button('parade','Victory parade'):teamPick()}</div></div>
      ${logo(t)}</div>
      <div class="u-columns"><div>${top.length?panel('My players · latest games',boxTable(s,top,player),button('tab 1','All')):''}
      ${panel('State League Daily',feed(s.news.slice(0,8)),button('weekly','Week in review'))}</div>
      <div>${next>=0?matchup(s,next):''}${panel(divisions[q],board(groups[q]),button('tab 2','Standings'))}
      ${panel('Scoreboard',last.length?'<div class="u-score-grid">'+last.slice().sort((a,b)=>Number([b.a,b.b].includes(i))-Number([a.a,a.b].includes(i))).slice(0,8).map(g=>`<div class="u-score-row">${club(g.a,teams[g.a].id)}${button('box '+(s.day-1)+' '+last.indexOf(g),g.runs.join(' – '))}${club(g.b,teams[g.b].id)}</div>`).join('')+'</div>':'<p>Simulate a day for live scores and box scores.</p>',button('allScores','All games'))}</div></div>`
  }

  const screens=[today,watchlist,s=>select('Standings',['Divisions','Conferences','Wild card race','Overall','Power rankings'].map(k=>[k,k]),mode)+
    (mode==='Divisions'?'<div class="u-columns">'+groups.map((g,i)=>panel(divisions[i],board(g))).join('')+'</div>':
      mode==='Conferences'?conferences.map((title,i)=>panel(title,board(groups.slice(i*5,i*5+5).flat()))).join(''):
      mode==='Wild card race'?race(s):
      mode==='Overall'?panel('All teams',board(range(50))):panel('Power rankings',table('Rank|Club|Last 10|Preseason',rank(s).sort((a,b)=>{
        const power=i=>s.table[0][i].last.reduce((a,b)=>a+b,0)*.9+s.table[0][i].w
        return power(b)-power(a)
      }).map((i,j)=>[j+1,club(i),s.table[0][i].last.map(x=>x?'W':'L').join(''),s.forecast.indexOf(i)+1])))),slate,leaders,cities,farm,october,allstars,desk,history]
  function render(scroll=false){
    if(!root.isConnected)return
    const s=current
    const focused=root.contains(document.activeElement)?document.activeElement.dataset:null
    const focus=focused?.u,filterFocus=focused?.filter
    const top=root.scrollTop
    const page=modes.indexOf(tab)
    const screen=screens[page]??(tab==='Profile'?profile:tab==='Box score'?box:
      s=>panel('Week in review',feed(s.news.filter(n=>n.day>=s.day-7))))
    const simulation=s?.winner!=null?button('roll','Advance to '+(s.year+1),'u-primary'):
      button('sim 1','Sim day','u-primary')+button('sim 7','Week')+button('sim 30','Month')+
      (s?.day<100?button('sim '+(100-s.day),'To playoffs'):'')+button('sim 130','To champion')
    const longSim=`<div class="u-years" role="group" aria-label="Simulate multiple years">${yearSteps.map(n=>button('years '+n,'Sim '+n+' years')).join('')}</div>`
    root.innerHTML=`<div class="u-shell"><div class="u-mast">${button('exit',icon('prev')+' Menu')}
      <h1>League <i>Universe</i></h1><span class="u-save">${busy?'Saving…':error?'Unsaved':'Local save'}</span>
      ${select('Save slot',leagueSlots.map(n=>[n,slotLabel(n)]),slot)}${button('newLeague','New league')}${s?`<details class="u-manage"><summary>Manage league</summary><div>${button('rename','Rename')}${button('backup','Backup')}${button('deleteLeague','Delete league','u-danger')}</div></details>`:''}</div>
      ${error?'<p class="u-error" role="alert">'+escape(error)+'</p>':''}
      ${!s?`<article class="u-welcome">${notice?'<p role="status">'+notice+'</p>':''}<small>Commissioner mode · Local league ${slot}</small><h2>All 50 states.<br>Your season.</h2><p>Start with the current rosters. Custom players stay on their teams and appear under My players. Pick a club to follow or oversee everyone.</p><div class="u-tools">${teamPick()}${button('create','Create league','u-primary')}${button('fantasy','50-team fantasy draft')}</div></article>`:
      s.fantasy?draftScreen(s,fantasyRole,{button,select,panel,table,escape}):
      `<nav>${modes.map((m,i)=>button('tab '+i,m==='Schedule'?'Scoreboard':m,m===tab?'active':'')).join('')}</nav>
      <div class="u-desk"><div><small>${stamp(s)}</small><strong>${dateLabel(s.year,Math.min(s.day,s.winner!=null?s.day-1:s.day))}, ${s.year}</strong></div><div class="u-tools">${select('Game difficulty',[[0,'Rookie'],[1,'Pro'],[2,'All-Star']],s.difficulty??1)}${simulation}${longSim}</div></div>
      <div class="u-report" aria-live="polite">${notice}</div>
      <div class="u-page">${screen(s)}</div>`}</div>`
    let moving=null
    root.querySelectorAll('select[data-filter^="Order "]').forEach((field,i)=>{
      const row=field.closest('tr')
      row.draggable=true
      row.ondragstart=e=>{moving=i;e.dataTransfer.setData('text/plain',String(i))}
      row.ondragend=()=>{moving=null}
      row.ondragover=e=>{if(moving!=null)e.preventDefault()}
      row.ondrop=e=>{
        e.preventDefault()
        if(!busy&&moving!=null&&moving!==i&&editCard(s,clubId,office===1?'pitching':hand,moving,i))commit()
        moving=null
      }
    })
    root.querySelectorAll('.u-scroll table').forEach(grid=>{
      const heads=Array.from(grid.tHead.rows[0].cells)
      if(!['Pitcher','Hitter'].includes(heads[0]?.textContent))return
      heads.forEach((th,index)=>{
        const control=document.createElement('button')
        control.type='button';control.textContent=th.textContent
        control.className='u-sort'
        control.onclick=()=>{
          const down=th.hasAttribute('aria-sort')?th.getAttribute('aria-sort')==='ascending':index>1
          heads.forEach(h=>h.removeAttribute('aria-sort'))
          th.setAttribute('aria-sort',down?'descending':'ascending')
          const body=grid.tBodies[0]
          const rows=Array.from(body.rows)
          rows.sort((a,b)=>{
            const x=a.cells[index].textContent,y=b.cells[index].textContent
            if(x==='–'||y==='–')return Number(x==='–')-Number(y==='–')
            return (down?-1:1)*(index<2?x.localeCompare(y):Number(x)-Number(y))
          })
          body.append(...rows)
        }
        th.replaceChildren(control)
      })
    })
    const portrait=root.querySelector('.u-headshot')
    if(portrait){
      const p=person(playerId),photo=headshot(teams[p.club],p,true)
      if(photo){
        const canvas=document.createElement('canvas')
        canvas.width=photo.width;canvas.height=photo.height
        canvas.getContext('2d').drawImage(photo,0,0)
        portrait.prepend(canvas)
      }
    }
    root.scrollTop=scroll?0:top
    const active=root.querySelector('nav .active')
    if(focus){
      const previous=[...root.querySelectorAll('[data-u]')].find(el=>el.dataset.u===focus)
      ;(previous??active)?.focus({preventScroll:true})
    }
    if(filterFocus){
      const same=Array.from(root.querySelectorAll('[data-filter]')).find(el=>el.dataset.filter===filterFocus)
      same?.focus({preventScroll:true})
    }
    if(active)active.parentElement.scrollLeft=Math.max(0,active.offsetLeft-root.clientWidth/2)
  }
  function get(name){return root.querySelector('[data-filter="'+name+'"]')?.value}
  async function load(n){
    clearOffer();compareId=null;compareClub=null;comparePeriod='career';office=0;moveId=moveTo=null;showContenders=false;pending=false
    busy=true
    root.innerHTML='<div class="u-shell"><h2>Opening league…</h2></div>'
    try{
      directory=await slotDirectory()
      const s=await loadSlot(n)
      if(s){
        const migrate=s.rotation!==3
        delete s.locked // Old protection flags must not alter player eligibility.
        const hallRefresh=restoreHallVotes(s)
        updateRotation(s)
        const adjusted=!s.customAges
        if(adjusted){
          for(const p of s.people)if(p.custom&&!p.retired)p.age=24+Math.min(s.history.length,Math.max(0,s.year-(p.debut??s.year)))
          s.customAges=1
        }
        const added=s.fantasy||s.fantasyLog?0:syncLocalStarters(s)
        if(added)clearPortraitCache()
        if(added)notice=added+' new local players added. Prior stats stay with each roster slot.'
        const renamed=uniqueNames(s)
        if(added||migrate||renamed||hallRefresh||adjusted)await saveSlot(n,s)
      }
      if(s){
        directory.set(n,slotSummary(s))
        try{localStorage.setItem('slb:last-universe',String(n))}catch{}
      }
      slot=n;current=s;error='';clubId=s?.favorite??45;gameday=null;tab='Today';yearIndex=-1
    }catch(e){error=e.message;current=null}
    busy=false;render(true)
  }
  async function commit(scroll=false){
    busy=true
    try{await persist()}finally{busy=false;render(scroll)}
  }
  async function simulateYears(count){
    const s=current,start=s.year,target=start+count
    const prompt=root.querySelector('.u-report')
    const status=root.querySelector('.u-save')
    clearOffer();busy=true;stopped=false
    root.querySelectorAll('.u-mast,nav,.u-desk,.u-page').forEach(el=>{el.inert=true})
    prompt.innerHTML=`<strong role="status"></strong><progress aria-label="Years simulated" max="${count}" value="0"></progress>`+
      button('stop','Stop after season')+'<span></span>'
    const bar=prompt.querySelector('progress'),label=prompt.querySelector('strong')
    const stop=prompt.querySelector('button')
    stop.focus({preventScroll:true})
    stop.onclick=()=>{stopped=true;stop.disabled=true;stop.textContent='Stopping after this season…'}
    status.textContent='Simulating…'
    notice=''
    try{
      await saving
      if(error)throw Error(error)
      while(!stopped&&s.year<target){
        const done=s.year-start
        label.textContent=`Season ${s.year} · Year ${done+1} of ${count}`
        let last=performance.now()
        // Use the same schedules and offseason decisions as a single season.
        while(advanceDay(s)){
          if(performance.now()-last<45)continue
          bar.value=done+Math.min(.97,s.day/116)
          await delay()
          last=performance.now()
        }
        if(!nextYear(s))throw Error('Could not archive the season.')
        const recap=s.history.at(-1)
        prompt.lastElementChild.textContent=recap.year+' champions · '+teams[recap.winner].state
        status.textContent='Saving…'
        await persist()
        if(error)throw Error(error)
        bar.value=s.year-start
        status.textContent='Simulating…'
        await delay()
      }
      const n=s.year-start
      notice=`${n} ${n===1?'season':'seasons'} archived · Opening Day ${s.year}. `+button('tab '+modes.indexOf('History'),'View history')
    }catch(e){
      error=e.message
      notice='Simulation stopped. '+escape(error)
    }finally{
      gameday=null;gameId=0;period='lines';yearIndex=-1;tab='Today'
      busy=false;render(true)
    }
  }
  async function simulate(days,open){
    const s=current,first=s.day
    clearOffer();stopped=false;busy=true
    root.querySelector('.u-page').inert=true
    const prompt=root.querySelector('.u-report')
    try{
      let refresh=0
      while(!stopped&&s.day-first<days&&advanceDay(s)){
        if(performance.now()<refresh)continue
        const scores=s.boxes.at(-1)
        prompt.innerHTML=`<strong>${dateLabel(s.year,s.day-1)} · ${scores.length} finals</strong> ${button('stop','Stop after today')}
          <div class="u-ticker">${scores.map(g=>`<span>${teams[g.a].id} ${g.runs[0]} – ${g.runs[1]} ${teams[g.b].id}</span>`).join('')}</div>`
        await delay()
        refresh=performance.now()+50
      }
      gameday=null;gameId=0
      if(s.winner!==null)tab='Postseason'
      else if(open!=null){gameday=first;gameId=open;tab='Box score'}
      else if(s.day===100)tab='Postseason'
      else if(tab==='Box score')tab='Schedule'
      notice=(s.day-first)+' game days complete · '+escape(s.news[0].title)
      await persist()
    }finally{busy=false;render(true)}
  }
  root.onkeydown=e=>{
    if(e.key==='Escape'){
      const menu=root.querySelector('.u-manage[open]')
      if(menu){menu.open=false;menu.querySelector('summary').focus();e.stopPropagation()}
      else if(e.target.closest('.u-report form')){e.stopPropagation();render()}
    }
  }
  root.onchange=async e=>{
    if(busy)return
    const name=e.target.dataset.filter,v=e.target.value
    if(!name)return
    if(name==='Film season')return
    if(name==='Save slot'){notice='';return load(+v)}
    pending=false
    if(name==='Comparison club'){compareClub=+v;compareId=null;return render()}
    if(name==='Compare player'){compareId=v===''?null:+v;return render()}
    if(name==='Comparison season'){comparePeriod=v;return render()}
    if(name==='Career records'){careerCategory=v;return render()}
    if(name==='Compare records'){recordCategory=v;return render()}
    if(name==='Draft role'){fantasyRole=+v;return render()}
    if(name==='Game difficulty'){current.difficulty=+v;return commit()}
    if(name==='Training specialist')return
    if(name==='Bid premium'){premium=+v;render();return}
    if(name==='Facing'){hand=v;render();return}
    if(name.startsWith('Pen ')){
      const card=cardFor(current,clubId)
      const roles=card.roles??={}
      for(const k of Object.keys(roles))if(roles[k]===v&&v==='Closer')delete roles[k]
      roles[name.slice(4)]=v
      ;(current.cards??={})[clubId]=card
      return commit()
    }
    if(name.startsWith('Order ')){
      if(editCard(current,clubId,office===1?'pitching':hand,+name.split(' ')[1],+v))return commit()
    }
    if(name.startsWith('Package ')){
      const [,j,k]=name.split(' ')
      offer[j][k]=+v<0?null:+v
      offer[j]=offer[j].filter(id=>id!=null)
    }
    else if(name==='Trade partner'){partner=+v;offer[1]=[]}
    else if(name==='Move player'){moveId=+v;moveTo=null}
    else if(name==='Swap with')moveTo=+v
    else if(name==='Team'){
      clearOffer()
      clubId=+v
      if(current){current.favorite=clubId;return commit()}
    }
    else if(name==='City level')cityLevel=+v
    else if(name==='City')clubId=+v
    else if(name==='Type')focus=v
    else if(name==='Period')period=v
    else if(name==='Rankings')rankPage=+v
    else if(name==='Rank by')metric=v
    else if(name==='Date'){gameday=+v;gameId=0}
    else if(name==='Schedule')dayRange=v
    else if(name==='Standings')mode=v
    else if(name==='Search')filter=v
    else if(name==='Level')level=+v
    else if(name==='Year')yearIndex=+v
    else return
    if(['Period','Search','Rank by','Type'].includes(name))rankPage=0
    render()
  }
  root.onclick=async e=>{
    const key=e.target.closest('[data-u]')?.dataset.u
    const manage=root.querySelector('.u-manage')
    if(manage?.open&&!e.target.closest('summary'))manage.open=false
    if(!key)return
    const [cmd,...args]=key.split(' '),[a,b]=args.map(Number),s=current
    if(cmd==='stop'){stopped=true;return}
    if(busy)return
    notice=''
    if(cmd==='exit')return exit()
    if(cmd==='network')return networkChannel(s,audio)
    if(cmd==='archive')return archive(s,audio)
    if(cmd==='gallery')return museum(s,a)
    if(cmd==='raceDay'){
      if(s.day===99){advanceDay(s);await commit()}
      return finalDay(s,g=>film('Final day',gameScenes(s,gameStory(s,s,g,'Game 100')),audio))
    }
    if(cmd==='documentary')return film('Career film',playerFilm(s,a),audio)
    if(cmd==='ringFilm')return film('Opening Day · Championship rings',ringFilm(s,s.history.at(-1)),audio)
    if(['retirement','induction','recordFilm'].includes(cmd))return film(s.people[a].name,honorFilm(s,a,cmd==='recordFilm'?'record':cmd),audio)
    if(cmd==='todayFilm')return film(s.year+' · Season highlights',seasonFilm(s,s),audio)
    if(cmd==='chronicle')return film('League history',historyFilm(s),audio)
    if(cmd==='seasonFilm'||cmd==='seasonTrailer'){
      const h=s.history[+root.querySelector('[data-filter="Film season"]').value]||s
      if(cmd==='seasonTrailer')return exportSeason(s,h,audio)
      return film(h.year+' · Season highlights',seasonFilm(s,h),audio)
    }
    if(cmd==='autoFantasy'&&s?.fantasy){
      root.querySelector('.u-report').innerHTML='Finish every remaining pick automatically? '+button('confirmFantasy','Finish draft','u-primary')+button('resumeFantasy','Keep drafting')
      return
    }
    if(cmd==='resumeFantasy')return render()
    if(cmd==='pickFantasy'||cmd==='confirmFantasy'){
      if(fantasyPick(s,a,cmd==='confirmFantasy')){
        if(!s.fantasy)notice='Draft complete · All 50 clubs are ready for Opening Day.'
        return commit(true)
      }
      return
    }
    if(cmd==='create'||cmd==='fantasy'||cmd==='newLeague'){
      busy=true
      try{
        await saving
        const used=await usedSlots()
        const target=cmd!=='newLeague'||!used.has(slot)?slot:leagueSlots.find(n=>!used.has(n))
        if(!target){
          notice='All ten league slots are in use. Delete a league to create another.'
          busy=false;return render(true)
        }
        if(used.has(target))throw Error('This slot is already in use. Reopen it to load the saved league.')
        await refreshLocalRoster()
        clearPortraitCache()
        const world=createWorld()
        syncLocalStarters(world)
        world.favorite=clubId
        if(cmd==='fantasy')beginFantasy(world,clubId)
        await saveSlot(target,world)
        notice='League '+target+' created.'
        return load(target)
      }catch(e){error=e.message;busy=false;return render(true)}
    }
    if(cmd==='rename'){
      const report=root.querySelector('.u-report')
      report.innerHTML='<form class="u-tools"><label>League name <input maxlength="32" placeholder="League '+slot+'"></label><button type="submit" class="u-primary">Save name</button>'+button('cancelDelete','Cancel')+'</form>'
      const input=report.querySelector('input')
      input.value=s.leagueName||''
      report.querySelector('form').onsubmit=e=>{
        e.preventDefault()
        if(busy)return
        s.leagueName=input.value.trim()
        commit()
      }
      input.select()
      return
    }
    if(cmd==='backup'){
      root.querySelector('.u-report').innerHTML='League '+slot+' has one local backup. Saving replaces it. Restoring swaps it with your current league. '+button('saveCopy','Save backup','u-primary')+button('restoreCopy','Restore backup')+button('cancelDelete','Cancel')
      return
    }
    if(cmd==='restoreCopy'||cmd==='saveCopy'){
      busy=true
      try{
        await saving
        if(error)throw Error(error)
        await checkpoint(slot,s.revision,cmd==='restoreCopy')
        if(cmd==='restoreCopy'){
          notice='Backup restored. Restore again to undo.'
          return await load(slot)
        }
        notice='Backup saved for League '+slot+'.'
      }catch(e){notice=escape(e.message)}
      finally{busy=false;render()}
      return
    }
    if(cmd==='deleteLeague'){root.querySelector('.u-report').innerHTML='Delete League '+slot+' and all its seasons and backups from this browser? '+button('confirmDelete','Delete league','u-danger')+button('cancelDelete','Cancel');return}
    if(cmd==='cancelDelete'){render();return}
    if(cmd==='confirmDelete'){
      busy=true
      try{
        await saving
        await deleteSlot(slot,s.revision)
        notice='League '+slot+' deleted.'
        return await load(slot)
      }catch(e){error=e.message;busy=false;return render(true)}
    }
    if(cmd==='guide'){
      const focus=e.target.closest('button')
      const top=root.scrollTop
      return openClubGuide(ui,teams[a],()=>{
        ui.replaceChildren(root);root.scrollTop=top;focus.focus({preventScroll:true})
      },'club',s)
    }
    if(cmd==='tab'){showContenders=false;clearOffer();tab=modes[a];gameday=null;gameId=0}
    if(cmd==='extend'&&person(a)?.club===clubId){
      notice=extend(s,a,b,Number(root.querySelector('[data-annual="'+a+'"]').value));return commit()
    }
    if(cmd==='hireAlum'&&signAlumnus(s,clubId,a)){
      notice='Manager hired · '+escape(person(a).name)
      return commit()
    }
    if(cmd==='hireBoss'&&hireManager(s,clubId,a)){notice='Manager hired · '+clubhouse(s,clubId).staff.name;return commit()}
    if(cmd==='scoutVisit'&&scoutVisit(s,clubId,a))return commit()
    if(cmd==='signAcademy'&&recruit(s,clubId,a)){notice='Academy signing · '+escape(person(a).name);return commit()}
    if(cmd==='trainer'){
      const id=+root.querySelector('[data-filter="Training specialist"]').value
      if(hireTrainer(s,clubId,id))return commit()
    }
    if(cmd==='build'&&upgrade(s,clubId,args[0]))return commit()
    if(cmd==='train'){
      const value=get(facilities[args[0]])
      if(value!==''&&assign(s,clubId,+value,args[0]))return commit()
      notice='Select a player to assign first.'
      return render()
    }
    if(cmd==='rest'){delete s.training[clubId][args[0]];return commit()}
    if(cmd==='fastRehab'&&rehab(s,clubId,a,'fast'))return commit()
    if(cmd==='rehab'&&rehab(s,clubId,a))return commit()
    if(cmd==='withdraw'){delete s.offers[clubId+'-'+a];return commit()}
    if(cmd==='negotiate'){
      const id=+get('Free agent'),term=+get('Term'),offer=root.querySelector('#u-price')
      if(!offer.value||!offer.reportValidity())return
      const ask=marketQuote(s,person(id),term)
      if(+offer.value<ask){
        offer.value=ask
        root.querySelector('.u-report').textContent='Counteroffer · $'+ask+'M per year for '+term+' years. Submit again to bid at this price.'
        return
      }
      if(!offerContract(s,clubId,id,term,+offer.value)){
        root.querySelector('.u-report').textContent='Offer exceeds available payroll or this roster slot has closed.'
        return
      }
      notice='Offer filed · '+escape(person(id).name)+' · $'+offer.value+'M a year'
      return commit()
    }
    if(cmd==='bid'){
      if(offerContract(s,clubId,a,b,+args[2])){
        notice='Offer saved for '+escape(person(a).name)+'.'
        return commit()
      }
      notice='Offer exceeds the payroll or salary limit, or this slot is no longer open.'
    }
    if(cmd==='staff'&&assignStaff(s,clubId,a,b))return commit()
    if(cmd==='hearing'&&fileHearing(s,clubId,a))return commit()
    if(cmd==='compare'){compareClub=null;compareId=compareId===a?null:a;return render()}
    if(cmd==='draftPlan'){
      const plans=s.plans??={}
      plans[clubId]=['Balanced','Needs','Pitching','Bats'][a]
      return commit()
    }
    if(cmd==='classTour'){
      const members=s.hall.map(person).filter(p=>(p.inducted??p.retired)===a)
      const stops=members.map(p=>({club:p.club,monument:civicData(s,p.club).retired.slice().reverse().findIndex(m=>m.uid===p.uid)})).filter(m=>m.monument>=0)
      if(stops.length)return tour(teams[stops[0].club],{...stops[0],stops},i=>civicData(s,i))
    }
    if(cmd==='ballot'){
      const votes=s.hallVotes??={}
      votes[a]=!votes[a]
      return commit()
    }
    if(cmd==='monument'&&s.hall.includes(a)){
      const team=person(a).club
      const monument=civicData(s,team).retired.slice().reverse().findIndex(p=>p.uid===a)
      return tour(teams[team],{monument},i=>civicData(s,i))
    }
    if(cmd==='induct'&&s.hall.includes(a)){
      const honoree=person(a)
      return tour(teams[honoree.club],0,i=>({...civicData(s,i),honoree:i===honoree.club?honoree:null}))
    }
    if(cmd==='hall'){showContenders=false;tab='History'}
    if(cmd==='contenders'){
      showContenders=!showContenders
      render()
      const title=root.querySelector('.u-page h3')
      title.tabIndex=-1
      title.focus({preventScroll:true})
      root.querySelector('.u-page').scrollIntoView({block:'start'})
      return
    }
    if(cmd==='org'){level=a;tab='Farm system'}
    if(cmd==='map'){clearOffer();clubId=a;tab='Cities'}
    if(cmd==='city'||cmd==='parade'){clearOffer();cityLevel=0;clubId=cmd==='parade'?s.winner:a;tab='Cities'}
    if(cmd==='weekly')tab='Week in review'
    if(cmd==='tour'||cmd==='parade')return tour(affiliate(clubId,cityLevel),cmd==='parade'?13:a,i=>civicData(s,i,cityLevel))
    if(cmd==='years'&&yearSteps.includes(a)){
      const prompt=root.querySelector('.u-report')
      prompt.innerHTML=`<strong>Sim to Opening Day ${s.year+a}?</strong> Each year saves automatically. Drafts, free agency and Hall of Fame voting run automatically. Individual game logs reset. `+
        button('runYears '+a,'Start simulation','u-primary')+button('cancel','Cancel')
      prompt.querySelector('button').focus()
      return
    }
    if(cmd==='runYears'&&yearSteps.includes(a))return simulateYears(a)
    if(cmd==='sim'||cmd==='single')return simulate(cmd==='single'?1:a,cmd==='single'?a:null)
    if(cmd==='now'){gameday=null;gameId=0}
    if(cmd==='allScores'){tab='Schedule';dayRange='all';gameday=s.day?s.day-1:null;gameId=0}
    if(cmd==='returnScores')tab='Schedule'
    if(cmd==='clubGames'){gameday=null;dayRange='one';tab='Schedule'}
    if(cmd==='select'){gameId=a;render();root.querySelector('.u-page section:last-child').scrollIntoView({block:'center'});return}
    if(cmd==='box'){tab='Box score';gameday=a;gameId=b}
    if(cmd==='roll'){
      root.querySelector('.u-report').innerHTML='Archive the season and run the draft, retirements and free agency? Individual game logs reset. '+button('next','Advance season','u-primary')+button('cancel','Cancel')
      return
    }
    if(cmd==='next'&&nextYear(s)){clearOffer();tab='Today';period='lines';yearIndex=-1;gameday=null;return commit(true)}
    if(cmd==='watch'||cmd==='vote'){
      if(cmd==='watch')s.watch=s.watch.includes(a)?s.watch.filter(id=>id!==a):[...s.watch,a]
      if(cmd==='vote')s.votes[a]=!s.votes[a]
      return commit()
    }
    if(cmd==='office'){office=a;pending=false}
    if(cmd==='manage'){office=2;moveId=a;moveTo=null;tab='Front office'}
    if(cmd==='moveNow'){
      const selected=+get('Swap with')
      if(+get('Move player')!==moveId||selected!==moveTo||person(moveId)?.club!==clubId||person(selected)?.club!==clubId)return render()
      const moved=swap(s,moveId,moveTo,true)
      notice=moved?'Assignments updated. The selected player takes the chosen roster role.':'Move unavailable. Check injuries and current assignments.'
      if(moved)office=person(moveId).pos===9?1:0
      return commit(true)
    }
    if(cmd==='orderUp'||cmd==='orderDown'){
      const order=office===1?'pitching':hand
      const to=cmd==='orderUp'?Math.max(0,a-1):Math.min(8,a+1)
      if(editCard(s,clubId,order,a,to))return commit()
      return
    }
    if(cmd==='resetCard'){
      const field=office===1?'pitching':hand
      if(s.cards?.[clubId])s.cards[clubId][field]=office===1?[9,13,14]:range(9)
      return commit()
    }
    if(cmd==='counter'){
      const players=counterOffer(s,...offer)
      if(players){offer[0]=players;pending=false}
    }
    if(cmd==='clearTrade')clearOffer()
    if(cmd==='sendTrade'||cmd==='cancelTrade'){pending=cmd==='sendTrade';render();return}
    if(cmd==='finalTrade'&&pending){
      const [left,right]=offer
      const done=person(left[0])?.club===clubId&&person(right[0])?.club===partner&&trade(s,left,right)
      notice=done?escape(s.news[0].title+' · '+s.news[0].detail):'The clubs need a revised proposal.'
      clearOffer()
      return commit(true)
    }
    if(cmd==='swap'){
      notice=swap(s,a,b)?escape(s.news[0].title):'This move is unavailable.'
      return commit()
    }
    if(cmd==='back')tab=previous
    if(cmd==='open'||cmd==='player'){
      if(tab!=='Profile')previous=tab
      compareClub=null
      playerId=cmd==='open'?+get('Roster'):a;tab='Profile'
    }
    if(cmd==='weekend')return play(weekendGame(s,a,b,+get('Weekend venue'),+get('Weekend hitter')))
    if(cmd==='affiliateNext'&&s.day%2&&s.day<100)return simulate(1)
    if(cmd==='affiliate'&&[1,2].includes(level)&&s.day<100&&!(s.day%2)){
      const [away,home]=fixtures(s)[a]
      return play({away:lineup(s,away,level),home:lineup(s,home,level),affiliateLevel:level,
        user:b%2,watching:b===2,records:[s.table[level][away],s.table[level][home]],innings:7,
        level:s.difficulty??1,time:s.day%3,universe:[slot,s.year,s.day].join('-')})
    }
    if(cmd==='play'){
      const [away,home]=fixtures(s)[a],skip=+get('Start inning')
      const leadIn=skip?runMatch({...s},away,home,0,skip*2):null
      const round=s.rounds.at(-1)?.find(m=>m.high===home||m.low===home)
      const leagueScores=leagueTicker(s,away)
      for(const match of leagueScores){
        const m=s.rounds.at(-1)?.find(r=>teams[r.high].id===match.home||teams[r.low].id===match.home)
        if(m)match.series=seriesStatus(m,s.rounds.length-1)
      }
      const playoffTitle=round?stages[s.rounds.length-1]+' · '+seriesStatus(round,s.rounds.length-1):''
      const tradeWire=s.news.filter(n=>n.kind==='Trade'&&n.year===s.year&&s.day-n.day<=2).slice(0,3).map(n=>n.title+' · '+n.detail)
      return play({playoffTitle,race:racePacket(s),tradeWire,clubStories:[away,home].map(i=>clubStories(s,i)),universeNotes:previousGameNotes(s,away,home),records:[s.table[0][away],s.table[0][home]],
        postseason:s.rounds.length>0,leagueScores,away:broadcastLineup(s,away,home),home:{...broadcastLineup(s,home,away),universeCity:civicData(s,home)},
        user:b%2,watching:b===2,innings:9,level:s.difficulty??1,time:s.day%3,championship:s.rounds.length===4,
        homeCanClinch:s.rounds.length===4&&(round.high===home?round.a:round.b)===needed[3]-1,
        awayCanClinch:s.rounds.length===4&&(round.high===away?round.a:round.b)===needed[3]-1,
        universe:[slot,s.year,s.day].join('-'),leadIn})
    }
    render(true)
  }
  await saving
  if(current)render(true)
  else await load(slot)
}

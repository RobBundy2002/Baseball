import './franchise.css'
import {openLeaders} from './league-leaders.js'
import {teams,positionCodes} from './data/teams.js'
import {brand,icon,logo} from './art.js'
import {
  newSeason, teamFor, schedule, nextMatch, standings, myGames, outOfTown,
  champion, fixtures, rounds, stages, advance, moveBatter, train, traits, playerName,
  overall, trade, canTrade, tradeAllowed, nextSeason
} from './franchise-engine.js'

import {currentSlot,temporary,selectSlot,read,save,downloadBackup,prepareBackup,restoreBackup} from './franchise-saves.js'
import {leaders,role,payroll,offerCost,underCap,officeOpen,isPitcher,extend,sign,treat,draftPlayer} from './franchise-office.js'
import {innings} from './franchise-stats.js'
export {canResumeFranchise} from './franchise-saves.js'

export function completeFranchiseGame(game){
  const slot=game.opts.franchiseSlot??0,s=read(slot)
  if(!game.opts.franchise || !s || game.phase!=='final')return ''
  if(!advance(s,{fixtureId:game.opts.fixtureId,runs:game.runs,stats:game.stats}))return 'Schedule already advanced'
  selectSlot(slot);save(s)
  if(temporary())return 'Session only · Storage unavailable'
  const rec=standings(s).find(r=>r.club===s.club)
  return 'Season '+s.year+' · '+record(rec)+' · +2 training points'
}

const clubName=t=>t.state+' '+t.nickname
const record=r=>r.w+'–'+r.l
const signed=n=>(n>0?'+':'')+n
const side=(g,club)=>g[1]===club?1:0
const opponent=(g,club)=>teams[g[1-side(g,club)]]
const label=(s)=>champion(s)!==null?'Offseason':s.days.length<rounds?'Game '+(s.days.length+1)+' of '+rounds:stages[s.bracket.length]
const crest=(t)=>`<div class="fr-crest" style="--ink:${t.primary}">${logo(t)}<small>${t.state}</small><strong>${t.nickname}</strong></div>`
const button=(cmd,txt,cls='',disabled=false,title='')=>`<button type="button" data-fr="${cmd}" class="${cls}" ${disabled?'disabled':''} ${title?'aria-label="'+title+'"':''}>${txt}</button>`
const option=(values,id,current,title)=>`<label><small>${title}</small><select data-fr="${id}">${values.map(([k,v])=>`<option value="${k}" ${k===current?'selected':''}>${v}</option>`).join('')}</select></label>`
const table=(head,body)=>`<div class="fr-scroll"><table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`
const tag=(club,short=false)=>`<span class="fr-team">${logo(teams[club])}${short?teams[club].id:clubName(teams[club])}</span>`
const settings=(s,withInnings=false)=>`<div class="fr-controls">
  ${option(['Rookie','Pro','All-Star'].map((v,i)=>[i,v]),'level',s.level,'Difficulty')}
  ${withInnings?option([1,3,5,7,9].map(i=>[i,i]),'innings',s.innings,'Innings per game'):''}
  ${option(['Golden hour','Day game','Night game'].map((v,i)=>[i,v]),'time',s.time,'First pitch')}
</div>`

function selectClub(draft,s){
  const t=teams[draft.club]
  return `<div class="fr-lead"><div><small>Franchise · New season</small><h2>Choose your club</h2></div>${s?button('cancel','Back to season'):''}</div>
  <div class="fr-choose">
    <section class="fr-panel fr-pick" style="--team:${t.primary}">
      ${crest(t)}
      <p>${t.stadium} · ${t.city}</p>
      <div class="fr-stats">${['Contact','Power','Pitch','Speed'].map((name,i)=>`<div><b>${t.ratings[i]}</b><small>${name}</small></div>`).join('')}</div>
      ${settings(draft,true)}
      ${button('begin',s?'Replace saved franchise':'Start franchise '+icon('play'),'primary')}
      <p>${s?'Starting over replaces your current franchise on this browser.':'Play all 49 opponents. The top eight teams compete for the league title.'}</p>
    </section>
    <section class="fr-panel">
      <label class="fr-search">${icon('search')}<input type="search" placeholder="Search the 50 clubs" aria-label="Search the 50 clubs"></label>
      <div class="fr-list">${teams.map(t=>button('pick-'+t.index,logo(t)+'<span><b>'+clubName(t)+'</b><em>'+t.city+'</em></span>',draft.club===t.index?'selected':'')).join('')}</div>
      <p class="fr-empty" hidden>No clubs found</p>
    </section>
  </div>`
}

function leagueTable(s,rows,compact=false){
  const current=rows.findIndex(r=>r.club===s.club)
  const display=compact?rows.filter((r,i)=>i<5||i===current):rows
  return table(['#','Club','W','L','+/-',...(compact?[]:['RS','RA'])],display.map(r=>`<tr class="${r.club===s.club?'fr-me':''} ${rows.indexOf(r)===7?'fr-cut':''}">
    <td>${rows.indexOf(r)+1}</td><td>${tag(r.club,compact)}</td><td>${r.w}</td><td>${r.l}</td><td>${signed(r.diff)}</td>
    ${compact?'':'<td>'+r.rs+'</td><td>'+r.ra+'</td>'}</tr>`).join(''))
}

function gameRow(g,c,i){
  const home=side(g,c), t=opponent(g,c)
  const outcome=g.length<4?'':g[2+home]>g[3-home]?'W':'L'
  return `<div class="fr-fixture">
    <small>${i<rounds?'G'+(i+1):stages[i-rounds]}</small>
    <span>${home?'vs':'at'}</span>
    ${tag(t.index)}
    ${outcome?`<b class="fr-${outcome}">${outcome} ${g[2+home]}–${g[3-home]}</b>`:'<em>'+teams[g[1]].stadium+'</em>'}
  </div>`
}

function slate(s){
  const games=myGames(s)
  for(let i=games.length;i<rounds;i++)games.push(schedule(i,s.year).find(g=>g.includes(s.club)))
  if(s.days.length===rounds){
    const next=fixtures(s).find(g=>g.includes(s.club))
    if(next)games.push(next)
  }
  return games
}
function townPanel(s,day){
  const board=outOfTown(s,day)
  const length=rounds+s.bracket.length+(s.days.length===rounds&&s.bracket.length<stages.length?1:0)
  const days=Array.from({length},(_,i)=>[i,(i<rounds?'Day '+(i+1):stages[i-rounds])+
    (i<s.days.length+s.bracket.length?' · Final':' · Scheduled')])
  const club=id=>teams.find(t=>t.id===id)
  const line=(id,runs,other)=>`<span class="${runs>other?'fr-winner':''}" style="--club:${club(id).primary}" title="${clubName(club(id))}">${id}<b>${runs??'–'}</b></span>`
  return `<section class="fr-panel fr-town">
    <div class="fr-row"><div><h3>Out-of-town scoreboard</h3><p>Road club above home club · Season ${s.year}</p></div>
      <div class="fr-controls">${option(days,'scoreDay',board.day,'League schedule')}</div>
    </div>
    <div class="fr-scores">${board.games.map(({away,home,awayRuns:a,homeRuns:h})=>
      `<div>${line(away,a,h)}${line(home,h,a)}</div>`).join('')}</div>
    ${board.games.length?'':'<p>Your game is the only one on the schedule.</p>'}
  </section>`
}
function dashboard(s,rows){
  const m=nextMatch(s), champ=champion(s), games=slate(s)
  const start=Math.max(0,Math.min(games.length-4,myGames(s).length-2))
  const body=m ? `<small>${m.user?'Home game':'Road game'} · ${label(s)} · ${s.innings} ${s.innings===1?'inning':'innings'}</small>
    <div class="fr-match">${crest(m.away)}<i>AT</i>${crest(m.home)}</div>
    <p>${icon('pin')} ${m.home.stadium} · ${m.home.city}, ${m.home.state}</p>
    ${settings(s)}
    <div class="fr-buttons">${button('play','Play game '+icon('play'),'primary')}${button('sim','Sim game')}${s.days.length<rounds-1?button('fast','Sim to playoffs'):''}</div>`
    : champ!==null ? `<div class="fr-celebrate">${cup}${Array.from({length:32},(_,i)=>'<i style="--particle:'+i+'"></i>').join('')}</div><small>Season ${s.year} · League champions</small>${crest(teams[champ])}
       <h3>${champ===s.club?'You won the title!':'Season complete'}</h3>
       <p>${s.drafted?'Your rookie is signed.':'Make your draft pick or let the club choose.'} Review expiring contracts in the front office before next season.</p>
       <div class="fr-buttons">${button('mode-1','Draft room')}${button('tab-6','Front office')}${button('next','Start season '+(s.year+1),'primary')}</div>`
    : `<small>Postseason · ${label(s)}</small><h2>Title race</h2><p>Your club is out of contention. Follow the other teams through the playoffs.</p>
       <div class="fr-buttons">${button('tab-5','View bracket')}${button('sim','Sim round','primary')}</div>`
  return `<div class="fr-grid"><section class="fr-panel fr-bill">${body}</section>
    <aside class="fr-panel"><div class="fr-row"><h3>League leaders</h3>${button('tab-2','All 50 '+icon('next'),'fr-link')}</div>
      ${leagueTable(s,rows,true)}
      <div class="fr-row"><p>Training points <b>${s.points}</b></p>${button('tab-3','Lineup '+icon('next'),'fr-link')}</div>
      <div class="fr-row"><p>${s.players[s.club].filter(id=>s.injuries[id]).length} injured · $${s.budgets[s.club]-payroll(s)}M available</p>${button('tab-6','Front office '+icon('next'),'fr-link')}</div>
    </aside></div>
    <section class="fr-panel"><div class="fr-row"><h3>Schedule</h3>${button('tab-1','Full schedule '+icon('next'),'fr-link')}</div>
    ${games.slice(start,start+4).map((g,j)=>gameRow(g,s.club,start+j)).join('')}</section>`
}

function lineup(s){
  const r=teamFor(s,s.club).roster
  return `<section class="fr-panel"><div class="fr-row"><h3>Starting lineup</h3><b>${s.points} training points</b></div>
    <p>Move hitters with the arrows. Select a rating to spend one point and improve that skill. Earn two points for each game you play or one for each simulation.</p>
    ${table(['Order','Player','OVR','Contact','Power','Speed','Field','Arm'],r.map((p,i)=>`<tr>
      <td>${i===9?'SP':button('up-'+i,'↑','fr-order',i===0,'Move '+p.name+' up')+' '+(i+1)+' '+button('down-'+i,'↓','fr-order',i===8,'Move '+p.name+' down')}</td>
      <td>${p.name} <em>${positionCodes[i]} · #${p.number} ${s.injuries[s.players[s.club][i]]?'· Injured':''}</em></td><td><b>${overall(s,s.players[s.club][i])}</b></td>
      ${traits.map((k,j)=>'<td>'+button('train-'+i+'-'+j,p[k]+' <span>+</span>','fr-train',!s.points||p[k]===99,'Improve '+p.name+' '+k+', currently '+p[k])+'</td>').join('')}
    </tr>`).join(''))}</section>
    <section class="fr-panel"><h3>Season batting</h3>
    <p>Current starters · Played and simulated games, including playoffs.</p>
    ${table(['#','Player','AVG','AB','H','HR','BB','K'],r.slice(0,9).map((p,i)=>{
      const line=s.batting[s.players[s.club][i]]||[0,0,0,0,0]
      const avg=line[0]?(line[1]/line[0]).toFixed(3).replace(/^0/,''):'–'
      return `<tr><td>${i+1}</td><td>${p.name}</td><td>${avg}</td>${line.map(value=>'<td>'+value+'</td>').join('')}</tr>`
    }).join(''))}</section>`
}

function market(s,offer){
  const {other,slot,end}=offer
  const side=(club,index,field)=>{
    const player=s.players[club][index], roster=teamFor(s,club).roster
    const options=roster.map((p,i)=>[i,positionCodes[i]+' · '+p.name+' · '+overall(s,s.players[club][i])]).filter(([i])=>field==='slot'||(i===9)===(slot===9))
    return `<div class="fr-side">${tag(club)}${option(options,field,index,field==='slot'?'Send':'Receive')}
       <div class="fr-stats">${traits.map((k,i)=>`<div><b>${s.ratings[player][i]}</b><small>${k}</small></div>`).join('')}</div></div>`
  }
  const fair=tradeAllowed(s,slot,other,end)
  const msg=!canTrade(s)?s.trades.length>=3?'Trade limit reached':'Trades reopen in the offseason':fair?'Offer accepted by '+teams[other].state:'Check both payrolls and keep their rating within two points of yours.'
  return `<section class="fr-panel"><div class="fr-row"><div><h3>Trade desk</h3><p>${3-s.trades.length} of 3 trades left this season</p></div>
    ${option(teams.filter(t=>t.index!==s.club).map(t=>[t.index,clubName(t)]),'other',other,'Trade partner')}</div>
    <div class="fr-deal">${side(s.club,slot,'slot')}${icon('swap')}${side(other,end,'end')}</div>
    <div class="fr-row"><p>${msg}</p>${button('trade','Confirm trade','primary',!fair)}</div>
  </section><section class="fr-panel"><h3>Transactions</h3>
    ${s.trades.map(([out,pickup,t])=>`<p>Sent ${playerName(out)} to ${teams[t].state} for ${playerName(pickup)}.</p>`).join('')||'<p>No trades yet this season.</p>'}</section>`
}

function postseason(s,rows){
  const live=fixtures(s)
  const locks=s.days.length===rounds
  const guess=[7,4,6,5].map((i,j)=>[rows[i].club,rows[[0,3,1,2][j]].club])
  const game=(g)=>`<div class="fr-duel">${g?[0,1].map(k=>`<div class="${g[k+2]>g[3-k]?'fr-me':''}">
      <small>${rows.findIndex(r=>r.club===g[k])+1}</small>${tag(g[k],true)}<b>${g[k+2]??'–'}</b></div>`).join(''):'<p>Awaiting results</p>'}</div>`
  return `<section class="fr-panel"><div class="fr-row"><h3>${locks?'Playoff bracket':'Projected bracket'}</h3>
    ${locks&&champion(s)===null?nextMatch(s)?button('tab-0','Matchup '+icon('next')):button('sim','Sim round','primary'):''}</div>
    <p>Eight teams. Single elimination. The higher seed hosts.</p>
    <div class="fr-bracket">${stages.map((name,i)=>{
      const games=s.bracket[i]||(!locks&&!i?guess:locks&&i===s.bracket.length?live:Array(4>>i).fill(null))
      return `<div><small>${name}</small><div>${games.map(game).join('')}</div></div>`
    }).join('')}</div></section>
    <section class="fr-panel"><h3>Champions</h3>${s.history.slice().reverse().map(([y,c,w,l])=>`<div class="fr-row"><b>Season ${y}</b>${tag(c)}<em>Your record · ${w}–${l}</em></div>`).join('')||'<p>The first title is still up for grabs.</p>'}</section>`
}

const statGroups=[
  {name:'Batting',labels:'AVG OPS AB H 2B 3B HR RBI R BB HBP K SB CS OBP SLG SF',fields:'avg ops ab h doubles triples hr rbi r bb hbp k sb cs obp slg sf',key:'pa'},
  {name:'Pitching',labels:'ERA WHIP W L SV IP K H R ER BB HB HR WP P',fields:'era whip w l sv outs so ha ra er bba hb hra wp pitches',key:'pitches'},
  {name:'Fielding',labels:'FLD% PO A E DP PB TC',fields:'fld po assists errors dp pb chances',key:'chances'}
]
function statCell(value,key){
  if(value===null)return '–'
  if(key==='outs')return innings(value)
  if(['avg','ops','obp','slg','fld'].includes(key))return value.toFixed(3).replace(/^0/,'')
  if(['era','whip'].includes(key))return value.toFixed(2)
  return value
}

function numbers(s,view){
  const g=statGroups[view.group],fields=g.fields.split(' '),labels=g.labels.split(' ')
  const sort=fields[view.sort]||fields[0],ascending=['era','whip','errors','wp','pb'].includes(sort)
  const players=leaders(s,view.span===1).filter(p=>(view.filter===-1||s.clubs[p.id]===view.filter)&&p[g.key])
  const limit=Math.max(1,Math.floor(s.days.length*s.innings/9))
  const qualified=p=>view.filter!==-1||view.span===1||view.sort!==0||p[g.key]>=limit*(view.group===1?6:1)
  players.sort((a,b)=>Number(qualified(b))-Number(qualified(a))||
    (a[sort]===null)-(b[sort]===null)||(ascending?a[sort]-b[sort]:b[sort]-a[sort])||b[g.key]-a[g.key])
  return `<section class="fr-panel"><div class="fr-row"><h3>Player leaders</h3>${button('leaders','Open full rankings '+icon('next'),'fr-link')}</div><div class="fr-row">
    ${option([[0,'Season '+s.year],[1,'Career']],'span',view.span,'Period')}
    ${option([[-1,'League'],...teams.map(t=>[t.index,t.state])],'filter',view.filter,'Club')}
    ${option(statGroups.map((g,i)=>[i,g.name]),'group',view.group,'Category')}
    ${option(labels.map((label,i)=>[i,label]),'sort',view.sort,'Sort by')}</div>
    <p>${view.filter===-1?'Top 50 across the league. Select a club to see its individual players. ':''}Includes simulated games and postseason results. ${view.group===0?'AVG, OBP and SLG are shown to three decimals.':view.group===1?'Pitching decisions go to the pitcher who recorded the most outs. IP counts full innings and remaining outs.':'TC combines putouts, assists and errors.'}</p>
    ${players.length?table(['#','Player',...labels],players.slice(0,50).map((p,i)=>`<tr class="${s.clubs[p.id]===s.club?'fr-me':''}"><td>${i+1}</td><td>${playerName(p.id)} <em>${teams[s.clubs[p.id]]?.id||'FA'} · ${role(s,p.id)}</em></td>${fields.map((key,j)=>`<td class="${j===view.sort?'fr-key':''}">${statCell(p[key],key)}</td>`).join('')}</tr>`).join('')):'<p>Play or simulate a game to start this leaderboard.</p>'}
  </section>`
}

function treasury(s,management){
  const space=s.budgets[s.club]-payroll(s),{replace,years}=management
  const old=s.players[s.club][replace],bid=management.mode===1
  const pool=(bid?s.draft:s.free).filter(id=>isPitcher(id)===(replace===9))
    .sort((a,b)=>overall(s,b)-overall(s,a))
  const yearLeft=id=>s.contracts[id][1]-(s.bracket.length===3?1:0)
  const status=yearLeft(old)<=0?'Contract expiring':yearLeft(old)+' yr remaining'
  const budget=space+s.contracts[old][0]
  const wage=id=>bid?1:offerCost(s,id,years)
  const allowed=id=>!s.injuries[id]&&wage(id)<=budget
  const draftAvailable=s.bracket.length===3&&!s.drafted
  const list=pool.slice().sort((a,b)=>Number(allowed(b))-Number(allowed(a)))
  return `<section class="fr-panel"><div class="fr-row"><h3>Front office</h3>
    <div class="fr-cash"><b>$${payroll(s)}M</b> payroll · $${s.budgets[s.club]}M cap · <b>$${space}M</b> available</div></div>
    <div class="fr-bar"><i style="width:${Math.min(100,100*payroll(s)/s.budgets[s.club])}%"></i></div>
    <p>One salary slot per starter. Reserves are covered by the club. Expiring players enter free agency in the offseason unless extended. The club fills vacant positions within budget.</p>
    ${table(['Role','Player','OVR','Salary','Years left','Health','Contract'],s.players[s.club].map((id,i)=>{
      const cost=offerCost(s,id,3)
      const recovery=s.injuries[id]
      return `<tr><td>${positionCodes[i]}</td><td>${playerName(id)}</td><td>${overall(s,id)}</td><td>$${s.contracts[id][0]}M</td><td>${yearLeft(id)||'Expiring'}</td>
      <td>${recovery?button('treat-'+id,recovery+' left · Rehab', 'fr-link',s.points<2,'Spend two points to cut one game of recovery'):'Ready'}</td>
      <td>${s.contracts[id][1]===1?button('extend-'+i,'Extend · $'+cost+'M','fr-link',!officeOpen(s)||!underCap(s,s.club,id,cost)):'Signed'}</td></tr>`
    }).join(''))}
    <p>Extensions run three seasons. Injured players sit out automatically while reserves cover. Two training points cut one recovery game. You have ${s.points} points.</p>
  </section>
  <section class="fr-panel"><div class="fr-row"><h3>${bid?'Rookie draft':'Free agency'}</h3>
    <div class="fr-buttons">${button('mode-0','Free agents',!bid?'selected':'')}${button('mode-1','Draft',bid?'selected':'')}</div></div>
    ${bid&&!draftAvailable?'':`<div class="fr-row fr-proposals">
      ${option(s.players[s.club].map((id,i)=>[i,positionCodes[i]+' · '+playerName(id)]),'replace',replace,'Player to release')}
      ${bid?'':option([[1,'1 season'],[2,'2 seasons'],[3,'3 seasons']],'years',years,'Contract')}
      <p>${status} · Up to $${budget}M</p></div>`}
    <p>${bid?(draftAvailable?'Pick '+(s.draftLog.length+1)+' of 50. Choose a rookie at $1M per year for three seasons. Starting the next season delegates your pick to the club.':s.drafted?'This year’s selections are complete.':'A new class arrives after the championship. Clubs pick once in reverse order of regular-season standings.'):officeOpen(s)?'Sign a free agent to replace the selected starter. A longer term lowers the annual salary.':'Free agency reopens after the championship.'}</p>
    ${(bid?draftAvailable:officeOpen(s))?table(['OVR','Player','CON','PWR','SPD','FLD','ARM','Salary','Action'],list.map(id=>`<tr><td>${overall(s,id)}</td><td>${playerName(id)}</td>${s.ratings[id].map(r=>'<td>'+r+'</td>').join('')}<td>$${wage(id)}M</td>
      <td>${button((bid?'draft-':'sign-')+id,bid?'Draft':s.injuries[id]?'Injured':wage(id)>budget?'Over cap':'Sign','fr-link',!allowed(id))}</td></tr>`).join('')||'<tr><td colspan="9">No players available at this position.</td></tr>'):''}
    ${bid&&s.draftLog.length?table(['Pick','Player','Club'],s.draftLog.map(([c,id],i)=>`<tr class="${c===s.club?'fr-me':''}"><td>${i+1}</td><td>${playerName(id)}</td><td>${teams[c].state}</td></tr>`).join('')):''}
  </section>`
}

const cup=`<svg class="fr-cup" aria-label="Championship trophy" role="img" viewBox="0 0 130 130">
  <defs><linearGradient id="fr-trophy"><stop stop-color="#db8121"/><stop offset=".27" stop-color="#fff3ba"/><stop offset=".52" stop-color="#f6c143"/><stop offset=".78" stop-color="#d27113"/><stop offset="1" stop-color="#ffdf70"/></linearGradient></defs>
  <g fill="none" stroke="url(#fr-trophy)" stroke-width="7"><path d="M33 22H10Q10 63 51 66M97 22H120Q120 63 79 66"/></g>
  <path fill="url(#fr-trophy)" d="M28 13H102Q102 70 71 76V91Q72 102 89 103V111H41V103Q58 102 59 91V76Q28 70 28 13"/>
  <path fill="#5c360c" d="M65 24L71 37L85 39L75 49L77 62L65 56L53 62L55 49L45 39L59 37Z"/>
  <rect x="32" y="110" width="66" height="11" rx="3" fill="#142943" stroke="#f4cf72" stroke-width="3"/></svg>`

function honors(s){
  const records={hr:'Home runs',h:'Hits',rbi:'Runs batted in',sb:'Steals',w:'Pitching wins',so:'Strikeouts',po:'Putouts',assists:'Assists'}
  const career=leaders(s,true)
  const titles=s.history.filter(h=>h[1]===s.club)
  const retired=s.retired||[]
  const roster=teamFor(s,s.club).roster
  return `<section class="fr-panel"><h3>${icon('trophy')} Championship rings · ${titles.length}</h3>
    <p>${titles.map(([year,,w,l])=>'Season '+year+' · '+w+'–'+l).join(' / ')||'Win the playoffs to earn your first ring.'}</p>
    <h3>Retired numbers</h3><p>${retired.map(n=>'#'+n).join(' · ')||'No retired numbers'}</p>
    <details><summary>Manage jersey numbers</summary><p>Retiring a number assigns the player a new one. This carries into future seasons.</p>
    ${retired.map(n=>button('reinstate-'+n,'Restore #'+n)).join('')}
    ${retired.length<20?roster.map(p=>button('retire-'+p.number,'Retire #'+p.number+' · '+p.name)).join(''):''}</details></section>
    <section class="fr-panel"><h3>Season awards</h3>${s.awards.length?table(['Season','MVP','Pitcher of the year','Top defender'],s.awards.map((ids,i)=>`<tr><td>${s.year-s.awards.length+i+(champion(s)===null?0:1)}</td>${ids.map(id=>'<td>'+playerName(id)+'</td>').join('')}</tr>`).reverse().join('')):'<p>The first awards are decided after the championship.</p>'}</section>
    <section class="fr-panel"><h3>Record book</h3><p>Season marks lock in after the championship. Career marks include the current season.</p>${table(['Category','Single season','Career'],Object.entries(records).map(([key,name])=>{
      const r=s.records[key],top=career.slice().sort((a,b)=>b[key]-a[key])[0]
      return `<tr><td>${name}</td><td>${r&&r[2]?playerName(r[0])+' · '+r[2]+' (S'+r[1]+')':'–'}</td><td>${top?.[key]?playerName(top.id)+' · '+top[key]:'–'}</td></tr>`
    }).join(''))}</section>`
}

function savesPanel(s,backup){
  return `<section class="fr-panel"><h3>Legacy saves</h3><p>Continue or export an older season here. Start new seasons in League Universe.</p>
  <div class="fr-slots">${[0,1,2].map(id=>{
    const game=read(id)
    if(!game)return ''
    return `<div class="fr-save ${id===currentSlot()?'current':''}"><small>Save ${id+1}</small>
      ${game?tag(game.club):'<h3>Empty</h3>'}<p>${game?'Season '+game.year+' · '+label(game):'Start with any of the 50 clubs.'}</p>
      ${button('slotpick-'+id,'Continue season')}</div>`
  }).join('')}</div></section>
  <section class="fr-panel"><h3>Backup and restore · Save ${currentSlot()+1}</h3>
  <p>Backups omit local player profiles, audio files and unfinished games. Including roster edits adds personal information you entered for any club. Keep the file private.</p>
  ${s?`<div class="fr-row fr-proposals"><label class="fr-check"><input type="checkbox" data-fr="profiles">Include edited player profiles</label>${button('export','Download backup')}</div>`:''}
  <div class="fr-row fr-proposals"><input type="file" accept=".json,application/json" aria-label="Franchise backup" data-fr="backup">${backup?button('restore','Restore save '+(currentSlot()+1),'primary'):''}</div>
  ${backup?`<p>${clubName(teams[backup.s.club])} · Season ${backup.s.year} · ${backup.count} player edits</p>
    ${backup.count?'<label class="fr-check"><input type="checkbox" data-fr="restoreProfiles">Merge the included edits into rosters across all saves and exhibition games</label>':''}`:''}
  </section>`
}

export function openFranchise(ui,{settings:defaults,onExit,onPlay}){
  const root=document.createElement('div')
  root.className='franchise'
  ui.replaceChildren(root)
  if(!read()){
    const first=[0,1,2].find(id=>read(id))
    if(first==null)return onExit()
    selectSlot(first)
  }
  let s=read(), selecting=!s, panel=0, notice='', confirm='', query=''
  const draft = {club:(defaults.user?defaults.home:defaults.away).index,innings:defaults.innings,level:defaults.level,time:defaults.time}
  const tabs=['Clubhouse','Schedule','Standings','Lineup','Trades','Playoffs','Front office','Stats','Trophy room']
  const view={span:0,group:0,filter:-1,sort:0},management={mode:0,replace:0,years:2}
  let saving=false,backup=null,merge=false,scoreDay
  let offer={other:((s?.club??0)+1)%teams.length,slot:0,end:0}
  function filter(){
    const search=root.querySelector('input')
    search.value=query
    let found=0
    root.querySelectorAll('.fr-list button').forEach((btn,i)=>{
      const t=teams[i]
      btn.hidden=![t.state,t.nickname,t.city,t.id].join(' ').toLowerCase().includes(query.trim().toLowerCase())
      if(!btn.hidden)found++
    })
    root.querySelector('.fr-empty').hidden=found>0
  }
  function hub(){
    const club=teams[s.club],rows=standings(s),place=rows.findIndex(r=>r.club===s.club)
    const completed=myGames(s).length
    const content=[
      ()=>dashboard(s,rows),
      ()=>townPanel(s,scoreDay)+`<section class="fr-panel"><h3>Season ${s.year} schedule</h3>${slate(s).map((g,i)=>`<div class="${i===completed?'fr-me':''}">${gameRow(g,s.club,i)}</div>`).join('')}</section>`,
      ()=>`<section class="fr-panel"><h3>Regular season</h3><p>The top eight advance. Ties are broken by run differential, then runs scored, then alphabetical state order.</p>${leagueTable(s,rows)}</section>`,
      ()=>lineup(s),()=>market(s,offer),()=>postseason(s,rows),
      ()=>treasury(s,management),()=>numbers(s,view),()=>honors(s)
    ]
    return `<div class="fr-lead"><div class="fr-ident">${logo(club)}<div><small>Franchise · Season ${s.year} · ${label(s)}</small>
      <h2>${clubName(club)}</h2></div></div><div class="fr-summary"><div><small>Record</small><strong>${record(rows[place])}</strong></div>
      <div><small>Rank</small><strong>#${place+1}</strong></div></div></div>
      <nav aria-label="Franchise">${tabs.map((tab,i)=>button('tab-'+i,tab,i===panel?'selected':'')).join('')}</nav>
      <div class="fr-alert" role="status" ${notice?'':'hidden'}>${notice}</div>
      ${content[panel]()}
      <footer><em>${temporary()?'Storage unavailable · Session only':'Saved on this browser'}</em></footer>`
  }
  function draw(reset=false){
    const listTop=root.querySelector('.fr-list')?.scrollTop||0
    const scrollTop=root.querySelector('.fr-scroll')?.scrollLeft||0
    root.style.setProperty('--team',teams[selecting?draft.club:s.club].primary)
    root.innerHTML=`<div class="fr-shell"><div class="fr-nav">${brand}<div class="fr-buttons">${button('saves',saving?'Back':'Saves · '+(currentSlot()+1))}${button('exit',icon('prev')+' Main menu')}</div></div>
      ${temporary()?'<p>Storage unavailable. Progress will be lost on refresh.</p>':''}
      ${saving?'<div role="status" class="fr-notice"></div>'+savesPanel(s,backup):selecting?selectClub(draft,s):hub()}</div>`
    if(saving)root.querySelector('.fr-notice').textContent=notice
    if(reset)root.scrollTop=0
    if(selecting&&!saving){
      filter()
      root.querySelector('.fr-list').scrollTop=listTop
    }else if(root.querySelector('.fr-scroll'))root.querySelector('.fr-scroll').scrollLeft=scrollTop
    if(confirm){
      const dialog=document.createElement('dialog')
      dialog.className='fr-confirm'
      const [title,text,yes]={
        begin:['Replace franchise?','Your franchise and title history in this slot will be replaced.','Replace'],
        fast:['Sim to playoffs?','All remaining regular-season games will be simulated. These scores are final.','Simulate'],
        restore:['Restore backup?','This replaces save '+(currentSlot()+1)+'. '+(merge?'Included roster edits also update other saves.':''),'Restore'],
        next:['Advance to opening day?','Unextended contracts expire and the club will fill vacant positions. Any unmade draft pick will be automatic.','Advance']
      }[confirm]
      dialog.innerHTML=`<div class="sheet"><h2>${title}</h2><p>${text}</p>
        <div class="actions">${button('no','Cancel')}${button('yes',yes,'primary')}</div></div>`
      dialog.oncancel=()=>{confirm=''}
      root.append(dialog)
      dialog.showModal()
    }
  }
  root.oninput=e=>{if(e.target.type==='search'){query=e.target.value;filter()}}
  root.onchange=async e=>{
    e.stopPropagation()
    if(e.target.dataset.fr==='backup'){
      const file=e.target.files[0]
      if(!file)return
      try{
        if(file.size>5000000)throw Error()
        const data=prepareBackup(await file.text())
        if(!root.contains(e.target))return
        backup=data;notice='Review the selected backup below.'
      }catch{backup=null;notice='Choose a valid State League backup under 5 MB.'}
      return draw()
    }
    if(!e.target.matches('select[data-fr]'))return
    const key=e.target.dataset.fr,val=+e.target.value
    if(key==='scoreDay'){
      scoreDay=val
      root.querySelector('.fr-town').outerHTML=townPanel(s,scoreDay)
      root.querySelector('[data-fr=scoreDay]').focus({preventScroll:true})
      return
    }
    if(Object.hasOwn(view,key)){
      view[key]=val
      if(key==='group')view.sort=0
    }else if(Object.hasOwn(management,key))management[key]=val
    else if(['slot','other','end'].includes(key)){
      offer[key]=val
      if(offer.slot===9)offer.end=9
      else if(offer.end===9)offer.end=0
    }else if(selecting)draft[key]=val
    else{s[key]=val;save(s)}
    notice=''
    draw()
  }
  root.onclick=e=>{
    e.stopPropagation()
    const action=e.target.closest('button[data-fr]')?.dataset.fr
    if(!action)return
    let [cmd,x,y]=action.split('-')
    const i=+x,j=+y
    notice=''
    if(cmd==='exit')return onExit()
    if(cmd==='leaders'){
      const scroll=root.scrollTop
      return openLeaders(ui,{slot:currentSlot(),onExit:()=>{
        ui.replaceChildren(root)
        root.scrollTop=scroll
        root.querySelector('[data-fr="leaders"]')?.focus({preventScroll:true})
      }})
    }
    if(cmd==='saves'){saving=!saving;backup=null;return draw(true)}
    if(cmd==='slotpick'){
      if(!read(i))return
      selectSlot(i);s=read();selecting=!s;panel=0;saving=false;query='';backup=null
      offer={other:((s?.club??0)+1)%teams.length,slot:0,end:0}
      return draw(true)
    }
    if(cmd==='export'){
      try{downloadBackup(s,root.querySelector('[data-fr="profiles"]').checked);notice='Backup prepared.'}
      catch{notice='Unable to create the backup.'}
      return draw()
    }
    if(cmd==='no'){confirm='';return draw()}
    if(cmd==='yes'){cmd=confirm;confirm=''}
    else if(cmd==='fast'||cmd==='restore'||cmd==='next'||cmd==='begin'&&s){
      merge=!!root.querySelector('[data-fr="restoreProfiles"]')?.checked
      confirm=cmd
      return draw()
    }
    if(cmd==='restore'&&backup){
      try{
        s=restoreBackup(backup,merge)
        offer={other:(s.club+1)%teams.length,slot:0,end:0}
        panel=0;selecting=false;saving=false;backup=null;notice='Backup restored.'
      }catch{notice='Could not merge those profiles. Check for duplicate numbers or restore the franchise alone.'}
      return draw(true)
    }
    if(cmd==='new'||cmd==='cancel'){
      query='';selecting=cmd==='new'
      return draw(true)
    }
    if(cmd==='pick'){draft.club=i;return draw()}
    if(cmd==='begin'){
      s=newSeason(draft.club,draft)
      offer={other:(s.club+1)%teams.length,slot:0,end:0}
      panel=0;selecting=false
    }
    if(cmd==='tab'){panel=i;scoreDay=undefined;if(i===6)management.mode=0;return draw(true)}
    if(cmd==='mode'){management.mode=i;panel=6;return draw()}
    if(cmd==='sign'&&sign(s,management.replace,i,management.years))notice=playerName(i)+' signed.'
    if(cmd==='draft'&&draftPlayer(s,management.replace,i,standings(s)))notice='Draft complete · '+playerName(i)+' joins your club.'
    if(cmd==='extend'&&extend(s,i,3))notice='Contract extended.'
    if(cmd==='treat'&&treat(s,i))notice=playerName(i)+(s.injuries[i]?' · Recovery shortened':' · Cleared to play')
    if(cmd==='retire'&&teamFor(s,s.club).roster.some(p=>p.number===i)){
      s.retired??=[]
      if(s.retired.length<20)s.retired.push(i)
      notice='Number '+i+' retired'
    }
    if(cmd==='reinstate')s.retired=s.retired.filter(n=>n!==i)
    if(cmd==='play'){
      const m=nextMatch(s)
      if(m)return onPlay({...m,franchiseSlot:currentSlot()})
    }
    if(cmd==='sim'){
      const prev=myGames(s).length
      advance(s)
      const log=myGames(s)
      if(log.length>prev){
        const g=log.at(-1)
        notice='Final · '+teams[g[0]].id+' '+g[2]+' – '+teams[g[1]].id+' '+g[3]+' · +1 training point'
      }else notice='Round complete'
      if(champion(s)!==null)panel=0
    }
    if(cmd==='fast'){
      while(s.days.length<rounds)advance(s)
      notice=nextMatch(s)?'Playoffs clinched!':'Your regular season is complete.'
    }
    if(cmd==='next'&&nextSeason(s)){panel=0;notice='Training camp · Ratings updated · +6 training points'}
    if(cmd==='train'&&train(s,i,j))notice=teamFor(s,s.club).roster[i].name+' · '+traits[j]+' +1'
    if(cmd==='up'||cmd==='down')moveBatter(s,i,cmd==='up'?-1:1)
    if(cmd==='trade'&&trade(s,offer.slot,offer.other,offer.end))notice='Trade completed · '+playerName(s.players[s.club][offer.slot])+' joins the team'
    save(s)
    draw(['begin','fast','next','sim'].includes(cmd))
  }
  draw()
}

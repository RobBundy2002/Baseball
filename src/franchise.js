import './franchise.css'
import {teams,positionCodes} from './data/teams.js'
import {brand,icon,logo} from './art.js'
import {
  newSeason, parseSeason, teamFor, schedule, nextMatch, standings, myGames,
  champion, fixtures, rounds, stages, advance, moveBatter, train, traits, playerName,
  overall, trade, canTrade, tradeAllowed, nextSeason
} from './franchise-engine.js'

const key='slb:franchise:v1'
let active=null,temporary=false
function read(){
  if(temporary)return active
  try{active=parseSeason(localStorage.getItem(key))}
  catch{temporary=true}
  return active
}
function save(s){
  active=s
  try{localStorage.setItem(key,JSON.stringify(s));temporary=false}
  catch{temporary=true}
}

export function completeFranchiseGame(game){
  const s=read()
  if(!game.opts.franchise || !s || game.phase!=='final')return ''
  if(!advance(s,{fixtureId:game.opts.fixtureId,runs:game.runs,stats:game.stats}))return 'Schedule already advanced'
  save(s)
  if(temporary)return 'Session only · Storage unavailable'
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
function dashboard(s,rows){
  const m=nextMatch(s), champ=champion(s), games=slate(s)
  const start=Math.max(0,Math.min(games.length-4,myGames(s).length-2))
  const body=m ? `<small>${m.user?'Home game':'Road game'} · ${label(s)} · ${s.innings} ${s.innings===1?'inning':'innings'}</small>
    <div class="fr-match">${crest(m.away)}<i>AT</i>${crest(m.home)}</div>
    <p>${icon('pin')} ${m.home.stadium} · ${m.home.city}, ${m.home.state}</p>
    ${settings(s)}
    <div class="fr-buttons">${button('play','Play game '+icon('play'),'primary')}${button('sim','Sim game')}${s.days.length<rounds-1?button('fast','Sim to playoffs'):''}</div>`
    : champ!==null ? `<small>Season ${s.year} · League champions</small>${crest(teams[champ])}
       <h3>${champ===s.club?'You won the title!':'Season complete'}</h3>
       <p>Keep your roster for next year. Player ratings may change by up to two points. You’ll receive six training points.</p>
       <div class="fr-buttons">${button('next','Start season '+(s.year+1),'primary')}${button('tab-3','Train players')}</div>`
    : `<small>Postseason · ${label(s)}</small><h2>Title race</h2><p>Your club is out of contention. Follow the other teams through the playoffs.</p>
       <div class="fr-buttons">${button('tab-5','View bracket')}${button('sim','Sim round','primary')}</div>`
  return `<div class="fr-grid"><section class="fr-panel fr-bill">${body}</section>
    <aside class="fr-panel"><div class="fr-row"><h3>League leaders</h3>${button('tab-2','All 50 '+icon('next'),'fr-link')}</div>
      ${leagueTable(s,rows,true)}
      <div class="fr-row"><p>Training points <b>${s.points}</b></p>${button('tab-3','Lineup '+icon('next'),'fr-link')}</div>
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
      <td>${p.name} <em>${positionCodes[i]} · #${p.number}</em></td><td><b>${overall(s,s.players[s.club][i])}</b></td>
      ${traits.map((k,j)=>'<td>'+button('train-'+i+'-'+j,p[k]+' <span>+</span>','fr-train',!s.points||p[k]===99,'Improve '+p.name+' '+k+', currently '+p[k])+'</td>').join('')}
    </tr>`).join(''))}</section>
    <section class="fr-panel"><h3>Season batting</h3>
    <p>Current starters · Games played on the field, including playoffs. Simulated games count toward the standings only.</p>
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
  const msg=!canTrade(s)?s.trades.length>=3?'Trade limit reached':'Trades reopen in the offseason':fair?'Offer accepted by '+teams[other].state:'Offer declined · Their rating can exceed yours by up to two points'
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

export function openFranchise(ui,{settings:defaults,onExit,onPlay}){
  const root=document.createElement('div')
  root.className='franchise'
  ui.replaceChildren(root)
  let s=read(), selecting=!s, panel=0, notice='', confirm='', query=''
  const draft = {club:(defaults.user?defaults.home:defaults.away).index,innings:defaults.innings,level:defaults.level,time:defaults.time}
  const tabs=['Clubhouse','Schedule','Standings','Lineup','Trades','Playoffs']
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
      ()=>`<section class="fr-panel"><h3>Season ${s.year} schedule</h3>${slate(s).map((g,i)=>`<div class="${i===completed?'fr-me':''}">${gameRow(g,s.club,i)}</div>`).join('')}</section>`,
      ()=>`<section class="fr-panel"><h3>Regular season</h3><p>The top eight advance. Ties are broken by run differential, then runs scored, then alphabetical state order.</p>${leagueTable(s,rows)}</section>`,
      ()=>lineup(s),()=>market(s,offer),()=>postseason(s,rows)
    ]
    return `<div class="fr-lead"><div class="fr-ident">${logo(club)}<div><small>Franchise · Season ${s.year} · ${label(s)}</small>
      <h2>${clubName(club)}</h2></div></div><div class="fr-summary"><div><small>Record</small><strong>${record(rows[place])}</strong></div>
      <div><small>Rank</small><strong>#${place+1}</strong></div></div></div>
      <nav aria-label="Franchise">${tabs.map((tab,i)=>button('tab-'+i,tab,i===panel?'selected':'')).join('')}</nav>
      <div class="fr-alert" role="status" ${notice?'':'hidden'}>${notice}</div>
      ${content[panel]()}
      <footer>${button('new','New franchise','fr-link')}<em>${temporary?'Storage unavailable · Session only':'Saved on this browser'}</em></footer>`
  }
  function draw(reset=false){
    const listTop=root.querySelector('.fr-list')?.scrollTop||0
    const scrollTop=root.querySelector('.fr-scroll')?.scrollLeft||0
    root.style.setProperty('--team',teams[selecting?draft.club:s.club].primary)
    root.innerHTML=`<div class="fr-shell"><div class="fr-nav">${brand}${button('exit',icon('prev')+' Exhibition')}</div>
      ${temporary?'<p>Storage unavailable. Progress will be lost on refresh.</p>':''}
      ${selecting?selectClub(draft,s):hub()}</div>`
    if(reset)root.scrollTop=0
    if(selecting){
      filter()
      root.querySelector('.fr-list').scrollTop=listTop
    }else if(root.querySelector('.fr-scroll'))root.querySelector('.fr-scroll').scrollLeft=scrollTop
    if(confirm){
      const dialog=document.createElement('dialog')
      dialog.className='fr-confirm'
      dialog.innerHTML=`<div class="sheet"><h2>${confirm==='begin'?'Replace franchise?':'Sim to playoffs?'}</h2>
        <p>${confirm==='begin'?'Your existing franchise and title history will be replaced.':'All remaining regular-season games will be simulated. These scores are final.'}</p>
        <div class="actions">${button('no','Cancel')}${button('yes',confirm==='begin'?'Replace':'Simulate','primary')}</div></div>`
      dialog.oncancel=()=>{confirm=''}
      root.append(dialog)
      dialog.showModal()
    }
  }
  root.oninput=e=>{if(e.target.tagName==='INPUT'){query=e.target.value;filter()}}
  root.onchange=e=>{
    e.stopPropagation()
    if(!e.target.matches('select[data-fr]'))return
    const key=e.target.dataset.fr,val=+e.target.value
    if(['slot','other','end'].includes(key)){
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
    if(cmd==='no'){confirm='';return draw()}
    if(cmd==='yes'){cmd=confirm;confirm=''}
    else if(cmd==='fast'||cmd==='begin'&&s){
      confirm=cmd
      return draw()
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
    if(cmd==='tab'){panel=i;return draw(true)}
    if(cmd==='play'){
      const m=nextMatch(s)
      if(m)return onPlay(m)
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

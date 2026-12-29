import './league-leaders.css'
import {teams,positionCodes} from './data/teams.js'
import {brand,icon,logo} from './art.js'
import {rosterFor} from './rosters.js'
import {read,currentSlot} from './franchise-saves.js'
import {athlete,overall,role,traits} from './franchise-office.js'
import {innings,rates,unpack} from './franchise-stats.js'

const sc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const positions={C:'Catcher','1B':'First base','2B':'Second base','3B':'Third base',SS:'Shortstop',LF:'Left field',CF:'Center field',RF:'Right field',DH:'Designated hitter',SP:'Starting pitcher',BN:'Bench',RP:'Relief pitcher',BAT:'Unsigned batter'}
const names={
  ovr:'Overall',contact:'Contact',power:'Power',speed:'Speed',field:'Fielding',arm:'Arm',
  avg:'Batting average',obp:'On-base percentage',slg:'Slugging',ops:'On-base plus slugging',pa:'Plate appearances',ab:'At bats',h:'Hits',doubles:'Doubles',triples:'Triples',hr:'Home runs',r:'Runs',rbi:'Runs batted in',bb:'Walks',hbp:'Hit by pitch',hb:'Hit batters',k:'Strikeouts',sb:'Stolen bases',cs:'Caught stealing',sf:'Sacrifice flies',tb:'Total bases',xbh:'Extra-base hits',iso:'Isolated power',bbPct:'Walk rate',kPct:'Strikeout rate',babip:'Average on balls in play',
  era:'Earned run average',whip:'Walks and hits per inning',w:'Wins',l:'Losses',sv:'Saves',outs:'Innings pitched',so:'Strikeouts',ha:'Hits allowed',ra:'Runs allowed',er:'Earned runs',bba:'Walks allowed',hra:'Home runs allowed',wp:'Wild pitches',pitches:'Pitches thrown',k9:'Strikeouts per nine',bb9:'Walks per nine',kbb:'Strikeouts per walk',
  fld:'Fielding percentage',po:'Putouts',assists:'Assists',errors:'Errors',dp:'Double plays',pb:'Passed balls',chances:'Total chances'
}
const abbr={contact:'CON',power:'PWR',speed:'SPD',field:'FLD',doubles:'2B',triples:'3B',outs:'IP',ha:'H',ra:'R',bba:'BB',hra:'HR',pitches:'P',k9:'K/9',bb9:'BB/9',kbb:'K/BB',bbPct:'BB%',kPct:'K%',assists:'A',errors:'E',chances:'TC',fld:'FLD%'}
const groups=[
  ['Ratings','ovr contact power speed field arm'],
  ['Batting','hr avg ops h rbi r sb pa ab doubles triples xbh tb bb hbp k cs sf obp slg iso bbPct kPct babip'],
  ['Pitching','so era whip w l sv outs k9 bb9 kbb ha ra er bba hb hra wp pitches'],
  ['Fielding','po assists fld errors dp chances pb']
].map(([name,fields])=>({name,fields:fields.split(' ')}))
const low=new Set('k cs kPct era whip l bb9 ha ra er bba hra wp errors pb'.split(' '))
const perThousand=new Set('avg obp slg ops iso babip fld'.split(' '))
const ratio=new Set(['era','whip','k9','bb9','kbb'])
const fmt=(value,key)=>value==null?'–':perThousand.has(key)?value.toFixed(3).replace(/^0/,''):
  ratio.has(key)?value.toFixed(2):key.endsWith('Pct')?value.toFixed(1)+'%':key==='outs'?innings(value):String(value)
const clubName=i=>i===-2?'Draft class':i===-1?'Free agents':teams[i].state+' '+teams[i].nickname
const num=(x,y)=>y>0?x/y:null
const size=25
const cmpName=(a,b)=>a.person.name.localeCompare(b.person.name)||a.id-b.id
const badge=p=>teams[p.club]?logo(teams[p.club]):'<b class="ll-badge">'+(p.club===-2?'D':'FA')+'</b>'
const options=(menu,v)=>menu.map(([k,label])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${sc(label)}</option>`).join('')
const searchKey=name=>name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
const keyFor=(club,slot)=>slot<10?club*10+slot:500+club*6+slot-10

function stats(line){
  const r=rates(unpack(line))
  return {...r,tb:r.h+r.doubles+2*r.triples+3*r.hr,xbh:r.doubles+r.triples+r.hr,
    iso:num(r.doubles+2*r.triples+3*r.hr,r.ab),bbPct:num(100*r.bb,r.pa),kPct:num(100*r.k,r.pa),
    babip:num(r.h-r.hr,r.ab-r.k-r.hr+r.sf),k9:num(r.so*27,r.outs),bb9:num(r.bba*27,r.outs),kbb:num(r.so,r.bba)}
}

function players(s,career){
  const rows=[],ratings=[]
  function add(id,person,club,pos,skills){
    ratings[id]=skills
    const values=Object.fromEntries(traits.map((trait,i)=>[trait,skills[i]]))
    rows.push({id,person,club,pos,...values,ovr:overall({ratings},id),
      search:searchKey(person.name+' '+clubName(club)+' '+(teams[club]?.id||'')+' #'+person.number),
      ...stats((career?s?.career:s?.box)?.[id])})
  }
  if(!s){
    for(const t of teams)rosterFor(t).forEach((p,i)=>add(keyFor(t.index,i),p,t.index,positionCodes[i],traits.map(key=>p[key])))
  }else{
    const free=new Set(s.free),draft=new Set(s.draft)
    s.ratings.forEach((r,id)=>add(id,athlete(id),draft.has(id)?-2:free.has(id)?-1:s.clubs[id],role(s,id),r))
  }
  return rows
}
function profile(p,s,career){
  const skills=groups[0].fields.map(k=>`<div><span>${names[k]}</span><b>${p[k]}</b><i style="--value:${p[k]}%"></i></div>`).join('')
  const lines=groups.slice(1).map(({name,fields})=>`<h3>${name}</h3><dl>${fields.map(k=>`<div><dt>${names[k]}</dt><dd>${fmt(p[k],k)}</dd></div>`).join('')}</dl>`).join('')
  return `<section style="--ink:${teams[p.club]?.primary||'var(--lime)'}">
    <div class="ll-profile">${badge(p)}<div><small>${positions[p.pos]} · #${p.person.number}</small><h2>${sc(p.person.name)}</h2><p>${sc(clubName(p.club))}</p></div>
      <button type="button" data-ll="close" aria-label="Close player card" autofocus>${icon('close')}</button></div>
    <div class="ll-grades">${skills}</div>
    <p>${p.pos==='SP'||p.pos==='RP'?'Overall weighs arm 85% and fielding 15%.':'Overall weighs contact and power 30% each, speed 18%, fielding 14% and arm 8%.'}</p>
    ${s?`<div class="ll-season">${career?'Career':'Season '+s.year} · ${p.g} games recorded</div>${p.g||p.pa||p.outs||p.chances?lines:'<p>This player has no recorded results for the selected period.</p>'}`:''}</section>`
}

export function openLeaders(ui,{onExit,slot}){
  const root=document.createElement('div')
  root.className='league-leaders'
  ui.replaceChildren(root)
  const saves=[0,1,2].map(i=>read(i))
  let source=saves[slot]?slot:-1,career=false,group=0,metric='ovr',club='all',pos='all',query='',page=0
  let rows=players(saves[source],career)
  const $=q=>root.querySelector(q)
  root.innerHTML=`<div class="ll-wrap">
    <div class="ll-top">${brand}<button type="button" data-ll="exit">${icon('prev')} ${slot===undefined?'Back':'Legacy save'}</button></div>
    <div class="ll-title"><h1 tabindex="-1">League leaders</h1><div class="ll-sources">
      <label>Roster<select name="source">${options([[-1,'Exhibition · 50 clubs'],...saves.flatMap((s,i)=>s?[[i,'Save '+(i+1)+' · '+teams[s.club].id+' · Season '+s.year]]:[])],source)}</select></label>
      <label class="ll-period" hidden>Period<select name="period"><option value="0">Season</option><option value="1">Career</option></select></label></div>
    </div>
    <nav aria-label="Leaderboard category">${groups.map(({name},i)=>i&&!saves.some(Boolean)?'':`<button type="button" data-ll="group-${i}">${name}</button>`).join('')}</nav>
    <div class="ll-filters">
      <label>Find a player<input type="search" placeholder="Name, state or #"></label>
      <label>Club<select name="club"></select></label>
      <label>Position<select name="position"></select></label>
      <label>Rank by<select name="metric"></select></label>
      <button type="button" data-ll="clear">Clear</button>
    </div>
    <div class="ll-note"></div>
    <div class="ll-status" role="status"></div>
    <div class="ll-results"></div>
    <div class="ll-pages"><button type="button" data-ll="prev">${icon('prev')} Previous</button><span></span>
      <button type="button" data-ll="next">Next ${icon('next')}</button></div>
    <dialog aria-label="Player card" class="ll-dialog"></dialog>
  </div>`
  const dialog=$('dialog')
  function sync(){
    const s=saves[source]
    if(+(club)<0&&!s)club='all'
    if(!s&&pos==='BAT')pos='all'
    $('[name=source]').value=source
    $('.ll-period').hidden=!group||!s
    $('[name=period]').value=Number(career)
    for(const [i,b] of root.querySelectorAll('nav button').entries())b.setAttribute('aria-pressed',String(i===group))
    $('[name=club]').innerHTML=options([['all','All clubs'],...teams.map(t=>[t.index,t.state]),...(s?[[-1,'Free agents'],[-2,'Draft class']]:[])],club)
    $('[name=position]').innerHTML=options([['all','All positions'],...Object.entries(positions).filter(([k])=>s||k!=='BAT')],pos)
    $('[name=metric]').innerHTML=options(groups[group].fields.map(k=>[k,names[k]]),metric)
    $('.ll-note').textContent=!group?'Overall ratings use different weights for pitchers and hitters. Select a player for a breakdown.':
      s?'Played and simulated games, including playoffs. '+(low.has(metric)?'Lowest':'Highest')+' '+names[metric].toLowerCase()+' first.':''
    draw()
  }
  function draw(){
    const s=saves[source],key=searchKey(query)
    const ranked=rows.filter(p=>(club==='all'||+club===p.club)&&(pos==='all'||pos===p.pos)&&
      (!key||p.search.includes(key))&&(!group||[0,p.pa,p.pitches||p.outs,p.chances][group])&&p[metric]!=null)
    ranked.sort((a,b)=>(low.has(metric)?1:-1)*(a[metric]-b[metric])||b.ovr-a.ovr||cmpName(a,b))
    const total=ranked.length
    const pages=Math.ceil(total/size)
    page=Math.min(page,Math.max(0,pages-1))
    let rank=1
    ranked.forEach((p,i)=>{
      const score=fmt(p[metric],metric)
      if(i&&score!==ranked[i-1].score)rank=i+1
      p.score=score;p.rank=rank
    })
    const tied=ranked.filter(p=>p.rank===1).length
    $('.ll-status').textContent=total?`${total} player${total===1?'':'s'} · ${names[metric]}${tied>1?' · '+tied+' tied for first':''}`:''
    $('.ll-pages').hidden=pages<=1
    $('.ll-pages span').textContent='Page '+(page+1)+' of '+pages
    $('[data-ll=prev]').disabled=!page
    $('[data-ll=next]').disabled=page+1>=pages
    if(!total){
      $('.ll-results').innerHTML=`<div class="ll-empty"><h2>${group&&!s?'Season statistics':'No results'}</h2><p>${group&&!s?'Open League Universe for current season and career statistics.':group?'Try another metric or filter. Only players with recorded opportunities appear in these rankings.':'Try another name, position or club.'}</p></div>`
      return
    }
    const cards=page===0?ranked.slice(0,3).map(p=>`<button type="button" data-ll="player-${p.id}" class="ll-card" style="--ink:${teams[p.club]?.primary||'var(--lime)'}">
      ${badge(p)}<span><small>#${p.rank} · ${p.pos} · ${teams[p.club]?.id||clubName(p.club)}</small><strong>${sc(p.person.name)}</strong></span>
      <span><b>${p.score}</b><small>${abbr[metric]||metric.toUpperCase()}</small></span></button>`).join(''):''
    const fields=[metric,...groups[group].fields.filter(k=>k!==metric)].slice(0,group?8:6)
    const header=fields.map(k=>`<th scope="col" ${k===metric?'aria-sort="'+(low.has(k)?'ascending':'descending')+'"':''}>
      <button type="button" data-ll="sort-${k}" aria-label="Rank by ${names[k]}" title="${names[k]}">${abbr[k]||k.toUpperCase()}${k===metric?(low.has(k)?' ↑':' ↓'):''}</button></th>`).join('')
    const visible=ranked.slice(page*size,(page+1)*size)
    $('.ll-results').innerHTML=`${cards?'<div class="ll-podium">'+cards+'</div>':''}
      <div class="ll-table" role="region" aria-label="Player rankings" tabindex="0"><table aria-label="${groups[group].name} leaders by ${names[metric]}">
      <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Club</th><th scope="col">Pos</th>${header}</tr></thead>
      <tbody>${visible.map(p=>`<tr><td>${p.rank}</td><th scope="row"><button type="button" data-ll="player-${p.id}">${sc(p.person.name)}<em>#${p.person.number}</em></button></th>
        <td><span title="${sc(clubName(p.club))}">${badge(p)} ${teams[p.club]?.id||''}</span></td><td title="${positions[p.pos]}">${p.pos}</td>
        ${fields.map(k=>`<td>${fmt(p[k],k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }
  root.oninput=e=>{
    if(e.target.type!=='search')return
    query=e.target.value;page=0;draw()
  }
  root.onchange=e=>{
    e.stopPropagation()
    const {name,value}=e.target
    if(name==='club')club=value
    if(name==='position')pos=value
    if(name==='metric')metric=value
    if(name==='source'){
      source=+value
      if(source<0){group=0;metric='ovr'}
    }
    if(name==='period')career=value==='1'
    if(name==='source'||name==='period')rows=players(saves[source],career)
    page=0;sync()
  }
  root.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape'&&!dialog.open&&e.target.type!=='search')onExit()
  }
  root.onclick=e=>{
    e.stopPropagation()
    if(e.target===dialog)return dialog.close()
    const action=e.target.closest('button')?.dataset.ll
    if(!action)return
    const [cmd,arg]=action.split('-')
    if(cmd==='exit')return onExit()
    if(cmd==='close')return dialog.close()
    if(cmd==='player'){
      dialog.innerHTML=profile(rows.find(p=>p.id===+arg),saves[source],career)
      dialog.showModal();dialog.scrollTop=0
      return
    }
    if(cmd==='next'||cmd==='prev'){
      page+=cmd==='next'?1:-1;draw()
      $('.ll-table')?.focus()
      return
    }
    if(cmd==='group'){
      group=+arg;metric=groups[group].fields[0]
      if(group&&source<0){
        source=saves[currentSlot()]?currentSlot():saves.findIndex(Boolean)
        if(source>=0)rows=players(saves[source],career)
      }
    }
    if(cmd==='clear'){club=pos='all';query='';$('input').value=''}
    if(cmd==='sort')metric=arg
    page=0;sync()
    if(cmd==='sort')$('[data-ll="sort-'+arg+'"]')?.focus()
  }
  sync()
  $('h1').focus()
}

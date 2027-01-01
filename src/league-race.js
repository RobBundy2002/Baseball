import {teams} from './data/teams.js'
import {groups,conferences} from './universe-data.js'

// Work only from the innings already shown. Ties leave the pregame record intact.
export function standingsAt(race,games){
  const table=race.rows.map(([w,rf,ra])=>({w,rf,ra}))
  for(const {a,b,score:[x,y]} of games){
    if(x===y)continue
    table[x>y?a:b].w++
    table[a].rf+=x;table[a].ra+=y;table[b].rf+=y;table[b].ra+=x
  }
  const rank=ids=>[...ids].sort((a,b)=>{
    const x=table[a],y=table[b]
    return y.w-x.w||(y.rf-y.ra)-(x.rf-x.ra)||y.rf-x.rf||race.forecast.indexOf(a)-race.forecast.indexOf(b)
  })
  const fields=[0,1].map(side=>{
    const clubs=groups.slice(side*5,side*5+5)
    const leaders=rank(clubs.map(group=>rank(group)[0]))
    return leaders.concat(rank(clubs.flat().filter(i=>!leaders.includes(i))))
  })
  return {fields,table}
}

export function racePacket(s){
  if(s.day<80||s.day>=100)return
  return {day:s.day,rows:s.table[0].map(r=>[r.w,r.rf,r.ra]),forecast:s.forecast}
}

export function scoreAt(game,half){
  const score=game.innings.map((line,i)=>line.slice(0,Math.floor((half+1-i)/2)).reduce((a,b)=>a+b,0))
  const final=half>=game.innings[0].length+game.innings[1].length
  return {a:game.a,b:game.b,score,final}
}

export function projection(g,slate){
  const race=g.opts.race
  if(!race)return
  const a=g.teams[0].index,b=g.teams[1].index
  const live=standingsAt(race,[...slate,{a,b,score:g.runs}])
  const before=standingsAt(race,[]).fields.flatMap(f=>f.slice(0,8))
  const field=live.fields.flatMap(f=>f.slice(0,8))
  const moved=field.filter(i=>!before.includes(i))
  const lost=before.filter(i=>!field.includes(i))
  const focus=[a,b][g.opts.user]??a
  const seeds=live.fields.find(f=>f.includes(focus))
  const slot=seeds.indexOf(focus)
  const status=slot<5?'Division lead':slot<8?'Wild card '+(slot-4):'Outside by '+(live.table[seeds[7]].w-live.table[focus].w)+' W'
  return {changes:[...moved,...lost],text:moved.length?
    moved.map(i=>teams[i].id).join(', ')+' in · '+lost.map(i=>teams[i].id).join(', ')+' out':
    teams[focus].id+' · '+(slot===8&&live.table[seeds[7]].w===live.table[focus].w?'Out on tiebreak':status)}
}

// Rewind the last day of the regular season from the official box scores.
// The postseason never alters the regular-season standings.
export function raceReplay(s){
  const games=s.boxes[99]
  if(!games?.length)return
  const rows=s.table[0].map(r=>[r.w,r.rf,r.ra])
  for(const {a,b,runs:[x,y]} of games){
    rows[x>y?a:b][0]--;rows[a][1]-=x;rows[a][2]-=y;rows[b][1]-=y;rows[b][2]-=x
  }
  return {race:{rows,forecast:s.forecast,day:99},games}
}
export function finalDay(s,watch){
  const source=raceReplay(s)
  if(!source)return
  const {race,games}=source,was=standingsAt(race,[]).fields
  const end=Math.max(...games.map(g=>g.innings[0].length+g.innings[1].length))
  const modal=document.createElement('dialog')
  modal.className='slb-theater race-day'
  modal.setAttribute('aria-label','Final day broadcast')
  modal.innerHTML='<header><strong>SLN &nbsp; / &nbsp; FINAL DAY &nbsp; · &nbsp; '+s.year+'</strong><button>Close</button></header><main></main><footer><button>Pause</button><input type="range" aria-label="Half inning" min="0" max="'+end+'"><strong></strong><button>Final</button></footer>'
  document.body.append(modal)
  const body=modal.querySelector('main'),[close,toggle,finish]=modal.querySelectorAll('button')
  const bar=modal.querySelector('input'),label=modal.querySelector('footer strong')
  let clock=0,timer
  const pause=()=>{clearInterval(timer);timer=null;toggle.textContent=clock===end?'Restart':'Resume'}
  const draw=()=>{
    const live=games.map(game=>scoreAt(game,clock))
    const {fields,table}=standingsAt(race,live)
    const seeds=fields.flatMap(f=>f.slice(0,8))
    const prior=was.flatMap(f=>f.slice(0,8))
    const gained=seeds.filter(i=>!prior.includes(i)),lost=prior.filter(i=>!seeds.includes(i))
    bar.value=clock
    label.textContent=clock===0?'First pitch':clock===end?'Final':(clock%2?'Mid ':'End ')+Math.ceil(clock/2)
    body.innerHTML='<h2>'+(clock===end?'Playoff field':'Projected playoff field')+'</h2><p>'+
      (gained.length?'In · '+gained.map(i=>teams[i].state).join(', ')+'　 Out · '+lost.map(i=>teams[i].state).join(', '):'No change since first pitch')+
      '</p><div class="race-fields">'+fields.map((f,j)=>'<section><strong>'+conferences[j]+'</strong>'+f.slice(0,10).map((id,k)=>
        '<span class="'+(k>=8?'outside':'')+'">'+(k<5?'D':k<8?'WC':'—')+' '+teams[id].id+' <b>'+table[id].w+'</b></span>').join('')+'</section>').join('')+
      '</div><h3>Across the league</h3><div class="race-games">'+live.map(({a,b,score,final},n)=>{
        const prior=scoreAt(games[n],Math.max(0,clock-1)).score
        const changed=score[0]!==prior[0]||score[1]!==prior[1]
        const note=final?(games[n].walkoff?'Walk-off':'Final')+' · Watch':changed?'Scoring update':'In progress'
        return '<button data-game="'+n+'" '+(final?'':'disabled')+' class="'+(changed?'flash':'')+'"><b>'+teams[a].id+' '+score[0]+'　'+teams[b].id+' '+score[1]+'</b><small>'+note+'</small></button>'
      }).join('')+'</div>'
    if(clock===end)pause()
  }
  const run=()=>{if(clock===end)clock=0;draw();toggle.textContent='Pause';timer=setInterval(()=>{clock++;draw()},2400)}
  close.onclick=()=>modal.close()
  modal.onclose=()=>{pause();modal.remove()}
  modal.onkeydown=e=>e.stopPropagation()
  toggle.onclick=()=>timer?pause():run()
  finish.onclick=()=>{clock=end;draw()}
  bar.oninput=()=>{clock=+bar.value;pause();draw()}
  body.onclick=e=>{
    const btn=e.target.closest('button[data-game]')
    if(!btn||btn.disabled)return
    pause();watch(games[+btn.dataset.game])
  }
  modal.showModal();run()
}

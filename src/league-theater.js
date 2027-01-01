import {teams} from './data/teams.js'
import {seasonTrailer} from './season-trailer.js'
import {commentary} from './story-voice.js'
import {logo,icon} from './art.js'
import {screenPlay,screenHonor} from './story-play.js'
import {completed,clincher,exhibits,titleScenes,cupGames,gameStory,gameScenes,seriesFilm,seasonFilm,walkoffWin} from './league-stories.js'
import './league-theater.css'
import './league-network.css'
import {weeklyShow,roadToCup} from './league-network.js'

function theater(title){
  const d=document.createElement('dialog')
  d.className='slb-theater'
  d.setAttribute('aria-label',title)
  d.innerHTML='<header><strong></strong><button type="button">Close</button></header><main></main><footer></footer>'
  d.querySelector('strong').textContent=title
  d.querySelector('button').onclick=()=>d.close()
  d.addEventListener('keydown',e=>e.stopPropagation())
  d.addEventListener('close',()=>d.remove(),{once:true})
  document.body.append(d)
  d.showModal()
  return d
}
function stamp(box,item){
  const t=teams[item.team]
  box.style.setProperty('--club',t.primary)
  box.innerHTML='<div class="story-mark">'+logo(t)+'</div><div class="story-words"><small></small><h2></h2><p></p></div>'
  for(const [tag,value] of [['small',item.kicker],['h2',item.title],['p',item.text]])box.querySelector(tag).textContent=value
  if(item.trace){
    const [a,ft]=item.trace,r=item.homer?Math.min(326,302+Math.max(0,ft-360)*.13):Math.min(275,ft*.68),rad=a*Math.PI/180
    const x=240+r*Math.sin(rad),y=353-r*Math.cos(rad)
    box.querySelector('.story-mark').innerHTML='<svg viewBox="0 0 480 420"><path d="M240 353L39.18 152.18A284 284 0 0 1 440.82 152.18Z" fill="#285b50" stroke="#d5eae2" stroke-width="4"/><path d="M240 353l-58-58 58-58 58 58Z" fill="#b9794f" stroke="#fff"/><path class="story-path" d="M240 353L'+x+' '+y+'" pathLength="1" stroke="#ffcf72" stroke-width="5"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="white"/></svg>'
  }
}
export function exportSeason(s,h,media){
  const dialog=theater(h.year+' · Season trailer')
  dialog.classList.add('story-cinema')
  seasonTrailer(dialog,seasonFilm(s,h),h.year,media?.view,stamp)
  return dialog
}
export function film(title,slides,media){
  const {booth,view}=media||{}
  const script=commentary(slides)
  const captioned=slides.every(s=>s.ceremony==='conference'||s.desk&&!s.read)
  let movie
  if(!slides.length)return
  const d=theater(title),screen=d.querySelector('main'),controls=d.querySelector('footer')
  d.classList.add('story-cinema')
  controls.innerHTML='<button>Previous</button><button>Pause</button><button>Next</button><button>Voice</button><select aria-label="Jump to chapter"></select>'
  const [prev,toggle,next,sound,chapters]=controls.children
  slides.forEach((s,i)=>chapters.add(new Option((i+1)+' / '+slides.length+' · '+s.title,i)))
  let index=0,paused=false,voice=!!booth,timer,winTimer,waiting=false
  const cancel=()=>{movie?.stop();movie=null;clearTimeout(timer);clearTimeout(winTimer);waiting=false;booth?.stop()}
  function play(n){
    cancel()
    index=n;chapters.value=String(n)
    prev.disabled=n===0;next.disabled=n===slides.length-1
    toggle.textContent=paused?'Play':'Pause'
    const slide=slides[n],frame=document.createElement('article')
    frame.className='story-frame';stamp(frame,slide);screen.replaceChildren(frame)
    sound.disabled=captioned||!booth
    sound.textContent=captioned?'Captioned':!booth?'Commentary off':voice?'Mute voice':'Narrate'
    if(paused)return
    const {calls,contact,lift,victory}=script[n]
    const say=keys=>{if(voice&&keys.length)booth.call(keys,true)}
    if(voice){
      const preload=[...contact,...lift,...victory,...(script[n+1]?.calls||[])]
      if(preload.length)booth.preload?.(preload)
    }
    say(calls)
    function advance(){
      if(!d.open||paused)return
      if(waiting||voice&&booth.active){timer=setTimeout(advance,250);return}
      if(index+1<slides.length)play(index+1)
      else{cancel();paused=true;toggle.textContent='Replay'}
    }
    if(slide.ceremony&&view){
      movie=screenHonor(view,frame,slide,()=>{movie=null;advance()})
    }else if(slide.shot&&view){
      movie=screenPlay(view,frame,slide.shot,()=>{
        movie=null
        timer=setTimeout(advance,180)
      },()=>say(contact),()=>{if(!booth?.active)say(lift)},()=>{
        const celebrate=()=>{
          if(!d.open||paused||index!==n)return
          if(voice&&booth.active){waiting=true;winTimer=setTimeout(celebrate,100)}
          else{waiting=false;say(victory)}
        }
        celebrate()
      },media)
    }else timer=setTimeout(advance,Math.max(3800,slide.text.length*54))
  }
  function seek(i){paused=false;play(i)}
  prev.onclick=()=>seek(index-1);next.onclick=()=>seek(index+1)
  chapters.onchange=()=>seek(+chapters.value)
  toggle.onclick=()=>{
    if(toggle.textContent==='Replay'){paused=false;return play(0)}
    paused=!paused
    if(paused){clearTimeout(timer);clearTimeout(winTimer);waiting=false;booth?.stop();movie?.pause(true);toggle.textContent='Play';screen.getAnimations({subtree:true}).forEach(a=>a.pause())}
    else if(movie){movie.pause(false);toggle.textContent='Pause'}
    else play(index)
  }
  sound.onclick=()=>{
    voice=!voice
    if(!voice)booth?.stop()
    sound.textContent=voice?'Mute voice':'Narrate'
  }
  d.onclose=cancel
  play(0)
  return d
}

export function networkChannel(s,media){
  const d=theater('State League Network')
  d.classList.add('story-catalog','slb-channel')
  const main=d.querySelector('main')
  main.innerHTML=`<div class="channel-bar"><b>SLN</b><span>On demand</span><select aria-label="Broadcast season"></select></div>
    <div class="channel-schedule"><section aria-label="Featured broadcast"></section>
    <div class="channel-rail"></div><h3>Weekly editions</h3><div class="channel-weeks"></div></div>`
  const [years,feature,rail,weeks]=['select','section','.channel-rail','.channel-weeks'].map(q=>main.querySelector(q))
  const seasons=[s,...s.history.slice().reverse()]
  seasons.forEach((h,i)=>years.add(new Option(h.year+' season',i)))
  function show(){
    const h=seasons[Number(years.value)],days=h.boxes?.length||0
    const last=Math.ceil(days/7)-1,team=h.winner??s.favorite??0
    const season=h.year+' season',hasRoad=h.rounds?.some(rs=>rs.some(m=>m.winner===h.winner&&m.results?.length))
    for(const el of [feature,rail,weeks])el.replaceChildren()
    function card(parent,team,tag,name,info,play,symbol){
      const b=document.createElement('button')
      b.className='channel-card'
      b.style.setProperty('--club',teams[team].primary)
      b.innerHTML='<span><small></small><strong></strong><em></em></span><i>'+(symbol?icon(symbol):logo(teams[team]))+'</i>'
      b.querySelector('small').textContent=tag
      b.querySelector('strong').textContent=name
      b.querySelector('em').textContent=info
      b.onclick=play
      parent.append(b)
    }
    function episode(target,n){
      const games=h.boxes.slice(n*7,n*7+7).flat()
      if(!games.length)return
      const lead=games.findLast(walkoffWin)??games.at(-1)
      const count=games.filter(walkoffWin).length
      card(target,lead.runs[0]>lead.runs[1]?lead.a:lead.b,'Week '+(n+1)+'  /  '+games.length+' games',
        target===feature?'This week in baseball':teams[lead.a].id+' at '+teams[lead.b].id,
        count?count+' walk-off'+(count===1?'':'s')+' · Watch recap':'Highlights & analysis',
        ()=>film(h.year+' · Week '+(n+1),weeklyShow(s,h,n),media))
    }
    if(h.winner!=null&&hasRoad){
      card(feature,team,'States Cup documentary  /  '+h.year,'Road to the Cup',
        teams[team].state+' '+teams[team].nickname+' · Every round, game by game',
        ()=>film(h.year+' · Road to the Cup',roadToCup(s,h),media))
    }else if(days)episode(feature,last)
    else feature.innerHTML='<p>Opening day · The first show airs after a game day is complete.</p>'
    if(days)card(rail,team,'Highlights',season,'Top plays and performances',()=>film(season,seasonFilm(s,h),media),'replay')
    if(completed(s).length)card(rail,completed(s).at(-1).winner,'From the vault','Championship archive','Final outs, series and walk-offs',()=>archive(s,media),'trophy')
    for(let i=last;i>=0;i--)if(i!==last||h.winner!=null&&hasRoad)episode(weeks,i)
    weeks.previousElementSibling.hidden=!weeks.children.length
  }
  years.onchange=()=>{show();main.querySelector('.channel-schedule').scrollTop=0}
  show()
}

export function archive(s,audio){
  const d=theater('States Cup · Championship archive')
  d.classList.add('story-catalog')
  const rows=completed(s).slice().reverse().map(h=>({h,...clincher(s,h)}))
  const main=d.querySelector('main')
  main.innerHTML=`<div class="cup-tools"><input type="search" aria-label="Search championships" placeholder="Search year, team, player or play">
    <select aria-label="Film collection"><option value="finish">Title clinchers</option><option value="series">Full series</option><option value="road">Road to the Cup</option><option value="cup">All Cup games</option><option value="season">Season walk-offs</option></select>
    <select aria-label="Walk-off season" hidden></select>
    <button type="button" aria-pressed="false">Walk-offs</button><output aria-live="polite"></output></div>
    <section class="story-results" aria-label="Championship films"></section>`
  const [input,mode,years,toggle,count]=main.firstElementChild.children,list=main.lastElementChild
  for(const h of [s,...s.history.slice().reverse()])if(h.boxes?.length)years.add(new Option(String(h.year),h.year))
  const games=rows.flatMap(r=>cupGames(s,r.h).reverse())
  let seasonRows=[],seasonYear
  function seasonal(){
    if(seasonYear===years.value)return seasonRows
    const h=[s,...s.history].find(h=>h.year===Number(years.value))
    seasonYear=years.value
    seasonRows=(h?.boxes||[]).flatMap((day,i)=>day.filter(walkoffWin).map(g=>gameStory(s,h,g,i<100?'Day '+(i+1):'Postseason day '+(i-99)))).reverse()
    return seasonRows
  }
  let walkoffs=false
  function show(){
    list.replaceChildren()
    const terms=input.value.toLowerCase().trim().split(/\s+/)
    const season=mode.value==='season'
    years.hidden=!season
    toggle.hidden=season
    const collection=season?seasonal():mode.value==='cup'?games:rows
    for(const r of collection){
      const home=teams[r.team],other=teams[r.opponent]
      const data=[r.title,r.text,home.id,other?.id,r.walkoff?'walk-off walkoff':''].join(' ').toLowerCase()
      if(mode.value==='road'&&!r.h.rounds?.some(rs=>rs.some(m=>m.winner===r.team&&m.results?.length)))continue
      if(!season&&walkoffs&&!r.walkoff||!terms.every(t=>data.includes(t)))continue
      const b=document.createElement('button')
      b.type='button'
      b.style.setProperty('--club',home.primary)
      b.innerHTML=`<span class="cup-year">${r.year}</span><span class="cup-crest">${logo(home)}</span>
        <span class="cup-copy"><strong></strong><span></span></span>
        <span class="cup-score"></span><span class="cup-watch"><i aria-hidden="true"></i>Watch</span>`
      b.querySelector('strong').textContent=home.state+' '+home.nickname
      b.querySelector('.cup-copy span').textContent=[other?'vs. '+other.state+' '+other.nickname:'States Cup',r.finish].filter(Boolean).join(' · ')
      b.querySelector('.cup-score').textContent=r.score||''
      if(r.walkoff)b.classList.add('cup-walkoff')
      if(mode.value==='series')b.querySelector('.cup-copy span').textContent+=' · '+(r.h.rounds?.at(-1)?.[0]?.results?.length||1)+' games'
      b.onclick=()=>film(r.year+' · '+r.title,mode.value==='road'?roadToCup(s,r.h):mode.value==='series'?seriesFilm(s,r.h):r.game?gameScenes(s,r):titleScenes(s,r.h),audio)
      list.append(b)
    }
    const n=list.childElementCount
    count.textContent=n+(n===1?' film':' films')
    if(!n)list.textContent=season?'No walk-offs match this season and search.':rows.length?'No championships match these filters.':'The first entry arrives after the States Cup.'
    list.scrollTop=0
  }
  toggle.onclick=()=>{
    walkoffs=!walkoffs
    if(walkoffs&&mode.value!=='cup')mode.value='cup'
    toggle.setAttribute('aria-pressed',String(walkoffs));show()
  }
  mode.onchange=()=>{walkoffs=false;toggle.setAttribute('aria-pressed','false');show()}
  years.onchange=show
  input.oninput=show
  show();input.focus()
}
export function museum(s,i){
  const items=exhibits(s,i),d=theater(teams[i].nickname+' · Club museum')
  const hall=d.querySelector('main'),controls=d.querySelector('footer')
  hall.className='story-gallery'
  hall.innerHTML='<div class="story-world"><div class="story-floor"></div></div>'
  const world=hall.firstChild
  controls.innerHTML='<button>Back</button><button>Forward</button><select aria-label="Go to exhibit"></select><span>W / S to walk · A / D to look</span>'
  const [back,forward,select]=controls.children
  const exhibits3D=items.map((item,j)=>{
    select.add(new Option((j+1)+' · '+item.title,j))
    const panel=document.createElement('article')
    panel.className='story-exhibit'
    stamp(panel,item);world.append(panel)
    return panel
  })
  let pos=0,turn=0,id=0,last=0
  const held=new Set()
  function draw(){
    const w=hall.clientWidth,h=hall.clientHeight,unit=Math.min(w*.8,h*1.16)
    hall.style.perspective=unit+'px'
    world.style.transform='rotateY('+turn+'deg)'
    for(const [j,panel] of exhibits3D.entries()){
      const side=j%2?1:-1,z=(pos-j)*unit*1.12
      panel.hidden=Math.abs(j-pos)>3||j<pos-.65
      panel.style.width=unit*.82+'px'
      panel.style.height=unit*.56+'px'
      panel.style.fontSize=unit/42+'px'
      panel.style.transform='translate3d(calc(-50% + '+side*unit*.32+'px),-50%,'+z+'px) rotateY('+(-side*32)+'deg)'
    }
    world.firstChild.style.backgroundPosition='center '+(pos*unit*1.12)+'px'
    select.value=String(Math.round(pos));back.disabled=pos<.01;forward.disabled=pos>=items.length-.01-1
  }
  function move(n){pos=Math.max(0,Math.min(items.length-1,n));turn=0;draw()}
  function walk(t){
    const dt=Math.min(.06,(t-last)/1000);last=t
    const key=(a,b)=>Number(held.has(a)||held.has(b))
    pos=Math.max(0,Math.min(items.length-1,pos+dt*(key('w','arrowup')-key('s','arrowdown'))))
    turn=Math.max(-38,Math.min(38,turn+dt*55*(key('d','arrowright')-key('a','arrowleft'))))
    draw();id=held.size?requestAnimationFrame(walk):0
  }
  d.onkeydown=e=>{
    const k=e.key.toLowerCase()
    if(e.target===select||!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return
    e.preventDefault();held.add(k);if(!id)id=requestAnimationFrame(walk)
  }
  d.onkeyup=e=>held.delete(e.key.toLowerCase())
  const stop=()=>held.clear()
  window.addEventListener('blur',stop)
  back.onclick=()=>move(Math.ceil(pos)-1);forward.onclick=()=>move(Math.floor(pos)+1)
  select.onchange=()=>{move(+select.value);d.querySelector('button').focus()}
  hall.onwheel=e=>{e.preventDefault();move(pos+e.deltaY*.002)}
  const observer=new ResizeObserver(draw);observer.observe(hall)
  d.onclose=()=>{observer.disconnect();cancelAnimationFrame(id);window.removeEventListener('blur',stop)}
  draw()
}

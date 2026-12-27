import {heritage,rival} from './data/heritage.js'
import {waterfront} from './riverfront.js'
import {district} from './data/districts.js'
import {design,classic,harbor,fence} from './data/parks.js'
import {flagShot} from './colors.js'
import {rotundaCenter} from './rotunda.js'
import {Vector3} from 'three'
import {teams} from './data/teams.js'
import {crest,icon,wordmark} from './art.js'
import {panorama} from './park-horizon.js'
import {turfCut} from './turf.js'
import {times} from './park.js'
import {foulTerritory} from './ground.js'
import './park-tour.css'

const angles=['Grandstand','Skyline','Dugout','Bullpen','Outfield','Aerial','Rotunda','Entrance','Mascot','Chapel','Flag','Landmark','Scoreboard','Downtown','Flyover','Shops','Tailgate','Monuments','Suites','Cove','Free roam','Rooftop','Cookout','Upper deck','Fans']
const vector=a=>new Vector3(...a)
export function parkCamera({team,site,dugouts,pens,cf,arrival,stretch,screen},angle,t,aspect){
  const slide=Math.sin(t*.16)
  const frame=(pos,focus,fov,wide=fov*1.23)=>[vector(pos),vector(focus),Math.min(86,Math.max(fov,wide/aspect))]
  if(angle===15)return frame([-21+slide*2,3.2,82],[-38,2.75,70],43)
  if(angle===16)return frame([39.5+slide*1.7,2.69,95.9],[42,1.57,86.1],33,55)
  if(angle===21)return frame([-32.76+slide*.54,10.65,60.55],[-46,9.59,62],39,55)
  if(angle===22)return frame([40.15+slide*.67,1.49,90.55],[41.08,1.14,85.65],39,55)
  if(angle===24){
    const radius=foulTerritory(team)
    return frame([2.84+.39*slide,3.91,radius+1.25],[1.68,3.36,radius+3.77],31,49)
  }
  if(angle===23)return frame([10+slide*5,18,-66],[41,10,-17],40,58)
  if(angle===17)return frame([33+slide*3,3,76],[33,2.9,63],39)
  if(angle===18)return frame([18.14+slide*.81,27.96,27],[16,27.53,35],35)
  if(angle===19&&harbor(team)){
    const a=harbor(team)*.65,d=fence(team,a)+32
    return frame([Math.sin(a)*(d+24)+slide*5,16,-Math.cos(a)*(d+24)],[Math.sin(a)*d,1,-Math.cos(a)*d],51)
  }
  if(angle===12){
    const {w,y,point}=screen
    return frame(point(slide*10,y-3,63),point(0,y),45,62)
  }
  if(angle===1&&team.id==='AK')return frame([slide*6,13,3],[0,25,-133],38,54)
  if(angle===11&&team.id==='AK')return frame([slide*14,42,-134],[31+slide*16,50,-274],33,49)
  if(angle===1&&site?.id==='NY')return frame([slide*6,24,3],[0,21,-139],35,55)
  if(angle===1&&site?.id==='HI')return frame([slide*6,16,1],[0,21,-138],35,54)
  if(angle===1&&waterfront(team.id))return frame([slide*9,48,6],[0,16,-159],36,55)
  if(angle===1&&team.id==='VA')return frame([slide*5,16,-4],[0,21,-133],31,45)
  if(angle===1)return frame([slide*7,24,4],[0,21,-145],35,54)
  if(angle===2){
    const {P}=dugouts.find(b=>b.side===1&&b.panel===5)
    return frame(P(-3.8+slide*.88,1.92,-2.34),P(-.36,1.26,1.55),33,52)
  }
  if(angle===3){
    const {P,len}=pens.find(b=>b.side===1)
    const x=-(len*1.5+10.42)/2
    return frame(P(x+1.7+slide*.48,1.42,.41),P(x-.02,1.02,3.21),39,63)
  }
  if(angle===11&&site?.style==='grounds')return frame([slide*3,22,-18],[0,21,-150],34,56)
  if(angle===11&&site){
    const y=(site.top*(site.fit??1)+12)*.5
    const range=52+site.width*.21
    const fov=2*Math.atan(Math.max((site.top*(site.fit??1)-5)*.6,site.width*.61/aspect)/range)*180/Math.PI
    return frame([site.x*1.06+slide*8,y+11,site.z+range],[site.x,y,site.z],fov,fov)
  }
  if(angle===10)return flagShot(screen,t,aspect)
  if(angle===9)return frame([34+slide*3,27,-cf+34],[48,26,-cf-14],38,46)
  if(angle===6)return frame([-24+slide*2,28,-79],rotundaCenter,28,35)
  if(angle===7||angle===8){
    const [pos,focus,fov]=angle===7?arrival(.5-.5*Math.cos(t*.33)):stretch(t)
    return [pos,focus,Math.min(82,Math.max(fov,(angle===7?61:34)/aspect))]
  }
  if(angle===5)return frame([slide*6,128,-28],[0,0,-61],62,82)
  if(angle===4)return frame([8*slide,6,-cf+4],[0,5,-15],27,32)
  return frame([slide*4,12.2,6.8],[0,3,-43],53,71)
}

export function openTour(ui,view,initial,time,onExit,opening=0,host=null){
  const root=document.createElement('section')
  root.className='park-tour'
  ui.replaceChildren(root)
  let club=initial,angle=0,old=!!initial.historic
  root.innerHTML=`<div class="tour-top">
    <button type="button" data-tour="exit">${icon('prev')}Back</button>
    <select aria-label="Choose ballpark" name="park"><optgroup label="Historic ballparks">${teams.map(classic).filter(Boolean).map(t=>`<option value="old-${t.index}">${t.state} · ${t.stadium}</option>`).join('')}</optgroup><optgroup label="Modern ballparks">${teams.map(t=>`<option value="${t.index}">${t.state} · ${t.stadium}</option>`).join('')}</optgroup></select>
    ${host?'<button type="button" data-tour="host"></button>':''}
    <button type="button" data-tour="classic" hidden>Historic</button>
    <button type="button" data-tour="rally" hidden>Start the wave</button>
    <select name="light" aria-label="Lighting">${times.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select>
    <details class="tour-options">
      <summary>Atmosphere</summary>
      <div>
        <label>Game moment<select name="moment">
          <option value="quiet">Between pitches</option><option value="stretch">Seventh inning stretch</option>
          <option value="tension">Two outs in the ninth</option><option value="homer">Home run celebration</option>
        </select></label>
        <label>Attendance<select name="crowd"><option value="1">Full house</option><option value=".75">75% full</option><option value=".45">45% full</option><option value=".15">Early arrivals</option></select></label>
        <label>Season<select name="season"><option value="summer">Summer</option><option value="spring">Spring</option><option value="autumn">Autumn</option></select></label>
      </div>
    </details>
  </div>
  <div class="tour-bottom">
    <div class="tour-caption" aria-live="polite"></div>
    <div class="tour-nav"><button type="button" data-tour="prev" aria-label="Previous park">${icon('prev')}</button>
    <div>${angles.map((name,i)=>`<button type="button" data-tour="${i}">${name}</button>`).join('')}</div>
    <button type="button" data-tour="next" aria-label="Next park">${icon('next')}</button></div>
  </div>`
  const select=root.querySelector('[name=park]'),light=root.querySelector('[name=light]')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-quiet')
  const camera=new Vector3(0,3.3,4),pressed=new Set()
  let yaw=0,pitch=.03,last=0,drag
  const keyUp=e=>pressed.delete(e.key.toLowerCase()),clear=()=>{pressed.clear();drag=null}
  window.addEventListener('keyup',keyUp);window.addEventListener('blur',clear)
  const limit=(x,v)=>Math.min(v,Math.max(-v,x))
  root.onpointerdown=e=>{
    if(angle!==20||e.target.closest('button,select,.tour-nav'))return
    root.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
  }
  root.onpointermove=e=>{
    if(angle!==20||!drag)return
    yaw-=(e.clientX-drag[0])*.004
    pitch=limit(pitch+(e.clientY-drag[1])*.004,1.49)
    drag=[e.clientX,e.clientY]
  }
  root.onlostpointercapture=()=>{drag=null}
  view.tourShot=(t,aspect)=>{
    if(angle!==20)return parkCamera(view.park.userData.tour,angle,reduced?0:t,aspect)
    const now=performance.now(),dt=Math.min(.07,(now-last)/1000);last=now
    const axis=(a,b)=>Number(pressed.has(a))-Number(pressed.has(b))
    yaw+=dt*1.53*axis('arrowright','arrowleft')
    pitch=limit(pitch+dt*1.1*axis('arrowup','arrowdown'),1.49)
    const speed=dt*(pressed.has('shift')?40:13)
    const dir=new Vector3(Math.sin(yaw),0,-Math.cos(yaw))
    camera.addScaledVector(dir,speed*axis('w','s')).addScaledVector(new Vector3(-dir.z,0,dir.x),speed*axis('d','a'))
    camera.x=limit(camera.x,146);camera.z=Math.max(-201,Math.min(115,camera.z))
    camera.y=Math.max(1.5,Math.min(129,camera.y+speed*axis('e','q')))
    dir.multiplyScalar(Math.cos(pitch));dir.y=Math.sin(pitch)
    return [camera.clone(),camera.clone().addScaledVector(dir,12),64]
  }
  const options=root.querySelector('.tour-options')
  function atmosphere(){
    const value=name=>options.querySelector('[name='+name+']').value
    const moment=value('moment')
    const park=view.park.userData
    park.preview={moment,season:value('season'),occupancy:+value('crowd'),reduced,
      celebration:{age:0,half:1,phase:'result',play:{homer:true}}}
    if(moment==='quiet'&&angle!==12)return park.board()
    // These snapshots never enter the scoring engine or save data.
    const away=teams.find(team=>team.id===rival(club.id))
    const homer=moment==='homer',late=moment==='tension'
    const hitter=club.roster[late?3:homer?2:0]
    const boxes=late?[[1,0,0,1,0,0,0,2,0],[0,2,0,0,1,0,1,0,0]]:
      [[0,0,1,0,0,0,homer?1:0],[1,0,0,0,2,0,homer?2:0]]
    park.board({teams:[away,club],hitter,pitcher:away.roster[9],on:late?[true,false,true]:[],
      heat:late?[{type:'Slider',mph:87,pitcherId:away.roster[9].id}]:[],runs:late?[4,4]:homer?[2,5]:[1,3],
      inning:late?9:7,half:1,outs:late?2:0,balls:late?3:0,strikes:late?2:0,
      phase:homer?'result':'ready',play:{homer},score:boxes.map((byInning,i)=>({byInning,pitches:i?84:late?123:91,hits:i?8:6,errors:0}))},
      late?'TWO OUTS   •   FULL COUNT':homer?'HOME RUN':moment==='quiet'?'':'SEVENTH INNING STRETCH')
  }
  options.onchange=atmosphere
  function change(i){
    club=teams[(i+teams.length)%teams.length]
    const archive=root.querySelector('[data-tour="classic"]')
    archive.hidden=!classic(club)
    if(old&&classic(club))club=classic(club)
    archive.textContent=club.historic?'Modern':'Historic'
    root.querySelector('[data-tour="19"]').hidden=!harbor(club)
    if(angle===19&&!harbor(club))angle=0
    root.querySelector('[data-tour="6"]').hidden=club.id!=='VA'
    root.querySelector('[data-tour="9"]').hidden=club.id!=='VA'
    if((angle===6||angle===9)&&club.id!=='VA')cut(1)
    if(host)root.querySelector('[data-tour="host"]').textContent='Host with '+club.id
    select.value=(club.historic?'old-':'')+club.index
    light.value=time
    view.setPark(club,time)
    view.park.userData.tourSeats=true
    atmosphere()
    root.querySelector('.tour-caption').innerHTML=`${crest(club)}
      <div><small>${club.city}, ${club.id} &nbsp; / &nbsp; ${angle===11?view.park.userData.tour.site.name:panorama(club).name}</small>
      <h1>${club.stadium}</h1>
      <p>${design(club.id,club.historic).stakes.filter((_,i)=>i%2===0).map((d,j)=>['LF','LC','CF','RC','RF'][j]+' '+d+'′').join(' &nbsp; · &nbsp; ')} &nbsp; / &nbsp; ${turfCut(club)}</p></div>
      <div class="tour-wordmark">${wordmark(club)}</div>`
    cut(angle)
  }
  function cut(index){
    clear()
    const changeBoard=(angle===12)!==(index===12)
    angle=index
    if(changeBoard)atmosphere()
    root.classList.toggle('free-roam',angle===20)
    root.classList.toggle('tour-legend',angle===17)
    const legend=heritage[club.id]
    root.querySelector('.tour-caption p').hidden=angle===17
    view.downtownTour=angle===13||angle===14?{fly:angle===14,start:performance.now()*.001,reduced}:null
    root.classList.toggle('tour-city',angle===13)
    root.querySelector('.tour-caption h1').textContent=angle===17?'#'+legend.number+' · '+legend.legend:angle===13?district(club).name:club.stadium
    const label=root.querySelector('.tour-caption small')
    if(label)label.textContent=club.city+', '+club.id+'   /   '+(index===20?'WASD move · Drag or arrows to look · Q/E altitude · Shift sprint':index===13?'Downtown':index===11?view.park.userData.tour.site.name:panorama(club).name)
    if(angle===17)label.textContent=club.nickname+' · Founding captain · '+legend.year
    root.querySelector('[data-tour="rally"]').hidden=angle!==8||reduced
    root.classList.toggle('tour-landmark',angle>=6)
    for(const b of root.querySelectorAll('.tour-nav div button'))b.setAttribute('aria-pressed',+b.dataset.tour===angle)
  }
  function act(action){
    if(action==='classic'){old=!old;return change(club.index)}
    if(action==='rally')return view.park.userData.rally()
    if(action==='exit'||action==='host'&&host){
      window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',clear)
      view.tourShot=null;view.downtownTour=null
      view.park.userData.board()
      delete view.park.userData.preview
      view.park.userData.tourSeats=false
      view.park.userData.clearSeats?.()
      return action==='host'?host(club,time):onExit()
    }
    if(action==='prev'||action==='next')return change(club.index+(action==='prev'?-1:1))
    if(angles[+action])cut(+action)
  }
  function keydown(e){
    if(e.target.tagName==='SELECT'&&e.key!=='Escape')return
    if(angle===20&&['w','a','s','d','q','e','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(e.key.toLowerCase())){
      pressed.add(e.key.toLowerCase());e.preventDefault();return
    }
    if(e.key==='Escape'&&options.open){options.open=false;return}
    if(e.key==='Escape')act('exit')
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const actions=angles.map((_,i)=>i).filter(i=>!root.querySelector('[data-tour="'+i+'"]').hidden)
      const next=actions.indexOf(angle)+(e.key==='ArrowRight'?1:-1)
      cut(actions[(next+actions.length)%actions.length])
    }
  }
  root.onclick=e=>act(e.target.closest('button')?.dataset.tour)
  select.onchange=()=>{
    old=select.value.startsWith('old-')
    change(Number(select.value.replace('old-','')))
  }
  light.onchange=()=>{time=+light.value;change(club.index)}
  window.addEventListener('keydown',keydown)
  change(club.index);cut(opening)
}

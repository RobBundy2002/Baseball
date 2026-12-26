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
import './park-tour.css'

const angles=['Grandstand','Skyline','Dugout','Bullpen','Outfield','Aerial','Rotunda','Entrance','Mascot','Chapel','Flag','Landmark','Scoreboard','Downtown','Flyover','Shops','Tailgate','Monuments','Suites','Cove','Free roam']
const vector=a=>new Vector3(...a)
export function parkCamera({team,site,dugouts,pens,cf,arrival,stretch,screen},angle,t,aspect){
  const slide=Math.sin(t*.16)
  const frame=(pos,focus,fov,wide=fov*1.23)=>[vector(pos),vector(focus),Math.min(86,Math.max(fov,wide/aspect))]
  if(angle===15)return frame([-17+slide*2,5,88],[-40,5,72],48)
  if(angle===16)return frame([40+slide*3,3.7,99],[42,1.6,86],42)
  if(angle===17)return frame([33+slide*3,3,76],[33,2.9,63],39)
  if(angle===18)return frame([16+slide*1.8,28.4,25],[16,27.8,35],39)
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
    return frame(P(-10+slide*2,1.8,-6.9),P(-2,1.48,1.45),34)
  }
  if(angle===3){
    const {P}=pens.find(b=>b.side===1)
    return frame(P(2.4+slide*.65,3.16,3.94),P(-8.53,1.14,2.02),27)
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
    <select aria-label="Choose ballpark" name="park">${teams.map(t=>`<option value="${t.index}">${t.state} · ${t.stadium}</option>`).join('')}</select>
    ${host?'<button type="button" data-tour="host"></button>':''}
    <button type="button" data-tour="classic" hidden>Historic</button>
    <button type="button" data-tour="rally" hidden>Start the wave</button>
    <select name="light" aria-label="Lighting">${times.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select>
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
    for(const option of select.options){
      const item=Number(option.value)===club.index?club:teams[+option.value]
      option.textContent=item.state+' · '+item.stadium
    }
    if(host)root.querySelector('[data-tour="host"]').textContent='Host with '+club.id
    select.value=club.index
    light.value=time
    view.setPark(club,time)
    root.querySelector('.tour-caption').innerHTML=`${crest(club)}
      <div><small>${club.city}, ${club.id} &nbsp; / &nbsp; ${angle===11?view.park.userData.tour.site.name:panorama(club).name}</small>
      <h1>${club.stadium}</h1>
      <p>${design(club.id,club.historic).stakes.filter((_,i)=>i%2===0).map((d,j)=>['LF','LC','CF','RC','RF'][j]+' '+d+'′').join(' &nbsp; · &nbsp; ')} &nbsp; / &nbsp; ${turfCut(club)}</p></div>
      <div class="tour-wordmark">${wordmark(club)}</div>`
    cut(angle)
  }
  function cut(index){
    clear()
    angle=index
    root.classList.toggle('free-roam',angle===20)
    view.downtownTour=angle===13||angle===14?{fly:angle===14,start:performance.now()*.001,reduced}:null
    root.classList.toggle('tour-city',angle===13)
    root.querySelector('.tour-caption h1').textContent=angle===13?district(club).name:club.stadium
    const label=root.querySelector('.tour-caption small')
    if(label)label.textContent=club.city+', '+club.id+'   /   '+(index===20?'WASD move · Drag or arrows to look · Q/E altitude · Shift sprint':index===13?'Downtown':index===11?view.park.userData.tour.site.name:panorama(club).name)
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
    if(e.key==='Escape')act('exit')
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const actions=angles.map((_,i)=>i).filter(i=>!root.querySelector('[data-tour="'+i+'"]').hidden)
      const next=actions.indexOf(angle)+(e.key==='ArrowRight'?1:-1)
      cut(actions[(next+actions.length)%actions.length])
    }
  }
  root.onclick=e=>act(e.target.closest('button')?.dataset.tour)
  select.onchange=()=>change(+select.value)
  light.onchange=()=>{time=+light.value;change(club.index)}
  window.addEventListener('keydown',keydown)
  change(club.index);cut(opening)
}

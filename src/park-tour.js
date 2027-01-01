import {affiliate} from './universe-data.js'
import {circuit,promenades,skywalk,wayPoint} from './concourse.js'
import {canopyTravel} from './park-canopy.js'
import {upgrades} from './park-season.js'
import {heritage,rival} from './data/heritage.js'
import {waterfront} from './riverfront.js'
import {district} from './data/districts.js'
import {design,classic,harbor,fence} from './data/parks.js'
import {flagShot} from './colors.js'
import {lawnPoint} from './rotunda.js'
import {Vector3,Group,Mesh,BoxGeometry,MeshStandardMaterial,MeshBasicMaterial,PlaneGeometry} from 'three'
import {canvasTex} from './ground.js'
import {player} from './player.js'
import {teams} from './data/teams.js'
import {crest,icon,wordmark} from './art.js'
import {panorama} from './park-horizon.js'
import {turfCut} from './turf.js'
import {times} from './park.js'
import {foulTerritory} from './ground.js'
import {aerialFrame,landmarkFrame} from './park-framing.js'
import './park-tour.css'

const angles=['Grandstand','Skyline','Dugout','Bullpen','Outfield','Aerial','Rotunda','Entrance','Mascot','Chapel','Flag','Landmark','Scoreboard','Downtown','Flyover','Shops','Tailgate','Monuments','Suites','Cove','Free roam','Rooftop','Cookout','Upper deck','Fans','Concourse','Expansion','The Lawn','Garden walk','Retired numbers']
const monumentAngle=angles.length
const viewGroups=[
  ['Ballpark',[0,1,5,7,12,10,29,26]],
  ['Field level',[2,3,4,8]],
  ['In the stands',[23,24,18,19,21,25]],
  ['Landmarks',[11,6,27,28,9,17]],
  ['Around town',[13,14,15,16,22]],
  ['Explore freely',[20]]
]
const vector=a=>new Vector3(...a)
export function parkCamera({team,site,dugouts,pens,cf,arrival,stretch,screen},angle,t,aspect){
  const slide=Math.sin(t*.16)
  const frame=(pos,focus,fov,wide=fov*1.23)=>[vector(pos),vector(focus),Math.min(86,Math.max(fov,wide/aspect))]
  if(angle===29)return frame([slide*3,30.5,12],[0,33,32],33,54)
  if(angle===28)return frame([10.5+slide*4,17.34,-140],[10.5,16.03,-165],32,46)
  if(angle===27)return frame(lawnPoint(slide*4.2,41+2*slide,74),lawnPoint(0,19.1,23),62,71)
  if(angle===26)return frame([slide*7,31,2],[0,30,41],42,59)
  if(angle===15)return frame([-21+slide*2,3.2,82],[-38,2.75,70],43)
  if(angle===16)return frame([39.5+slide*1.7,2.69,95.9],[42,1.57,86.1],33,55)
  if(angle===21)return frame([-32.76+slide*.54,10.65,60.55],[-46,9.59,62],39,55)
  if(angle===22)return frame([40.15+slide*.67,1.49,90.55],[41.08,1.14,85.65],39,55)
  if(angle===24){
    const radius=foulTerritory(team)
    return frame([2.84+.39*slide,3.91,radius+1.25],[1.68,3.36,radius+3.77],31,49)
  }
  if(angle===23)return frame([10+slide*5,18,-66],[41,10,-17],40,58)
  if(angle===17)return frame([33+slide*2.6,2.46,75.7],[33,2.65,63.7],36,63)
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
    const {P,len,layout}=pens.find(b=>b.side===1)
    const x=-(len*1.5+10.42)/2
    return frame(P(x+1.7+slide*.48,1.42,.41),P(x-.02,1.02,layout.left.depth),39,63)
  }
  if(angle===11&&site?.style==='grounds')return frame([slide*3,22,-18],[0,21,-150],34,56)
  if(angle===5||angle===11&&site){
    const [eye,target,fov]=angle===5?aerialFrame(cf,slide,aspect):landmarkFrame(site,slide,aspect)
    return [vector(eye),vector(target),fov]
  }
  if(angle===10)return flagShot(screen,t,aspect)
  if(angle===9)return frame([34+slide*3,27,-cf+34],[48,26,-cf-14],38,46)
  if(angle===6)return frame(lawnPoint(slide*2,23,78),lawnPoint(0,23,0),34,44)
  if(angle===7||angle===8){
    const [pos,focus,fov]=angle===7?arrival(.5-.5*Math.cos(t*.33)):stretch(t)
    return [pos,focus,Math.min(82,Math.max(fov,(angle===7?61:34)/aspect))]
  }
  if(angle===4)return frame([8*slide,6,-cf+4],[0,5,-15],27,32)
  return frame([slide*4,12.2,6.8],[0,3,-43],53,71)
}

export function openTour(ui,view,initial,time,onExit,opening=0,host=null,city=null){
  const root=document.createElement('section')
  root.className='park-tour'
  ui.replaceChildren(root)
  const farm=initial.affiliateLevel||0
  let club=initial,angle=0,old=!!initial.historic
  root.innerHTML=`<div class="tour-top">
    <button type="button" data-tour="exit">${icon('prev')}Back</button>
    <select aria-label="Choose ballpark" name="park"><optgroup label="Historic ballparks">${teams.map(classic).filter(Boolean).map(t=>`<option value="old-${t.index}">${t.state} · ${t.stadium}</option>`).join('')}</optgroup><optgroup label="Modern ballparks">${teams.map(t=>`<option value="${t.index}">${t.state} · ${t.stadium}</option>`).join('')}</optgroup></select>
    ${host?'<button type="button" data-tour="host"></button>':''}
    <button type="button" data-tour="classic" hidden>Historic</button>
    <select name="light" aria-label="Lighting">${times.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select>
    <button type="button" data-tour="guide" aria-pressed="false">Guided tour</button>
    <details class="tour-options">
      <summary>Atmosphere</summary>
      <div>
        <label>Game moment<select name="moment">
          <option value="quiet">Between pitches</option><option value="stretch">Seventh inning stretch</option>
          <option value="tension">Two outs in the ninth</option><option value="homer">Home run celebration</option>
          <option value="playoffs">Playoff crowd</option><option value="exit">Blowout departures</option>
          <option value="rain">Rain delay · Field crew</option>
        </select></label>
        <label>Attendance<select name="crowd"><option value="1">Full house</option><option value=".75">75% full</option><option value=".45">45% full</option><option value=".15">Early arrivals</option></select></label>
        <label>Weather<select name="weather"><option value="auto">Live weather</option><option value="clear">Clear skies</option><option value="storm">Thunderstorm</option></select></label>
        <label>Ballpark year<select name="year">${upgrades.map((s,i)=>'<option value="'+(i+1)+'">'+(i+1)+' · '+s+'</option>').join('')}</select></label>
        <label>Season<select name="season"><option value="summer">Summer</option><option value="spring">Spring</option><option value="autumn">Autumn</option></select></label>
        <button type="button" data-tour="postcard">Save postcard · PNG</button>
        <button type="button" data-tour="rally" hidden>Start the wave</button>
        <button type="button" data-tour="chant" hidden>Lead chant</button>
      </div>
    </details>
  </div>
  <div class="tour-bottom">
    <div class="tour-story" hidden aria-live="polite"><small></small><strong></strong></div>
    <div class="walk-nav" hidden>
      <label>Concourse <select name="station">${promenades.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select></label>
      <button data-tour="stroll">Auto walk</button>
      <button data-tour="inward">Face field</button>
      <button data-tour="outward">Face shops</button>
      <small>WASD move · Drag to look · Shift sprint</small></div>
    <div class="tour-caption" aria-live="polite"></div>
    <div class="tour-nav"><button type="button" data-tour="prev" aria-label="Previous park">${icon('prev')}<span>Previous park</span></button>
    <div class="tour-camera">
      <button type="button" data-tour="prior-view" aria-label="Previous view">${icon('prev')}</button>
      <select name="angle" aria-label="Camera view"></select>
      <button type="button" data-tour="next-view" aria-label="Next view">${icon('next')}</button>
    </div>
    <button type="button" data-tour="next" aria-label="Next park"><span>Next park</span>${icon('next')}</button></div>
  </div>`
  const select=root.querySelector('[name=park]'),light=root.querySelector('[name=light]')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-quiet')
  const camera=new Vector3(0,3.3,4),pressed=new Set()
  let yaw=0,pitch=.03,last=0,drag,meters=0,offset=0,strolling=false
  const station=root.querySelector('[name=station]')
  const stroll=root.querySelector('[data-tour=stroll]')
  const walking=()=>angle===25||angle===20
  function setWalk(on){
    strolling=on;stroll.textContent=on?'Stop walking':'Auto walk'
    if(on){yaw=Math.PI/2;pitch=-.07}
  }
  station.onchange=()=>{meters=Number(station.value)*circuit/8;offset=0;setWalk(false);yaw=Math.PI-.53;pitch=0}
  const keyUp=e=>pressed.delete(e.key.toLowerCase()),clear=()=>{pressed.clear();drag=null}
  window.addEventListener('keyup',keyUp);window.addEventListener('blur',clear)
  const limit=(x,v)=>Math.min(v,Math.max(-v,x))
  root.onpointerdown=e=>{
    if(!walking()||e.target.closest('button,select,.tour-nav,.tour-options'))return
    root.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
  }
  root.onpointermove=e=>{
    if(!walking()||!drag)return
    yaw-=(e.clientX-drag[0])*.004
    pitch=limit(pitch+(e.clientY-drag[1])*.004,1.49)
    drag=[e.clientX,e.clientY]
  }
  root.onlostpointercapture=()=>{drag=null}
  let induction=null
  function stageInduction(person){
    const group=new Group()
    view.park.add(group)
    const actor=player(club,true,'lineup',person,true)
    actor.root.position.set(-.82,.03,-2.1)
    actor.root.rotation.y=.19
    group.add(actor.root)
    const podium=new Mesh(new BoxGeometry(1.45,1.92,.13),new MeshStandardMaterial({color:'#ab8234'}))
    podium.position.set(.91,.98,-2.16)
    const plaque=canvasTex(768,1024,c=>{
      c.fillStyle='#091b30';c.fillRect(0,0,768,1024)
      c.strokeStyle='#ffc964';c.lineWidth=9;c.strokeRect(19,19,730,986)
      c.textAlign='center';c.fillStyle='#ffc964';c.font='bold 85px "Barlow Condensed"'
      c.fillText('HALL OF FAME',384,147,678)
      c.font='bold 61px Barlow';c.fillStyle='#fff'
      c.fillText(club.nickname.toUpperCase(),384,245,667)
      c.font='italic 900 424px "Barlow Condensed"';c.fillText('#'+person.number,384,649,654)
      c.font='bold 83px Barlow';c.fillText(person.name.toUpperCase(),384,790,679)
      c.fillStyle='#ffc964';c.font='bold 60px Barlow';c.fillText('CLASS OF '+(person.inducted??person.retired),384,917)
    })
    const face=new Mesh(new PlaneGeometry(1.42,1.89),new MeshBasicMaterial({map:plaque}))
    face.position.z=.068;podium.add(face);group.add(podium)
    let start=null
    return (t,aspect)=>{
      group.visible=angle===0
      if(!group.visible)return
      start??=t
      const age=(t-start)%13
      podium.rotation.y=-.16+Math.max(0,1-age/2)*1.22
      actor.pose(t,{salute:age<4?age/4:-1,waveHello:Math.sin(Math.PI*Math.max(0,Math.min(1,(age-5)/4))),emotion:.86})
      return [vector([.86*Math.cos(age*.477),1.54,3.46-1.2*Math.sin(age*.24)]),vector([.02,1.14,-2]),Math.max(38,Math.min(87,47/aspect))]
    }
  }
  view.tourShot=(t,aspect)=>{
    const ceremony=induction?.(t,aspect)
    if(ceremony)return ceremony
    if(!walking()&&view.park.userData.preview?.moment==='rain'&&angle===0)
      return [vector([14,33,13]),vector([0,0,-19]),Math.max(65,Math.min(86,75/aspect))]
    if(angle===5&&canopyTravel(club)&&view.park.userData.preview?.weather==='storm')
      return [vector([101,169,143]),vector([0,25,-51]),Math.max(59,Math.min(86,80/aspect))]
    if(angle>=monumentAngle){
      const {x,z}=view.park.userData.focusMonument(angle-monumentAngle)
      const slide=reduced?0:Math.sin(t*.32)
      return [vector([x+.92*slide,2.1,z+7.8]),vector([x,2.12,z]),Math.max(43,Math.min(85,35/aspect))]
    }
    if(!walking())return parkCamera(view.park.userData.tour,angle,reduced?0:t,aspect)
    const now=performance.now(),dt=Math.min(.07,(now-last)/1000);last=now
    const axis=(a,b)=>Number(pressed.has(a))-Number(pressed.has(b))
    yaw+=dt*1.53*axis('arrowright','arrowleft')
    pitch=limit(pitch+dt*1.1*axis('arrowup','arrowdown'),1.49)
    if(angle===25){
      const speed=dt*(pressed.has('shift')?16:4.2),f=axis('w','s'),r=axis('d','a')
      meters+=speed*(Math.sin(yaw)*f+Math.cos(yaw)*r)+(strolling?dt*4.4:0)
      offset=limit(offset+speed*(-Math.cos(yaw)*f+Math.sin(yaw)*r),2.85)
      const bearing=yaw-meters/(circuit/(2*Math.PI))
      const pos=wayPoint(meters,offset)
      const dir=new Vector3(Math.sin(bearing)*Math.cos(pitch),Math.sin(pitch),-Math.cos(bearing)*Math.cos(pitch))
      if(document.activeElement!==station)station.value=String((Math.round(meters/circuit*8)%8+8)%8)
      return [pos,pos.clone().addScaledVector(dir,8),70]
    }
    const speed=dt*(pressed.has('shift')?40:13)
    const dir=new Vector3(Math.sin(yaw),0,-Math.cos(yaw))
    camera.addScaledVector(dir,speed*axis('w','s')).addScaledVector(new Vector3(-dir.z,0,dir.x),speed*axis('d','a'))
    camera.x=limit(camera.x,146);camera.z=Math.max(-201,Math.min(115,camera.z))
    camera.y=Math.max(1.5,Math.min(129,camera.y+speed*axis('e','q')))
    dir.multiplyScalar(Math.cos(pitch));dir.y=Math.sin(pitch)
    return [camera.clone(),camera.clone().addScaledVector(dir,12),64]
  }
  if(farm)select.innerHTML=teams.map(t=>`<option value="${t.index}">${affiliate(t.index,farm).city} · ${t.id}</option>`).join('')
  const options=root.querySelector('.tour-options')
  function atmosphere(){
    const value=name=>options.querySelector('[name='+name+']').value
    const moment=value('moment')
    const park=view.park.userData
    park.preview={moment,weather:value('weather'),year:Number(value('year')),walk:angle===25,season:value('season'),occupancy:+value('crowd'),reduced,
      celebration:{age:0,half:1,phase:'result',play:{homer:true}}}
    const roof=canopyTravel(club)
    options.querySelector('[value=rain]').disabled=!!roof
    if(roof&&moment==='rain'){
      options.querySelector('[name=moment]').value='quiet'
      options.querySelector('[name=weather]').value='storm'
      return atmosphere()
    }
    if(moment==='quiet'&&angle!==12)return park.board()
    // These snapshots never enter the scoring engine or save data.
    const away=teams.find(team=>team.id===rival(club.id))
    const homer=moment==='homer',late=moment==='tension'||moment==='playoffs'
    const hitter=club.roster[late?3:homer?2:0]
    const boxes=late?[[1,0,0,1,0,0,0,2,0],[0,2,0,0,1,0,1,0,0]]:
      [[0,0,1,0,0,0,homer?1:0],[1,0,0,0,2,0,homer?2:0]]
    park.board({teams:[away,club],hitter,pitcher:away.roster[9],on:late?[true,false,true]:[],
      heat:late?[{type:'Slider',mph:87,pitcherId:away.roster[9].id}]:[],runs:late?[4,4]:homer?[2,5]:[1,3],
      inning:late?9:7,half:1,outs:late?2:0,balls:late?3:0,strikes:late?2:0,
      phase:homer?'result':'ready',play:{homer},score:boxes.map((byInning,i)=>({byInning,pitches:i?84:late?123:91,hits:i?8:6,errors:0}))},
      moment==='rain'?'RAIN DELAY':moment==='playoffs'?'POSTSEASON':moment==='exit'?'FINAL INNING':late?'TWO OUTS   •   FULL COUNT':homer?'HOME RUN':moment==='quiet'?'':'SEVENTH INNING STRETCH')
  }
  options.onchange=e=>{
    stopGuide()
    if(e.target.name==='moment'&&e.target.value==='rain')cut(0)
    if(e.target.name==='weather'&&e.target.value==='storm'&&canopyTravel(club))cut(5)
    atmosphere()
  }
  const angleMenu=root.querySelector('[name=angle]')
  let classStops=opening?.stops,stop=0
  // Each stop is a real camera in this park. Exclude inaccessible
  // landmark, cove and affiliate angles using the populated camera menu.
  const guide=root.querySelector('[data-tour=guide]')
  const story=root.querySelector('.tour-story')
  let route=[],cursor=0,timer
  function stopGuide(){
    clearTimeout(timer)
    story.hidden=true
    route=[]
    guide.textContent='Guided tour'
    guide.setAttribute('aria-pressed','false')
  }
  function guideStop(){
    if(!root.isConnected||cursor>=route.length)return stopGuide()
    const [index,caption]=route[cursor]
    cut(index)
    story.hidden=false
    story.querySelector('small').textContent=(cursor+1)+' / '+route.length+'   ·   '+angles[index]
    story.querySelector('strong').textContent=caption
    timer=setTimeout(()=>{cursor++;guideStop()},index===13?9000:6500)
  }
  function startGuide(){
    options.open=false
    classStops=null
    const h=heritage[club.id],city=club.universeCity
    const stakes=club.customPark?.stakes??design(club.id,club.historic).stakes
    const [left,center,right]=[stakes[0],stakes[4],stakes[8]]
    const stops=[
      [13,club.city+', '+club.id+'   ·   '+district(club).name],
      [7,club.stadium+'   ·   Home of the '+club.nickname],
      [5,left+'′ to left, '+center+'′ to center, '+right+'′ to right.'],
      [11,view.park.userData.tour.site.name],
      [27,'The Lawn and the Rotunda'],
      [9,'University Chapel'],
      [19,'The cove beyond the outfield fence'],
      [2,club.affiliateLevel?club.city+'   ·   '+club.nickname:h.story],
      [24,club.affiliateLevel?club.nickname+' supporters':h.tradition],
      [29,'Founding captain   ·   #'+h.number+' '+h.legend],
      [12,city?city.year+'   ·   '+city.record+'   ·   '+city.feature:club.nickname+'   ·   '+h.slogan],
      [0,club.stadium+'   ·   '+turfCut(club)+' mowing pattern']
    ]
    const available=new Set(Array.from(angleMenu.options,o=>+o.value))
    route=stops.filter(([i])=>available.has(i))
    cursor=0
    guide.textContent='Stop tour'
    guide.setAttribute('aria-pressed','true')
    guideStop()
  }
  angleMenu.onchange=()=>{stopGuide();classStops=null;cut(+angleMenu.value);angleMenu.blur()}
  function cycleView(step){
    stopGuide()
    if(classStops?.length){
      stop=(stop+step+classStops.length)%classStops.length
      const next=classStops[stop]
      angle=monumentAngle+next.monument
      change(next.club)
      return
    }
    const views=Array.from(angleMenu.options,o=>+o.value)
    cut(views[(views.indexOf(angle)+step+views.length)%views.length])
  }
  function change(i){
    stopGuide()
    club=initial.customPark&&i===initial.index&&!old?initial:affiliate((i+teams.length)%teams.length,farm)
    const archive=root.querySelector('[data-tour="classic"]')
    archive.hidden=!!farm||!classic(club)
    if(old&&classic(club))club=classic(club)
    archive.textContent=club.historic?'Modern':'Historic'
    const available=i=>farm?[0,1,2,3,4,5,10,12,13,14,24].includes(i):i===19?harbor(club):i===26?!club.historic:[6,9,27,28].includes(i)?club.id==='VA':true
    angleMenu.innerHTML=viewGroups.map(([group,views])=>
      `<optgroup label="${group}">${views.filter(available).map(i=>`<option value="${i}">${angles[i]}</option>`).join('')}</optgroup>`
    ).join('')
    if(!available(angle))angle=1
    if(host)root.querySelector('[data-tour="host"]').textContent='Host with '+club.id
    select.value=(club.historic?'old-':'')+club.index
    light.value=time
    if(city){
      club={...club,universeCity:city(club.index)}
      root.querySelector('[name=season]').value=club.universeCity.season.toLowerCase()
      root.querySelector('[name=year]').value=String(Math.min(upgrades.length,club.universeCity.seasonNumber||1))
    }
    const members=club.universeCity?.retired?.slice().reverse()??[]
    if(members.length){
      const group=document.createElement('optgroup')
      group.label='Hall of Fame monuments'
      members.forEach((person,n)=>group.append(new Option('#'+person.number+' · '+person.name,String(monumentAngle+n))))
      angleMenu.append(group)
    }
    if(angle>=monumentAngle+members.length)angle=members.length?monumentAngle:17
    view.setPark(club,time)
    induction=club.universeCity?.honoree?stageInduction(club.universeCity.honoree):null
    guide.hidden=!!induction||!!classStops
    view.park.userData.tourSeats=true
    root.querySelector('[name=year]').disabled=!!club.historic
    atmosphere()
    root.querySelector('.tour-caption').innerHTML=`${crest(club)}
      <div><small>${club.city}, ${club.id} &nbsp; / &nbsp; ${angle===11?view.park.userData.tour.site.name:panorama(club).name}</small>
      <h1>${club.universeCity?.honoree?'Hall of Fame induction':club.stadium}</h1>
      <p>${(club.customPark?.stakes??design(club.id,club.historic).stakes).filter((_,i)=>i%2===0).map((d,j)=>['LF','LC','CF','RC','RF'][j]+' '+d+'′').join(' &nbsp; · &nbsp; ')} &nbsp; / &nbsp; ${turfCut(club)}</p></div>
      <div class="tour-wordmark">${wordmark(club)}</div>`
    cut(angle)
  }
  function cut(index){
    clear()
    const changeBoard=(angle===12)!==(index===12)
    angleMenu.value=String(index)
    if(angleMenu.selectedIndex<0)angleMenu.value='1'
    angle=+angleMenu.value
    index=angle
    if(angle===17)view.park.userData.focusMonument?.(0)
    if(changeBoard)atmosphere()
    root.classList.toggle('free-roam',walking())
    root.querySelector('.walk-nav').hidden=angle!==25
    if(angle===25){
      skywalk(view.park,club)
      yaw=1.8;pitch=-.07;meters=-8;offset=0;setWalk(false)
    }
    if(view.park.userData.walk)view.park.userData.walk.visible=angle===25
    if(view.park.userData.preview)view.park.userData.preview.walk=angle===25
    if(index===26&&options.querySelector('[name=year]').value==='1'){
      options.querySelector('[name=year]').value='4'
      atmosphere()
    }
    root.classList.toggle('tour-legend',angle===17)
    const legend=heritage[club.id]
    root.querySelector('.tour-caption p').hidden=angle===17
    view.downtownTour=angle===13||angle===14?{fly:angle===14,start:performance.now()*.001,reduced}:null
    root.classList.toggle('tour-city',angle===13)
    root.querySelector('.tour-caption h1').textContent=angle===17?'#'+legend.number+' · '+legend.legend:angle===13?district(club).name:club.stadium
    const label=root.querySelector('.tour-caption small')
    if(label)label.textContent=club.city+', '+club.id+'   /   '+(index===20?'WASD move · Drag or arrows to look · Q/E altitude · Shift sprint':index===13?'Downtown':index===11?view.park.userData.tour.site.name:panorama(club).name)
    if(angle===17)label.textContent=club.nickname+' · Founding captain · '+legend.year
    if(angle>=monumentAngle){
      const member=club.universeCity.retired.at(-1-(angle-monumentAngle))
      root.classList.add('tour-legend')
      root.querySelector('.tour-caption h1').textContent='#'+member.number+' · '+member.name
      root.querySelector('.tour-caption p').hidden=true
      label.textContent=club.nickname+' · Hall of Fame · Class of '+(member.inducted??member.retired)
    }
    for(const id of ['rally','chant'])root.querySelector('[data-tour="'+id+'"]').hidden=![0,8,23,24,25].includes(angle)||reduced
    root.classList.toggle('tour-landmark',angle>=6)
    root.classList.toggle('tour-site',angle===11)
    root.classList.toggle('tour-aerial',angle===5)
  }
  function act(action){
    if(!action)return
    if(action==='postcard'){
      const canvas=document.createElement('canvas'),source=view.renderer.domElement
      view.render(null,performance.now()*.001,0)
      const w=canvas.width=source.width,border=Math.round(w*.016),h=Math.round(source.height*(1-2*border/w))
      canvas.height=h+Math.round(w*.137)
      const c=canvas.getContext('2d')
      c.fillStyle='#f8f0db';c.fillRect(0,0,w,canvas.height)
      c.drawImage(source,border,border,w-2*border,h)
      c.fillStyle=club.primary;c.fillRect(border,h+border,w-2*border,w*.006)
      c.fillStyle='#102339';c.font='italic 900 '+w*.049+'px "Barlow Condensed"'
      c.fillText(club.stadium,border*1.6,h+w*.078,w*.7)
      c.font='700 '+w*.018+'px Barlow'
      c.fillText([club.city,club.state,angleMenu.selectedOptions[0]?.textContent,times[time]].join('  /  ').toUpperCase(),border*1.6,h+w*.113,w*.7)
      c.textAlign='right';c.fillStyle=club.primary
      c.fillText('STATE LEAGUE BASEBALL',w-border*1.6,h+w*.113,w*.24)
      c.font='900 '+w*.05+'px "Barlow Condensed"';c.fillText(club.id,w-border*1.6,h+w*.077)
      const link=document.createElement('a')
      link.download=club.id+'-'+angle+'-postcard.png';link.href=canvas.toDataURL('image/png');link.click()
      options.open=false;return
    }
    if(action==='guide')return route.length?stopGuide():startGuide()
    stopGuide()
    if(action==='prev'||action==='next')classStops=null
    if(action==='classic'){classStops=null;old=!old;return change(club.index)}
    if(action==='stroll')return setWalk(!strolling)
    if(action==='inward'||action==='outward'){
      setWalk(false)
      if(action==='inward'){yaw=0;pitch=-.31;offset=-2.82}
      else{meters=Math.round(meters/circuit*8)*circuit/8;yaw=Math.PI;pitch=.12;offset=-2.42}
      return
    }
    if(action==='chant'||action==='rally'){
      options.open=false
      return view.park.userData[action]()
    }
    if(action==='exit'||action==='host'&&host){
      window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',clear)
      if(view.park.userData.walk)view.park.userData.walk.visible=false
      view.tourShot=null;view.downtownTour=null
      view.park.userData.board()
      delete view.park.userData.preview
      view.park.userData.tourSeats=false
      view.park.userData.clearSeats?.()
      return action==='host'?host(club,time):onExit()
    }
    if(action==='prev'||action==='next')return change(club.index+(action==='prev'?-1:1))
    if(action==='prior-view'||action==='next-view')cycleView(action==='next-view'?1:-1)
  }
  function keydown(e){
    if(e.target.tagName==='SELECT'&&e.key!=='Escape')return
    if(walking()&&['w','a','s','d','q','e','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(e.key.toLowerCase())){
      pressed.add(e.key.toLowerCase());e.preventDefault();return
    }
    if(e.key==='Escape'&&options.open){options.open=false;return}
    if(e.key==='Escape'&&route.length){stopGuide();return}
    if(e.key==='Escape')act('exit')
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      cycleView(e.key==='ArrowRight'?1:-1)
    }
  }
  root.onclick=e=>act(e.target.closest('button')?.dataset.tour)
  select.onchange=()=>{
    classStops=null
    old=select.value.startsWith('old-')
    change(Number(select.value.replace('old-','')))
  }
  light.onchange=()=>{time=+light.value;change(club.index)}
  window.addEventListener('keydown',keydown)
  angle=typeof opening==='object'?monumentAngle+opening.monument:opening;change(club.index)
}

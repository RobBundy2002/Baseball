import {stances} from './batting.js'
import './settings.css'
import {pitches,repertoire,pitchDirection} from './strategy.js'
import {availableSwing} from './swing-styles.js'
import {playedTotals} from './game-history.js'
import {likenessFor} from './local-likeness.js'
import {faceControls,faceKeys,skinTones,hairColors,measurements,athleteChoices,athleteFields,gearFields} from './appearance.js'
import {gearColors} from './kits.js'
import {createPortrait} from './portrait.js'
import {brand,icon,logo} from './art.js'
import {teams,positionCodes} from './data/teams.js'
import {pronunciation,setPronunciation} from './pa.js'
import {skills,originalRoster,rosterFor,savePlayer,hasEdits} from './rosters.js'

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const controls=['Contact','Power','Speed','Fielding','Arm']
const roles=['Catcher','First base','Second base','Third base','Shortstop','Left field','Center field','Right field','Designated hitter']
const role=i=>i<9?roles[i]+' · Bats '+(i+1):i===9?'Starting pitcher':i<13?'Bench '+(i-9):'Reliever '+(i-12)
const button=(action,text,cls='',title='')=>`<button type="button" data-edit="${action}" class="${cls}" ${title?'aria-label="'+title+'" title="'+title+'"':''}>${text}</button>`
const field=(k,label,v,limit,required=true)=>`<label>${label}<input name="${k}" type="text" value="${esc(v)}" maxlength="${limit}" ${required?'required':''} autocomplete="off"></label>`
const palette=(key,title,colors,order,current)=>`<fieldset class="ed-palette">
  <legend class="ed-kicker">${title}</legend><div>
    ${order.map((id,n)=>`<input type="radio" name="${key}" value="${id}" aria-label="${title} ${n+1}" title="${title} ${n+1}" style="--chip:${colors[id]}" ${id===current?'checked':''}>`).join('')}
  </div></fieldset>`
const trackOption=(id,label,selected)=>`<option value="${esc(id)}" ${selected?'selected':''}>${esc(label)}</option>`
const choose=(key,label,person)=>'<label>'+label+'<select name="'+key+'">'+athleteChoices[key]
  .filter(v=>key!=='battingStyle'||availableSwing(person.bats,v))
  .map(v=>trackOption(v,v,person[key]===v)).join('')+'</select></label>'
const pitchFields=person=>repertoire(person).map(({name},i)=>
  '<label>Pitch '+(i+1)+'<select name="pitch'+i+'">'+pitches.map(p=>
    trackOption(p.name,p.name+' · '+p.speed+' mph · '+pitchDirection(p,person.throws),p.name===name)).join('')+'</select></label>'
).join('')+button('reset-pitches','Default pitches')+'<small>Break is shown from the mound. Selecting a pitch already in use swaps slots.</small>'
const sections=[
  ['Face & build',[['faceShape','Face shape'],['eyeColor','Eyes'],['hairStyle','Hair style'],['facialHair','Facial hair']]],
  ['Equipment',[['eyeWear','Eyewear'],['chain','Chain'],['gloveColor','Glove preset'],['batColor','Bat finish'],['guards','Batting guards'],['sleeves','Sleeves'],['cleats','Cleats']]],
  ['Motion',[['battingStyle','Swing'],['pitchingStyle','Delivery'],['armSlot','Arm slot'],['celebration','Home run'],['runningStyle','Running']]],
  ['Gear colors',[]],['Sculpt',[]]
]
const gearLabels={gloveLeather:'Glove leather',gloveLaces:'Glove laces',battingGloves:'Batting gloves',armSleeve:'Arm sleeve'}
const gearPicker=()=>'<div class="ed-gear-presets">'+button('gear-team','Club colors')+button('gear-classic','Classic leather')+button('gear-night','Blackout')+'</div>'+gearFields.map(k=>`<div class="ed-gear">
  <label>${gearLabels[k]}<input type="color" name="${k}"></label>
  ${button('auto-'+k,'Auto','','Restore default '+gearLabels[k].toLowerCase())}
  </div>`).join('')+'<p class="ed-gear-hint">Choose a color to override the equipment preset. An arm color adds a sleeve. Auto restores the preset.</p>'
const measure=(field,label,person)=>{
  const [min,max]=measurements[field]
  return '<label>'+label+'<input type="number" name="'+field+'" min="'+min+'" max="'+max+'" step="1" required value="'+person[field]+'"></label>'
}
const starts=[0,9,10,13],groups=['Batting order','Rotation','Bench','Bullpen']
const shirt=person=>`<svg viewBox="0 0 80 78" aria-hidden="true"><path d="M27 6Q40 14 53 6L69 13 79 29 65 37 60 30 60 72 20 72 20 30 15 37 1 29 11 13Z" fill="var(--team)" stroke="white" stroke-width="1.8"/>
  <path d="M28 6Q40 25 52 6M4 26L17 34M63 34L76 26M20 67H60" stroke="#0b1d32" stroke-width="3" fill="none"/>
  <text x="40" y="53" font-size="35" font-family="Barlow Condensed" fill="#071628" font-style="italic" font-weight="900" text-anchor="middle">${person.number}</text></svg>`

export function openSettings(ui,{onExit,audio,club,onImport}){
  const root=document.createElement('div')
  root.className='settings'
  ui.replaceChildren(root)
  const $=selector=>root.querySelector(selector)
  let team=club||teams[0],slot=0,person,dirty=false,busy=false,uploaded=false,revision=0,timer,pending
  if(!club)try{
    const prefs=JSON.parse(localStorage.getItem('slb:options'))
    team=teams[prefs.user?prefs.home:prefs.away]||team
  }catch{}
  let portrait,side=false,camera='Face',section=0,overrides={}
  function syncGear(){
    const fields=$('form').elements
    const colors=gearColors({gloveColor:fields.gloveColor.value,sleeves:fields.sleeves.value,...overrides},team,true)
    for(const key of gearFields){
      fields[key].value=colors[key]??team.primary
      const auto=$('[data-edit="auto-'+key+'"]')
      auto.disabled=!overrides[key]
      auto.textContent=overrides[key]?'Reset':'Auto'
    }
  }
  let frame,history=[],index=0,look
  function snapshot(){
    const data=Object.fromEntries(new FormData($('form')))
    for(const key of ['angle','volume','pronunciation','track'])delete data[key]
    return JSON.stringify({data,overrides})
  }
  function historyState(){
    $('[data-edit="undo"]').disabled=index===0
    $('[data-edit="redo"]').disabled=index===history.length-1
    dirty=history[index]!==history[0]
    $('[data-edit="cancel"]').disabled=!dirty
  }
  function record(){
    const frame=snapshot()
    if(history[index]===frame)return
    history.splice(index+1,history.length,frame)
    if(history.length>61)history.splice(1,1)
    index=history.length-1
    historyState()
  }
  function restore(step){
    const next=index+step
    if(!history[next])return
    index=next
    const saved=JSON.parse(history[index]),fields=$('form').elements
    overrides=saved.overrides
    fields.battingStyle.innerHTML=athleteChoices.battingStyle.filter(k=>availableSwing(saved.data.bats,k))
      .map(k=>trackOption(k,k,k===saved.data.battingStyle)).join('')
    for(const [key,value] of Object.entries(saved.data))if(fields[key])fields[key].value=value
    for(const key of skills)fields[key].nextElementSibling.firstElementChild.style.width=fields[key].value+'%'
    syncGear();historyState();preview()
    announce(dirty?'Unsaved player changes':'Original player restored')
  }
  function compare(){
    preview()
    if(!portrait||!look)return announce('Player preview unavailable.',true)
    const modal=document.createElement('dialog')
    const players=rosterFor(team)
    modal.className='ed-comparison'
    modal.innerHTML=`<div class="sheet"><div class="sheethead"><h2>Player comparison</h2><button type="button" data-close>Close</button></div>
      <div class="compare-pair"><div><b>Current edits</b><div class="ed-card-shot"></div></div>
      <div><select aria-label="Compare against">${players.map((p,i)=>trackOption(i,i===slot?'Original · '+p.name:p.name,i===slot)).join('')}</select><div class="ed-card-shot"></div></div></div>
      <div class="compare-stats"></div><button type="button" data-pose>Rotate both ↻</button></div>`
    root.append(modal)
    const compareWith=modal.querySelector('select'),shots=modal.querySelectorAll('.ed-card-shot')
    let turn=side
    function draw(){
      const other=players[+compareWith.value]
      for(const [i,p] of [look,other].entries()){
        // Take both portraits from the same camera without two extra WebGL contexts.
        portrait.draw(shots[i],team,p,turn,camera)
        const source=shots[i].querySelector('canvas')
        const image=document.createElement('canvas')
        image.width=source.width;image.height=source.height
        image.getContext('2d').drawImage(source,0,0)
        shots[i].replaceChildren(image)
      }
      modal.querySelector('.compare-stats').innerHTML=skills.map((k,i)=>{
        const n=Number($('form').elements[k].value)
        return '<div><b>'+n+'</b><span>'+controls[i]+'</span><b>'+other[k]+'</b></div>'
      }).join('')
    }
    compareWith.onchange=draw
    modal.querySelector('[data-pose]').onclick=()=>{turn=!turn;draw()}
    modal.querySelector('[data-close]').onclick=()=>modal.close()
    modal.onclose=()=>{modal.remove();preview()}
    modal.showModal()
    draw()
  }
  function preview(){
    cancelAnimationFrame(frame)
    const play=$('[data-edit="motion"]')
    play.hidden=!['Bat','Pitch','Run'].includes(camera)
    play.textContent='Play motion'
    const fields=$('form').elements
    const container=$('.ed-portrait')
    try{
      portrait??=createPortrait()
      look={...person,...overrides,model:fields.model.value}
      for(const k of ['skinTone','hairColor','number','height','weight',...faceKeys]){
        if(fields[k].value!==''&&fields[k].validity?.valid!==false)look[k]=Number(fields[k].value)
      }
      for(const k of ['stance','throws','bats',...Object.keys(athleteChoices)])look[k]=fields[k].value
      portrait.draw(container,team,look,side,camera)
      container.disabled=false
    }catch(error){
      console.warn('Unable to render the player preview',error)
      look=null
      container.innerHTML=shirt(person)
      container.disabled=true
    }
  }
  function setCamera(next){
    camera=next
    $('[name="angle"]').value=next
    preview()
  }
  function showSection(index){
    const invalid=$('.ed-custom:not([hidden]) input:invalid')
    if(invalid){invalid.reportValidity();return}
    section=index
    root.querySelectorAll('.ed-custom').forEach((el,i)=>el.hidden=i!==section)
    root.querySelectorAll('[data-edit^="section-"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
    setCamera(['Face','Field','Bat','Field','Face'][index])
  }
  const announce=(message,error=false)=>{
    const el=$('.ed-message')
    el.textContent=message
    el.classList.toggle('ed-error',error)
  }
  function stop(){
    audio.stop()
    clearTimeout(timer)
    $('.ed-preview')?.classList.remove('ed-playing')
  }
  function updateTracks(){
    const select=$('[name="track"]')
    const effective=audio.trackFor({...person,track:''})
    const auto=audio.tracks.find(t=>t.id===effective)
    const custom=uploaded&&person.track==='custom'
    select.innerHTML=trackOption('','Default'+(auto?' · '+auto.name:''),!person.track)+
      audio.tracks.map(t=>trackOption(t.id,t.name,t.id===person.track)).join('')+
      (uploaded?trackOption('custom','My uploaded audio',custom):'')
    $('[data-edit="remove"]').hidden=!uploaded
    $('[data-edit="upload"]').textContent=uploaded?'Replace file':'Upload audio'
    $('[data-edit="default"]').disabled=!person.track
    $('[data-edit="preview"]').disabled=!custom&&!audio.tracks.length
  }
  function render(message=''){
    root.classList.remove('is-studio')
    stop()
    const round=++revision
    const players=rosterFor(team)
    person=players[slot]
    overrides=Object.fromEntries(gearFields.map(k=>[k,person[k]||'']))
    uploaded=false
    dirty=false
    const [city,state='']=person.hometown.split(', ')
    const top=$('.ed-list')?.scrollTop||0
    root.style.setProperty('--team',team.primary)
    root.innerHTML=`<div class="ed-shell">
      <div class="ed-nav">${brand}${button('exit',icon('prev')+' Back')}</div>
      <div class="ed-heading"><div><span class="ed-kicker">Settings</span><h2>Rosters</h2></div>
        <div class="ed-club">${button('prev',icon('prev'),'','Previous club')}
        ${logo(team)}
        <select aria-label="Club" name="team">${teams.map(t=>trackOption(t.index,t.state+' '+t.nickname,t===team)).join('')}</select>
        ${button('next',icon('next'),'','Next club')}${onImport?button('import','Import / export','ed-import'):''}</div>
      </div>
      <div class="ed-grid">
        <aside class="ed-side"><div class="ed-row"><h3>Players</h3><span class="ed-kicker">${team.id} · 16</span></div>
          <div class="ed-list">${players.map((p,i)=>`${starts.includes(i)?'<span class="ed-group">'+groups[starts.indexOf(i)]+'</span>':''}
            <button type="button" data-edit="slot-${i}" aria-pressed="${i===slot}">
              <span>${positionCodes[i]}</span><b>${esc(p.name)}</b>${hasEdits(p)?'<i title="Edited" aria-label="Edited"></i>':''}<em>#${p.number}</em></button>`).join('')}
          </div>
          <select name="player" aria-label="Player">${players.map((p,i)=>trackOption(i,role(i)+' · '+p.name,i===slot)).join('')}</select>
        </aside>
        <form class="ed-card">
          <div class="ed-player">${shirt(person)}<div><span class="ed-kicker">${role(slot)} · ${esc(person.hometown)}</span><h2>${esc(person.name)}</h2></div>${button('card','Player card','ed-card-btn')}</div>
          <div class="ed-fields">
            ${field('firstName','First name',person.firstName,24)}
            ${field('lastName','Last name',person.lastName,24)}
            <label>Jersey #<input name="number" type="number" min="0" max="99" step="1" value="${person.number}" required></label>
            ${field('city','Hometown',city,42)}
            ${field('state','State or region (optional)',state,28,false)}
            <label>Player model<select name="model">${trackOption('man','Man',person.model==='man')}${trackOption('woman','Woman',person.model==='woman')}</select></label>
          </div>
          <div class="ed-fields ed-mechanics">
            ${[['bats','Bats',['R','L']],['throws','Throws',['R','L']],['stance','Stance',stances]].map(([key,label,choices])=>
              '<label>'+label+'<select name="'+key+'">'+choices.map(v=>trackOption(v,v==='L'?'Left':v==='R'?'Right':v,person[key]===v)).join('')+'</select></label>'
            ).join('')}
          </div>
          <section class="ed-look" aria-label="Appearance">
            <div class="ed-studio-head"><div><span class="ed-kicker">${team.nickname} / #${person.number}</span><h2>${esc(person.name)}</h2></div>${button('studio','Back to roster')}</div>
            <div class="ed-view"><button type="button" class="ed-portrait" data-edit="rotate" aria-label="Toggle side view of player" aria-pressed="${side}" title="Rotate preview"></button>
            <select name="angle" aria-label="Player preview">${['Face','Field','Bat','Pitch','Run'].map(v=>trackOption(v,v+' view',v===camera)).join('')}</select>${button('compare','Compare')}${button('motion','Play motion')}${button('studio','3D studio','ed-expand')}</div>
            <div class="ed-colors">
              ${palette('skinTone','Skin tone',skinTones,[6,8,1,9,4,0,2,3,5,7],person.skinTone)}
              ${palette('hairColor','Hair color',hairColors,[9,2,0,4,1,3,5,7,6,8],person.hairColor)}
              <label><span>Race or ethnicity <small>Optional · Private</small></span>
                <input name="race" maxlength="64" value="${esc(person.race)}" autocomplete="off" placeholder="Enter your own description">
              </label>
              <div class="ed-areas" role="group" aria-label="Player customization">
                ${sections.map(([title],i)=>button('section-'+i,title)).join('')}
              </div>
              ${sections.map(([title,rows],i)=>`<div class="ed-custom" aria-label="${title}" ${section===i?'':'hidden'}>
                ${i===0?measure('height','Height (in)',person)+measure('weight','Weight (lb)',person):''}
                ${i===2&&(slot===9||slot>=13)?pitchFields(person):''}
                ${i===3?gearPicker():''}
                ${i===4?faceKeys.map(k=>`<label>${faceControls[k]}<input type="range" name="${k}" min="-100" max="100" value="${person[k]||0}" ${likenessFor(team,person)?.uniform?'disabled':''}></label>`).join('')+
                (likenessFor(team,person)?.uniform?'<small>This player uses a private face scan.</small>':button('center','Reset contours')):''}
                ${rows.map(([k,label])=>choose(k,label,person)).join('')}
              </div>`).join('')}
            </div>
          </section>
          <div class="ed-skills">${skills.map((k,i)=>`<label>${controls[i]}
            <input name="${k}" type="number" min="1" max="99" step="1" value="${person[k]}" required>
            <span><i style="width:${person[k]}%"></i></span></label>`).join('')}
          </div>
          <div class="ed-row ed-actions">
            ${button('reset','Restore defaults','ed-link')}
            <div>${button('undo','Undo')}${button('redo','Redo')}${button('cancel','Discard')}<button class="primary" type="submit">Save player</button></div>
          </div>
          <div class="ed-audio">
            <div class="ed-row"><h3>Walk-up audio</h3>
              <label class="ed-volume">Volume<input name="volume" type="range" min="0" max="100" step="1" value="${Math.round(audio.volume*100)}"><output>${Math.round(audio.volume*100)}%</output></label>
            </div>
            <div class="ed-row ed-song">
              <select name="track" aria-label="Walk-up track"></select>
              ${button('preview',icon('play')+' Preview','ed-preview')}
              ${button('stop','Stop')}
              ${button('default','Default','ed-link','Use default track')}
            </div>
            <div class="ed-row ed-local">
              <input type="file" accept="audio/*" aria-label="Choose your audio" hidden>
              ${button('upload','Upload audio')}
              ${button('remove','Remove file','ed-link')}
              <p>Use your own audio, up to 25 MB. Preview up to 4.2 seconds. Music fades as the pitch starts. Audio changes save immediately on this browser.</p>
            </div>
          </div>
          <div class="ed-audio"><div class="ed-row"><h3>Announcer pronunciation</h3></div>
            <div class="ed-row ed-local">
              <input type="file" name="pronunciation" accept=".wav,audio/wav" aria-label="Full name recording" hidden>
              ${button('name-clip',pronunciation(person)?'Replace name clip':'Add name clip')}
              ${pronunciation(person)?button('clear-name','Clear recording','ed-link'):''}
              <p>Full name · WAV up to 1.7 seconds and 300 KB. Saved only in this browser, excluded from roster exports.</p>
            </div></div>
          <p role="status" class="ed-message"></p>
        </form>
      </div>
    </div>`
    root.querySelectorAll('[data-edit^="section-"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===section)))
    syncGear()
    preview()
    $('.ed-list').scrollTop=top
    history=[snapshot()];index=0;historyState()
    updateTracks()
    announce(message||'Local roster · Exhibitions use your edits. Existing seasons keep their trained ratings.')
    audio.hasUpload(person).then(exists=>{
      if(round!==revision||busy||!root.isConnected)return
      uploaded=exists
      updateTracks()
      if(!uploaded&&person.track==='custom')announce('The uploaded file is missing. Choose a track or restore the default.',true)
    }).catch(()=>{if(round===revision)announce('Audio storage is unavailable. You can still choose a built-in track.',true)})
  }

  function setTrack(track){
    stop()
    try{
      person=savePlayer(team,slot,{track})
      const row=$('[data-edit="slot-'+slot+'"]')
      if(hasEdits(person)&&!row.querySelector('i'))row.querySelector('em').insertAdjacentHTML('beforebegin','<i title="Edited" aria-label="Edited"></i>')
      else if(!hasEdits(person))row.querySelector('i')?.remove()
      announce('Walk-up track saved.')
    }catch(err){announce(err.message,true)}
    updateTracks()
  }
  function edited(){
    record()
    announce(dirty?'Unsaved player changes':'No changes')
  }
  function changePlayer(destination){
    if(destination==='exit'){
      stop()
      revision++
      cancelAnimationFrame(frame)
      portrait?.close()
      return onExit()
    }
    if(destination.startsWith('slot-')){
      slot=Number(destination.slice(5))
    }else{
      team=teams[Number(destination.slice(5))]
      slot=0
      $('.ed-list').scrollTop=0
    }
    render()
  }
  function confirm(action){
    pending=action
    const remove=action==='remove',replace=action==='replace'
    const modal=document.createElement('dialog')
    modal.className='ed-confirm'
    modal.innerHTML=`<div class="sheet"><h2>${remove?'Remove audio?':replace?'Replace audio?':'Discard edits?'}</h2>
      <p>${remove?'This deletes the local audio file for '+esc(person.name)+'.':replace?'Choosing a new file will replace the current upload for this player.':'Your unsaved player edits will be lost. Your audio settings are already saved.'}</p>
      <div class="actions">${button('stay','Cancel')}${button('accept',remove?'Remove':replace?'Choose file':'Discard','primary')}</div></div>`
    modal.oncancel=()=>{pending=null;modal.remove()}
    root.append(modal)
    modal.showModal()
  }
  function navigate(destination){
    if(dirty)return confirm(destination)
    changePlayer(destination)
  }
  async function changeFile(file){
    if(busy)return
    if(file&&file.size>25*1024*1024)return announce('Choose an audio file up to 25 MB.',true)
    stop()
    busy=true
    root.setAttribute('aria-busy','true')
    announce(file?'Checking and saving audio…':'Removing audio…')
    try{
      if(file)await audio.upload(person,file)
      else await audio.remove(person)
      uploaded=!!file
      setTrack(file?'custom':person.track==='custom'?'':person.track)
    }catch(err){announce(err.message||'Could not update audio. Try again with another file.',true)}
    finally{
      busy=false
      root.removeAttribute('aria-busy')
      updateTracks()
    }
  }
  root.oninput=e=>{
    const target=e.target
    if(faceKeys.includes(target.name)){
      edited();cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>setCamera('Face'))
    }else if(target.name==='volume'){
      audio.volume=Number(target.value)/100
      $('.ed-volume output').textContent=target.value+'%'
    }else if(target.name==='angle')return
    else if(target.closest('.ed-fields,.ed-skills,.ed-look')&&target.tagName!=='SELECT'&&target.type!=='color'){
      edited()
      if(skills.includes(target.name))target.nextElementSibling.firstElementChild.style.width=Math.max(0,Math.min(99,target.valueAsNumber||0))+'%'
    }
  }
  root.onchange=e=>{
    e.stopPropagation()
    if(e.target.closest('dialog'))return
    if(e.target.closest('.ed-fields,.ed-skills,.ed-look')&&e.target.name!=='angle')queueMicrotask(()=>{if(root.isConnected)record()})
    const input=e.target
    if(input.name==='angle')return setCamera(input.value)
    if(/^pitch[0-3]$/.test(input.name)){
      const old=JSON.parse(history[index]).data[input.name]
      for(const other of input.form.querySelectorAll('select[name^="pitch"]')){
        if(other!==input&&/^pitch[0-3]$/.test(other.name)&&other.value===input.value)other.value=old
      }
      return edited()
    }
    if(input.name==='bats'){
      const styles=input.form.elements.battingStyle
      const previous=styles.value
      styles.innerHTML=athleteChoices.battingStyle.filter(name=>availableSwing(input.value,name))
        .map(name=>trackOption(name,name,name===previous)).join('')
    }
    if(gearFields.includes(input.name)){
      overrides[input.name]=input.value
      edited()
      syncGear()
      return setCamera(input.name==='battingGloves'?'Bat':'Field')
    }
    if(input.name==='gloveColor'||input.name==='sleeves'){
      overrides[input.name==='gloveColor'?'gloveLeather':'armSleeve']=''
      syncGear()
    }
    if(['model','number','skinTone','hairColor','stance','bats','throws',...athleteFields].includes(input.name)){
      edited()
      const views={armSlot:'Pitch',chain:'Face',battingStyle:'Bat',pitchingStyle:'Pitch',runningStyle:'Run',stance:'Bat',bats:'Bat',throws:'Pitch',
        hairStyle:'Face',facialHair:'Face',faceShape:'Face',eyeColor:'Face',eyeWear:'Face',guards:'Bat',batColor:'Bat',gloveColor:'Field',
        sleeves:'Field',cleats:'Field',height:'Field',weight:'Field'}
      setCamera(views[input.name]||camera)
    }
    else if(input.name==='team'||input.name==='player'){
      const isTeam=input.name==='team',index=Number(input.value)
      input.value=isTeam?team.index:slot
      if(!busy)navigate((isTeam?'team-':'slot-')+index)
    }else if(input.name==='track'&&!busy)setTrack(input.value)
    else if(input.type==='file'&&input.files[0]){
      const file=input.files[0]
      input.value=''
      if(input.name==='pronunciation')return updateName(file)
      changeFile(file)
    }
  }
  root.onsubmit=e=>{
    e.preventDefault()
    if(busy||root.classList.contains('is-studio'))return
    const fields=e.target.elements
    const data={firstName:fields.firstName.value,lastName:fields.lastName.value,
      hometown:fields.city.value+', '+fields.state.value,number:fields.number.valueAsNumber,model:fields.model.value}
    for(const k of ['bats','throws','stance','race'])data[k]=fields[k].value
    for(const k of athleteFields)data[k]=measurements[k]?fields[k].valueAsNumber:fields[k].value
    if(fields.pitch0)data.pitchMix=Array.from({length:4},(_,i)=>fields['pitch'+i].value)
    data.skinTone=Number(fields.skinTone.value)
    data.hairColor=Number(fields.hairColor.value)
    for(const key of skills)data[key]=fields[key].valueAsNumber
    try{
      const saved=savePlayer(team,slot,{...data,...overrides})
      render(saved.name+' saved.')
    }catch(err){announce(err.message,true)}
  }
  async function updateName(file){
    if(busy||dirty)return announce('Save player changes before editing the name clip.',true)
    busy=true
    try{
      await setPronunciation(person,file)
      render(file?'Name recording saved.':'Name recording removed.')
    }catch(err){announce(err.message,true)}
    finally{busy=false}
  }
  root.onclick=async e=>{
    e.stopPropagation()
    const action=e.target.closest('button')?.dataset.edit
    if(!action||busy)return
    if(action==='reset-pitches'){
      const fields=$('form').elements
      repertoire({id:person.id}).forEach((p,i)=>{fields['pitch'+i].value=p.name})
      return edited()
    }
    if(action==='undo'||action==='redo')return restore(action==='undo'?-1:1)
    if(action==='compare')return compare()
    if(action==='name-clip')return $('input[name=pronunciation]').click()
    if(action==='clear-name')return updateName(null)
    if(action==='import'&&onImport){
      if(dirty)return announce('Save or undo your player edits before importing a roster.',true)
      stop()
      return onImport(team,()=>render('Roster imported.'))
    }
    if(action==='exit')return navigate(action)
    if(action==='prev'||action==='next')return navigate('team-'+((team.index+(action==='prev'?-1:1)+teams.length)%teams.length))
    if(action.startsWith('slot-'))return Number(action.slice(5))!==slot&&navigate(action)
    if(action.startsWith('section-'))return showSection(Number(action.slice(8)))
    if(action.startsWith('gear-')){
      const scheme={'gear-team':[team.primary,team.secondary,'#faf7ec',team.primary],
        'gear-classic':['#9d5733','#edbc7a','#fff1d8',''],'gear-night':['#191c23','#090d18','#222730','#141922']}[action]
      overrides=Object.fromEntries(gearFields.map((k,i)=>[k,scheme[i]]))
      edited();syncGear();return setCamera('Field')
    }
    if(action.startsWith('auto-')){
      const key=action.slice(5)
      overrides[key]=''
      syncGear()
      edited()
      return setCamera(key==='battingGloves'?'Bat':'Field')
    }
    if(action==='studio'){
      const full=root.classList.toggle('is-studio')
      for(const el of root.querySelectorAll('.ed-shell > :not(.ed-grid),.ed-side,.ed-card > :not(.ed-look)'))el.inert=full
      preview()
      $(full?'.ed-studio-head button':'.ed-expand').focus()
      return
    }
    if(action==='center'){
      for(const k of faceKeys)$('form').elements[k].value=0
      edited();return setCamera('Face')
    }
    if(action==='motion'){
      const play=$('[data-edit="motion"]')
      play.textContent='Restart'
      return portrait?.play(camera,()=>play.textContent='Play motion')
    }
    if(action==='card'){
      const dialog=document.createElement('dialog')
      const [ab,h,hr,rbi]=playedTotals(person)
      dialog.className='ed-collect'
      dialog.innerHTML=`<div class="ed-card-art"><header>${logo(team)}<b>${team.nickname}</b><span>#${person.number}</span></header>
        <div class="ed-card-shot"></div><strong>${esc(person.name)}</strong><small>${esc(person.hometown)} · ${positionCodes[slot]}</small></div>
        <p>Career batting · Games played here</p>
        <div class="ed-card-line">${['AVG','AB','H','HR','RBI'].map((k,i)=>'<span>'+k+'<b>'+[ab?(h/ab).toFixed(3).replace(/^0/,''):'—',ab,h,hr,rbi][i]+'</b></span>').join('')}</div>
        <button type="button">Close card</button>`
      root.append(dialog)
      dialog.onclose=()=>{dialog.remove();preview()}
      dialog.querySelector('button').onclick=()=>dialog.close()
      dialog.showModal()
      portrait?.draw(dialog.querySelector('.ed-card-shot'),team,person,false,'Face')
      return
    }
    if(action==='rotate'){
      side=!side
      $('.ed-portrait').setAttribute('aria-pressed',String(side))
      return preview()
    }
    if(action==='cancel')return render('Changes undone.')
    if(action==='reset'){
      const p=originalRoster(team)[slot],inputs=$('form').elements
      for(const k of ['firstName','lastName','number','model','skinTone','hairColor','bats','throws','stance','race',...athleteFields,...skills]){
        inputs[k].value=p[k]
        if(skills.includes(k))inputs[k].nextElementSibling.firstElementChild.style.width=p[k]+'%'
      }
      if(inputs.pitch0)repertoire(p).forEach((pitch,i)=>{inputs['pitch'+i].value=pitch.name})
      inputs.city.value=team.city
      inputs.state.value=team.id
      overrides=Object.fromEntries(gearFields.map(k=>[k,'']))
      syncGear()
      preview()
      edited()
      announce('Default profile and ratings loaded. Save player to apply.')
      return
    }
    if(action==='stop')return stop()
    if(action==='default')return setTrack('')
    if(action==='preview'){
      stop()
      const current=revision
      $('.ed-preview').classList.add('ed-playing')
      timer=setTimeout(()=>$('.ed-preview')?.classList.remove('ed-playing'),4200)
      try{await audio.preview(person)}
      catch(err){if(current===revision){stop();announce(err.message||'Unable to preview this track.',true)}}
    }
    if(action==='upload')return uploaded?confirm('replace'):$('input[type=file]').click()
    if(action==='remove')return confirm('remove')
    if(action==='stay'||action==='accept'){
      const next=pending
      pending=null
      const dialog=$('dialog')
      dialog.close()
      dialog.remove()
      if(action==='stay')return
      if(next==='replace')return $('input[type=file]').click()
      if(next==='remove')return changeFile(null)
      changePlayer(next)
    }
  }
  root.onkeydown=e=>{
    e.stopPropagation()
    if(!busy&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,dialog')){
      e.preventDefault();return restore(e.shiftKey?1:-1)
    }
    if(!busy&&e.key==='Escape'&&!$('dialog[open]')){
      if(root.classList.contains('is-studio'))$('.ed-studio-head button').click()
      else navigate('exit')
    }
  }
  render()
}

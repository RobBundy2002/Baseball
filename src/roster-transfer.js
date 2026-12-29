import {teams,isLocalStarter} from './data/teams.js'
import {rosterFor,saveRoster,validatePlayer,skills,hasEdits} from './rosters.js'
import {tracks} from './walkups.js'
import {repertoire} from './strategy.js'
import {athleteFields,athleteChoices,measurements,gearFields} from './appearance.js'

const keys=['team','slot','firstName','lastName','model','hometown','number',...skills,'track','skinTone','hairColor','bats','throws','stance',...athleteFields,...gearFields,'pitchMix']
const escapeCell=v=>'"'+String(v??'').replaceAll('"','""')+'"'
const keyMap=new Map(keys.map(k=>[k.toLowerCase(),k]))
const column=k=>keyMap.get(k.toLowerCase().replaceAll(' ',''))||
  ({name:'name',state:'team',club:'team',city:'hometown',gender:'model',jersey:'number'})[k.toLowerCase()]
const models={woman:'woman',man:'man',girl:'woman',boy:'man',female:'woman',male:'man',f:'woman',m:'man',w:'woman'}

export function rosterCsv(selected=null,localOnly=false){
  const rows=[keys.join(',')]
  for(const team of selected?[selected]:teams){
    rosterFor(team).forEach((p,i)=>{
      if(localOnly?!isLocalStarter(team,i):!selected&&!hasEdits(p))return
      const values={...p,team:team.id,slot:i+1,track:p.track==='custom'?'':p.track}
      if(i===9||i>=13)values.pitchMix=repertoire(p).map(pitch=>pitch.name).join('|')
      rows.push(keys.map(k=>escapeCell(values[k])).join(','))
    })
  }
  return rows.join('\r\n')
}

function cells(line,sep){
  const result=[]
  let value='',quoted=false
  for(let i=0;i<line.length;i++){
    const c=line[i]
    if(c==='"'){
      if(quoted&&line[i+1]==='"'){value+='"';i++}
      else quoted=!quoted
    }else if(c===sep&&!quoted){result.push(value.trim());value=''}
    else value+=c
  }
  if(quoted)throw Error('Close the quotation marks around each field.')
  return [...result,value.trim()]
}

export function prepareImport(text,defaultTeam){
  if(text.length>500000)throw Error('Choose a roster under 500 KB.')
  const lines=text.trim().split(/\r?\n/).filter(l=>l.trim())
  if(!lines.length)throw Error('Paste names or choose a CSV first.')
  const sep=lines[0].includes('\t')?'\t':','
  const header=cells(lines[0],sep).map(column)
  const labeled=header.includes('name')||header.includes('firstName')
  const columns=labeled?header:['name','team','model','hometown','number']
  if(labeled)lines.shift()
  if(columns.some(c=>typeof c!=='string')||new Set(columns).size!==columns.length)throw Error('Check the column names against an exported roster.')
  if(!lines.length||lines.length>800)throw Error('Include between 1 and 800 players.')
  const groups=new Map(),entries=[]
  lines.forEach((line,i)=>{
    try{
      const parts=cells(line,sep)
      if(parts.length>columns.length)throw Error('Too many columns. Put quotes around a hometown that includes a comma.')
      const input=Object.fromEntries(columns.map((k,j)=>[k,parts[j]||'']))
      const name=input.team?.toLowerCase()
      const team=!name?defaultTeam:teams.find(t=>[t.id,t.state,t.nickname].some(v=>v.toLowerCase()===name))
      if(!team)throw Error('Use a state or its two-letter code.')
      if(!groups.has(team))groups.set(team,{team,before:rosterFor(team),patches:new Array(16).fill(null)})
      const group=groups.get(team)
      const slot=input.slot?Number(input.slot)-1:group.patches.indexOf(null)
      if(!Number.isInteger(slot)||slot<0||slot>=16||group.patches[slot])throw Error('Choose an unused slot from 1 to 16 for '+team.state+'.')
      if(input.name){
        const [first,...rest]=input.name.split(/\s+/)
        input.firstName=first;input.lastName=rest.join(' ')
      }
      if(!input.firstName||!input.lastName)throw Error('Provide first and last names.')
      const patch={firstName:input.firstName,lastName:input.lastName}
      if(input.model){
        const model=models[input.model.toLowerCase()]
        if(typeof model!=='string')throw Error('Use man or woman as the player model.')
        patch.model=model
      }
      for(const k of [...skills,'number','skinTone','hairColor',...Object.keys(measurements)])if(input[k])patch[k]=Number(input[k])
      for(const k of ['bats','throws','stance',...Object.keys(athleteChoices)])if(input[k])patch[k]=input[k]
      for(const k of gearFields)if(k in input)patch[k]=input[k]
      if(input.pitchMix)patch.pitchMix=input.pitchMix.split('|').map(name=>name.trim())
      if(input.hometown)patch.hometown=input.hometown
      if('track' in input){
        if(input.track&&!tracks.some(t=>t.id===input.track))throw Error('Unknown walk-up track.')
        patch.track=input.track
      }
      group.patches[slot]=validatePlayer(patch)
      entries.push({team,slot,patch:group.patches[slot]})
    }catch(e){throw Error('Player '+(i+1)+' · '+e.message)}
  })
  for(const {team,before,patches} of groups.values()){
    const used=new Set()
    before.forEach((p,i)=>{
      const number=patches[i]?.number??p.number
      if(used.has(number))throw Error(team.state+' has two players wearing #'+number+'. Change one or leave the number blank.')
      used.add(number)
    })
  }
  return {entries,groups}
}

export function applyImport(plan){
  const written=[]
  try{
    for(const group of plan.groups.values()){
      saveRoster(group.team,group.patches)
      written.push(group)
    }
  }catch(error){
    for(const g of written.reverse())saveRoster(g.team,g.before)
    throw error
  }
}

export function transferRoster(team,onSaved){
  const modal=document.createElement('dialog')
  modal.className='transfer'
  document.body.append(modal)
  const localCount=teams.reduce((total,club)=>total+club.roster.filter((_,i)=>isLocalStarter(club,i)).length,0)
  modal.innerHTML=`<div class="sheet">
    <div class="sheethead"><h2>Roster files</h2><button class="close" aria-label="Close">×</button></div>
    <p>Paste one full name per line for ${team.state}. For multiple teams, use name, state, model, hometown and jersey number in that order. Only the name is required.</p>
    <textarea aria-label="Roster data" rows="6" maxlength="500000" placeholder="Casey Ellis, VA, woman, Charlottesville&#10;Evan Kim, WA, man, Seattle"></textarea>
    <p>Rows fill slots 1–16 on each team. Slots 1–9 bat, 10 starts on the mound, 11–13 are bench players and 14–16 are relievers. Include a slot column to target specific players.</p>
    <input type="file" accept=".csv,.tsv,.txt" hidden>
    <div class="actions"><button data-cmd="load">Choose file</button><button data-cmd="preview" class="primary">Review changes</button></div>
    <p role="status"></p><div class="changes"></div>
    <div class="actions"><button data-cmd="apply" class="primary" hidden>Save roster</button></div>
    <h3>Export CSV</h3><p>Keep your roster private or move it between browsers. Personal audio files stay on this device. Reattach them after importing.</p>
    <div class="actions"><button data-cmd="team">Download ${team.id} roster</button><button data-cmd="all">Download all edited players</button></div>
    ${localCount?`<p>Private roster · ${localCount} local starters with their names, appearance and ratings. Only send this file to people you trust.</p><div class="actions"><button data-cmd="private">Download ${localCount} private players</button></div>`:''}
  </div>`
  const find=q=>modal.querySelector(q),area=find('textarea'),file=find('input')
  const status=find('[role=status]'),changes=find('.changes'),save=find('[data-cmd=apply]')
  let plan
  function clear(){plan=null;save.hidden=true;changes.replaceChildren();status.textContent=''}
  area.oninput=clear
  modal.onclose=()=>modal.remove()
  find('.close').onclick=()=>modal.close()
  file.onchange=async()=>{
    const f=file.files[0]
    if(!f)return
    clear()
    if(f.size>500000){status.textContent='Choose a roster under 500 KB.';return}
    area.value=await f.text()
    file.value=''
  }
  modal.onclick=e=>{
    const cmd=e.target.dataset.cmd
    try{
      if(cmd==='load')file.click()
      if(cmd==='team'||cmd==='all'||cmd==='private'){
        const csv=rosterCsv(cmd==='team'?team:null,cmd==='private')
        if(!csv.includes('\n')){status.textContent='There are no edited players to export.';return}
        const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
        const link=document.createElement('a')
        link.href=url;link.download='SLB-'+(cmd==='team'?team.id:cmd==='private'?'private':'custom')+'-roster.csv';link.click()
        setTimeout(()=>URL.revokeObjectURL(url),30000)
      }
      if(cmd==='preview'){
        clear()
        plan=prepareImport(area.value,team)
        for(const {team,slot,patch} of plan.entries){
          const old=plan.groups.get(team).before[slot]
          const row=document.createElement('div')
          row.textContent=team.id+' · '+(slot+1)+'  '+old.name+' → '+patch.firstName+' '+patch.lastName+
            ' · #'+(patch.number??old.number)+' · '+(patch.model??old.model)+' · '+(patch.hometown??old.hometown)
          const changed=Object.keys(patch).filter(k=>patch[k]!==old[k]&&!['firstName','lastName','number','model','hometown'].includes(k))
          if(changed.length){
            const more=document.createElement('details'),summary=document.createElement('summary')
            summary.textContent=changed.length+' additional changes'
            more.append(summary)
            for(const k of changed){
              const item=document.createElement('div')
              item.textContent=k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())+' · '+(old[k]===''?'Default':old[k])+' → '+(patch[k]===''?'Default':patch[k])
              more.append(item)
            }
            row.append(more)
          }
          changes.append(row)
        }
        status.textContent='Review '+plan.entries.length+' player changes before saving on this browser.'
        save.hidden=false;save.scrollIntoView({block:'nearest'})
      }
      if(cmd==='apply'&&plan){applyImport(plan);modal.close();onSaved()}
    }catch(err){status.textContent=err.message}
  }
  modal.showModal()
}

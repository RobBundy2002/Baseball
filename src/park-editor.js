import {teams} from './data/teams.js'
import {fence,bearing,bayAngle} from './data/parks.js'
import {seating,rearRail} from './video-wall.js'
import {customPark} from './events.js'
import {parkDesign} from './park-file.js'
import {turfCuts} from './turf.js'
import './park-editor.css'

export const catalog=[
  ['upper','Grandstand','stands seats upper deck seating stadium fans'],
  ['lower','Bleachers','stands lower seats seating fans open'],
  ['pine','Pine grove','greenery trees forest spruce evergreen'],
  ['oak','Shade trees','greenery oak maple forest bushes garden'],
  ['ivy','Ivy terrace','greenery hedge wall bushes plants garden'],
  ['palm','Palm grove','tropical beach greenery palms trees garden'],
  ['garden','Flower garden','plants flowers greenery planters terrace garden'],
  ['city','City skyline','cities downtown skyscrapers new york tower buildings'],
  ['mill','Brick warehouse','city cities buildings factory lofts mill'],
  ['mascot','Mascot stage','team mascots animal statue'],
  ['number','Retired number','jersey numbers sign banner honor'],
  ['sign','Marquee','sign billboard lettering name ad'],
  ['flag','Team flag','pennant banner flags'],
  ['paint','Grass lettering','outfield grass paint number numbers word logo']
]
const cuts=['Left','Left center','Center','Right center','Right','Wall height']
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const escape=v=>String(v).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';')
const labelFor=k=>catalog.find(([id])=>id===k)?.[1]
export function spot(team,type,x,z){
  if(type==='paint'){
    const a=clamp(Math.atan2(x,-z),-.55,.55),r=clamp(Math.hypot(x,z),52,fence(team,a)-19)
    return {x:Math.round(Math.sin(a)*r),z:-Math.round(Math.cos(a)*r)}
  }
  const target=clamp(Math.atan2(x,-z)/bayAngle+12,0,23.99)
  const {open,terrace}=seating(team)
  const bays=Array.from({length:24},(_,i)=>i).filter(i=>!open.has(i)&&i!==terrace)
  const bay=bays.sort((a,b)=>Math.abs(a+.5-target)-Math.abs(b+.5-target))[0]
  return {bay}
}
export function editor({open,select,clubs,row,button,back,previous,initial,importDesign}){
  const d=previous||{team:initial,name:'Union Field',distances:[325,375,405,375,325],height:9,seats:'#24445d',cut:turfCuts[0]}
  let items=d.items||[],active=-1,tool='pine',undo=[]
  open('<div class="pe-layout"><div><div class="pe-title"><b>Outfield plan</b><span id="pe-count"></span></div>'+
    '<svg id="pe-map" viewBox="-164 -181 328 198" role="img" aria-label="Click to place a park feature"></svg>'+
    '<p id="pe-tip" aria-live="polite"></p><div class="pe-tools">'+
    '<button type="button" id="pe-new">Place another</button><button type="button" id="pe-remove">Remove</button><button type="button" id="pe-undo">Undo</button></div>'+
    '<div id="pe-list"></div></div><div><label>Find a feature<input id="pe-search" type="search" placeholder="Try trees, city, stands…" autocomplete="off"></label>'+
    '<div id="pe-tools" class="pe-tools"></div><label id="pe-caption">Lettering<input id="pe-label" maxlength="16" value="42"></label>'+
    '<label id="pe-size-row">Scale<input id="pe-size" type="range" min="70" max="140" step="10" value="100"></label>'+
    '<div class="pe-coordinates"><label>Left to right<input id="pe-x" type="range" min="-120" max="120" value="-55"></label><button type="button" id="pe-add">Place</button></div></div></div>'+
    '<details class="pe-settings"><summary>Field, seating and host city</summary><div class="ev-seeds"><label>Park name<input id="ev-name" maxlength="32"></label>'+
    select('Host city','club',clubs,d.team)+select('Mowing pattern','cut',turfCuts.map(x=>[x,x]),d.cut)+'<label>Seats<input type="color" id="ev-seats"></label>'+
    cuts.map((name,i)=>'<label><span>'+name+' · <output></output></span><input type="range" id="ev-d'+i+'" min="'+[295,340,365,340,295,6][i]+'" max="'+[365,410,435,410,365,30][i]+'" value="'+(d.distances[i]??d.height)+'"></label>').join('')+
    '</div></details><div class="pe-tools"><button id="pe-export" type="button">Download park</button><label>Open park file <input id="pe-import" type="file" accept=".json"></label></div>'+row(button('host','Play here',true),button('tour','Tour park'),button('save','Save design'),back()))
  const $=id=>document.getElementById(id),svg=$('pe-map')
  $('ev-name').value=d.name;$('ev-seats').value=d.seats
  const design=()=>({name:$('ev-name').value.trim(),team:+$('ev-club').value,cut:$('ev-cut').value,seats:$('ev-seats').value,
    height:+$('ev-d5').value,distances:cuts.slice(0,5).map((_,i)=>+$('ev-d'+i).value),items})
  const validate=data=>parkDesign(data,catalog.map(([key])=>key))
  $('pe-export').onclick=()=>{
    try{
      const file=JSON.stringify({format:'slb-park-1',design:validate(design())},null,2)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([file],{type:'application/json'}))
      link.download='stadium-'+teams[design().team].id+'.json'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    }catch(e){$('pe-tip').textContent=e.message}
  }
  $('pe-import').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{
      if(file.size>32768)throw Error()
      const record=JSON.parse(await file.text())
      if(record.format!=='slb-park-1')throw Error()
      const clean=validate(record.design)
      if(!svg.isConnected)return
      importDesign(clean)
      $('pe-tip').textContent='Design loaded. Save to replace the local design.'
    }catch{if(svg.isConnected)$('pe-tip').textContent='Choose a valid State League Baseball park file.'}
  }
  const team=()=>customPark(teams[+$('ev-club').value],{...design(),name:'Field'})
  const point=(t,i)=>{const a=bearing(i),r=fence(t,a);return [Math.sin(a)*r,-Math.cos(a)*r]}
  const rail=(t,i)=>{const [x,,z]=rearRail(t,i);return [x,z]}
  const mark=(t,item)=>{
    if(item.type==='paint')return [item.x,item.z]
    const l=rail(t,item.bay),r=rail(t,item.bay+1)
    return [(l[0]+r[0])/2,(l[1]+r[1])/2]
  }
  const matches=(row,q)=>q.toLowerCase().trim().split(/\s+/).every(word=>row.join(' ').toLowerCase().includes(word))
  function tools(){
    const q=$('pe-search').value.trim().toLowerCase()
    const choices=catalog.filter(row=>matches(row,q))
    $('pe-tools').innerHTML=choices.map(([id,label])=>'<button type="button" data-type="'+id+'" aria-pressed="'+(id===tool)+'">'+label+'</button>').join('')||'No matches. Try pine or sign.'
    $('pe-caption').hidden=!['sign','paint','number'].includes(tool)
    $('pe-size-row').hidden=['upper','lower'].includes(tool)
  }
  function draw(){
    const t=team(),marks=Array.from({length:25},(_,i)=>point(t,i))
    const {open,terrace}=seating(t)
    document.querySelectorAll('.pe-settings output').forEach((o,i)=>o.value=(design().distances[i]??design().height)+' ft')
    const lines=marks.slice(0,-1).map((p,i)=>'<polygon points="'+[p,marks[i+1],rail(t,i+1),rail(t,i)].join(' ')+'" fill="'+(open.has(i)||i===terrace?'#364552':'#456987')+'" stroke="#102436" stroke-width=".65"/>').join('')
    const dots=items.map((item,i)=>{
      const [x,z]=mark(t,item)
      return '<g data-item="'+i+'" transform="translate('+x+' '+z+')"><circle r="4.4" fill="'+(active===i?'#ffe08b':'#effffe')+'"/><text text-anchor="middle" y="2.1" font-size="5.5" font-weight="800" fill="#122335">'+(i+1)+'</text></g>'
    }).join('')
    svg.innerHTML='<defs><pattern id="pe-grass" width="18" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="18" height="10" fill="#2a7259"/><rect width="9" height="10" fill="#337d62"/></pattern></defs>'+
      '<polygon points="0,0 '+marks.join(' ')+'" fill="url(#pe-grass)" stroke="#efce96" stroke-width="1.4"/>'+lines+
      '<path d="M0 0l-19.4 -19.4 19.4 -19.4 19.4 19.4Z" fill="#bf8858" stroke="white"/><circle cy="-18" r="2.5" fill="#fff3da"/>'+dots
    $('pe-count').textContent=items.length+' / 24'
    $('pe-tip').textContent=(active<0?'Place ':'Move ')+labelFor(tool)+(tool==='paint'?' on the grass.':' by clicking a blue section. Dark sections stay clear for signs and sightlines.')
    $('pe-list').innerHTML=items.map((item,i)=>'<button type="button" data-item="'+i+'" aria-pressed="'+(active===i)+'">'+(i+1)+' · '+labelFor(item.type)+(item.label?' · '+escape(item.label):'')+'</button>').join('')
    $('pe-add').disabled=!catalog.some(row=>row[0]===tool&&matches(row,$('pe-search').value))
    if($('pe-add').disabled)$('pe-tip').textContent='No matching feature. Try trees, city, or numbers.'
    $('pe-remove').disabled=active<0;$('pe-undo').disabled=!undo.length
    tools()
  }
  function choose(type){
    active=-1;tool=type
    $('pe-label').value=type==='number'?'42':teams[+$('ev-club').value].id
    draw()
  }
  function selectItem(i){
    active=i;const item=items[i];tool=item.type
    $('pe-search').value='';$('pe-label').value=item.label||'';$('pe-size').value=item.scale*100
    $('pe-x').value=mark(team(),item)[0];draw()
  }
  function place(x,z){
    if(!$('pe-tools').querySelector('[aria-pressed=true]')){$('pe-tip').textContent='Choose a matching feature first.';return}
    const pos=spot(team(),tool,x,z)
    if(active<0&&items.length>=24){$('pe-tip').textContent='Remove a feature to free a slot.';return}
    if(pos.bay!=null&&items.some((item,i)=>item.bay===pos.bay&&i!==active)){
      $('pe-tip').textContent='This section is occupied. Select its marker to edit or choose another section.';return
    }
    undo.push(items.slice())
    const label=$('pe-caption').hidden?'':$('pe-label').value.trim().slice(0,16)
    const item={type:tool,...pos,scale:+$('pe-size').value/100,label}
    if(active<0)items.push(item);else items[active]=item
    active=-1;draw()
  }
  $('pe-search').oninput=()=>{
    const q=$('pe-search').value.trim().toLowerCase()
    const match=catalog.find(row=>matches(row,q))
    if(q&&match)choose(match[0]);else draw()
  }
  $('pe-tools').onclick=e=>{if(e.target.dataset.type)choose(e.target.dataset.type)}
  $('pe-list').onclick=e=>{if(e.target.dataset.item!=null)selectItem(+e.target.dataset.item)}
  svg.onclick=e=>{
    const i=e.target.closest('[data-item]')?.dataset.item
    if(i!=null)return selectItem(+i)
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    place(p.x,p.y)
  }
  $('pe-add').onclick=()=>place(+$('pe-x').value,-105)
  $('pe-undo').onclick=()=>{if(undo.length){items=undo.pop();active=-1;draw()}}
  $('pe-new').onclick=()=>choose(tool)
  $('pe-remove').onclick=()=>{if(active>=0){undo.push(items.slice());items.splice(active,1);active=-1;draw()}}
  for(const id of ['pe-size','pe-label'])$(id).onchange=()=>{
    if(active<0)return
    undo.push(items.slice());items[active]={...items[active],scale:+$('pe-size').value/100,label:$('pe-caption').hidden?'':$('pe-label').value.trim()};draw()
  }
  document.querySelector('.pe-settings').oninput=()=>{
    const t=team()
    items=items.map(item=>item.type==='paint'?{...item,...spot(t,item.type,item.x,item.z)}:item)
    draw()
  }
  let host=$('ev-club').value
  $('ev-club').onchange=()=>{
    const t=team(),reserved=seating(t)
    // Preserve designs when the host's scoreboard occupies a different section.
    const taken=new Set([...reserved.open,reserved.terrace])
    const available=Array.from({length:24},(_,i)=>i).filter(i=>!taken.has(i))
    const count=items.filter(item=>item.bay!=null).length
    if(count>available.length){
      $('ev-club').value=host
      draw();$('pe-tip').textContent='This park has room for '+available.length+' sections. Remove '+(count-available.length)+' features first.'
      return
    }
    const occupied=new Set(items.filter(item=>!taken.has(item.bay)).map(item=>item.bay))
    const spare=available.filter(i=>!occupied.has(i))
    items=items.map(item=>{
      if(item.type==='paint')return {...item,...spot(t,item.type,item.x,item.z)}
      if(!taken.has(item.bay))return item
      spare.sort((a,b)=>Math.abs(a-item.bay)-Math.abs(b-item.bay))
      return {...item,bay:spare.shift()}
    })
    host=$('ev-club').value;active=-1;undo=[];draw()
  }
  draw();return design
}

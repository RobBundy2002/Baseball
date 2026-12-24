import {stations} from './network.js'
export const commands={
  ' ':'Swing / Pitch / Chase',x:'Power swing',b:'Bunt',e:'Steal',z:'Shorten lead',c:'Lead / Check swing / Relay',k:'Pickoff',
  w:'Up / Advance',a:'Left / Return',s:'Down / Hold',d:'Right / Double steal',q:'Switch player',shift:'Dive',j:'Jump',
  1:'Pitch 1 / First',2:'Pitch 2 / Second',3:'Pitch 3 / Third',4:'Pitch 4 / Home',
  f:'Alignment / Runner camera',r:'Replay',t:'Substitution',p:'Pause'
}
const defaults={station:'Auto',presentation:'Full',quality:'Auto',camera:'Broadcast',adaptive:false,announcer:true,pad:true,bindings:{}}
const storage='slb:controls:1'
export function preferences(){
  try{return {...defaults,...JSON.parse(localStorage.getItem(storage))}}catch{return {...defaults}}
}
export function persist(options){
  try{localStorage.setItem(storage,JSON.stringify(options))}catch{}
}
const aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
export const binding=(options,k)=>options.bindings[k]||k
export function command(options,input){
  const key=input.toLowerCase()
  return Object.keys(commands).find(k=>binding(options,k)===key)||aliases[key]||(key==='escape'?key:null)
}
export function remap(options,action,key){
  if(!Object.hasOwn(commands,action)||!/^([a-z0-9 ]|shift)$/.test(key))return false
  const old=binding(options,action)
  const occupied=command(options,key)
  options.bindings={...options.bindings,[action]:key}
  if(occupied&&occupied!==action)options.bindings[occupied]=old
  return true
}
export function padState(pad){
  const held=new Set()
  if(!pad||pad.mapping!=='standard')return held
  const buttons=[' ','x','b','q','shift','e','z','c','r','p','k','f','2','4','3','1']
  for(let i=0;i<buttons.length;i++)if(pad.buttons[i]?.pressed)held.add(buttons[i])
  const [x,y]=pad.axes
  if(Math.abs(x)>.22)held.add(x<0?'a':'d')
  if(Math.abs(y)>.22)held.add(y<0?'w':'s')
  return held
}

export function controlsMarkup(options){
  const select=(name,items)=>'<select data-setting="'+name+'">'+items.map(s=>'<option '+(s===options[name]?'selected':'')+'>'+s+'</option>').join('')+'</select>'
  const toggle=(key,label)=>'<label><input type="checkbox" data-setting="'+key+'" '+(options[key]?'checked':'')+'>'+label+'</label>'
  return '<div class="play-options"><div class="preferences"><label>Graphics '+select('quality',['Auto','Performance','High'])+'</label>'+
    '<label>Camera '+select('camera',['Broadcast','Behind plate','Wide','Tight'])+'</label><label>TV network '+select('station',stations)+'</label><label>Pregame '+select('presentation',['Full','Abbreviated','Instant'])+'</label></div>'+
    '<div class="toggles">'+toggle('adaptive','Adaptive difficulty')+toggle('announcer','Announcer')+toggle('pad','Controller')+'</div>'+
    '<h3>Xbox &amp; PlayStation</h3><p>Use the left stick to aim, move or run. The D-pad selects pitches and bases in diamond order. A / Cross swings, pitches or chases. B / Circle swings for power. X / Square bunts. Y / Triangle switches players.</p>'+
    '<p>LB dives, RB steals, and the triggers adjust your lead. Click the left stick for a pickoff or the right stick to shift. View / Create replays. Start / Options pauses or resumes.</p>'+
    '<h3>Keyboard</h3><p>Choose a command and press a letter, number, Shift or Space. Used keys swap places. Escape cancels.</p><div class="bindings">'+
    Object.keys(commands).map(k=>'<button data-bind="'+k+'"><span>'+commands[k]+'</span><kbd>'+keyName(binding(options,k))+'</kbd></button>').join('')+
    '</div><button data-action="reset-keys">Restore default keys</button></div>'
}
export const keyName=k=>k===' '?'Space':k.toUpperCase()

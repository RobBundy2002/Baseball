import {stations} from './network.js'
export const commands={
  ' ':'Swing / Pitch / Chase',x:'Power swing',b:'Bunt',e:'Steal / Turn two',z:'Shorten lead / Cancel throw',c:'Lead / Check swing / Relay',k:'Pickoff',
  w:'Up / Advance',a:'Left / Return',s:'Down / Hold',d:'Right / Double steal',q:'Switch player',shift:'Dive',j:'Jump',
  1:'Pitch 1 / First',2:'Pitch 2 / Second',3:'Pitch 3 / Third',4:'Pitch 4 / Home',
  f:'Alignment / Runner camera',r:'Replay',t:'Substitution',p:'Pause'
}
const defaults={station:'Auto',presentation:'Full',hints:false,autoReplay:false,pureBroadcast:false,showVelocity:false,bugScale:'100%',markBases:false,hideCards:false,uiScale:'100%',captionSize:'100%',quality:'Auto',camera:'Broadcast',adaptive:false,announcer:true,pad:true,bindings:{}}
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

export function controlsMarkup(options,music=1){
  const select=(name,items)=>'<select data-setting="'+name+'">'+items.map(s=>'<option '+(s===options[name]?'selected':'')+'>'+s+'</option>').join('')+'</select>'
  const toggle=(key,label)=>'<label><input type="checkbox" data-setting="'+key+'" '+(options[key]?'checked':'')+'>'+label+'</label>'
  const fader=(name,label,value)=>'<label>'+label+'<input type="range" min="0" max="100" data-level="'+name+'" value="'+value+'"><output>'+value+'%</output></label>'
  return '<div class="play-options"><section><h3>Picture &amp; broadcast</h3><div class="preferences"><label>Graphics '+select('quality',['Auto','Performance','High'])+'</label>'+
    '<label>Camera '+select('camera',['Broadcast','Behind plate','Wide','Tight'])+'</label><label>Scorebug size '+select('bugScale',['90%','100%','110%','120%'])+'</label><label>TV network '+select('station',stations)+'</label><label>Pregame '+select('presentation',['Full','Abbreviated','Instant'])+'</label></div>'+
    '<div class="toggles">'+toggle('pureBroadcast','Pure Broadcast')+toggle('hideCards','Hide player cards')+toggle('showVelocity','Pitch velocity')+toggle('autoReplay','Automatic replays and postgame highlights')+'</div></section><section><h3>Audio</h3><div class="mixers">'+toggle('announcer','Announcer')+
    fader('commentary','Booth &amp; PA',options.commentary??100)+fader('crowd','Crowd',options.crowd??100)+fader('tracks','Walk-up music',Math.round(music*100))+'</div></section>'+
    '<section><h3>Accessibility</h3><div class="toggles">'+toggle('quiet','Reduce interface motion')+toggle('markBases','Patterned bases and outs')+toggle('contrast','High contrast')+toggle('largeText','Larger text')+'</div><div class="preferences"><label>Interface size '+select('uiScale',['90%','100%','110%','120%'])+'</label><label>Interview subtitles '+select('captionSize',['100%','125%','150%','175%'])+'</label></div></section>'+
    '<section><h3>Controls &amp; difficulty</h3><div class="toggles">'+toggle('adaptive','Adaptive difficulty')+toggle('pad','Controller')+toggle('hints','On-screen control hints')+'</div>'+
    '<details><summary>Xbox &amp; PlayStation</summary><p>Use the left stick to aim, move or run. The D-pad selects pitches and bases in diamond order. A / Cross swings, pitches or chases. B / Circle swings for power. X / Square bunts. Y / Triangle switches players.</p>'+
    '<p>LB dives, RB steals, and the triggers adjust your lead. Click the left stick for a pickoff or the right stick to shift. View / Create replays. Start / Options pauses or resumes.</p></details>'+
    '<details><summary>Advanced plays to practice</summary><p>With runners on first and second, switch focus before advancing. Release Advance before the bag to stop, or hold it to round the bag.</p><p>On a deep drive, choose Cutoff and queue Home. Once the outfielder releases the ball, queue Second to redirect the relay and catch a trailing runner.</p><p>At the plate, try meeting an inside pitch out front. For an outside pitch, wait a fraction longer to drive the ball the other way.</p></details>'+
    '<h3>Keyboard</h3><p>Choose a command and press a letter, number, Shift or Space. Used keys swap places. Escape cancels.</p><div class="bindings">'+
    Object.keys(commands).map(k=>'<button data-bind="'+k+'"><span>'+commands[k]+'</span><kbd>'+keyName(binding(options,k))+'</kbd></button>').join('')+
    '</div><button data-action="reset-keys">Restore default keys</button></section></div>'
}
export const keyName=k=>k===' '?'Space':k.toUpperCase()

import {teams,positionCodes} from './data/teams.js'
import {rosterFor} from './rosters.js'
import {logo} from './art.js'
import {editor} from './park-editor.js'
import {chapter,paths,pathLevel,stages,pathGame,creditPath,newPath,customPark,competition,nextFixture,eventTeam,simulateEvent,advanceEvent,pool,draft} from './events.js'
import './events.css'

const titles={trip:'50-state road trip',path:'Road to Glory',post:'Postseason',cup:'Tournament',heritage:'Vintage seasons',manager:'Manager mode',park:'Park designer',draft:'Fantasy draft'}
const intro={trip:'Play in every park with one club. Finish with a homecoming.',path:'Hit, pitch, play both ways or lock a position.',post:'Eight clubs. Three best-of-three rounds.',cup:'Choose 4, 8 or 16 clubs for single elimination.',heritage:'A six-club pennant race at historic parks.',manager:'Call strategy while the CPU plays.',park:'Shape the outfield and host a game.',draft:'Four clubs. Ten rounds. One champion.'}
const key=k=>'slb:events:v1:'+k
function load(k){try{return JSON.parse(localStorage.getItem(key(k)))}catch{return null}}
function save(k,data){
  try{localStorage.setItem(key(k),JSON.stringify(data));return true}catch{return false}
}
const options=(rows,value)=>rows.map(([id,label])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+label+'</option>').join('')
const select=(label,id,rows,value)=>'<label>'+label+'<select id="ev-'+id+'">'+options(rows,value)+'</select></label>'
const clubs=teams.map(t=>[t.index,t.state+' · '+t.nickname])
const number=id=>Number(document.querySelector('#ev-'+id).value)
const text=id=>document.querySelector('#ev-'+id).value
const club=(i)=>teams[i].nickname
const tile=i=>'<span class="ev-club">'+logo(teams[i])+club(i)+'</span>'
const row=(...items)=>'<div class="ev-row">'+items.join('')+'</div>'
const innings=()=>select('Innings','length',[1,3,5,7,9].map(n=>[n,n]),3)
const roleStats=c=>(c.role==='closer'?(c.totals.sv||0)+' SV · '+(c.totals.bs||0)+' BS · ':'')+c.games+' games · '+c.xp+' XP · '+(c.totals.so||0)+' K · '+(c.totals.h||0)+' H · '+(c.totals.po||0)+' putouts'
export function completeEvent(g){
  const m=g.opts.mode
  if(m.kind==='manager'||m.kind==='park')return m.label
  const s=load(m.kind)
  if(!s||m.id!==s.id)return 'Session replaced · Result not recorded'
  let result
  if(m.kind==='trip'){
    if(m.round!==s.log.length)return 'Already recorded'
    const won=g.runs[g.opts.user]>g.runs[1-g.opts.user]
    s.log.push({park:g.opts.home.index,score:g.runs,won})
    result=s.log.length+' / 50 parks · '+s.log.filter(x=>x.won).length+' wins'
  }else if(m.kind==='path')result=creditPath(s,g)
  else if(m.round===s.log.length&&advanceEvent(s,g.runs))result=s.champion!=null?club(s.champion)+' · Champions':m.label+' · Result saved'
  if(!result)return 'Already recorded'
  return save(m.kind,s)?result:'Could not save this result'
}
export function eventsUI({show,close,btn,start,home,exhibition,tour}){
  let state,kind,design
  const button=(action,label,primary=false)=>btn('ev-'+action,label,label,primary?'primary':'')
  const open=(content,label=titles[kind])=>show('event-sheet','<div class="sheethead"><h2>'+label+'</h2>'+close()+'</div>'+content+'<p role="status"></p>')
  const back=()=>button('hub','All modes')
  const launch=match=>start({...exhibition,...match,mercy:0})
  function hub(){
    open('<div class="ev-tiles">'+Object.entries(titles).filter(([id])=>id!=='path').map(([id,label])=>
      btn('ev-'+id,label,'<strong>'+label+'</strong><span>'+intro[id]+'</span>')).join('')+'</div>','More modes')
  }
  function configure(){
    if(kind==='trip')return open('<p>'+intro.trip+'</p>'+row(select('Traveling club','club',clubs,exhibition.home.index),innings())+row(button('begin','Set out',true),back()))
    if(kind==='path'){
      open('<p>Start in AA. Earn 40 XP for AAA and 105 XP for the majors. Take the mound, pitch and hit as DH, or play your own defensive position.</p>'+
        row(select('Organization','club',clubs,exhibition.home.index),select('Role','role',Object.entries(paths),'pitch'))+'<div id="ev-person"></div>'+
        row(button('begin','Start career',true),button('classic','Original hitter career'),back()))
      const update=()=>{
        const role=text('role'),team=teams[number('club')]
        document.querySelector('#ev-person').innerHTML=select('Player','slot',rosterFor(team).flatMap((p,i)=>
          (role==='closer'?i<13:i>9||role==='field'&&i>7||role==='pitch'&&i!==9)?[]:[[i,(i>=13?'RP':positionCodes[i])+' · '+p.name]]),role==='closer'?15:role==='pitch'?9:0)
      }
      for(const k of ['club','role'])document.querySelector('#ev-'+k).onchange=update
      update();return
    }
    if(kind==='park')return builder()
    if(kind==='manager')return open('<p>Manage the home club. Use the dugout between pitches to call a bunt, steal, change the defense, choose a pitch or make a substitution. The CPU executes the play.</p>'+
      row(select('Your club','club',clubs,exhibition.home.index),select('Visitor','visitor',clubs,exhibition.away.index),innings())+row(button('begin','Manage game',true),back()))
    let setup=''
    if(kind==='heritage')setup=select('Fictional season','year',[[1938,'1938 · Speed'],[1947,'1947 · Contact'],[1962,'1962 · Power']],1947)
    if(kind==='draft')setup=select('Your club','club',clubs,exhibition.home.index)
    if(kind==='cup')setup=select('Clubs','count',[[4,4],[8,8],[16,16]],8)
    open('<p>'+intro[kind]+'</p>'+row(setup,innings())+'<div class="ev-seeds"></div>'+row(button('begin',kind==='draft'?'Start draft':'Create competition',true),back()))
    if(kind==='post'||kind==='cup'){
      const render=()=>{
        const count=kind==='post'?8:number('count')
        const ids=[exhibition.home.index,exhibition.away.index,...teams.map(t=>t.index).filter(i=>![exhibition.home.index,exhibition.away.index].includes(i))]
        document.querySelector('.ev-seeds').innerHTML=ids.slice(0,count).map((id,i)=>select('Seed '+(i+1),'seed'+i,clubs,id)).join('')
      }
      if(kind==='cup')document.querySelector('#ev-count').onchange=render
      render()
    }
  }
  function builder(previous=load('park')){
    design=editor({open,select,clubs,row,button,back,previous,initial:exhibition.home.index,importDesign:builder})
  }
  function begin(){
    if(kind==='manager'){
      if(number('club')===number('visitor'))throw Error('Select two different clubs.')
      return launch({user:1,home:teams[number('club')],away:teams[number('visitor')],innings:number('length'),mode:{kind,label:titles[kind]}})
    }
    if(kind==='trip'){
      const club=number('club')
      state={club,innings:number('length'),log:[],route:Array.from({length:50},(_,i)=>(club+i+1)%50)}
    }else if(kind==='path')state=newPath(number('club'),text('role'),number('slot'))
    else{
      const ids=kind==='draft'?Array.from({length:4},(_,i)=>(number('club')+i*13)%50):[...document.querySelectorAll('.ev-seeds select')].map(el=>+el.value)
      state=competition(kind,ids,kind==='heritage'?number('year'):undefined,number('length'))
    }
    state.id=Date.now()
    persist();board()
  }
  function persist(){if(!save(kind,state))throw Error('Allow local storage to save progress.')}
  function board(){
    const s=state
    if(!s||kind==='park'||kind==='manager')return configure()
    const footer=row(button('replace','New '+titles[kind].toLowerCase()),back())
    if(kind==='trip'){
      const stop=s.log.length,park=teams[s.route[stop]],wins=s.log.filter(x=>x.won).length
      return open(row(tile(s.club),'<strong>'+stop+' / 50 parks · '+wins+'–'+(stop-wins)+'</strong>')+
        (park?'<h3>'+(stop===49?'Homecoming':'Stop '+(stop+1))+' · '+park.stadium+'</h3><p>'+park.city+', '+park.state+'</p>'+row(button('play0','Play game',true),button('visit','Explore park')):'<h3>All 50 parks visited</h3>')+
        '<div class="ev-passport">'+s.route.map((id,i)=>'<span title="'+teams[id].stadium+'" class="'+(i<stop?s.log[i].won?'win':'loss':i===stop?'next':'')+'">'+teams[id].id+'</span>').join('')+'</div>'+
        '<details><summary>Travel log · Away – Home</summary>'+s.log.map(x=>'<p>'+teams[x.park].stadium+' · '+x.score.join('–')+' · '+(x.won?'W':'L')+'</p>').join('')+'</details>'+footer)
    }
    if(kind==='path'){
      const star=rosterFor(teams[s.club])[s.slot]
      const plot=chapter(s)
      const chapterView='<h3>'+plot.title+'</h3><p>'+plot.detail+' Choose a goal for four bonus XP. Completed goals · '+(s.trust||0)+'</p>'+
        row(...plot.choices.map((label,i)=>button('goal'+i,(s.goal===i?'✓ ':'')+label,s.goal===i)))+
        (s.chapters?.length?'<details><summary>Career journal</summary>'+s.chapters.slice(0,20).map(x=>'<p>'+x.club+' · Game '+x.game+' · '+x.goal+' · '+(x.met?'Completed':'Missed')+'</p>').join('')+'</details>':'')
      return open(row(tile(s.club),'<strong>'+star.name+' · '+paths[s.role]+'</strong>')+'<h3>'+stages[2-pathLevel(s)]+'</h3><p>'+roleStats(s)+'</p>'+
        '<p>AAA at 40 XP · Majors at 105 XP. Play your role and teammates handle the rest.</p>'+chapterView+row(button('play1','Play next game',true),button('classic','Original hitter career'))+s.log.map(x=>'<p>'+x+'</p>').join('')+footer)
    }
    if(s.picks&&s.picks.length<40){
      const left=positionCodes.slice(0,10).flatMap((p,k)=>s.picks.some(([owner,,i])=>owner===0&&k===i)?[]:[[k,p]])
      open(row(tile(s.ids[0]),'<b>Pick '+(s.picks.length+1)+' / 40</b>')+'<p>Snake draft · Fill each starting position. The club bench and bullpen stay intact.</p>'+
        row(select('Position','slot',left,left[0][0]),'<div id="ev-pool"></div>')+row(button('pick','Draft player',true),button('auto','Finish automatically'))+
        '<h3>Selections</h3>'+s.picks.slice().reverse().map(([owner,i,k])=>'<p>'+club(s.ids[owner])+' · '+positionCodes[k]+' · '+rosterFor(teams[i])[k].name+'</p>').join('')+footer)
      const render=()=>document.querySelector('#ev-pool').innerHTML=select('Available players','source',pool(s,number('slot')).map(({team,p})=>[team.index,p.name+' · '+team.id+' · '+(number('slot')===9?p.arm+' ARM':p.contact+' CON / '+p.power+' PWR')]))
      document.querySelector('#ev-slot').onchange=render;render();return
    }
    const fixture=nextFixture(s)
    let display=s.champion!=null?'<h3>Champions</h3>'+tile(s.champion):
      row(tile(fixture[0]),'at',tile(fixture[1]))+row(button('play0','Play away'),button('play1','Play home',true),button('sim','Sim game'),button('finish','Sim to champion'))
    if(s.table)display+='<h3>'+s.year+' · Pennant race</h3>'+s.table.map(r=>row(tile(r.id),r.w+'–'+r.l,'Run diff '+r.diff)).join('')
    if(s.picks)display+='<details><summary>Your draft class</summary>'+s.picks.filter(([o])=>!o).map(([,i,k])=>'<p>'+positionCodes[k]+' · '+rosterFor(teams[i])[k].name+'</p>').join('')+'</details>'
    for(const round of s.rounds)display+='<h3>'+(round.length===1?'Final':'Round of '+round.length*2)+' · Best of '+round[0].best+'</h3>'+
      round.map(m=>row(tile(m.a),m.w.join(' – '),tile(m.b),m.winner!=null?'✓ '+teams[m.winner].id:'')).join('')
    display+='<details><summary>Results · '+s.log.length+' games</summary>'+s.log.map(([a,b,x,y])=>'<p>'+teams[a].id+' '+x+' – '+y+' '+teams[b].id+'</p>').join('')+'</details>'
    open(display+footer)
  }
  function handle(action){
    if(!action.startsWith('ev-'))return false
    const a=action.slice(3)
    try{
      if(a==='hub'){home();hub()}
      else if(Object.hasOwn(titles,a)){home();kind=a;state=load(kind);board()}
      else if(a==='replace')open('<p>Creating a new save replaces your current progress in this mode.</p>'+row(button('setup','Continue'),button(kind,'Keep playing')))
      else if(a==='setup')configure()
      else if(a==='begin')begin()
      else if(kind==='trip'&&a==='visit')tour(teams[state.route[state.log.length]],()=>{home();board()})
      else if(kind==='path'&&['goal0','goal1'].includes(a)){state.goal=+a.at(-1);persist();board()}
      else if(a==='pick'||a==='auto'){
        if(a==='pick')draft(state,number('slot'),number('source'))
        else while(state.picks.length<40){
          const k=positionCodes.slice(0,10).findIndex((p,k)=>!state.picks.some(([owner,,i])=>owner===0&&k===i))
          if(!draft(state,k,pool(state,k)[0].team.index))break
        }
        persist();board()
      }else if(a==='sim'||a==='finish'){
        do{if(!simulateEvent(state))break}while(a==='finish'&&state.champion==null)
        persist();board()
      }else if(a==='play1'||a==='play0'){
        if(kind==='trip'){
          const round=state.log.length,home=teams[state.route[round]],user=Number(round===49)
          launch({home,away:teams[user?state.route[0]:state.club],user,innings:state.innings,mode:{kind,id:state.id,round,label:'Road trip · '+(round+1)+' / 50'}})
        }else if(kind==='path'){
          const match=pathGame(state)
          match.mode.id=state.id;launch(match)
        }else{
          const [away,home]=nextFixture(state).map(i=>eventTeam(state,i))
          launch({away,home,user:+a.at(-1),innings:state.innings,championship:state.rounds.at(-1)?.length===1&&state.rounds.at(-1)[0].best===1,
            mode:{kind,id:state.id,label:titles[kind],round:state.log.length,squads:true}})
        }
      }else if(['host','tour','save'].includes(a)){
        const data=design(),park=customPark(teams[data.team],data)
        if(!save('park',data))throw Error('Could not save this design.')
        if(a==='host')launch({home:park,away:teams[(data.team+1)%50],user:1,mode:{kind,label:park.stadium}})
        else if(a==='tour')tour(park,()=>{home();builder()})
        else document.querySelector('.event-sheet [role=status]').textContent='Design saved.'
      }
    }catch(e){const error=document.querySelector('.event-sheet [role=status]');if(error)error.textContent=e.message;else throw e}
    return true
  }
  return {handle}
}

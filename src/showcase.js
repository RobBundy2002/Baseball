import {teams} from './data/teams.js'
import {rosterFor,validatePlayer} from './rosters.js'
import {logo} from './art.js'
import {starOfGame} from './broadcast.js'
const pairs='VA-NC AK-WA AL-GA AZ-NM AR-LA CA-HI CO-UT CT-RI DE-MD FL-SC ID-MT IL-MO IN-KY IA-NE KS-OK ME-NH MA-VT MI-OH MN-WI MS-TN NV-OR NJ-NY ND-SD PA-WV TX-WY'.split(' ')
export const rival=id=>pairs.find(pair=>pair.split('-').includes(id))?.split('-').find(k=>k!==id)
const key='slb:batter-career:1'
function store(value){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function career(){
  try{
    const c=JSON.parse(localStorage.getItem(key))
    if(!teams[c.club]||![c.xp,c.games,c.slot,c.h,c.hr,c.ab,c.points,c.power,c.speed,c.contact].every(Number.isSafeInteger))return null
    c.name=validatePlayer({firstName:c.name}).firstName
    return c
  }catch{return null}
}
export function rookie(club,slot,name){
  const valid=validatePlayer({firstName:name.trim()}).firstName
  const c={name:valid,club,slot,xp:0,games:0,ab:0,h:0,hr:0,points:0,contact:0,speed:0,power:0}
  if(!store(c))throw Error('Allow browser storage to save a career.')
  return c
}
export const rank=c=>c.xp>=350?'League legend':c.xp>=140?'All-Star':c.xp>=35?'Starter':'Pinch hitter'
const roundName=['Quarterfinal','Semifinal','Final']
export function bracket(team,slot){
  const rivals=teams.filter(t=>t!==team)
  const field=[{club:team.index,slot}]
  while(field.length<8){
    const t=rivals.splice(Math.floor(Math.random()*rivals.length),1)[0]
    const roster=rosterFor(t)
    let slot=0
    for(let i=1;i<9;i++)if(roster[i].power>roster[slot].power)slot=i
    field.push({club:t.index,slot})
  }
  return {field,round:0}
}
const person=e=>rosterFor(teams[e.club])[e.slot]
export function resolveRound(draw,hr,best,rng=Math.random){
  const field=draw.field.map((entry,i)=>{
    if(!i)return {...entry,hr,best}
    let count=0,long=0
    for(let k=0;k<6;k++){
      const feet=Math.round(146+person(entry).power*1.62+rng()*161)
      if(feet>=394)count++
      long=Math.max(long,feet)
    }
    return {...entry,hr:count,best:long}
  })
  const winners=[]
  for(let i=0;i<field.length;i+=2){
    const a=field[i],b=field[i+1]
    winners.push(a.hr>b.hr||a.hr===b.hr&&a.best>=b.best?a:b)
  }
  return {field,won:winners[0]===field[0],next:{field:winners,round:draw.round+1}}
}
export function enterShowcase(g){
  const {pro,derby}=g.opts
  if(!pro&&!derby)return
  const who=pro||derby.field[0],line=g.offense.roster
  ;[line[0],line[who.slot]]=[line[who.slot],line[0]]
  if(pro){
    Object.assign(line[0],{name:pro.name,lastName:pro.name.split(' ').at(-1)})
    for(const skill of ['contact','speed','power'])line[0][skill]=Math.min(98,line[0][skill]+pro[skill])
  }
  g.challenge={limit:pro?(pro.xp<35?1:4):6,n:0,hr:0,best:0}
}
export function countAppearance(g){
  const s=g.challenge
  if(!s)return false
  if(g.opts.derby||g.done){
    s.n++
    if(g.play?.homer)s.hr++
    if(g.play&&!g.play.foul)s.best=Math.max(s.best,g.play.rangeFeet||0)
  }
  return s.n>=s.limit
}
export function showcaseUI({show,btn,close,start,exhibition,menu}){
  let draw
  const button=(a,t,primary='')=>btn(a,t,t,primary)
  const head=t=>`<div class="sheethead"><h2>${t}</h2>${close()}</div>`
  function open(mode){
    const club=exhibition[exhibition.user?'home':'away']
    const roster=rosterFor(club)
    const c=mode==='career'&&career()
    const stats=c?`<div class="pro-line">${logo(teams[c.club])}<div><strong>${c.name}</strong><p>${rank(c)} · ${c.xp} XP · ${c.games} games · ${c.h}/${c.ab} · ${c.hr} HR</p></div></div>
      <p>Training points · ${c.points}</p><div class="actions">${['contact','power','speed'].map(skill=>button('train-'+skill,skill+' +'+c[skill])).join('')}</div>
      ${button('pro-play','Play next game','primary')}`:''
    const form=`<label>${club.state} · Choose a hitter<select id="entrant">${roster.slice(0,9).map((p,i)=>`<option value="${i}">#${p.number} ${p.name} · ${p.power} PWR</option>`).join('')}</select></label>
      ${mode==='career'?'<label>Player name<input id="pro-name" maxlength="24" placeholder="Your name" autocomplete="off"></label>':''}
      <p role="status"></p>${button(mode==='career'?'pro-new':'derby-new',c?'Replace career and start':mode==='career'?'Start career':'Draw bracket','primary')}`
    show('showcase',head(mode==='career'?'Batter career':'Home Run Derby')+stats+
      '<p>'+(mode==='career'?'Start with one pinch-hit appearance per game. Earn a starting job at 35 XP, All-Star honors at 140 and legend status at 350. Choose a roster player as your model. Progress stays on this browser.':'Eight hitters. Six pitches per round against simulated opponents. Most homers wins, then longest fair ball. You win exact ties.')+'</p>'+
      (c?'<details><summary>Replace saved career</summary>'+form+'</details>':form))
  }
  const lines=field=>field.map((e,i)=>`<div class="derby-pair">${logo(teams[e.club])} ${person(e).name} ${e.hr!=null?'<b>'+e.hr+' HR · '+e.best+' ft</b>':''}</div>`).join('')
  function play(pro){
    const team=teams[pro?pro.club:draw.field[0].club]
    const other=teams[(team.index+1+(pro?pro.games%49:draw.round))%50]
    const home=pro?pro.games%2===0:exhibition.home===team
    start({...exhibition,user:home?1:0,home:home?team:pro?other:exhibition.home,away:home?other:team,
      practice:'bat',pro,derby:pro?null:draw,innings:1})
  }
  function summary(g){
    if(g.opts.pro){
      const c=g.opts.pro,s=g.stat(g.hitter),xp=6+6*s.h+10*s.hr+3*(s.bb+s.hbp)+s.rbi*2
      c.points+=Math.floor((c.xp+xp)/15)-Math.floor(c.xp/15)
      c.games++;c.xp+=xp;c.h+=s.h;c.ab+=s.ab;c.hr+=s.hr
      const saved=store(c)
      show('round',head(rank(c))+'<h3>'+c.name+' · +'+xp+' XP</h3><p>'+s.h+' for '+s.ab+' · '+s.hr+' HR · '+c.xp+' career XP</p>'+ (saved?button('career','Career hub','primary'):'Unable to save progress.')+button('menu','Team select'))
    }else{
      const r=resolveRound(draw,g.challenge.hr,g.challenge.best)
      const label=r.won?draw.round===2?'Derby champion!':'You advance':'Eliminated'
      draw=r.next
      show('round',head(label)+lines(r.field)+(r.won&&draw.round<3?button('derby-play','Play '+roundName[draw.round],'primary'):'')+button('menu','Team select'))
    }
  }
  function handle(a){
    if(a==='career'||a==='derby'){menu();open(a)}
    else if(a==='pro-new'||a==='derby-new'){
      const slot=+document.querySelector('#entrant').value,club=exhibition[exhibition.user?'home':'away']
      if(a==='pro-new'){
        try{play(rookie(club.index,slot,document.querySelector('#pro-name').value))}
        catch(e){document.querySelector('dialog [role=status]').textContent=e.message}
      }else{
        draw=bracket(club,slot)
        show('showcase',head(roundName[0])+lines(draw.field)+button('derby-play','Start round','primary'))
      }
    }else if(a==='pro-play')play(career())
    else if(a==='derby-play')play(null)
    else if(a.startsWith('train-')){
      const c=career(),k=a.slice(6)
      if(c?.points&&['power','contact','speed'].includes(k)&&c[k]+person(c)[k]<98){c[k]++;c.points--;store(c)}
      open('career')
    }else return false
    return true
  }
  return {handle,summary}
}

export function interview(g){
  const {player,summary}=starOfGame(g),s=g.stat(player)
  const best=g.events.find(e=>e.name===player.name)
  const answer=s.hr?'I got a pitch I could drive. I knew I got it when I heard our bench.':
    s.so>=3?'We kept changing speeds. The catcher and I were on the same page.':
    s.rbi?'With runners on I kept the swing short and tried to find a gap.':
    'I just wanted to make the next play. Everybody in that dugout had a part in this.'
  return `<div class="pro-line">${logo(g.teams[g.runs[1]>g.runs[0]?1:0])}<div><strong>${player.name}</strong><p>${summary}</p></div></div>
    <p>${best?best.inning+' · '+best.what:'Final · '+g.runs.join(' – ')}</p><h3>What made the difference today?</h3><p>“${answer}”</p>`
}

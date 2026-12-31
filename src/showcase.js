import {drawBracket,finishRound,logRounds,recordTable,derbyMarkup,userPair,rounds} from './derby.js'
import {teams} from './data/teams.js'
import {rosterFor,validatePlayer} from './rosters.js'
import {logo} from './art.js'
import {starOfGame} from './broadcast.js'
import {rival} from './data/heritage.js'
export {rival}
const targets=['Left','Center','Right','Center','Left','Right']
export const weekendTarget=n=>targets[n]
export function scoreTarget(g){
  const c=g.challenge
  if(!g.swing||c.counted===c.n)return
  c.counted=c.n
  const p=g.play
  const field=p&&Number.isFinite(p.angle)&&!p.foul&&Math.abs(p.angle)<=Math.PI/4?
    p.angle< -Math.PI/12?'Left':p.angle>Math.PI/12?'Right':'Center':null
  const hit=field===targets[c.n-1]
  if(hit)c.points++
  g.detail=(hit?'On target':'Missed '+targets[c.n-1].toLowerCase())+' · '+c.points+' of '+c.n
}
const key='slb:batter-career:1'
function store(value){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function career(){
  try{
    const c=JSON.parse(localStorage.getItem(key))
    if(!teams[c.club]||c.slot<0||c.slot>8||!c.name||![c.xp,c.games,c.slot,c.h,c.hr,c.ab,c.points,c.power,c.speed,c.contact].every(Number.isSafeInteger))return null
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
const person=e=>rosterFor(teams[e.club])[e.slot]
export function enterShowcase(g){
  const {pro,derby}=g.opts
  if(!pro&&!derby)return
  const who=pro||derby,line=g.offense.roster
  ;[line[0],line[who.slot]]=[line[who.slot],line[0]]
  if(pro){
    Object.assign(line[0],{name:pro.name,lastName:pro.name.split(' ').at(-1)})
    for(const skill of ['contact','speed','power'])line[0][skill]=Math.min(98,line[0][skill]+pro[skill])
  }
  g.challenge={limit:g.opts.weekend?.skill?6:pro?(pro.xp<35?1:4):10,outs:0,n:0,hr:0,best:0}
  if(g.opts.weekend?.skill)g.challenge.points=0
}
export function countAppearance(g){
  const s=g.challenge
  if(!s)return false
  if(g.opts.weekend?.skill)return s.n>=s.limit
  if(g.opts.derby)return s.outs>=s.limit
  if(g.done){
    s.n++
    if(g.play?.homer)s.hr++
    if(g.play&&!g.play.foul)s.best=Math.max(s.best,g.play.rangeFeet||0)
  }
  return s.n>=s.limit
}
export function showcaseUI({show,btn,close,start,exhibition,menu}){
  let entrant,draw
  const bracket=()=>show('round derby-draw',derbyMarkup(draw,logo,button,head))
  const button=(a,t,primary='')=>btn(a,t,t,primary)
  const head=t=>`<div class="sheethead"><h2>${t}</h2>${close()}</div>`
  function open(mode){
    draw=null
    const club=exhibition[exhibition.user?'home':'away']
    const roster=rosterFor(club)
    const c=mode==='career'&&career()
    const stats=c?`<div class="pro-line">${logo(teams[c.club])}<div><strong>${c.name}</strong><p>${rank(c)} · ${c.xp} XP · ${c.games} games · ${c.h}/${c.ab} · ${c.hr} HR</p></div></div>
      <p>Training points · ${c.points}</p><div class="actions">${['contact','power','speed'].map(skill=>button('train-'+skill,skill+' +'+c[skill])).join('')}</div>
      ${button('pro-play','Play next game','primary')}`:''
    const form=`<label>${club.state} · Choose a hitter<select id="entrant">${roster.slice(0,9).map((p,i)=>`<option value="${i}">#${p.number} ${p.name} · ${p.power} PWR</option>`).join('')}</select></label>
      ${mode==='career'?'<label>Player name<input id="pro-name" maxlength="24" placeholder="Your name" autocomplete="off"></label>':''}
      <p role="status"></p>${mode==='derby'?button('bracket-new','Draw eight-player bracket','primary'):''}${button(mode==='career'?'pro-new':'derby-new',c?'Replace career and start':mode==='career'?'Start career':'Solo round',mode==='career'?'primary':'derby-secondary')}${mode==='derby'?button('derby-records','Leaderboard','derby-secondary'):''}`
    show('showcase',head(mode==='career'?'Road to Glory':'Home Run Derby')+stats+
      '<p>'+(mode==='career'?'Start with one pinch-hit appearance per game. Earn a starting job at 35 XP, All-Star honors at 140 and legend status at 350. Choose a roster player as your model. Progress stays on this browser.':'Hit as many home runs as you can before ten outs. Any swing that stays in the park or goes foul costs an out. Takes are free.')+'</p>'+
      (c?'<details><summary>Replace saved career</summary>'+form+'</details>':form))
  }
  function play(pro){
    const team=teams[pro?pro.club:entrant.club]
    const other=teams[(team.index+1+(pro?pro.games%49:0))%50]
    const home=pro?pro.games%2===0:exhibition.home===team
    start({...exhibition,user:home?1:0,home:home?team:pro?other:exhibition.home,away:home?other:team,
      practice:'bat',pro,derby:pro?null:entrant,innings:1})
  }
  function summary(g){
    const weekend=g.opts.weekend
    if(weekend){
      const {hr,best,points,limit}=g.challenge
      const rank=weekend.scores.filter(n=>n>hr).length+1
      const tied=weekend.scores.includes(hr)
      const text=weekend.skill?points+' of '+limit+' targets':hr+' HR · '+best+' ft longest'
      const label=weekend.skill?'Six swings · Three fields':(tied?'Tied for #':'#')+rank+' of '+(weekend.scores.length+1)
      return show('round',head(weekend.title)+'<h3>'+text+'</h3><p>'+label+'</p>'+button('universe','All-Star Weekend','primary')+button('menu','Main menu'))
    }
    if(g.opts.pro){
      const c=g.opts.pro,s=g.stat(g.hitter),xp=6+6*s.h+10*s.hr+3*(s.bb+s.hbp)+s.rbi*2
      c.points+=Math.floor((c.xp+xp)/15)-Math.floor(c.xp/15)
      c.games++;c.xp+=xp;c.h+=s.h;c.ab+=s.ab;c.hr+=s.hr
      const saved=store(c)
      show('round',head(rank(c))+'<h3>'+c.name+' · +'+xp+' XP</h3><p>'+s.h+' for '+s.ab+' · '+s.hr+' HR · '+c.xp+' career XP</p>'+ (saved?button('career','Career hub','primary'):'Unable to save progress.')+button('menu','Main menu'))
    }else{
      const {hr,best,outs}=g.challenge
      if(draw){
        const before=draw.results.length
        finishRound(draw,{hr,best})
        logRounds(draw.results.slice(before),draw.champion)
        return bracket()
      }
      logRounds([{...entrant,hr,best}])
      let record=hr
      try{
        const key='slb:derby:best'
        record=Math.max(Number(localStorage.getItem(key))||0,hr)
        localStorage.setItem(key,record)
      }catch{}
      show('round',head('Home Run Derby')+'<div class="pro-line">'+logo(g.offense)+'<strong>'+g.hitter.name+'</strong></div><h3>'+hr+' HR · '+outs+' outs</h3><p>Longest homer · '+best+' ft &nbsp; / &nbsp; Personal best · '+record+' HR</p>'+button('derby-play','Another round','primary')+button('menu','Main menu'))
    }
  }
  function handle(a){
    if(a==='career'||a==='derby'){menu();open(a)}
    else if(a==='derby-records'){
      show('round derby-draw',head('Derby leaderboard')+'<p>Best rounds on this browser · All entrants</p>'+recordTable(logo)+button(draw?'bracket-return':'derby','Back','primary'))
    }else if(a==='bracket-return')bracket()
    else if(a==='bracket-play'){
      const opponent=userPair(draw).find(e=>!e.user)
      entrant.target=opponent.hr
      entrant.round=rounds[draw.rounds.length-1]
      play(null)
    }else if(a==='pro-new'||a==='derby-new'||a==='bracket-new'){
      const slot=+document.querySelector('#entrant').value,club=exhibition[exhibition.user?'home':'away']
      if(a==='pro-new'){
        try{play(rookie(club.index,slot,document.querySelector('#pro-name').value))}
        catch(e){document.querySelector('dialog [role=status]').textContent=e.message}
      }else{
        entrant={club:club.index,slot}
        if(a==='bracket-new'){
          draw=drawBracket(entrant,exhibition.home,Math.random,exhibition.level)
          bracket()
        }else play(null)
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

const exchanges=[["Take me back to that home run. What were you looking for?","Something up. I caught it out front."],
  ["You had them guessing out there. What was working for you?","We changed speeds a lot. My catcher kept seeing things I missed, so I just went with it."],
  ["You came through with runners on. What's going through your mind there?","Just get a good pitch. I shortened up a little and let the ball travel."],
  ["You found a way to get on base today. How'd you approach those at-bats?","I was chasing a little in warm-ups. I told myself, pick a spot and stick to it."],
  ["One run was the difference. How'd you handle the pressure?","Honestly, I was nervous. Then I looked over at our bench. Everybody was up on that top step."],
  ["Quite a scene down here. What stands out about this win?","The little things. You know, backing each other up, talking out there. We did that all game."]]
const alternate=["You drove one out of here. When did you know it was gone?","You looked comfortable on the mound. How much of that was your catcher?","You brought a run home. How did you keep it simple there?","You got on base today. Did anything click for you in warm-ups?","One run between you. What did it feel like down the stretch?","Who deserves a little more credit for this win?","We're on the field now, and we've got a minute with the star of this one.","That was fun. Congratulations on the win.","The whole dugout's smiling. What was the key today?"]
export function interview(g,take=0){
  const {player,summary}=starOfGame(g),s=g.stat(player)
  const side=Number(g.runs[1]>g.runs[0]),close=Math.abs(g.runs[1]-g.runs[0])===1
  const choices=[s.hr&&0,s.pitches&&1,s.rbi&&2,(s.h||s.bb)&&3,close&&4,5]
    .filter((v,i)=>i===0?!!s.hr:v>0)
  const i=g.walkoff&&s.rbi?(s.hr?0:close?4:5):s.pitches?1:s.hr>1?0:choices[Math.floor(take/2)%choices.length]
  const alt=take%2===1,guestOpen=Boolean((take+Math.floor(take/4))%2),guestClose=Boolean((take+Math.floor(take/3))%2),q=i===5?8:i
  const [question,answer]=exchanges[i]
  const woman=player.model==='woman'
  // Actual clip durations plus a breath between speakers. The interview
  // camera, gestures and captions follow the same timeline.
  const ask=guestOpen?4.28:3.72,alternateRead=alt&&i!==0
  const length=alternateRead?[3.84,3.95,3.81,3.93,3.95,3.92,0,0,3.07][q]:[4.18,4.06,4.18,4.22,4.15,3.97][i]
  const reply=ask+length+.26
  const end=reply+(woman?[2.13,5.01,4.87,5.55,6.04,5.82]:[2.5,6.06,4.91,5.56,6.14,5.78])[i]+.35
  return {player,summary,side,duration:end+2.9,lines:[
    guestOpen?[0,'sideline-6',alternate[6]]:[0,'field-7',"We're down on the field with our player of the game."],
    alternateRead?[ask,'sideline-'+q,alternate[q]]:[ask,'field-'+i,question],
    [reply,(woman?'reply-woman-':'reply-man-')+i,answer],
    guestClose?[end,'sideline-7',alternate[7]]:[end,'field-6',"Thanks for the time. Enjoy this one."]
  ]}
}

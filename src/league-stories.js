import {teams} from './data/teams.js'
import {playerHistory} from './league-legacy.js'
import {heritage} from './data/heritage.js'
import {newStatLine,rates} from './franchise-stats.js'

const club=i=>teams[i].state+' '+teams[i].nickname
const statText=(p,line)=>{
  const l=rates({...newStatLine(),...line})
  return p.pos===9?[l.w+' wins',l.sv+' saves',l.so+' strikeouts',l.era==null?'':l.era.toFixed(2)+' ERA'].filter(Boolean).join(' · '):
    [l.h+' hits',l.hr+' home runs',l.rbi+' RBI',l.avg==null?'':l.avg.toFixed(3)+' average'].filter(Boolean).join(' · ')
}
export const completed=s=>s.winner==null?s.history:[...s.history,s]
function winningFrame(g,side){
  const scores=[0,0]
  let inning
  for(let n=0;n<Math.max(...g.innings.map(a=>a.length));n++)for(const j of [0,1]){
    const ahead=scores[side]>scores[1-side]
    scores[j]+=g.innings[j][n]||0
    if(!ahead&&scores[side]>scores[1-side])inning=n+1
  }
  return scores.every((v,i)=>v===g.runs[i])?inning:null
}
// The home club must actually take the lead in its final turn at bat.
// Some played games include a zero placeholder for a skipped half inning.
export function walkoffWin(g){
  if(!g||g.runs[1]<=g.runs[0])return false
  if(g.walkoff===true)return true
  const play=g.decisive
  if(play?.side===1&&play.inning>=9)return true
  if(!g.innings?.[1]?.length)return false
  const n=g.innings[1].length
  return n>=9&&g.innings[0].length===n&&winningFrame(g,1)===n
}
export function clincher(s,h){
  const series=h.rounds?.at(-1)?.[0],result=series?.results?.at(-1)
  const g=h.boxes?.at(-1)?.find(g=>[g.a,g.b].includes(h.winner))||
    (result&&{a:result[0],b:result[1],runs:result.slice(2,4)})
  const title=h.year+' · '+club(h.winner)
  const opponent=g?(g.a===h.winner?g.b:g.a):series&&(series.high===h.winner?series.low:series.high)
  const vs=opponent==null?'':' over '+club(opponent)
  const base={cup:true,opponent,team:h.winner,title,kicker:'States Cup',text:'Champions'+vs,year:h.year}
  if(!g)return base
  const side=Number(g.b===h.winner),play=g.decisive
  const inning=play?.inning||(g.innings&&winningFrame(g,side))
  const player=id=>s.people[id]?.name
  const detail=play?[play.type,player(play.batter),player(play.pitcher)&&'against '+player(play.pitcher),player(play.runner)&&player(play.runner)+' scored'].filter(Boolean).join(' · '):''
  const moment=inning?'The lead for good in the '+(side?'bottom':'top')+' of inning '+inning+'.':''
  const walkoff=walkoffWin(g),score=g.runs[side]+'–'+g.runs[1-side]
  const resultType=g.lastPlay?.type||play?.type
  const finish=walkoff?'Walk-off'+(resultType?' '+resultType.toLowerCase():'')+(inning?' · Inning '+inning:''):g.lastPlay?.inning>9?g.lastPlay.inning+' innings':''
  return {...base,score,finish,walkoff,text:[g.runs[side]+'–'+g.runs[1-side]+vs+'.',moment,detail].filter(Boolean).join(' ')}
}
function shotFromHit(s,g,hit){
  const [batter,pitcher,bases,inning,side,angle,feet]=hit
  const walkoff=side===1&&inning>=9&&walkoffWin(g)&&g.hits?.at(-1)===hit&&
    (g.decisive?decisiveHit(g)===hit:g.walkoff===true||bases===4)
  return {game:g,people:s.people,side,batter,pitcher,inning,walkoff,runner:walkoff?g.decisive?.runner:undefined,type:['','Single','Double','Triple','Home run'][bases],
    angle:angle??12,feet:feet||[0,135,275,330,410][bases]}
}
function decisiveHit(g){
  const winner=Number(g.runs[1]>g.runs[0])
  const inning=g.decisive?.inning||(g.innings&&winningFrame(g,winner))
  if(g.decisive&&!/^(single|double|triple|home run)$/i.test(g.decisive.type))return
  return g.hits?.findLast(([id,,bases,n,side])=>side===winner&&n===inning&&
    (g.decisive?g.decisive.batter===id:bases===4))
}
function championIds(s,h){
  if(h.winner==null)return []
  return h.champions??(s===h?s.clubs?.[h.winner]?.[0]:null)??(h.lines||[]).filter(r=>r[1]===h.winner).map(r=>r[0])
}
export function titleScenes(s,h){
  const title=clincher(s,h)
  const previous=(s.history||[]).filter(y=>y.year<h.year&&y.winner===h.winner)
  const gap=h.year-previous.at(-1)?.year
  const history=!previous.length?'First States Cup':gap===1?'Back-to-back champions':'First title in '+gap+' seasons'
  title.text=history+' · '+title.text
  const g=h.boxes?.at(-1)?.find(g=>[g.a,g.b].includes(h.winner))
  if(!g)return [title]
  const winner=Number(g.runs[1]>g.runs[0]),walkoff=title.walkoff
  const last=g.lastPlay??(walkoff?g.decisive:null),scenes=[]
  const inferred=walkoff&&!last?g.hits?.findLast(r=>r[4]===1&&r[3]===g.innings[1].length):null
  const hit=inferred??(walkoff&&last&&!['Single','Double','Triple','Home run','Home Run'].includes(last.type)?null:decisiveHit(g))
  if(hit){
    const scene=flight(s,g,hit,h.year)
    scene.kicker=h.year+' / '+(inferred?'Walk-off · Illustrative finish':walkoff?'Walk-off':'Championship highlight')
    scene.shot.cup=true;scene.shot.walkoff=walkoff
    scene.shot.runner=g.decisive?.runner
    scenes.push(scene)
  }
  if(last&&(!walkoff||!hit)){
    const who=s.people[last.batter],arm=s.people[last.pitcher]
    const shot={...last,game:g,people:s.people,cup:true,walkoff,out:!walkoff,runner:walkoff?g.decisive?.runner:undefined,angle:last.angle??0,feet:last.feet??(walkoff?156:276)}
    scenes.push({team:h.winner,title:walkoff?'Walk-off':'Final play',kicker:h.year+' / States Cup',
      text:[last.type,who?.name,arm&&'against '+arm.name].filter(Boolean).join(' · '),player:walkoff?who:arm,shot})
  }else if(!walkoff&&!last){
    const row=g.players?.findLast(r=>r[1]===winner&&r[6]>0)
    scenes.push({team:h.winner,kicker:h.year+' / States Cup',title:'Final out',text:'Illustrative finish · Original out type unavailable',
      shot:{game:g,people:s.people,cup:true,out:true,side:1-winner,inning:g.innings?.[1-winner]?.length||9,type:'Ground out',pitcher:row?.[0],angle:0,feet:90}})
  }
  if(!scenes.length)return [title]
  const ending=scenes.at(-1).shot
  Object.assign(ending,{final:true,walkoff,banner:title,champions:championIds(s,h)})
  return scenes
}
// The final series often contains a walk-off well before the title is won.
// Keep the score and the celebration tied to that game, never to a later winner.
export function cupGames(s,h){
  const results=h.rounds?.at(-1)?.[0]?.results
  const wins=new Map(),rows=[]
  if(!results?.length)return [{...clincher(s,h),h,final:true}]
  for(const [i,[a,b,away,home,day]] of results.entries()){
    const game=h.boxes?.[day]?.find(g=>g.a===a&&g.b===b)??{a,b,runs:[away,home]}
    const team=home>away?b:a,opponent=team===b?a:b
    wins.set(team,(wins.get(team)||0)+1)
    const record=[wins.get(team),wins.get(opponent)||0]
    const margin=record[0]-record[1]
    const final=i===results.length-1&&h.winner!=null
    const series=(final?'Champions':margin===0?'Series tied':margin>0?'Lead series':'Trail series')+' '+record.join('–')
    const row=gameStory(s,h,game,'Game '+(i+1),series)
    rows.push({...row,final,h,day})
  }
  return rows
}
export function gameStory(s,h,game,label,series=''){
  const win=Number(game.runs[1]>game.runs[0]),team=win?game.b:game.a,opponent=win?game.a:game.b
  const walkoff=walkoffWin(game),play=game.decisive
  const inning=play?.inning||game.innings?.[1]?.length
  const player=s.people[play?.batter]
  const finish=[label,walkoff?'Walk-off '+(play?.type?.toLowerCase()||'win'):'',walkoff&&inning?'Inning '+inning:'',series].filter(Boolean).join(' · ')
  const score=game.runs[win]+'–'+game.runs[1-win]
  return {game,team,opponent,score,walkoff,year:h.year,kicker:h.year+' / '+finish,finish,
    title:club(team),text:[club(team)+' '+score+' over '+club(opponent),player?.name,series].filter(Boolean).join(' · ')}
}
export function gameScenes(s,row){
  if(row.final)return titleScenes(s,row.h)
  const {game:g,walkoff,year}=row
  const side=Number(g.runs[1]>g.runs[0])
  const hitter=g.decisive??(walkoff?g.lastPlay:null)
  const hit=walkoff&&!hitter?g.hits?.findLast(r=>r[4]===1&&r[3]===g.innings[1].length):decisiveHit(g)
  let slide
  if(hit&&(!walkoff||!hitter||/^(single|double|triple|home run)$/i.test(hitter.type)))slide=flight(s,g,hit,year)
  else if(hitter){
    const player=s.people[hitter.batter]
    slide={title:player?.name||row.title,player,shot:{...hitter,people:s.people,game:g,side,angle:hitter.angle??0,feet:hitter.feet??140}}
  }else if(!walkoff&&g.lastPlay){
    const player=s.people[g.lastPlay.pitcher]
    slide={title:player?.name||row.title,player,shot:{...g.lastPlay,people:s.people,game:g,out:true,angle:g.lastPlay.angle??0,feet:g.lastPlay.feet??120}}
  }
  if(!slide)return [row]
  Object.assign(slide.shot,{walkoff,runner:hitter?.runner,cup:!!row.h})
  return [{...slide,year,kicker:row.kicker,team:row.team,text:row.text}]
}
export function seriesFilm(s,h){
  const rows=cupGames(s,h)
  return rows.flatMap(r=>{
    const games=gameScenes(s,r)
    if(r.final&&rows.length>1)games[0].kicker=r.kicker
    return games
  })
}
function careerClips(s,id){
  const p=s.people[id],pool=[]
  for(const year of [...s.history,s]){
    const days=year.boxes||[]
    for(let day=0;day<days.length;day++)for(const g of days[day]){
      const row=g.players.find(r=>r[0]===id)
      if(!row)continue
      const side=row[1],won=g.runs[side]>g.runs[1-side],post=day>=100
      const cup=post&&day===days.length-1&&year.winner!=null
      if(cup&&won&&championIds(s,year).includes(id))continue
      if(p.pos===9){
        if(!row[8])continue
        const opponent=g.players.find(r=>r[1]!==side&&r[10]>0)
        const last=g.lastPlay?.type==='Strikeout'&&g.lastPlay.pitcher===id?g.lastPlay:null
        const shot={people:s.people,game:g,side:1-side,type:'Strikeout',pitcher:id,batter:last?.batter??opponent?.[0],inning:last?.inning??(row[15]==='SV'?9:1),out:true,cup}
        pool.push({strikeouts:row[8],save:row[15]==='SV',shutout:row[6]>=27&&!row[7],rank:(cup&&won?120:post?30:0)+row[8]*3+row[6]*.35-row[7]*2,year:year.year,day,shot,team:side?g.b:g.a,player:p,title:p.name,kicker:year.year+' / '+(cup?'States Cup':post?'Postseason':'Game '+(day+1)),text:row[8]+' strikeouts · '+row[7]+' earned runs against '+club(side?g.a:g.b)+(row[15]==='SV'?' · Save':'')})
        continue
      }
      if(!row[3])continue
      const hit=g.hits?.filter(r=>r[0]===id).sort((a,b)=>b[2]-a[2])[0]
      if(!hit)continue
      const deciding=won&&decisiveHit(g)
      const walkoff=side===1&&won&&walkoffWin(g)&&deciding?.[0]===id&&g.hits.at(-1)===deciding
      const selected=walkoff?deciding:hit
      const scene=flight(s,g,selected,year.year)
      scene.shot.walkoff=walkoff;scene.shot.cup=cup
      if(walkoff)scene.shot.runner=g.decisive?.runner
      const moment=walkoff?'Walk-off':cup?'States Cup':post?'Postseason':'Game '+(day+1)
      pool.push({...scene,rank:(walkoff?100:0)+(cup?80:post?25:0)+selected[2]*7+row[4]*7+row[5]*3+row[3]+(selected[6]||0)/100,year:year.year,day,kicker:year.year+' / '+moment+' / '+teams[g.b].stadium})
    }
  }
  // Choose different signature moments instead of seven copies of the highest scoring play.
  const chosen=[],games=new Set()
  function add(list){
    const candidate=list.find(c=>!games.has(c.shot.game))
    if(candidate){games.add(candidate.shot.game);chosen.push(candidate)}
  }
  pool.sort((a,b)=>b.rank-a.rank)
  if(p.pos===9){
    add(pool.filter(c=>c.day>=100))
    add(pool.filter(c=>c.save))
    add(pool.filter(c=>c.shutout))
    add([...pool].sort((a,b)=>b.strikeouts-a.strikeouts))
  }else{
    add(pool.filter(c=>c.shot.walkoff))
    add(pool.filter(c=>c.day>=100&&!c.shot.walkoff))
    add(pool.filter(c=>c.homer).sort((a,b)=>b.shot.feet-a.shot.feet))
    for(const type of ['Triple','Double','Single'])add(pool.filter(c=>c.shot.type===type&&c.rank>=25))
  }
  if(!chosen.length)add(pool)
  return chosen.sort((a,b)=>a.year-b.year||a.day-b.day).map((c,i)=>{
    c.shot.camera=['Director','Baseline','Outfield','Zone'][i%4]
    c.shot.variant=i
    return c
  })
}
export function flight(s,g,hit,year){
  const [id,,bases,n,side,angle,feet]=hit
  const team=side?g.b:g.a,player=s.people[id]
  return {team,player,shot:shotFromHit(s,g,hit),homer:bases===4,title:player.name,kicker:year+' / '+teams[g.b].stadium,
    text:['','Single','Double','Triple','Home run'][bases]+' in inning '+n+' against '+club(side?g.a:g.b)+'. '+(feet?feet+' feet.':''),
    trace:Number.isFinite(angle)&&feet?[angle,feet]:null}
}
export function seasonFilm(s,h){
  const games=h.boxes||[],scenes=[],year=h.year
  const records=h.standings||h.table?.[0]||[]
  const leader=records.reduce((best,r,i)=>r.w>(records[best]?.w??-1)?i:best,0)
  if(records.length)scenes.push({year,wins:records[leader].w,team:leader,title:year+(h.winner==null?' so far':' in review'),kicker:'Regular season',text:club(leader)+' led the standings with '+records[leader].w+' wins.'})
  const finale=h.winner==null?null:games.at(-1)?.find(g=>[g.a,g.b].includes(h.winner))
  const featured=new Set()
  for(const [from,to,title] of [[0,50,'Opening half'],[50,100,'Stretch run'],[100,games.length,'Postseason']]){
    let best,arm
    for(let n=from;n<Math.min(to,games.length);n++)for(const g of games[n]){
      if(g===finale)continue
      for(const hit of g.hits||[]){
        if(!s.people[hit[0]]||featured.has(hit[0]))continue
        const walkoff=hit[4]===1&&hit[3]>=9&&walkoffWin(g)&&g.hits.at(-1)===hit&&g.decisive?.batter===hit[0]
        const score=(walkoff?900:0)+hit[2]*80+(hit[6]||0)
        if(!best||score>best.score)best={g,hit,score,walkoff,n}
      }
      for(const row of g.players||[]){
        if(!row[8]||featured.has(row[0])||!s.people[row[0]])continue
        const score=row[8]*3+row[6]*.5-row[7]*4
        if(!arm||score>arm.score)arm={g,row,score,n}
      }
    }
    if(best){
      const slide=flight(s,best.g,best.hit,year)
      slide.shot.walkoff=best.walkoff
      if(best.walkoff)slide.shot.runner=best.g.decisive.runner
      featured.add(best.hit[0])
      scenes.push({...slide,kicker:title+' / '+(best.walkoff?'Walk-off / ':'')+slide.kicker})
    }
    if(arm){
      const {g,row,n}=arm,side=row[1],player=s.people[row[0]],other=g.players.find(r=>r[1]!==side&&r[10]>0)
      featured.add(row[0])
      scenes.push({team:side?g.b:g.a,player,title:player.name,kicker:title+' / '+year+' / '+teams[g.b].stadium,
        strikeouts:row[8],text:row[8]+' strikeouts · '+row[7]+' earned runs against '+club(side?g.a:g.b),
        shot:{game:g,people:s.people,pitcher:row[0],batter:other?.[0],side:1-side,inning:1,type:'Strikeout',out:true,variant:n,camera:from===50?'Baseline':'Director'}})
    }
  }
  const winners=new Map()
  for(const [title,id] of h.awards||[])if(['Most Valuable Player','Cy Young Award','Rookie of the Year','Batting Champion','Home Run Leader','Strikeout Leader','Saves Leader','ERA Leader'].includes(title)){
    if(!winners.has(id))winners.set(id,[])
    winners.get(id).push(title)
  }
  for(const [id,honors] of winners){
    const p=s.people[id],row=Array.isArray(h.lines)?h.lines.find(([n])=>n===id):null
    const line=row?.[2]??h.lines?.[id]
    if(p&&line)scenes.push({player:p,team:row?.[1]??p.club,title:p.name,line,honors,year,kicker:year+' / '+honors.join(' · '),text:statText(p,line)})
  }
  if(h.winner!=null)scenes.push(...titleScenes(s,h))
  return scenes
}
export function playerFilm(s,id){
  const p=s.people[id],slides=[{intro:true,player:p,team:p.debutClub??p.homeClub??p.club,title:p.name,kicker:'Player profile / No. '+p.number,
    text:p.debut?'The big league debut came in '+p.debut+' with '+club(p.debutClub??p.club)+'.':'The journey begins with '+club(p.club)+'.'}]
  const clips=careerClips(s,id)
  const path=playerHistory(s,id)
  const connection=path.mates[0]
  if(connection?.years.length>=3){
    const mate=s.people[connection.id]
    slides.push({player:mate,team:p.debutClub??p.club,year:connection.years[0],desk:true,
      kicker:'In the same clubhouse',title:p.name+' & '+mate.name,
      text:connection.years.length+' seasons together · '+connection.titles+' shared States Cup titles'})
  }
  const years=[...s.history,s].map(h=>{
    const row=h===s?s.lines[id]&&[id,p.club,s.lines[id]]:h.lines?.find(([i])=>id===i)
    const champ=championIds(s,h).includes(id)
    const honors=[...new Set((h.awards||[]).filter(([,n])=>n===id).map(([title])=>title))]
    return {h,row,champ,honors}
  })
  const best=years.filter(y=>y.row?.[2]).sort((a,b)=>{
    const score=([,,l])=>p.pos===9?l.so+4*l.w+3*l.sv-l.er:l.h+2*l.hr+l.rbi
    return score(b.row)-score(a.row)
  })[0]
  let rings=0,previous
  const marks=honorFilm(s,id,'record')
  for(const y of years){
    const {h,row,champ,honors}=y
    const chapter=path.years.find(c=>c.year===h.year)
    for(const [day,from,to] of chapter?.trades||[])slides.push({desk:true,team:to,year:h.year,
      title:club(to),kicker:h.year+' · Game '+day,text:p.name+' moved from '+club(from)+' to '+club(to)+'.'})
    if(row&&!chapter?.trades.length&&previous!=null&&row[1]!==previous)slides.push({team:row[1],player:p,year:h.year,title:club(row[1]),kicker:'A new club / '+h.year,text:p.name+' moved from '+club(previous)+' to '+club(row[1])+'.'})
    if(row)previous=row[1]
    const firsts=[]
    for(const [title,v] of Object.entries(p.firsts||{})){
      if(v.year!==h.year)continue
      const day=v.game-1,homeRun=title==='First home run'
      const matches=hit=>hit[0]===id&&(!homeRun||hit[2]===4)
      const game=(homeRun||title==='First hit')&&h.boxes?.[day]?.find(g=>g.hits?.some(matches))
      const hit=game&&game.hits.find(matches)
      const same=hit&&firsts.find(f=>f.shot?.game===game&&f.shot.inning===hit[3]&&f.homer&&homeRun)
      if(same){same.title='First hit · First home run';continue}
      const moment=hit?flight(s,game,hit,h.year):{team:v.club,player:p,text:p.name+' · '+club(v.club)}
      firsts.push({...moment,day,year:h.year,career:true,title,kicker:h.year+' / Game '+v.game})
    }
    const moments=clips.filter(c=>c.year===h.year&&!firsts.some(f=>f.shot&&f.shot.game===c.shot?.game&&
      f.shot.batter===c.shot.batter&&f.shot.inning===c.shot.inning&&f.shot.type===c.shot.type)).map(c=>({...c,career:true}))
    slides.push(...[...firsts,...moments].sort((a,b)=>a.day-b.day))
    const mark=marks.filter(m=>m.year===h.year).at(-1)
    if(mark)slides.push(mark)
    if(row&&(honors.length||y===best)){
      const line=row[2],team=row[1]
      slides.push({career:true,player:p,year:h.year,team,line,honors,kicker:h.year+' / '+club(team),title:honors.slice(0,2).join(' · ')||'Standout season',
        text:[...honors.slice(2),statText(p,line),...(chapter?.index!=null?[(p.pos===9?'ERA':'AVG')+' index '+chapter.index+' · League 100']:[])].join(' · ')})
    }
    if(champ){
      rings++
      for(const scene of titleScenes(s,h)){
        const banner=scene.shot?.banner??(!scene.shot?scene:null)
        if(banner)banner.text=p.name+' · Championship '+rings+' · '+banner.text
        slides.push({...scene,career:true})
      }
    }
  }
  if(p.retired)slides.push(...honorFilm(s,id,'retirement'))
  if(p.inducted)slides.push(...honorFilm(s,id,'induction'))
  slides.push({player:p,team:p.club,totals:true,line:s.career[id]||newStatLine(),kicker:p.inducted?'Hall of Fame / Class of '+p.inducted:p.retired?'Retired in '+p.retired:'Career to date',title:p.name,
    text:statText(p,s.career[id])+(rings?' · '+rings+'× States Cup champion':'')})
  return slides
}
// Archived ceremonies use the season's club and its actual roster, even if
// the honoree has since retired or signed elsewhere.
function tribute(s,kind,year,team,player,title,text,ids=[]){
  return {team,year,player,title,text,ceremony:kind,
    guests:ids.filter(id=>id!==player.uid).map(id=>s.people[id]).filter(Boolean).slice(0,8),
    kicker:year+' / '+club(team)+' / '+teams[team].stadium}
}
export function ringFilm(s,h){
  if(!h||h.winner==null)return []
  const ids=championIds(s,h),hero=s.people[ids[0]]
  if(!hero)return []
  return [tribute(s,'ring',h.year+1,h.winner,hero,'Championship rings',
    h.year+' States Cup champions · '+club(h.winner)+' · '+ids.length+' honorees',ids)]
}
function recordsFor(s,id){
  const records=[]
  for(const h of [...s.history,s]){
    const book=h===s?s.records:h.recordBook?.records
    for(const [key,entry] of Object.entries(book||{})){
      if(entry.id!==id||entry.year!==h.year)continue
      const team=h.boxes?.[entry.day-1]?.find(g=>g.players?.some(r=>r[0]===id))
      const side=team?.players.find(r=>r[0]===id)?.[1]
      const clubId=team?(side?team.b:team.a):h.lines?.find?.(r=>r[0]===id)?.[1]??s.people[id].club
      records.push({key,entry,team:clubId})
    }
  }
  return records
}
export function honorFilm(s,id,kind){
  const p=s.people[id]
  if(!p)return []
  const team=p.club,career=s.career[id]||{},total=statText(p,career)
  if(kind==='record')return recordsFor(s,id).map(({key,entry,team})=>{
    const card=tribute(s,'record',entry.year,team,p,p.name+' · '+entry.amount,key+' · League record · Game '+entry.day,
      s.clubs?.[team]?.[0]||[])
    card.record=entry.amount
    return card
  })
  const retired=kind==='retirement',year=retired?p.retired:p.inducted
  if(!year)return []
  const h=s.history.find(h=>h.year===p.retired)
  const ids=(h?.lines||[]).filter(row=>row[1]===team).map(row=>row[0])
  const exit=tribute(s,kind,year,team,p,p.name, (retired?'Final salute':'Hall of Fame · Class of '+year)+' · '+total,ids)
  if(retired)return [exit]
  const debut=p.debut?'I got my first chance in '+p.debut+' with the '+teams[p.debutClub??team].nickname+'. ':''
  const rings=completed(s).filter(report=>championIds(s,report).includes(id))
  const reflection=rings.length?'I still remember that clubhouse in '+rings[0].year+'. Every name on that roster belongs up here with me.':
    p.pos===9?'To my catchers, thank you for knowing exactly when to come out to that mound.':'To every teammate who picked me up after an 0-for-4, thank you.'
  return [exit,{...exit,speech:true,title:p.name+' · Induction speech',text:'“'+debut+reflection+' To the fans in '+teams[team].city+', this honor is yours too.”'}]
}
export function historyFilm(s){
  const counts=new Map(),slides=[]
  for(const h of completed(s)){
    const count=(counts.get(h.winner)||0)+1
    counts.set(h.winner,count)
    const scene=clincher(s,h)
    slides.push({...scene,kicker:'States Cup / Title '+count})
    for(const id of s.hall.filter(id=>s.people[id].inducted===h.year).slice(0,1)){
      const p=s.people[id]
      slides.push({player:p,line:s.career[id],year:h.year,honors:['Hall of Fame'],team:p.club,kicker:h.year+' / Hall of Fame spotlight',title:p.name,text:statText(p,s.career[id])})
    }
  }
  const best=[...counts].sort((a,b)=>b[1]-a[1])[0]
  if(best)slides.push({team:best[0],title:club(best[0]),kicker:counts.size+' different champions',text:best[1]+' States Cup titles across '+completed(s).length+' seasons.'})
  return slides
}
export function exhibits(s,team){
  const legend=heritage[teams[team].id]
  return [{team,title:club(team),kicker:'Established '+legend.year,text:legend.origin||legend.story||teams[team].stadium},
    {team,title:legend.legend,kicker:'Founding captain',text:'Retired number '+legend.number},
    ...completed(s).filter(h=>h.winner===team).map(h=>clincher(s,h)),
    ...s.hall.map(id=>s.people[id]).filter(p=>p.club===team).map(p=>({team,title:p.name,kicker:'Hall of Fame / '+p.inducted,text:statText(p,s.career[p.uid])}))]
}

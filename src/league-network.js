import {teams} from './data/teams.js'
import {division,divisions,stages,needed} from './universe-data.js'
import {gameStory,gameScenes,flight,walkoffWin} from './league-stories.js'

const desk=(team,kicker,title,text)=>({team,kicker,title,text,desk:true})
const podium=(team,player,question,text)=>({
  team,player,ceremony:'conference',speech:true,kicker:question,title:player.name,text
})
function manager(t,name=t.manager){
  return {id:'press-'+t.id,name,number:80,staff:true,model:'man',height:72,weight:206,hairStyle:'Cropped',hairColor:8}
}

// Read only the selected week. Earlier editions must not know any later scores.
export function weeklyShow(s,h,week){
  const start=week*7,end=Math.min(h.boxes.length,start+7)
  if(start<0||end<=start)return []
  const rows=teams.map((t,i)=>({i,w:0,l:0,diff:0,won:0,lost:0}))
  const hits=[],arms=[],finishes=[],games=[]
  for(let d=0;d<end;d++)for(const g of h.boxes[d]){
    const win=g.runs[1]>g.runs[0]?g.b:g.a,loss=win===g.a?g.b:g.a
    if(d<100){
      rows[win].w++;rows[loss].l++
      const diff=g.runs[1]-g.runs[0]
      rows[g.b].diff+=diff;rows[g.a].diff-=diff
    }
    if(d<start)continue
    rows[win].won++;rows[loss].lost++
    games.push(g)
    if(walkoffWin(g))finishes.push(g)
    for(const r of g.players||[]){
      if(!s.people[r[0]])continue
      if(r[6]>=12)arms.push({g,r,score:r[8]*2+r[6]-4*r[7]})
      if(r[3]){
        const hit=g.hits?.filter(row=>row[0]===r[0]).sort((a,b)=>b[2]-a[2]||b[6]-a[6])[0]
        if(hit)hits.push({g,r,hit,score:r[3]+r[4]*4+r[5]*2+hit[2]})
      }
    }
  }
  if(!games.length)return []
  const edition=h.year+'  /  Week '+(week+1)
  const best=rows.sort((a,b)=>b.won-a.won||a.lost-b.lost||b.diff-a.diff)[0]
  const slides=[desk(best.i,edition+'  /  State League Network',teams[best.i].nickname+' go '+best.won+'–'+best.lost,
    (games.length===1?'One game. ':games.length+' games around the league. ')+(finishes.length===1?'One walk-off win.':finishes.length?finishes.length+' walk-off wins.':'No walk-offs this week.'))]
  const lastWeek=h.winner!=null&&end===h.boxes.length
  const close=lastWeek?games.at(-1):finishes.at(-1)
  const trade=h.deals?.findLast(([day])=>day>=start&&day<end)
  if(trade){
    const [,x,y,a,b,left,right]=trade
    const names=ids=>ids.map(id=>s.people[id]?.name).filter(Boolean).join(' and ')
    slides.push(desk(a,edition+'  /  Trade desk',teams[a].id+' and '+teams[b].id+' make a deal',
      teams[a].nickname+' receive '+names(right||[y])+'. '+teams[b].nickname+' receive '+names(left||[x])+'.'))
  }
  const used=new Set([close])
  const top=hits.sort((a,b)=>b.score-a.score).find(x=>!used.has(x.g))
  if(top){
    const {g,r,hit}=top,scene=flight(s,g,hit,h.year)
    scene.kicker=edition+'  /  At the plate'
    scene.text=r[3]+' for '+r[2]+' · '+r[4]+' HR · '+r[5]+' RBI against '+teams[r[1]?g.a:g.b].nickname
    slides.push(scene);used.add(g)
  }
  const power=hits.filter(x=>!used.has(x.g)&&x.hit[2]===4&&x.hit[6]>0).sort((a,b)=>b.hit[6]-a.hit[6])[0]
  if(power){
    const scene=flight(s,power.g,power.hit,h.year)
    slides.push({...scene,kicker:edition+'  /  Deep drive'})
  }
  const ace=arms.sort((a,b)=>b.score-a.score)[0]
  if(ace){
    const {r,g}=ace,p=s.people[r[0]],team=r[1]?g.b:g.a
    const opp=teams[r[1]?g.a:g.b]
    const last=g.lastPlay
    if(last?.type==='Strikeout'&&last.pitcher===r[0]&&g!==close){
      slides.push({team,title:p.name,kicker:edition+'  /  On the mound',text:'Against '+opp.nickname,
        player:p,shot:{...last,out:true,game:g,people:s.people}})
    }
    slides.push(podium(team,p,'What stood out against '+opp.nickname+'?',
      'I got '+r[8]+' strikeouts in '+Math.floor(r[6]/3)+['','⅓','⅔'][r[6]%3]+' innings. '+
      (r[7]?'They got to me for '+r[7]+' earned '+(r[7]===1?'run.':'runs.'):'We kept them off the board while I was out there.')))
  }
  if(start<100){
    const leader=rows.sort((a,b)=>b.w-a.w||b.diff-a.diff)[0]
    const race=rows.filter(t=>division(t.i)===division(leader.i))
    slides.push(desk(leader.i,edition+'  /  '+divisions[division(leader.i)],teams[leader.i].state+' on top',
      race.map(t=>teams[t.i].id+'  '+t.w+'–'+t.l).join('    /    ')))
  }
  if(close){
    const final=lastWeek
    const row=gameStory(s,h,close,'Last word')
    const scenes=gameScenes(s,{...row,final,h:final?h:null})
    for(const scene of scenes){
      if(scene.shot){
        scene.kicker=edition+'  /  '+teams[close.a].id+' at '+teams[close.b].id
        scene.text=(scene.shot.side?'Bottom':'Top')+' of inning '+scene.shot.inning+' · '+teams[close.b].stadium
      }else scene.desk=true
      slides.push(scene)
    }
  }
  return slides
}

// Advance series records one game at a time, using each game's actual home side.
export function roadToCup(s,h){
  if(h.winner==null)return []
  const slides=[]
  for(const [n,round] of (h.rounds||[]).entries()){
    const series=round.find(m=>m.winner===h.winner)
    if(!series?.results?.length)continue
    const other=series.high===h.winner?series.low:series.high
    const title=h.year+'  /  '+stages[n]
    let w=0,l=0
    slides.push(desk(h.winner,title,teams[h.winner].nickname+' vs. '+teams[other].nickname,
      'First to '+needed[n]+' wins. Game 1 at '+teams[series.results[0][1]].stadium+'.'))
    if(slides.length===1)slides[0].read='story-548'
    for(const [j,[a,b,x,y,d]] of series.results.entries()){
      const g=h.boxes?.[d]?.find(g=>g.a===a&&g.b===b)||{a,b,runs:[x,y]}
      const win=(x>y?a:b)===h.winner
      if(win)w++;else l++
      const final=n===h.rounds.length-1&&j===series.results.length-1
      const label=title+'  /  Game '+(j+1)
      const row=gameStory(s,h,g,label)
      const scenes=gameScenes(s,{...row,final,h})
      if(!final&&!scenes[0].shot&&g.hits?.length){
        const hit=g.hits.filter(r=>r[4]===Number(y>x)&&s.people[r[0]]).sort((a,b)=>b[2]-a[2])[0]
        if(hit&&!row.walkoff)scenes[0]=flight(s,g,hit,h.year)
      }
      for(const scene of scenes)if(scene.shot){
        scene.kicker=label
        scene.text=teams[a].id+' at '+teams[b].id+' · '+teams[b].stadium
        slides.push(scene)
      }
      if(final&&slides.at(-1)?.shot?.final)continue
      const state=w===l?'Series tied':w===needed[n]?'Advance':w>l?'Lead':'Trail'
      slides.push(desk(row.team,label+'  /  Final',teams[row.team].nickname+' win '+row.score,
        teams[h.winner].nickname+' · '+(final?'Champions':state)+' '+w+'–'+l))
    }
  }
  return slides
}

export function pressConference(g,star){
  const side=Number(g.runs[1]>g.runs[0]),team=g.teams[side],other=g.teams[1-side]
  const p=star.player,line=g.stat(p)
  const moments=g.atBats.filter(a=>a.half===side&&a.runs)
  const play=g.walkoff?moments[0]:moments.slice().sort((a,b)=>b.runs-a.runs)[0]
  const best=moments.find(a=>a.id===p.id)
  const margin=g.runs[side]-g.runs[1-side]
  const own=line.pitches?
    'I got '+line.so+' strikeouts and gave up '+line.ra+' '+(line.ra===1?'run':'runs')+' on '+line.pitches+' pitches.':
    'I went '+line.h+' for '+line.ab+'. '+(best?'That '+best.what.toLowerCase()+' drove in '+best.runs+'.':line.rbi?'I drove in '+line.rbi+'.':'The other guys picked me up.')
  const moment=play?play.inning+' · '+play.name+' at the plate. '+play.what+'. '+(play.runs===1?'One run came':play.runs+' runs came')+' home.':
    'We finished '+g.runs[side]+'–'+g.runs[1-side]+' against '+other.nickname+'.'
  const pitcher=g.players[side].map(p=>({p,l:g.stat(p)})).filter(r=>r.l.pitches).sort((a,b)=>b.l.outs-a.l.outs)[0]
  const result=[podium(team.index,p,'Player of the game  /  How did you contribute?',own),
    podium(team.index,manager(team),g.walkoff?'What won it at the end?':margin===1?'Where did that one run come from?':'What changed the game?',moment)]
  if(pitcher&&pitcher.p.id!==p.id)result.push(podium(team.index,pitcher.p,'How did you handle '+other.nickname+'?',
    'I faced them for '+Math.floor(pitcher.l.outs/3)+['','⅓','⅔'][pitcher.l.outs%3]+' innings. '+pitcher.l.so+' strikeouts on '+pitcher.l.pitches+' pitches.'))
  const swing=g.atBats.filter(a=>a.odds&&a.odds[0]!==a.odds[1]).sort((a,b)=>Math.abs(b.odds[1]-b.odds[0])-Math.abs(a.odds[1]-a.odds[0]))[0]
  if(swing){
    const [a,b]=swing.odds,side=Number(b>a)
    const t=g.teams[side]
    result.splice(1,0,desk(t.index,'Win probability  /  '+swing.inning,'Turning point',
      swing.name+' · '+swing.what+'. '+t.nickname+' win estimate rose from '+(side?a:100-a)+'% to '+(side?b:100-b)+'%.'))
  }
  return result.map(slide=>({...slide,venue:g.teams[1].index}))
}

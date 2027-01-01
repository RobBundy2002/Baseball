import * as T from 'three'
import {roundBases,showCooler} from './celebration.js'
import {runThroughFirst} from './finish.js'
import {signature} from './scouting.js'
import {smooth} from './fielding.js'

const vec=(...v)=>new T.Vector3(...v)
const limit=x=>Math.min(1,Math.max(x,0))
const heading=v=>Math.atan2(v.x,v.z)
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t

// Separate the actual winner from the last pitcher's roster. On a walk-off
// the offense is already on the field. Carry its runners through the ruling.
export function walkoffMoment(g,finish={}){
  const hit=g.play?.runners?.at(-1)
  const type=finish.finishType?.toLowerCase()
  const base=type==='home run'||g.play?.homer||g.play?.insideHomer?4:
    type==='triple'?3:type==='double'?2:finish.finishType?1:Math.max(1,Math.min(4,g.play?.hitBases||Math.floor(hit?.pos||1)))
  const start=Math.max(0,Math.min(base,hit?.pos??(base===4?.85:.2)))
  const arrival=(base-start)*(base===4?4.2:3.42)
  return {base,start,arrival,duration:arrival+10.5,hero:g.hitter,runner:finish.runner??g.winningRunner?.uid}
}

export function cupCamera(view,g,age,eye,focus,lens){
  if(view.cupOpening?.key!==g.cameraId||age<view.cupOpening.age){
    const from=view.camera.position.clone()
    const depth=Math.max(4,Math.min(28,from.distanceTo(focus)))
    view.cupOpening={key:g.cameraId,from,aim:view.camera.getWorldDirection(vec()).multiplyScalar(depth).add(from),lens:view.camera.fov}
  }
  const opening=view.cupOpening
  opening.age=age
  const blend=smooth(age/1.38)
  view.shot(opening.from.clone().lerp(eye,blend),opening.aim.clone().lerp(focus,blend),opening.lens+(lens-opening.lens)*blend)
}

export function walkoffRush(view,g,age,actor){
  const {hero,base,start,arrival,runner}=g.cupWalkoff
  const team=g.teams[1],home=base===4,t=age-arrival
  const crew=Array.from(new Map([...team.roster,...team.bench,...team.pen,...(team.reserves||[]),...(g.cupRoster||[])].filter(p=>p.id!==hero.id).map(p=>[p.id,p])).values())
  const dug=vec(...view.park.userData.entries[1]).setY(.012)
  const bag=roundBases(base)
  const lane=dug.clone().sub(bag).setY(0).normalize()
  const path=home?vec(.45,0,.89):lane.clone()
  const center=bag.clone().addScaledVector(path,home?1.28:5.45)
  const prog=start+(base-start)*limit(age/Math.max(.001,arrival))
  const pos=roundBases(prog),direction=roundBases(Math.min(base,prog+.02)).sub(roundBases(Math.max(0,prog-.025)))
  const drift=limit(t/(home?.65:1.6))
  pos.lerp(center,drift*(2-drift))
  const leap=Math.sin(Math.PI*limit((t+.14)/.59))
  pos.y+=leap*(home?.52:.24)
  const star=actor(view,g,hero,1,'run')
  star.root.position.copy(pos)
  const wave=smooth((t+.3)/.55)
  const yaw=turn(heading(direction),heading(path),smooth((t+.15)/.55))
  const facing=turn(yaw,.11,smooth((t-.68)/1.52))
  const lift=g.gameWin?0:smooth((t-6.65)/1.35)
  // Keep the winning runner and anyone already on base out of the cooler crew.
  const carriers=crew.filter(p=>(runner==null||p.uid!==runner)&&
    !g.play?.runners?.some(r=>r.player.id===p.id)).slice(-2)
  const distance=dug.distanceTo(center),travel=Math.max(1.2,distance/7.7)
  const dump=t-Math.max(2.85,travel-arrival+1.12)
  const duck=carriers.length===2?smooth((dump+.1)/.28)*(1-smooth((dump-1)/.46)):0
  star.root.rotation.y=facing
  const pace=t<0?(home?6.55:8):home?3.8*(1-drift):6.8*(1-drift)
  star.pose(age,{live:true,sprint:{meters:prog*27.43+drift*(2-drift)*(home?1.28:5.45),pace,top:8},
    duck,celebrate:(1-duck)*Math.max(wave,home?.82*smooth(prog-2):0),gesture:signature(hero),burst:{age:t,power:1,side:1,hero:true},cup:!g.gameWin&&t>=6?lift:null})
  if(carriers.length===2){
    const progress=limit(1+(dump+1.1)/travel)
    const retreat=smooth((dump-1.54)/1.25)
    const headingIn=turn(heading(center.clone().sub(dug)),0,smooth((progress-.65)/.35))
    const anchor=dug.clone().lerp(center,progress)
    anchor.z-=2.4*retreat
    const raise=smooth((dump+1.09)/.59)*(1-smooth((dump-1.56)/.6))
    if(progress>0)showCooler(view,anchor,headingIn,star,dump,raise)
    for(const [i,p] of carriers.entries()){
      const side=i?1:-1,model=actor(view,g,p,1,'lineup')
      model.root.position.copy(anchor).add(vec(side*.66,0,-.85).applyAxisAngle(vec(0,1,0),headingIn))
      model.root.rotation.y=headingIn
      model.pose(age,{live:true,carrySide:side,lift:raise,sprint:{meters:distance*progress+2.4*retreat,
        pace:progress>0&&progress<1?7.7:retreat>0&&retreat<1?2:0,top:8}})
    }
  }
  for(const [i,p] of crew.entries()){
    if(carriers.length===2&&carriers.includes(p))continue
    // The scorer comes back from foul ground. The other players stream
    // out of the home dugout in waves and leave the baseline open.
    const scored=runner!=null&&p.uid===runner
    const player=actor(view,g,p,1,scored?'run':'lineup')
    const startPt=scored?vec(0,.012,0):dug.clone().add(vec(i*.48-3,0,-i*.36))
    const angle=(i%2?1:-1)*(.89+((Math.floor(i/2)+hero.number)%Math.ceil(crew.length/2)+.5)/Math.ceil(crew.length/2)*1.58)
    const r=1.35+.78*(i%3)+.45*(i>9)
    const goal=center.clone().add(vec(Math.sin(angle)*r,0,Math.cos(angle)*r))
    const waiting=goal.clone().addScaledVector(lane,home?1.75:1.2)
    if(home)waiting.z=Math.min(-1.42,waiting.z)
    const delay=scored?0:.085*(i%6)+.29*Math.floor(i/6)
    const dist=startPt.distanceTo(waiting)
    const u=limit((age-delay)/(Math.max(.15,dist)/(6.6+(i%4)*.41)))
    const f=u+.14*Math.sin(u*Math.PI)
    const at=player.root.position.copy(startPt).lerp(waiting,f)
    const join=smooth((t-.11-i*.034)/1.02)*smooth(u)
    at.lerp(goal,join)
    const cheer=smooth((u-.72)/.28)
    const jump=limit((t-.18-i*.079)/.58)
    at.y+=cheer*(.23*4*jump*(1-jump)+.14*Math.max(0,Math.sin(t*5.2+i*1.62))**3)
    player.root.rotation.y=turn(heading(waiting.clone().sub(startPt)),heading(pos.clone().sub(at)),cheer)
    player.pose(age+i*.24,{live:true,sprint:{meters:dist*f+join*waiting.distanceTo(goal),pace:u>0&&u<1?7*(1-cheer):0,top:8},
      gesture:[7,1,4,8][i%4],celebrate:cheer,burst:{age:t-i*.09,power:.92,side:i%2?1:-1,hero:false}})
  }
  const wide=smooth((t-1.1)/2.91),tight=smooth((t-5.65)/2.37)
  const angle=-.49+.72*smooth((t+2.31)/7.8)
  const splash=smooth((dump+1.5)/1.4)*(1-smooth((dump-1.2)/1.5))
  const radius=10+wide*4-tight*6-splash*6.7
  const focus=pos.clone().setY(1.12+.42*lift)
  const eye=focus.clone().add(vec(Math.sin(angle)*radius,1.83+3.91*wide-4.6*tight-3.1*splash,Math.cos(angle)*radius))
  if(home&&t<0){
    const follow=pos.clone().lerp(vec(0,5,-19.4),.46)
    follow.y=5.1
    eye.lerp(follow,1-smooth((t+2.4)/2.4))
  }
  cupCamera(view,g,age,eye,focus,Math.max(39,51/view.camera.aspect))
  return {center,age:t+.6,lift}
}

// Derive the host of the celebration from possession at the final out.
// Freeze the origins once so a late score update can't move the huddle.
export function defensiveMoment(g){
  const p=g.play
  const end=p?.caught?p.catchIndex:p?.holder>=0?p.holder:p?.pickup?.index
  const last=Number.isInteger(end)&&end>=0&&end<9?end:1
  const strike=!p&&last===1
  const kind=strike?'strikeout':p?.caught?'catch':p?.tag||p?.ruling?.tag?'tag':'force'
  const positions=g.fielders.map(([x,z])=>vec(x,0,z))
  const field=positions.map((_,i)=>g.defender(i))
  const star=strike?0:last
  const start=positions[star]
  const distance=Math.hypot(start.x,start.z+18.44)
  const target=strike?vec(0,.24,-18.44):start.clone().lerp(vec(0,0,-18.44),Math.min(.78,kind==='catch'?.54:.3))
  const delay=kind==='catch'?.68:kind==='tag'?.52:strike?.09:.28
  const run=start.distanceTo(target)
  const meet=strike?2.35:Math.max(1.95,delay+run/7.3)
  const partner=strike?1:positions.map((pos,i)=>[i,pos.distanceTo(target)]).filter(([i])=>i!==star).sort((a,b)=>a[1]-b[1])[0][0]
  const seed=(field[star].number+g.inning*7+g.teams[1-g.half].seed)>>>0
  const liftAt=Math.max(6.7,meet+3.32,distance/10+2.25)
  return {field,positions,star,partner,kind,target,meet,delay,seed,liftAt,duration:liftAt+4.1}
}

export function defenseRush(view,g,age,actor,m){
  const {field,positions,star,partner,kind,target,meet,delay,seed,liftAt}=m
  const side=1-g.half,team=g.teams[side]
  const entries=view.park.userData.entries
  const dugout=vec(...entries[side]).setY(.012)
  const pen=view.park.userData.tour?.pens?.find(p=>p.side===side)
  const roster=[field[star],field[partner],...field,...team.roster,...team.bench,...team.pen,...(team.reserves||[]),...(g.cupRoster||[])]
  const squad=[...new Map(roster.filter(Boolean).map(p=>[p.id,p])).values()]
  const battery=kind==='strikeout',catchPlay=kind==='catch'
  const jump=battery?Math.sin(Math.PI*limit((age-meet+.32)/.99)):0
  const hug=smooth((age-meet+.36)/.47)*(1-smooth((age-meet-1.09)/.86))
  const lift=smooth((age-liftAt-.51)/1.37)
  const hero=vec()
  for(const [i,person] of squad.entries()){
    const slot=field.findIndex(p=>p.id===person.id)
    const model=actor(view,g,person,side,'lineup')
    let origin=slot>=0?positions[slot]:dugout.clone().add(vec(i*.39-5,0,-i*.14))
    if(slot<0&&pen&&(person.relief||person.pos===9))origin=vec(...pen.P((i%4)-2,.03,-1.64))
    const arc=(i*2.39996+seed*.7)%6.283185
    const angle=i===1?0:1.01+arc*.69
    const radius=i===0?0:i===1?.55+(1-hug)*1.02:1.53+(i%3)*.77
    const goal=target.clone().add(vec(Math.sin(angle)*radius,0,Math.cos(angle)*radius))
    const wait=i===0?delay:slot<0?.15+.12*(i%6):.07*(i%5)
    const d=origin.distanceTo(goal)
    const duration=i===0&&battery?0:i<2?Math.max(.3,meet-wait):d/(7.18+.3*(i%4))
    const u=duration?limit((age-wait)/duration):1
    const f=u+.093*Math.sin(u*Math.PI)
    const pos=model.root.position.copy(origin).lerp(goal,f)
    if(i===1)pos.y+=jump*.64
    const excited=smooth((u-.72)/.28)
    if(!i){
      if(catchPlay)pos.y+=.24*Math.sin(Math.PI*limit((age-.11)/.47))
      hero.copy(pos)
    }else if(i>1)pos.y+=excited*.22*Math.max(0,Math.sin(age*5.4+i+seed))**3
    const opening=heading(goal.clone().sub(origin))
    const facing=i===0?0:i===1?Math.PI*(1-smooth((age-meet-1)/1.7)):heading(target.clone().sub(goal))
    model.root.rotation.y=turn(opening,facing,excited)
    if(i===1)pos.x-=1.2*smooth((age-meet-1)/1.56)
    const cheer=Math.max(!i?1-smooth(age/.91):0,excited)
    model.pose(age+i*.13,{live:true,sprint:{meters:f*d,pace:u>0&&u<1?7.5*(1-excited):0,top:8},
      embrace:i<2?hug:0,cup:!i&&age>=liftAt?lift:null,gesture:!i?(catchPlay?1:7):[1,4,7,8][(i+seed)%4],
      burst:{age:age-(i?meet+.09*i:0),power:.84,side:i%2?1:-1,hero:!i},celebrate:cheer*(i<2?1-hug:1)})
  }
  const air=age-(battery?.17:delay*.86)
  if(air>=0&&air<2.4){
    const source=positions[battery?1:star]
    view.baseball.visible=true
    view.baseball.position.copy(source).add(vec(.28+air*(seed%2?1.6:-1.6),1.8+air*(11-4.905*air),air*.55))
    view.baseball.scale.setScalar(1)
  }
  const wide=smooth((age-meet+.23)/2.6),close=smooth((age-liftAt+.95)/2.35)
  const bearing=(seed%2?1:-1)*(.66+.18*(seed%4))*(1-smooth(age/(liftAt+1.6)))
  const span=8.1+wide*5.35-close*6.1
  const focus=hero.clone().add(vec(0,1.14+jump*.27+lift*.4,0))
  if(battery)focus.z+=Math.max(0,1-age/meet)*9.24
  const eye=focus.clone().add(vec(span*Math.sin(bearing),1.41+wide*3.35-close*4.3,span*Math.cos(bearing)))
  cupCamera(view,g,age,eye,focus,Math.max(38,52/view.camera.aspect))
  return {center:target,lift,ready:age>=liftAt}
}
// Preserve the losing team on the same field while the camera picks up
// the celebration. A retired batter still finishes the sprint past first.
export function clearField(view,g,age,actor){
  const batter=g.play?.runners?.at(-1)
  if(!g.cupWalkoff){
    if(!batter)return
    const time=(g.play.elapsed||0)+age
    const exit=runThroughFirst(batter,time)
    if(!exit)return
    const player=actor(view,g,g.hitter,g.half,'run')
    const coast=Math.max(0,age-2.1)
    player.root.position.set(exit.position[0]+coast*.81,.014,exit.position[1]+coast*.88)
    player.root.rotation.y=2.35-exit.turn-1.2*smooth(coast)
    player.pose(age,{live:true,sprint:{pace:Math.max(exit.pace,coast?1.2:0),meters:exit.meters+coast*1.2,top:8}})
    return
  }
  const entry=vec(...view.park.userData.entries[0]).setY(0)
  for(const [i,o] of view.fielders.entries()){
    const [x,z]=g.fielders[i]
    const wait=.32+.22*(i%4)
    const meters=Math.max(0,age-wait)*2.65
    const direction=entry.clone().sub(vec(x,0,z))
    if(meters>direction.length())continue
    const target=heading(direction)
    const position=vec(x,0,z).addScaledVector(direction.normalize(),meters)
    o.root.visible=true
    o.root.position.copy(position)
    o.root.rotation.y=target
    o.pose(age+i*.1,{live:true,speed:meters>0?.035:0,sprint:{meters,pace:meters>0?2.65:0,top:5},emotion:-.65})
  }
}

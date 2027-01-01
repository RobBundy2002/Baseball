// Start after the article in "the [club]" when the PA lead-in supplies it.
// Offsets in hundredths of a second, indexed like the matchup recordings.
const clubStart=[29,24,23,23,19,22,24,19,19,20,22,24,24,30,22,24,18,17,18,15,16,15,15,22,21,18,
  13,12,12,12,12,11,12,12,20,19,21,17,18,16,14,19,18,24,20,18,22,25,18,18,17]
// Quiet gap between the two names in each PA recording, in hundredths.
const managerBreak=[71,74,75,56,66,61,42,70,78,93,91,68,68,80,64,67,61,83,69,77,39,62,70,80,61,54,62,61,57,60,70,60,68,81,73,68,56,82,35,76,58,66,60,73,70,74,71,77,69,47]
export const teamClip=t=>'matchup-'+(t.id==='VA'&&t.nickname==='Cardinals'?50:t.index)
const line=i=>'pregame-'+i
const play=i=>'calls-'+i
const intro=i=>'opening-'+i
export function opening(opts,cloud,rivalry,variation=0,game,station){
  const {away,home,time}=opts
  const weather=cloud>.69?4:time===2?1:cloud>.48?3:time===0?2:0
  const local=away.id==='AK'&&home.id==='VA'&&home.nickname==='Cardinals'
  const call=local?[intro(5)]:['venues-'+home.index,teamClip(away),intro(6),teamClip(home)]
  const park=rivalry?9:home.dims[1]>=406?7:8
  const openers=[intro(weather),'leagueOpen-0','leagueOpen-1','leagueOpen-2']
  if(rivalry)openers.push('leagueOpen-3')
  if(opts.innings===1)openers.push('leagueOpen-6')
  if(opts.franchise||opts.universe)openers.push(opts.championship?'leagueOpen-5':'leagueOpen-4')
  const topics=[intro(park),'leagueRead-5']
  if(opts.innings===3||opts.innings===9)topics.push(opts.innings===3?'leagueRead-3':'leagueRead-4')
  const [a,h]=opts.records||[]
  if(a&&h&&a.w+a.l>0){
    const lead='leagueRead-'+(h.w>a.w?0:h.w<a.w?1:2)
    topics.unshift(lead,lead)
  }
  const opener=opts.championship?'leagueOpen-5':rivalry&&variation%2?'leagueOpen-3':openers[variation%openers.length]
  const ident=['SLB Sports','Coastline','Night Shift'].indexOf(station)
  return [[0,[ident>=0&&!opts.championship&&variation%3!==0?'host-'+ident:opener]],[6.92,call],
    [18.84,[topics[Math.floor(variation/7)%topics.length]]]]
}

// The visiting PA's straight reads work for both lineups. Tighten the
// silence inside position names while keeping the original speech samples.
export const positionRead=key=>typeof key==='string'&&/^(visitor-[2-9]|lineupPASolo-([2-9]|10|11))$/.test(key)
export function quickRead(buffer,context){
  if(!buffer.getChannelData||!context.createBuffer)return buffer
  const input=buffer.getChannelData(0),rate=buffer.sampleRate
  const step=Math.round(rate*.005),keep=[]
  let quiet=0
  for(let i=0;i<input.length;i+=step){
    let peak=0
    for(let j=i;j<Math.min(input.length,i+step);j++)peak=Math.max(peak,Math.abs(input[j]))
    quiet=peak<.006?quiet+1:0
    if(quiet<11)keep.push(i)
  }
  if(!keep.length)return buffer
  const out=context.createBuffer(buffer.numberOfChannels,keep.length*step,rate)
  for(let c=0;c<buffer.numberOfChannels;c++){
    const a=buffer.getChannelData(c),b=out.getChannelData(c)
    keep.forEach((i,k)=>b.set(a.subarray(i,i+step),k*step))
  }
  return out
}

export function createBooth(mix=1){
  let context,master,last,level=1,generation=0,until=0,echo=.102,gain=.115
  const playing=new Set(),cache=new Map(),levels=new WeakMap()
  let pending=false
  function unlock(){
    if(!window.AudioContext)return
    if(!context){
      context=new AudioContext()
      master=context.createGain()
      master.gain.value=level
      master.connect(context.destination)
    }
    if(context.state!=='running')context.resume().catch(()=>{})
  }
  function stop(){
    generation++;until=0;last=null;pending=false
    for(const source of playing)source.stop()
    playing.clear()
  }
  // Keep decoded sounds bounded across rematches. Active sources hold
  // their own buffers, so eviction never interrupts an in-progress call.
  const sizes=new Map(),budget=32*1024*1024
  let used=0
  function fetchClip(key){
    const file=typeof key==='number'?'booth':typeof key==='string'&&key.startsWith('manager')?
      key.replace(/^manager(Given|Family)-/,'manager-'):key
    if(!cache.has(file)){
      const bytes=async()=>{
        if(typeof file==='object')return Uint8Array.from(atob(file.wav),c=>c.charCodeAt(0)).buffer
        const path=file==='booth'?file:'broadcast/'+file
        const r=await fetch(import.meta.env.BASE_URL+'sounds/'+path+'.wav')
        if(!r.ok)throw Error('Missing booth clip')
        return r.arrayBuffer()
      }
      cache.set(file,bytes().then(data=>context.decodeAudioData(data)).then(buffer=>{
        if(positionRead(file))buffer=quickRead(buffer,context)
        // Match dialogue levels once on decode, excluding silent lead-ins.
        if(file!=='booth'&&typeof file==='string'&&buffer.getChannelData){
          const data=buffer.getChannelData(0)
          let peak=0,total=0,n=0
          for(let i=0;i<data.length;i++){
            const a=Math.abs(data[i])
            if(a>peak)peak=a
            if(a>.012){total+=a*a;n++}
          }
          if(n)levels.set(buffer,Math.max(.72,Math.min(1.55,.165/Math.sqrt(total/n),1.06/peak)))
        }
        const bytes=buffer.length*buffer.numberOfChannels*4
        used+=bytes
        sizes.set(file,bytes)
        for(const [old,size] of sizes){
          if(used<=budget)break
          sizes.delete(old)
          cache.delete(old)
          used-=size
        }
        return buffer
      }).catch(()=>{cache.delete(file);return null}))
    }else if(sizes.has(file)){
      const size=sizes.get(file)
      sizes.delete(file)
      sizes.set(file,size)
    }
    return cache.get(file)
  }
  function preload(keys){
    unlock()
    if(context)keys.forEach(fetchClip)
  }
  async function call(index,force=false){
    if(index==null)return
    unlock()
    if(!context||!force&&(pending||context.currentTime<until||last===index))return
    if(force)stop()
    const token=++generation,requested=context.currentTime
    pending=true
    const keys=Array.isArray(index)?index:[index]
    const pa=typeof keys[0]==='string'&&keys[0].startsWith('lineupPASolo-')
    const home=pa&&keys[0]!=='lineupPASolo-0'||keys[0]==='visitor-11'
    const data=await Promise.all(keys.map(fetchClip))
    if(token!==generation)return
    pending=false
    if(data.some(clip=>!clip)||!force&&context.currentTime-requested>.72)return
    last=index
    let start=context.currentTime+.01
    for(let i=0;i<keys.length;i++){
      const key=keys[i],buffer=data[i]
      const old=typeof key==='number'
      const club=pa&&i===1&&typeof key==='string'&&key.startsWith('matchup-')
      const given=typeof key==='string'&&key.startsWith('managerGiven-')
      const family=typeof key==='string'&&key.startsWith('managerFamily-')
      const split=given||family?managerBreak[Number(key.split('-')[1])]/100:0
      const offset=old?key*1.8:club?clubStart[Number(key.slice(8))]/100:family?split:0
      const duration=old?1.795:given?split:buffer.duration-offset
      const accent=home&&i===keys.length-1
      const name=accent&&!club&&i>0
      const rate=positionRead(key)?1.12:name||home&&!accent&&i===0?1.04:1
      if(name)start+=.012
      const source=context.createBufferSource(),volume=context.createGain()
      source.buffer=buffer;playing.add(source)
      source.playbackRate.value=rate
      volume.gain.value=(accent?.94:old?.86:.76)*mix*(levels.get(buffer)??1)
      if(name){
        const lift=start+duration*.2
        volume.gain.setValueAtTime(.86,start)
        volume.gain.linearRampToValueAtTime(1.04,lift+.1)
      }
      if(home){
        const reflection=context.createDelay(),level=context.createGain()
        reflection.delayTime.value=echo;level.gain.value=gain
        volume.connect(reflection).connect(level).connect(master)
      }
      source.connect(volume).connect(master)
      source.onended=()=>playing.delete(source)
      source.start(start,offset,duration)
      start+=duration/rate+(typeof key==='string'&&key.startsWith('venues-')?.23:.008)
    }
    until=start-.04
  }
  return {stop,call,preload,unlock,set volume(value){
    level=Math.max(0,Math.min(1,value))
    if(master)master.gain.setTargetAtTime(level,context.currentTime,.02)
  },venue(team){
    echo=.066+team.dims[1]*.0001+.024*Math.sin(team.seed)
    gain=.085+.058*(team.index%7)/6
  },get active(){return pending||!!playing.size}}
}

// Evaluate the play once at contact, again at release and then at the ruling.
export function closeThrow(p){
  const th=p.throw
  return !!th&&!th.carry&&p.runners.some(r=>!r.out&&!r.scored&&r.rate>0&&
    (r.retouch?r.start===th.base:r.goal>=th.base&&r.pos<th.base)&&
    Math.abs(Math.abs(th.base-r.pos)/r.rate-Math.max(0,th.duration-(th.elapsed||0))-(th.relayTime||0))<.32)
}
export function liveCall(g,recent=[]){
  const p=g.play
  if(!g.active||!p||p.dash)return
  if(p.holder>=0&&p.runners.some(r=>r.turnUntil>g.age))return 'host-18'
  if(p.throw&&!p.throw.carry){
    if(p.throw.relay){
      // Save urgency for a genuine race. The cutoff and the final throw
      // belong to one play, so leave room for the call at the bag.
      if(closeThrow(p))return play(18-p.throw.base)
      if(!g.opts?.universe&&(g.score[1-g.half].pitches+g.inning)%4===0)return 'analyst-5'
      return
    }
    if(p.touches?.length>1&&!p.pickup?.base)return
    return play(18-p.throw.base)
  }
  if(p.holder>=0||g.age>.45)return
  if(p.dropped)return play(24)
  if(p.foul)return play(22)
  if(p.broken)return play(25)
  if(p.launch<10){
    if(g.on[0]&&g.outs<2)return Math.abs(p.angle)<.14?'host-20':line(18)
    if(Math.abs(p.angle)<.14&&!recent?.includes(line(17)))return line(17)
    if(Math.abs(p.angle)>.62&&!recent?.includes(line(19)))return line(19)
    return play(9)
  }
  if(p.air<1.6)return
  const reads=[]
  if(p.rangeFeet>383&&g.station==='Night Shift')reads.push('host-24')
  if(p.rangeFeet>330&&Math.abs(p.angle)>.18&&Math.abs(p.angle)<.47)reads.push(line(20))
  if(p.rangeFeet>365&&p.air>3)reads.push(play(13))
  reads.push(play(p.angle<-.22?10:p.angle>.22?12:11))
  return reads.find(id=>!recent?.includes(id))
}
const live=n=>'diamondLive-'+n
export function homerCall(g){
  const p=g.play,count=p.runners.length
  const direction=p.angle<-.24?0:p.angle>.24?2:1
  if(g.walkoff)return live(4)
  if(count===4)return live(3)
  if(g.cage)return live(p.rangeFeet>=450?7:g.drill?.success%3===2?8:direction)
  const margin=g.runs[g.half]-g.runs[1-g.half]
  if(g.stat(g.hitter).hr===2)return live(19)
  if(margin===0)return live(5)
  if(margin>0&&margin<count)return live(6)
  if(p.rangeFeet>=450)return live(7)
  if(p.air>4.85&&p.rangeFeet>407&&(g.inning+g.hitter.number)%3===0)return 'color-7'
  // Rotate the directional and scoring calls without changing a walk-off or grand slam.
  const choice=(g.score[1-g.half].pitches+g.inning+g.hitter.number+g.offense.index)%4
  return choice===0&&p.air>4.6?'color-7':live(choice===1||choice===2?direction:7+count)
}
// Result history is newest first. Match the batter and side, so a pinch
// hitter never inherits the preceding player's call in this lineup spot.
export function priorRead(g){
  const prior=g.atBats?.find(a=>a.half===g.half&&a.id===g.hitter?.id)
  if(!prior)return
  const line=g.stat(g.hitter)
  const result=prior.what||''
  if(line.h===2&&line.ab>1&&g.inning%2===0)return 'prior-8'
  if(!line.h&&line.ab>=3&&g.inning>=7)return 'prior-7'
  if(/home run|grand slam|inside the park/i.test(result))return 'prior-4'
  if(/^single$/i.test(result))return 'prior-0'
  if(/^double$/i.test(result))return 'prior-2'
  if(/^triple$/i.test(result))return 'prior-9'
  if(/^strikeout/i.test(result))return 'prior-1'
  if(/^walk$/i.test(result))return 'prior-3'
  if(/ground out|out at 1b|force at 1b/i.test(result))return 'prior-5'
  if(/^fly out$/i.test(result))return 'prior-6'
}
export function situation(g){
  const p=g.play,number=g.score[1-g.half].pitches
  if(g.phase==='result'){
    if(p?.homer)return homerCall(g)
    if(g.opts.championship&&p?.runs&&g.opts.time===2&&!g.walkoff)return 'host-25'
    if(g.walkoff)return number%2?play(27):line(28)
    if(p?.robbed)return play(26)
    if(p?.outs===2)return live(16)
    if(g.msg==='Sacrifice fly')return number%2?play(29):line(25)
    if(p?.hit&&g.stat(g.hitter).h>=2&&!p.runs)
      return g.stat(g.hitter).h===2&&g.hitter.model!=='woman'?'host-10':'host-11'
    if(g.msg==='Strikeout'&&g.swing&&number%4===0)return 'host-13'
    if(g.msg==='Strikeout'&&!g.swing&&Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))>.86)return number%2?'host-14':live(15)
    if(g.msg==='Strikeout'&&g.station==='Coastline')return 'host-12'
    if(g.msg==='Walk'&&number%2===0)return 'host-15'
    if(p?.runs&&g.runs[g.half]-g.runs[1-g.half]>p.runs)return 'host-16'
    if(p?.runs&&Math.abs(g.runs[0]-g.runs[1])===1)return 'host-17'
    if(g.msg==='Strikeout'&&g.swing&&number%2)return live(14)
    if(g.msg==='Strikeout'&&!g.swing&&Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))>.8)return live(15)
    if(p?.hit&&p.runs===1&&!p.caught)return live(17)
    if(g.energy<32&&p?.hit&&!g.outs)return live(12)
    if(g.msg==='Hit by pitch')return play(23)
    if(g.appeal)return play(30)
    if(g.msg==='Walk'&&number%2)return line(26)
    if(g.msg==='Foul ball'&&number%3===0)return line(27)
    if(p?.runs&&!p.homer)return play(28)
  }
  if(g.phase==='change'&&g.runs[1-g.half]>g.runs[g.half]&&g.inning>=g.opts.innings)return 'host-8'
  // A short booth note after the first pitch, clear of the PA introduction.
  // Only reuse the multi-hit calls while the stated totals are still true.
  if(g.phase==='ready'&&g.balls+g.strikes===1&&!g.opts.practice){
    const memory=priorRead(g)
    if(memory)return memory
  }
  if(g.phase==='ready'&&g.strikes===2&&g.opts.championship&&g.balls!==3)return 'host-22'
  if(g.phase==='change'&&!g.half&&g.inning>g.opts.innings)return play(36)
  if(g.phase==='change'&&g.perfectFrame)return 'host-26'
  if(g.phase==='ready'&&g.outs===2&&g.balls===3&&g.strikes===2&&g.on[0])return live(13)
  if(g.phase==='ready'&&!g.balls&&!g.strikes){
    if(g.outs===2&&g.on[1]&&g.runs[1-g.half]-g.runs[g.half]===1)return live(11)
    if(g.outs===2&&g.inning>=g.opts.innings&&g.half&&g.runs[0]>g.runs[1])return live(18)
    if(g.inning>=g.opts.innings&&g.half&&g.runs[0]===g.runs[1]&&g.on[1]&&!g.on[2])return line(24)
    if(g.alignment===1&&!g.hitting&&g.on[2])return 'host-6'
    if(g.on.every(Boolean))return number%2?'host-5':play(18)
    if(g.canWalkOff&&g.on[2]&&g.runs[1]===g.runs[0])return 'host-9'
    if(g.inning>=g.opts.innings&&g.runs[1-g.half]-g.runs[g.half]===g.on.filter(Boolean).length+2)return 'host-7'
    if(g.outs===2&&number%3===0)return 'host-3'
    if(!g.on.some(Boolean)&&number%11===6&&g.pitcher.model!=='woman')return 'host-4'
    if(g.outs===2&&g.inning>=g.opts.innings&&g.half)return line(23)
    if(g.outs===2&&(g.on[1]||g.on[2]))return play(20)
  }
  if(g.phase==='delivery'&&g.steal)return !g.doubleSteal&&number%2?'host-21':play(g.doubleSteal?33:32)
}
// Favor one specific read over back-to-back descriptions of the same play.
export function nextRead(g,analysis,analyst,recent=[]){
  if(g.reviewResult)return analysis
  const primary=situation(g),short=cue(g)
  if(g.walkoff||g.play?.homer||g.phase==='result'&&g.outs===3)return primary??short
  // Keep the play-by-play call in front. Don't insert a different booth
  // voice into a league broadcast while the next pitch is starting.
  const choices=g.opts?.universe?[primary,short]:g.done?[primary,analysis,short]:[primary,analyst,analysis,short]
  return choices.find(k=>k!=null&&!recent.includes(k))
}
export function cue(g){
  if(g.phase==='final')return 18
  if(g.phase==='ready'&&g.balls===3&&g.strikes===2)return 19
  if(g.phase==='live'&&g.play?.dash&&!g.play.dash.pickoff)return 12
  if(g.phase!=='result')return
  if(g.play?.dash)return g.play.outs?14:13
  if(g.play?.homer)return homerCall(g)
  if(g.play?.outs===2)return 11
  if(g.outs===3)return 15
  if(g.play?.hit)return g.play.runners.at(-1).pos>=2?9:8
  if(g.play?.caught)return 10
  if(g.msg==='Strikeout')return 6
  if(g.msg==='Walk')return 7
  if(g.escape||g.score[1-g.half].pitches%3!==1)return
  if(g.msg==='Called strike'&&Math.abs(g.pitch.x)>.72&&g.pitch.x*(g.hitter.bats==='L'?-1:1)>0)return 3
  if(g.msg==='Ball')return 4
  if(g.msg==='Foul ball')return 5
  if(g.swing&&!g.play)return 2
}

export function starOfGame(game){
  const index=game.runs[1]>game.runs[0]?1:0
  return game.players[index].map(player=>{
    const s=game.stat(player)
    const score=s.h*2+s.hr*2+s.rbi*2+s.r+s.sb+s.doubles+s.triples*2+s.so*.85+s.outs*.4-s.ra*2+s.assists*.4
    const summary=s.pitches?[Math.floor(s.outs/3)+'.'+s.outs%3+' IP',s.so+' K',s.ra+' R']:[s.h+' FOR '+s.ab,s.rbi+' RBI',s.hr+' HR']
    return {player,score,summary:summary.join(' · ')}
  }).sort((a,b)=>b.score-a.score)[0]
}

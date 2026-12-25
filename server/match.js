import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'

const buttons=new Set([' ','w','a','s','d','q','x','1','2','3','4','b','e','f','shift','k','z','c','j'])
export function setup(o){
  if(!o||!teams.some(t=>t.id===o.away)||!teams.some(t=>t.id===o.home)||o.away===o.home||
    ![0,1].includes(o.user)||![0,1,2].includes(o.level)||![0,1,2].includes(o.time)||
    ![1,3,5,7,9].includes(o.innings))return
  const {away,home,user,level,innings,time}=o
  return {away,home,user,level,innings,time,onlineDerby:o.onlineDerby===true,fullIntro:o.fullIntro===true,
    clock:[10,15,20].includes(o.clock)?o.clock:0,mercy:[5,7,10].includes(o.mercy)?o.mercy:0}
}

export class Match{
  inputs=[new Set(),new Set()]
  aims=[[0,0],[0,0]]
  sounds=[]
  turn=0
  constructor(settings,custom=[]){
    const {away,home,level,innings,time}=settings
    this.game=new Game({...settings,away:teams.find(t=>t.id===away),home:teams.find(t=>t.id===home),
      level,innings,time,user:1,multiplayer:true,derby:settings.onlineDerby?{slot:0}:undefined},key=>this.sounds.push(key))
    const g=this.game
    for(const [i,team] of g.teams.entries()){
      custom[i]?.forEach((p,j)=>Object.assign(team.roster[j],p,{firstName:p.name.split(' ')[0],lastName:p.name.split(' ').at(-1)}))
      if(settings.onlineDerby){
        const slugger=team.roster.slice(0,9).sort((a,b)=>b.power-a.power)[0]
        g.score[i].order=team.roster.indexOf(slugger)
      }
    }
    if(settings.onlineDerby)g.startRound()
    this.lag=[0,0]
  }
  // Each input uses its owner's point of view. The simulation itself steps
  // with the defensive controls, and uses the other player's running keys.
  control(side,m){
    const g=this.game
    if(m.type==='keys'&&Array.isArray(m.keys)&&m.keys.length<=buttons.size&&m.keys.every(k=>buttons.has(k))){
      this.inputs[side]=new Set(m.keys)
      return
    }
    if(g.opts.onlineDerby&&side!==g.half)return
    if(m.turn!==this.turn||g.phase==='final')return
    const phase=g.phase
    g.opts.user=side
    g.aim=this.aims[side]
    if(m.type==='aim'&&Number.isFinite(m.x)&&Number.isFinite(m.y))g.aimAt(m.x,m.y)
    if(m.type==='focus'&&Number.isInteger(m.index))g.focusRunner(m.index)
    if(m.type==='press'&&buttons.has(m.key)){
      const age=g.age
      if(phase==='delivery'&&side===g.half&&[' ','x','b'].includes(m.key))g.age=Math.max(0,age-this.lag[side])
      g.input(m.key)
      if(g.phase===phase)g.age=age
    }
    this.aims[side]=g.aim
    this.transition(phase)
  }
  transition(old){
    const g=this.game
    if(g.phase===old)return
    this.turn++
    if(g.phase==='ready'||g.phase==='change')this.aims=[[0,0],[0,0]]
    if(g.phase==='live'||g.phase==='change')this.inputs=[new Set(),new Set()]
  }
  step(dt){
    const g=this.game,phase=g.phase,bat=g.half,field=1-bat
    const offense=this.inputs[bat]
    g.advanceHeld=offense.has('w')
    if(!g.active){
      g.opts.user=bat
      const [x,y]=this.aims[bat]
      g.aim=this.aims[bat]
      g.aimAt(x+dt*2.65*(offense.has('d')-offense.has('a')),y+dt*2.65*(offense.has('w')-offense.has('s')))
      this.aims[bat]=g.aim
    }
    g.opts.user=g.opts.onlineDerby?bat:field
    g.aim=this.aims[g.opts.user]
    if(g.phase==='ready'&&g.opts.onlineDerby&&g.age>=g.autoDelay)g.deliver()
    else if(g.phase==='ready'&&g.opts.clock&&g.age>=g.opts.clock)g.deliver(.22)
    g.tick(dt,g.opts.onlineDerby?new Set():this.inputs[field])
    this.aims[g.opts.user]=g.aim
    this.transition(phase)
  }
  frame(){
    const {opts,teams,players,stats,cameraId,heat,events,atBats,aim,on,play,winningRunner,...state}=this.game
    state.on=on.map(p=>p?.id??null)
    state.winningRunner=winningRunner?.id??null
    state.play=play&&{...play,runners:play.runners.map(r=>({...r,player:r.player.id}))}
    const frame={type:'state',turn:this.turn,state,sounds:this.sounds.splice(0)}
    if(this.sent!==state.revision){
      frame.stats=[...stats]
      frame.events=events.slice(0,10)
      frame.atBats=atBats
      this.sent=state.revision
    }
    return frame
  }
}

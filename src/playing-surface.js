// Same track edge for the field texture and the rolling ball.
const tracks=[
  {color:'#a66142',width:4.25,drag:1.13,hop:.82},
  {color:'#bf8259',width:4.65,drag:1.23,hop:.72},
  {color:'#935645',width:4.10,drag:1.08,hop:.91},
  {color:'#aa7453',width:4.50,drag:1.18,hop:.79},
  {color:'#89594b',width:4.85,drag:1.28,hop:.69}
]
export const warningTrack=team=>tracks[team.historic?2:Math.abs(team.seed??team.index??0)%tracks.length]

// Integrate the rolling speed in small spatial steps only once per contact.
// At runtime fielders can sample future positions without stepping the clock.
export function rollPath(start,speed,wall,env){
  const track=env.track??tracks[0]
  const dirt=env.dirt??1,grass=env.grass??1
  const drag=x=>x>wall-track.width?track.drag/grass:
    x>(env.lip??44)?1.06/grass:x>=(env.cutout??28)?.87/dirt:.98/grass
  const samples=[0],dt=.05
  let x=start,v=speed
  for(let i=0;i<260&&v>.001;i++){
    const next=Math.max(0,v-dt*drag(x)*(.99+.194*v+.005*v*v))
    x+=(next+v)*dt*.5
    samples.push(x-start)
    v=next
  }
  return age=>{
    const f=Math.max(0,age/dt),i=Math.floor(f)
    return i>=samples.length-1?samples.at(-1):samples[i]+(samples[i+1]-samples[i])*(f-i)
  }
}

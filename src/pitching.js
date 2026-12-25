// Pitcher-relative coordinates, in meters. The hand and the simulated ball
// use the same release point. A clock of 1 is the instant of release.
export const release = [-.335,1.648,1.217]
const offsets={Overhand:[.18,.135,.01],Sidearm:[-.31,-.414,-.15]}
export const releaseFor=slot=>offsets[slot]?release.map((v,i)=>v+offsets[slot][i]):release
export const moundHeight = .22
export const ballOffset = [-.024,.024,.04]

// Interpolate each channel with continuous velocity. Set the tangent to
// zero on a hold or direction change, so planted feet never slide or dip.
function track(rows){
  const tangents=rows.map((r,i)=>r.map((v,j)=>{
    if(i===0||i===rows.length-1)return 0
    const a=rows[i-1],b=rows[i+1]
    const left=(v-a[j])/(r[0]-a[0]),right=(b[j]-v)/(b[0]-r[0])
    return left*right<=0?0:2*left*right/(left+right)
  }))
  return t=>{
    if(t<=0)return rows[0].slice(1)
    const i=rows.findIndex(r=>r[0]>=t)
    if(i<0)return rows.at(-1).slice(1)
    const a=rows[i-1],b=rows[i],duration=b[0]-a[0],u=(t-a[0])/duration
    return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u*u*(3-2*u)+
      duration*u*(1-u)*((1-u)*tangents[i-1][j+1]-u*tangents[i][j+1]))
  }
}

// The pelvis opens before the shoulders. Weight passes over the stride
// leg, then the trail foot comes underneath the body before stepping back.
// Time, hip x/y/z, hip yaw, chest yaw, forward flexion, lateral tilt.
const set=[0,.966,0,-.32,-.21,.09,0]
const body=track([
  [0,...set],
  [.13,-.079,.947,-.045,-.65,-.52,.115,.045],
  [.41,-.122,.982,-.022,-1.14,-1.27,.048,.09],
  [.55,-.108,.954,.076,-1.15,-1.31,.028,.095],
  [.73,-.066,.835,.315,-.83,-1.22,.068,.09],
  [.84,-.022,.786,.479,-.291,-1.034,.098,.05],
  [.92,.006,.793,.56,.247,-.548,.172,-.101],
  [1,.042,.823,.646,.61,.235,.345,-.295],
  [1.12,.081,.844,.783,.89,.88,.755,-.206],
  [1.27,.114,.853,.851,.96,1.05,.94,-.122],
  [1.52,.063,.86,.838,.53,.61,.624,-.063],
  [1.73,-.002,.898,.765,.12,.05,.276,0],
  [1.92,-.007,.826,.546,-.26,-.18,.193,.01],
  [2.12,-.061,.868,.28,-.44,-.25,.142,.018],
  [2.38,...set]
])
// Feet include toe direction and heel lift. The stride foot lands before
// the shoulders unwind. The back shoe rolls over its toe as the leg trails.
const stride=track([
  [0,.148,.069,.047,.12,0],[.105,.148,.069,.047,.12,0],
  [.255,-.008,.346,.118,-.63,.52],[.425,-.257,.629,.119,-1.19,.72],
  [.531,-.226,.568,.196,-1.11,.68],[.71,.015,.211,.716,-.67,.31],
  [.803,.095,.102,.983,-.287,.065],[.862,.105,.049,1.047,-.08,0],
  [1.898,.105,.049,1.047,-.08,0],[2.114,.183,.208,.605,.146,.26],
  [2.38,.148,.069,.047,.12,0]
])
const push=track([
  [0,-.144,.069,0,-.76,0],[.12,-.144,.069,0,-1.33,0],
  [.725,-.144,.069,0,-1.33,0],[.846,-.148,.115,.015,-.98,.31],
  [.976,-.153,.229,.065,-.31,1.13],[1.1,-.214,.48,.072,.14,1.58],
  [1.255,-.314,.794,.148,.54,1.9],[1.424,-.41,.563,.427,.63,1.58],
  [1.65,-.255,.069,.733,.13,0],[1.737,-.255,.069,.733,.13,0],
  [1.882,-.201,.189,.395,-.282,.244],[2.018,-.144,.069,0,-.76,0]
])
const grip=[-.071,1.312,.303],pocket=[.042,1.336,.346]
const hand=track([
  [0,...grip],[.145,-.224,1.306,.245],[.415,-.438,1.463,.119],
  [.51,-.418,1.366,.156],[.66,-.358,.941,-.268],
  [.752,-.415,1.117,-.34],[.841,-.505,1.466,-.074],
  [.91,-.586,1.606,.237],[.956,-.547,1.714,.572],[.981,-.418,1.719,.872],
  [1,...release.map((v,i)=>v-ballOffset[i])],[1.031,-.101,1.408,1.437],[1.084,.198,.994,1.466],
  [1.178,.415,.692,1.219],[1.301,.421,.594,.988],
  [1.535,.028,.714,1.096],[1.743,-.248,.901,1.035],
  [2.038,-.213,1.107,.614],[2.38,...grip]
])
const glove=track([
  [0,...pocket],[.145,-.153,1.333,.346],[.415,-.397,1.482,.253],
  [.51,-.352,1.391,.287],[.67,-.169,1.221,.691],
  [.778,.023,1.337,1.036],[.856,.21,1.337,1.083],
  [.953,.333,1.116,.985],[1.06,.365,.973,.917],
  [1.284,.49,.836,.925],[1.58,.394,.916,.992],
  [1.77,.264,1.022,1.118],[2.038,.134,1.138,.703],[2.38,...pocket]
])
// Elbow leads the wrist through the arm slot, then the throwing hand
// crosses over the lead thigh. Keep the elbow behind the hand at rest.
const elbow=track([
  [0,-.94,-1,-.54],[.42,-.34,-.84,-1],[.63,-.1,.24,-1],
  [.766,-.76,.77,-.38],[.84,-.85,.056,.49],[.925,-.48,-.378,1],[.969,-.471,-.72,.947],
  [1,-.42,-.89,.76],[1.12,-.94,-.57,.39],[1.31,-1,-.42,-.14],
  [1.8,-.89,-.7,-.58],[2.38,-.94,-1,-.54]
])

const cycle=(t,start,end)=>{
  const u=Math.max(0,Math.min(1,(t-start)/(end-start)))
  return u*u*(3-2*u)
}

// The style channels fade to zero before foot strike. The follow-through
// starts only once the ball has left the hand. Keep the clock, lead foot
// plant, arm slot and ball release independent of the pitcher's style.
export function pitchingPose(t,stretch=false,style='Classic',signature=.5,slot){
  let [x,y,z,hipYaw,turn,lean,tilt]=body(t)
  const lead=stride(t),rear=push(t)
  const throwing=hand(t),pocket=glove(t)
  const lift=Math.max(0,(lead[1]-.069)/.56)
  // With runners aboard, shorten the knee lift without changing the plant.
  if(stretch && t<.86){
    lead[0]+=.154*lift
    lead[1]-=.245*lift
    lead[3]+=.452*lift
    lead[4]-=.29*lift
  }
  const high=style==='High kick',quick=style==='Slide step',rock=style==='Rock back'
  const gather=cycle(t,.105,.37)*(1-cycle(t,.41,.795))
  const weight=stretch?.55:1
  // Individual balance point and knee path converge before foot plant.
  const rhythm=(signature-.5)*gather*weight
  lead[2]+=.23*rhythm
  lead[0]-=.14*rhythm
  x-=.046*rhythm
  turn+=.24*rhythm
  pocket[0]+=.13*rhythm
  if(high){
    lead[1]+=.147*gather*weight
    lead[0]-=.078*gather*weight
    x-=.035*gather
    turn-=.16*gather
  }else if(quick){
    lead[1]-=.67*lift*(stretch?.315:.56)
    lead[0]+=.124*gather
    lead[4]-=.25*lift
    turn+=.365*gather
  }else if(rock){
    z-=.154*gather*weight
    lean-=.18*gather
    turn-=.19*gather
  }
  // A high hand break, a chest-high pause or a quick belt-level set.
  const hitch=cycle(t,0,.15)*(1-cycle(t,.15,.42))
  for(const fist of [throwing,pocket]){
    if(style==='Overhead'){
      fist[1]+=.49*hitch*weight
      fist[2]-=.13*hitch
    }else if(style==='Compact'){
      fist[1]-=.17*gather
      fist[2]-=.08*gather
    }
    fist[1]+=(rock?.27:quick?-.164:high?.105:0)*gather+
      (.26*signature-.105)*hitch*weight
    fist[2]+=(rock?-.172:quick?.05:0)*gather+.072*hitch
  }
  const follow=cycle(t,1.015,1.255)*(1-cycle(t,1.255,1.65))
  const sweep=follow*(high?1:quick?-.7:rock?.62:signature-.35)
  rear[0]-=.152*sweep
  rear[1]+=.16*sweep
  rear[3]+=.28*sweep
  turn+=.152*sweep
  lean+=.08*sweep
  tilt+=.073*sweep
  throwing[0]+=.072*sweep
  throwing[1]-=.087*sweep
  throwing[2]+=(.146-.21*signature)*follow
  const guide=elbow(t)
  if(offsets[slot]){
    const w=cycle(t,.69,.97)*(1-cycle(t,1.01,1.26))
    offsets[slot].forEach((d,i)=>{throwing[i]+=w*d;guide[i]+=w*d*.53})
    tilt+=w*offsets[slot][1]*.28
  }
  return {hip:[x,y,z],hipYaw,turn,lean,tilt,lead,rear,lift,
    hand:throwing,glove:pocket,elbow:guide}
}

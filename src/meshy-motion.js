import {MathUtils,Vector3} from 'three'

// A single set of local, skeleton-only motions drives every roster slot.
// No source meshes or third-party animation data ship with a public build.
const clips={}
if(import.meta.env?.DEV&&typeof window!=='undefined'){
  try{
    const response=await fetch(import.meta.env.BASE_URL+'local-motion.json',{
      mode:'same-origin',headers:{'X-Local-Roster':'1'},cache:'no-store'
    })
    if(response.ok){
      const data=await response.json()
      for(const key of ['swing','throw']){
        const rows=data[key]
        if(Array.isArray(rows)&&rows.length>8&&rows.length<1200&&rows.every(r=>
          Array.isArray(r)&&r.length===31&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<100000)))clips[key]=rows
      }
    }
  }catch{ /* The standard captures still work offline. */ }
}
export function sampleMotion(rows,frame){
  const last=rows.length-1,x=MathUtils.clamp(frame,0,last),i=Math.floor(x),u=x-i
  const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[Math.min(i+1,last)],d=rows[Math.min(i+2,last)]
  const f=k=>
    .0001*(b[k]+.5*u*(c[k]-a[k]+u*(2*a[k]-5*b[k]+4*c[k]-d[k]+u*(3*(b[k]-c[k])+d[k]-a[k]))))
  const v=k=>new Vector3(f(k),f(k+1),f(k+2))
  return {lean:f(0),turn:f(1),tilt:f(2),hips:f(3),shift:v(28),
    arms:[v(10).normalize(),v(22).normalize()],fore:[v(13).normalize(),v(25).normalize()],
    thighs:[v(4).normalize(),v(16).normalize()],shins:[v(7).normalize(),v(19).normalize()]}
}
export const hasMotion=name=>!!clips[name]

const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b)
const clamp=MathUtils.clamp
function hands(p){
  return p.arms.map((upper,i)=>new Vector3(i?.183:-.183,.4,0)
    .applyAxisAngle(forward,p.tilt).applyAxisAngle(new Vector3(1,0,0),p.lean).applyAxisAngle(up,p.turn)
    .addScaledVector(upper,.32).addScaledVector(p.fore[i],.32))
}
function drive(frame){
  const m=sampleMotion(clips.swing,frame)
  const [r,l]=hands(m)
  m.grip=r.lerp(l,.5)
  return m
}
const contact=clips.swing&&drive(39)
// The generated take has no bat. Constrain the two wrists to one handle
// and remove the performer's travel relative to the batter's box.
export function meshSwing(p,s,impact,plane){
  if(!contact)return
  const m=drive(39+54*(s-impact))
  const u=smooth(s,.18,.34)*(1-.52*smooth(s,.57,.67)),w=u*(1-smooth(s,.575,.85))
  const align=smooth(s,.145,.437)*(1-smooth(s,.47,.67))
  const grip=m.grip.clone().multiply(new Vector3(.83,.69,.68))
  grip.add(new Vector3(.01,.914,-.112))
  const target=contact.grip.clone().multiply(new Vector3(.83,.69,.68)).add(new Vector3(.01,.914,-.112))
  grip.addScaledVector(new Vector3(plane.x,plane.y,plane.z).sub(target),align)
  p.wrist.lerp(grip,.82*w)
  p.turn=MathUtils.lerp(p.turn,.96*m.turn+.082,.9*u)
  p.hips=MathUtils.lerp(p.hips,m.hips*.89-.12,.75*u)
  p.tilt=MathUtils.lerp(p.tilt,m.tilt*.52,.68*u)
  p.lean=MathUtils.lerp(p.lean,m.lean*.64,.68*u)
  p.center.x+=clamp(m.shift.x-.05,-.08,.08)*.5*w
  p.center.y+=clamp(m.shift.y+.035,-.032,.032)*w
  p.trail.lerp(m.arms[0],.86*u).normalize()
  p.lead.lerp(m.arms[1],.86*u).normalize()
  p.legs=m.thighs.map((a,j)=>a.clone().sub(m.shins[j]).normalize())
}
// Reorient the generated overhand throw to face the selected bag. Remove
// excess spin from the take, preserving the elbow lead and wrist travel.
function overhand(t,scale){
  const phase=t
  // Keep the plant and load, accelerating into the actual release.
  // Stop before the generated actor begins a second backswing.
  t=.26+.47*Math.min(t,1.23)+.27*smooth(t,.54,1)+.135*smooth(t,1.02,1.33)
  const m=sampleMotion(clips.throw,79.5+(t-1)*49)
  const angle=-.82-2.04*smooth(t,.405,1)
  const roll=(.39+.14*(1-scale))*(1-smooth(t,.79,1.06))
  for(const a of [...m.arms,...m.fore])a.applyAxisAngle(up,angle).applyAxisAngle(forward,roll)
  // Allow the forearm to cross the front leg rather than rebound.
  const across=smooth(t,1.01,1.25)
  m.fore[0].applyAxisAngle(forward,.61*across)
  m.arms[0].applyAxisAngle(forward,.19*across)
  // Retain the captured load and recovery. In the acceleration window
  // the source straightens both bones above the head. Lead with the
  // humerus, hold the forearm back, then let it overtake the elbow.
  const load=smooth(phase,.46,.77)
  const fire=smooth(phase,.77,1.045)
  const fold=smooth(phase,.978,1.32)
  const correct=load*(1-smooth(phase,1.16,1.5))
  const drop=scale===.73?.27:scale<.7?.10:0
  const upper=new Vector3(-.89+.52*fire+.55*fold,.24-drop+.035*fire-.95*fold,.44+.5*fire-.36*fold).normalize()
  const forearm=new Vector3(.085-.29*fire+.41*fold,.89-drop-.855*fire-.83*fold,-.42+1.41*fire-.34*fold).normalize()
  m.arms[0].lerp(upper,correct).normalize()
  m.fore[0].lerp(forearm,correct).normalize()
  m.turn=(m.turn*.55-1.30)*scale
  m.tilt=m.tilt*.36*scale
  m.lean=.14+.32*m.lean*scale
  m.hips=(m.hips*.72-.97)*scale+.16*smooth(phase,.39,.81)*(1-smooth(phase,.86,1.28))
  return m
}
export function meshThrow(t,scale,release){
  if(!clips.throw)return
  const m=overhand(t,scale),target=overhand(1,scale)
  m.mix=smooth(t,0,.429)*(1-smooth(t,1.23,2.16))
  m.pin=smooth(t,.61,1)*(1-smooth(t,1,1.47))
  m.release=release
  m.reference=target
  return m
}

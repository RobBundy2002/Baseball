// Framing for Stadium Explorer. Fit in projection space so a narrow phone
// can show the whole seating bowl without a fisheye lens.
function fit(eye,target,halfHeight,halfWidth,aspect){
  const distance=Math.hypot(...eye.map((x,i)=>x-target[i]))
  const half=Math.max(halfHeight,halfWidth/aspect)
  const pullback=Math.max(1,half/(distance*Math.tan(38*Math.PI/180)))
  const pos=eye.map((x,i)=>target[i]+(x-target[i])*pullback)
  return [pos,target,2*Math.atan(half/(distance*pullback))*180/Math.PI]
}

export function aerialFrame(cf,slide,aspect){
  const z=-53-(cf-122)*.45
  return fit([-115+slide*5,178,z+75],[4,0,z],130+Math.max(0,cf-122)*.4,143,aspect)
}

export function landmarkFrame(site,slide,aspect){
  const {id,x,z,width}=site
  const top=site.top*(site.fit??1)
  if(id==='HI')return fit([x*.6+slide*6,50,-94],[5,39,-203],48,66,aspect)
  // Step inside the floodlight line and above the manual scoreboard flags.
  // The taller towers need headroom at the ends of the pan as well.
  const close=['MA','OH','MO','NY','KS','NM'].includes(id)
  const range=id==='NY'?26:['KS','NM','MO'].includes(id)?16:close?34:49
  const eye=close?Math.max(43,top+5):Math.max(35,top+1)
  const sway=Math.min(range*.15,5,width*.105)
  return fit([x+sway*slide,eye,z+range],[x,top*.64,z],top*.58,width*.66,aspect)
}

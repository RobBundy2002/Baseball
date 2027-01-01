import {canvasTex} from './ground.js'
import {streetDesign} from './gatehouse.js'
import {heritage} from './data/heritage.js'

// The exhibition plaques match the statues in Founders Court. In a league
// only the founding captain and that club's elected players are honored.
export function honorPages(team,founders){
  if(!team.universeCity?.retired)return [founders]
  const captain=heritage[team.id]
  const members=[{name:captain.legend,num:captain.number},...team.universeCity.retired.slice().reverse().map(p=>({name:p.name,num:p.number}))]
  const perPage=Math.ceil(members.length/Math.ceil(members.length/6))
  const pages=[]
  for(let i=0;i<members.length;i+=perPage)pages.push(members.slice(i,i+perPage))
  return pages
}

export function pressHonors(team,founders,{put,box,beam,sign,night,motion}){
  const {crown,edge}=streetDesign(team),archive=heritage[team.id]
  const lodge=crown==='lodge',deco=crown==='deco',neon=crown==='neon'
  const round=['hall','clock','balcony','mission'].includes(crown)
  const metal=neon?'#58e8ec':deco?'#c2d3db':lodge?'#ecc38e':'#ecc26e'
  const frame=neon?'#361d46':lodge?'#673e2c':deco?'#2a4359':'#1c303f'
  const pages=honorPages(team,founders)
  const titles=team.universeCity?.champs||[]
  // Hang a dated pennant for each win on the wings of the press box.
  // Long histories share a row of years instead of extending past the roof.
  const columns=Math.min(8,titles.length)
  for(let i=0;i<columns;i++){
    const x=(i%2?1:-1)*(9.4+Math.floor(i/2)*2.44)
    const years=titles.filter((_,n)=>n%columns===i)
    const flag=canvasTex(320,512,(ctx,w,h)=>{
      ctx.fillStyle=team.primary;ctx.fillRect(0,0,w,h)
      ctx.strokeStyle='#ffce72';ctx.lineWidth=12;ctx.strokeRect(8,8,w-16,h-16)
      ctx.textAlign='center';ctx.fillStyle='#ffd876';ctx.font='900 60px Barlow'
      ctx.fillText('★',160,89);ctx.fillText('CUP',160,159)
      ctx.fillStyle='white';ctx.font='900 '+Math.min(112,247/years.length)+'px "Barlow Condensed"'
      years.forEach((year,n)=>ctx.fillText(year,160,248+(n+.27)*214/years.length,272))
    })
    box(metal,x,32.62,32.45,2.32,.12,.3)
    sign(x,34.4,32.44,2.16,3.5,Math.PI,flag,true)
  }
  // The front edge of the press roof is at z=31.55 and y=32.525.
  // Everything mounts on top, on the home-plate side of the stadium.
  box(frame,0,34.68,32.27,15.54,4.36,.64)
  box(edge,0,32.6,32.17,16,.16,1.22)
  box(metal,0,36.87,32.23,15.8,.13,.96)
  for(const s of [-1,1]){
    box(metal,s*7.69,34.68,31.93,.105,4.28,.16)
    box(frame,s*7.93,34.72,32.21,.32,4.39,.83)
    beam(frame,[s*7.3,32.52,35.68],[s*7.3,36.52,32.42],.16)
    if(lodge||round)beam(lodge?frame:metal,[s*7.96,36.93,32.18],[0,37.72,32.18],.19)
    if(deco||neon)for(let i=0;i<3;i++){
      const h=4.45+i*.32
      box(i===1?metal:frame,s*(7.76+i*.16),32.53+h/2,32.05,.16,h,.48)
    }
  }
  for(let i=-3;i<=3;i++){
    box(frame,i*2.18,36.96,31.74,.11,.11,.97)
    put('lit',night?metal:'#deb968',i*2.18,36.88,31.28,.74,.11,.23)
  }
  const paint=(c,w,h,idx)=>{
    const rows=pages[idx],ivory='#fff5da'
    const label=(txt,x,y,font,color,width)=>{
      c.fillStyle=color;c.font=font;c.fillText(String(txt).toUpperCase(),x,y,width)
    }
    const gradient=c.createLinearGradient(0,0,0,h)
    gradient.addColorStop(0,frame);gradient.addColorStop(.68,'#081523');gradient.addColorStop(1,frame)
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=metal;c.fillRect(36,78,w-72,3)
    label(team.nickname,212,41,'italic 900 43px "Barlow Condensed"',metal,346)
    label('R E T I R E D   N U M B E R S',w/2,43,'700 44px Barlow',ivory,660)
    label(pages.length>1?(idx+1)+'   /   '+pages.length:'EST.   '+archive.year,w-205,41,'700 39px Barlow',metal,306)
    const span=Math.min(350,(w-68)/rows.length)
    for(const [i,p] of rows.entries()){
      const x=w/2+(i-(rows.length-1)/2)*span
      c.save();c.translate(x,222)
      c.beginPath()
      if(round)c.arc(0,0,113,0,Math.PI*2)
      else{
        const shape=deco||neon||crown==='steel'?[[-76,-109],[76,-109],[114,-71],[114,71],[76,109],[-76,109],[-114,71],[-114,-71]]:
          [[-108,-108],[108,-108],[108,105],[0,crown==='sail'?67:123],[-108,105]]
        for(const point of shape)c.lineTo(...point)
        c.closePath()
      }
      c.fillStyle=team.primary;c.fill()
      c.fillStyle='#08152887';c.fill()
      c.lineWidth=9;c.strokeStyle=metal;c.stroke()
      c.scale(.91,.91);c.lineWidth=3;c.strokeStyle=team.secondary;c.stroke()
      c.shadowColor=neon?team.primary:'#030b1c';c.shadowOffsetY=5;c.shadowBlur=neon?18:4
      label(p.num,0,4,'italic 900 184px "Barlow Condensed"',ivory,196)
      c.restore()
      label(p.name,x,377,'700 44px Barlow',ivory,span-21)
    }
    if(rows.length<=3)for(const s of [-1,1]){
      const x=w/2+s*634
      label(team.id,x,228,'italic 900 113px "Barlow Condensed"',metal,165)
      for(const y of [149,298]){
        c.fillStyle=team.primary;c.fillRect(x-78,y,156,8)
        c.fillStyle=metal;c.fillRect(x-60,y+(y<200?-11:16),120,3)
      }
    }
  }
  const map=canvasTex(1536,408,(c,w,h)=>paint(c,w,h,0))
  const plaque=sign(0,34.71,31.896,15.2,4.08,Math.PI,map,true)
  plaque.name='Retired numbers · '+team.id
  if(pages.length>1){
    let page=0
    motion.push(t=>{
      const next=Math.floor(Math.abs(t)/6)%pages.length
      if(next===page)return
      page=next
      paint(map.image.getContext('2d'),1536,408,next)
      map.needsUpdate=true
    })
  }
}

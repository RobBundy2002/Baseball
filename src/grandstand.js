import * as T from 'three'
import {canvasTex} from './ground.js'

// A single section of the grandstand is surveyed between adjacent radial
// lines. Keep the rake and eave endpoints identical on shared lines, even
// around the tight corners between the baselines and outfield.
const schools={
  timber:['AK','CO','ID','IA','MT','NE','OR','SD','UT','VT','WV','WY'],
  sail:['CA','DE','FL','HI','ME','MS','RI','SC'],
  arcade:['AZ','KY','LA','MO','NM','TX','VA'],
  mill:['AL','GA','IN','KS','MD','MI','ND','OH','OK','TN'],
  span:['AR','CT','IL','MN','NJ','PA','WA','WI'],
  crown:['MA','NV','NH','NY','NC']
}
const palettes={
  // facade, frame, eave cap, roof skin, soffit
  timber:['#8c593e','#ba7e48','#efd7ad','#335955','#9f6839'],
  sail:['#576c77','#e7eadf','#adc7cd','#fff9e7','#dfddc8'],
  arcade:['#c88050','#f0d5a0','#f3ddb8','#b55333','#c49765'],
  mill:['#804132','#526574','#b3bcb9','#778c9b','#384854'],
  span:['#485562','#a7bfd2','#c5d7dc','#d4dee4','#7997a7'],
  crown:['#714638','#f5ecd6','#e1ba71','#284754','#446271']
}
const combinations=Object.entries(schools).flatMap(([kind,clubs])=>clubs.map(id=>[id,kind]))
const schoolsByClub=new Map(combinations)
const steel='#233946',shadow='#0e2130',ivory='#fff0cf'
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const up=([x,y,z],h)=>[x,y+h,z]
const width=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])

export function standProfile(team,plan){
  const kind=team.historic?'crown':schoolsByClub.get(team.id)
  const [masonry,frame,edge,roof,lining]=palettes[kind]
  const family=schools[kind].indexOf(team.id)
  const rows=team.historic?7:8+((team.index+plan.bays)%5)
  const reach=team.historic?6.2:({sail:9.2,arcade:7.2,span:8.6,mill:7,timber:8.2,crown:8.7})[kind]+plan.bays*.54+family*.16+.31*Math.sin(team.index*2.5)+(plan.roof==='cantilever'?2:0)
  const height=team.historic?1.4:1.8+(plan.height-20)*.18+plan.bays*.19
  return {kind,masonry,frame,edge,roof,lining,rows,reach,height,accent:team.historic?'#244032':team.primary}
}

// Edge profile across one bay. The front and back are sampled separately
// so a sail can dip in the middle while the rear tension cable rises.
export function crownHeight(kind,t,back){
  const sin=Math.sin(Math.PI*t)
  switch(kind){
    case 'timber':return (1-Math.abs(t*2-1))*(back?.87:1)
    case 'sail':return back?.3*sin:1-sin*.94
    case 'arcade':return sin*(back?.75:1)
    case 'mill':return back?.68*t:t
    case 'span':return back?0:.2*sin
    case 'crown':return back?0:.23*Number(t>.22&&t<.78)
  }
}

export function grandstand(team,plan,{panel,beam,put,seat,night,sunset,pane=panel}){
  const profile=standProfile(team,plan)
  const {kind,masonry,frame,edge,roof,lining,accent}=profile
  const wood=kind==='timber',arched=kind==='arcade',sail=kind==='sail'
  const steelwork=kind==='span',saw=kind==='mill',classic=kind==='crown'
  const lit=(a,b,h,d=h,c='#fff1b5')=>{
    const mid=mix(a,b,.5),yaw=-Math.atan2(b[2]-a[2],b[0]-a[0])
    put('lit',c,...mid,width(a,b),h,d,yaw)
  }
  const point=(a,b,u,y,r)=>mix(seat(a,y,r),seat(b,y,r),u)

  function suites(a,b,top,end,i){
    const P=(u,y,r=0)=>point(a,b,u,top+y,end+r)
    const w=width(P(0,0),P(1,0)),count=Math.max(1,Math.floor(w/3.2))
    // Recessed windows and open club seating. Lights and counters are
    // set behind the leading edge, above the heads of the last row.
    panel(shadow,P(0,.9,1.68),P(1,.9,1.68),P(1,2.95,1.68),P(0,2.95,1.68))
    for(const h of [.91,2.94])panel(steel,P(0,h),P(1,h),P(1,h,1.7),P(0,h,1.7))
    panel(masonry,P(0,.91),P(1,.91),P(1,1.37),P(0,1.37))
    panel(frame,P(0,2.72),P(1,2.72),P(1,2.95),P(0,2.95))
    beam(edge,P(0,1.38),P(1,1.38),.105)
    for(let j=0;j<count;j++){
      const lo=j/count,hi=(j+1)/count,k=(team.index+17*i+5*j)%11
      const r=(p,h,d)=>P(lo+p/count,h,d)
      const c=night?(k%3?'#a0643d':'#37445a'):(k%2?'#536676':'#476271')
      pane(c,r(.04,1.36,1.58),r(.96,1.36,1.58),r(.96,2.6,1.58),r(.04,2.6,1.58))
      // Reveals, projecting counter and split transom.
      beam(steel,r(.04,2.38,.1),r(.96,2.38,.1),.059)
      beam(edge,r(.03,1.42,-.08),r(.97,1.42,-.08),.094)
      for(const t of [.12,.88])beam(frame,r(t,1.06,0),r(t,1.41,-.16),.078)
      beam(frame,P(lo,.95),P(lo,2.85),.16)
      beam(steel,r(.5,1.4,.07),r(.5,2.8,.07),.054)
      if(arched){
        const arch=u=>r(u,2.27+.51*Math.sin(u*Math.PI))
        for(let n=0;n<6;n++)beam(edge,arch(n/6),arch((n+1)/6),.11)
      }
      if(k%3!==0)lit(r(.19,2.51,.63),r(.81,2.51,.63),.11,.21,night?'#ffd48c':ivory)
      if(k%4===0){
        // Corner booths have banquettes, a table and hanging lamps.
        beam(lining,r(.13,1.37,1.27),r(.87,1.37,1.27),.42)
        beam(accent,r(.13,1.66,1.49),r(.87,1.66,1.49),.27)
        beam(edge,r(.49,.99,.68),r(.49,1.58,.68),.084)
        beam(wood?'#a87750':frame,r(.21,1.59,.68),r(.77,1.59,.68),.16)
        for(const x of [.26,.74]){
          beam(frame,r(x,2.3,.92),r(x,2.79,.92),.034)
          lit(r(x-.058,2.29,.92),r(x+.058,2.29,.92),.14,.24,night?'#ffd995':'#d7b894')
        }
      }else{
        // A backlit flat panel and a bar underneath it.
        const glow=k%2?'#598ab3':'#417872'
        lit(r(.22,2.09,1.47),r(.78,2.09,1.47),.66,.08,glow)
        lit(r(.22,1.81,1.412),r(.78,1.81,1.412),.08,.028,accent)
        for(const x of [.29,.39,.68])beam(ivory,r(x,1.67,.78),r(x,1.86,.78),.094)
        beam('#ae7952',P(lo,1.61,.78),P(hi,1.61,.78),.17)
      }
    }
  }

  function tunnel(a,b,row,y,i,upper,signage){
    const P=(s,h,d=0)=>{
      const left=seat(a,y-.51+h,row+d),right=seat(b,y-.51+h,row+d)
      return mix(left,right,.5+s/width(left,right))
    }
    const depth=3.44
    const across=(color,y0,y1,d)=>panel(color,P(-1.2,y0,d),P(1.2,y0,d),P(1.2,y1,d),P(-1.2,y1,d))
    across('#091523',0,2.05,depth-.04)
    // A split passage with recessed service doors and light spilling in
    // from the cross aisle. Use the stadium's structural palette inside.
    across(accent,2.04,2.64,-.04)
    for(const side of [-1,1]){
      const x=side*.58,back=depth-.09
      panel(wood?'#805339':'#304250',P(x-.46,0,back),P(x+.46,0,back),P(x+.46,1.9,back),P(x-.46,1.9,back))
      beam(edge,P(x-.42,.89,back-.05),P(x+.42,.89,back-.05),.068)
      lit(P(x-.32,1.39,back-.05),P(x+.32,1.39,back-.05),.47,.036,night?'#edbd84':'#829ba5')
      beam(accent,P(side*1.18,1.27,.1),P(side*1.18,1.27,depth),.16)
      lit(P(side*.94,.039,.06),P(side*.94,.039,depth-.27),.036,.051,night?'#ffe29c':'#a4b9b4')
    }
    for(const d of [1.22,2.51]){
      beam(frame,P(-1.16,1.96,d),P(1.16,1.96,d),.095)
      for(const s of [-1,1])beam(frame,P(s*1.16,0,d),P(s*1.16,1.96,d),.082)
    }
    if(arched||classic){
      for(let j=0;j<8;j++){
        const key=t=>P(1.14*Math.cos(t*Math.PI/8),1.62+.4*Math.sin(t*Math.PI/8),-.08)
        beam(masonry,key(j),key(j+1),.13)
      }
    }else if(wood||saw){
      for(const s of [-1,1])beam(wood?lining:frame,P(s*1.12,1.48,-.09),P(s*.63,2.04,-.09),.12)
    }
    panel(steel,P(-1.2,0),P(1.2,0),P(1.2,0,depth),P(-1.2,0,depth))
    panel(shadow,P(-1.2,2.04),P(1.2,2.04),P(1.2,2.04,depth),P(-1.2,2.04,depth))
    panel('#697782',P(-1.2,2.64),P(1.2,2.64),P(1.2,2.64,depth),P(-1.2,2.64,depth))
    for(const s of [-1.2,1.2]){
      panel(steel,P(s,0),P(s,2.64),P(s,2.64,depth),P(s,0,depth))
      beam(frame,P(s,0),P(s,2.62),.14)
      beam(edge,P(s,2.65),P(s,2.65,depth),.11)
      beam('#aab4b6',P(s*.92,.8),P(s*.92,.8,depth),.055)
    }
    for(const s of [-1,1]){
      beam(steel,P(s*1.2,0,-.11),P(s*1.2,2.68,-.11),.16)
      beam(accent,P(s*1.095,0,-.06),P(s*1.095,2.04,-.06),.073)
      for(let j=0;j<3;j++)beam(edge,P(s*1.13,.15+j*.28,.12),P(s*1.13,.15+j*.28,.41),.043)
    }
    beam(edge,P(-1.23,2.65),P(1.23,2.65),.11)
    lit(P(-.83,1.96,.44),P(.83,1.96,.44),.08,.09,night?'#fff6c9':'#99b0b8')
    lit(P(-.34,1.54,depth-.11),P(.34,1.54,depth-.11),.19,.09,'#52cbb7')
    signage.label(P(-.75,2.09,-.11),P(.75,2.09,-.11),(upper?201:101)+i)
  }

  function bay({a,b,y,r,top,leaves,travel,i}){
    const span=width(seat(a,y,r),seat(b,y,r))
    const line=a.zone==='line'&&b.zone==='line'
    const moving=travel&&line
    // Low profiles at the ends keep the center-field screens, distant
    // landmarks and home-plate broadcast booth in the clear.
    const weight=node=>Math.max(0,Math.min(1,(Math.abs(node.x)-12)/19,(node.z+92)/26))
    const power=Math.min(weight(a),weight(b))
    const A=profile.height*power*Math.min(1,span/6)
    const d=wood?.74:saw?.84:.55
    // Derive eave extension from the shared endpoint so adjoining
    // sections still meet at the foul poles and retractable roof rails.
    const projection=node=>{
      const bay=Math.atan2(node.x,node.z+49)
      const scallop=Math.cos(bay*(2+plan.bays)+team.index*.35)
      return 6+(profile.reach-6+(moving||travel?0:scallop*.94))*weight(node)
    }
    const eave=(node,h,back)=>{
      const w=weight(node)
      const overhang=projection(node)
      return seat(node,y+3.06+w*(back?.12:1.05)+h,back?r+1.46:r-overhang)
    }
    const P=(u,bk=false,offset=0)=>{
      const h=crownHeight(kind,u,bk)
      const end=node=>eave(node,h*(sail?profile.height*weight(node):A)+offset,bk)
      return mix(end(a),end(b),u)
    }
    const cols=saw?4:arched||sail?8:6
    const post=seat(a,y+.12,r+.4)
    beam(frame,post,P(0,true),wood?.28:.2)
    beam(frame,P(0,true),P(0),wood?.25:.16)
    beam(frame,up(post,1.04),mix(P(0,true),P(0),.45),wood?.22:.13)
    if(line&&power>.05){
      const knee=up(post,.87),base=up(P(0),-d)
      beam(frame,knee,up(post,3.22),.38)
      beam(frame,knee,base,.21)
      beam(edge,up(P(0,true),-.38),base,.12)
      const center=P(.5,false,-d)
      if(arched||wood){
        beam(frame,up(post,1.15),center,.16)
        beam(frame,seat(b,y+1.15,r+.4),center,.16)
      }
    }
    const anchor=up(P(0,true),A*(sail?1.43:1.85)+.26)
    if((sail||steelwork)&&power>.05){
      beam(frame,P(0,true),anchor,.24)
      beam(frame,anchor,P(0),.11)
      beam(frame,anchor,P(.5),.065)
      beam(edge,anchor,seat(a,y,r+4),.084)
      lit(up(anchor,.04),up([anchor[0]+.17,anchor[1],anchor[2]],.04),.14,.17,night?'#f35933':ivory)
    }
    for(let j=0;j<cols;j++){
      const u=j/cols,v=(j+1)/cols,m=(u+v)*.5
      const f=P(u),g=P(v),h=P(v,true),k=P(u,true)
      const front=up(f,-d),next=up(g,-d)
      const skylight=!sail&&(j===1||j===cols-2)
      const color=skylight?'#85a8b8':roof
      // Metal skin, skylights, visible underside and closed edge returns.
      const skin=skylight?pane:panel
      skin(color,f,g,h,k)
      if(skylight)for(const v of [.33,.67])beam(frame,mix(f,k,v),mix(g,h,v),.07)
      skin(skylight?'#91b5bf':lining,front,next,up(h,-.21),up(k,-.21))
      panel(steel,k,h,up(h,-.21),up(k,-.21))
      panel(sail?frame:accent,f,g,next,front)
      if(!j)(saw?pane:panel)(saw?'#84aab7':frame,f,k,up(k,-.21),front)
      if(j===cols-1){
        if(saw)pane('#88afbf',g,h,up(h,-A*.68-.21),up(g,-A-d))
      }
      beam(edge,f,g,.095)
      beam(frame,front,next,.12)
      if(j%2===0)beam(frame,front,up(k,-.26),wood?.19:.11)
      if(wood||steelwork||saw){
        const middle=mix(f,g,.5)
        beam(frame,front,middle,.08);beam(frame,middle,next,.08)
      }
      if(classic){
        const h0=P(m,false,-.02)
        beam(edge,h0,up(h0,.62),.15)
        beam(frame,up(f,.4),up(g,.4),.122)
      }
      if(sail&&j%2===0)beam(edge,f,k,.076)
      if(j%2===0&&span>4){
        const start=mix(front,up(k,-.21),.14),finish=mix(next,up(h,-.21),.14)
        lit(up(start,-.09),up(finish,-.09),.128,.19,night?'#fff9e4':sunset?'#ffe8aa':'#dce9ed')
      }
      if(steelwork){
        const arc=p=>up(P(p),A*Math.sin(Math.PI*p)+.1)
        beam(accent,arc(u),arc(v),.28)
        beam(frame,arc(m),P(m),.094)
      }
    }
    // The rail occupies the clear space below the soffit. Both ends
    // follow the same projection as the fixed deck around each bend.
    if(moving){
      const rail=(node,u)=>{
        const reach=projection(node)
        const pocket=reach*.56
        return seat(node,y+1.47+u*.79,r-reach+pocket-u*(travel+pocket))
      }
      leaves.push([rail(a,0),rail(b,0),rail(a,1),rail(b,1)])
      for(const node of [a,b]){
        beam(steel,rail(node,0),rail(node,1),.225)
        beam(edge,seat(node,y+3,r),rail(node,1),.098)
      }
    }
    if(!line)return
    // Recessed upper-level promenade and its masonry arcade carry the
    // stands all the way to the ground when viewed from outside the park.
    const pos=(u,h,x=0)=>point(a,b,u,h,r+1+x)
    const story=(top+2)*.5
    const windows=Math.max(2,Math.round(span/3.1))
    panel(masonry,pos(0,-4),pos(1,-4),pos(1,y+.14),pos(0,y+.14))
    for(const h of [0,story,top+2,y])beam(frame,pos(0,h,.19),pos(1,h,.19),.36)
    for(let j=0;j<windows;j++){
      const left=j/windows,right=(j+1)/windows
      beam(masonry,pos(left,-3,.3),pos(left,y,.3),.43)
      for(const floor of [0,story,top+2]){
        const lo=left+.11/windows,hi=right-.11/windows
        const high=floor===top+2?y-.85:floor+story-.9
        const color=(i+j)%3&&night?'#a06b3f':'#284958'
        pane(color,pos(lo,floor+.85,.09),pos(hi,floor+.85,.09),pos(hi,high,.09),pos(lo,high,.09))
        for(const t of [.25,.76]){
          const y=floor+.85+(high-floor-.85)*t
          beam(steel,pos(lo,y,.16),pos(hi,y,.16),.067)
        }
        beam(edge,pos(lo,floor+.79,.21),pos(hi,floor+.79,.21),.13)
        beam(frame,pos((lo+hi)*.5,floor+.85,.15),pos((lo+hi)*.5,high,.15),.081)
        lit(pos(lo,high,.15),pos(hi,high,.15),.105,.15,night?'#ffc374':ivory)
      }
    }
  }
  return {profile,suites,bay,tunnel}
}

// All section numbers share one small atlas and a single draw call.
export function sectionSigns(root,team){
  const labels=[]
  return {
    label(left,right,number){labels.push({left,right,number})},
    finish(){
      if(!labels.length)return
      const rows=Math.ceil(labels.length/8)
      const map=canvasTex(1024,48*rows,c=>{
        c.fillStyle=team.historic?'#193d32':'#102535';c.fillRect(0,0,1024,48*rows)
        c.font='900 39px "Barlow Condensed", sans-serif';c.textAlign='center';c.fillStyle='#fff5dd'
        labels.forEach(({number},i)=>c.fillText(String(number),i%8*128+64,48*Math.floor(i/8)+37))
      })
      const xyz=[],uv=[],indices=[]
      labels.forEach(({left,right},i)=>{
        const u=i%8/8,v=1-Math.floor(i/8)/rows,o=4*i
        xyz.push(...left,...right,...up(right,.5),...up(left,.5))
        uv.push(u,v-1/rows,u+.125,v-1/rows,u+.125,v,u,v)
        indices.push(o,o+1,o+2,o,o+2,o+3)
      })
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(indices)
      const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
      signs.name='Concourse section numbers'
      root.add(signs)
    }
  }
}

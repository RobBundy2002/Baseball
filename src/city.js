import {crossings} from './riverfront.js'

// Landmark studies sized for the outfield sightline, not geographic scale.
// Name, high point and framing width.
const places={
  AL:['Sloss Furnaces',41,47],
  AK:['Chugach Mountains',44,65],
  AZ:['Camelback Mountain',38,68],
  AR:['Junction Bridge',41,58],
  CA:['California Tower · Balboa Park',44,38],
  CO:['Colorado State Capitol',43,48],
  CT:['Connecticut State Capitol',43,46],
  DE:['Rockford Tower',36,32],
  FL:['Plant Hall',43,58],
  GA:['Bank of America Plaza',58,36],
  HI:['Diamond Head',37,72],
  ID:['Boise Depot',38,50],
  IL:['Willis Tower',64,42],
  IN:['Soldiers and Sailors Monument',46,34],
  IA:['Iowa State Capitol',42,55],
  KS:['Exploration Place',31,56],
  KY:['Churchill Downs · Twin Spires',42,53],
  LA:['St. Louis Cathedral',44,44],
  ME:['Portland Head Light',35,44],
  MD:['Inner Harbor Power Plant',43,54],
  MA:['Custom House Tower',49,35],
  MI:['Renaissance Center',54,48],
  MN:['Foshay Tower',48,33],
  MS:['Mississippi State Capitol',41,49],
  MO:['Gateway Arch',52,61],
  MT:['Bridger Range',47,68],
  NE:['Bob Kerrey Pedestrian Bridge',42,58],
  NV:['Sphere · Las Vegas',43,49],
  NH:['Amoskeag Millyard',38,54],
  NJ:['Cathedral Basilica of the Sacred Heart',42,39],
  NM:['Sandia Mountains · Balloon Fiesta',48,63],
  NY:['Chrysler Building',68,26],
  NC:['Bank of America Corporate Center',57,39],
  ND:['Fargo Theatre',36,40],
  OH:['Roebling Suspension Bridge',42,62],
  OK:['Boston Avenue Church',46,40],
  OR:['St. Johns Bridge',43,59],
  PA:['Roberto Clemente Bridge',38,63],
  RI:['Rhode Island State House',42,49],
  SC:['Arthur Ravenel Jr. Bridge',46,65],
  SD:['Hotel Alex Johnson',37,44],
  TN:['AT&T Building · Nashville',55,42],
  TX:['Texas State Capitol',44,48],
  UT:['Utah State Capitol',43,47],
  VT:['Burlington Breakwater North Light',31,40],
  WA:['Space Needle',54,42],
  WV:['West Virginia State Capitol',43,52],
  WI:['Quadracci Pavilion · Milwaukee Art Museum',40,62],
  WY:['Cheyenne Depot',39,49]
}
export function cityView(team,cf,side){
  if(team.id==='VA')return {name:'University Grounds',style:'grounds',x:0,z:-145,top:43}
  const [name,top,width]=places[team.id]
  const x=-side*(team.id==='NY'?78:team.id==='CA'?48:43)
  const bridge=crossings.has(team.id)
  const depth=cf+(bridge?41:32)
  const fit=bridge||['AK','AZ','MT','NM','HI'].includes(team.id)?1:Math.min(1,depth*.244/top)
  return {id:team.id,name,top,width,x,z:-depth,fit,style:'landmark'}
}
export function cityModel(site,{box,put,beam,cylinder,night,sign,ridge}){
  if(site.style==='grounds')return
  const {x,z,id,top}=site
  const stone='#e5d8bc',marble='#faf7ea',ink='#213342',gold='#edbb4e',copper='#4b8979'
  const steel='#637a88',brick='#a4523d',slate='#435465',blue='#36617c',warm=night?'#ffe1a1':'#7294a4'
  const B=(c,u,y,w,h,d=9,v=0,rot=0)=>box(c,x+u,y,z+v,w,h,d,rot)
  const R=(c,u,y,w,h,v=0)=>cylinder(c,x+u,y,z+v,w,h)
  const S=(c,u,y,w,h,v=0)=>put('spire',c,x+u,y,z+v,w,h,w,Math.PI/8)
  const O=(c,u,y,w,h,v=0)=>put('globe',c,x+u,y,z+v,w,h,w)
  const L=(c,u,y,a,b,w,v=0,e=v)=>beam(c,[x+u,y,z+v],[x+a,b,z+e],w)
  const light=(u,y,w,h,v,c=warm)=>put('lit',c,x+u,y,z+v,w,h,.14)
  const pair=[-1,1]
  function arc(c,u,y,w,h,thick,v=0){
    for(let j=0;j<20;j++){
      const a=Math.PI*j/20,b=Math.PI*(j+1)/20
      L(c,u+w*Math.cos(a),y+h*Math.sin(a),u+w*Math.cos(b),y+h*Math.sin(b),thick,v)
    }
  }
  // Elevations share the same relief in the street scene and from the field.
  function archway(u,y,w,h,v,trim,glass=ink){
    const r=w/2,spring=y+h-r
    put('round',glass,x+u,spring,z+v,w,.2,w,0,Math.PI/2)
    B(glass,u,(y+spring)/2,w,spring-y,.2,v)
    for(const k of pair)B(trim,u+k*r,(y+spring)/2,.22,spring-y,.35,v+.09)
    arc(trim,u,spring,r,r,.23,v+.12)
    B(trim,u,y+h,.34,.43,.4,v+.13)
    B(trim,u,y,w+.6,.2,.48,v+.08)
  }
  function block(c,u,h,w,d=10,v=0,n=6,base=11){
    B(c,u,h*.5,w,h,d,v)
    const front=v+d/2,pitch=w/n,highRise=h>32&&w<7
    const trim=highRise?c:c===brick?'#cb9a79':stone
    const pane=highRise?'#304758':'#344858'
    for(const [y,depth,height,color] of [[.55,.44,1.1,slate],[5.4,.6,.46,trim],
      [h-1,.18,.28,trim],[h-.39,.42,.35,'#806e5c'],[h,.82,.48,trim]]){
      B(color,u,y,w+depth,height,d+depth,v)
    }
    for(const k of pair){
      B(trim,u+k*(w/2-.22),h/2,.47,h,d+.32,v)
      for(let j=0;j<Math.floor(d/2.55);j++){
        const a=v+(j-(Math.floor(d/2.55)-1)/2)*2.55
        B(pane,u+k*w/2,h/2, .16,h-2.8,1.53,a)
      }
    }
    for(let y=7;y<h-1.6;y+=2.55){
      for(const k of pair)B(c,u+k*w/2,y-1.25,.24,.89,d,v)
      if(!highRise)B(trim,u,y-.9,w,.14,.34,front)
    }
    for(let j=0;j<n;j++){
      const a=u+((j+.5)/n-.5)*w
      const center=Math.abs(a-u)<Math.max(pitch*.6,2.3)
      B(ink,a,2.92,pitch*.67,4.15,.23,front)
      light(a,3.11,pitch*.52,3.42,front+.15,night&&center?'#f4c67c':pane)
      B(trim,a,3,.12,4,.21,front+.23)
      B(trim,a,4.15,pitch*.71,.14,.25,front+.21)
      if(highRise)B(pane,a,h/2,pitch*.7,h-2,.18,front)
      for(let y=7;y<h-1.6;y+=2.55){
        const lit=night&&Math.sin(j*57+y*5+u)>-.2
        const height=y<base?1.86:1.58
        B(ink,a,y,pitch*.66,height,.23,front)
        light(a,y,pitch*.52,height-.23,front+.16,lit?'#ffcf87':(j%3?pane:'#495e69'))
        if(!highRise)B(trim,a,y+.43,pitch*.69,.11,.16,front+.25)
      }
    }
    if(w>14){
      for(let i=0;i<5;i++)B(trim,u,.09+i*.18,9-i*.53,.18,2.8-i*.43,front)
      B(trim,u,5.74,7.6,.37,2.7,front)
      for(const k of pair)R(trim,u+k*3,3.1,.52,5,front+.94)
    }
  }
  // Thin metal seams following an elliptical roof, with a lantern at the apex.
  function ribbedRoof(u,y,w,h,v,paint,seam,count=12){
    O(paint,u,y,w,h,v)
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count
      for(let j=0;j<7;j++){
        const t=j*Math.PI/14,b=t+Math.PI/14
        const r=.5*w*Math.cos(t),q=.5*w*Math.cos(b)
        L(seam,u+r*Math.sin(a),y+h*.5*Math.sin(t),u+q*Math.sin(a),y+h*.5*Math.sin(b),
          w*.014,v+r*Math.cos(a),v+q*Math.cos(a))
      }
    }
    R(seam,u,y,w*1.03,.32,v)
    R(seam,u,y+h*.49,w*.18,.46,v)
  }
  function clock(u,y,r,v){
    put('round',ink,x+u,y,z+v,r*2.24,.38,r*2.24,0,Math.PI/2)
    put('round',marble,x+u,y,z+v+.24,r*2,.22,r*2,0,Math.PI/2)
    for(let j=0;j<12;j++)B(ink,u+.86*r*Math.sin(j*Math.PI/6),y+.86*r*Math.cos(j*Math.PI/6),.14,.19,.1,v+.42)
    L(ink,u,y,u-r*.47,y+r*.33,.18,v+.5)
    L(ink,u,y,u+r*.44,y+r*.57,.16,v+.5)
  }
  function lettering(text,u,y,w,h,v,color,back){
    if(!sign)return
    const canvas=document.createElement('canvas')
    canvas.width=text.length===1?144:768;canvas.height=144
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=back;ctx.fillRect(0,0,768,144)
    ctx.font='700 115px Barlow,sans-serif';ctx.fillStyle=color;ctx.textAlign='center'
    ctx.fillText(text,canvas.width/2,111,canvas.width-24)
    sign(x+u,y,z+v,w,h,canvas)
  }
  function cupola(u,y,w,h,paint){
    R(slate,u,y+h*.16,w*.87,h*.32)
    R(stone,u,y+.42,w*1.04,.9)
    R(marble,u,y+h*.29,w*1.02,.52)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      R(marble,u+Math.sin(a)*w*.46,y+h*.16,w*.049,h*.31,Math.cos(a)*w*.46)
    }
    R(ink,u,y+h*.32,w*1.02,.48)
    ribbedRoof(u,y+h*.36,w,h*.84,0,paint,paint===gold?'#ad762e':slate)
    R(paint,u,y+h*.4,w*1.01,.44)
    R(ink,u,y+h*.81,w*.16,h*.19)
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3
      R(marble,u+Math.sin(a)*w*.09,y+h*.81,w*.035,h*.19,Math.cos(a)*w*.09)
    }
    R(marble,u,y+h*.895,w*.23,.37)
    S(gold,u,y+h*.944,w*.24,h*.15)
  }
  const domes={
    CO:[stone,gold,14,23],CT:['#d6cbbc',gold,12,22],IA:['#c8915e',gold,15,22],
    MS:[stone,'#83998a',16,21],RI:[marble,marble,15,21],TX:['#d89c81','#cf937c',14,22],
    UT:['#d1ccbc','#607e78',17,24],WV:[stone,gold,15,22]
  }
  if(domes[id]){
    const [facade,cap,w,h]=domes[id]
    const gothic=id==='CT',columns=id==='UT'?14:id==='WV'?12:8
    block(facade,0,h,site.width-5,10,0,18)
    B(gothic?slate:facade,0,h+.55,site.width-4,1.1,11)
    for(let j=0;j<columns;j++){
      const u=(j-(columns-1)/2)*1.61
      R(marble,u,h-3.86,.77,8,6)
      B(marble,u,h-.27,1.13,.6,1.4,6)
    }
    const wing=columns*.86
    for(let j=0;j<4;j++)B(facade,0,6.6+j*2,wing*2+1-j*.38,.48,3.6-j*.26,5)
    B(facade,0,h-8.1,wing*2,.71,4,5)
    B(marble,0,h+.57,wing*2,1.16,4,5)
    put('pediment',facade,x,h+1,z+7.1,wing*2,3,3)
    for(const k of pair){
      L(marble,0,h+4,k*wing,h+.87,.43,7.21)
      if(id==='IA'||id==='RI'){
        for(const j of [1,2])cupola(k*(wing+1+j*4.35),h+1,id==='IA'?5.9:4.8,j===1?7.5:9.4,id==='IA'?ink:marble)
      }else if(gothic){
        for(let j=0;j<5;j++){
          const u=k*(7.1+j*3)
          B(stone,u,22,2,5,4,3.6);S(slate,u,26,3,5,3.6)
          R(gold,u,29,.19,2.6,3.6)
        }
      }else if(id==='TX'||id==='CO')block(facade,k*15,h+2.3,7,10,1,3)
    }
    cupola(0,h+.87,w,top-h-1,cap)
    if(night){
      for(let j=-6;j<=6;j++){
        const a=j*.215
        light(w*.48*Math.sin(a),h+4.6,.62,2,w*.48*Math.cos(a),'#ffe2a0')
      }
    }
    if(id==='MS')for(const k of pair)L(gold,0,top,k*1.7,top+.67,.48)
    if(id==='WV')for(let i=0;i<9;i++)R(i%2?blue:gold,0,h+3+i*.5,14.05,.27)
    return
  }
  if(crossings.has(id)){
    const color=({AR:'#4b6059',NE:marble,OH:'#7991a5',OR:'#187457',PA:'#f3bd28',SC:'#a6b6c0'})[id]
    const lamps=({AR:'#ffc165',NE:'#88eafa',OH:'#9ccfff',OR:'#69e5bb',PA:'#ffd660',SC:'#d8ecff'})[id]
    const deck=19,span=id==='SC'?15:13
    const curve=a=>id==='NE'?Math.sin(a*.12)*4:0
    const path=a=>curve(Math.max(-30,Math.min(30,a)))
    const level=a=>deck-.31*Math.max(0,Math.abs(a)-30)
    const pedestrian=id==='NE'||id==='AR'
    // Deck, parapets and girders share one centerline through the bends.
    const stations=id==='NE'?Array.from({length:31},(_,j)=>2*j-30):[-30,30]
    stations.unshift(-50);stations.push(50)
    for(let j=1;j<stations.length;j++){
      const a=stations[j-1],b=stations[j],u=(a+b)/2,v=(path(a)+path(b))/2
      const y=(level(a)+level(b))/2,run=Math.hypot(b-a,path(b)-path(a))
      const yaw=-Math.atan2(path(b)-path(a),b-a),roll=Math.atan2(level(b)-level(a),run)
      const slab=(paint,h,d,w,t)=>box(paint,x+u+Math.sin(yaw)*d,y+h,z+v+Math.cos(yaw)*d,
        Math.hypot(run,level(b)-level(a))+.04,t,w,yaw,0,roll)
      slab(pedestrian?'#a98365':'#47515a',.32,0,4.4,.44)
      slab(ink,-.22,0,3.72,.76)
      for(const side of pair){
        slab(color,-.25,side*2.05,.25,1.12)
        slab(ink,-.84,side*2.05,.39,.12)
        slab(color,.64,side*2.06,.29,.25)
        slab(steel,1.05,side*2.08,.09,.08)
        slab(color,1.54,side*2.08,.15,.14)
        if(!pedestrian)slab(stone,.565,side*1.7,.086,.024)
      }
    }
    for(let j=-50;j<=50;j+=2){
      const y=level(j),v=path(j)
      if(!pedestrian&&j%4===0)B(stone,j,y+.569,1.65,.033,.093,v)
      for(const k of pair){
        const edge=v+2.08*k
        B(color,j,y+1.06,.096,1.03,.106,edge)
        if(j%4===0){
          B(color,j,y-.23,.18,1.24,.37,edge)
          if(night)light(j,y+.42,1.36,.11,edge+k*.18,lamps)
        }
        if(j%8===0&&Math.abs(Math.abs(j)-span)>2){
          R(ink,j,y+2.17,.14,3.27,edge)
          R(color,j,y+.98,.29,.89,edge)
          L(ink,j,y+3.42,j,y+3.91,.11,edge,edge-.57*k)
          B(ink,j,y+3.93,.48,.15,.84,edge-.73*k)
          light(j,y+3.79,.4,.16,edge-.91*k,night?'#ffdc95':marble)
        }
      }
    }
    for(const s of pair){
      const u=span*s
      B(stone,51*s,6.36,6,12.72,6,path(50*s))
      for(const at of [u,35*s]){
        const y=level(at)-.9,v=path(at)
        B('#66727b',at,y*.5,2.26,y,4.18,v)
        B('#455568',at,1.3,3.3,2.61,5.44,v)
        B(stone,at,2.74,3.44,.22,5.57,v)
        B(stone,at,y-.45,3.46,.9,5.74,v)
        for(const k of pair){
          L(steel,at,y-4,at+2.69*k,y,.48,v+1.68)
          B('#93a09d',at+k*.92,y/2,.29,y-.5,4.38,v)
        }
      }
      if(id==='SC'){
        for(const k of pair)for(const d of pair){
          L(color,u+d*4,31,u,top,1.12,k*2.36)
          L(color,u+d*4,31,u,18,1.12,k*2.36)
        }
        B(steel,u,31,.54,.76,5.3)
        B(marble,u,top,.94,.45,5.6)
      }else if(id==='AR'){
        for(const k of pair){
          for(const d of pair)B(ink,u+2*d,29,.57,22,.64,k*2.46)
          for(let j=0;j<5;j++)for(const d of pair)L(color,u+2*d,19+j*4,u-2*d,23+j*4,.31,k*2.46)
          R(steel,u+k*1.85,40.7,1.12,2.7)
        }
        B(color,u,40,6,2,6)
        B(ink,u,36,3.4,4,4)
        B(steel,u,41.4,5,.79,5)
      }else if(id==='NE'){
        L(steel,u,18,u-s,top,1.4,curve(u),-3*s)
        L(marble,u,18,u-s,top,.46,curve(u)+.57,-3*s+.57)
      }else{
        // Split the portal into two sides so cars can pass underneath.
        for(const k of pair){
          const v=k*2.65,paint=id==='OH'?'#988875':color
          B(paint,u,(top+18)/2,2.61,top-18,1.06,v)
          for(const d of pair)B(color,u+d*1.13,(top+18)/2,.22,top-18,1.3,v)
          for(let h=20;h<top-1;h+=id==='OH'?1.45:4.1)B(id==='OH'?stone:ink,u,h,2.91,.145,1.28,v)
          B(paint,u,top-.53,3.34,1.08,1.63,v)
          if(id==='OR')S(color,u,top+1,1.55,3.6,v)
          if(night)light(u,top+.23,.66,.4,v,lamps)
        }
        for(const h of [26,top-1.5]){
          B(id==='OH'?stone:color,u,h,2.68,.86,5.96)
          for(const k of pair)L(color,u,h-2,u,h-.29,.4,k*2.47,k*.24)
        }
        if(id==='PA')for(const k of pair)L(color,u,27,u,top-2,.29,k*2.46,-k*2.46)
      }
      for(let j=1;j<=14;j++){
        const f=j/14
        for(const k of pair){
          const end=u+k*f*span
          if(id==='NE'||id==='SC'){
            L(color,u-(id==='NE'?s:0),top-j*.41,end,19.5,.135,id==='NE'?(-3+.124*j)*s:2.18,curve(end)+1.86)
            if(id==='SC')L(color,u,top-j*.41,end,19.5,.135,-2.18,-1.86)
          }else if(id!=='AR'){
            const cable=t=>22+(top-23)*(1-t)**2
            for(const d of pair){
              L(color,end,cable(f),u+k*(f-1/14)*span,cable(f-1/14),.36,d*2.37)
              L(color,end,cable(f),end,19.5,.105,d*2.37,d*2.09)
            }
            if(night&&j%2===0)light(end,cable(f)+.2,.24,.25,2.38,lamps)
          }
        }
      }
      if(!['AR','NE','SC'].includes(id))for(const k of pair)
        L(color,2*u,22,33*s,level(33)+.55,.36,k*2.37)
    }
    if(id==='AR'){
      for(const s of pair){
        B(steel,0,26,56,.55,.55,s*2.19)
        for(let j=-10;j<10;j++)L(ink,j*2.75,j%2?19:26,(j+1)*2.75,j%2?26:19,.36,s*2.19)
      }
      for(let j=-5;j<=5;j++)B(color,j*5.5,26,.39,.39,4.51)
    }
    return
  }
  if(['AZ','AK','HI','MT','NM'].includes(id)){
    const red=id==='AZ',crater=id==='HI',fiesta=id==='NM',snow=id==='MT'||id==='AK'
    const silhouette={
      AZ:[12,17,24,25,21,27,34,37,35,31,25,20,18,10],
      HI:[13,16,21,23,26,25,24,25,27,30,37,28,17,11],
      AK:[24,30,42,31,39,26,24,31,43,38,27,36,25,21],
      MT:[18,29,34,31,42,41,47,43,35,38,29,28,26,17],
      NM:[24,29,27,26,25,28,31,32,28,28,30,32,28,22]
    }[id]
    if(ridge)ridge(silhouette,red?['#a0502e','#d67a42','#984628']:crater?
      ['#586839','#939050','#466441']:fiesta?['#884d51','#bf7961','#77445c']:
      ['#435573','#7284a0','#314766'],snow)
    else for(let i=0;i<silhouette.length;i++){
      const h=silhouette[i],u=(i-6.5)*5
      const shade=red?['#bd643e','#cd8250','#99482f']:crater?['#786849','#4d7544','#887c50']:
        fiesta?['#79485a','#9c5e65','#b2675b']:['#516381','#354d69','#6b8297']
      put('rock',shade[i%3],x+u,h*.38,z-7,15,h*.96,20,i)
      put('spire',shade[(i+1)%3],x+u,h*.7,z-5,15,h*.6,19,i*.7)
      if(snow&&h>29)S('#e0ebef',u,h*.941,3.1,h*.12,-5)
      for(let j=0;j<3;j++)L(shade[(i+j)%3],u,h*.91,u-4+j*3,10,.58,-3,6)
    }
    if(red)for(let i=-2;i<=2;i++){
      const u=i*9,h=18+i%2
      R('#4c7449',u,h/2,1.1,h,9)
      for(const k of pair){L('#4c7449',u,13,u+k*1.8,14,.76,9);R('#4c7449',u+k*1.8,15,.82,2.65,9)}
    }
    if(fiesta)for(let i=0;i<4;i++){
      const u=(i-1.5)*11,y=[35,37,33,36][i],color=[brick,gold,copper,blue][i]
      O(color,u,y,8,9,8);R(stone,u,y,8.1,.98,8);B(brick,u,y-6,2,1.4,2,8)
      for(const k of pair)L(ink,u+k,y-6,u+2*k,y-3.4,.16,8)
    }
    return
  }
  if(id==='NY'){
    // Setback limestone shaft and the nested stainless steel crown.
    for(const [lo,hi,w] of [[0,15,23],[15,26,17],[26,46,12],[46,50,10]]){
      B(stone,0,(lo+hi)/2,w,hi-lo,w)
      for(const side of pair)for(let i=-3;i<=3;i++){
        const a=w*i/7.5
        B(steel,a,(lo+hi)/2,1.03,hi-lo,.26,side*(w/2+.06))
        B(steel,side*(w/2+.06),(lo+hi)/2,.26,hi-lo,.77,a)
        for(let y=lo+1;y<hi-.4;y+=1.72)
          light(a,y,.83,1.26,w/2+.24,night&&Math.cos(i*y)>.1?warm:'#293e51')
      }
      B(marble,0,hi,w+.48,.4,w+.48)
    }
    for(let i=-2;i<=2;i++){
      B(ink,i*2,2.42,1.8,4.84,1,11.52)
      B(gold,i*2,2.34,.12,4.68,.2,12.12)
    }
    B(steel,0,5.2,12,.37,3,12)
    for(let i=0;i<7;i++){
      const w=11-i*1.32,y=49+i*1.84
      R(steel,0,y,w,1.08)
      put('mesa',marble,x,y+1.14,z,w,2.45,w)
      for(let k=-2;k<=2;k++){
        const a=k*.45
        L(night?warm:ink,.47*w*Math.sin(a),y+.35,.32*w*Math.sin(a),y+1.68,.31,.47*w*Math.cos(a),.32*w*Math.cos(a))
      }
    }
    R(marble,0,64, .41,8)
    O(night?'#ff533f':steel,0,68,.55,.55)
    return
  }
  if(['GA','IL','MI','MN','NC','OK','TN'].includes(id)){
    if(id==='MI'){
      for(const i of [0,-2,2,-1,1]){
        const u=i*8,h=i?37:53,v=i===0?0:Math.abs(i)===1?8:-7
        R('#244968',u,h/2,i?10:14,h,v)
        if(night)for(let k=-4;k<=4;k++){
          const a=k*.314,r=i?5.12:7.12
          for(let j=15;j<h-2;j+=2.6)if(Math.sin(j*3+k*2+i)>.2)
            light(u+r*Math.sin(a),j,.73,1.4,v+r*Math.cos(a),'#98dfff')
        }
        for(let j=12;j<h;j+=2.6)R(steel,u,j,i?10.1:14.1,.41,v)
        R(marble,u,h,i?10:14,.58,v)
        R(blue,u,h-1.6,i?10.2:14.2,2,v)
      }
      return
    }
    if(id==='IL'){
      for(let i=0;i<9;i++){
        const u=(i%3-1)*7,v=(Math.floor(i/3)-1)*7,h=[29,46,38,55,55,43,31,46,30][i]
        B(ink,u,h/2,7,h,7,v)
        for(let j=1;j<h-1;j+=1.48){
          light(u,j,6.68,.91,v+3.6,night&&Math.cos(i*9+j)>.26?'#d8b984':'#3c596d')
          for(const e of pair)B(slate,u+e*3.54,j,.12,.9,6.96,v)
        }
        for(let j=-3;j<=3;j++)B(ink,u+j,h/2,.16,h,.21,v+3.68)
        B(steel,u,h,7.1,.38,7.08,v)
      }
      for(const k of pair){R(stone,-3.5+k*4,59,.48,10);R('#c73833',-3.5+k*4,62,.55,1.3)}
      return
    }
    if(id==='MN'){
      for(let j=0;j<16;j++){
        const w=14-.4*j
        B('#cab799',0,1.45+j*2.8,w,2.82,w)
        for(let k=-2;k<=2;k++)light(k*w/5.6,j*2.8+1,w*.1,1.64,w/2+.1)
      }
      B(ink,0,44,9,3,9);B(stone,0,46,7,1,7);S(slate,0,47,8,2)
      lettering('FOSHAY',0,44,8.9,2.4,4.6,marble,ink)
      return
    }
    const tone=({GA:'#ac654a',NC:'#879dad',OK:'#c89366',TN:'#3c627a'})[id]
    const h=top-13
    for(let j=-2;j<=2;j++){
      const y=h-Math.abs(j)*4
      block(tone,j*5.5,y,5.58,10,0,3)
      B(stone,j*5.5+2.59,y/2,.28,y,1,5.05)
    }
    if(id==='TN'){
      for(const k of pair){
        B(blue,k*8,41,4.8,11,7);S(ink,k*8,48,5.5,5);R(stone,k*8,51,.4,9)
        L(stone,k*8,45,k*3,43,.73,4)
      }
      O(blue,0,42,9,6)
    }else if(id==='GA'||id==='NC'){
      const n=id==='GA'?4:16
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n
        L(night?gold:stone,6*Math.sin(a),h-4,Math.sin(a)*(n===4?0:2),top-2,.42,6*Math.cos(a),2*Math.cos(a))
      }
      for(let j=0;j<4;j++)R(night?gold:stone,0,h+2*j,11-2*j,.48)
      R(gold,0,top-1,.4,4)
    }else{
      for(let i=-3;i<=3;i++){
        const y=top-Math.abs(i)*1.5
        B(tone,i*1.55,y/2,1.58,y,8)
        B(stone,i*1.55,y-2,1.57,4,8.25)
        light(i*1.55,y-5,.55,4,4.2)
      }
      if(id==='OK')for(const k of pair)B(stone,k*6,29,1.5,14,8)
    }
    return
  }
  if(id==='CA'){
    // Balboa Park – an arcaded museum, tiled rotunda and offset campanile.
    const plaster='#f1d5a1',trim='#ffedca',ochre='#b87546',tile='#ab4931'
    const cobalt='#185788',brass='#ffbe54',shade=night?'#ffb951':'#433b39'
    B(plaster,0,7.5,37,15,12)
    for(const k of pair){
      put('box',tile,x,16.07,z+k*3.21,38,.55,6.95,0,k*.34)
      B(ochre,0,14.72,37.6,.4,.55,k*6.06)
    }
    for(let i=-5;i<=5;i++){
      const a=i*3.25
      archway(a,.54,2.58,6.54,6.12,trim,shade)
      archway(a,9,1.75,4.1,6.12,trim,shade)
      B(ochre,a,10.51,.14,3,.16,6.31)
      R(trim,a-1.59,3.1,.45,5.65,6.47)
    }
    for(const y of [.42,7.65,8.28,14.37])B(trim,0,y,37.6,.36,13)
    // Deep recessed central portal with a stepped, scrolled surround.
    B(ochre,-5,9,11,18,3,6)
    for(let i=0;i<5;i++)B(plaster,-5,18+i*.7,11-i*1.9,.78,3.3,6)
    for(const k of pair)for(const d of [3.2,4.34]){
      R(trim,-5+k*d,8.55,.64,15.2,7.68)
      for(const y of [1.2,10,15.73])B(trim,-5+k*d,y,.96,.67,1,7.71)
      O(trim,-5+k*d,17.4,.85,1.6,7.7)
    }
    archway(-5,.95,5,9.8,7.7,trim,shade)
    archway(-5,12,3.2,4.98,7.7,trim,cobalt)
    for(let i=0;i<5;i++)B(trim,-5,.1+i*.2,11-i*.51,.21,4-i*.58,7.73)
    R(plaster,-6,18.1,14.5,5.2,-.9)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      B(shade,-6+7.15*Math.sin(a),18.96,1.33,2.4,.36,-.9+7.15*Math.cos(a),a)
    }
    R(cobalt,-6,20.55,14.95,.78,-.9)
    ribbedRoof(-6,21,14.8,13.8,-.9,cobalt,brass,16)
    R(trim,-6,28.19,1.9,1.32,-.9)
    S(cobalt,-6,29.26,2.11,1.37,-.9)
    O(brass,-6,30,.52,.77,-.9)
    const u=8
    B(plaster,u,13.45,9.8,26.9,10.1,2.7)
    for(const y of [2,8,16,17,25.9,26.85])B(trim,u,y,10.72,.49,10.99,2.7)
    for(const k of pair){
      B(ochre,u+k*4.18,13.5,.96,27,10.4,2.7)
      R(trim,u+k*4.13,13.4,.68,26.7,7.97)
      for(const y of [4.82,12.2,21.28]){
        B(shade,u+k*4.91,y,.15,4.7,1.44,2.6)
        archway(u+k*1.46,y-2.55,1.93,5.22,7.92,trim,shade)
        B(ochre,u+k*1.46,y-.47,.16,4,.16,8.1)
      }
    }
    // Corner buttresses continue into the open bell stage.
    B(ochre,u,30.3,8.15,6.65,8.15,2.7)
    for(const k of pair){
      archway(u+k*1.74,27.38,2.28,5.77,6.93,trim,ink)
      put('mesa','#b98239',x+u+k*1.74,30.16,z+7.12,1.39,1.61,1.39)
      R(brass,u+k*1.74,29.45,1.6,.22,7.12)
      for(const j of pair){
        R(trim,u+k*3.84,30.35,.85,6.74,2.7+j*3.84)
        S(trim,u+k*3.84,35.21,1.27,3.07,2.7+j*3.84)
        B(ink,u+k*4.08,30.2,.2,4.65,1.67,2.7+j*1.63)
      }
    }
    for(const [y,w,c] of [[33.45,9.2,trim],[34,9.7,ochre],[34.4,9.35,trim],[38.52,6.68,trim]])
      B(c,u,y,w,.49,w,2.7)
    R(ink,u,36.5,5.32,4.2,2.7)
    for(let i=0;i<8;i++)R(trim,u+2.83*Math.sin(i*Math.PI/4),36.5,.73,4.3,2.7+2.83*Math.cos(i*Math.PI/4))
    ribbedRoof(u,38.87,6.5,6.4,2.7,cobalt,brass,8)
    R(brass,u,43,.21,2.41,2.7)
    O(brass,u,43.81,.73,.73,2.7)
    return
  }
  if(['ND','SD','WY','NH','MA','ID','MD','AL'].includes(id)){
    if(id==='AL'||id==='MD'){
      const forge=id==='AL'
      block(brick,0,forge?16:24,41,13,0,15)
      for(let i=0;i<4;i++){
        const u=(i-1.5)*8
        R(forge?'#ac4f28':'#974334',u,20,3,40)
        for(let j=0;j<3;j++)R(forge?ink:stone,u,39-j*1.2,3.29,.59)
        if(forge){
          R('#c86631',u,22,5,10);R(steel,u,27,5.6,1)
          L(ink,u,25,u+4,29,.85,2);L(ink,u,19,u+4,15,.85,2)
        }
      }
      if(forge)for(let i=0;i<3;i++)B(ink,0,18+5*i,39,.64,3,3)
      else lettering('POWER PLANT',0,22,21,3,6.7,marble,brick)
      return
    }
    const depot=id==='ID'||id==='WY',boston=id==='MA',theater=id==='ND',hotel=id==='SD'
    const sand=id==='ID',material=sand?stone:boston?'#c5baaa':id==='WY'?'#bf7250':brick
    const height=hotel?29:theater?24:depot?17:20
    block(material,0,height,site.width-8,12,0,13)
    if(theater){
      for(const k of pair){
        block(k===1?brick:'#a37e5b',k*24,20,16,12,-1,5)
        B(ink,k*24,15.3,16,.55,3,6)
        light(k*24,15.12,15,.4,7.6,k===1?'#eca747':'#7bdcdb')
      }
      for(let u=-12;u<=12;u+=6)arc(stone,u,20,2.2,2.8,.47,6.26)
      B('#953022',0,26,5,21,3,8)
      for(const k of pair)light(k*2.34,26,.2,20.8,9.64,gold)
      for(const [i,char] of [...'FARGO'].entries())lettering(char,0,33.3-i*3.69,4,3.8,9.61,gold,'#953022')
      B(ink,0,15,19,3.58,7,9)
      lettering('FARGO THEATRE',0,15,19,3.53,12.6,ink,stone)
      return
    }
    if(hotel){
      for(let j=-2;j<=2;j++){
        const u=j*7
        put('pediment',stone,x+u,29,z+6.18,7,6,12)
        for(const k of pair)L(ink,u,35,u+k*3.5,29,.49,6.3)
        B(ink,u,31.6,.42,5.1,.4,6.4)
      }
      lettering('HOTEL ALEX JOHNSON',0,36,32,3.46,2.4,gold,ink)
      return
    }
    const body=boston?39:top-10
    const roof=sand?'#a34629':slate
    for(const k of pair){
      const half=site.width/2-4
      put('box',roof,x,height+1.44,z+k*3.1,half*2+.9,.59,7,0,k*.41)
    }
    block(material,0,body,10,12,2,4)
    B(stone,0,body+3.42,9,6.72,9,2)
    B(ink,0,body+6.74,10,.49,10,2)
    if(id==='WY'||id==='NH'||boston)clock(0,body+3.25,2.75,6.76)
    else for(let i=-1;i<=1;i++){
      B(ink,i*2.45,body+3,1.58,4.5,.22,6.54)
      arc(ink,i*2.45,body+5, .63,.68,.38,6.58)
    }
    S(roof,0,body+8.73,12,4.14)
    if(id==='WY')for(let j=-7;j<=7;j++)arc(stone,j*2.8,13,1.22,2,.34,6.15)
    if(id==='NH'){
      R(brick,-17,17,3.2,34)
      for(const k of pair){
        block('#944934',k*35,19,25,10,-3,10,8)
        B(ink,k*35,19.5,27,.68,11,-3)
        block(brick,k*42,22,5,6,-2,2)
      }
    }
    if(id==='ID')for(let i=-6;i<=6;i++)arc(stone,i*3,12.5,1.28,2.16,.45,6.27)
    return
  }
  if(['KY','FL','LA','NJ'].includes(id)){
    const florid=id==='FL',church=id==='LA'||id==='NJ'
    const base=florid?brick:church?stone:marble
    block(base,0,21,site.width-6,12,0,16)
    const sep=florid?11:church?11:16
    const count=florid?5:church?3:2
    for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*sep
      const height=florid?28+4*(i%2):church?(i===1?31:26):28
      if(florid){
        R(brick,u,height/2,3.62,height,2)
        R(stone,u,height-1,4.32,1.12,2)
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3
          R(stone,u+1.39*Math.sin(a),height+1, .22,3,2+1.39*Math.cos(a))
        }
        R('#aec3cd',u,height+2.58,3.98,.52,2)
        O('#90a7af',u,height+3.67,4.35,3.3,2)
        S(steel,u,height+5.74,2.96,4.4,2)
        R(gold,u,height+8.4,.16,2.82,2)
        arc(gold,u,height+10,.54,.57,.19,2)
      }else if(id==='NJ'&&i!==1){
        block('#928c82',u,38,8,10,3,3)
        for(const k of pair){
          B(stone,u+3.4*k,30,.77,19,2,7.6)
          S(slate,u+3.4*k,40,1.44,5,7.6)
        }
      }else{
        B(base,u,height/2,7,height,8,3)
        for(let j=-1;j<2;j++)light(u+j*1.86,height-3,1.15,4,7.15)
        B(stone,u,height,8,.69,9,3)
        S(slate,u,height+5.6,9.47,11,3)
        R(gold,u,height+11.55,.28,2.8,3)
        if(church)B(gold,u,height+12,1.45,.17,.17,3)
      }
    }
    if(id==='NJ'){
      put('pediment',stone,x,21,z+7.6,19,13,6)
      put('round',blue,x,24,z+7.8,10,.61,10,0,Math.PI/2)
      for(let i=0;i<12;i++)L(stone,0,24,5*Math.sin(i*.524),24+5*Math.cos(i*.524),.24,8.2)
    }
    if(florid){
      for(let j=-9;j<=9;j++){
        R(stone,j*2.58,16,.28,5,6.65)
        if(j!==9)arc(stone,j*2.58+1.29,18.5,1.23,1.35,.28,6.65)
      }
      for(let j=-2;j<2;j++){
        const u=5.5+j*11
        O('#8c9da7',u,21.42,9.8,8)
        R(stone,u,21,10.42,.72)
      }
    }
    if(id==='LA')clock(0,27,2.48,7.2)
    if(id==='KY')for(let j=-11;j<=11;j++)R(marble,j*2,19,.45,7,7)
    return
  }
  if(id==='MO'){
    // A tapered inverted catenary.
    for(const k of pair){
      const path=i=>[x+k*26*i/44,51*(1-(Math.cosh(2.55*i/44)-1)/(Math.cosh(2.55)-1)),z]
      for(let j=0;j<44;j++)beam('#d2dce1',path(j),path(j+1),1.41+3.25*(j/44)**2)
    }
  }else if(id==='WA'){
    for(const k of pair){
      L(marble,k*10,0,k*1,24,1.62)
      L(marble,k*1,24,k*6,39,1.62)
      L(steel,k*1,24,k*3,39,.63)
    }
    R(stone,0,19,2.3,38)
    for(const [h,d,c] of [[38,13,ink],[39,17,marble],[40,20,slate],[41,21,warm],[42,22,marble],[43,17,brick],[44,10,brick]])
      R(c,0,h,d,1)
    R(stone,0,49,.72,11)
  }else if(id==='WI'||id==='KS'){
    const wings=id==='WI'
    B(blue,0,9,39,18,10)
    for(let j=-21;j<=21;j++){
      const f=j/21
      if(wings){
        L(marble,j*.86,15,j*1.32,22+17*(1-f*f),.53,7,-4)
        L(stone,j*.79,7,j*.86,15,.34,5,7)
      }else{
        const h=20+9*f*f
        L(stone,j,14,j,h,.96,6,6)
        L(marble,j,h,j,26-7*f*f,1.15,6,-7)
        light(j,h-1,.89,.57,6.6)
      }
    }
    if(wings)L(marble,0,13,0,43,1.17,7,-8)
    if(night)light(0,16,38,.62,7.04,wings?'#89e4ff':'#ffb663')
  }else if(id==='NV'){
    O('#37347c',0,26,35,35)
    for(let i=-14;i<=14;i++){
      const d=Math.sqrt(17.6**2-i*i)
      R(i%2?'#3955bc':'#743eaa',0,26+i,2*d,.78)
      for(let j=-7;j<=7;j++){
        const a=j*.18
        light(Math.sin(a)*d,26+i,.76,.41,Math.cos(a)*d+.15,(i+j)%4?'#57c8ff':'#ffcd7a')
      }
    }
  }else if(id==='IN'){
    block('#a6a5a1',0,15,19,14,0,5)
    for(let i=0;i<5;i++)B(stone,0,15+.79*i,17-i*2,.8,14-i*1.45)
    put('mesa','#c4bfaf',x,29,z,8,22,8)
    B(stone,0,40,7,.88,7)
    R(copper,0,43,1.4,6);O(copper,0,46,1.5,1.56)
    L(copper,0,43,2.4,45,.56)
    S(copper,0,42.5,3.5,4.7)
    L(copper,0,44,-1.87,47,.6)
    R(copper,-1.87,47,.27,2)
    O(gold,-1.87,48.4,.83,1.31)
    for(const k of pair){
      B(steel,k*3.7,21,1.8,5.6,2,2.5)
      O(steel,k*3.7,24,1.73,2,2.5)
      L(steel,k*3.7,23,k*6,21,.73,2.5)
      B(stone,k*6,18,3.2,3.1,5)
      L(ink,k*2.6,19,k*2.2,39,.21,3.5,2.34)
    }
  }else if(id==='DE'){
    R('#756e62',0,16,15,32)
    for(let j=0;j<12;j++){
      const a=j*.13
      R(j%2?'#908775':'#877c70',0,11.7+j,15.22,.93)
      for(let n=-3;n<=3;n++){
        const t=n*.39+a%.39
        B((n+j)%3?'#9f9583':'#756f67',7.48*Math.sin(t),11.7+j,2.92,.95,.55,7.48*Math.cos(t),t)
      }
    }
    for(const k of pair){
      B(ink,k*2.6,20,1.48,4,.5,7.33,k*.27)
      arc(stone,k*2.6,22,.81,.84,.29,7.33)
    }
    for(let i=0;i<15;i++){
      const a=i*Math.PI/7.5
      R(stone,7.36*Math.sin(a),28,1.26,6,7.36*Math.cos(a))
      R(slate,7.4*Math.sin(a+.21),28,1.53,4.27,7.4*Math.cos(a+.21))
    }
    R(stone,0,24,16,.92);R(stone,0,31,16,.94)
    S('#5e574c',0,33.4,18,4.35)
  }else if(id==='ME'||id==='VT'){
    const coast=id==='ME'
    for(let i=-5;i<=5;i++)put('rock',slate,x+3*i,6,z,10,14-Math.abs(i),11,i)
    if(coast)put('mesa',marble,x,19,z,8,21,8)
    else for(let i=0;i<10;i++)B(i>6?brick:marble,0,11+i*1.5,8-i*.31,1.54,8-i*.31)
    const y=coast?29:25
    R(ink,0,y,7,.86);R('#ffdd9e',0,y+2,4.21,3)
    for(const k of pair)R(ink,k*2,y+2,.26,3.45,.53)
    S(ink,0,y+4.62,6.43,3.19)
    light(0,y+2,2.8,1.84,2.2,'#fff9c7')
    for(let i=0;i<15;i++){
      const a=i*.419
      R(ink,3.31*Math.sin(a),y+.68,.127,1.36,3.31*Math.cos(a))
    }
    R(ink,0,y+1.21,7,.18)
    if(coast){
      block(marble,12,16,15,8,0,5)
      for(const k of pair){
        put('box',brick,x+12,17.5,z+2.15*k,16,.46,5.44,0,k*.62)
        B(brick,12+k*4.8,19,1.16,4,1.2)
        put('pediment',marble,x+12+k*3.36,16,z+4.35,4.3,3,4)
        B(slate,12+k*3.36,17,1.3,1.35,.1,4.44)
      }
    }
  }
}

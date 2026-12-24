// Landmark studies sized for the outfield sightline, not geographic scale.
// name, high point, framing width, companion across the scoreboard.
const places={
  AL:['Sloss Furnaces',41,47,'truss'],
  AK:['Chugach Mountains',44,65],
  AZ:['Camelback Mountain',38,68,'balloons'],
  AR:['Junction Bridge',41,58,'mill'],
  CA:['California Tower · Balboa Park',44,38],
  CO:['Colorado State Capitol',43,48],
  CT:['Connecticut State Capitol',43,46,'mill'],
  DE:['Rockford Tower',36,32,'cranes'],
  FL:['Plant Hall',43,58,'span'],
  GA:['Bank of America Plaza',58,36,'wheel'],
  HI:['Diamond Head',37,72,'sails'],
  ID:['Boise Depot',38,50,'grove'],
  IL:['Willis Tower',64,42,'wheel'],
  IN:['Soldiers and Sailors Monument',46,34,'pylon'],
  IA:['Iowa State Capitol',42,55,'grain'],
  KS:['Exploration Place',31,56,'mills'],
  KY:['Churchill Downs · Twin Spires',42,53,'truss'],
  LA:['St. Louis Cathedral',44,44,'steamer'],
  ME:['Portland Head Light',35,44,'sails'],
  MD:['Inner Harbor Power Plant',43,54,'cranes'],
  MA:['Custom House Tower',49,35,'span'],
  MI:['Renaissance Center',54,48,'span'],
  MN:['Foshay Tower',48,33,'span'],
  MS:['Mississippi State Capitol',41,49,'grove'],
  MO:['Gateway Arch',52,61,'steps'],
  MT:['Bridger Range',47,68,'grove'],
  NE:['Bob Kerrey Pedestrian Bridge',42,58,'grain'],
  NV:['Sphere · Las Vegas',43,49,'pyramid'],
  NH:['Amoskeag Millyard',38,54,'grove'],
  NJ:['Cathedral Basilica of the Sacred Heart',42,39,'cranes'],
  NM:['Sandia Mountains · Balloon Fiesta',48,63,'mesa'],
  NY:['Buffalo City Hall',49,39],
  NC:['Bank of America Corporate Center',57,39,'grove'],
  ND:['Fargo Theatre',36,40,'grain'],
  OH:['Roebling Suspension Bridge',42,62,'steamer'],
  OK:['Boston Avenue Church',46,40,'derrick'],
  OR:['St. Johns Bridge',43,59,'peak'],
  PA:['Roberto Clemente Bridge',38,63,'steps'],
  RI:['Rhode Island State House',42,49,'sails'],
  SC:['Arthur Ravenel Jr. Bridge',46,65,'sails'],
  SD:['Hotel Alex Johnson',37,44,'grove'],
  TN:['AT&T Building · Nashville',55,42,'truss'],
  TX:['Texas State Capitol',44,48,'glass'],
  UT:['Utah State Capitol',43,47,'peak'],
  VT:['Burlington Breakwater North Light',31,40,'grove'],
  WA:['Space Needle',54,42,'peak'],
  WV:['West Virginia State Capitol',43,52,'grove'],
  WI:['Quadracci Pavilion · Milwaukee Art Museum',40,62,'mill'],
  WY:['Cheyenne Depot',39,49,'grain']
}
export function cityView(team,cf,side){
  if(team.id==='VA')return {name:'University Grounds',style:'grounds',x:0,z:-145,top:43}
  const [name,top,width,companion]=places[team.id]
  const x=-side*(companion?43:78)
  return {id:team.id,name,top,width,companion,x,z:-cf-32,style:'landmark'}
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
  function block(c,u,h,w,d=10,v=0,n=6,base=11){
    B(c,u,h*.5,w,h,d,v)
    const front=v+d/2+.09
    B(stone,u,h,w+.56,.52,d+.54,v)
    for(let j=0;j<n;j++){
      const a=u+((j+.5)/n-.5)*w
      for(let y=base;y<h-1;y+=2.55){
        light(a,y,w/n*.58,1.48,front,night&&(j+Math.round(y))%4===0?ink:warm)
      }
    }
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
    R(stone,u,y+h*.16,w*.9,h*.32)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      R(marble,u+Math.sin(a)*w*.46,y+h*.16,w*.049,h*.31,Math.cos(a)*w*.46)
    }
    R(ink,u,y+h*.32,w*1.02,.48)
    O(paint,u,y+h*.36,w,h*.84)
    R(paint,u,y+h*.4,w*1.01,.44)
    R(marble,u,y+h*.81,w*.17,h*.19)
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
    if(id==='MS')for(const k of pair)L(gold,0,top,k*1.7,top+.67,.48)
    if(id==='WV')for(let i=0;i<9;i++)R(i%2?blue:gold,0,h+3+i*.5,14.05,.27)
    return
  }
  if(['AR','NE','OH','OR','PA','SC'].includes(id)){
    const color=({AR:'#4b6059',NE:marble,OH:'#98a2ae',OR:'#41826c',PA:'#f3bd28',SC:'#dfe4e7'})[id]
    const deck=19,span=id==='SC'?15:13
    for(let j=-30;j<30;j++){
      const curve=a=>id==='NE'?Math.sin(a*.12)*4:0
      B(slate,j+.5,deck,1.06,1.14,4,curve(j))
      light(j+.5,deck+.59,1,.18,curve(j)+2.1,night?gold:color)
    }
    for(const s of pair){
      const u=span*s
      B(steel,u,9,3.7,18.9,6)
      if(id==='SC'){
        for(const k of pair){
          L(color,u-4,31,u,top,1.12,k*1.8)
          L(color,u+4,31,u,top,1.12,k*1.8)
          L(color,u+4,31,u,18,1.12,k*1.8)
          L(color,u-4,31,u,18,1.12,k*1.8)
        }
      }else if(id==='AR'){
        for(const k of pair)B(ink,u+2*k,29,1.05,22,5)
        for(let j=0;j<5;j++)for(const k of pair)L(steel,u+2*k,19+j*4,u-2*k,23+j*4,.43,2.62)
        B(color,u,40,6,2,6)
      }else if(id==='NE'){
        L(steel,u,18,u-s,top,1.4,4*s,-3*s)
      }else{
        for(const k of pair){
          B(color,u+k*1.52,top/2,1.5,top,5)
          if(id==='OR')S(color,u+k*1.52,top+1,1.9,4)
        }
        B(color,u,top-2,5,3.4,5.3)
        arc(color,u,top-6,1.8,3,.82,2.51)
        if(id==='OH')for(let j=0;j<7;j++)B(stone,u,top-1-j*2.75,4.7,.21,5.1)
      }
      for(let j=1;j<=12;j++){
        const f=j/13
        if(id==='NE'||id==='SC'){
          for(const k of pair)L(color,u-(id==='NE'?s:0),top-j*.41,u+k*f*span,19.5,.14,id==='NE'?-2*s:1,1)
        }else if(id!=='AR'){
          for(const k of pair){
            const cable=t=>21+(top-22)*(1-t)**2
            L(color,u+k*f*span,cable(f),u+k*(f-1/13)*span,cable(f-1/13),.54,1)
            L(color,u+k*f*span,cable(f),u+k*f*span,19.5,.16,1)
          }
        }
      }
    }
    if(id==='AR'){
      B(steel,0,26,56,.7,4)
      for(let j=-10;j<10;j++)L(ink,j*2.75,j%2?19:26,(j+1)*2.75,j%2?26:19,.45,2.1)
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
      const u=i*9,h=15+i%2
      R('#4c7449',u,h/2,1.1,h,9)
      for(const k of pair){L('#4c7449',u,9,u+k*1.8,10,.76,9);R('#4c7449',u+k*1.8,11,.82,2.65,9)}
    }
    if(fiesta)for(let i=0;i<4;i++){
      const u=(i-1.5)*11,y=[36,45,39,42][i],color=[brick,gold,copper,blue][i]
      O(color,u,y,8,9,8);R(stone,u,y,8.1,.98,8);B(brick,u,y-6,2,1.4,2,8)
      for(const k of pair)L(ink,u+k,y-6,u+2*k,y-3.4,.16,8)
    }
    return
  }
  if(['GA','IL','MI','MN','NC','NY','OK','TN'].includes(id)){
    if(id==='MI'){
      for(const i of [0,-2,2,-1,1]){
        const u=i*8,h=i?37:53,v=i===0?0:Math.abs(i)===1?8:-7
        R('#244968',u,h/2,i?10:14,h,v)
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
        for(let j=13;j<h;j+=2.1)light(u,j,6.43,.42,v+3.6,night?'#c2b485':slate)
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
    const tone=({GA:'#ac654a',NY:'#b89873',NC:'#879dad',OK:'#c89366',TN:'#3c627a'})[id]
    const h=top-13
    for(let j=-2;j<=2;j++){
      const y=h-Math.abs(j)*(id==='NY'?6:4)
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
        const y=top-Math.abs(i)*(id==='NY'?2.3:1.5)
        B(tone,i*1.55,y/2,1.58,y,8)
        B(id==='NY'?copper:stone,i*1.55,y-2,1.57,4,8.25)
        light(i*1.55,y-5,.55,4,4.2)
      }
      if(id==='OK')for(const k of pair)B(stone,k*6,29,1.5,14,8)
    }
    return
  }
  if(['ND','SD','WY','NH','MA','ID','CA','MD','AL'].includes(id)){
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
    const sand=id==='CA'||id==='ID',material=sand?stone:boston?'#c5baaa':id==='WY'?'#bf7250':brick
    const height=hotel?29:theater?24:depot?17:20
    block(material,0,height,site.width-8,12,0,13)
    if(theater){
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
    if(id==='CA'){
      R(stone,0,body+8,6.7,3);O(blue,0,body+9.3,6.8,4.6);R(gold,0,body+12,.24,3.6)
      O('#437492',-10,21,11,10);R(gold,-10,26,.3,3)
    }else S(roof,0,body+8.73,12,4.14)
    if(id==='WY')for(let j=-7;j<=7;j++)arc(stone,j*2.8,13,1.22,2,.34,6.15)
    if(id==='NH')R(brick,-17,17,3.2,34)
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
        R(stone,u,height-1,4.54,2,2)
        O('#aabcc7',u,height+2.3,5.9,5.33,2)
        S(steel,u,height+5.42,2.86,4,2)
        R(gold,u,height+8,.17,2.75,2)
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
  }else if(id==='DE'){
    R('#908a7e',0,16,15,32)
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
    if(coast){block(marble,11,16,13,8,0,4);S(brick,11,18,17,4)}
  }
}

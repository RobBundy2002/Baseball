// A second, lateral skyline beyond the upper deck. These are fictional
// civic buildings and landscape studies inspired by the host region.
const designs={
  AL:['Red Mountain Works','works',3,'#a84923'],
  AK:['Glacier Pass','ridge',6,'#a3c9df'],
  AZ:['Sonoran Garden','cactus',6,'#497255'],
  AR:['River Market Crossing','bridge',3,'#438c7d'],
  CA:['Mission Arcade','arcade',5,'#f2d7ad'],
  CO:['Front Range Capitol','dome',1,'#ebbd55'],
  CT:['Charter Oak Hall','dome',4,'#cfa345'],
  DE:['Brandywine Exchange','deco',3,'#a58f7b'],
  FL:['Bay Minarets','spire',5,'#66b7ad'],
  GA:['Peachtree Lantern','deco',5,'#dba557'],
  HI:['Crater Rim','ridge',3,'#356d57'],
  ID:['Gem State Hall','dome',2,'#818672'],
  IL:['Windy City Steps','steps',6,'#242f3e'],
  IN:['Monument Square','spire',1,'#ded9c6'],
  IA:['Five Domes','dome',5,'#f9c353'],
  KS:['Plains Elevator','grain',7,'#edd8ac'],
  KY:['Twin Spires','spire',2,'#ebefec'],
  LA:['Quarter Courtyard','arcade',6,'#ba7a57'],
  ME:['Casco Light','light',2,'#eee6db'],
  MD:['Harbor Foundry','works',4,'#994333'],
  MA:['Customs Clock','clock',5,'#d7cbbb'],
  MI:['Motor City Center','glass',5,'#457494'],
  MN:['North Star Center','steps',4,'#578197'],
  MS:['Magnolia Capitol','dome',3,'#729b8c'],
  MO:['Courthouse Square','dome',1,'#417465'],
  MT:['Bridger Crest','ridge',5,'#7d8e9d'],
  NE:['Platte Tower','deco',2,'#7898ac'],
  NV:['Neon Orb','orb',6,'#6939b8'],
  NH:['Merrimack Mill','clock',2,'#a75a49'],
  NJ:['Brick City Exchange','deco',4,'#ad7054'],
  NM:['Fiesta Lift','balloon',4,'#ef6c3c'],
  NY:['Lake Erie Hall','deco',6,'#b68e61'],
  NC:['Queen City Pinnacle','glass',3,'#51849e'],
  ND:['Red River Elevator','grain',5,'#e0e2d4'],
  OH:['Riverfront Crown','deco',3,'#9cb3ad'],
  OK:['Prairie Gold','deco',4,'#dfb34e'],
  OR:['Rose City Crossing','bridge',2,'#538881'],
  PA:['Three Rivers Crossing','bridge',4,'#eab627'],
  RI:['Providence Beacon','deco',2,'#927c67'],
  SC:['Lowcountry Crossing','bridge',1,'#ccdfdb'],
  SD:['Black Hills Needles','ridge',7,'#a6886c'],
  TN:['Music City Spires','spire',2,'#475675'],
  TX:['Lone Star Clock','clock',4,'#c98752'],
  UT:['Wasatch Capitol','dome',2,'#78979c'],
  VT:['Champlain Landing','light',1,'#b74837'],
  VA:['University Grounds','grounds',0,'#913f32'],
  WA:['Sound Pavilion','wings',9,'#9cb7be'],
  WV:['Kanawha Capitol','dome',3,'#edb737'],
  WI:['Lakefront Wings','wings',14,'#f0eee2'],
  WY:['Frontier Water Works','water',3,'#a4633e']
}
export function cityView(team,cf,side){
  const [name,style,n,color]=designs[team.id]
  if(style==='grounds')return {name,style,x:0,z:-145,top:43}
  const x=-side*78,z=-cf-17
  const top=['steps','deco','glass'].includes(style)?38+n*3.5:style==='arcade'?28:style==='cactus'?31:style==='grain'?32:style==='clock'?36+n*1.8:style==='dome'?46:style==='balloon'?50:42
  return {x,z,name,style,n,color,top}
}
export function cityModel(site,{box,put,beam,cylinder,night}){
  if(site.style==='grounds')return // The Rotunda and Chapel are modeled separately.
  const {x,z,n,style,color}=site
  const ivory='#eddfc5',slate='#263546',bronze='#a86543',green='#3c7865'
  const lit=night?'#ffe8ab':'#6d8b99'
  const B=(c,u,y,w,h,d=9,v=0)=>box(c,x+u,y,z+v,w,h,d)
  const R=(c,u,y,w,h,v=0)=>cylinder(c,x+u,y,z+v,w,h)
  const S=(c,u,y,w,h,v=0)=>put('spire',c,x+u,y,z+v,w,h,w,Math.PI/4)
  const O=(c,u,y,w,h,v=0)=>put('globe',c,x+u,y,z+v,w,h,w)
  const L=(c,u,y,a,b,w,v=0)=>beam(c,[x+u,y,z+v],[x+a,b,z+v],w)
  const lamp=(u,y,w,h,v=0)=>put('festival','#ffbd62',x+u,y,z+v,w,h,.24)
  const window=(u,y,w,h,v)=>put('lit',lit,x+u,y,z+v,w,h,.18)
  const hall=(c,y,w=32)=>{
    B(c,0,y/2,w,y);B(ivory,0,y,w+1,.66,10)
    for(let i=-4;i<=4;i++){
      R(ivory,i*w/9,y-4.18,.88,8,5)
      if(i<4)window((i+.5)*w/9,y-3.6,w/17,4,4.55)
    }
    lamp(0,y+.36,w,.24,4.95)
  }
  if(style==='dome'){
    hall('#c7b596',23)
    const cup=(u,y,r)=>{
      R(ivory,u,y,r*1.78,r)
      O(color,u,y+r*.55,r*2,r*1.86)
      R(ivory,u,y+r*1.52,r*.32,r*.48)
      S('#e8b94d',u,y+r*2.1,r*.4,r*.65)
      lamp(u,y-.07*r,r*1.33,.26,r*.93)
    }
    cup(0,25,7+n*.38)
    if(n===5)for(const u of [-14,-10,10,14])cup(u,23.6,1.95)
    else if(n>2)for(const k of [-1,1])cup(k*12,24,2.7)
  }else if(style==='arcade'||style==='spire'){
    hall(color,21)
    const count=style==='arcade'?2:n
    for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*(count>2?6:19),h=style==='arcade'?25:30+(i%2)*3
      B(color,u,h/2,5,h,5,1);B(ivory,u,h,5.8,.61,6,1)
      for(let j=-1;j<=1;j++)window(u+j*1.21,h-2.42,.74,3,3.59)
      S(style==='arcade'?slate:color,u,h+(style==='arcade'?1.5:5.7),7.7,style==='arcade'?3:11.4,1)
      lamp(u,h-.59,4.76,.19,3.78)
    }
    if(style==='arcade')for(let i=-n;i<n;i++){
      const w=15/n
      for(let j=0;j<7;j++){
        const a=j*Math.PI/7,b=(j+1)*Math.PI/7
        L(ivory,(i+.5+.5*Math.cos(a))*w,19+Math.sin(a)*1.43,(i+.5+.5*Math.cos(b))*w,19+Math.sin(b)*1.43,.26,5.57)
      }
    }
  }else if(style==='steps'||style==='deco'||style==='glass'){
    const glass=style==='glass',dark=style==='steps'
    for(let i=-2;i<=2;i++){
      const h=30+n*3.5-Math.abs(i)*(dark?6:5),u=i*5.85
      if(glass)R(color,u,h/2,6.59,h)
      else B(color,u,h/2,5.93,h)
      for(let y=13;y<h-1.6;y+=2.35){
        if(glass)R(slate,u,y,6.74,.49)
        else window(u,y,4.78,.94,4.61)
      }
      if(!glass&&!dark)for(const k of [-1,1])B(ivory,u+k*2.75,h/2,.39,h,1,4.78)
      B(dark?slate:ivory,u,h,5.97,.45,glass?6.5:9.4)
      lamp(u,h-.45,5.85,.44,glass?3.36:4.68)
    }
    const h=30+n*3.5
    if(dark)for(const k of [-1,1])R(ivory,k*2,h+4,.32,8)
    else{S(color,0,h+2,7,4);R(ivory,0,h+5,.24,5)}
  }else if(style==='clock'||style==='light'){
    if(style==='clock'){
      hall(bronze,21)
      const h=29+n*1.8
      B(color,0,h/2,10,h,10)
      B(ivory,0,h,11,.7,11);S(slate,0,h+3.6,14,7)
      put('round',ivory,x,h-5,z+5.2,7,.48,7,0,Math.PI/2)
      L(slate,0,h-5,1.5,h-3,.34,5.56);L(slate,0,h-5,-2.41,h-4,.34,5.56)
      lamp(0,h+.47,10,.35,5.62)
    }else{
      put('mesa',color,x,16,z,9,32,9)
      for(let i=0;i<3;i++)R(n===2?bronze:ivory,0,18+4*i,7.66-i*.62,1.15)
      R(slate,0,32,8,.91);R('#ffcd68',0,34,4.55,3.8)
      for(const k of [-1,1])R(slate,k*2,34,.28,4.1,1)
      lamp(0,34,3.33,2,2.32);S(bronze,0,37,7,3)
    }
  }else if(style==='bridge'){
    B(slate,0,21,53,1.85,5)
    for(const k of [-1,1]){
      const u=k*12
      B(color,u,19,1.7,38,3)
      for(let i=1;i<9;i++)for(const side of [-1,1])L(color,u,37-i*n*.26,u+side*i*1.55,22,.22,1)
      lamp(u,38,1.84,.65,1.3)
    }
    lamp(0,21,52,.31,2.62)
  }else if(style==='ridge'){
    for(let i=-6;i<=6;i++){
      const h=23+(1+Math.cos(i*1.85+n))*(n===3?3.8:9)-Math.abs(i)*.72
      const w=n===7?5:16
      put('rock',color,x+i*3.9,h*.33,z+(i%3)*3,w,h*.73,w)
      S(color,i*3.9,h*.72,w,h*.55,(i%3)*3)
      if((n===5||n===6)&&h>32)S('#e5e9ed',i*3.9,h*.93,w*.26,h*.15,(i%3)*3)
    }
  }else if(style==='cactus'){
    for(let i=-3;i<=3;i++){
      const u=i*6,h=27+4*Math.cos(i*4)
      R(color,u,h/2,1.87,h);O(color,u,h,1.87,1.87)
      for(const k of [-1,1]){
        const y=h-5+k
        R(green,u+2*k,y-1.3,1.32,4.4)
        L(green,u,y-4,u+2*k,y-3.5,1.21)
        O(green,u+2*k,y+.8,1.32,1.32)
      }
    }
  }else if(style==='orb'||style==='balloon'){
    if(style==='orb'){
      B(slate,0,9,19,18,14)
      O(color,0,28,30,30)
      for(let j=-6;j<=6;j++){
        const w=Math.sqrt(225-4*j*j)
        R(j%2?'#a362fb':'#4d92d8',0,28+2*j,w*2+.4,.64)
        lamp(0,28+2*j,w*.71,.34,w+.25)
      }
    }else for(let i=0;i<n;i++){
      const u=(i-1.5)*10,y=32+(i%3)*6
      const paint=[color,green,bronze,'#d9a238'][i]
      O(paint,u,y,9,11);R(ivory,u,y,9.13,.98);B(bronze,u,y-7,2,1.5,2)
      for(const k of [-1,1])L(slate,u+k,y-7,u+k*2.63,y-3,.17)
    }
  }else if(style==='wings'){
    hall(slate,20)
    for(let i=1;i<=n;i++)for(const k of [-1,1]){
      const f=i/n
      L(color,k*f*10,21,k*(f*20+3),36-12*f*f,.49,i*.43)
      lamp(k*f*10,21.5,.75,.37,i*.43+.16)
    }
  }else if(style==='water'){
    for(const k of [-1,1]){
      L(slate,k*6,0,k*4,27,.85);L(slate,k*5,15,-k*4,26,.42)
    }
    R(color,0,29,14,9);S(slate,0,35.6,17,5)
    for(let i=0;i<4;i++)R(slate,0,26+i*2.24,14.3,.28)
    lamp(0,29,8,.48,7)
  }else{
    hall(style==='grain'?ivory:bronze,19)
    for(let i=0;i<n;i++){
      const h=style==='grain'?27+3*(i%2):38-i*2
      const u=(i-(n-1)/2)*(style==='grain'?4.5:7)
      R(color,u,h/2,style==='grain'?4.6:3.1,h)
      R(slate,u,h,style==='grain'?4.9:3.42,.58)
      lamp(u,h-.74,2.81,.42,style==='grain'?2.39:1.66)
    }
    if(style==='grain')B(slate,0,30.6,n*4.6,1.27,3.2)
  }
}

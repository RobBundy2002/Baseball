import {rotunda} from './rotunda.js'

// Featured architecture and landscape motifs in each panorama.
// Each park has an individually composed horizon and a pair of sky colors.
const scenes={
  AL:['Foundry District','furnace','tank','steel'],
  AK:['Northern Lights','lift','chugach','ice'],
  AZ:['Sonoran Sunset','camelback','balloons','sand'],
  AR:['Delta Crossing','junction','river','cedar'],
  CA:['Balboa Park','tower','gaslamp','lagoon'],
  CO:['Alpine Pass','capitol','lift','violet'],
  CT:['Capitol Avenue','capitol','park','slate'],
  DE:['Rockford Park','rockford','woods','lagoon'],
  FL:['Tampa Riverwalk','minarets','riverwalk','coral'],
  GA:['Peachtree Heights','crown','wheel','orchard'],
  HI:['Diamond Head','crater','volcano','coral'],
  ID:['Boise Foothills','depot','sage','cedar'],
  IL:['Lakefront Towers','willis','wheel','steel'],
  IN:['Monument Circle','monument','circle','slate'],
  IA:['Capitol Hill','domes','east-village','gold'],
  KS:['Prairie Winds','museum','river','gold'],
  KY:['Bluegrass Downs','spires','main','orchard'],
  LA:['Crescent Quarter','cathedral','balconies','violet'],
  ME:['Pine Coast','beacon','port','slate'],
  MD:['Harbor Works','cranes','mill','steel'],
  MA:['Liberty Hill','clock','waterfront','slate'],
  MI:['Motor City','renaissance','river','ice'],
  MN:['Twin Shores','foshay','glass','ice'],
  MS:['Magnolia Bend','dome','boulevard','orchard'],
  MO:['Gateway Riverfront','arch','riverfront','steel'],
  MT:['Bridger Foothills','bridger','pines','cedar'],
  NE:['Missouri River Crossing','bob-kerrey','market','gold'],
  NV:['Neon Valley','sphere','pyramid','neon'],
  NH:['Granite Hills','mill','river','violet'],
  NJ:['Broad Street','basilica','ironbound','steel'],
  NM:['High Desert Fiesta','balloons','sandia','sand'],
  NY:['Empire Panorama','liberty','empire','ice'],
  NC:['Queen City','crown','glass','lagoon'],
  ND:['Frostline Prairie','fargo','marquee','ice'],
  OH:['The Banks','roebling','river','slate'],
  OK:['Oilfield Heights','deco','derrick','gold'],
  OR:['Rose City Crossing','st-johns','hood','cedar'],
  PA:['Three Rivers','clemente','towers','steel'],
  RI:['Ocean Passage','dome','waterplace','lagoon'],
  SC:['Palmetto Sound','ravenel','harbor','coral'],
  SD:['Badlands Sunset','hotel','badlands','sand'],
  TN:['Lower Broadway','twin-spires','broadway','violet'],
  TX:['Hill Country','dome','glass','orchard'],
  UT:['Wasatch Valley','capitol','wasatch','ice'],
  VT:['Green Mountain Valley','beacon','green-mountains','orchard'],
  VA:['Blue Ridge Foothills','rotunda','grove','orchard'],
  WA:['Rainline Sound','needle','rainier','cedar'],
  WV:['Kanawha Valley','capitol','kanawha','cedar'],
  WI:['Brewery District','wings','lakefront','gold'],
  WY:['Frontier Gap','depot','rail','gold']
}
const palettes={
  lagoon:['#155789','#ffab79','#7ab5cc'],coral:['#435695','#ff8874','#62cdd4'],
  gold:['#445886','#ffb848','#b6c8dd'],ice:['#213e77','#f59bb7','#9cbbdc'],
  cedar:['#185378','#f79573','#74a3be'],violet:['#433681','#ff7f95','#839dcd'],
  sand:['#534791','#fb813c','#e9ac89'],slate:['#1d4672','#f9a768','#7191b6'],
  orchard:['#325995','#ff9f7c','#9db0bc'],steel:['#283b66','#ec945e','#8c9ebc'],
  neon:['#412278','#ff669d','#c592da']
}
// Heights are artistic skyline clearances in the game world. Keep a soft,
// snow-free eastern horizon independent of the western alpine silhouette.
const terrain={
  alpine:'AK CO MT UT',
  foothills:'AL AR GA ID KY NC NH OR PA TN TX VA VT WA WV WY',
  mesa:'AZ NV NM SD',
  plain:'IA IN KS ND NE OK',
  water:'CA DE FL HI IL LA MA MD ME MI MN NJ NY RI SC WI',
  river:'CT MO MS OH'
}
const regions=new Map(Object.entries(terrain).flatMap(([land,ids])=>ids.split(' ').map(id=>[id,land])))
export function landscape(team){
  const region=regions.get(team.id)
  const relief=({AL:29,AR:25,GA:21,ID:40,KY:20,NC:19,NH:29,OR:27,PA:33,TN:26,TX:22,VA:30,VT:34,WA:27,WV:41,WY:22})[team.id]
  return {region,relief,alpine:region==='alpine',dry:region==='mesa',
    city:'AL CA CO CT DE FL GA HI IL IN LA MA MD MI MN MO NV NJ NY NC OH OK OR PA RI SC TN TX UT WA WI'.split(' ').includes(team.id)}
}

export function panorama(team){
  const [name,left,right,palette]=scenes[team.id]
  return {name,left,right,palette,sky:palettes[palette],polar:team.id==='AK'||team.id==='MN'}
}


// Only place a second silhouette when it belongs to this skyline. Bridges
// are modeled once, in cityModel, with the corresponding approaches.
const companions={
  AL:['tank',12],AZ:['balloons',21],CO:['lift',-79],
  GA:['wheel',32],IL:['wheel',-77],MD:['cranes',25],
  NV:['pyramid',-27],OK:['derrick',32]
}


export function horizon(team,{box,beam,cylinder,put,night,sunset,animated=false}){
  if(team.affiliateLevel)return
  if(team.id==='VA'){
    rotunda({box,beam,put,night})
    return
  }
  const feature=companions[team.id]
  if(!feature)return
  const [type,x]=feature,z=type==='lift'?-197:-182,s=Math.sign(x)
  const iron='#233044',cream='#faf0d2',brick='#9b493b',gold='#edb74d',mint='#2d7b7b'
  const color=team.primary,glow=night?'#ffe18f':sunset?'#ffd384':'#d3edee'
  const light=(x,y,z,w,h,d=.28)=>{
    const pane=Math.cos(x*17.79+y*13.7+z*.41)
    const shade=night&&w<3&&h<4?(pane<-.58?'#526580':pane>.44?'#fff1cd':glow):glow
    put('lit',shade,x,y,z,w,h,d)
  }
  const dome=(c,x,y,z,r,h)=>put('globe',c,x,y,z,r*2,h*2,r*2)
  const pole=(x,y,z,w=.38)=>cylinder(iron,x,y/2,z,w,y)
  const torus=(c,x,y,z,r,w,begin=0,end=2*Math.PI)=>{
    const pt=i=>[x+r*Math.cos(i),y+r*Math.sin(i),z]
    for(let k=0;k<42;k++)beam(c,pt(begin+(end-begin)*k/42),pt(begin+(end-begin)*(k+1)/42),w)
  }
  if(type==='tank'){
    const rust='#943921'
    for(const k of [-1,1]){
      beam(iron,[x+k*8,1,z],[x+k*5,33,z],.7)
      for(let j=0;j<4;j++){
        const u=8-.75*j,y=1+j*8
        beam(iron,[x+k*u,y,z],[x-k*(u-.75),y+8,z],.31)
        box(iron,x,y,z,u*2,.4,1.2)
      }
    }
    cylinder(rust,x,37,z,14,9)
    dome(rust,x,33,z,6.9,2.5)
    cylinder(iron,x,33,z,15.3,.73)
    cylinder(iron,x,41.4,z,14.65,.59)
    put('spire',rust,x,43,z,15.2,3.2,15.2)
    for(let j=0;j<22;j++){
      const a=j*Math.PI/11
      cylinder(iron,x+7.35*Math.cos(a),33.88,z+7.35*Math.sin(a),.13,1.6)
    }
    cylinder(iron,x,44.8,z,1.6,1)
  }else if(type==='wheel'){
    box(iron,x,1,z,32,6,16)
    for(const side of [-1,1])beam(iron,[x,31,z],[x+side*11,0,z],1.13)
    torus(cream,x,31,z,17,.65);torus(color,x,31,z,15,.49)
    if(!animated)for(let i=0;i<20;i++){
      const a=i*Math.PI/10,X=x+17*Math.cos(a),Y=31+17*Math.sin(a)
      beam(cream,[x,31,z],[X,Y,z],.19)
      box(i%2?color:gold,X,Y,z+1,2.15,1.95,1.84);light(X,Y+.3,z+2,1.76,.65)
    }
    dome(color,x,31,z+1.4,2.1,2.1)
  }else if(type==='lift'){
    const l=[x-42,29,z],r=[x+42,55,z]
    for(const [i,pt] of [l,r].entries()){
      pole(...pt,1.51);box(iron,pt[0],pt[1],z,5,.75,6)
    }
    if(animated){
      for(const d of [-2,2])beam(iron,[l[0],l[1],z+d],[r[0],r[1],z+d],.22)
    }else beam(iron,l,r,.22)
    if(!animated)for(let j=1;j<6;j++){
      const dx=x-42+14*j,h=29+26*j/6
      cylinder(iron,dx,h-2,z,.3,4)
      box(j%2?color:brick,dx,h-5,z,5.8,4.16,4)
      box(iron,dx,h-4.35,z+2.01,5.54,1.75,.21)
      light(dx,h-2.86,z,6,.25,4.4)
    }
  }else if(type==='balloons'){
    for(let j=0;j<4;j++){
      const dx=x-22+j*16,y=32+(j*13)%19
      dome([color,brick,mint,gold][j],dx,y,z,5.33,6.2)
      cylinder(cream,dx,y,z,11,1.05)
      put('mesa',cream,dx,y-5,z,7.2,5,7.2,0,Math.PI)
      box(iron,dx,y-8.53,z,2,1.59,2)
    }
  }else if(type==='cranes'){
    box('#766956',x,1,z,64,5,15)
    for(let k=-1;k<=1;k++){
      const a=x+k*17,top=36+(k+1)*5
      box(gold,a,top/2,z,2.2,top,2.2)
      box(gold,a+s*5,top-5,z,26,1.4,2)
      beam(iron,[a,top,z],[a+s*18,top-5,z],.35)
      if(animated)continue
      cylinder(iron,a+s*16,top-11,z,.2,12)
      box(brick,a+s*16,top-18,z,7,3,4)
    }
  }else if(type==='pyramid'){
    put('spire','#162b4c',x,25,z,91,50,91,Math.PI/4)
    for(const side of [-1,1])beam(gold,[x,50,z],[x+side*32,0,z+32],.71)
    put('festival','#b9e8ff',x,76,z,1.04,54,1.04)
    for(const side of [-1,1])for(let j=0;j<15;j++){
      put('festival',j%2?'#d966ff':'#3cdfff',x+side*j*2.04,50.1-j*3.19,z+j*2.04+.42,.81,1.61,.86)
    }
  }else if(type==='derrick'){
    for(const d of [-1,1]){
      beam(iron,[x+10*d,0,z],[x+1.1*d,48,z],1.35)
      for(let i=0;i<8;i++)beam(iron,[x+(10-i)*d,i*6,z],[x-(9-i)*d,i*6+6,z],.57)
    }
    box(color,x,47,z,6,5,7)
  }
}

// Share the traffic draw with the small moving parts of each city model.
// Keep the wheel cars upright and let the return lift travel on a second cable.
export function landmarkMotion(id,hue){
  const [type,x]=companions[id]||[]
  const iron='#233044',cream='#faf0d2',gold='#edb74d'
  if(type==='wheel')return (piece,t,cheer)=>{
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10+t*.092,dx=17*Math.cos(a),dy=17*Math.sin(a)
      piece(cream,x+dx/2,31+dy/2,-182,17,.19,.19,a)
      piece(i%2?hue:gold,x+dx,31+dy,-181,2.15,1.95,1.84)
      piece(cheer&&Math.sin(t*7+i)>0?'#ff7a5f':'#ffebbe',x+dx,31.3+dy,-180,1.76,.65,.28)
    }
  }
  if(type==='lift')return (piece,t)=>{
    for(let i=0;i<10;i++){
      const phase=(i*.2+t*.033)%2,u=1-Math.abs(phase-1)
      const X=x-42+84*u,Y=29+26*u,z=phase<1?-195:-199
      piece(iron,X,Y-2,z,.25,4,.25)
      piece(i%2?hue:'#9b493b',X,Y-5,z,5.8,4.16,4)
      piece(iron,X,Y-4.35,z+2.01,5.54,1.75,.21)
      piece(cream,X,Y-2.86,z,6,.25,4.4)
    }
  }
  if(type==='cranes')return (piece,t)=>{
    for(let i=-1;i<=1;i++){
      const lift=10+5*Math.sin(t*.41+i*1.48),u=x+i*17+10+6*Math.cos(t*.22+i)
      const y=31+(i+1)*5
      piece(iron,u,y-lift/2,-182,.23,lift,.23)
      piece('#9b493b',u,y-lift-1,-182,7,3,4)
    }
  }
}

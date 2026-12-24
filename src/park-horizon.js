import {rotunda} from './rotunda.js'
import {random} from './ground.js'

// The two landmarks frame the side gaps between the stands, lamps and board.
// Each park has an individually composed horizon and a pair of sky colors.
const scenes={
  AL:['Foundry District','furnace','tank','steel'],
  AK:['Northern Lights','lift','peak','ice'],
  AZ:['Sonoran Sunset','mesa','balloons','sand'],
  AR:['Delta Crossing','truss','mill','cedar'],
  CA:['Pacific Pier','wheel','sails','lagoon'],
  CO:['Alpine Pass','peak','lift','violet'],
  CT:['Charter Hill','dome','mill','slate'],
  DE:['Cape Landing','cranes','beacon','lagoon'],
  FL:['Suncoast Causeway','span','wheel','coral'],
  GA:['Peachtree Heights','crown','wheel','orchard'],
  HI:['Pacific Headland','sails','headland','coral'],
  ID:['Boise Foothills','grove','mill','cedar'],
  IL:['Lakefront Towers','steps','wheel','steel'],
  IN:['Speedway Plaza','pylon','tower','slate'],
  IA:['Harvest Fair','grain','wheel','gold'],
  KS:['Prairie Winds','mills','balloons','gold'],
  KY:['Bluegrass Downs','spires','truss','orchard'],
  LA:['Crescent Quarter','spires','steamer','violet'],
  ME:['Pine Coast','beacon','sails','slate'],
  MD:['Harbor Works','cranes','mill','steel'],
  MA:['Liberty Hill','clock','crown','slate'],
  MI:['Motor City','glass','span','ice'],
  MN:['Twin Shores','span','steps','ice'],
  MS:['Magnolia Bend','steamer','mill','orchard'],
  MO:['Gateway Riverfront','arch','steps','steel'],
  MT:['Bridger Foothills','lift','mills','cedar'],
  NE:['Missouri River Crossing','truss','grain','gold'],
  NV:['Neon Valley','tower','pyramid','neon'],
  NH:['Granite Hills','clock','grove','violet'],
  NJ:['Ironbound Wharf','span','cranes','steel'],
  NM:['High Desert Fiesta','balloons','mesa','sand'],
  NY:['Empire Panorama','liberty','empire','ice'],
  NC:['Queen City','crown','glass','lagoon'],
  ND:['Frostline Prairie','mills','grain','ice'],
  OH:['Riverfront Landing','span','steamer','slate'],
  OK:['Oilfield Heights','derrick','crown','gold'],
  OR:['Rose City Crossing','truss','peak','cedar'],
  PA:['Three Rivers','steps','span','steel'],
  RI:['Ocean Passage','sails','clock','lagoon'],
  SC:['Palmetto Sound','beacon','span','coral'],
  SD:['Badlands Sunset','mesa','mills','sand'],
  TN:['Music Row','crown','truss','violet'],
  TX:['Hill Country','dome','glass','orchard'],
  UT:['Wasatch Valley','peak','spires','ice'],
  VT:['Green Mountain Valley','mill','grove','orchard'],
  VA:['Blue Ridge Foothills','rotunda','grove','orchard'],
  WA:['Rainline Sound','needle','peak','cedar'],
  WV:['High Trestle','grove','truss','cedar'],
  WI:['Brewery District','mill','glass','gold'],
  WY:['Frontier Gap','mills','mesa','gold']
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

export function horizon(team,{box,beam,cylinder,put,night,sunset,city,site}){
  const scene=panorama(team),rnd=random(team.seed+516)
  const iron='#233044',fog='#bacad7',cream='#faf0d2',brick='#9b493b',gold='#edb74d',mint='#2d7b7b'
  const color=team.primary,glow=night?'#ffe18f':sunset?'#ffd384':'#d3edee'
  const light=(x,y,z,w,h,d=.28)=>put('lit',glow,x,y,z,w,h,d)
  const dome=(c,x,y,z,r,h)=>put('globe',c,x,y,z,r*2,h*2,r*2)
  const pole=(x,y,z,w=.38)=>cylinder(iron,x,y/2,z,w,y)
  function highrise(x,z,w,h,style){
    const glass=style===1?'#506e84':style===2?'#384e6b':style===3?'#8b6353':iron
    box(glass,x,h*.5,z,w,h,w*.78)
    const front=z+w*.396
    if(style===1||style===3){
      for(const side of [-1,1])box(style===3?brick:fog,x+side*w*.45,h*.5,front,w*.09,h,.38)
    }
    const levels=Math.max(1,Math.round(h/3.7))
    for(let i=2;i<levels;i++){
      const lit=night?rnd()<.57:sunset&&rnd()<.26
      put('lit',lit?glow:night?'#243553':scene.sky[2],x,i*h/levels,front,w*.76,.82,.25)
    }
    box(iron,x,h,z,w*1.02,.64,w*.8)
    box(glass,x,h+.96,z,w*.67,1.64,w*.5)
    if(style===2){cylinder(iron,x,h+3,z,.38,7);light(x,h+6.5,z,.6,.6,.6)}
  }
  if(city){
    for(let row=0;row<2;row++)for(let j=-12;j<=12;j++){
      const x=j*14+row*6+rnd()*2,z=-198+row*26+rnd()*5
      const tallest=['IL','PA','GA','NC','NJ','MI'].includes(team.id)
      const h=9+(tallest?37:22)*(.24+rnd()*.76)*(row?.68:1)
      const backdrop=site?.companion&&Math.abs(x-site.x*1.24)<site.width*.77||team.id==='NV'&&x<10&&x> -61
      highrise(x,z,6+rnd()*7,backdrop?Math.min(16,h):h,Math.floor(rnd()*4))
    }
  }
  const torus=(c,x,y,z,r,w,begin=0,end=2*Math.PI)=>{
    const pt=i=>[x+r*Math.cos(i),y+r*Math.sin(i),z]
    for(let k=0;k<42;k++)beam(c,pt(begin+(end-begin)*k/42),pt(begin+(end-begin)*(k+1)/42),w)
  }
  function landmark(type,s){
    const x=s*(team.id==='NV'?27:team.id==='AR'?29:team.id==='AL'?12:36+team.seed%5),z=-176-(team.index%3)*3
    const led=(dx,y,w,h)=>light(x+dx,y,z+5.03,w,h)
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
      return
    }
    if(type==='rotunda')return rotunda({box,beam,put,night})
    if(type==='grove'){
      for(let i=0;i<69;i++){
        const dx=x+(rnd()-.5)*86,d=z-rnd()*22,h=15+rnd()*7+2*Math.sin(dx*.13)
        cylinder('#704638',dx,h*.4,d,.84,h*.8)
        put('rock',['#325336','#3a6a42','#476c39','#345831'][i%4],dx,h*.79,d,8,h*.51,8,rnd())
      }
    }else if(type==='headland'){
      for(let i=-12;i<=12;i++){
        const h=34-Math.abs(i)*1.88+2*Math.cos(i*.57)
        put('rock','#41684d',x+i*6,h*.45,z-38,35,h,47,rnd())
      }
    }else if(type==='peak'){
      // Fluted radiating ridges create a continuous mountain silhouette.
      const base=team.id==='AK'?80:['OR','WA'].includes(team.id)?53:63
      const cx=x*1.52,cz=-254
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,r=15+rnd()*29,h=base-r*.63
        put('spire','#475b77',cx+Math.cos(a)*r,h*.42,cz+Math.sin(a)*r,67,h*1.2,53,a)
      }
      put('spire','#466083',cx,base*.48,cz,150,base,143)
      put('spire','#eaf3ff',cx,base*.851,cz,43,base*.28,41)
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        put('spire',j%3?'#d9e8f4':'#afcce0',cx+Math.cos(a)*12,base*.765,cz+Math.sin(a)*12,19,base*(.21+.115*rnd()),20,a)
      }
    }else if(type==='wheel'){
      for(const side of [-1,1])beam(iron,[x,31,z],[x+side*11,0,z],1.13)
      torus(cream,x,31,z,17,.65);torus(color,x,31,z,15,.49)
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,X=x+17*Math.cos(a),Y=31+17*Math.sin(a)
        beam(cream,[x,31,z],[X,Y,z],.19)
        box(i%2?color:gold,X,Y,z+1,2.15,1.95,1.84);light(X,Y+.3,z+2,1.76,.65)
      }
      dome(color,x,31,z+1.4,2.1,2.1)
    }else if(type==='arch'){
      for(let j=0;j<40;j++){
        const pt=i=>[x+Math.cos(Math.PI*i/40)*31,Math.sin(Math.PI*i/40)*58,z]
        beam(scene.palette==='sand'?'#ba4f2a':cream,pt(j),pt(j+1),1.5+Math.abs(j-20)*.119)
      }
    }else if(type==='span'||type==='truss'){
      const c=team.id==='PA'||team.id==='WV'?gold:type==='span'?mint:'#98442e'
      const deck=team.id==='WV'?27:19
      box(iron,x,deck,z,142,1.45,7)
      box(c,x,deck+1,z,142,.58,7.2)
      for(const side of [-1,1]){
        const a=x+side*26
        box(c,a,23,z,2.45,46,5);light(a,46.3,z,1,.7,1)
        for(let j=1;j<14;j++){
          beam(c,[a,44-j*.57,z+1],[a-side*j*1.92,deck,z+1],.31)
          beam(c,[a,44-j*.57,z+1],[a+side*j*3.14,deck,z+1],.28)
        }
      }
      if(type==='truss')for(let i=0;i<20;i++){
        const dx=x+(i-10)*7
        beam(c,[dx,deck,z+3],[dx+3.5,deck+6,z+3],.57)
        beam(c,[dx+3.5,deck+6,z+3],[dx+7,deck,z+3],.57)
      }
    }else if(type==='needle'||type==='tower'){
      const h=type==='needle'?42:51
      for(let j=0;j<3;j++){
        const a=Math.PI*j*2/3
        beam(cream,[x+Math.cos(a)*6,0,z+Math.sin(a)*6],[x,h,z],1.56)
      }
      cylinder(cream,x,h*.5,z,2,h)
      put('mesa',cream,x,h-3,z,18,5,18,0,Math.PI)
      cylinder(iron,x,h,z,17,2.1);cylinder(cream,x,h+1.2,z,19,.8)
      put('spire',type==='needle'?cream:color,x,h+2.7,z,16,3,16)
      cylinder(cream,x,h+7,z,.6,12);light(x,h+13,z,.84,.84,.84)
    }else if(type==='lift'){
      const l=[x-42,29,z],r=[x+42,55,z]
      for(const [i,pt] of [l,r].entries()){
        pole(...pt,1.51);box(iron,pt[0],pt[1],z,5,.75,6)
      }
      beam(iron,l,r,.22)
      for(let j=1;j<6;j++){
        const dx=x-42+14*j,h=29+26*j/6
        cylinder(iron,dx,h-2,z,.3,4)
        box(j%2?color:brick,dx,h-5,z,5.8,4.16,4)
        box(iron,dx,h-4.35,z+2.01,5.54,1.75,.21)
        light(dx,h-2.86,z,6,.25,4.4)
      }
    }else if(type==='balloons'){
      for(let j=0;j<4;j++){
        const dx=x-22+j*16,y=36+(j*13)%26
        dome([color,brick,mint,gold][j],dx,y,z,5.33,6.2)
        cylinder(cream,dx,y,z,11,1.05)
        put('mesa',cream,dx,y-5,z,7.2,5,7.2,0,Math.PI)
        box(iron,dx,y-8.53,z,2,1.59,2)
      }
    }else if(type==='mills'){
      for(let i=-1;i<=1;i++){
        const X=x+i*26,h=34+(i+2)*5
        cylinder(cream,X,h*.5,z,1.16,h)
        for(let k=0;k<3;k++){
          const a=i*.71+Math.PI*2*k/3
          beam(cream,[X,h,z],[X+Math.sin(a)*14,h+Math.cos(a)*14,z],.94)
        }
      }
    }else if(type==='beacon'){
      put('mesa',cream,x,17,z,10,36,10)
      for(let j=0;j<3;j++)cylinder(brick,x,8+j*9,z,9.45-j*.92,4)
      cylinder(iron,x,34.8,z,9.2,1.1);put('lit','#ffe6a6',x,38,z,5.25,5.6,5.25)
      put('spire',brick,x,42.1,z,10,4,10);pole(x,46,z)
    }else if(type==='sails'||type==='steamer'){
      box(iron,x,12,z,46,8,10)
      if(type==='sails'){
        for(let i=-1;i<=1;i++){
          const dx=x+12*i,top=46-8*Math.abs(i)
          pole(dx,top,z,.53)
          for(let j=0;j<22;j++){
            const w=11*(1-j/23)
            box(j%5?cream:color,dx+w/2,17+j*(top-17)/22,z,w,1.5,.58)
          }
        }
      }else{
        for(let i=0;i<3;i++){
          box(cream,x,16+4*i,z,43-i*4,3.9,8)
          led(0,16+4*i,41-i*4,1.9)
          box(brick,x,18+4*i,z,45-i*4,.5,10)
        }
        for(const d of [-9,9]){cylinder(iron,x+d,32,z,3.4,17);cylinder(brick,x+d,39,z,4,2)}
        torus(brick,x,16,z+6,8,1.2)
      }
    }else if(type==='cranes'){
      for(let k=-1;k<=1;k++){
        const a=x+k*17,top=36+(k+1)*5
        box(gold,a,top/2,z,2.2,top,2.2)
        box(gold,a+s*5,top-5,z,26,1.4,2)
        beam(iron,[a,top,z],[a+s*18,top-5,z],.35)
        cylinder(iron,a+s*16,top-11,z,.2,12)
        box(brick,a+s*16,top-18,z,7,3,4)
      }
    }else if(type==='mesa'){
      for(let j=-2;j<=2;j++){
        const Y=41+Math.sin(j*3+team.seed)*12
        put('mesa','#99472e',x+j*11,Y/2,z,15,Y,21)
        put('mesa','#dd885a',x+j*11,Y-1,z,10,3,16)
      }
    }else if(type==='pyramid'){
      put('spire','#162b4c',x,25,z,91,50,91,Math.PI/4)
      for(const side of [-1,1])beam(gold,[x,50,z],[x+side*32,0,z+32],.71)
      put('festival','#b9e8ff',x,76,z,1.04,54,1.04)
      for(const side of [-1,1])for(let j=0;j<15;j++){
        put('festival',j%2?'#d966ff':'#3cdfff',x+side*j*2.04,50.1-j*3.19,z+j*2.04+.42,.81,1.61,.86)
      }
    }else if(type==='dome'||type==='clock'||type==='spires'){
      box('#bcaa8d',x,12,z,48,24,16)
      box(cream,x,23,z,50,2,17)
      for(let j=-5;j<=5;j++)cylinder(cream,x+j*4,14,z+8.5,1.77,17)
      if(type==='dome'){
        cylinder(cream,x,28,z,19,10);dome(team.id==='TX'?'#d88766':gold,x,32,z,10.1,11)
        cylinder(cream,x,43,z,2.56,6)
        put('spire',gold,x,47,z,4,4,4)
      }else for(const dx of type==='spires'?[-14,14]:[0]){
        box(brick,x+dx,29,z,9,19,9)
        box(cream,x+dx,37,z,10,1,10)
        if(type==='clock'){
          dome(cream,x+dx,31,z+4.58,3.7,3.72)
          beam(iron,[x,31,z+8.4],[x+1,34,z+8.4],.49)
          beam(iron,[x,31,z+8.4],[x-2.14,30,z+8.4],.49)
        }
        put('spire',mint,x+dx,44,z,12,14,12,Math.PI/4)
      }
    }else if(['mill','furnace','grain'].includes(type)){
      for(let j=-2;j<=2;j++){
        const h=34-2*Math.abs(j)
        if(type==='grain'){
          cylinder(cream,x+j*6,h/2,z,6,h)
          put('spire',brick,x+j*6,h+2,z,7,4,7)
        }else{
          highrise(x+9*j,z,9,h-10,3)
          if(j%2){
            cylinder(brick,x+j*9,22,z,4,44)
            for(let i=0;i<3;i++)cylinder(type==='furnace'?gold:cream,x+j*9,37+3*i,z,4.23,1.1)
          }
        }
      }
      if(type==='grain')box('#677384',x,36,z,36,2,3)
    }else if(type==='pylon'||type==='derrick'){
      for(const d of [-1,1]){
        beam(iron,[x+10*d,0,z],[x+1.1*d,48,z],1.35)
        for(let i=0;i<8;i++)beam(iron,[x+(10-i)*d,i*6,z],[x-(9-i)*d,i*6+6,z],.57)
      }
      if(type==='pylon')for(let i=0;i<5;i++){
        box(iron,x,25+4*i,z,16,3.9,9)
        for(let j=-3;j<=3;j++)led(j*2,25+4*i,1.85,2.92)
      }
      box(color,x,47,z,6,5,7)
    }else if(type==='glass'){
      for(let i=-2;i<=2;i++){
        const h=56-Math.abs(i)*10,X=x+i*10
        cylinder('#375779',X,h/2,z,11,h)
        for(let j=18;j<h;j+=3.1)cylinder(fog,X,j,z,11.2,.74)
        cylinder(cream,X,h,z,11.6,1)
      }
    }else{
      highrise(x,z,18,46,2)
      if(type==='steps'){
        for(let i=0;i<3;i++)highrise(x+s*8*i,z+9,9,41-i*7,0)
        for(let i of [-1,1])cylinder(fog,x+5*i,53,z,.7,16)
      }else{
        for(const d of [-1,1])beam(cream,[x+d*8,42,z+6],[x,55,z],1.07)
        put('spire',mint,x,49,z,15,10,15,Math.PI/4)
        cylinder(cream,x,56,z,.72,14)
      }
    }
  }
  if(team.id==='NY')return
  if(site?.companion)landmark(site.companion,-Math.sign(site.x))
  else{landmark(scene.left,-1);landmark(scene.right,1)}
}

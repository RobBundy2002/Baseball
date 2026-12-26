import {tradition} from './telecast-data.js'
import {positionAt} from './lineup.js'
import {RepeatWrapping} from "three"
import {canvasTex,bases} from './ground.js'
import {fence} from './data/parks.js'
import {logo} from './art.js'
import {kitColors} from './kits.js'
import {appearanceSeed,skinTones,hairColors} from './appearance.js'

// A small illustrated headshot shares the selected face, hair, skin tone,
// cap and accessories. Draw directly into the scoreboard texture instead
// of running a second renderer while a pitch is in progress.
export function drawHitter(c,club,player,home){
  const seed=appearanceSeed(player.id)
  const skin=skinTones[player.skinTone]??skinTones[(seed>>>2)%6]
  const hair=hairColors[player.hairColor]??hairColors[(seed>>>12)%6]
  const dark='#0b182a',{cap,cloth,trim:accent}=kitColors(club,home)
  const shape=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
  const oval=(x,y,w,h,color)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  c.save();c.translate(146,272)
  const longHair=['Ponytail','Braid','Bun'].includes(player.hairStyle)||player.hairStyle==='Auto'&&player.model==='woman'
  if(longHair)oval(0,4,88,110,hair)
  shape('M-134 170L-125 115Q-111 91 -40 79H40Q111 91 125 115L134 170Z',cloth)
  shape('M-37 50H37V83L0 126L-37 83Z',skin)
  shape('M-115 124L-44 82L0 129L44 82L115 124L55 102L0 152L-55 102Z',accent)
  c.scale(player.faceShape==='Rounded'?1.09:player.faceShape==='Long'?.9:1,1)
  for(const s of [-1,1])oval(s*69,-3,13,24,skin)
  shape('M-72 -65L-64 26L-46 55L-15 77H15L46 55L64 26L72 -65Z',skin)
  shape('M-64 -26L-61 23L-26 63L-9 66L-24 51L-41 33L-45 -20L16 -29L68 -25L67 -60H-70Z','#310d144a')
  if(player.hairStyle!=='Shaved')for(const s of [-1,1])oval(s*65,-31,10,28,hair)
  for(const s of [-1,1]){
    oval(s*30,-13,16,4,hair)
    oval(s*30,-3,7,6,dark)
    if(player.eyeWear==='Eye black')oval(s*34,9,17,4,dark)
  }
  if(player.eyeWear==='Shades')shape('M-65 -15H65L60 5L45 17H21L0 -6L-21 17H-45L-60 5Z',dark)
  shape('M-4 1L-14 20L0 25L13 21L0 19Z','#4713127d')
  shape('M-24 40L24 40L11 46L-13 46Z','#431922')
  if(['Beard','Goatee','Stubble'].includes(player.facialHair)){
    c.globalAlpha=player.facialHair==='Stubble'?.38:1
    shape(player.facialHair==='Goatee'?'M-30 42L-14 54H14L30 42L21 75H-21Z':'M-64 11L-35 41L-14 54H14L35 41L64 11L49 54L18 79H-18L-49 54Z',hair)
    c.globalAlpha=1
  }
  if(['Beard','Goatee','Mustache'].includes(player.facialHair))shape('M-33 42L-14 27H14L33 42L0 36Z',hair)
  shape('M-78 -47Q-75 -134 0 -135Q75 -134 78 -47Z',cap)
  shape('M-83 -41Q0 -83 83 -41L70 -29Q0 -50 -70 -29Z',accent)
  c.font='italic 900 65px "Barlow Condensed",sans-serif';c.fillStyle=cap===accent?'#fffbee':accent;c.fillText(club.id,0,-90,92)
  c.restore()
}

// Original marks use a 100-unit grid so signs stay sharp on the backstop
// and can also be used as wider fascia panels over the suites.
export function sponsorPanels(team) {
  const signs=[
    ['STATE LEAGUE','#102644','#f8f4db','#f7513a','M6 12H94V63L50 96L6 63Z M18 24H82L68 37H32V47H75V59L50 79L29 62H55L61 57H18Z'],
    ['NORTHLINE','#04443b','#fbf9e3','#b1fc76','M2 80L42 11L59 40L70 22L99 80H80L69 55L59 73L42 44L22 80Z'],
    [team.nickname.toUpperCase(),team.primary,'#071628','#fff7e9','M50 2L62 34L97 36L70 58L79 92L50 72L21 92L30 58L3 36L38 34Z'],
    ['FIELDHOUSE','#c6233e','#fffdf2','#fffdf2','M7 75L7 37L50 6L93 37V75L76 87V47L50 27L24 47V87Z M34 92V52H66V65H48V71H61V82H48V92Z'],
    ['DIAMOND 50','#ffba30','#18213a','#18213a','M1 35L20 11H80L99 35L50 95Z M22 40L50 73L78 40Z M27 28H73L68 22H32Z'],
    [team.city.toUpperCase(),'#092039','#fffdf2',team.primary,'M6 86V47H22V25H38V57H47V11H63V43H74V31H87V70H97V86Z'],
    ['JETSTREAM','#163dad','#fffdf2','#61edff','M1 25H98L45 93L55 55L8 77L63 37L19 42Z'],
    ['NIGHT OWL','#26143f','#fff6dc','#ff9762','M5 10L50 32L95 10L86 67L50 94L14 67Z M19 38L46 50L33 62L21 56Z M81 38L54 50L67 62L79 56Z']
  ]
  return signs.map(([label,bg,ink,accent,path],i)=>canvasTex(768,128,c=>{
    c.fillStyle=bg;c.fillRect(0,0,768,128)
    c.fillStyle='#ffffff13'
    c.fill(new Path2D('M0 0H190L115 128H0Z M722 0H768V128H647Z'))
    c.fillStyle=accent;c.fillRect(0,0,10,128)
    c.save();c.translate(32,14);c.fill(new Path2D(path),'evenodd');c.restore()
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
    c.font=(i%2?'700 98px':'italic 900 98px')+' "Barlow Condensed",sans-serif'
    c.fillText(label,438,65,566)
  }))
}

// Fictional regional sponsors. Each board has its own emblem, lettering and
// colors so a close-up reads like a sign rather than a repeated ad strip.
const partners={
  ridge:['RIDGE LINE','OUTDOOR SUPPLY','#123535','#ffbf58','M3 84L39 16L52 38L66 8L99 84H78L66 54L54 84H34L43 61L38 53L24 84Z'],
  tide:['HIGH TIDE','COASTAL OUTFITTERS','#064e85','#60ecd0','M7 67Q42 -17 93 34Q65 23 55 55Q89 44 96 66Q73 56 54 79Q17 100 7 67ZM7 47Q29 0 74 11Q37 15 7 47Z'],
  mill:['FIELD MILL','FARM & GRAIN','#652037','#ffcf65','M46 91V17L51 6L56 17V91ZM38 80Q5 77 7 50Q37 53 38 80ZM38 47Q8 45 8 18Q39 19 38 47ZM64 80Q97 77 95 50Q65 53 64 80ZM64 47Q94 45 94 18Q63 19 64 47Z'],
  sun:['SOLSTICE','SOLAR ENERGY','#591c36','#ff9743','M9 56A41 41 0 1 1 91 56H75A25 25 0 1 0 25 56ZM4 61H96L89 72H11ZM18 78H82L69 89H31Z'],
  sky:['JETSTREAM','REGIONAL AIR','#103172','#78d5ff','M1 25H98L45 93L55 55L8 77L63 37H19Z'],
  bolt:['SWITCHYARD','ELECTRIC CO.','#1e2431','#d1fa3f','M18 8H92L58 42H87L14 97L39 57H9L46 23H18Z'],
  orchard:['PIEDMONT','ORCHARD COMPANY','#80302a','#ffd69c','M48 31Q14 11 10 51Q17 101 46 87L55 87Q83 101 91 51Q87 11 53 31L48 9H40ZM52 23Q54 0 85 4Q75 29 52 23Z']
}
function regionalSponsor(team){
  return ['VA','GA','NC','VT','WV','PA'].includes(team.id)?'orchard':
    ['AZ','NV','NM','TX','FL'].includes(team.id)?'sun':
    ['coast','island','bay','tropical','lake','bayou'].includes(team.biome)?'tide':
    ['mountain','forest','arctic'].includes(team.biome)?'ridge':
    ['prairie','rolling','badlands'].includes(team.biome)?'mill':'sky'
}

export function boardSponsor(team,g){
  if(g.phase!=='ready'||g.cage||g.balls||g.strikes||g.age>=1.75)return ''
  const order=g.score[g.half].order
  const rotation=[...new Set([regionalSponsor(team),'sky','bolt','tide'])]
  return order?rotation[(order-1)%rotation.length]:''
}
export function parkSponsors(team){
  const partner=regionalSponsor(team)
  const selections=team.id!=='VA'&&team.index%3===0?[partner,'bolt']:[partner]
  return selections.map(key=>canvasTex(840,200,c=>{
    const [title,sub,base,color,d]=partners[key]
    c.fillStyle=base;c.fillRect(0,0,840,200)
    c.fillStyle='#ffffff09'
    for(let i=160;i<980;i+=50)c.fill(new Path2D('M'+i+' 0h21l-95 200h-21Z'))
    c.fillStyle=color;c.fillRect(0,0,11,200)
    c.save();c.translate(38,25);c.scale(1.52,1.52);c.fill(new Path2D(d));c.restore()
    c.textAlign='center';c.font='italic 900 128px "Barlow Condensed",sans-serif'
    c.fillStyle='#fff8e8';c.fillText(title,504,115,550)
    c.font='700 38px Barlow,sans-serif';c.fillStyle=color;c.fillText(sub.split('').join(' '),503,166,530)
  }))
}

export function scoreboard(team) {
  const texture=canvasTex(2880,1152,()=>{})
  const c=texture.image.getContext('2d')
  c.scale(2,2)
  const badges=new Map()
  const white='#fffbee',gold='#ffcf54'
  let state
  function badge(club,x,y,size){
    if(!badges.has(club.id)){
      const img=new Image()
      badges.set(club.id,img)
      img.onload=paint
      const svg=logo(club).replace('<svg ', '<svg width="400" height="400" ')
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    }
    const img=badges.get(club.id)
    if(img.naturalWidth)c.drawImage(img,x-size/2,y-size/2,size,size)
  }
  texture.addEventListener('dispose',()=>{
    for(const img of badges.values())img.onload=null
    badges.clear()
  })
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function text(value,x,y,size,width,color=white,italic=false){
    c.font=(italic?'italic 900 ':'700 ')+size+'px "Barlow Condensed",sans-serif'
    c.fillStyle=color;c.fillText(value,x,y,width)
  }
  function lineup(club,side,hitter){
    const x=side?1076:0
    rect(x,0,364,576,'#091627')
    rect(x,0,364,10,club.primary)
    rect(x,10,364,79,'#142943')
    badge(club,x+48,49,70)
    c.textAlign='left'
    text(club.nickname.toUpperCase(),x+93,51,43,255,white,true)
    for(let i=0;i<9;i++){
      const person=club.roster?.[i]
      if(!person)continue
      const active=side===state.half&&person.id===hitter?.id
      const color=active?'#061724':white,mid=active?color:'#9fb5ce'
      const y=90+i*54
      rect(x,y,364,53,active?gold:i%2?'#10253c':'#0b1c30')
      if(active)rect(x,y,7,53,club.primary)
      c.textAlign='center'
      text(i+1,x+26,y+28,31,32,mid)
      c.textAlign='left'
      const [first,...rest]=person.name.split(' ')
      const last=person.lastName||rest.join(' ')
      text((last?first[0]+'. '+last:first).toUpperCase(),x+55,y+28,36,242,color)
      c.textAlign='center'
      text(positionAt(club,i),x+330,y+28,31,52,mid)
    }
    c.textAlign='center'
  }
  function matchup(){
    const {teams,runs,half,inning,hitter,balls,strikes,outs,pitches,line,message}=state
    const club=teams[half]
    const registered=club.roster?.find(p=>p.id===hitter?.id)
    lineup(teams[0],0,hitter);lineup(teams[1],1,hitter)
    rect(364,0,712,576,'#071422')
    for(const i of [0,1]){
      const x=i?811:369
      rect(x,0,260,117,'#152d45')
      rect(x,0,260,9,teams[i].primary)
      text(teams[i].id,x+67,65,78,112,white,true)
      text(runs[i],x+193,63,109,112,half===i?gold:white)
    }
    text((half?'BOT  ':'TOP  ')+inning,720,61,56,147,gold)
    const fill=c.createLinearGradient(364,0,1076,0)
    fill.addColorStop(0,club.primary);fill.addColorStop(.6,'#0f2239')
    rect(369,122,702,345,fill)
    c.save()
    c.beginPath();c.rect(369,123,702,344);c.clip()
    c.fillStyle='#ffffff1a'
    c.fill(new Path2D('M400 467L532 122H585L453 467Z M472 467L604 122H621L489 467Z'))
    if(hitter){
      c.save();c.translate(359,-21);c.scale(1.15,1.15)
      drawHitter(c,club,hitter,half===1);c.restore()
      rect(645,122,426,345,'#0b1c30de')
      text('AT BAT    /    #'+hitter.number,856,163,41,370,gold,true)
      const label=registered?.name.toUpperCase().split(' ')??['PLAYER',String(hitter.number)]
      text(label[0],856,221,48,369)
      text(label.slice(1).join(' '),856,293,94,371,white,true)
      rect(675,346,365,4,club.primary)
      const season=hitter.season
      const rate=n=>n==null?'—':n.toFixed(3).replace(/^0/,'')
      const stat=season?.pa&&pitches%3===1?rate(season.avg)+' AVG   '+season.hr+' HR   '+season.rbi+' RBI':
        season?.pa&&pitches%3===2?rate(season.obp)+' OBP   '+rate(season.slg)+' SLG':
        season?.pa&&pitches%3===0&&season.homeAB&&season.roadAB?
          rate(season.homeHits/season.homeAB)+' HOME   '+rate(season.roadHits/season.roadAB)+' ROAD':
        line.hr+' HR   '+line.bb+' BB'
      text(line.h+' FOR '+line.ab,856,384,50,365,gold)
      text(stat,856,436,35,371)
    }else{
      badge(club,720,295,301)
    }
    c.restore()
    rect(369,470,702,105,'#132d47')
    if(partners[message]){
      const [title,sub,base,color,path]=partners[message]
      rect(369,470,702,105,base)
      c.save();c.translate(403,481);c.scale(.84,.84);c.fillStyle=color
      c.fill(new Path2D(path),'evenodd');c.restore()
      text(title,752,508,63,475,white,true)
      text(sub.split('').join(' '),752,554,24,455,color)
    }else if(message)text(message,720,523,61,665,gold,true)
    else{
      text(balls+' – '+strikes,471,524,65,161)
      text(outs+(outs===1?' OUT':' OUTS'),687,523,51,198,gold)
      text(pitches+(pitches===1?' PITCH':' PITCHES'),933,523,49,231)
      for(const x of [575,798])rect(x,493,2,58,'#53708e')
    }
    // Periodically use the center footer for the franchise out-of-town ticker.
    const town=state.town
    if(!message&&town?.games?.length&&pitches%5===4){
      const m=town.games[state.start%town.games.length]
      rect(801,470,270,105,'#132d47')
      text('OUT OF TOWN',934,495,29,237,gold)
      text(m.away+' '+(m.awayRuns==null?' @ ':m.awayRuns+' – '+m.homeRuns)+' '+m.home,934,539,44,240)
    }
  }
  function paint(){
    c.textAlign='center';c.textBaseline='middle'
    rect(0,0,1440,576,'#05101f')
    // A solid header and a low black border keep the central sightline quiet.
    rect(0,0,1440,96,'#112239')
    for(const x of [24,1160]){
      rect(x,39,256,10,team.primary)
      rect(x,57,256,5,team.primary)
    }
    const town=state?.town
    if(town?.games?.length){
      rect(0,0,1440,96,'#112239')
      rect(0,0,308,96,'#1d3347')
      text('OUT OF TOWN',154,25,43,282,gold,true)
      text(town.label.toUpperCase(),154,68,35,278,white)
      const count=Math.min(3,town.games.length)
      const width=1132/count
      for(let i=0;i<count;i++){
        const game=town.games[(state.start+i)%town.games.length]
        const {away,home,awayRuns:a,homeRuns:h}=game
        if(i)rect(308+width*i,20,3,56,'#405470')
        const matchup=a==null?away+'  @  '+home:away+'  '+a+'  –  '+h+'  '+home
        text(matchup,308+width*(i+.5),49,64,width-36)
      }
    }else text(team.stadium.toUpperCase(),720,48,74,830,white,true)
    const away=state?.teams[0]
    for(const side of [0,1]){
      const club=side||!away?team:away
      c.save()
      if(side){c.translate(1440,0);c.scale(-1,1)}
      const gradient=c.createLinearGradient(0,0,540,0)
      gradient.addColorStop(0,club.primary);gradient.addColorStop(1,'#091428')
      rect(0,96,540,360,gradient)
      c.fillStyle='#040f1fc2';c.fill(new Path2D('M357 96H540V456H221Z'))
      c.fillStyle=club.primary;c.fill(new Path2D('M325 96H339L203 456H189Z'))
      rect(0,96,720,8,club.primary)
      c.restore()
    }
    rect(0,456,1440,120,'#10243b')
    if(team.historic){
      rect(0,0,1440,576,'#173e32')
      text(team.stadium.toUpperCase(),720,86,99,1300,white)
      for(let i=0;i<2;i++){
        const y=196+i*135
        rect(47,y-68,1346,123,'#113529')
        text(state?.teams[i].nickname.toUpperCase()??(i?team.nickname.toUpperCase():'VISITORS'),448,y,87,755)
        text(String(state?.runs[i]??0),1070,y,104,160,gold)
      }
      text(state?'INNING   '+state.inning+'      BALL   '+state.balls+'      STRIKE   '+state.strikes+'      OUT   '+state.outs:'STATE   LEAGUE   BASEBALL',720,487,71,1300,gold)
    }else if(state?.festival){
      const [player,name]=state.festival
      rect(0,96,1440,360,team.primary)
      for(let i=0;i<10;i++)rect(0,96+i*36,1440,16,'#08162823')
      badge(team,146,276,258);badge(team,1294,276,258)
      text('HOME RUN',720,233,224,853,white,true)
      text(player.toUpperCase(),720,387,77,789,gold)
      text(name.toUpperCase(),720,514,65,1320,white,true)
    }else if(state?.cage){
      const {hitter,half,teams,drill,challenge}=state
      drawHitter(c,teams[half],hitter,half===1)
      text(hitter.name.toUpperCase(),750,185,71,800,white,true)
      text(drill.success+' HR',745,331,164,619,gold,true)
      text(challenge?challenge.outs+' / 10 OUTS   ·   '+challenge.best+' FT BEST':drill.pitches+' PITCHES',720,514,64,1170,white)
    }else if(away){
      matchup()
    }else{
      badge(team,156,277,275);badge(team,1284,277,275)
      text(team.state.toUpperCase(),720,185,87,735)
      text(team.nickname.toUpperCase(),720,323,173,788,white,true)
      text('STATE   LEAGUE   BASEBALL',720,515,68,1170,gold)
    }
    texture.needsUpdate=true
  }
  function update(game,message){
    const hitter=game?.replay?null:game?.hitter
    const festival=game?.phase==='result'&&game.half===1&&(game.play?.homer||game.play?.insideHomer)&&hitter?[hitter.name,team.city+'  •  '+team.nickname]:null
    state=game&&{festival,cage:game.cage,drill:game.drill,challenge:game.challenge,teams:game.teams,runs:game.runs,inning:game.inning,half:game.half,
      town:game.opts?.outOfTown,start:3*Math.floor(((game.score?.[0]?.pitches||0)+(game.score?.[1]?.pitches||0))/2),
      hitter,line:game.stats?.get(hitter?.id)??{ab:0,h:0,hr:0,bb:0},
      pitches:game.score?.[1-game.half]?.pitches??0,
      balls:game.balls,strikes:game.strikes,outs:game.outs,message}
    paint()
  }
  update()
  return {texture,update,ready:()=>Promise.all([...badges.values()].map(img=>img.decode()))}
}

// One shared LED texture per side. Only refresh the graphics when the
// message changes, and scroll with UV offsets between updates.
export function ribbonFeed(team,plan){
  const colors=['#071931',team.primary,'#201945','#113e40']
  const sponsors=['NORTHLINE   /   EQUIPMENT','JETSTREAM   /   REGIONAL AIR','NIGHT OWL   /   COFFEE','HIGH TIDE   /   OUTFITTERS']
  const maps=[0,1].map(()=>canvasTex(1024,96,()=>{}))
  for(const map of maps)map.wrapS=RepeatWrapping
  let last=''
  const update=(t,g)=>{
    const homer=g?.half===1&&g.phase==='result'&&(g.play?.homer||g.play?.insideHomer)
    const rally=g?.half===1&&g.on?.[2]&&g.phase!=='change'
    const step=g?.score&&!g.warming?g.score[0].order+g.score[1].order+g.inning:Math.floor(Math.abs(t)/7)
    const rivalry=g?.rivalry&&g.teams?.[0]&&step%3===1
    const key=[homer,rally,step,g?.phase==='change',rivalry].join('/')
    for(const [i,map] of maps.entries()){
      map.offset.x=(i?-1:1)*t*(homer?.44:rally?.19:.088)
      if(key===last)continue
      const sponsor=(step+team.index+i)%4
      const title=g?.phase==='change'&&g.half&&g.inning===7?tradition(team).name+'  •  '+team.nickname:homer?(i?team.nickname+'  •  HOME RUN':plan.show+'  /  '+team.id+'  •  HOME RUN'):
        rally?'MAKE SOME NOISE   •   '+team.id:g?.phase==='change'?team.city+'  •  '+team.nickname:
        rivalry?g.teams[0].id+'  •  RIVALRY NIGHT  •  '+team.id:
        (step+i)%3?sponsors[sponsor]:team.stadium
      const c=map.image.getContext('2d')
      c.fillStyle=homer||rally?team.primary:colors[sponsor];c.fillRect(0,0,1024,96)
      c.fillStyle='#ffd77b'
      for(let x=24;x<63;x+=19){
        c.beginPath();c.moveTo(x,13);c.lineTo(x+12,13);c.lineTo(x+28,48);c.lineTo(x+12,83);c.lineTo(x,83);c.lineTo(x+16,48);c.fill()
      }
      c.fillStyle='#ffffff';c.font='italic 900 77px "Barlow Condensed"';c.textAlign='center'
      c.fillText(title.toUpperCase(),557,74,892)
      c.fillStyle='#040f2150'
      for(let y=3;y<96;y+=5)c.fillRect(0,y,1024,1)
      c.fillStyle=homer?'#ffc555':rally?'#dbff8d':team.secondary
      c.fillRect(0,0,1024,4);c.fillRect(0,92,1024,4)
      map.needsUpdate=true
    }
    last=key
  }
  update(0)
  return {maps,update}
}

// Render the recorded positions to a small video-board map. The full
// resolution lineup texture stays resident and is restored after a replay.
export function boardReplay(screen,team,normal){
  let map,frame,clip
  screen.addEventListener('dispose',()=>{if(screen.map===normal)map?.dispose();else normal.dispose()})
  return g=>{
    if(!g?.replay||team.historic||!g.ball||!g.teams){
      if(map&&screen.map===map)screen.map=normal
      return
    }
    map??=canvasTex(640,256,()=>{})
    screen.map=map
    const stamp=Math.floor(g.time*12)
    if(stamp===frame&&clip===g.cameraId)return
    frame=stamp;clip=g.cameraId
    const c=map.image.getContext('2d'),gold='#ffce59',ivory='#fff8e8'
    const label=(value,x,y,size,color=ivory,w=122)=>{
      c.font='italic 900 '+size+'px "Barlow Condensed", sans-serif'
      c.fillStyle=color;c.fillText(value,x,y,w)
    }
    const dot=(x,y,r,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    }
    const xy=(x,z)=>[320+1.85*x,235+1.47*z]
    c.textAlign='center'
    c.fillStyle='#091927';c.fillRect(0,0,640,256)
    c.save();c.beginPath();c.rect(129,0,382,256);c.clip()
    c.fillStyle='#163d36';c.fillRect(129,0,382,256)
    c.beginPath();c.moveTo(320,235)
    for(let j=-24;j<=24;j++){
      const a=j*Math.PI/96,r=fence(team,a)
      c.lineTo(...xy(r*Math.sin(a),-r*Math.cos(a)))
    }
    c.closePath();c.fillStyle='#427e48';c.fill();c.lineWidth=2;c.strokeStyle=ivory;c.stroke()
    c.lineWidth=8;c.strokeStyle='#ce8f61'
    c.beginPath()
    for(const base of bases)c.lineTo(...xy(...base))
    c.stroke()
    for(const base of bases)dot(...xy(...base),3,ivory)
    for(const pos of g.fielders||[]){
      const [x,y]=xy(...pos)
      dot(x,y,5.2,ivory);dot(x,y,3.6,g.teams[1-g.half].primary)
    }
    const [x,y,z]=g.ball,[bx,by]=xy(x,z)
    dot(bx,by,4,'#0a2330')
    dot(bx,by-y*.78,7,'#ffbe21');dot(bx,by-y*.78,4.3,ivory)
    c.restore()
    label('REPLAY',64,42,34,gold)
    for(const side of [0,1]){
      const y=58+side*65
      c.fillStyle=g.teams[side].primary;c.fillRect(0,y,128,63)
      label(g.teams[side].id,33,y+44,35,ivory,54)
      label(g.runs?.[side]??0,94,y+47,47,side===g.half?gold:ivory,49)
    }
    label((g.half?'BOT ':'TOP ')+g.inning,64,231,29)
    const hit=g.play&&!g.play.dash
    label(hit?'EXIT VELO':'PITCH',576,65,26,gold)
    label(Math.round(hit?g.play.speed*2.237:g.pitch?.mph||0)||'—',576,139,72)
    label('MPH',576,172,25)
    label(g.replayAngle?.toUpperCase()||team.id,576,229,26,gold,116)
    map.needsUpdate=true
  }
}

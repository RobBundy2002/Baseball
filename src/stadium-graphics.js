import {RepeatWrapping} from "three"
import {canvasTex} from './ground.js'
import {logo} from './art.js'
import {kitColors} from './kits.js'
import {appearanceSeed,skinTones,hairColors} from './appearance.js'

// A small illustrated headshot shares the selected face, hair, skin tone,
// cap and accessories. Draw directly into the scoreboard texture instead
// of running a second renderer while a pitch is in progress.
function drawHitter(c,club,player,home){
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
export function parkSponsors(team){
  const partner=['VA','GA','NC','VT','WV','PA'].includes(team.id)?'orchard':
    ['AZ','NV','NM','TX','FL'].includes(team.id)?'sun':
    ['coast','island','bay','tropical','lake','bayou'].includes(team.biome)?'tide':
    ['mountain','forest','arctic'].includes(team.biome)?'ridge':
    ['prairie','rolling','badlands'].includes(team.biome)?'mill':'sky'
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
  const texture=canvasTex(1440,576,()=>{})
  const c=texture.image.getContext('2d')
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
    if(state?.festival){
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
      const {teams,runs,half,inning,balls,strikes,outs,message,hitter,line,pitches}=state
      if(hitter){
        drawHitter(c,teams[half],hitter,half===1)
        rect(14,367,261,78,'#091525')
        rect(14,367,261,6,teams[half].primary)
        text('#'+hitter.number,144,409,66,235,white,true)
        rect(1168,114,258,326,'#0c1a2c')
        const season=hitter.season
        const split=season?.homeAB||season?.roadAB
        const panel=season?.pa?pitches%(split?4:3):0
        const rate=n=>n==null?'—':n.toFixed(3).replace(/^0/,'')
        const average=key=>season[key+'AB']?rate(season[key+'Hits']/season[key+'AB']):'—'
        const [heading,lead,sub]=panel===1?['SEASON',rate(season.avg)+' AVG',season.hr+' HR   '+season.rbi+' RBI']:
          panel===2?['SEASON',rate(season.obp)+' OBP',rate(season.slg)+' SLG']:
          panel===3?['AVG SPLITS',average('home')+' HOME',average('road')+' ROAD']:
          ['TODAY',line.h+' FOR '+line.ab,line.hr+' HR   '+line.bb+' BB']
        text(heading,1297,155,58,238,gold,true)
        text(lead,1297,232,75,230,white,true)
        text(sub,1297,312,52,231)
        rect(1184,345,226,4,teams[half].primary)
        text(pitches+(pitches===1?' PITCH':' PITCHES'),1297,389,50,232,gold)
      }else{
        badge(teams[0],141,280,260);badge(teams[1],1299,280,260)
      }
      for(let i=0;i<2;i++){
        const club=teams[i]
        const x=i?1074:366
        badge(club,x,211,166)
        text(club.id,x,359,100,165,white,true)
        rect(i?801:453,124,186,302,'#081627')
        rect(i?801:453,418,186,8,i===half?gold:club.primary)
        text(runs[i],i?893:547,284,238,166,i===half?gold:white)
      }
      rect(645,124,150,302,'#172e47')
      text(half?'BOT':'TOP',720,182,57,126,gold,true)
      text(inning,720,295,144,127,white)
      rect(673,385,94,6,gold)
      if(message)text(message,720,513,84,1360,gold,true)
      else for(const [x,label,count,max,color] of [
        [147,'BALL',balls,3,'#6eff98'],[635,'STRIKE',strikes,2,gold],[1075,'OUT',outs,2,'#ff5447']
      ]){
        text(label,x,514,72,185)
        for(let i=0;i<max;i++){
          c.fillStyle=i<count?color:'#405470'
          c.beginPath();c.arc(x+146+72*i,515,27,0,Math.PI*2);c.fill()
        }
      }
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
    const step=Math.floor(Math.abs(t)/7)
    const key=[homer,rally,step,g?.phase==='change'].join('/')
    for(const [i,map] of maps.entries()){
      map.offset.x=t*(homer?.44:.088)
      if(key===last)continue
      const sponsor=(step+team.index+i)%4
      const title=homer?(i?team.nickname+'  •  HOME RUN':plan.show+'  /  '+team.id+'  •  HOME RUN'):
        rally?'MAKE SOME NOISE   •   '+team.id:g?.phase==='change'?team.city+'  •  '+team.nickname:
        (step+i)%3?sponsors[sponsor]:team.stadium
      const c=map.image.getContext('2d')
      c.fillStyle=homer||rally?team.primary:colors[sponsor];c.fillRect(0,0,1024,96)
      c.fillStyle='#ffd77b'
      for(let x=24;x<63;x+=19){
        c.beginPath();c.moveTo(x,13);c.lineTo(x+12,13);c.lineTo(x+28,48);c.lineTo(x+12,83);c.lineTo(x,83);c.lineTo(x+16,48);c.fill()
      }
      c.fillStyle='#ffffff';c.font='italic 900 77px "Barlow Condensed"';c.textAlign='center'
      c.fillText(title.toUpperCase(),557,74,892)
      map.needsUpdate=true
    }
    last=key
  }
  update(0)
  return {maps,update}
}

import {heritage,rivalry as rivalryFor} from './data/heritage.js'
import {tradition} from './telecast-data.js'
import {positionAt} from './lineup.js'
import {RepeatWrapping,LinearFilter} from "three"
import {canvasTex,bases} from './ground.js'
import {fence} from './data/parks.js'
import {logo} from './art.js'
import {headshot} from './portrait.js'
import {uniformArt} from './uniform-art.js'

// The same portrait crop serves the poster, batting order, report and video wall.
export function drawHitter(c,club,player,home){
  const photo=headshot(club,player,home)
  if(photo)c.drawImage(photo,-14,122,320,320)
  else c.drawImage(uniformArt(club).mascot,15,145,260,260)
}

// One pre-rendered LED atlas for the whole park. Only UVs change at
// dead balls. No per-frame canvas uploads or motion behind the ball.
export function sponsorPanels(team){
  const keys=[regionalSponsor(team),'club',...Object.keys(partners).filter(k=>k!==regionalSponsor(team))]
  const w=960,h=176,slots=[]
  const messages=['HOME RUN','STRIKEOUT','RALLY TIME','BALLGAME']
  const cells=[...keys,...messages],rows=Math.ceil(cells.length/2)
  const atlas=canvasTex(w*2,h*rows,c=>{
    cells.forEach((key,i)=>{
      const event=i>=keys.length,club=key==='club'||event
      const [title,sub,bg,accent,d]=club?[event?key:team.nickname.toUpperCase(),event?team.nickname.toUpperCase():team.city.toUpperCase(),team.primary,'#ffc862']:partners[key]
      c.save()
      c.translate(i%2*w,Math.floor(i/2)*h)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      const gradient=c.createLinearGradient(0,0,w,h)
      gradient.addColorStop(0,bg);gradient.addColorStop(.52,'#081323');gradient.addColorStop(1,bg)
      c.fillStyle=gradient;c.fillRect(0,0,w,h)
      const badge=(x,y,size)=>{
        c.save();c.translate(x,y);c.scale(size/100,size/100)
        if(club)c.drawImage(uniformArt(team).mascot,0,0,100,100)
        else {c.fillStyle=accent;c.fill(new Path2D(d),'evenodd')}
        c.restore()
      }
      c.save();c.globalAlpha=.16;badge(715,-58,301);c.restore()
      c.save();c.transform(1,0,-.31,1,0,0)
      c.fillStyle='#040d1f69';c.fillRect(0,0,258,h)
      c.fillStyle=accent;c.fillRect(250,0,5,h);c.fillRect(263,0,2,h)
      for(let j=0;j<5;j++)c.fillRect(934+j*14,0,6,h)
      c.restore()
      c.shadowColor=accent+'66';c.shadowBlur=11
      badge(45,19,138)
      c.textAlign='center'
      c.font='italic 900 115px "Barlow Condensed",sans-serif'
      c.fillStyle='#fffaf0';c.fillText(title,552,110,548)
      c.shadowBlur=0
      c.fillStyle=accent;c.font='700 30px Barlow,sans-serif'
      c.fillText(sub.split('').join(' '),552,150,516)
      // Fine emitter grid and recessed rails, mip-filtered at a distance.
      c.fillStyle='#04091430'
      for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1)
      for(let x=0;x<w;x+=4)c.fillRect(x,0,1,h)
      c.strokeStyle='#040b12';c.lineWidth=14;c.strokeRect(0,0,w,h)
      c.lineWidth=2;c.strokeStyle=accent;c.strokeRect(8,8,w-16,h-16)
      c.restore()
    })
  })
  atlas.addEventListener('dispose',()=>{atlas.image.width=atlas.image.height=1})
  function paint({uv,slot,part},turn){
    const half=part!=null,i=event>=0&&(half||slot%2===0)?keys.length+event:(slot+turn)%keys.length
    const x=(i%2+(half?part*.5:0))*.5,y=1-(1+Math.floor(i/2))/rows
    const left=x+(!half||part===0?.002:0),right=x+(half?.25:.5)-(!half||part===1?.002:0)
    uv.setXY(0,left,y+.98/rows);uv.setXY(1,right,y+.98/rows)
    uv.setXY(2,left,y+.02/rows);uv.setXY(3,right,y+.02/rows)
    uv.needsUpdate=true
  }
  let turn=0,event=-1
  return {atlas,attach(mesh,slot,part){
    mesh.name=part==null?'Outfield LED':'Backstop LED'
    const entry={uv:mesh.geometry.attributes.uv,slot,part}
    slots.push(entry);paint(entry,turn)
  },update(game){
    if(game&&(game.replay||game.active||game.phase==='delivery'))return
    const order=game?.score?.[game.half]?.order||0
    const next=game?.inning?((game.inning-1)*2+game.half+order)%keys.length:0
    const message=game?.phase==='final'?3:game?.phase!=='result'?-1:
      game.play?.homer?0:game.msg==='Strikeout'?1:game.play?.runs?2:-1
    if(next===turn&&message===event)return
    turn=next;event=message
    for(const entry of slots)paint(entry,turn)
  }}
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
  return selections.map(key=>canvasTex(1260,300,c=>{
    c.scale(1.5,1.5)
    const [title,sub,base,color,d]=partners[key]
    const wash=c.createLinearGradient(0,0,840,0)
    wash.addColorStop(0,'#071223');wash.addColorStop(.32,base);wash.addColorStop(1,'#0e1925')
    c.fillStyle=wash;c.fillRect(0,0,840,200)
    c.save();c.globalAlpha=.14;c.translate(646,-44);c.scale(3.21,3.21)
    c.fillStyle=color;c.fill(new Path2D(d));c.restore()
    c.fillStyle=color;c.fillRect(0,0,840,6);c.fillRect(0,194,840,6)
    c.strokeStyle='#ffffff64';c.lineWidth=2;c.strokeRect(12,13,816,174)
    c.save();c.translate(240,6);c.transform(1,0,-.28,1,0,0)
    c.fillStyle=color;c.fillRect(0,0,4,188);c.fillRect(9,0,2,188);c.restore()
    c.fillStyle='#ffffff09'
    for(let i=160;i<980;i+=50)c.fill(new Path2D('M'+i+' 0h21l-95 200h-21Z'))
    c.fillStyle=color;c.fillRect(0,0,11,200)
    c.save();c.translate(38,25);c.scale(1.52,1.52);c.fill(new Path2D(d));c.restore()
    c.textAlign='center';c.font='italic 900 128px "Barlow Condensed",sans-serif'
    c.fillStyle='#fff8e8';c.fillText(title,504,115,550)
    c.font='700 38px Barlow,sans-serif';c.fillStyle=color;c.fillText(sub.split('').join(' '),503,166,530)
  }))
}

export function scoreboard(team,scale=2) {
  const texture=canvasTex(1440*scale,576*scale,()=>{})
  const c=texture.image.getContext('2d')
  c.scale(scale,scale)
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
    texture.image.width=texture.image.height=1
  })
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function text(value,x,y,size,width,color=white,italic=false){
    c.font=(italic?'italic 900 ':'700 ')+size+'px "Barlow Condensed",sans-serif'
    c.fillStyle=color;c.fillText(value,x,y,width)
  }
  function lineup(club,side,hitter){
    const x=side?1160:0
    const order=club.roster?.findIndex(p=>p.id===hitter?.id)
    c.textAlign='left'
    rect(x,130,280,446,'#091629')
    for(let i=0;i<9;i++){
      const person=club.roster?.[i]
      if(!person)continue
      const next=side===state.half&&order>=0?(9+i-order)%9:-1
      const active=next===0,deck=next===1
      const y=132+i*42
      rect(x,y,280,41,active?gold:deck?'#28445b':i%2?'#10253c':'#0b1c30')
      if(next>0&&next<=3)rect(x,y,5,41,gold)
      const [first,...rest]=person.name.split(' ')
      const last=person.lastName||rest.join(' ')
      const tint=active?'#091629':deck?gold:'#d6e7f3'
      const hits=state.stats?.get(person.id)?.h||0
      if(!active&&hits>=2)rect(x+272,y+4,6,33,gold)
      if(active){
        rect(x+6,y+5,31,31,'#101b2a')
        text(i+1,x+16,y+22,25,19,gold)
      }else text(i+1,x+13,y+22,25,22,tint)
      text((last?first[0]+'. '+last:first).toUpperCase(),x+43,y+22,30,176,active?'#091629':white)
      text(positionAt(club,i),x+228,y+22,25,46,tint)
    }
    c.textAlign='center'
    const row=state.score?.[side]
    rect(x,514,280,62,'#162d42')
    text((row?.hits??0)+' H     '+(row?.errors??0)+' E',x+140,546,39,240)
  }
  function matchup(){
    const {teams,runs,half,inning,hitter,balls,strikes,outs,pitches,line,message,on,last,pitcher}=state
    const club=teams[half],defense=teams[1-half]
    const order=club.roster?.findIndex(p=>p.id===hitter?.id)??-1
    const registered=club.roster?.[order]
    rect(0,0,1440,576,'#05101f')
    lineup(teams[0],0,hitter);lineup(teams[1],1,hitter)
    // Mirrored team blocks leave the middle third to the game situation.
    for(const i of [0,1]){
      const x=i?947:0
      const fill=c.createLinearGradient(x,0,x+493,0)
      fill.addColorStop(i,teams[i].primary);fill.addColorStop(1-i,'#0b1c30')
      rect(x,0,493,127,fill)
      rect(x,0,493,127,'#04142638')
      rect(x,120,493,7,i===half?gold:'#37516a')
      rect(x+(i?152:333),15,3,88,'#ffffff45')
      badge(teams[i],i?1374:66,60,115)
      text(teams[i].nickname.toUpperCase(),i?1194:246,59,62,228,white,true)
      text(runs[i],i?1008:432,61,115,110,i===half?gold:white)
    }
    rect(499,0,442,127,'#101f34')
    text((half?'BOT  ':'TOP  ')+inning,576,42,48,130,gold)
    text(balls+' – '+strikes,857,43,57,142)
    text('COUNT',857,95,28,126,'#d6e6ef')
    for(let i=0;i<3;i++){
      c.fillStyle=i<outs?gold:'#435971'
      c.beginPath();c.ellipse(536+i*39,93,12,12,0,0,2*Math.PI);c.fill()
      c.save();c.translate(720+(1-i)*38,i===1?33:71);c.rotate(Math.PI*.25)
      rect(-16,-16,32,32,on?.[i]?gold:'#415b73')
      c.restore()
    }
    const fill=c.createLinearGradient(285,0,1155,0)
    fill.addColorStop(0,club.primary);fill.addColorStop(.53,'#11273f');fill.addColorStop(1,'#071626')
    rect(285,132,870,378,fill)
    c.save()
    c.beginPath();c.rect(285,132,870,378);c.clip()
    c.globalAlpha=.24
    c.drawImage(uniformArt(club).state,250,105,489,489)
    c.globalAlpha=1
    c.fillStyle='#ffffff18'
    c.fill(new Path2D('M489 510L621 132H677L545 510Z M560 510L692 132H710L578 510Z'))
    if(hitter){
      c.save();c.translate(292,-15);c.scale(1.19,1.19)
      if(registered)drawHitter(c,club,registered,half===1)
      else badge(club,146,282,250)
      c.restore()
      const [first,...surname]=(registered?.name||'Player '+hitter.number).toUpperCase().split(' ')
      const pos=order>=0?positionAt(club,order):''
      c.textAlign='left'
      rect(700,148,165,47,gold)
      text('AT BAT',723,172,36,121,'#0b1c30',true)
      text(pos+'    #'+hitter.number,899,173,37,212,gold,true)
      text(first,700,235,56,431)
      text(surname.join(' '),695,315,101,438,white,true)
      rect(700,374,428,3,'#6988a3')
      text((line.h??0)+' FOR '+(line.ab??0),700,413,51,210,gold)
      text((line.hr??0)+' HR   '+(line.bb??0)+' BB',949,414,34,177)
      const season=hitter.season
      const rate=n=>n==null?'—':n.toFixed(3).replace(/^0/,'')
      let detail=season?.pa?
        (pitches%3===2?rate(season.obp)+' OBP   '+rate(season.slg)+' SLG':
          pitches%3===0&&season.homeAB&&season.roadAB?rate(season.homeHits/season.homeAB)+' HOME   '+rate(season.roadHits/season.roadAB)+' ROAD':
          rate(season.avg)+' AVG   '+season.hr+' HR   '+season.rbi+' RBI'):
        order>=0?'ON DECK    '+(club.roster[(order+1)%9]?.name||'').toUpperCase():''
      if(club.seasonMarks&&season?.pa&&pitches%2===0){
        for(const k of ['hr','h','rbi','sb']){
          const gap=club.seasonMarks[k]-season[k]-(line[k]||0)
          if(club.seasonMarks[k]&&gap>=0&&gap<=2){
            detail=gap?gap+' '+k.toUpperCase()+' TO TIE RECORD':k.toUpperCase()+' RECORD TIED'
            break
          }
        }
      }
      text(detail,700,472,36,430,'#e1f2ff')
    }else badge(club,720,320,315)
    c.restore()
    rect(285,514,870,62,'#152e46')
    const town=state.town
    if(partners[message]){
      const [title,sub,base,color,path]=partners[message]
      rect(285,514,870,62,base)
      c.save();c.translate(387,520);c.scale(.5,.5);c.fillStyle=color
      c.fill(new Path2D(path),'evenodd');c.restore()
      text(title,590,546,45,278,white,true)
      text(sub,902,546,32,294,color)
    }else if(message)text(message,720,546,45,816,gold,true)
    else if(club?.defendingChampion&&pitches%5===1){
      text(club.titleSeason+'   •   DEFENDING STATES CUP CHAMPIONS',720,546,38,790,gold,true)
    }
    else if(pitcher?.season?.outs&&pitches%5===2){
      const p=pitcher.season
      const era=p.era??27*(p.er||0)/p.outs
      text(pitcher.name.toUpperCase()+'    '+(p.w||0)+'–'+(p.l||0)+'    '+era.toFixed(2)+' ERA    '+(p.so||0)+' K',720,546,41,816)
    }else if(town?.games?.length&&pitches%5===4){
      const m=town.games[state.start%town.games.length]
      text('OUT OF TOWN     '+m.away+' '+(m.awayRuns==null?' @ ':m.awayRuns+' – '+m.homeRuns)+' '+m.home,720,546,41,816)
    }else{
      const arm=defense.roster?.find(p=>p.id===pitcher?.id)
      text(arm?'P   '+arm.name.toUpperCase():'ON THE MOUND',466,546,34,330)
      text(pitches+(pitches===1?' PITCH':' PITCHES'),748,546,38,176,'#e0f0fe')
      text(last?last.type.toUpperCase()+'   '+last.mph+' MPH':outs+(outs===1?' OUT':' OUTS'),993,546,33,271,gold)
      for(const x of [646,847])rect(x,527,2,37,'#53708e')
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
      rect(0,0,1440,576,'#163f32')
      text(team.stadium.toUpperCase(),720,63,82,1296,white)
      rect(35,114,1370,4,'#c3bd98')
      // Slide the nine number plates over one position in extra innings.
      const start=Math.max(0,(state?.inning??1)-9)
      const columns=Array.from({length:9},(_,j)=>j+1+start).concat('R','H','E')
      text('CLUB',192,159,47,275,gold)
      for(const [j,n] of columns.entries()){
        text(n,394+j*87,159,48,67,j>=9||n===state?.inning?gold:white)
      }
      for(let i=0;i<2;i++){
        const y=250+i*113,row=state?.score?.[i]
        rect(35,y-52,1370,105,'#103127')
        text(state?.teams[i].nickname.toUpperCase()??(i?team.nickname.toUpperCase():'VISITORS'),192,y,61,278)
        for(const [j,n] of columns.entries()){
          const x=394+j*87
          const value=j>=9?[state?.runs[i],row?.hits,row?.errors][j-9]:row?.byInning?.[n-1]
          rect(x-41,y-49,82,98,j===9?'#214e39':'#0e281f')
          rect(x-37,y-45,74,90,'#173d31')
          text(value??(j>=9?0:''),x,y,70,66,j===9?gold:white)
        }
      }
      rect(35,435,1370,4,'#c3bd98')
      text(state?'INNING   '+state.inning+'      BALL   '+state.balls+'      STRIKE   '+state.strikes+'      OUT   '+state.outs:'STATE   LEAGUE   BASEBALL',720,504,67,1300,gold)
    }else if(state?.festival){
      const [player,name,headline]=state.festival
      rect(0,96,1440,360,team.primary)
      for(let i=0;i<10;i++)rect(0,96+i*36,1440,16,'#08162823')
      badge(team,146,276,258);badge(team,1294,276,258)
      text(headline,720,233,224,853,white,true)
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
      // Park-tour slate. A single crest anchors the whole face of the board.
      const fan=c.createLinearGradient(0,576,1440,0)
      fan.addColorStop(0,team.primary);fan.addColorStop(.42,'#0b172a');fan.addColorStop(1,'#102b43')
      rect(0,0,1440,576,fan)
      c.save()
      c.globalAlpha=.13
      c.drawImage(uniformArt(team).state,899,-133,835,835)
      c.restore()
      for(let j=0;j<3;j++){
        c.save();c.translate(437+j*28,0);c.transform(1,0,-.31,1,0,0)
        rect(0,0,j===2?9:17,576,j===2?gold:'#ffffff40')
        c.restore()
      }
      rect(0,0,1440,9,team.secondary)
      rect(0,567,1440,9,team.secondary)
      rect(0,9,1440,74,'#050e20bc')
      text(team.stadium.toUpperCase(),720,48,62,893,white,true)
      text('SLB',111,46,48,129,gold,true)
      text('EST. '+heritage[team.id].year,1297,46,39,203,gold)
      badge(team,213,289,360)
      text(team.state.toUpperCase().split('').join(' '),918,174,65,889,gold)
      c.shadowColor='#030d1c';c.shadowOffsetY=10*scale
      text(team.nickname.toUpperCase(),916,330,203,935,white,true)
      c.shadowOffsetY=0
      rect(0,487,1440,80,'#051425e0')
      const city=team.universeCity
      const legend=heritage[team.id]
      text(city?city.year+'   /   '+city.record+'   /   #'+city.place+' IN DIVISION':
        team.affiliateLevel?team.city.toUpperCase():legend.slogan.toUpperCase(),720,528,50,670,white,true)
      for(const x of [42,1068]){
        rect(x,520,330,8,team.primary);rect(x,535,330,3,gold)
      }
    }
    texture.needsUpdate=true
  }
  function update(game,message){
    const other=game?.opts?.leagueScores
    const town=other?.length?{label:'Live · Inn '+game.inning,games:other.map(m=>{
      const total=side=>m.innings[side].slice(0,Math.max(0,game.inning-1+(!side&&game.half?1:0))).reduce((n,v)=>n+v,0)
      return {away:m.away,home:m.home,awayRuns:total(0),homeRuns:total(1)}
    })}:game?.opts?.outOfTown
    const hitter=game?.replay?null:game?.hitter
    const homeRun=game?.play?.homer||game?.play?.insideHomer
    const festival=['result','final'].includes(game?.phase)&&game.half===1&&(homeRun||game.walkoff)&&hitter?
      [game.teams[1].roster?.find(p=>p.id===hitter.id)?.name??team.nickname,
        homeRun&&game.play?.rangeFeet?Math.round(game.play.rangeFeet)+' FT   •   '+team.nickname:team.city+'  •  '+team.nickname,
        game.walkoff?homeRun?'WALK-OFF HR':'WALK-OFF':'HOME RUN']:null
    state=game&&{festival,cage:game.cage,drill:game.drill,challenge:game.challenge,teams:game.teams,runs:game.runs,inning:game.inning,half:game.half,
      town,start:3*Math.floor(((game.score?.[0]?.pitches||0)+(game.score?.[1]?.pitches||0))/2),
      hitter,stats:game.stats,line:game.stats?.get(hitter?.id)??{ab:0,h:0,hr:0,bb:0},
      pitcher:game.pitcher,on:game.on,score:game.score,
      last:game.heat?.at(-1)?.pitcherId===game.pitcher?.id?game.heat?.at(-1):null,
      pitches:game.score?.[1-game.half]?.stint??game.score?.[1-game.half]?.pitches??0,
      balls:game.balls,strikes:game.strikes,outs:game.outs,message}
    paint()
  }
  update()
  return {texture,update,ready:()=>Promise.all([...badges.values()].map(img=>img.decode())).then(paint)}
}

// One shared LED texture per side. Only refresh the graphics when the
// message changes, and scroll with UV offsets between updates.
export function ribbonFeed(team,plan){
  const colors=['#071931',team.primary,'#201945','#113e40']
  const h=heritage[team.id],city=team.universeCity
  const messages=[team.city+'  •  '+team.nickname,city?.feature||h.slogan,
    team.stadium,city?.title||team.id+'   /   EST. '+h.year]
  if(team.titleCount)messages.push(team.titleCount+' STATES CUP '+(team.titleCount===1?'TITLE':'TITLES')+'   •   LAST WON '+team.titleSeason)
  messages.push(h.tradition)
  const maps=[0,1].map(()=>canvasTex(1024,96,()=>{}))
  for(const map of maps)map.wrapS=RepeatWrapping
  let last='',previous=0,offset=0
  const update=(t,g)=>{
    // Pause the physical scroll clock too, so resuming never skips a length of ribbon.
    const delta=Math.max(0,Math.min(.15,t-previous))
    previous=t
    if(last&&(g?.phase==='meter'||g?.phase==='delivery'))return
    const homer=g?.half===1&&g.phase==='result'&&(g.play?.homer||g.play?.insideHomer)
    const rally=g?.half===1&&g.on?.[2]&&g.phase!=='change'
    const step=g?.score&&!g.warming?g.score[0].order+g.score[1].order+g.inning:Math.floor(Math.abs(t)/7)
    const rivalry=g?.rivalry&&g.teams?.[0]&&step%3===1
    const key=[homer,rally,step,g?.phase==='change',rivalry].join('/')
    offset=(offset+delta*(homer?.44:rally?.19:.046))%1
    for(const [i,map] of maps.entries()){
      map.offset.x=(i?-1:1)*offset
      if(key===last)continue
      const stripe=(team.index+i)%4
      const title=g?.phase==='change'&&g.half&&g.inning===7?tradition(team).name+'  •  '+team.nickname:homer?(i?team.nickname+'  •  HOME RUN':plan.show+'  /  '+team.id+'  •  HOME RUN'):
        rally?'MAKE SOME NOISE   •   '+team.id:g?.phase==='change'?team.city+'  •  '+team.nickname:
        rivalry?g.teams[0].id+'  •  '+(rivalryFor(team.id)?.trophy||'Rivalry night')+'  •  '+team.id:
        messages[(step+2*i)%messages.length]
      const c=map.image.getContext('2d')
      c.fillStyle=homer||rally?team.primary:colors[stripe];c.fillRect(0,0,1024,96)
      c.fillStyle='#ffd77b'
      for(let x=24;x<63;x+=19){
        c.beginPath();c.moveTo(x,13);c.lineTo(x+12,13);c.lineTo(x+28,48);c.lineTo(x+12,83);c.lineTo(x,83);c.lineTo(x+16,48);c.fill()
      }
      c.fillStyle='#ffffff';c.font='italic 900 61px "Barlow Condensed"';c.textAlign='center'
      c.fillText(title.toUpperCase(),557,69,852)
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
    if(!map){
      map=canvasTex(640,256,()=>{})
      // This feed changes twelve times a second, unlike the static board.
      map.minFilter=LinearFilter
      map.generateMipmaps=false
    }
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

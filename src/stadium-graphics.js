import {canvasTex} from './ground.js'
import {logo} from './art.js'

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
    text(team.stadium.toUpperCase(),720,48,74,830,white,true)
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
    if(away){
      const {teams,runs,half,inning,balls,strikes,outs,message}=state
      for(let i=0;i<2;i++){
        const club=teams[i]
        badge(club,i?1299:141,280,260)
        text(club.id,i?1074:366,277,138,150,white,true)
        text(runs[i],i?893:547,282,254,174)
      }
      rect(645,151,150,247,'#1d3347')
      const y=half?360:193
      c.fillStyle=gold;c.beginPath();c.moveTo(720,y+(half?20:-20))
      c.lineTo(682,y+(half?-16:16));c.lineTo(758,y+(half?-16:16));c.fill()
      text(inning,720,half?245:309,135,129,gold)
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
    state=game&&{teams:game.teams,runs:game.runs,inning:game.inning,half:game.half,
      balls:game.balls,strikes:game.strikes,outs:game.outs,message}
    paint()
  }
  update()
  return {texture,update}
}

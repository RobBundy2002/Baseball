import {drawHitter} from './stadium-graphics.js'
import {uniformArt} from './uniform-art.js'
import {kitStyle} from './kits.js'

// Use the on-field lineup at the final out. Roster order here reflects
// substitutions, including the pitcher who closed the game.
export function winnerPhoto(game){
  const runs=game.runs
  if(!runs||runs[0]===runs[1])return null
  const winner=Number(runs[1]>runs[0]),club=game.teams[winner]
  const team={...club,kit:kitStyle(club.kit,winner===1)}
  const lineup=club.roster.slice(0,10)
  const canvas=document.createElement('canvas')
  canvas.width=1200;canvas.height=660
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',team.state+' '+team.nickname+' winning lineup, '+runs[winner]+' to '+runs[1-winner])
  const c=canvas.getContext('2d'),art=uniformArt(team)
  const ink='#07182c',paper='#fffaef'
  function caption(label,x,y,size,width,color=paper,align='left'){
    c.font='italic 900 '+size+'px "Barlow Condensed", sans-serif'
    c.fillStyle=color;c.textAlign=align;c.fillText(label,x,y,width)
  }
  function compose(){
    const wash=c.createLinearGradient(0,0,0,655)
    wash.addColorStop(0,ink);wash.addColorStop(.64,team.primary);wash.addColorStop(1,ink)
    c.fillStyle=wash;c.fillRect(0,0,1200,660)
    c.save();c.globalAlpha=.24
    c.drawImage(art.state,244,-63,710,710)
    c.restore()
    // Twin banks of stadium lights and a pair of converging beams.
    for(const s of [1,-1]){
      c.save();if(s<0){c.translate(1200,0);c.scale(-1,1)}
      c.fillStyle='#ffffff10'
      c.fill(new Path2D('M4 27H175L1050 530H678Z'))
      c.fillStyle=paper;c.shadowColor='#adc5ff';c.shadowBlur=26
      for(let y=0;y<3;y++)for(let x=0;x<8;x++)c.fillRect(12+x*21,32+y*17,15,10)
      c.restore()
    }
    caption(game.opts?.championship?'LEAGUE CHAMPIONS':game.walkoff?'WALK-OFF WIN':'VICTORY',600,91,88,751,paper,'center')
    lineup.forEach((p,i)=>{
      c.save()
      const row=Math.floor(i/5)
      c.translate(148+217*(i%5)+(row?44:-44)-130,174*row-7)
      c.scale(.89,.89)
      drawHitter(c,team,p,!!winner)
      c.restore()
    })
    c.fillStyle=ink;c.fillRect(0,551,1200,109)
    c.fillStyle=team.secondary||paper;c.fillRect(0,545,1200,6)
    c.drawImage(art.mascot,24,512,135,135)
    caption(team.nickname.toUpperCase(),180,632,80,496)
    const result=game.teams.map((t,i)=>t.id+' '+runs[i]).join('   /   ')
    caption(result,1162,613,51,427,paper,'right')
    caption(game.teams[1].stadium.toUpperCase(),1162,641,25,427,'#b9d2e9','right')
  }
  compose()
  return canvas
}

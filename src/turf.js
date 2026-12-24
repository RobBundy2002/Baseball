// A cut is specified in field meters. Blend alternating passes with the
// grass before the clay and chalk are painted, so lines stay easy to read.
const patterns={
  Chevron:'AK CO ID UT MT WV WY',
  Sunburst:'AZ FL NM SD',
  Waves:'CA HI WA WI ME SC',
  Diamonds:'GA VA OH CT OR MA',
  Checkers:'IN MI NY PA IA',
  Rings:'AL OK MO VT ND',
  Stripes:'MD NE AR KY IL MS',
  Star:'TX MN NV TN KS',
  Herringbone:'NC RI DE NJ NH LA'
}
const cuts=new Map(Object.entries(patterns).flatMap(([name,list])=>list.split(' ').map(code=>[code,name])))
export const turfCut=team=>cuts.get(team.id)||'Diamonds'

export function mowOutfield(c,team){
  const style=turfCut(team),width=5.8+(team.seed%7)*.28
  const light='#b4df6880'
  function passes(rotate,spacing,alpha){
    c.save()
    c.rotate(rotate);c.globalAlpha=alpha;c.fillStyle=light
    for(let i=-16;i<=16;i++)c.fillRect((2*i-.5)*spacing,-192,spacing,384)
    c.restore()
  }
  c.save()
  c.fillStyle='#307843';c.fillRect(-128,-153,256,192)
  c.fillStyle=c.strokeStyle='#a2d85852'
  if(style==='Diamonds'||style==='Checkers'){
    const angle=style==='Diamonds'?Math.PI/4:0
    passes(angle,width,.39);passes(angle+Math.PI/2,width,.35)
  }else if(style==='Sunburst'){
    const step=Math.PI/(36+4*(team.seed%3))
    for(let i=-12;i<=12;i++){
      c.beginPath();c.moveTo(0,0)
      c.arc(0,0,162,(2*i-.5)*step-Math.PI/2,(2*i+.5)*step-Math.PI/2);c.fill()
    }
  }else if(style==='Rings'){
    for(let r=width;r<156;r+=2*width){
      c.beginPath();c.arc(0,-18.44,r,0,Math.PI*2);c.lineWidth=width;c.stroke()
    }
  }else if(style==='Waves'||style==='Chevron'||style==='Herringbone'){
    c.lineWidth=width;c.lineJoin='round'
    const period=style==='Herringbone'?24:140
    for(let i=-172;i<46;i+=width*2.25){
      c.beginPath()
      for(let x=-128;x<=128;x++){
        const offset=style==='Waves'?5*Math.sin(x*.093+i*.024):
          .62*Math.abs(x-period*2*Math.round(x/(period*2)))
        c.lineTo(x,i+offset)
      }
      c.stroke()
    }
  }else{
    passes(0,width,.53)
    if(style==='Star'){
      c.translate(0,-78)
      for(const r of [29,23]){
        c.beginPath()
        for(let j=0;j<10;j++){
          const a=j*Math.PI/5,rad=r*(j%2?.47:1)
          c.lineTo(Math.sin(a)*rad,-Math.cos(a)*rad)
        }
        c.closePath();c.strokeStyle=r===29?'#103f29a0':'#a9d867b0';c.lineWidth=3.1;c.stroke()
      }
    }
  }
  c.restore()
}

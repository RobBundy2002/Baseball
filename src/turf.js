// A cut is specified in field meters. Blend alternating passes with the
// grass before the clay and chalk are painted, so lines stay easy to read.
const patterns={
  Chevron:'ID WV', Sunburst:'AZ SD', Waves:'CA ME WI', Diamonds:'GA MA', 'Blue Ridge':'VA',
  Checkers:'MI NY PA', Rings:'AL MO', Stripes:'MD IL KY', Star:'TX TN',
  Herringbone:'NC NH', Ridgeline:'AK CO MT UT WY', Fronds:'HI FL SC',
  Facets:'NV NM', Pinwheel:'KS OK ND', Riverbend:'AR MS LA',
  Plaid:'VT CT NJ', Furrows:'IA NE IN', Compass:'RI WA DE',
  'North star':'MN', 'Tree line':'OR', 'Bull’s-eye':'OH'
}
const cuts=new Map(Object.entries(patterns).flatMap(([name,list])=>list.split(' ').map(code=>[code,name])))
export const turfCuts=Object.freeze(Object.keys(patterns))
export const turfCut=team=>turfCuts.includes(team.turfCut)?team.turfCut:cuts.get(team.id)||'Diamonds'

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
  const line=(points,weight,color='#a2d85852')=>{
    c.beginPath()
    for(const [x,z] of points)c.lineTo(x,z)
    c.strokeStyle=color;c.lineWidth=weight;c.stroke()
  }
  if(style==='Blue Ridge'){
    passes(Math.PI/4,7.3,.18)
    for(let z=-155;z<45;z+=13.8){
      c.beginPath();c.moveTo(-110,z)
      c.bezierCurveTo(-48,z+32,-28,z-19,12,z-7)
      c.bezierCurveTo(47,z+4,62,z+6,110,z-20)
      c.lineWidth=6.9;c.strokeStyle='#afd76266';c.stroke()
    }
  }else if(style==='Ridgeline'){
    c.lineJoin='round'
    for(let z=-152;z<30;z+=width*1.94){
      line([[-110,z+8],[-63,z+4],[-38,z-9],[-21,z+1],[0,z-16],
        [20,z],[35,z-6],[62,z+10],[110,z]],width*.93)
    }
  }else if(style==='Fronds'||style==='Riverbend'){
    c.lineWidth=width*.95
    for(let z=-168;z<=50;z+=width*1.95){
      if(style==='Fronds'){
        c.beginPath();c.moveTo(-105,z+14)
        c.quadraticCurveTo(-40,z-28,0,z+4);c.quadraticCurveTo(40,z-28,105,z+14);c.stroke()
      }else{
        c.beginPath();c.moveTo(-100,z)
        c.bezierCurveTo(-20,z-52,20,z+52,100,z);c.stroke()
      }
    }
    if(style==='Fronds')line([[0,-148],[0,0]],1.5,'#194d3080')
  }else if(style==='Facets'){
    passes(Math.PI/4,width,.28);passes(-Math.PI/4,width,.28)
    for(const r of [10,21,32,43,54,65,76,87,98]){
      line([[0,-76-r],[r*1.25,-76],[0,-76+r],[-r*1.25,-76],[0,-76-r]],4.6,
        r%2?'#124f3199':'#b4df6877')
    }
  }else if(style==='Pinwheel'){
    for(let i=0;i<24;i++){
      c.beginPath()
      for(let j=0;j<=60;j++){
        const r=j*2.5,a=Math.PI*i/12+r*.012
        c.lineTo(Math.sin(a)*r,-52-Math.cos(a)*r)
      }
      c.lineWidth=width*.73;c.stroke()
    }
  }else if(style==='Plaid'||style==='Furrows'){
    for(const a of style==='Plaid'?[.25,Math.PI/2+.25]:[.14]){
      passes(a,width,.42)
      c.save();c.rotate(a)
      for(let i=-14;i<=14;i++)c.fillRect((2*i+.76)*width,-192,1.42,384)
      c.restore()
    }
  }else if(style==='Compass'||style==='North star'){
    passes(0,width,.32)
    c.translate(0,-78)
    for(const r of [28,32]){
      c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.lineWidth=1.92;c.stroke()
    }
    for(let i=0;i<8;i++){
      const radius=i%2?19:34
      c.beginPath();c.moveTo(0,0);c.lineTo(-4,-7);c.lineTo(0,-radius)
      c.fillStyle='#143a26a6';c.fill()
      c.beginPath();c.moveTo(0,0);c.lineTo(4,-7);c.lineTo(0,-radius)
      c.fillStyle='#b6da6a99';c.fill()
      c.rotate(Math.PI/4)
    }
    if(style==='North star')passes(Math.PI/4,width,.23)
  }else if(style==='Tree line'){
    passes(0,width,.35)
    for(let x=-64;x<=64;x+=32){
      const z=-101+.47*Math.abs(x)
      for(let j=0;j<4;j++){
        const r=6+2.4*j,y=z+j*8
        line([[x-r,y+10],[x,y],[x+r,y+10]],4)
      }
    }
  }else if(style==='Bull’s-eye'){
    for(const x of [-47,0,47]){
      c.save();c.beginPath();c.rect(x-23.5,-150,47,180);c.clip()
      for(let r=4;r<117;r+=10){
        c.beginPath();c.arc(x,x?-65:-80,r,0,2*Math.PI);c.lineWidth=5;c.stroke()
      }
      c.restore()
    }
  }else if(style==='Diamonds'||style==='Checkers'){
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

import * as T from 'three'
import {canvasTex} from './ground.js'
import {blueprint} from './park-venue.js'

// Coordinates along a baseline are measured from the middle bay. Depth
// increases from the playing surface toward the first row of seats.
const steel='#273e4c',ink='#0e1c2a',chalk='#fff4d9',wood='#ae7045'
const gateHalf=1.12
export const moundHeight=.31
export const laneDepth=lane=>1.22+lane*1.9
export function benchSpot(section,index,standing){
  const {len,panel,side}=section
  const entrance=panel===(side?6:1)
  const fraction=entrance?[-.426,-.304,-.184,.195,.372][index]:(index-2)*.181
  return [fraction*len,.048,standing?.98:2.09]
}

// All the painted surfaces share a custom crest, and all the nets share
// a tiled alpha mask. Batching each set avoids one draw per fence panel.
function surfaces(root){
  const xyz=[],uv=[],indices=[]
  return {
    face(a,b,c,d,u=1,v=1){
      const k=xyz.length/3
      xyz.push(...a,...b,...c,...d)
      uv.push(0,0,u,0,u,v,0,v)
      indices.push(k,k+1,k+2,k,k+2,k+3)
    },
    build(name,material){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geometry.setIndex(indices)
      const mesh=new T.Mesh(geometry,material)
      mesh.name=name
      root.add(mesh)
    }
  }
}

function banner({id,primary,secondary}){
  return canvasTex(1024,256,c=>{
    c.fillStyle=ink;c.fillRect(0,0,1024,256)
    c.fillStyle=primary;c.fillRect(0,12,1024,232)
    for(const dir of [-1,1]){
      c.save();c.translate(512,128);c.scale(dir,1)
      for(let i=0;i<3;i++){
        c.fillStyle=[secondary,ink,chalk][i]
        c.fillRect(125,42-i*44,390,i===1?28:13)
      }
      for(let i=0;i<4;i++){
        const x=268+i*68
        c.fillStyle=i===0?chalk:primary
        c.beginPath();c.moveTo(x,-116);c.lineTo(x-64,0);c.lineTo(x,116)
        c.lineTo(x+24,116);c.lineTo(x-40,0);c.lineTo(x+24,-116);c.fill()
      }
      c.restore()
    }
    c.beginPath();c.moveTo(512,2);c.lineTo(718,128)
    c.lineTo(512,254);c.lineTo(306,128);c.closePath()
    c.fillStyle=ink;c.fill();c.lineWidth=9;c.strokeStyle=secondary;c.stroke()
    c.textAlign='center';c.font='italic 1000 122px sans-serif'
    c.fillStyle=primary;c.fillText(id,508,181,186)
    c.fillStyle=chalk;c.fillText(id,508,173,186)
  })
}

// A red hotline and coiled cable at each end of the bullpen call.
function hotline(block,bar,x,d){
  block('#601b1a',x,1.5,d,.36,.49,.14)
  block('#e03825',x,1.5,d-.08,.31,.43,.054)
  for(const y of [1.37,1.61])block('#1f2430',x-.07,y,d-.18,.145,.112,.15)
  block('#202633',x-.07,1.49,d-.245,.071,.24,.056)
  for(let k=0;k<6;k++)block(chalk,x+.047+(k%2)*.058,1.53-.048*Math.floor(k/2),d-.113,.031,.024,.012)
  const cord=t=>[x-.07+.18*t+.017*Math.cos(t*62),1.36-.91*t*(1-t),d-.19+.06*t]
  for(let i=0;i<18;i++)bar('#161c23',cord(i/18),cord((i+1)/18),.019)
}

export function sidelines({team,dugouts,pens,root,box,beam,cylinder}){
  const {primary,secondary}=team
  const layout=blueprint(team)
  const timber=['lodge','barn','silo'].includes(layout.style)
  const frame=timber?'#865339':layout.style==='mission'?'#ae7550':steel
  const trim=timber?'#dfbd87':secondary
  const paint=surfaces(root),nets=surfaces(root),clay=surfaces(root)
  // A continuous shell for each club, avoiding seams and duplicate end walls.
  for(const side of [0,1]){
    const bay=dugouts.find(d=>d.side===side&&d.panel===(side?5:2))
    if(!bay)continue
    const {P,rot,len}=bay
    const L=len*1.5-.045,door=(side?1:-1)*len
    const block=(c,x,y,d,w,h,z)=>box(c,...P(x,y,d),w,h,z,rot)
    const bar=(c,a,b,width)=>beam(c,P(...a),P(...b),width)
    const crest=(x,y,d,w,h)=>paint.face(P(x-w/2,y-h/2,d),P(x+w/2,y-h/2,d),
      P(x+w/2,y+h/2,d),P(x-w/2,y+h/2,d))
    block('#263440',0,.025,1.62,2*L,.04,3.23)
    block('#101824',0,1.22,3.17,2*L,2.43,.16)
    block('#3d4b4c',0,.22,3.04,2*L,.37,.11)
    block('#060f19',door,1.11,2.95,2.22,2.17,.19)
    block(primary,door,2.19,2.83,2.4,.11,.13)
    for(let j=0;j<3;j++){
      block('#394353',door,.044+.076*j,2.506+j*.163,1.98,.088+j*.152,.16)
      block('#d8bd94',door,.089+.152*j,2.426+j*.163,1.97,.022,.044)
    }
    for(const s of [-1,1]){
      block(frame,door+s*1.13,1.12,2.82,.12,2.2,.18)
      block(frame,s*L,1.19,1.98,.085,2.35,2.46)
      block(primary,s*L,1.22,.48,.13,2.34,.55)
    }
    // The overhang, dark soffit and exposed brackets frame the recessed bays.
    block(ink,0,2.41,1.45,2*L+.08,.18,3.64)
    block(primary,0,2.394,-.359,2*L+.08,.31,.112)
    block(trim,0,2.534,-.387,2*L+.08,.052,.128)
    block(chalk,0,2.258,-.417,2*L,.028,.046)
    hotline(block,bar,door+(side?-1:1)*1.63,2.98)
    const bays=layout.bays+3
    for(let i=0;i<=bays;i++){
      const x=(i/bays-.5)*(2*L-.17)
      block(frame,x,2.29,1.53,.15,.12,3.48)
      if(layout.roof==='truss'||timber){
        bar(trim,[x,1.88,3.03],[x,2.31,2.21],.095)
      }else{
        block(frame,x,2.02,2.97,.11,.53,.17)
      }
    }
    for(const i of [-1,0,1]){
      const x=i*len,w=len-.2
      if(i===0){
        paint.face(P(-w*.54,2.515,.13),P(w*.54,2.515,.13),P(w*.54,2.515,2.95),P(-w*.54,2.515,2.95))
      }else{
        for(const d of [.3,.54,2.59,2.83])block(d===.54||d===2.59?trim:primary,x,2.521,d,w-.21,.035,.144)
        const dx=i*len*.37
        for(let k=0;k<3;k++){
          const tip=x+dx-i*k*.88
          for(const s of [-1,1])bar(trim,[tip,2.525,1.56],[tip-i*.69,2.525,1.56+s*.87],.086)
        }
      }
      // Helmet pigeonholes, bat clips, overhead strip lights and slat seats.
      for(const dx of [-.33,.33])block('#fff2c4',x+w*dx,2.21,1.09,1.92,.04,.14)
      if(x!==door)crest(x,1.57,3.05,3.9,.94)
      for(const s of [-1,1]){
        const anchor=x+s*w*.306
        block('#070e14',anchor,1.53,2.934,1.94,.92,.22)
        for(let k=0;k<3;k++)block(frame,anchor,1.09+.44*k,2.89,1.96,.06,.42)
        for(let k=0;k<5;k++)block(frame,anchor+.47*(k-2),1.53,2.89,.049,.89,.41)
        for(let k=0;k<4;k++){
          const px=anchor+.47*(k-1.5),y=1.23+.44*((k+side+i+1)%2)
          cylinder(primary,...P(px,y,2.87),.31,.205)
          block(trim,px,y-.066,2.718,.26,.036,.153)
        }
      }
      // A magnetic lineup board, marker tray, and a water station sit
      // on the back wall of the two end bays, clear of the walkout.
      if(i!==0&&x!==door){
        const u=x-i*w*.177
        block(frame,u,1.54,2.996,.87,1.19,.07)
        block('#e5e8df',u,1.54,2.95,.818,1.124,.027)
        block(primary,u,2.014,2.926,.798,.14,.018)
        for(let j=0;j<9;j++){
          const y=1.895-.097*j
          block(j%3?primary:secondary,u-.29,y,2.923,.082,.061,.026)
          block(ink,u-.055,y,2.928,.22+.025*(j%4),.019,.012)
          block(steel,u+.253,y,2.928,.125,.016,.012)
        }
        block(steel,u,1.003,2.906,.84,.034,.102)
        block(ink,u+.135,1.038,2.884,.214,.033,.031)
        const station=x+i*w*.181
        block(frame,station,.408,2.76,.88,.785,.62)
        block(chalk,station,.809,2.76,.914,.064,.66)
        cylinder('#cc5426',...P(station,1.139,2.76),.54,.594)
        cylinder(chalk,...P(station,1.45,2.76),.57,.086)
        block(chalk,station,.928,2.46,.097,.069,.117)
        for(let k=0;k<4;k++)cylinder(chalk,...P(station+.325,.892+k*.026,2.58),.095,.103)
      }
      // Spare rosin, tape and folded towels share a shelf under the lockers.
      for(const s of [-1,1]){
        const u=x+s*w*.306
        block(wood,u,.91,2.92,1.94,.058,.46)
        for(let k=0;k<3;k++){
          block(k===1?trim:chalk,u-.53,.965+k*.066,2.89,.51,.062,.31)
          cylinder(k===2?trim:chalk,...P(u+.12+.214*k,1.014,2.86),.13,.15)
          cylinder(ink,...P(u+.12+.214*k,1.092,2.86),.056,.015)
        }
        block(primary,u,.35,2.92,1.74,.635,.42)
        block(steel,u,.66,2.92,1.79,.048,.44)
        for(const j of [-1,1])block(chalk,u+j*.42,.48,2.692,.233,.044,.05)
      }
      const rack=x+(i===1?-1:1)*w*.45
      for(let j=0;j<5;j++){
        const px=rack+.121*(j-2)
        cylinder(j%2?wood:chalk,...P(px,.46,2.79),.078,.81)
        cylinder(ink,...P(px,.84,2.79),.055,.2)
      }
      for(const y of [.11,.55])block(frame,rack,y,2.73,.73,.083,.14)
    }
    for(const [a,b] of [[-L,door-gateHalf],[door+gateHalf,L]]){
      const x=(a+b)/2,w=b-a,n=Math.ceil(w/2.5)
      // No field wall, rail, post or bench crosses the walkout.
      block(ink,x,.29,0,w,.62,.22)
      block(primary,x,.327,-.13,w,.534,.11)
      block(trim,x,.566,-.192,w,.038,.039)
      for(const d of [2,2.235])block(wood,x,.432,d,w-.27,.081,.21)
      block(wood,x,.751,2.39,w-.29,.34,.064)
      block(primary,x,1.155,-.044,w,.162,.236)
      // Stitched pad covers return around the sides of the walkout.
      block(trim,x,1.207,-.166,w,.012,.014)
      block(ink,x,1.093,-.166,w,.016,.015)
      for(let j=1;j<n;j++)block(ink,a+j*w/n,1.156,-.044,.031,.169,.244)
      nets.face(P(a,.591,0),P(b,.591,0),P(b,1.116,0),P(a,1.116,0),w,.53)
      for(let i=0;i<=n;i++){
        const px=a+(w-.135)*i/n+.067
        block(steel,px,.821,.012,.064,.59,.062)
        block(frame,px,.227,2.12,.081,.391,.46)
        if(i===0||i===n){
          block(primary,px,.628,-.071,.14,1.21,.24)
          block(trim,px,1.154,-.044,.124,.174,.251)
        }
      }
      for(let i=0;i<n;i+=2)crest(a+(i+.5)*w/n,.322,-.207,1.28,.317)
    }
    for(const x of [-L+.13,-len/2,len/2,L-.13]){
      block(frame,x,1.71,.122,.101,1.22,.11)
      bar(trim,[x,1.89,.122],[x,2.306,.81],.07)
    }
    const pen=pens.find(d=>d.side===side)
    if(pen)bullpen(pen,pen.len||len,team,{box,beam,cylinder,paint,nets,clay,frame})
  }
  const mask=canvasTex(64,64,c=>{
    c.strokeStyle='#242c37';c.lineWidth=1.5
    c.beginPath()
    for(let k=-64;k<=64;k+=16){
      c.moveTo(k,0);c.lineTo(k+64,64)
      c.moveTo(k,64);c.lineTo(k+64,0)
    }
    c.stroke()
  })
  mask.wrapS=mask.wrapT=T.RepeatWrapping
  nets.build('Sideline screens',new T.MeshBasicMaterial({map:mask,alphaTest:.43,side:T.DoubleSide}))
  paint.build('Sideline crests',new T.MeshBasicMaterial({map:banner(team),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  clay.build('Bullpen mounds',new T.MeshBasicMaterial({color:'#bc7850',side:T.DoubleSide}))
}

// Store the same coordinates on the tour bay for the relief staff and cameras.
export function penLayout(team,side){
  const style=((team.index??0)*3+side+(team.historic?1:0))%5
  const lanes=[laneDepth(0),laneDepth(1)]
  const bay=sign=>{
    const type=(style+(sign>0?1:0))%4
    return {depth:[3.24,2.94,3.37,3.07][type],roof:['awning','open','slats','deep'][type]}
  }
  return {lanes,active:style%2,left:bay(-1),right:bay(1)}
}
function bullpen(pen,len,team,{box,beam,cylinder,paint,nets,clay,frame}){
  const {P,rot,side}=pen,{primary,secondary}=team
  const layout=pen.layout=penLayout(team,side)
  const L=len*1.5-.1
  const block=(c,x,y,d,w,h,z)=>box(c,...P(x,y,d),w,h,z,rot)
  const bar=(c,a,b,width)=>beam(c,P(...a),P(...b),width)
  block('#427049',0,.03,2.36,2*L,.04,4.42)
  block('#30573d',0,.055,2.17,21,.018,.16)
  for(const d of layout.lanes){
    block('#945e42',0,.053,d,20.87,.022,1.21)
    block('#ae6f49',0,.063,d,20.69,.012,.97)
    // Taper the raised clay surface from the rubber into the landing strip.
    const edge=(i,flat)=>{
      const angle=i*Math.PI/9
      return P((flat?-9.15:-8.84)+(flat?.48:1.46)*Math.cos(angle),
        flat?moundHeight:.07,d+(flat?.48:.87)*Math.sin(angle))
    }
    for(let i=0;i<18;i++){
      clay.face(edge(i,false),edge(i+1,false),edge(i+1,true),edge(i,true))
    }
    cylinder('#b26f48',...P(-9.15,moundHeight-.024,d),1,.048)
    block(chalk,-9.15,moundHeight+.014,d,.15,.028,.611)
    for(const s of [-1,1])block(chalk,8.59,.076,d+s*.469,1.1,.014,.035)
    block(chalk,8.61,.077,d,.43,.016,.43)
    // Wear on the landing side, separate from the mound slope.
    for(let j=0;j<3;j++)block('#945234',-7.22+j*.17,.074,d+.13*(1-j),.29,.009,.153)
  }
  // The pitch lanes share a backstop with side returns, pad and top net.
  for(const x of [-10.65,10.65]){
    const high=x>0?3.94:2.94,low=x>0?1.04:.58
    block(primary,x,low*.5,2.16,.154,low,4.14)
    block(secondary,x,low-.074,2.16,.161,.069,4.14)
    block(steel,x,high,2.16,.083,.083,4.19)
    for(const d of [.11,2.17,4.21])block(frame,x,high/2,d,.108,high,.108)
    nets.face(P(x,low,.11),P(x,low,4.21),P(x,high,4.21),P(x,high,.11),4.1,high-low)
    if(x>0)for(const d of [.11,4.21]){
      const stop=7.3
      bar(steel,[x,high,d],[stop,2.94,d],.075)
      nets.face(P(x,2.94,d),P(stop,2.94,d),P(stop,2.94,d),P(x,high,d),Math.abs(stop-x),high-2.94)
    }
  }
  for(const d of [.11,4.21]){
    const low=d<1?1.24:.13
    block(steel,0,2.94,d,21.31,.078,.077)
    for(let i=-3;i<=3;i++)block(steel,i*2.65,1.5,d,.065,2.88,.065)
    nets.face(P(-10.65,low,d),P(10.65,low,d),P(10.65,2.94,d),P(-10.65,2.94,d),21.3,2.94-low)
  }
  // Open grass apron behind the screen leads to a hinged service gate.
  for(const s of [-1,1]){
    const a=10.69,b=L-.17,w=b-a,x=s*(a+b)/2
    const {roof,depth}=s<0?layout.left:layout.right
    const reach=roof==='deep'?2.72:1.91
    const cap=roof==='deep'?2.76:2.54
    block(roof==='open'?primary:frame,x,cap/2,4.08,w,cap,.178)
    if(roof==='open'){
      block(secondary,x,cap,4.08,w,.1,.22)
    }else{
      const front=4.18-reach
      for(const end of [-1,1]){
        const post=x+end*(w/2-.1)
        bar(steel,[post,1.74,3.94],[post,cap,front+.17],.094)
        block(frame,post,cap,4.18-reach/2,.11,.11,reach)
      }
      if(roof==='slats'){
        for(let i=0;i<9;i++)block(wood,x,cap+.07,front+reach*i/9,w,.085,.126)
      }else block(roof==='deep'?primary:ink,x,cap,4.18-reach/2,w+.1,.17,reach)
      block(secondary,x,cap,front,w+.11,.14,.074)
    }
    block(wood,x,.44,depth,w-.45,.088,.48)
    block(wood,x,.78,depth+.29,w-.45,.39,.066)
    for(const end of [-1,1])block(steel,x+end*w*.4,.24,depth,.08,.41,.49)
    paint.face(P(x-1.15,1.69,3.957),P(x+1.15,1.69,3.957),P(x+1.15,2.26,3.957),P(x-1.15,2.26,3.957))
    if(s<0)hotline(block,bar,s*(a+.34),3.89)
    cylinder('#d85530',...P(s*(b-.47),.419,2.02),.52,.698)
    cylinder(chalk,...P(s*(b-.47),.804,2.02),.56,.102)
    const gate=s*(b-.82)
    for(const dx of [-.79,.79])block(frame,gate+dx,1.41,.164,.092,2.78,.092)
    for(const y of [1.55,2.77])block(steel,gate,y,.164,1.59,.091,.091)
    bar(frame,[gate-.77,1.51,.164],[gate+.77,2.76,.164],.053)
    nets.face(P(gate-.77,1.55,.164),P(gate+.77,1.55,.164),P(gate+.77,2.77,.164),P(gate-.77,2.77,.164),1.54,1.22)
  }
}

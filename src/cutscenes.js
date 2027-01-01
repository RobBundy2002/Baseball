import * as T from 'three'
import {clearField,walkoffRush,defenseRush,defensiveMoment} from './cup-walkoff.js'
import {manager,bay,lineup} from './pregame-field.js'
import {player} from './player.js'
import {smooth} from './fielding.js'
import {moundHeight} from './pitching.js'
const v=(...args)=>new T.Vector3(...args)
export function battingCage(){
  const root=new T.Group(),net=[],rails=[]
  const section=(i,z)=>{
    const a=Math.PI*i/64
    return v(2.72*Math.cos(a),1.92+1.64*Math.sin(a),z)
  }
  for(const z of [-1.64,.66,3.85]){
    const curve=new T.CatmullRomCurve3([v(2.72,.06,z),...Array.from({length:17},(_,i)=>section(i*4,z)),v(-2.72,.06,z)])
    const frame=new T.Mesh(new T.TubeGeometry(curve,48,.056,8,false),new T.MeshStandardMaterial({color:'#174338'}))
    frame.castShadow=true;root.add(frame)
    for(const s of [-1,1]){
      const wheel=new T.Mesh(new T.CylinderGeometry(.155,.155,.106,16),new T.MeshStandardMaterial({color:'#162328'}))
      wheel.rotation.z=Math.PI/2;wheel.position.set(2.73*s,.16,z);root.add(wheel)
    }
  }
  for(let j=0;j<=46;j++){
    const z=-1.64+j*.119
    for(let i=0;i<64;i+=4)net.push(section(i,z),section(i+4,z))
    for(const s of [-1,1])net.push(v(s*2.72,.08,z),section(s===1?0:64,z))
  }
  for(let i=0;i<=64;i++){
    net.push(section(i,-1.64),section(i,3.85))
    const p=section(i,3.85)
    net.push(p,v(p.x,.08,3.85))
  }
  for(let y=.08;y<3.54;y+=.117){
    const x=y<1.92?2.72:2.72*Math.sqrt(1-((y-1.92)/1.64)**2)
    net.push(v(-x,y,3.85),v(x,y,3.85))
    if(y<1.92)for(const s of [-1,1])net.push(v(x*s,y,-1.64),v(x*s,y,3.85))
  }
  for(const s of [-1,1])for(const y of [.18,1.93])rails.push(v(2.72*s,y,-1.64),v(2.72*s,y,3.85))
  for(const points of [rails,net])root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({color:'#0c1919',transparent:true,opacity:points===net?.39:.94})))
  return root
}

function actor(view,g,person,side,role='run'){
  const key='finish|'+g.teams[side].id+'|'+side+'|'+role+'|'+person.id+'|'+person.uid
  let model=view.models.get(key)
  if(!model){
    model=player(g.teams[side],!!side,role,person,true)
    view.models.set(key,model);view.crew.add(model.root)
  }
  model.root.visible=true
  return model
}
export function bullpenScene(view,g,age,dt){
  for(const o of view.crew.children)o.visible=false
  const side=1-g.half,arm=g.pitcher
  const pen=view.park.userData.tour.pens.find(d=>d.side===side)
  const a=v(...pen.P(0,.015,-1.64)),b=v(0,moundHeight,-18.44)
  const axis=b.clone().sub(a).setY(0).normalize()
  const across=v(-axis.z,0,axis.x)
  const f=smooth(age/10.34)
  const actorModel=actor(view,g,arm,side,'relief')
  const pos=actorModel.root.position.copy(a).lerp(b,f)
  pos.y=.015+moundHeight*smooth((f-.935)/.065)
  actorModel.root.rotation.y=Math.atan2(axis.x,axis.z)*(1-smooth((age-9.13)/1.35))
  actorModel.pose(age,{live:true,speed:dt*a.distanceTo(b)*6*(age/10.34)*Math.max(0,1-age/10.34)/10.34})
  const eye=pos.clone()
  if(age<3.46)eye.addScaledVector(axis,6.75).addScaledVector(across,1.25+.37*age).y=1.21
  else if(age<7.14)eye.addScaledVector(across,7.25).addScaledVector(axis,1.4).y=2.12
  else eye.add(v(3.12,1.66,5.18))
  view.shot(eye,pos.clone().add(v(0,1.05,0)),Math.max(28,42/view.camera.aspect))
}

// Slow gestures belong to a phrase. The audio envelope only drives the mouth.
export function answerMotion(age,duration,number=0){
  const open=smooth((age-.12)/.47)*smooth((duration-age)/.56)
  const emphasis=(at,width)=>smooth(1-Math.abs(age-at)/width)
  const first=.87+.12*(number%4)
  return {
    lift:open*(.35+.65*emphasis(first,.82)+.43*emphasis(first+2.14,.85)),
    glance:open*emphasis(first+.57,.73),
    shift:open*smooth(age/1.2)
  }
}

export function onField(view,g){
  for(const o of view.crew.children)o.visible=false
  const {age:t,player:star,side,lines}=g.interview
  const host=actor(view,g,{id:'broadcast',staff:true,model:'man',number:0,skinTone:2,hairColor:1,hairStyle:'Shaved',
    facialHair:'Stubble',height:72,weight:175,eyeWear:'None',sleeves:'Short'},side,'reporter')
  const coach=g.interview.manager
  const guest=coach?manager(view,g,side):actor(view,g,star,side,'guest')
  guest.root.visible=true
  const begin=coach?lines[1][0]:lines[2][0],end=coach?g.interview.duration:lines[3][0]
  const reach=smooth((t-begin+.43)/.45)*(1-smooth((t-end+.27)/.4))
  const x=side?5:-5,z=-12
  host.root.position.set(x-.55,.015,z);host.root.rotation.y=.78
  guest.root.position.set(x+.55,.015,z);guest.root.rotation.y=-.82
  if(coach){
    const {P,rot}=bay(view,side)
    host.root.position.set(...P(-.55,.04,-2.25));host.root.rotation.y+=rot
    guest.root.position.set(...P(.55,.04,-2.25));guest.root.rotation.y+=rot
  }
  // Leave space for a breath and pass the microphone during the pause.
  const beat=lines.findLastIndex(line=>line[0]<=t)
  const phrase=t-(lines[beat]?.[0]??0)
  const remaining=(lines[beat+1]?.[0]??g.interview.duration)-t
  const envelope=smooth(phrase/.12)*smooth((remaining-.12)/.21)
  const speaking=envelope*(.48+.33*Math.sin(t*26)+.18*Math.cos(t*41))
  const listening=reach*Math.max(0,Math.sin((t-begin)*2.63))
  host.root.rotation.y+=.07*reach
  guest.root.rotation.y-=.06*(1-reach)
  host.pose(t,{emotion:.44+.12*listening,lookUp:-.17*listening,talk:speaking*(1-reach),mic:reach})
  guest.pose(t,{answer:answerMotion(t-begin,end-begin,star?.number??side),emotion:(coach?.38:.61)+.12*reach,watch:.12*Math.sin(t*1.4)*reach,talk:speaking*reach})
  let mic=view.models.get('finish|microphone')
  if(!mic){
    const root=new T.Group()
    for(const [geo,color,y] of [[new T.CylinderGeometry(.018,.013,.216,12),0x132332,.026],
      [new T.BoxGeometry(.087,.064,.087),0x168dab,.116],
      [new T.SphereGeometry(.047,16,12),0x0e1521,.184]]){
      const part=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
      part.position.y=y;root.add(part)
    }
    mic={root,hand:host.root.getObjectByName('leadHand')}
    view.models.set('finish|microphone',mic);view.crew.add(root)
  }
  mic.root.visible=true
  mic.hand.getWorldPosition(mic.root.position)
  mic.root.rotation.set(-.48+.08*(1-envelope),-.05,.39-.97*reach+.035*listening)
  mic.root.rotateOnWorldAxis(v(0,1,0),coach?bay(view,side).rot:0)
  const close=smooth((t-begin+.3)/.89)*(1-smooth((t-end+.42)/.64))
  if(coach){
    const {P}=bay(view,side)
    view.shot(v(...P(.08,1.6,-5.62+.28*close)),v(...P(.11*close,1.38,-2.25)),Math.max(26,43/view.camera.aspect))
    return
  }
  const aspect=view.camera.aspect
  view.shot(v(x+.16-.22*close,1.58,z+3.35-.28*close),
    v(x+.24*close,1.36+.085*close,z),Math.max(26,45/aspect)-2.4*close)
}

// Reuse the anthem models. The original game roster retains everyone who
// came out for a substitute, including relievers already used in the game.
export function linePartner(i,count,offset){
  const n=Math.floor(count/2),right=i>=n
  // Preserve a little variation in spacing, but pair both sides against
  // the same positions. No player can contact two partners at once.
  const stagger=b=>.085*Math.sin(b*2.4)
  let b=right?i-n:Math.round(i-2*offset)
  if(!right){
    for(const j of [b-1,b+1]){
      if(Math.abs(j+2*offset+stagger(j)-i)<Math.abs(b+2*offset+stagger(b)-i))b=j
    }
  }
  const advance=b+offset+stagger(b),a=right?Math.round(advance+offset):i
  const retreat=a-offset,delta=advance-retreat
  const valid=a>=0&&a<n&&b>=0&&b<count-n
  return {right,index:right?advance:retreat,mid:(advance+retreat)/2,partner:right?Math.max(0,a):b+n,
    delta,weight:valid?smooth((.398-Math.abs(delta))/.285):0}
}

export function winningLineScene(view,g,t){
  for(const o of view.crew.children)o.visible=false
  const side=Number(g.runs[1]>g.runs[0]),team=g.teams[side]
  const squad=g.players[side],aspect=view.camera.aspect
  const x=side?7:-7,center=v(x,.016,-22)
  const pen=view.park.userData.tour.pens.find(d=>d.side===side)
  if(t<3.6){
    const relief=t>=1.8&&pen
    const start=relief?v(...pen.P(0,.015,-1.64)):v(...view.park.userData.entries[side])
    const axis=center.clone().sub(start).setY(0).normalize(),across=v(-axis.z,0,axis.x)
    const elapsed=relief?t-1.8:t
    const group=relief?team.pen:[...team.bench,...team.roster]
    for(const [i,p] of group.entries()){
      const index=squad.findIndex(person=>person.id===p.id)
      const meters=(elapsed+.42-Math.floor(i/3)*.35+(relief?.95:0))*3.5
      if(index<0||meters<0)continue
      const model=lineup(view,g,side,index)
      model.root.visible=true
      model.root.position.copy(start).addScaledVector(axis,meters).addScaledVector(across,(i%3-1)*(1.05+meters*.04)).y=.016
      model.root.rotation.y=Math.atan2(axis.x,axis.z)
      model.pose(t+i*.19,{live:true,sprint:{meters,pace:3.5,top:6}})
    }
    const front=start.clone().addScaledVector(axis,1.1+elapsed*3.5+(relief?3.325:0))
    view.shot(front.clone().addScaledVector(axis,5).addScaledVector(across,3.8).setY(1.73),
      front.setY(1.05),Math.max(31,46/aspect))
    return
  }

  // Two files pass shoulder to shoulder. Use a shared contact point for
  // each pair so both hands rise and fall together as the line advances.
  const age=t-3.6,n=Math.floor(squad.length/2),step=1.48
  const pace=.89,travel=age*pace,offset=(travel-3.5*pace)/step
  const lane=i=>center.z+(i-(n-1)/2)*step
  for(let i=0;i<squad.length;i++){
    const {right,index,mid,delta,weight}=linePartner(i,squad.length,offset)
    const model=lineup(view,g,side,i),root=model.root
    root.visible=true
    root.position.set(x+(right?.51:-.51),.016,lane(index))
    root.rotation.y=(right?0:Math.PI)-.32-.26*weight
    const meet=v(x,1.21+.036*Math.cos(delta*11)+.04*Math.sin(mid*2),lane(mid))
    const ready=v(-.28,1.035+.03*Math.sin(t*4+i),.26)
    const greeting={hand:0,weight:1,passing:weight,target:ready.lerp(root.worldToLocal(meet),weight)}
    model.pose(t+i*.23,{live:true,emotion:.62,greeting,
      sprint:{meters:4+travel+.25*Math.sin(i*2.1),pace,top:1.2}})
  }
  if(age<2.3){
    view.shot(v(x-6+age*.74,4.3-age*.46,-12),center.clone().setY(.88),Math.max(36,55/aspect))
  }else{
    const focus=lane((n-1)/2)+.42*(age-4.6)
    view.shot(v(x-3.55,1.62,focus+2.95),v(x,1.18,focus),Math.max(32,46/aspect))
  }
}

// The same presentation on Opening Day and in the league film room.
export function honorScene(view,g,t,tribute){
  const {player:guest,ceremony:kind,guests=[],speech}=tribute
  const ring=kind==='ring'
  const model=actor(view,g,guest,1,speech?'guest':'lineup')
  model.root.position.set(0,.018,-5)
  model.root.rotation.y=.14*Math.sin(t*.8)
  const wave=smooth((t-.24)/.7)*(1-smooth((t-2.5)/.96))
  model.pose(t,speech?{answer:answerMotion(t,10,guest.number),emotion:.62,talk:.28+.24*Math.sin(t*19)}:
    {waveHello:wave,celebrate:kind==='record'?.78*wave:0,gesture:2,emotion:.75,lookUp:-.04})
  for(const [i,p] of guests.slice(0,8).entries()){
    if(p.uid===guest.uid)continue
    const other=actor(view,g,p,1,'lineup')
    const side=i%2?1:-1,k=Math.floor(i/2)
    other.root.position.set(side*(1.12+k*.89),.012,-6.65+k*.39)
    other.root.rotation.y=-side*(.48+k*.28)
    const cheer=smooth((t-.48-.13*i)/.7)
    other.pose(t+i*.37,{celebrate:!speech&&kind==='record'?cheer*.45:0,gesture:1+i%4,emotion:.68,watch:.12*Math.sin(t+i)})
  }
  if(ring||speech){
    const key='finish|'+(ring?'rings':'podium')
    let prop=view.models.get(key)
    if(!prop){
      const root=new T.Group()
      const piece=(geo,color,x,y,z,metalness=0)=>{
        const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness,roughness:metalness?.25:.57}))
        mesh.position.set(x,y,z);root.add(mesh);return mesh
      }
      piece(new T.BoxGeometry(.54,.98,.36),0x102743,0,.49,0)
      piece(new T.BoxGeometry(.59,.035,.39),0xf2b74d,0,.96,0,.46)
      piece(new T.BoxGeometry(.63,.072,.44),0x142033,0,1,0)
      if(ring){
        piece(new T.BoxGeometry(.31,.06,.25),0x571827,0,1.065,0)
        piece(new T.BoxGeometry(.3,.16,.018),0x391021,0,1.164,-.115).rotation.x=-.14
        piece(new T.BoxGeometry(.282,.022,.224),0x170c21,0,1.098,0)
        piece(new T.TorusGeometry(.034,.009,12,32),0xffd566,0,1.139,0,.54)
        const face=piece(new T.BoxGeometry(.059,.037,.038),0xe7ac40,0,1.166,0,.5)
        face.rotation.x=.32
        piece(new T.BoxGeometry(.047,.024,.006),0x164086,0,1.161,.02)
        for(const x of [-1,1])for(let i=-1;i<=1;i++){
          piece(new T.OctahedronGeometry(.0048),0xf6fbff,i*.018,1.16+x*.012,.025,.35)
        }
        piece(new T.OctahedronGeometry(.01),0xc3edff,0,1.161,.025,.28)
      }else{
        piece(new T.CylinderGeometry(.01,.012,.39,10),0x141d2c,-.18,1.22,0)
        piece(new T.SphereGeometry(.041,12,8),0x222633,-.18,1.42,0)
      }
      view.crew.add(root);prop={root};view.models.set(key,prop)
    }
    prop.root.visible=true;prop.root.position.set(ring?.53:0,.01,-4.5)
  }
  const close=smooth(t/4),reveal=ring?smooth((t-.48)/1.54):1
  const distance=ring?.39+reveal*4.45:speech?3.39:5.85-2.28*close
  const center=ring?.53*(1-reveal):0
  view.shot(v(center+(.41-.72*close)*reveal,1.31+reveal*.32,-4.46+distance),v(center,1.15+reveal*.2,-4.54-reveal*.43),Math.max(29,45/view.camera.aspect))
}
export function ceremony(view,g,age,dt){
  for(const o of view.crew.children)o.visible=false
  if(g.tribute)return honorScene(view,g,age,g.tribute)
  clearField(view,g,age,actor)
  if(g.cupWalkoff){
    const rush=walkoffRush(view,g,age,actor)
    if(!g.gameWin&&rush.age>=6.6)showCup(view,rush.center,rush.lift)
    return
  }
  const rush=defenseRush(view,g,age,actor,g.cupDefense??=defensiveMoment(g))
  if(rush.ready)showCup(view,rush.center,rush.lift)
}
function showCup(view,center,lift){
  let award=view.models.get('finish|cup')
  if(!award){
    award={root:new T.Group()}
    for(const [top,base,h,y,color] of [[.16,.19,.09,0,'#312114'],[.056,.103,.22,.15,'#ce9644'],[.222,.055,.232,.367,'#ffd863'],[.233,.222,.038,.498,'#fff5ae']]){
      const piece=new T.Mesh(new T.CylinderGeometry(top,base,h,24),new T.MeshStandardMaterial({color,roughness:.22,metalness:.44}))
      piece.position.y=y;award.root.add(piece)
    }
    view.models.set('finish|cup',award);view.crew.add(award.root)
  }
  award.root.visible=true
  award.root.position.copy(center).add(v(0,1.076+lift*.684,.34))

}

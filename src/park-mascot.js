import * as T from 'three'
import {canvasTex} from './ground.js'

const species={
  bird:'AZ CT GA ID LA MD MA MT NJ NM NY PA SC TN VA',owl:'CO NY',
  bull:'NE ND SD TX',antler:'MI OH UT WY',water:'CA DE FL HI RI WA',
  fox:'AK IL IN MN MO NC OK',bear:'OR VT WV WI',fin:'MS WA',lobster:'ME',
  rabbit:'NV',horse:'KY'
}

export function roofMascot(root,team,dugouts){
  const {P,len,rot}=dugouts.find(d=>d.side&&d.panel===5)
  const x=-.86*len,stage=new T.Group()
  stage.position.set(...P(x,2.58,1.43))
  stage.rotation.y=rot
  root.add(stage)
  const cream='#fff0d1',ink='#111d2c',jersey=team.primary,trim=team.secondary
  const is=name=>species[name].split(' ').includes(team.id)
  const plumage=is('owl')?cream:is('bird')?'#af5a32':is('lobster')?'#db402e':
    is('water')||is('fin')?'#334359':is('fox')?'#d87833':is('bear')?'#493631':'#b88254'
  // All suit pieces, including articulated limbs, share a single draw.
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshStandardMaterial({roughness:.68}),80)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  stage.add(mesh)
  const part=new T.Object3D(),pose=new T.Matrix4(),parts=[]
  function shape(parent,color,x,y,z,w,h,d,angle=0){
    part.position.set(x,y,z)
    part.rotation.set(0,0,angle)
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setColorAt(parts.length,new T.Color(color))
    parts.push([parent,part.matrix.clone()])
  }
  const suit=new T.Group(),head=new T.Group(),arms=[],legs=[]
  stage.add(suit);suit.add(head)
  head.position.set(0,1.78,0)
  shape(suit,jersey,0,1.06,0,.56,.64,.437)
  shape(suit,cream,0,.714,.002,.523,.252,.426)
  shape(suit,ink,0,.755,0,.532,.108,.429)
  shape(suit,trim,0,1.445,0,.46,.15,.397)
  shape(head,plumage,0,.179,0,.585,.594,.518)
  if(is('bird')||is('owl')){
    shape(head,'#f8ae32',0,.029,.54,.247,.117,.239)
    shape(head,'#d27d21',0,-.045,.52,.211,.104,.193)
  }else{
    shape(head,cream,0,-.019,.382,.399,.25,.292)
    shape(head,ink,0,.041,.644,.16,.082,.078)
    shape(head,ink,0,-.128,.609,.118,.058,.039)
    shape(head,'#f1736d',0,-.163,.629,.076,.035,.024)
  }
  for(const s of [-1,1]){
    shape(head,cream,s*.201,.277,.448,.177,.225,.083,-s*.16)
    shape(head,ink,s*.18,.26,.522,.077,.119,.036)
    shape(head,'#ffffff',s*.18-.023,.31,.552,.029,.031,.018)
    shape(head,ink,s*.207,.49,.437,.2,.046,.05,s*.211)
    if(is('bull')||is('antler')){
      shape(head,cream,s*.63,.41,0,.284,.109,.115,s*.31)
      shape(head,cream,s*.877,.582,0,.062,.205,.067,-s*.4)
      if(is('antler'))shape(head,cream,s*.693,.63,.03,.05,.235,.047,s*.19)
    }else if(is('lobster')){
      shape(head,plumage,s*.39,.838,0,.031,.361,.019,-s*.6)
      shape(head,ink,s*.584,1.107,0,.063,.062,.061)
    }else if(!is('bird')&&!is('water')&&!is('fin')&&!is('owl')){
      const size=is('rabbit')?.53:is('fox')||is('horse')?.29:.18
      shape(head,plumage,s*.446,.41+size*.55,0,.155,size,.103,-s*.38)
      shape(head,cream,s*.446,.41+size*.55,.067,.085,size*.73,.049,-s*.38)
    }
    if(is('fin')||is('water'))shape(head,cream,s*.461,.023,.23,.109,.09,.114)
    const arm=new T.Group(),leg=new T.Group()
    arms.push(arm);legs.push(leg);suit.add(arm);stage.add(leg)
    arm.position.set(s*.43,1.327,0)
    shape(arm,jersey,s*.167,-.138,0,.196,.285,.185,s*.63)
    shape(arm,trim,s*.262,-.265,0,.194,.063,.192,s*.63)
    shape(arm,plumage,s*.36,-.422,0,.139,.204,.14,s*.6)
    shape(arm,cream,s*.521,-.634,.029,.193,.216,.164)
    shape(arm,cream,s*.37,-.584,.11,.088,.141,.086,s*.59)
    shape(leg,cream,0,.349,0,.184,.321,.179)
    shape(leg,jersey,0,.129,.082,.237,.135,.269)
    shape(leg,ink,0,.04,.09,.24,.044,.28)
  }
  shape(head,jersey,0,.654,-.006,.427,.198,.386)
  shape(head,trim,0,.566,.274,.439,.046,.337)
  shape(head,trim,0,.848,0,.069,.046,.073)
  const logo=canvasTex(192,128,c=>{
    c.textAlign='center';c.font='italic 900 98px sans-serif'
    c.fillStyle=ink;c.fillText(team.id,94,104,176)
    c.fillStyle=cream;c.fillText(team.id,94,97,176)
  })
  const badge=new T.Mesh(new T.PlaneGeometry(.53,.35),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}))
  badge.position.set(0,1.14,.446)
  suit.add(badge)
  root.userData.stretch=t=>[new T.Vector3(...P(x+Math.sin(t*.75)*1.5,4.15,-4.18)),new T.Vector3(...P(x,4.08,1.43)),38]
  return (time,g)=>{
    const stretch=g?.inning===7&&g.half===1&&g.phase==='change'
    const intermission=g?.phase==='change'&&g.half===1
    const rally=g?.half===1&&(g?.play?.homer||g?.play?.runs||g?.walkoff)
    const solemn=['meeting','anthem'].includes(g?.pregame?.part)
    const quiet=g?.half===0&&g?.play?.homer
    const clap=!solemn&&!quiet&&!g?.warming&&!intermission&&!g?.play&&
      (g?.half===0?g.strikes===2:g?.on?.slice(1).some(Boolean))
    const dance=!solemn&&(!g||intermission||g?.warming||rally)
    const faceFans=intermission&&!stretch&&g.inning%2===1
    const call=faceFans?Math.sin(Math.PI*Math.min(1,g.age/3.4))**2:0
    const t=intermission?g.age:time,beat=t*(dance?6.25:2.3),bounce=Math.abs(Math.sin(beat))
    suit.position.y=(dance?.118:.029)*bounce
    suit.rotation.z=Math.cos(beat)*(dance?.154:.03)
    stage.rotation.y=rot+call*Math.PI*.82
    suit.rotation.y=Math.sin(beat*.5)*.32
    suit.position.x=dance?.17*Math.sin(beat*.5):0
    head.rotation.y=Math.sin(beat*.5)*.33
    head.rotation.x=.114*Math.cos(beat*2)
    if(solemn||quiet){
      suit.position.set(0,0,0);suit.rotation.set(0,0,0)
      head.rotation.set(quiet?.45:-.155,0,0)
      const flag=root.userData.colors?.position
      if(solemn&&flag)stage.rotation.y=Math.atan2(flag.x-stage.position.x,flag.z-stage.position.z)
    }else if(clap){
      suit.position.y=.083*Math.abs(Math.cos(t*7.3))
      head.rotation.x=.14*Math.sin(t*14.6)
      suit.rotation.y=.56*Math.sin(t*2.2)
    }
    for(let i=0;i<2;i++){
      const s=i*2-1
      arms[i].rotation.z=s*(dance?1.78+.74*Math.cos(beat*(rally?1.4:1)+s*(stretch?1.2:call)):i?.23:1.52+.47*Math.sin(beat))
      arms[i].rotation.x=-.31
      arms[i].rotation.y=0
      if(solemn||quiet)arms[i].rotation.set(0,0,-s*.49)
      else if(clap)arms[i].rotation.set(-.19,-s*1.43,-s*(.84+.343*Math.cos(t*14.6)))
      else if(rally)arms[i].rotation.set(-.25,0,s*(2.14+.3*Math.sin(t*10)))
      const step=dance?Math.max(0,s*Math.sin(beat)):0
      legs[i].position.set(s*(.23+.135*step),step*.302,.214*step)
      legs[i].rotation.x=step*.24
    }
    // Local part poses are baked together; stage supplies the world transform.
    suit.updateMatrix();head.updateMatrix()
    head.matrixWorld.multiplyMatrices(suit.matrix,head.matrix)
    suit.matrixWorld.copy(suit.matrix)
    for(const arm of arms){arm.updateMatrix();arm.matrixWorld.multiplyMatrices(suit.matrix,arm.matrix)}
    for(const leg of legs){leg.updateMatrix();leg.matrixWorld.copy(leg.matrix)}
    mesh.count=parts.length
    for(let i=0;i<parts.length;i++){
      const [parent,local]=parts[i]
      mesh.setMatrixAt(i,pose.multiplyMatrices(parent.matrixWorld,local))
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

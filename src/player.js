import * as T from 'three'
import { canvasTex } from './ground.js'
const V=T.Vector3
const up=new V(0,1,0)
const unit=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.min(1,Math.max(x,0))
const curve=t=>t*t*(3-2*t)
const pt=(x,y,z)=>new V(x,y,z)
const PI=Math.PI
// Local +Z is the athlete's forward direction. Limb endpoints drive the two joint chains.
export function player(team,home,role,person,detail=true){
  const root=new T.Group()
  const body=new T.Group()
  root.add(body)
  const cache=new Map(),geos=new Map()
  const mat=(color)=>{
    if(!cache.has(color)) cache.set(color,new T.MeshStandardMaterial({color,roughness:.76}))
    return cache.get(color)
  }
  function mesh(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,typeof color==='string'?mat(color):color)
    parent.add(m);m.castShadow=detail;m.position.set(x,y,z)
    return m
  }
  function ball(parent,c,x,y,z,w,h,d){
    if(!geos.has('sphere'))geos.set('sphere',new T.SphereGeometry(1,detail?18:9,detail?13:7))
    const m=mesh(parent,geos.get('sphere'),c,x,y,z);m.scale.set(w,h,d)
    return m
  }
  function tube(parent,c,x,y,z,a,b,h){
    return mesh(parent,new T.CylinderGeometry(a,b,h,detail?16:9),c,x,y,z)
  }
  const skin=['#b27048','#e1a37c','#88462e','#793c2d','#c18153','#553325'][person.number%6]
  const jersey=home?'#f3f2e8':'#193047', trim=team.primary,pants=home?'#f7f6ef':'#b8c4cd',ink='#0c1827'
  const hit=role==='bat',pitch=role==='pitch',catcher=role==='catch'
  const trunk=new T.Group()
  body.add(trunk)
  const shirt=tube(trunk,jersey,0,.231,0,.237,.17,.47);shirt.scale.z=.68
  ball(trunk,jersey,0,.431,0,.239,.091,.154)
  ball(trunk,pants,0,-.027,0,.184,.14,.143)
  tube(trunk,ink,0,.02,0,.18,.181,.058).scale.z=.8
  tube(trunk,skin,0,.529,0,.088,.095,.138)
  tube(trunk,trim,0,.504,0,.11,.114,.028)
  const head=new T.Group()
  trunk.add(head);head.position.set(0,.68,0)
  ball(head,ink,0,.038,-.031,.125,.15,.121)
  ball(head,skin,0,-.009,.016,.119,.157,.126)
  ball(head,skin,0,-.088,.042,.098,.084,.094)
  ball(head,skin,0,-.031,.133,.023,.034,.028)
  for(const s of [-1,1]){
    ball(head,skin,s*.118,-.024,.004,.02,.039,.027)
    if(detail){
      ball(head,ink,s*.051,.003,.132,.014,.008,.007)
      ball(head,ink,s*.051,.026,.13,.034,.007,.008).rotation.z=.12*s
    }
  }
  if(detail)ball(head,'#66322b',0,-.087,.136,.032,.004,.006)
  const cap=ball(head,home?ink:trim,0,.09,0,.143,hit?.135:.108,.153)
  cap.material.roughness=.49
  ball(head,trim,0,.052,.14,.144,.016,.114)
  ball(head,trim,0,hit?.225:.199,0,.015,.01,.015)
  if(hit)ball(head,ink,.125,.005,0,.03,.089,.068)
  if(detail){
    const lettering=(text,col,w,h,target,x,y,z,back=false)=>{
      const tex=canvasTex(384,240,c=>{
        c.fillStyle=col;c.font='italic 900 224px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText(text,192,200,358)
      })
      const plane=mesh(target,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),x,y,z)
      plane.rotation.y=back?PI:0
      plane.rotation.x=back?.09:-.09
      plane.castShadow=false
    }
    lettering(team.id,home?trim:ink,.106,.066,head,0,.11,.151)
    lettering(String(person.number),home?ink:trim,.307,.226,trunk,0,.25,-.151,true)
    lettering(team.id,home?ink:trim,.26,.157,trunk,0,.325,.157)
    for(let i=0;i<4;i++)ball(trunk,trim,0,.11+i*.051,.128+i*.006,.008,.008,.009)
  }
  if(catcher){
    ball(trunk,ink,0,.31,.134,.242,.24,.046)
    for(let j=0;j<4;j++)ball(head,ink,0,.047-j*.049,.134,.143,.009,.039)
    for(let s of [-1,1])ball(head,ink,s*.084,-.02,.149,.01,.108,.014)
  }
  function segment(c,r1,r2){
    const m=tube(body,c,0,0,0,r2,r1,1)
    return (a,b)=>{
      const d=b.clone().sub(a)
      m.position.copy(a).lerp(b,.5);m.scale.y=d.length()+.012
      m.quaternion.setFromUnitVectors(up,d.normalize())
    }
  }
  const limbs=[-1,1].map(s=>{
    const quad=segment(pants,.098,.079),shin=segment(pants,.076,.053),sock=segment(ink,.055,.043)
    const sleeve=segment(jersey,.089,.066),arm=segment(ink,.068,.052),wrist=segment(skin,.054,.034)
    const cuff=segment(trim,.075,.069)
    const knee=ball(body,pants,0,0,0,.076,.083,.075)
    const shoe=ball(body,ink,0,0,0,.074,.065,.146)
    const sole=ball(body,trim,0,0,0,.074,.023,.15)
    const hand=ball(body,hit?'#ffffed':skin,0,0,0,.05,.058,.056)
    const shoulder=ball(body,jersey,0,0,0,.088,.096,.091)
    return (foot,knuckle,action)=>{
      const hip=pt(.107*s,trunk.position.y-.05,trunk.position.z)
      const k=hip.clone().lerp(foot,.51)
      k.z+=.057+Math.sqrt(Math.max(0,.194-hip.distanceToSquared(foot)/4))*.76
      k.x+=s*(catcher?.18:.034)
      knee.position.copy(k);quad(hip,k);shin(k,foot.clone().lerp(k,.28));sock(foot,foot.clone().lerp(k,.32))
      shoe.position.copy(foot);shoe.position.z+=.046
      sole.position.copy(shoe);sole.position.y-=.042
      const top=pt(s*.222,.402,0).applyQuaternion(trunk.quaternion).add(trunk.position)
      shoulder.position.copy(top)
      const elbow=top.clone().lerp(knuckle,.52)
      elbow.x+=s*(.085+.094*action)
      elbow.y-=.147*(pitch?1-action*.82:1)
      elbow.z-=.098+action*.11
      const mid=top.clone().lerp(elbow,.68)
      sleeve(top,mid);arm(mid,elbow);cuff(mid,mid.clone().lerp(top,.137));wrist(elbow,knuckle)
      hand.position.copy(knuckle)
    }
  })
  const glove=new T.Group();body.add(glove)
  if(!hit&&role!=='run'){
    ball(glove,'#592916',0,0,0,.142,.154,.087)
    for(let j=0;j<4;j++)ball(glove,'#914325',-.086+j*.061,.069,.007,.04,.112,.074).rotation.z=(1.5-j)*.09
    ball(glove,'#bc7440',.008,.025,.072,.103,.105,.02)
  }
  const bat=new T.Group();body.add(bat)
  if(hit){
    tube(bat,'#d6a263',0,.41,0,.036,.014,.85)
    tube(bat,ink,0,.09,0,.017,.016,.218)
    tube(bat,'#e8c792',0,0,0,.027,.027,.023)
    tube(bat,'#aa713a',0,.65,0,.033,.033,.02)
    ball(bat,'#dbaf74',0,.835,0,.036,.013,.036)
  }
  const shadow=mesh(root,new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x130f13,transparent:true,opacity:.28,depthWrite:false}),0,.024,0)
  shadow.rotation.x=-PI/2;shadow.scale.set(.39,.25,1);shadow.castShadow=false
  let stride=0
  function pose(t,{wind=0,swing=-1,aim=[0,0],speed=0,reach=0,throwing=0,live=false}={}){
    stride+=speed
    const jog=Math.min(1,speed*9)
    const wave=Math.sin(stride*2.23),walk=wave*jog
    const throwPhase=Math.sin(PI*wind)
    const lift=Math.sin(clamp(wind*1.7)*PI)
    const stridePitch=curve(clamp((wind-.45)*2.3))
    const swingT=curve(clamp(swing))
    const crouch=catcher&&!live?.41:hit?.083:reach*.25
    trunk.position.set(0,1.005-crouch+Math.sin(t*3)*.009+Math.abs(walk)*.04,pitch?stridePitch*.24:0)
    trunk.rotation.set(.07+(hit?.095:0)+reach*.62+jog*.19+(pitch?.37*stridePitch:0),hit?-.64+1.548*swingT:pitch?throwPhase*.85-stridePitch*.46:0,hit?-.06:0)
    head.rotation.y=hit?1.12-trunk.rotation.y*.79:-trunk.rotation.y
    head.rotation.x=-trunk.rotation.x*.7
    const grip=pt(-.135+.26*swingT,1.374-.46*Math.sin(swingT*PI)+.026*Math.cos(3*t),.302+.235*Math.sin(swingT*PI))
    const contact=Math.sin(swingT*PI)
    grip.y+=(.12+aim[1]*.3)*contact
    grip.z+=aim[0]*.105*contact
    const alpha=-1.55+swingT*3.57,raise=1.09-(1.26-aim[1]*.26)*contact
    const dir=pt(Math.sin(alpha)*Math.cos(raise),Math.sin(raise),Math.cos(alpha)*Math.cos(raise))
    bat.position.copy(grip);bat.quaternion.setFromUnitVectors(up,dir)
    for(let i=0;i<2;i++){
      const s=i?1:-1
      const foot=pt((hit?.36:catcher?.3:.168)*s,.071+Math.max(0,s*walk)*.32,-s*walk*.395)
      let fist=pt(s*.28,1.012-s*walk*.126,.192+s*walk*.43)
      if(hit){
        fist=grip.clone().addScaledVector(dir,i?.057:.16);foot.z+=s*.04
      }else if(pitch&&!live){
        if(i){foot.y+=lift*.44;foot.z+=stridePitch*.68}
        const release=curve(clamp((wind-.65)*3.1))
        fist=i?pt(.075+.3*throwPhase,1.34-.47*stridePitch,.35+.4*throwPhase):
         pt(-.082-.54*throwPhase,1.34+.54*Math.sin(wind*PI*.76),.29-.69*throwPhase+release*.56)
      }else if(catcher&&!live)fist=pt(s*.105,.77,.43)
      else if(reach>0)fist=pt(.14*s,.96-reach*.67,.61)
      if(throwing>0&&!i)fist=pt(-.45,1.1+throwing*.72,.3)
      if(i)glove.position.copy(fist)
      limbs[i](foot,fist,pitch?throwPhase:throwing)
    }
  }
  return {root,pose}
}

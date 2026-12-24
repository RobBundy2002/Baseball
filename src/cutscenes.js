import * as T from 'three'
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
  const key='finish|'+role+'|'+person.id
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

export function ceremony(view,g,age,dt){
  for(const o of view.crew.children)o.visible=false
  const side=Number(g.runs[1]>g.runs[0]),club=g.teams[side]
  const center=v(0,moundHeight,-18.44),dugout=v(...view.park.userData.entries[side])
  for(const [i,person] of club.roster.entries()){
    const model=actor(view,g,person,side)
    const turn=i?i*2.4:0
    const radius=1+(i%3)*.51
    const goal=center.clone().add(v(radius*Math.sin(turn),-.15,-radius*Math.cos(turn)))
    if(!i)goal.copy(center)
    const clock=Math.max(0,(age-.093*i)/3.76)
    const f=smooth(clock)
    const pos=model.root.position.copy(dugout).add(v(i*.69-3,0,-i*.41)).lerp(goal,f)
    const facing=Math.atan2(goal.x-pos.x,goal.z-pos.z)
    const cheer=smooth((clock-.78)/.23)
    model.root.rotation.y=facing*(1-cheer)+.7*Math.sin(-turn)*cheer
    const slide=i>0&&i%3===0?cheer*(1-smooth((age-4.86)/.82)):0
    model.pose(age,{cup:!i&&age>3.64?smooth((age-4.3)/1.15):null,speed:dt*6*clock*Math.max(0,1-clock)*6,slide,gesture:i%4,celebrate:cheer*(1-slide)})
  }
  let award=view.models.get('finish|cup')
  if(!award){
    award={root:new T.Group()}
    for(const [top,base,h,y,color] of [[.16,.19,.09,0,'#312114'],[.056,.103,.22,.15,'#ce9644'],[.222,.055,.232,.367,'#ffd863'],[.233,.222,.038,.498,'#fff5ae']]){
      const piece=new T.Mesh(new T.CylinderGeometry(top,base,h,24),new T.MeshStandardMaterial({color,roughness:.22,metalness:.44}))
      piece.position.y=y;award.root.add(piece)
    }
    view.models.set('finish|cup',award);view.crew.add(award.root)
  }
  const lift=smooth((age-4.3)/1.15)
  award.root.visible=age>3.64
  award.root.position.copy(center).add(v(0,1.076+lift*.684,.34))
  view.shot(v(5.5*Math.cos(age*.52),3.94-lift*2.12,-7-4*lift),center.clone().add(v(0,1.26,.1)),Math.max(38,51/view.camera.aspect))
}

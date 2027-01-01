import {player} from './player.js'
import * as T from 'three'
import {rank,rating} from './universe-engine.js'
import {division,groups,affiliate} from './universe-data.js'
import {teams} from './data/teams.js'

export function civicData(s,i,level=0){
  const club=affiliate(i,level),table=s.table[level][i]
  if(level){
    const star=s.clubs[i][level].slice().sort((a,b)=>rating(s.farm[b]||{})-rating(s.farm[a]||{}))[0]
    const record=table.w+'–'+table.l
    return {affiliate:level,title:club.city.toUpperCase()+'   •   '+club.nickname.toUpperCase(),feature:record+'   /   '+s.people[star].name.toUpperCase(),
      star,record,champs:[],place:rank(s,groups[division(i)],level).indexOf(i)+1,year:s.year,
      season:s.day<34?'Spring':s.day<85?'Summer':'Autumn',farm:teams[i].nickname,parade:false}
  }
  const ids=s.clubs[i][0]
  const best=ids.slice().sort((a,b)=>rating(s.lines[b]||{})-rating(s.lines[a]||{}))[0]
  const star=s.people[best],line=s.lines[best]
  const champs=s.history.filter(h=>h.winner===i).map(h=>h.year)
  const parade=s.winner===i
  const lit=parade||s.day>100&&s.boxes.at(-1)?.some(g=>(g.runs[0]>g.runs[1]?g.a:g.b)===i)
  if(parade)champs.push(s.year)
  const retired=s.hall.map(id=>s.people[id]).filter(p=>p.club===i)
  const record=table.w+'–'+table.l
  const title=parade?s.year+' STATES CUP CHAMPIONS':club.nickname.toUpperCase()+'   •   '+record
  const feature=line?star.lastName.toUpperCase()+'   /   '+(line.outs?line.so+' K':line.h+' H  '+(line.hr||0)+' HR'):club.city.toUpperCase()+'   •   OPENING DAY'
  return {seasonNumber:s.history.length+1,riders:parade?ids.slice(0,6).map(id=>s.people[id]):[],title,feature,record,parade,lit,champs,retired,year:s.year,season:s.day<34?'Spring':s.day<85?'Summer':'Autumn',
    place:rank(s,groups[division(i)]).indexOf(i)+1,star:best,
    farm:affiliate(i,1).city+'  •  '+affiliate(i,2).city}
}

// The parade follows the downtown street. Every sign comes from a particular
// save, and leaves with the scene. Exhibition games use the normal streets.
export function dressCity(team,{scene,avenue,box,panel}){
  const c=team.universeCity
  if(!c)return
  const ink='#0a192b',gold='#ffd475',ivory='#fff6da'
  const y=6.3,z=-1,w=Math.min(avenue*.93,12)
  for(const side of [-1,1]){
    box(ink,side*w/2,y/2,z,.15,y+.85,.15)
    box(team.primary,side*w/2,y,z,.63,2.22,.23)
    box(ink,side*(avenue-1.6),1.88,1.88,.13,3.76,.13)
    box(gold,side*(avenue-1.6),.23,1.88,.4,.46,.4)
    panel(side*(avenue-1.6),3.4,2,2.7,1.15,(c.champs.length?'CUP '+c.champs.at(-1):team.id+'  '+c.record),ink,gold,-side*.43)
  }
  box(ink,0,y,z,w,1.86,.23)
  panel(0,y+.28,z+.13,w-.34,1.16,c.title,ink,c.parade?gold:ivory)
  panel(0,y-.64,z+.15,w-.34,.66,c.feature,team.primary,ivory)
  // A permanent walk of champions beside the avenue survives the parade.
  for(const [k,year] of c.champs.slice(-8).reverse().entries()){
    const side=k%2?1:-1,x=(avenue-1.6)*side,d=11+Math.floor(k/2)*7
    box(ink,x,2.4,d,.12,4.8,.12)
    box(gold,x,4.86,d,.24,.17,.24)
    box(team.primary,x,3.48,d,.15,2.36,1.52)
    panel(x-side*.09,3.9,d,1.43,.72,'CUP',ink,gold,-side*Math.PI/2)
    panel(x-side*.09,3.12,d,1.43,.72,String(year),team.primary,ivory,-side*Math.PI/2)
  }
  if(!c.parade)return
  const float=new T.Group()
  float.name='States Cup victory parade'
  scene.add(float)
  const colors=[gold,team.primary,ivory,ink]
  const mats=colors.map(color=>new T.MeshStandardMaterial({color,roughness:.45,metalness:color===gold?.49:.08}))
  const part=(geometry,m,x,h,d)=>{
    const mesh=new T.Mesh(geometry,mats[m]);mesh.position.set(x,h,d);float.add(mesh);return mesh
  }
  const block=(m,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),m,x,y,z)
  const wheels=[],players=[]
  block(3,0,.7,0,2.94,.69,7.95)
  block(1,0,1.14,0,3.08,.89,8)
  block(3,0,1.995,0,2.98,.99,7.94)
  block(2,0,2.56,0,3.14,.16,8.04)
  block(1,0,2.67,0,3.15,.13,8.07)
  block(2,0,.59,4.03,3.08,.15,.14)
  block(3,0,.97,4.04,1.08,.47,.1)
  for(let j=0;j<5;j++)block(2,0,.79+.084*j,4.12,.94,.023,.03)
  for(const s of [-1,1]){
    for(const d of [-2.65,2.62]){
      const axle=new T.Group()
      axle.position.set(s*1.53,.54,d);float.add(axle)
      for(const [r,m,x] of [[.51,3,0],[.327,2,.052],[.198,0,.083]]){
        const wheel=new T.Mesh(new T.CylinderGeometry(r,r,.28,30),mats[m])
        wheel.rotation.z=Math.PI/2;wheel.position.x=s*x;axle.add(wheel)
      }
      wheels.push(axle)
    }
    block(2,1.13*s,1,4.043,.49,.24,.095)
    block(0,1.126*s,1.24,4.03,.49,.074,.088)
    for(let n=0;n<=6;n++){
      const z=-3.93+n*1.31
      block(1,s*1.493,2,z,.08,1.05,.099)
      block(2,s*1.49,3.16,z,.057,.96,.059)
    }
    block(0,1.5*s,3.63,0,.088,.081,8)
    block(2,1.5*s,3.19,0,.055,.055,8)
    block(1,1.5*s,2.9,0,.07,.34,8)
  }
  block(1,0,1.99,3.99,.091,.94,.069)
  const label=document.createElement('canvas')
  label.width=1024;label.height=164
  const ctx=label.getContext('2d')
  ctx.fillStyle=ink;ctx.fillRect(0,0,1024,164);ctx.fillStyle=gold
  ctx.font='900 108px Barlow, sans-serif';ctx.textAlign='center'
  ctx.fillText(team.id+'  •  '+c.year+' CHAMPIONS',512,118,943)
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace
  const banner=new T.Mesh(new T.PlaneGeometry(3.08,.51),new T.MeshBasicMaterial({map}))
  banner.position.set(0,2.76,4.06);float.add(banner)
  // Trophy plinth sits flush with the raised upper deck.
  block(3,0,3.05,3.1,.82,.65,.82)
  block(0,0,3.41,3.1,.98,.099,.97)
  part(new T.CylinderGeometry(.46,.19,.68,32),0,0,4.13,3.1)
  part(new T.CylinderGeometry(.12,.14,.42,24),0,0,3.65,3.1)
  for(const s of [-1,1])part(new T.TorusGeometry(.239,.05,8,22),0,.425*s,4.16,3.1)
  for(const [j,person] of c.riders.entries()){
    const actor=player(team,true,'lineup',person,true)
    actor.root.position.set(j%2?.96:-.96,2.735,2.38-Math.floor(j/2)*2.61)
    actor.root.rotation.y=(j%2?1:-1)*(.49+.29*Math.floor(j/2))
    float.add(actor.root);players.push(actor)
  }
  const shade=new T.Mesh(new T.PlaneGeometry(3.48,8.42),new T.MeshBasicMaterial({color:'#060814',transparent:true,opacity:.44,depthWrite:false}))
  shade.rotation.x=-Math.PI/2;shade.position.y=.049;float.add(shade)
  const confetti=new T.InstancedMesh(new T.PlaneGeometry(.07,.16),new T.MeshBasicMaterial({side:T.DoubleSide}),320)
  scene.add(confetti)
  const obj=new T.Object3D()
  for(let i=0;i<320;i++)confetti.setColorAt(i,new T.Color(colors[i%3]))
  confetti.frustumCulled=false
  return t=>{
    float.position.z=-14+1.42*t
    for(const wheel of wheels)wheel.rotation.x=t*1.42/.51
    for(const [i,p] of players.entries())p.pose(t+i,{waveHello:.6+.39*Math.cos(t*1.4+i*3.84),emotion:.81})
    for(let i=0;i<320;i++){
      obj.position.set(5.2*Math.sin(i*53)+Math.cos(t*3+i),9-(i*3.71+t*1.92)%9,float.position.z+Math.cos(i*6.81)*7)
      obj.rotation.set(t+i,i-t*4,t*2);obj.updateMatrix();confetti.setMatrixAt(i,obj.matrix)
    }
    confetti.instanceMatrix.needsUpdate=true
  }
}

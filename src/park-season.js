import * as T from 'three'
import {canopyTravel} from './park-canopy.js'
import {canvasTex} from './ground.js'
import {heritage} from './data/heritage.js'

export function project(year){
  return year<2?0:year<3?1:year<4?2:3
}
export const upgrades=['Original bowl','Upper deck construction','Club suites','Ring of honor']
export function roofDemand(team,cloud){
  return canopyTravel(team)?T.MathUtils.smoothstep(cloud,.34,.66):0
}
// Build only for parks with a roof. Each half stacks above the outside track.
export function weatherRoof(root,team){
  if(!canopyTravel(team))return ()=>0
  const leaves=[]
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const leaf=new T.Group()
    leaf.position.set(side*(121+j*.15),58-j*1.35,-51)
    const panel=new T.Mesh(new T.BoxGeometry(28.4,.36,204),new T.MeshLambertMaterial({color:j%2?'#cbd9df':'#e0e5e8'}))
    leaf.add(panel)
    const truss=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:'#395363'}),18)
    for(let k=0;k<18;k++){
      const m=k<16?new T.Matrix4().makeScale(28,.45,.3).setPosition(0,-.37,k*13-98):
        new T.Matrix4().makeScale(.38,.95,204).setPosition(k===16?-13.8:13.8,-.44,0)
      truss.setMatrixAt(k,m)
    }
    leaf.add(truss);root.add(leaf);leaves.push({leaf,side,j})
  }
  let fraction=0
  return (cloud,dt,preview)=>{
    const target=preview?.weather==='storm'?1:roofDemand(team,cloud)
    fraction+=T.MathUtils.clamp(target-fraction,-dt/6,dt/6)
    for(const {leaf,side,j} of leaves){
      leaf.visible=fraction>.001&&!preview?.walk
      leaf.position.x=side*(126-(28+28*j)*fraction)
    }
    return fraction
  }
}

// Behind home, above the press level. Build in phases without changing
// dimensions used by games and replays from earlier seasons.
export function improvements(root,team){
  let prior=0
  const stages=[]
  return year=>{
    const era=Math.min(3,Math.max(0,Math.floor((year-1)/10)))
    const stage=team.historic?0:project(year)+era
    if(prior===stage)return
    if(stages[prior])stages[prior].visible=false
    prior=stage
    if(!stage)return
    if(stages[stage]){stages[stage].visible=true;return}
    const group=stages[stage]=new T.Group()
    root.add(group)
    group.name=upgrades[Math.min(3,stage)]+(era?' · Renovation '+era:'')
    const parts=[],o=new T.Object3D()
    const box=(color,x,y,z,w,h,d)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix()
      parts.push([o.matrix.clone(),new T.Color(color)])
    }
    for(let i=-6;i<=6;i++){
      const x=i*4
      box('#303f51',x,15,43,.27,30,.4)
      box('#d0d6d8',x,30,42,4,.56,6)
      box(stage===1?'#eea545':team.primary,x,32,41,.19,4,.19)
      if(stage===1){
        for(let j=0;j<4;j++)box('#ffce5e',x,30.3+j,40.85,4,.082,.1)
      }else{
        box(i%3?'#3a637d':'#b9814e',x,32,41.2,3.83,3.22,.22)
        box(team.primary,x,30.74,40.85,4,.68,.34)
        box('#ffdda2',x,33.39,40.95,3.89,.12,.14)
        box(team.secondary,x,34,42,4,.38,7.1)
      }
    }
    if(stage>=3){
      if(era){
        // Each renovation stays inside the existing press-box footprint.
        const gold='#d6ac67'
        for(const sign of [-1,1]){
          for(let i=0;i<5;i++){
            const x=sign*(16.5+2*i)
            box(team.primary,x,35.62,41.35,1.93,2.83,.48)
            box(i%2?team.secondary:gold,x,35.64,41.04,1.43,2.2,.18)
            if(era>1)box('#f6dba3',x,36.9,40.9,1.83,.12,.12)
          }
        }
        for(let i=-6;i<=6;i++){
          box(team.primary,i*4,37.2,42,4,.39,4.5)
          if(era>1)box(gold,i*4,37.1,39.65,4,.13,.21)
          if(era>2){
            box('#e0edf8',i*4,37.54,41.9,.16,.4,6.6)
            box('#2e4b63',i*4,37.53,42,3.82,.15,5.16)
          }
        }
      }
      const h=heritage[team.id]
      const map=canvasTex(1536,144,(c,w,hgt)=>{
        c.fillStyle=team.primary;c.fillRect(0,0,w,hgt)
        c.fillStyle='#fff8d9';c.textAlign='center';c.font='italic 900 86px Barlow Condensed'
        c.fillText(('Ring of honor   •   '+h.legend+'   /   #'+h.number+'   •   '+h.year).toUpperCase(),w/2,105,w-42)
      })
      const sign=new T.Mesh(new T.PlaneGeometry(31,2.9),new T.MeshBasicMaterial({map}))
      sign.position.set(0,35.5,41);sign.rotation.y=Math.PI;group.add(sign)
    }
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length)
    parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    group.add(mesh)
  }
}

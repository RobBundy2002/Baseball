import * as T from 'three'
import {trimBatch} from './athlete-gear.js'

// Padded shells with flattened faces and rounded rolled edges. Bend around
// the rib cage or shin in local space before batching each rigid assembly.
function pad(batch,color,x,y,z,w,h,d,curve,detail,tilt=0){
  const g=new T.SphereGeometry(1,detail?24:12,detail?14:8)
  const p=g.attributes.position
  const round=t=>Math.sign(t)*Math.pow(Math.abs(t),.46)
  for(let j=0;j<p.count;j++){
    const u=round(p.getX(j)),v=round(p.getY(j))
    p.setXYZ(j,u*w,v*h,round(p.getZ(j))*d-curve*u*u)
  }
  g.computeVertexNormals()
  batch.add(g.rotateZ(tilt).translate(x,y,z),color)
}

export function catcherGear({mesh,trunk,cage,cap,ink,trim,detail}){
  const chest=trimBatch(trunk,mesh),bars=trimBatch(cage,mesh)
  const foam=new T.Color(cap).lerp(new T.Color(ink),.38)
  const inlay=foam.clone().lerp(new T.Color('#b9c6cc'),.075)
  const steel='#28323e'
  pad(chest,ink,0,.277,.128,.171,.178,.024,.052,detail)
  for(let i=0;i<6;i++){
    const w=[.123,.139,.154,.164,.174,.159][i]
    const y=.132+i*.052
    pad(chest,i%2?foam:inlay,0,y,.163,w,.024,.013,.047,detail)
    if(detail)for(const s of [-1,1]){
      const x=w*.54*s
      chest.cord(ink,.0023,[x,y-.023,.161],[x,y,.163],[x,y+.023,.161])
    }
  }
  for(const s of [-1,1]){
    pad(chest,foam,.129*s,.424,.1,.055,.048,.032,.013,detail,-s*.27)
    chest.cord(ink,.021,[s*.142,.376,.11],[s*.124,.461,.086],[s*.121,.497,0],[s*.101,.397,-.102])
    if(detail)chest.cord(trim,.004,[s*.147,.384,.147],[s*.123,.449,.132],[s*.115,.48,.096])
  }
  chest.cord(trim,.005,[-.136,.387,.141],[0,.361,.18],[.136,.387,.141])
  pad(chest,trim,0,.337,.18,.024,.011,.003,0,detail)
  const vest=chest.finish()
  vest.name='Segmented chest protector'

  // Hockey-style mask bolted to the helmet. Leave a clear eye aperture.
  for(const [y,w,z] of [[.067,.124,.168],[-.043,.131,.185],[-.085,.121,.184],[-.129,.095,.158]]){
    bars.cord(steel,.005,[-w,y,.087],[-w*.74,y,z*.88],[0,y,z],[w*.74,y,z*.88],[w,y,.087])
  }
  for(const s of [-1,1]){
    bars.cord(steel,.006,[s*.105,.067,.132],[s*.104,-.047,.15],[s*.082,-.121,.132],[s*.05,-.151,.116])
    bars.cord(steel,.0043,[s*.042,-.043,.181],[s*.04,-.09,.18],[s*.038,-.132,.151])
    bars.cord(foam,.011,[s*.127,.034,.068],[s*.127,-.066,.079],[s*.077,-.146,.109])
    if(detail)for(const y of [.026,-.052])bars.add(new T.SphereGeometry(.007,8,5).translate(s*.132,y,.073),'#acb7bf')
  }
  pad(bars,foam,0,-.145,.116,.072,.019,.022,.015,detail)
  pad(bars,trim,0,-.15,.14,.025,.004,.003,0,detail)
  bars.finish().name='Catcher face guard'
  return vest
}

export function shinShell(body,mesh,cap,ink,trim,detail){
  const batch=trimBatch(body,mesh)
  const color=new T.Color(cap).lerp(new T.Color(ink),.27)
  pad(batch,ink,0,-.18,.058,.078,.184,.022,.023,detail)
  pad(batch,color,0,-.192,.084,.069,.144,.016,.028,detail)
  pad(batch,color,0,.003,.069,.087,.082,.031,.023,detail)
  batch.cord(trim,.004,[-.068,.003,.091],[0,-.034,.102],[.068,.003,.091])
  for(const y of [-.123,-.288]){
    batch.cord(ink,.014,[-.067,y,.046],[-.071,y,-.025],[0,y,-.076],[.071,y,-.025],[.067,y,.046])
    if(detail)batch.cord(trim,.0026,[-.05,y,.084],[0,y,.1],[.05,y,.084])
  }
  const shell=batch.finish()
  shell.name='Catcher shin guard'
  return shell
}

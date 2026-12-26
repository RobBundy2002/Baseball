import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI,abs}=Math
const V=T.Vector3
// Batch stitches and trim per joint. Twisting the web or rolling a heel
// moves its details with the leather without a separate draw for each tie.
export function trimBatch(parent,mesh){
  const list=[]
  function add(g,color){
    const c=new T.Color(color)
    const rgb=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    list.push(g)
  }
  function cord(color,r,...points){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    add(new T.TubeGeometry(path,points.length*2,r,6,false),color)
  }
  function finish(){
    const g=mergeGeometries(list)
    list.forEach(item=>item.dispose())
    return mesh(parent,g)
  }
  return {add,cord,finish}
}

export function cleat(shoe,mesh,upper,ink,white,trim,detail=true){
  const {add,cord,finish}=trimBatch(shoe,mesh)
  const panels=[
    [-.083,.008,.018],[-.08,.032,.039],[-.065,.045,.052],[-.041,.049,.061],
    [-.014,.048,.051],[.028,.049,.052],[.052,.05,.054],[.089,.054,.027],
    [.119,.058,.012],[.156,.054,.006],[.184,.04,-.003],[.196,.02,-.016],[.199,.003,-.024]
  ]
  const pos=[],uv=[],idx=[],cols=detail?24:8
  for(let j=0;j<panels.length;j++){
    const [z,w,h]=panels[j]
    for(let i=0;i<=cols;i++){
      const a=2*PI*i/cols,x=w*Math.sign(sin(a))*abs(sin(a))**.72
      const rise=Math.max(0,z-.135)*.16
      const y=cos(a)>0?-.031+(h+.031)*cos(a)**.63:-.031+.014*cos(a)
      pos.push(x,y+rise,z);uv.push(i/cols,j/12)
      const n=j*(cols+1)+i
      if(i&&j)idx.push(n-cols-2,n-1,n-cols-1,n-1,n,n-cols-1)
    }
  }
  const last=(panels.length-1)*(cols+1)
  for(let i=1;i<cols-1;i++){
    idx.push(0,i,i+1,last,last+i+1,last+i)
  }
  const boot=new T.BufferGeometry()
  boot.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  boot.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  boot.setIndex(idx);boot.computeVertexNormals()
  add(boot,upper)
  // The molded heel counter, throat and toe guard are separate leather
  // panels, with a recessed line above the outsole.
  const shade=new T.Color(upper)
  const overlay=shade.clone().lerp(new T.Color(ink),.55)
  const vertex=boot.attributes.color
  for(let j=0;j<panels.length;j++)for(let i=0;i<=cols;i++){
    const k=j*(cols+1)+i,a=i/cols*2*PI
    const side=abs(sin(a)),top=cos(a)
    const insert=j<3||j<5&&top<.24||j>=5&&j<=8&&top>.88||j>=10&&top<.48
    const tint=(insert?overlay:shade).clone().multiplyScalar(.72+.27*top+.07*side)
    vertex.setXYZ(k,tint.r,tint.g,tint.b)
  }
  if(!detail){
    add(new T.BoxGeometry(.09,.014,.233).translate(0,-.045,.054),white)
    finish().name='Cleat'
    return
  }
  const contrast=upper===white?ink:white
  for(const s of [-1,1]){
    cord(white,.008,...panels.map(([z,w])=>[s*(w-.002),-.041+Math.max(0,z-.135)*.16,z]))
    cord(ink,.004,...panels.map(([z,w])=>[s*(w-.004),-.051+Math.max(0,z-.135)*.16,z]))
    cord(contrast,.0032,[s*.046,.003,-.049],[s*.05,-.021,.038],[s*.055,-.006,.103])
    cord(ink,.0024,[s*.045,-.029,-.06],[s*.049,-.018,-.018],[s*.047,.024,.014])
    cord(contrast,.0014,[s*.046,-.027,-.06],[s*.05,-.016,-.018],[s*.048,.026,.014])
    cord(ink,.002,[s*.05,-.033,.13],[s*.043,-.023,.17],[s*.022,-.017,.19])
    cord(ink,.004,[s*.038,.045,-.05],[s*.04,.046,-.016],[s*.032,.049,.032])
    cord(ink,.002,[s*.046,.025,-.034],[s*.047,.033,.023],[s*.045,.014,.077])
    for(const z of [-.05,-.016,.09,.126,.159]){
      add(new T.CylinderGeometry(.009,.006,.019,6).translate(s*.031,-.056,z),ink)
    }
    for(let j=0;j<5;j++){
      const z=.054+.014*j,h=.054-.009*j
      add(new T.TorusGeometry(.0033,.0014,4,8).rotateX(-1.02).translate(s*.021,h-.004,z),ink)
      cord(contrast,.0022,[-s*.021,h-.004,z],[0,h+.002,z+.005],[s*.021,h-.012,z+.012])
    }
  }
  cord(trim,.003,[-.044,-.007,.148],[0,.011,.148],[.044,-.007,.148])
  finish().name='Laced cleat'
}

export function capStitching(hat,mesh,cap,trim,ink,helmet=false){
  const {add,cord,finish}=trimBatch(hat,mesh)
  const thread='#'+new T.Color(cap).lerp(new T.Color('#95acbf'),.081).getHexString()
  if(helmet){
    // Recessed ear vent, a raised impact ridge and the line of the liner.
    const dark='#080e19'
    for(const side of [-1,1]){
      const at=(x,y,z)=>[x*side,y,z]
      const rim=new T.TorusGeometry(.020,.0033,8,32).rotateY(PI/2).translate(...at(.142,-.012,.017))
      add(rim,thread)
      add(new T.CylinderGeometry(.019,.019,.002,32).rotateZ(PI/2).translate(...at(.142,-.012,.017)),dark)
      for(let j=-1;j<=1;j++)add(new T.SphereGeometry(.0038,10,6).translate(...at(.141,-.01+.009*j,.017)),ink)
      cord(thread,.0028,at(.113,.036,-.088),at(.132,.048,-.045),at(.14,.048,.012),at(.119,.048,.08))
      cord(cap,.0042,at(.086,.153,.073),at(.079,.169,.036),at(.066,.182,-.014),at(.056,.17,-.079),at(.063,.139,-.118))
      for(const sign of [-1,1]){
        add(new T.SphereGeometry(1,18,10).scale(.0065,.0035,.024)
          .rotateX(.34*sign).rotateZ(-side*.56).translate(...at(.063,.178,sign*.048)),dark)
      }
      cord(ink,.0025,at(.119,.037,-.074),at(.094,.036,-.113),at(.051,.036,-.147),at(0,.036,-.157))
    }
  }else for(let j=0;j<6;j++){
    const a=j*PI/3
    cord(thread,.0013,...[[.128,.044,.158],[.125,.108,.155],[.112,.149,.132],
      [.079,.176,.096],[.043,.191,.05],[0,.195,0]].map(([w,y,d])=>[sin(a)*w,y,cos(a)*d]))
    const b=a+PI/6
    add(new T.TorusGeometry(.0046,.0015,5,12).rotateX(-.54).rotateY(b)
      .translate(.116*sin(b),.141,.138*cos(b)),thread)
  }
  // A continuous curved brim joins the dome along an elliptical arc.
  // The underside and top have opposite winding so both faces are visible.
  const path=(u,v)=>{
    const x=u*.12
    const z0=.151*Math.sqrt(1-(x/(helmet?.137:.127))**2)
    const z1=.245-.102*u*u-.028*u**8
    return [x,.043-.004*u*u-(.014+.015*u*u)*v,z0+(z1-z0)*v]
  }
  for(const side of [-1,1]){
    const pos=[],uv=[],idx=[]
    for(let j=0;j<=8;j++)for(let i=0;i<=48;i++){
      const [x,y,z]=path(i/24-1,j/8)
      pos.push(x,y+.004*side,z)
      uv.push(i/48,j/8)
      const k=j*49+i
      if(i&&j){
        if(side>0)idx.push(k-50,k-1,k-49,k-1,k,k-49)
        else idx.push(k-50,k-49,k-1,k-1,k-49,k)
      }
    }
    const panel=new T.BufferGeometry()
    panel.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    panel.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    panel.setIndex(idx);panel.computeVertexNormals()
    add(panel,side>0?trim:ink)
    cord(trim,.0042,path(side,0),path(side,1))
  }
  const edge=v=>Array.from({length:33},(_,i)=>path(i/16-1,v))
  cord(trim,.004,...edge(1))
  if(!helmet)for(const v of [.81,.9])cord('#efb399',.00058,...edge(v).map(([x,y,z])=>[x,y+.004,z]))
  const panel=finish()
  if(helmet)panel.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.36})
}

export function leatherwork(pocket,web,thumb,mesh,leather,laces){
  const dark='#'+new T.Color(leather).multiplyScalar(.45).getHexString()
  const edge='#'+new T.Color(leather).lerp(new T.Color(laces),.19).getHexString()
  const fingers=trimBatch(web,mesh)
  for(let i=0;i<4;i++){
    const x=-.093+i*.051,r=.16-i*.14
    const line=(u,t,z)=>[x+u*cos(r)-t*sin(r),.067+t*cos(r)+u*sin(r),.009+z]
    for(const s of [-1,1]){
      fingers.cord(edge,.003,line(s*.019,-.064,-.038),line(s*.021,.018,-.047),
        line(s*.017,.074,-.032),line(s*.01,.102,-.009))
    }
    for(let j=0;j<3;j++){
      const t=.042+j*.021
      fingers.cord(laces,.0031,line(-.021,t,-.036),line(0,t+.007,-.055+.012*j),line(.021,t+.01,-.033))
    }
  }
  // Lace the ends together on both sides of the web.
  for(let j=0;j<3;j++){
    const x=-.1+j*.066
    fingers.cord(laces,.0035,[x,.142,.043],[x+.035,.165,.032],[x+.055,.135,.057])
    fingers.cord(edge,.004,[x,.16,-.014],[x+.025,.172,.01],[x+.052,.152,.035])
  }
  fingers.finish()
  const base=trimBatch(pocket,mesh)
  const seam=(r,z)=>Array.from({length:29},(_,i)=>{
    const a=i*PI*2/28
    return [.129*r*sin(a),.121*r*cos(a),z]
  })
  base.cord(edge,.005,...seam(.97,-.021))
  base.cord(edge,.004,...seam(.78,.076))
  for(let i=0;i<13;i++){
    const a=1.29+i*.31
    const edgePoint=(angle,r,z)=>[.129*r*sin(angle),.121*r*cos(angle),z]
    base.cord(laces,.0026,edgePoint(a,.76,.078),edgePoint(a+.058,.98,.038),
      edgePoint(a+.09,1.014,.005),edgePoint(a+.138,.91,-.04))
    base.cord(edge,.0016,edgePoint(a,.76,.079),edgePoint(a+.22,.76,.079))
  }
  base.cord(dark,.003,...seam(.86,-.039))
  base.cord(laces,.003,[-.079,-.078,-.078],[-.032,-.082,-.086],[.047,-.078,-.085],[.078,-.071,-.08])
  base.finish()
  const heel=trimBatch(thumb,mesh)
  heel.cord(edge,.005,[-.026,-.047,-.04],[-.065,.046,-.048],[-.087,.137,-.027])
  heel.finish()
}

export function shinGuard(body,mesh,ink,trim){
  const batch=trimBatch(body,mesh)
  const dark='#111826'
  const surface=(u,t)=>{
    const a=1.31*u+.25
    const r=.049+.032*t+.007*(1-u*u)
    const y=(t-.5)*(.297-.041*u**4)
    return [r*cos(a),y,r*sin(a)-.017*t]
  }
  const shell=new T.PlaneGeometry(1,1,24,12)
  const {position,uv}=shell.attributes
  for(let i=0;i<position.count;i++)position.setXYZ(i,...surface(1-uv.getX(i)*2,uv.getY(i)))
  shell.computeVertexNormals()
  batch.add(shell,ink)
  for(const sign of [-1,1]){
    batch.cord(trim,.0025,...Array.from({length:14},(_,i)=>surface(2*i/13-1,sign>0?1:0)))
    batch.cord(dark,.004,...[0,.35,.68,1].map(t=>surface(sign,t)))
    batch.cord(trim,.0015,...[.12,.31,.65,.92].map(t=>surface(sign*.58,t)))
    const strap=new T.CylinderGeometry(.072+.011*sign,.070+.011*sign,.023,32,1,true)
    batch.add(strap.translate(0,.085*sign,-.011-.006*sign),dark)
  }
  for(const t of [.33,.38,.43])batch.cord(trim,.002,surface(-.21,t),surface(0,t+.04),surface(.21,t))
  const result=batch.finish()
  result.material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.53})
  result.name='Molded shin guard'
  return result
}

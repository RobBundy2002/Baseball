import * as T from 'three'

// Kept separate from roster objects so copying a player, exporting a save or
// sending a lineup cannot serialize a model. Only the dev server can load it.
const models=new Map()
export function decodeLikeness(data){
  const {rows,cols}=data
  if(![rows,cols].every(n=>Number.isInteger(n)&&n>=8&&n<=255))throw Error('Invalid head grid')
  const count=(rows+1)*(cols+1)
  if(count>65535)throw Error('Head grid too large')
  function read(key,size=1){
    const b64=data[key]
    if(typeof b64!=='string'||b64.length!==count*4*size)throw Error('Invalid head attribute')
    const bytes=Uint8Array.from(atob(b64),b=>b.charCodeAt(0))
    if(bytes.length!==count*3*size)throw Error('Incomplete head attribute')
    return bytes
  }
  const position=Float32Array.from(new Int16Array(read('position',2).buffer),v=>v/100000)
  const lut=Float32Array.from({length:256},(_,i)=>new T.Color(i/255,0,0).convertSRGBToLinear().r)
  const channel=key=>Float32Array.from(read(key),v=>lut[v])
  const index=new Uint16Array(rows*cols*6)
  let n=0
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*(cols+1)+i
    index[n++]=k;index[n++]=k+1;index[n++]=k+cols+1
    index[n++]=k+1;index[n++]=k+cols+2;index[n++]=k+cols+1
  }
  const hex=s=>/^#[0-9a-f]{6}$/i.test(s)?s:undefined
  return {rows,cols,position,index,color:channel('color'),smile:channel('smile'),blink:channel('blink'),
    scale:Number.isFinite(data.scale)?T.MathUtils.clamp(data.scale,.7,1):1,
    seatDepth:Number.isFinite(data.seatDepth)?T.MathUtils.clamp(data.seatDepth,0,.035):0,
    skin:hex(data.skin),hair:hex(data.hair),hoops:data.hoops===true}
}

export async function loadLikenesses(clubs,slots){
  if(!import.meta.env?.DEV||!Object.keys(clubs).length)return
  try{
    const response=await fetch(import.meta.env.BASE_URL+'local-models.json',{
      headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
    })
    const list=response.ok?await response.json():null
    if(!Array.isArray(list))return
    for(const item of list){
      const slot=slots.indexOf(item?.slot)
      if(slot<0||slot>=10||!item.name||clubs[item.team]?.players?.[item.slot]?.name!==item.name)continue
      try{models.set(item.team+':'+slot,{name:item.name,model:decodeLikeness(item)})}
      catch{console.warn('Invalid local model. Using the standard player.')}
    }
  }catch{console.warn('Local models unavailable. Using the standard players.')}
}
export function likenessFor(team,person){
  if(!models.size||!person.id)return
  const entry=models.get(team.id+':'+String(person.id).split('-').at(-1))
  return entry?.name===person.name?entry.model:undefined
}

export function sculptedFace(head,data){
  const geo=new T.BufferGeometry()
  const attr=values=>new T.BufferAttribute(values,3)
  geo.setAttribute('position',attr(data.position))
  geo.setAttribute('color',attr(data.color))
  geo.setIndex(new T.BufferAttribute(data.index,1))
  geo.morphTargetsRelative=true
  const delta=(a,b)=>attr(a.map((value,i)=>value-b[i]))
  geo.morphAttributes.color=[delta(data.smile,data.color),delta(data.blink,data.smile)]
  const grin=new Float32Array(data.position.length),lid=grin.slice()
  for(let i=0;i<grin.length;i+=3){
    const x=data.position[i],y=data.position[i+1],z=data.position[i+2]
    if(z<.06)continue
    const cheek=Math.exp(-(((Math.abs(x)-.041)/.025)**2+((y+.081)/.023)**2))
    grin[i]=Math.sign(x)*cheek*.003
    grin[i+1]=cheek*.004
    lid[i+2]=-.001*Math.exp(-(((Math.abs(x)-.045)/.021)**2+(y/.01)**2))
  }
  geo.morphAttributes.position=[attr(grin),attr(lid)]
  geo.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.77})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Sculpted head'
  mesh.castShadow=true
  head.add(mesh)
  if(data.hoops){
    const gold=new T.MeshStandardMaterial({color:'#ffbc47',metalness:.56,roughness:.27})
    for(const s of [-1,1]){
      const hoop=new T.Mesh(new T.TorusGeometry(.011,.0026,8,28),gold)
      hoop.position.set(s*.111,-.074,.023)
      hoop.rotation.y=s*.86
      head.add(hoop)
    }
  }
  return (smile,blink)=>{
    mesh.morphTargetInfluences[0]=T.MathUtils.clamp(smile,0,1)
    mesh.morphTargetInfluences[1]=T.MathUtils.clamp(blink,0,1)
  }
}

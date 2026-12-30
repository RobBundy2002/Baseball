import * as T from 'three'

// Kept separate from roster objects so copying a player, exporting a save or
// sending a lineup cannot serialize a model. Only the dev server can load it.
let models=new Map(),origins=new Map()
// Each row describes a garment span seen from the front, side and 45 degrees,
// normalized by crown-to-cleat height. Keep inconsistent projections conservative.
export function garmentFit(rows){
  if(!Array.isArray(rows)||rows.length!==4)return
  const result=[]
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==6||!row.every(n=>Number.isFinite(n)&&n>0))return
    const [front,side,diagonal,baseX,baseZ,baseD]=row
    const clamp=n=>T.MathUtils.clamp(n,-.095,.095)
    const check=clamp(diagonal/baseD-1)
    result.push([front/baseX,side/baseZ].map(r=>.78*clamp(r-1)+.22*check))
  }
  return result
}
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

export async function loadLikenesses(clubs,slots,rosterOrigins=new Map()){
  if(!import.meta.env?.DEV)return
  origins=rosterOrigins
  const next=new Map()
  if(!Object.keys(clubs).length){models=next;return}
  // Keep personal models out of roster exports and production bundles. The
  // local endpoint verifies the current private roster entry before serving.
  await loadScans(clubs,slots,next)
  if(new URLSearchParams(location.search).get('fit')==='original'){models=next;return}
  for(const [team,club] of Object.entries(clubs)){
    for(const [position,player] of Object.entries(club?.players??{})){
      const slot=slots.indexOf(position)
      if(slot<0||slot>=10||!player?.localUniform||!player.name)continue
      await loadLocalUniform(team,position,slot,player,next)
    }
  }
  models=next
}

async function loadLocalUniform(team,position,slot,player,models){
  try{
    const res=await fetch(import.meta.env.BASE_URL+'local-uniform-'+team+'-'+position+'.glb',{
      headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
    })
    if(!res.ok||res.headers.get('content-type')!=='model/gltf-binary')return
    const {loadUniform}=await import('./local-uniform.js')
    const uniform=await loadUniform(await res.arrayBuffer())
    const key=team+':'+slot
    models.set(key,{name:player.name,model:{skin:'#e2aa91',...models.get(key)?.model,uniform}})
  }catch{console.warn('Could not fit the local uniform. Keeping the original player.')}
}

async function loadScans(clubs,slots,models){
  try{
    const response=await fetch(import.meta.env.BASE_URL+'local-models.json',{
      headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
    })
    const list=response.ok?await response.json():null
    if(!Array.isArray(list))return
    let profiles={}
    if(list.length&&new URLSearchParams(location.search).get('fit')!=='original'){
      try{
        const r=await fetch(import.meta.env.BASE_URL+'local-fits.json',{
          headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
        })
        if(r.ok)profiles=await r.json()??{}
      }catch{ /* Optional measurements. Keep the original geometry. */ }
    }
    for(const item of list){
      const slot=slots.indexOf(item?.slot)
      if(slot<0||slot>=10||!item.name||clubs[item.team]?.players?.[item.slot]?.name!==item.name)continue
      try{
        const model=decodeLikeness(item)
        model.fit=garmentFit(profiles[item.team+':'+item.slot])
        models.set(item.team+':'+slot,{name:item.name,model})
      }
      catch{console.warn('Invalid local model. Using the standard player.')}
    }
    if(!models.size||new URLSearchParams(location.search).get('fit')==='original')return
    try{
      const get=ext=>fetch(import.meta.env.BASE_URL+'local-athlete.'+ext,{
        headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
      })
      const meta=await (await get('json')).json()
      const entry=models.get(meta.team+':'+slots.indexOf(meta.slot))
      if(entry){
        const {loadUniform}=await import('./local-uniform.js')
        const res=await get('glb')
        if(res.ok&&res.headers.get('content-type')==='model/gltf-binary'){
          entry.model.uniform=await loadUniform(await res.arrayBuffer())
        }
      }
    }catch{console.warn('Could not fit the private GLB. Keeping the original player.')}
  }catch{console.warn('Local models unavailable. Using the standard players.')}
}
export function likenessFor(team,person){
  if(!models.size||!person.name||person.staff)return
  // Trades and fantasy picks change club and slot but preserve the roster seed.
  const id=String(person.localId??person.id??'')
  const split=id.lastIndexOf('-')
  const origin=origins.get(id.slice(0,split))
  const entry=models.get((origin??team.id)+':'+id.slice(split+1))
  if(entry?.name===person.name)return entry.model
  if(origin||!person.custom)return
  // Old custom saves sometimes used a numeric ID. Never guess between namesakes.
  let match
  for(const row of models.values())if(row.name===person.name){
    if(match)return
    match=row.model
  }
  return match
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
  const focus=grin.slice(),jaw=grin.slice(),pupils=grin.slice()
  const bell=(v,r)=>Math.exp(-((v/r)**2))
  for(let i=0;i<grin.length;i+=3){
    const x=data.position[i],y=data.position[i+1],z=data.position[i+2]
    if(z<.06)continue
    const cheek=Math.exp(-(((Math.abs(x)-.041)/.025)**2+((y+.081)/.023)**2))
    grin[i]=Math.sign(x)*cheek*.003
    grin[i+1]=cheek*.004
    // Millimetre-scale expression shapes stay local to the front of the
    // scan. The neutral pose and the original colour targets stay intact.
    const front=T.MathUtils.smoothstep(z,.06,.093)
    const eye=front*bell(Math.abs(x)-.043,.024)*bell(y,.011)
    const brow=front*bell(Math.abs(x)-.038,.031)*bell(y-.023,.012)
    const mouth=front*bell(x,.042)*bell(y+.082,.013)
    const chin=front*bell(x,.051)*bell(y+.105,.023)
    lid[i+1]=-.004*Math.tanh(y/.006)*eye
    lid[i+2]=-.001*eye
    focus[i]=-.0018*Math.sign(x)*brow
    focus[i+1]=-.0028*brow+.0017*cheek-.0013*eye*Math.tanh(y/.006)-.001*mouth*Math.tanh((y+.082)/.006)
    focus[i+2]=.0013*brow+.0009*cheek
    jaw[i+1]=-.007*chin-.003*mouth
    jaw[i+2]=-.002*chin
    pupils[i]=.009*eye
  }
  geo.morphAttributes.position=[grin,lid,focus,jaw,pupils].map(attr)
  const unchanged=attr(new Float32Array(grin.length))
  geo.morphAttributes.color.push(unchanged,unchanged,unchanged)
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
  return (smile,blink,look=0,voice=0,intent=0)=>{
    mesh.morphTargetInfluences[0]=T.MathUtils.clamp(smile,0,1)
    mesh.morphTargetInfluences[1]=T.MathUtils.clamp(blink,0,1)
    mesh.morphTargetInfluences[2]=intent
    mesh.morphTargetInfluences[3]=voice
    mesh.morphTargetInfluences[4]=look*(1-blink)
  }
}

// Entry cues are bundled locally. Uploaded files stay in this browser's IndexedDB.
export const tracks=[["upper-deck","Upper Deck"],
  ["neon","Neon Lights"],
  ["heat","Heat Check"],
  ["rush","Gold Rush"],
  ["parade","Victory Parade"],
  ["coast","Coastline"],
  ["redline","Redline"],
  ["palm","Palm Club"],
  ["blitz","Blitz"],
  ["flash","Flashbulbs"],
  ["horizon","Horizon"],
  ["fastlane","Fast Lane"],
  ["stomp","Stomping Ground"],
  ["bluehour","Blue Hour"],
  ["rally","Rally Point"],
  ["orbit","Orbit"]].map(([id,name])=>({id,name}))

export function trackFor(player){
  if(player.track==='custom'||tracks.some(track=>track.id===player.track))return player.track
  const id=player.id,divider=id.lastIndexOf('-')
  let clubHash=0
  for(const ch of id.slice(0,divider))clubHash=(clubHash*31+ch.codePointAt(0))>>>0
  // Rotate the set so every member of a default 16-player roster has a distinct entrance.
  const index=Number(id.slice(divider+1))
  return tracks[(clubHash+(index||0))%tracks.length].id
}
export const trackName=player=>tracks.find(track=>track.id===trackFor(player))?.name||'Personal track'

let database
function openLibrary(){
  if(!database)database=new Promise((resolve,reject)=>{
    const req=indexedDB.open('slb-player-audio',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('music')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  return database
}
async function library(id,action='get',file){
  const db=await openLibrary()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('music',['get','count'].includes(action)?'readonly':'readwrite')
    const store=tx.objectStore('music')
    const req=action==='put'?store.put(file,id):store[action](id)
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=()=>reject(tx.error)
  })
}

function validate(file){
  if(!file?.size||file.size>25*1024*1024)throw new Error('Choose a nonempty audio file up to 25 MB.')
  return new Promise((resolve,reject)=>{
    const test=new Audio(),url=URL.createObjectURL(file)
    const done=success=>{
      test.onloadeddata=test.onerror=null
      clearTimeout(timer)
      test.removeAttribute('src');test.load()
      URL.revokeObjectURL(url)
      if(success)resolve()
      else reject(new Error('This audio could not be played. Try an MP3 or WAV.'))
    }
    const timer=setTimeout(()=>done(false),10000)
    test.onloadeddata=()=>done(true)
    test.onerror=()=>done(false)
    test.preload='auto'
    test.src=url
  })
}
export function createWalkups(){
  const clip=new Audio()
  let source,token=0,volume=.70,timer,muted=false,fade=1,duck=1
  try{
    const saved=localStorage.getItem('slb:music-volume')
    if(saved!==null&&Number.isFinite(+saved))volume=Math.min(1,Math.max(0,+saved))
  }catch{}
  let ctx,gain,node,failed=false
  const cache=new Map()
  function unlock(){
    if(!window.AudioContext)return
    try{
      if(!ctx){
        ctx=new AudioContext()
        gain=ctx.createGain()
        gain.connect(ctx.destination)
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{}
  }
  const level=()=>{
    clip.volume=volume*fade*duck;clip.muted=muted
    if(gain)gain.gain.value=muted?0:volume*fade*duck
  }
  function stop(){
    token++
    clearInterval(timer)
    clip.pause()
    if(node){node.onended=null;node.stop();node=null}
    if(source){URL.revokeObjectURL(source);source=null}
  }
  function fadeOut(ms=250){
    if(!node&&clip.paused){stop();return}
    clearInterval(timer)
    const start=performance.now(),initial=fade
    timer=setInterval(()=>{
      fade=initial*Math.max(0,1-(performance.now()-start)/ms)
      level()
      if(fade===0)stop()
    },25)
  }
  async function play(person,preview=false,relief=false){
    stop()
    if(!preview&&(muted||!volume))return
    const request=token,id=trackFor(person)
    failed=false
    unlock()
    let src
    if(id==='custom'){
      const file=await library(person.id)
      if(request!==token)return
      if(!file)throw new Error('Choose an audio file for this player.')
      src=source=URL.createObjectURL(file)
    }else src=import.meta.env.BASE_URL+(relief&&!person.track?'sounds/relief.wav':'walkups/'+id+'.wav')
    fade=1;level()
    if(ctx&&id!=='custom'){
      try{
        if(!cache.has(src))cache.set(src,fetch(src).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)))
        const buffer=await cache.get(src)
        if(request!==token)return
        if(ctx.state==='running'){
          node=ctx.createBufferSource()
          node.buffer=buffer;node.connect(gain)
          node.onended=()=>{if(request===token)stop()}
          node.start()
          return
        }
      }catch{cache.delete(src)}
    }
    clip.src=src
    try{await clip.play()}catch(error){
      if(request===token){stop();throw error}
      return
    }
    if(request!==token)return
    timer=setInterval(()=>{
      if(clip.ended)stop()
      else if(clip.currentTime>=3.82)fadeOut(380)
    },40)
  }
  return {
    tracks,trackFor,stop,fadeOut,unlock,
    duck(talking,dt){
      const target=talking?.44:1
      if(Math.abs(duck-target)<.002)return
      duck+=(target-duck)*(1-Math.exp(-dt*(talking?19:4)))
      level()
    },
    get active(){return !muted&&volume>0&&(!!node||!clip.paused)},
    get failed(){return failed},
    get volume(){return volume},
    set volume(v){
      if(!Number.isFinite(+v))return
      volume=Math.max(0,Math.min(1,+v));level()
      try{localStorage.setItem('slb:music-volume',String(volume))}catch{}
    },
    set muted(value){muted=value;level()},
    play:person=>play(person).catch(async()=>{
      if(trackFor(person)==='custom'){
        try{return await play({...person,track:''})}catch{}
      }
      failed=true
    }),
    entrance:person=>play(person,false,true).catch(()=>play({...person,track:''},false,true).catch(()=>{failed=true})),
    preview:person=>play(person,true),
    async upload(person,file){
      await validate(file)
      await library(person.id,'put',file)
    },
    remove:person=>library(person.id,'delete'),
    hasUpload:async person=>!!await library(person.id,'count')
  }
}

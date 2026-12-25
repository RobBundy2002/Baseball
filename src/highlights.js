// Only effects and existing play calls from the game's own files enter the
// output stream. No microphone, desktop audio or personal tracks.
let audio,buffers
export function prepareHighlights(){
  if(!globalThis.AudioContext)return
  try{
    audio??=new AudioContext()
    audio.resume().catch(()=>{})
    if(buffers)return
    buffers=new Map()
    for(const key of ['crowd','cheer','mitt','bat','broadcast/roundup-5','broadcast/roundup-6','broadcast/roundup-7']){
      fetch(import.meta.env.BASE_URL+'sounds/'+key+'.wav').then(r=>r.arrayBuffer())
        .then(bytes=>audio.decodeAudioData(bytes)).then(data=>buffers.set(key,data)).catch(()=>{})
    }
  }catch{}
}
export function fieldTrack(stream,clip){
  if(!audio||!buffers?.has('crowd'))return
  const out=audio.createMediaStreamDestination(),playing=[]
  const play=(name,volume,loop=false)=>{
    if(!buffers.has(name))return
    const src=audio.createBufferSource(),gain=audio.createGain()
    src.buffer=buffers.get(name);src.loop=loop;gain.gain.value=volume
    src.connect(gain);gain.connect(out);src.start();playing.push(src)
  }
  stream.addTrack(out.stream.getAudioTracks()[0])
  play('crowd',.43,true)
  let previous
  return {
    update(time){
      const at=clip.contact??(clip.pitch?.wind||0)+(clip.pitch?.travel||0)
      const crosses=x=>time>=x&&(previous??time-.07)<x
      if(crosses(at))play(clip.contact!=null?'bat':'mitt',.86)
      if(clip.recap&&crosses(at+.27))play('cheer',.52)
      if(clip.recap&&crosses(Math.max(at+.45,clip.duration-2.1)))play('broadcast/'+clip.recap,.91)
      previous=time
    },
    close(){for(const s of playing)s.stop();out.disconnect()}
  }
}

async function store(mode,task){
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('slb-highlights',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('video',{keyPath:'id'})
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('video',mode)
      const req=task(tx.objectStore('video'))
      tx.oncomplete=()=>resolve(req?.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}
export function keepClip(clip,file,blob){
  return store('readwrite',s=>{
    s.put({id:Date.now(),title:clip.scoreline+' · '+clip.verdict,file,blob})
    const keys=s.getAllKeys()
    keys.onsuccess=()=>{for(const id of keys.result.slice(0,-12))s.delete(id)}
  })
}
let urls=[]
export function closeLibrary(){
  for(const url of urls)URL.revokeObjectURL(url)
  urls=[]
  document.querySelector('#saved-highlights')?.replaceChildren()
}
export async function showClips(){
  closeLibrary()
  const list=document.querySelector('#saved-highlights')
  try{
    const clips=await store('readonly',s=>s.getAll())
    if(!list.isConnected||!list.closest('[open]'))return
    if(!clips.length)list.textContent='Export a play from Replay studio to add it here.'
    for(const clip of clips.reverse()){
      const row=document.createElement('article'),title=document.createElement('h3')
      const video=document.createElement('video'),link=document.createElement('a'),del=document.createElement('button')
      title.textContent=clip.title+' · '+new Date(clip.id).toLocaleDateString()
      const url=URL.createObjectURL(clip.blob)
      urls.push(url);video.src=url;video.controls=true;video.preload='metadata';video.playsInline=true
      link.href=url;link.download=clip.file;link.textContent='Download'
      del.textContent='Remove'
      del.onclick=async()=>{
        try{await store('readwrite',s=>s.delete(clip.id));video.pause();row.remove();URL.revokeObjectURL(url)
          if(!list.children.length)list.textContent='No saved highlights.'}
        catch{del.textContent='Could not remove'}
      }
      row.append(title,video,link,del);list.append(row)
    }
  }catch{list.textContent='This browser has disabled local video storage.'}
}

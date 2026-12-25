import {fieldTrack,keepClip} from './highlights.js'
// Record only the game canvas and our score strap. No microphone, screen
// capture, music, or network upload is involved.
export function exportFormat(){
  if(!globalThis.MediaRecorder||!globalThis.HTMLCanvasElement?.prototype.captureStream)return ''
  return ['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4','video/webm']
    .find(type=>MediaRecorder.isTypeSupported(type))||''
}
export function studioControls(c){
  const enabled=exportFormat()
  return `<div class="cut-room">
    <button data-action="open-studio" aria-expanded="false">Replay studio</button>
    <section hidden><strong>Replay studio</strong>
      <label>Start <input type="number" id="clip-in" min="0" max="${c.duration}" step="0.01" value="0"></label>
      <label>End <input type="number" id="clip-out" min="0" max="${c.duration}" step="0.01" value="${(Math.floor(c.duration*100)/100).toFixed(2)}"></label>
      <div><button data-action="preview-cut">Preview</button>
      <button data-action="export-cut" ${enabled?'':'disabled'}>Export clip</button></div>
      <small role="status">${enabled?'Seconds · Exports to your device and local library. Stadium sound when available.':'Video export is unavailable in this browser.'}</small>
    </section></div>`
}
export function trimRange(from,to,duration){
  if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||to>duration+.001||to-from<.1)return null
  return [from,Math.min(to,duration)]
}

export function newRecording(clip,source,status){
  let mimeType=exportFormat()
  const out=document.createElement('canvas')
  const ratio=Math.min(1,1920/source.width,1080/source.height)
  out.width=Math.floor(source.width*ratio/2)*2
  out.height=Math.floor(source.height*ratio/2)*2
  const c=out.getContext('2d',{alpha:false}),stream=out.captureStream(30)
  let recorder,discard=false
  const withSound=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus'].find(f=>MediaRecorder.isTypeSupported(f))
  const track=withSound&&fieldTrack(stream,clip)
  if(track)mimeType=withSound
  const ext=mimeType.includes('mp4')?'mp4':'webm'
  const release=()=>{track?.close();stream.getTracks().forEach(track=>track.stop())}
  const parts=[]
  try{
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:7000000})
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    recorder.onerror=()=>{discard=true;release();status.textContent='Could not encode this clip.'}
    recorder.onstop=()=>{
      release()
      if(discard)return
      if(!parts.length){status.textContent='No frames captured. Try a longer cut.';return}
      const blob=new Blob(parts,{type:mimeType}),url=URL.createObjectURL(blob)
      const a=document.createElement('a')
      a.href=url;a.download='SLB-'+clip.teams.map(t=>t.id).join('-')+'-'+Date.now()+'.'+ext
      a.textContent='Save '+ext.toUpperCase()+' again'
      status.replaceChildren(a);a.click()
      keepClip(clip,a.download,blob).catch(()=>status.append(' · Browser storage full or unavailable'))
      setTimeout(()=>{URL.revokeObjectURL(url);if(a.isConnected)status.textContent='Video exported.'},120000)
    }
    recorder.start()
  }catch(err){release();throw err}
  return {
    draw(time){
      track?.update(time)
      c.drawImage(source,0,0,out.width,out.height)
      const s=out.width/1280
      c.save();c.scale(s,s)
      c.fillStyle='#04162dec';c.fillRect(34,30,356,67)
      c.fillStyle='#c8fb39';c.fillRect(34,30,5,67)
      c.font='italic 900 22px "Barlow Condensed", sans-serif'
      c.fillText('SLB   /   '+clip.scoreline,52,57)
      c.fillStyle='white';c.font='700 17px Barlow, sans-serif'
      c.fillText(clip.label+'   •   '+clip.verdict,52,82,322)
      c.restore()
    },
    stop(cancel=false){discard=discard||cancel;if(recorder.state!=='inactive')recorder.stop()}
  }
}

// The automatic cut visits the bat, the flight and the scoring play in order.
// Manual camera selection and studio cuts always override it.
export function walkoffShot(clip,t){
  if(clip.contact==null)return 'Baseline'
  const delta=t-clip.contact
  if(delta<.21)return 'Contact'
  if(delta<Math.min(1.75,(clip.duration-clip.contact)*.58))return 'Baseline'
  return clip.arc?'Outfield':'Plate'
}

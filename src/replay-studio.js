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
      <label><input type="checkbox" id="clip-score" checked> Score</label>
      <label><input type="checkbox" id="clip-calls" checked> Commentary</label>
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
  const showScore=document.querySelector('#clip-score')?.checked!==false
  const calls=document.querySelector('#clip-calls')?.checked!==false
  let mimeType=exportFormat()
  const out=document.createElement('canvas')
  const ratio=Math.min(1,1920/source.width,1080/source.height)
  out.width=Math.floor(source.width*ratio/2)*2
  out.height=Math.floor(source.height*ratio/2)*2
  const c=out.getContext('2d',{alpha:false}),stream=out.captureStream(30)
  let recorder,discard=false
  const withSound=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus'].find(f=>MediaRecorder.isTypeSupported(f))
  const track=withSound&&fieldTrack(stream,calls?clip:{...clip,recap:null})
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
      if(!showScore)return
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
// Keep the deciding play in view regardless of the broadcast network.
export function playCamera(clip,sample,time,catchWindow){
  const p=sample.play
  if(!p||clip.arc||catchWindow||sample.lineCam||p.wallContact||p.dive||p.jump)return 'Director'
  const finish=clip.review??clip.baseline
  if(finish&&time>=finish.at-1.25)return finish.base===4?'Plate':'Baseline'
  if(p.caught||p.throw||p.pickup)return 'Director'
  if(p.ground&&Math.abs(p.angle)>.35)return 'Baseline'
  return p.air>2.8&&p.rangeFeet>250?'Outfield':'Director'
}
export function walkoffShot(clip,t){
  if(clip.contact==null)return 'Baseline'
  const delta=t-clip.contact
  if(delta<.21)return 'Contact'
  if(delta<Math.min(1.75,(clip.duration-clip.contact)*.58))return 'Baseline'
  return clip.arc?'Outfield':'Plate'
}

// The second camera reuses the posed scene and the current replay sample.
// A scissored pass keeps its pixels out of the main frame and is skipped
// entirely while recording. No second simulation runs in the inset.
import {bases} from './ground.js'
export function studyControls(clip){
  const tools=[]
  if(clip.contact!=null&&clip.pitch?.mph)tools.push(['swing','Bat & pitch paths'])
  if(clip.review||clip.baseline)tools.push(['bag','Second angle'])
  if(!tools.length)return ''
  return '<nav class="study-actions" aria-label="Slow motion">'+tools.map(([key,name])=>
    '<button data-study="'+key+'" aria-pressed="false">'+name+' · ¼×</button>').join('')+
    '</nav><aside class="study-view" hidden><svg viewBox="0 0 480 270" preserveAspectRatio="none"><polyline stroke="#ffcf48"/><polyline stroke="#52e3ff"/></svg><strong></strong></aside>'
}

export function startStudy(view,ui,r,mode){
  const clip=r.saved,bag=clip.review||clip.baseline
  const swing=mode==='swing'
  const at=swing?clip.contact:bag.at
  const panel=ui.querySelector('.study-view')
  const lens=view.camera.clone()
  const button=ui.querySelector('[data-study="'+mode+'"]')
  const speed=r.speed
  const paths=Array.from(panel.querySelectorAll('polyline'))
  const points=[[],[]]
  const end=Math.min(clip.duration,at+(swing?.12:.51))
  r.seek(at-(swing?.33:.92))
  r.speed=.25;r.paused=false
  const play=ui.querySelector('[data-action=toggle-replay]')
  play.textContent='Pause'
  ui.querySelector('#speed').value=String(.25)
  button.setAttribute('aria-pressed','true')
  panel.hidden=false
  panel.querySelector('strong').innerHTML=swing?'<b>Barrel</b> &nbsp; <i>Pitch</i>':'Across the bag · '+(bag.base===4?'Home':bag.base+'B')
  for(const path of paths)path.removeAttribute('points')
  const renderer=view.renderer
  let prior=-1
  function frame(){
    if(prior<end&&r.time>=end){
      r.paused=true;play.textContent='Play'
    }
    const rect=panel.getBoundingClientRect(),surface=renderer.domElement.getBoundingClientRect()
    const width=rect.width,height=rect.height
    if(!width||!height)return
    lens.aspect=width/height
    if(swing){
      const side=view.batter.root.position.x<0?1:-1
      lens.position.set(side*5.5,1.06,-.46)
      lens.lookAt(0,1.06,-.46)
      lens.fov=25
    }else{
      const [x,z]=bases[bag.base]
      const [u,v]=bases[bag.base-1]
      const dx=(x-u)/27.432,dz=(z-v)/27.432
      lens.position.set(x-dz*6.4,1.27,z+dx*6.4)
      lens.lookAt(x-dx*.54,.88,z-dz*.54)
      lens.fov=23
    }
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    const viewport=[rect.left-surface.left,surface.bottom-rect.bottom,width,height]
    const shadows=renderer.shadowMap.autoUpdate
    try{
      renderer.shadowMap.autoUpdate=false
      renderer.setViewport(...viewport)
      renderer.setScissor(...viewport)
      renderer.setScissorTest(true)
      renderer.render(view.scene,lens)
    }finally{
      renderer.setScissorTest(false)
      renderer.setViewport(0,0,surface.width,surface.height)
      renderer.shadowMap.autoUpdate=shadows
    }
    if(swing&&prior!==r.time){
      if(prior>r.time||r.time-prior>.065)points.forEach(p=>p.length=0)
      const barrel=view.batter.bat.localToWorld(lens.position.clone().set(0,.74,0))
      const ball=view.baseball.position.clone()
      for(const [i,world] of [barrel,ball].entries()){
        const p=world.project(lens)
        if(Math.abs(p.x)<1.15&&Math.abs(p.y)<1.15&&r.time<=at+(i?0:.068)&&
          (i?view.baseball.visible:view.batter.root.visible)){
          points[i].push([Math.round((1+p.x)*240),Math.round((1-p.y)*135)])
        }
        paths[i].setAttribute('points',points[i].join(' '))
      }
    }
    prior=r.time
  }
  return {mode,frame,close(){
    button.setAttribute('aria-pressed','false')
    panel.hidden=true
    r.speed=speed
    ui.querySelector('#speed').value=String(speed)
  }}
}

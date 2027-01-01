import {teams} from './data/teams.js'
import {uniformArt} from './uniform-art.js'
import {exportFormat} from './replay-studio.js'
import {screenPlay} from './story-play.js'

// Film is generated from the selected season and rendered locally. The only
// capture source is this captioned 16:9 canvas, never the browser or mic.
export function seasonTrailer(dialog,slides,year,view,stamp){
  const format=exportFormat(),screen=dialog.querySelector('main'),footer=dialog.querySelector('footer')
  if(!format||!view||!slides.length){
    screen.textContent='Video recording is unavailable here. You can still watch the season film.'
    return
  }
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  canvas.style.cssText='width:100%;height:100%;object-fit:contain;min-height:0'
  const buffer=document.createElement('article')
  buffer.hidden=true
  screen.replaceChildren(canvas,buffer)
  const c=canvas.getContext('2d',{alpha:false}),stream=canvas.captureStream(30)
  const chunks=[],status=document.createElement('span')
  status.setAttribute('role','status')
  footer.replaceChildren(status)
  const chapters=slides.filter(s=>s.wins!=null||s.shot||s.cup||s.honors?.some(a=>a==='Most Valuable Player'||a==='Cy Young Award'))
  if(!chapters.length)chapters.push(slides[0])
  let index=-1,movie,recorder,raf,url,start,aborted=false
  const release=()=>stream.getTracks().forEach(t=>t.stop())
  function stop(){
    cancelAnimationFrame(raf)
    movie?.stop();movie=null
    if(recorder?.state==='recording')recorder.stop()
    else release()
  }
  function fail(e){
    aborted=true;stop()
    status.textContent='Unable to encode this trailer in this browser. The season film is still available.'
    console.warn('Season trailer',e)
  }
  dialog.addEventListener('close',()=>{
    aborted=true;stop()
    if(url)URL.revokeObjectURL(url)
  },{once:true})
  function text(value,x,y,size,color,max=1180){
    c.fillStyle=color
    c.font='900 '+size+'px "Barlow Condensed", sans-serif'
    c.fillText(value,x,y,max)
  }
  function render(now){
    if(aborted||!dialog.open)return
    const item=chapters[index],team=teams[item.team],age=(now-start)/1000
    const source=buffer.querySelector('canvas')
    if(source&&age>.06){
      const k=Math.max(1280/source.width,720/source.height)
      c.drawImage(source,(1280-source.width*k)/2,(720-source.height*k)/2,source.width*k,source.height*k)
    }else{
      const gradient=c.createLinearGradient(0,0,1200,480)
      gradient.addColorStop(0,'#061020');gradient.addColorStop(1,team.primary)
      c.fillStyle=gradient;c.fillRect(0,0,1280,720)
      const w=345+Math.min(32,age*9)
      c.drawImage(uniformArt(team).shield,640-w/2,252-w/2,w,w)
    }
    const shade=c.createLinearGradient(0,410,0,720)
    shade.addColorStop(0,'#030b1900');shade.addColorStop(1,'#020b19fa')
    c.fillStyle=shade;c.fillRect(0,410,1280,310)
    c.fillStyle='#061424ed';c.fillRect(38,32,360,49)
    c.fillStyle='#ccf84e';c.fillRect(38,32,5,49)
    text('STATE LEAGUE    /    '+year+'    IN REVIEW',58,66,26,'#fff',322)
    const words=buffer.querySelector('.story-words')
    const y=Math.round(26*Math.max(0,1-age*2.85)**3)
    text(words.querySelector('small').textContent.toUpperCase(),52,525+y,27,'#ccf84e')
    text(words.querySelector('h2').textContent,50,602+y,78,'#fff')
    text(words.querySelector('p').textContent,53,654+y,33,'#e4ecf6')
    c.fillStyle='#ccf84e';c.fillRect(0,713,1280*(index+Math.min(.98,age/(source?9:3.8)))/chapters.length,7)
    if(!movie&&age>=3.8)return next()
    raf=requestAnimationFrame(render)
  }
  function next(){
    if(aborted||!dialog.open)return
    cancelAnimationFrame(raf);movie?.stop();movie=null
    if(++index>=chapters.length){stop();return}
    const slide=chapters[index]
    status.textContent='Rendering captioned video without sound · '+(index+1)+' of '+chapters.length+' · Keep this tab open'
    buffer.className='story-frame'
    stamp(buffer,slide)
    try{
      if(slide.shot)movie=screenPlay(view,buffer,slide.shot,next,()=>{},null,null,{muted:true})
    }catch(e){return fail(e)}
    start=performance.now()
    raf=requestAnimationFrame(render)
  }
  try{
    recorder=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:5400000})
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onerror=fail
    recorder.onstop=()=>{
      release()
      if(aborted)return
      if(!chunks.length)return fail('Empty video')
      url=URL.createObjectURL(new Blob(chunks,{type:format}))
      const link=document.createElement('a')
      link.href=url;link.download='State-League-'+year+'.'+(format.includes('mp4')?'mp4':'webm')
      link.textContent='Save season trailer'
      link.style.cssText='color:#ccf84e;font-size:20px;font-weight:800;padding:10px'
      footer.replaceChildren(link)
    }
    recorder.start(1000);next()
  }catch(e){fail(e)}
}

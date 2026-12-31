// Browser-only harness. It renders the actual production scene and editor,
// but never starts the game loop, audio, or personal roster loader.
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import '../src/style.css'
import {teams,makeRoster} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {Vector3} from 'three'
import {View} from '../src/view.js'
import {openSettings} from '../src/settings.js'
import {rosterFor} from '../src/rosters.js'

const options={away:teams[1],home:teams[46],user:0,level:0,innings:9,time:0}
const ui=document.querySelector('#interface')
let view,game

export async function setup(){
  const fonts=Array.from(document.fonts)
  await Promise.all(fonts.map(font=>font.load()))
  await document.fonts.ready
  for(const club of [options.home,options.away]){
    const defaults=makeRoster(club.rosterSeed,16)
    if(rosterFor(club).some((p,i)=>p.name!==defaults[i].name))throw Error('Expected the built-in roster')
  }
  view=new View(document.querySelector('canvas'))
  view.setPark(options.home,options.time)
  game=new Game(options,()=>{})
  game.deliver()
  game.age=game.pitch.wind*.43
  view.park.userData.board(game,'')
  await view.park.userData.boardReady()
}

export function render(){
  view.render(game,4.5,1/60)
}

export function editor(){
  openSettings(ui,{
    club:options.home,
    onExit:()=>ui.replaceChildren(),
    audio:{volume:.5,stop(){},tracks:[],trackFor:()=>'',hasUpload:async()=>false}
  })
}

export async function benchmark(samples){
  const {renderer}=view
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
  const device=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  // Sample wall-clock intervals between animation frames, not just JS time.
  // A fixed simulation step prevents slow software GPUs changing scene detail.
  const rows=[],warm=4
  let last=await frame()
  for(let i=0;i<samples+warm;i++){
    const start=performance.now()
    game.age=game.pitch.wind*((i%32)/32)
    view.render(game,4+i/60,1/60)
    const submit=performance.now()-start
    const next=await frame()
    if(i>=warm)rows.push({ms:next-last,submit})
    last=next
  }
  if(gl.isContextLost())throw Error('WebGL context lost during performance sample')
  const {calls,triangles}=renderer.info.render
  const {geometries,textures}=renderer.info.memory
  return {device,rows,calls,triangles,geometries,textures}
}


// Each park starts with its own random stream, independent of test order.
// Use an identical lens at every park so a moved wall or skyline is visible.
export const parks=teams.map(t=>t.id)
export async function stadium(index,width=128){
  const club=teams[index]
  let seed=729+index
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  view.setPark(club,index%3)
  await view.park.userData.boardReady()
  const shot=()=>[new Vector3(0,14,6),new Vector3(0,9,-90),54]
  view.render(null,7,0,0,shot)
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=width*9/16
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(view.renderer.domElement,0,0,canvas.width,canvas.height)
  if(width>=288){
    ctx.fillStyle='#112233';ctx.fillRect(0,0,31,18)
    ctx.fillStyle='white';ctx.font='bold 13px sans-serif';ctx.fillText(club.id,5,14)
  }
  return canvas.toDataURL().split(',')[1]
}

// Exercise both directions of the gameplay camera, including a real return
// to play after a replay. Timings include asset creation in the cold frame.
export async function livePark(index){
  const home=teams[index],away=teams[(index+5)%teams.length]
  let seed=729+index
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const g=new Game({...options,home,away,time:index%3,user:index%2},()=>{})
  view.configure({quality:'Auto'})
  view.setPark(home,g.opts.time)
  g.prepare()
  view.park.userData.board(g,'')
  await view.park.userData.boardReady()
  const keys=new Set(),tick=()=>{g.tick(1/120,keys);g.tick(1/120,keys)}
  const times=[],frame=async(sample=g)=>{
    const t=performance.now()
    view.render(sample,sample.time,1/60)
    const stats=view.renderer.info.render
    if(!stats.triangles||view.renderer.getContext().isContextLost()||
      !view.camera.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid view in '+home.id)
    times.push(performance.now()-t)
    await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  for(let i=0;i<18;i++){g.age=g.time=i/10;await frame()}
  if(!view.fieldPrepared||view.renderer.getScissorTest()||view.fielders[0].heldBall?.visible)
    throw Error('Field warm-up leaked into the first pitch in '+home.id)
  g.deliver()
  for(let i=0;i<8;i++){
    g.age=(g.pitch.wind+g.pitch.travel)*i/8
    g.time=1.8+g.age
    await frame()
  }
  const field=view.fielders[0],runner=view.runners[0]
  g.ball=[0,1,0]
  g.startPlay(index%2?.36:-.36,41,25,.86)
  for(let i=0;i<15;i++){
    for(let j=0;j<4;j++)tick()
    await frame()
  }
  if(!g.active)throw Error('Expected live flight in '+home.id)
  const sample=Object.assign(Object.create(g),{cameraId:{},rosterGame:g.cameraId,replay:true,replaySeek:true})
  await frame(sample)
  await frame()
  if(view.fielders[0]!==field)throw Error('Rebuilt the same pitcher on replay')
  if(view.runners[0]!==runner)throw Error('Rebuilt the same batter-runner on replay')
  const firstCutMs=+times[28].toFixed(2),replayMs=+times.at(-2).toFixed(2)
  const cold=times.shift(),live=times.slice(17).sort((a,b)=>a-b)
  return {club:home.id,cold:Math.round(cold),frames:times.length+1,
    firstCutMs,replayMs,p95SubmitMs:+live[Math.ceil(live.length*.95)-1].toFixed(2),...view.renderer.info.memory}
}

export async function gameMemory(index){
  const home=teams[index],away=teams[(index+5)%teams.length]
  let seed=729+index
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  view.setPark(home,options.time)
  game=new Game({...options,home,away},()=>{})
  game.deliver()
  game.age=game.pitch.wind*.43
  view.park.userData.board(game,'')
  await view.park.userData.boardReady()
  render()
  await new Promise(resolve=>requestAnimationFrame(resolve))
  render()
  if(view.renderer.getContext().isContextLost())throw Error('WebGL context lost between games')
  const {geometries,textures}=view.renderer.info.memory
  return {club:home.id,geometries,textures,programs:view.renderer.info.programs.length}
}

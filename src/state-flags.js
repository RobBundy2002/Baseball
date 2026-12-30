// State artwork from https://flagpedia.net/download/api (FlagCDN, w160/us-xx.png).
// The local bundle stores width, height and deflated RGBA for each state.
// Synchronous decoding keeps the first frame of each jersey complete offline.
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import flags from './data/state-flags.json' with {type:'json'}

function decode(id){
  const [w,h,source]=flags[id]
  const rgba=unzlibSync(Uint8Array.from(atob(source),c=>c.charCodeAt(0)))
  return {w,h,rgba}
}
export function flagCanvas(team){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=192
  if(!Object.hasOwn(flags,team.id))return canvas
  const {w,h,rgba}=decode(team.id)
  const c=canvas.getContext('2d'),x=(192-w)/2,y=Math.floor((192-h)/2)
  const pixels=c.createImageData?.(w,h)
  if(!pixels?.data)return canvas
  pixels.data.set(rgba)
  c.putImageData(pixels,x,y)
  return canvas
}

// The club guide and uniform room use standalone SVGs. Combine each row
// of adjacent pixels with the same color into a single horizontal run.
const patches=new Map()
export function flagPatch(team){
  if(!Object.hasOwn(flags,team.id))return ''
  if(patches.has(team.id))return patches.get(team.id)
  const {w,h,rgba}=decode(team.id),runs=new Map()
  const view=new DataView(rgba.buffer,rgba.byteOffset,rgba.byteLength)
  for(let y=0;y<h;y++){
    for(let x=0;x<w;){
      const first=x,color=view.getUint32((y*w+x)*4)
      while(++x<w&&view.getUint32((y*w+x)*4)===color){}
      if(color&255)runs.set(color,(runs.get(color)||'')+'M'+first+' '+y+'h'+(x-first)+'v1h-'+(x-first)+'Z')
    }
  }
  const art=Array.from(runs,([c,d])=>'<path fill="#'+c.toString(16).padStart(8,'0')+'" d="'+d+'"/>').join('')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="'+team.id+' state flag"><g shape-rendering="crispEdges" transform="translate(4 '+(100-h*.6)+') scale(1.2)">'+art+'</g></svg>'
  patches.set(team.id,svg)
  return svg
}

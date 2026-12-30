import {flagCanvas} from './state-flags.js'
import {capMark,stateMark} from './club-type.js'
import {logo,crest,wordmark} from './art.js'

// Bake the same paths used on the team cards into the uniform textures.
// Synchronous rasterization keeps the first frame and editor thumbnail in sync.
const art=new Map()
function stamp(svg,width,height){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const c=canvas.getContext('2d')
  const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
  const box=root.viewBox.baseVal
  c.scale(width/box.width,height/box.height)
  c.lineJoin='round'
  function draw(node){
    c.save()
    const m=node.transform?.baseVal.consolidate()?.matrix
    if(m)c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
    if(node.localName==='path'){
      const path=new Path2D(node.getAttribute('d'))
      c.fillStyle=node.getAttribute('fill')
      c.fill(path,node.getAttribute('fill-rule')||'nonzero')
      const w=Number(node.getAttribute('stroke-width'))
      if(w>0){
        c.strokeStyle=node.getAttribute('stroke')
        c.lineWidth=w
        c.stroke(path)
      }
    }else for(const child of node.children)draw(child)
    c.restore()
  }
  draw(root)
  return canvas
}
export function uniformArt(team){
  const key=[team.id,team.mascot,team.primary,team.secondary,team.nickname].join('/')
  if(!art.has(key)){
    // Small bounded cache keeps replay cuts cheap without retaining every club.
    if(art.size>=8)art.delete(art.keys().next().value)
    art.set(key,{
      mascot:stamp(logo(team),256,256),
      shield:stamp(crest(team),192,192),
      cap:stamp(capMark(team),384,384),
      state:stamp(stateMark(team),192,192),
      flag:flagCanvas(team),
      lettering:stamp(wordmark(team),1024,256)
    })
  }
  return art.get(key)
}

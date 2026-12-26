// Source https://github.com/visualizevalue/headshots (CC0 1.0)
// Snapshot 21f916173b6c844c52ccb3ac76e7d7b44de87c3e
// Run node scripts/face-atlas.mjs /path/to/headshots/full
// Only sample surface colours for fictional players. No personal data input.
import fs from 'node:fs'
import path from 'node:path'
import {PNG} from 'pngjs'

// Landmarks in the 256px previews: eye centers, nose tip, lip line and chin.
// Omit three-quarter views where one cheek is largely hidden.
const faces=[
  [1,101,94,152,92,126,122,126,143,178],
  [2,100,96,142,95,121,125,123,141,177],
  [3,94,101,137,95,114,123,120,143,181],
  [5,103,105,144,104,124,127,125,146,179],
  [6,105,102,149,101,127,131,129,149,183],
  [8,99,101,154,99,127,140,128,165,209],
  [15,99,108,141,100,118,130,127,150,189],
  [17,104,98,142,88,126,119,133,136,167],
  [4,114,76,149,80,129,100,128,114,136],
  [9,104,92,154,90,129,121,131,139,170],
  [10,104,88,143,87,119,110,123,125,151],
  [11,106,79,146,79,126,102,126,117,143],
  [12,101,103,148,103,125,131,125,148,179],
  [13,110,81,146,74,131,99,134,113,137]
]
const w=240,h=228
const out=Buffer.alloc(faces.length*w*h*3)
let k=0
if(!process.argv[2])throw Error('Provide the full/ directory of the CC0 headshots collection')
for(const [id,lx,ly,rx,ry,nx,ny,mx,my,end] of faces){
  const png=PNG.sync.read(fs.readFileSync(path.join(process.argv[2],String(id).padStart(2,'0')+'.png')))
  const dx=(rx-lx)/84,dy=(ry-ly)/84
  const anchors=[[0,(lx+rx)/2,(ly+ry)/2],[46,nx,ny],[85,mx,my],[151,mx+(mx-nx)*.45,end]]
  for(let j=0;j<h;j++){
    const y=j*195/(h-1)-44
    let s=1
    while(s<3&&anchors[s][0]<y)s++
    const [ya,xa,ta]=anchors[s-1],[yb,xb,tb]=anchors[s]
    const t=(y-ya)/(yb-ya)
    for(let i=0;i<w;i++){
      const x=i*208/(w-1)-104
      const u=xa+(xb-xa)*t+dx*x
      const v=ta+(tb-ta)*t+dy*x
      const px=u*png.width/256,py=v*png.height/256
      const a=Math.floor(px),b=Math.floor(py),du=px-a,dv=py-b
      const p=4*(b*png.width+a),q=p+4*png.width
      for(let c=0;c<3;c++){
        const top=png.data[p+c]*(1-du)+png.data[p+c+4]*du
        const low=png.data[q+c]*(1-du)+png.data[q+c+4]*du
        out[k++]=Math.round(top*(1-dv)+low*dv)
      }
    }
  }
}
fs.writeFileSync(new URL('../src/data/league-faces.bin',import.meta.url),out)

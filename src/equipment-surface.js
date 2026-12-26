import * as T from 'three'

// Linear data. R carries height for the bump shader and G carries roughness.
// Share a fixed set of tiles across all players and uniform colours.
const tiles=new Map()
const {sin,cos,PI}=Math
const {smoothstep,clamp}=T.MathUtils
const tau=PI*2
function fleck(x,y){
  let k=Math.imul(x,374761393)+Math.imul(y,668265263)
  k=Math.imul(k^(k>>>13),1274126177)
  return ((k^(k>>>16))>>>0)/4294967296
}

// The bat unwrap runs from knob to cup. Match the irregular pine tar
// boundary in the albedo, relief and reflectance maps.
export function resin(u,v,i,j){
  const edge=.423+.024*sin(u*tau*4)+.012*sin(u*tau*15)+.041*(fleck(i>>2,j>>3)-.5)
  const residue=.54+.34*fleck(i,j)+.12*sin(tau*(u*19+v*.48))
  return smoothstep(v,.213,.266)*(1-smoothstep(v,edge-.096,edge))*residue
}

export function stainHandle(context){
  const start=552,rows=260
  const patch=context.getImageData(0,start,256,rows)
  for(let j=0;j<rows;j++)for(let i=0;i<256;i++){
    const y=1023-start-j
    const amount=resin((i+.5)/256,(y+.5)/1024,i,y)
    const k=(j*256+i)*4
    patch.data[k]*=1-.65*amount
    patch.data[k+1]*=1-.81*amount
    patch.data[k+2]*=1-.88*amount
  }
  context.putImageData(patch,0,start)
}

function tile(kind){
  if(tiles.has(kind))return tiles.get(kind)
  const bat=kind==='bat',cloth=kind==='cloth'
  const w=256,h=bat?1024:256
  const data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w,v=(j+.5)/h,n=fleck(i,j)-.5
    let height,roughness
    if(cloth){
      const warp=sin(tau*u*64),weft=cos(tau*v*64)
      const thread=warp*weft+.32*cos(tau*(u+v)*32)
      height=.5+.24*thread+.13*n
      roughness=.875+.062*thread+.09*n
    }else if(bat){
      const pitch=resin(u,v,i,j)
      const grain=sin(tau*29*u+.64*sin(19*v)+.8*cos(7*u*tau+v))
      const tape=1-smoothstep(v,.23,.26)
      height=.34+.04*grain+.06*n+.47*pitch+.14*tape*sin(tau*(v*78-u))
      roughness=.405+.043*grain+.055*n+.33*tape-.21*pitch
    }else{
      const pore=fleck(i>>1,j>>1)-.5
      const crease=Math.pow(.5+.5*sin(tau*(v*6+u*3)+sin(12*PI*u)),9)
      height=.55+.31*n+.28*pore-.18*crease
      roughness=.58+.17*n+.14*pore+.11*crease-.15*smoothstep(sin(tau*u)*sin(tau*v),.2,.98)
    }
    const k=4*(j*w+i)
    data[k]=Math.round(255*clamp(height,0,1))
    data[k+1]=Math.round(255*clamp(roughness,0,1))
    data[k+3]=255
  }
  const texture=new T.DataTexture(data,w,h)
  texture.name=kind+' relief and roughness'
  texture.wrapS=T.RepeatWrapping
  texture.wrapT=bat?T.ClampToEdgeWrapping:T.RepeatWrapping
  if(cloth)texture.repeat.set(5,4)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.needsUpdate=true
  tiles.set(kind,texture)
  return texture
}

export function equipmentMaterial(kind,map=null){
  const texture=tile(kind)
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,roughnessMap:texture,
    bumpMap:texture,bumpScale:kind==='cloth'?.00014:kind==='leather'?.00031:.00021})
}

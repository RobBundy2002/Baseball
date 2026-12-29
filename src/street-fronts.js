import * as T from 'three'
import {canvasTex,random} from './ground.js'

// One atlas and one mesh for the entire shopping district. Each column has
// its own masonry, lit rooms and ground floor display. UVs face the street.
export function streetFronts(scene,team,colors,palette,night,sunset,resolution=2048){
  const rand=random(team.seed+7021)
  const pos=[],uv=[],indices=[]
  const texture=canvasTex(resolution,resolution,c=>{
    c.scale(resolution/2048,resolution/2048)
    function rect(x,y,w,h,color){
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    function wash(x,y,w,h,a,b){
      const grad=c.createLinearGradient(0,y,0,y+h)
      grad.addColorStop(0,a);grad.addColorStop(1,b)
      rect(x,y,w,h,grad)
    }
    const stone='#e5d7be',ink='#192330',shade='#0f1928',lit='#fff4cc'
    for(let i=0;i<32;i++){
      c.save();c.translate(i%4*512,Math.floor(i/4)*256)
      c.beginPath();c.rect(0,0,512,256);c.clip()
      const id=i%8,shop=i<8,office=i>=24
      const modern=office||palette==='glass'&&id%2===0
      const color=colors[id%colors.length]
      const brick=['iron','brick','north'].includes(palette)||id===3||id===6
      const base=night?'#243144':sunset?'#c69877':'#b8d5e3'
      // Staggered masonry and shadow beneath each floor line.
      rect(0,0,512,256,color)
      if(!modern){
        const row=brick?9:32
        for(let j=0;j<256;j+=row)for(let k=-row*3;k<512;k+=row*3){
          c.globalAlpha=rand()*.14+.045
          rect(k+(j/row%2)*row*1.5,j,row*3-1,row-1,rand()<.67?'#401f13':'white')
        }
        c.globalAlpha=1
      }
      const cols=shop?5:modern?7:id%3===0?4:3
      const step=490/cols,width=step*(shop?.98:modern?.97:id%2?.72:.61)
      for(let j=0;j<cols;j++){
        const x=11+(j+.5)*step-width/2,y=shop?18:modern?11:40
        const door=shop&&j===(id%2?1:2)
        const h=door?238:shop?209:modern?213:166
        const warm=shop||rand()<(night?.48:sunset?.24:.07)
        if(!modern&&!shop){
          rect(x-8,y-10,width+16,h+18,'#442f2a88')
          rect(x-9,y-12,width+18,10,stone)
          rect(x-10,y+h+3,width+20,9,stone)
          wash(x-6,y+h+12,width+17,21,'#26130e69','#28191b00')
        }
        rect(x-3,y-3,width+6,h+6,ink)
        wash(x+2,y+2,width-4,h-4,warm?(night?'#f9c074':'#977759'):base,warm?'#633824':shade)
        c.save()
        c.beginPath();c.rect(x+2,y+2,width-4,h-4);c.clip()
        if(shop){
          // Recessed entry, pendant lamps, display cases and merchandise.
          rect(x,y,width,37,'#261e1c')
          rect(x+5,y+37,width-10,10,'#be8352')
          if(!door){
            for(let k=0;k<3;k++){
              const row=116+k*37
              rect(x+7,row,width-15,5,shade)
              for(let n=0;n<9;n++){
                const size=8+rand()*20
                rect(x+8+n*8,row-size,6,size,['#d9a04f','#865042','#214744','#ded7ba','#532d27'][Math.floor(5*rand())])
              }
            }
            rect(x,198,width,34,'#35251e')
            rect(x+width/2,0,2,70,ink)
            const glow=c.createRadialGradient(x+width/2,76,2,x+width/2,76,48)
            glow.addColorStop(0,'#fff2b9');glow.addColorStop(1,'#ffb44100')
            rect(x,30,width,100,glow)
            rect(x+width/2-10,68,21,6,lit)
          }else{
            rect(x,40,width,220,'#131d23b3')
            rect(x+20,112,width-40,28,stone)
            c.fillStyle=ink;c.font='bold 14px sans-serif';c.textAlign='center'
            c.fillText('OPEN',x+width/2,131)
            rect(x+10,143,4,45,'#e8c992')
          }
        }else{
          const blinds=rand()*.66
          rect(x,y,width,blinds*h,warm?'#917354':'#1b283e80')
          for(let a=4;a<h*blinds;a+=7)rect(x,y+a,width,1,'#fff9ce60')
          if(warm){
            rect(x+width*.23,y+h*.45,width*.54,4,lit)
            for(let n=0;n<6;n++)rect(x+rand()*width,y+h*(.65+rand()*.28),width*.21,h*.4,'#302729a1')
          }
        }
        // Opposite rooftops and sky reflected across the pane.
        c.globalAlpha=night?.13:shop?.34:.45
        wash(x,y,width,h,base,'#2e3d49')
        for(let n=0;n<5;n++)rect(x+n*width/5,y+h*(.39+.32*rand()),width/5+1,h,shade)
        c.globalAlpha=1
        c.transform(1,0,-.26,1,0,0)
        rect(x+45,y,width*.21,h,'#ffffff12')
        c.restore()
        rect(x,y+h*(shop?.2:.42),width,4,ink)
        if(!shop&&!modern)rect(x+width/2-2,y,4,h,ink)
      }
      if(!modern&&!shop)rect(0,243,512,8,'#e1ceb293')
      wash(0,0,512,shop?75:41,'#130f1b90','#100d1400')
      if(night&&!modern)rect(0,0,512,256,shop?'#0e19351f':'#0b102d50')
      c.restore()
    }
  })
  function face(tile,x,y,z,w,h,yaw=0){
    const start=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(u-.5)*w
      pos.push(x+Math.cos(yaw)*dx,y+(v-.5)*h,z-Math.sin(yaw)*dx)
      uv.push((tile%4*512+3+506*u)/2048,1-(Math.floor(tile/4)*256+253-250*v)/2048)
    }
    indices.push(start,start+1,start+2,start,start+2,start+3)
  }
  // Wrap all four elevations. The same world-space floor spacing is used
  // on the park approach, upper floors, and distant cross streets.
  function block(x,z,w,h,d,seed,base=0,retail=false){
    const floors=Math.max(1,Math.round((h-base)/3.1)),step=(h-base)/floors
    for(let j=0;j<floors;j++){
      const code=(Math.abs(seed)+j*3)%8
      const tile=retail&&j===0?code:h>24||palette==='glass'?24+code:8+Math.abs(seed)%8+j%2*8
      const y=base+step*(j+.5)
      for(const side of [-1,1]){
        face(tile,x,y,z+side*(d*.5+.045),w-.08,step,side===1?0:Math.PI)
        face(tile,x+side*(w*.5+.045),y,z,d-.08,step,side*Math.PI/2)
      }
    }
  }
  function finish(){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.setIndex(indices);geom.computeVertexNormals()
    const material=new T.MeshLambertMaterial({map:texture,emissiveMap:texture,
      emissive:0xffffff,emissiveIntensity:night?.62:.13})
    const mesh=new T.Mesh(geom,material)
    mesh.name='Shopfronts and skyline windows'
    scene.add(mesh)
  }
  return {face,block,finish}
}

// Crossed leaf clusters give each crown a broken silhouette when viewed
// from the sidewalk, the parade float or the rising broadcast camera.
export function foliageMaterial(){
  const rand=random(516)
  const map=canvasTex(256,256,c=>{
    for(let i=0;i<1450;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand())*(88+21*Math.cos(a*5)+rand()*12)
      const x=128+r*Math.cos(a),y=128+r*Math.sin(a)
      const tone=Math.round(208+rand()*45-y*.28)
      c.fillStyle='rgb('+tone+','+tone+','+tone+')'
      c.beginPath();c.ellipse(x,y,4+rand()*8,3+rand()*5,a,0,Math.PI*2);c.fill()
    }
  })
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.42})
}

export function haloMaterial(){
  const map=canvasTex(128,128,c=>{
    const f=c.createRadialGradient(64,64,0,64,64,64)
    for(const [at,a] of [[0,1],[.09,.7],[.28,.26],[.6,.06],[1,0]])f.addColorStop(at,'rgba(255,255,255,'+a+')')
    c.fillStyle=f;c.fillRect(0,0,128,128)
  })
  return new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
}

import * as T from 'three'

// A fluted volcanic cone with a recessed caldera. The Honolulu shoreline
// and the lower Diamond Head ridge are separate foreground layers.
export function volcano(root,night){
  const core=root.userData.caldera=new T.Mesh(new T.SphereGeometry(1,32,12),
    new T.MeshBasicMaterial({color:0xff5610,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  core.scale.set(24,7,16);core.position.set(23,65,-268);core.visible=false;root.add(core)
  const xyz=[],colors=[],indices=[],n=144
  const rings=[[146,-6,0x204e42],[119,8,0x275843],[88,22,0x294e3e],
    [65,36,0x3a5043],[46,51,0x524947],[32,66,0x514140],[23,76,0x493536],
    [20,77,0x843e30],[17,74,0xe75221],[12,68,0xff9a28],[0,68,0xf04a21]]
  for(const [j,[r,h,tint]] of rings.entries())for(let k=0;k<n;k++){
    const a=k*2*Math.PI/n,b=a+.11*Math.sin(j*.54+a*5)
    const ridge=Math.cos(17*b)*.45+Math.cos(33*b)*.35+Math.sin(7*b)
    const radius=r*(1+.043*ridge+.061*Math.sin(a*3))
    const height=h+Math.min(1,r/16)*(ridge*1.52+Math.sin(4*a)*1.1)
    xyz.push(23+radius*Math.sin(a),height*.86,-268+.64*radius*Math.cos(a))
    const color=new T.Color(tint).multiplyScalar(.91+ridge*.125)
    if(j>=3&&j<=7&&Math.cos(17*b)>.91&&Math.sin(a*5+.9)>.48)
      color.lerp(new T.Color('#ff661d'),(night?1:.64)*(j-2)/5)
    colors.push(...color.toArray())
    const l=j*n+k,m=j*n+(k+1)%n
    if(j)indices.push(l-n,m-n,l,m-n,m,l)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  root.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}

// Buffalo City Hall stays in left. The two downstate silhouettes form a
// statewide panorama in the gaps on either side of the main board.
export function newYork(root,{box,put,beam,cylinder,night}){
  const x=54,z=-175
  // The pedestal and lower stories sit behind the seating bowl.
  const lower=16
  const stone='#cabda5',steel='#5c6977',glass=night?'#ffdb91':'#334e66'
  for(const [base,top,w] of [[0,16,27],[16,21,21],[21,39,15],[39,44,12],[44,47,9]]){
    const y=(base+top)/2-lower,h=top-base
    box(stone,x,y,z,w,h,w*.8)
    for(let i=-Math.floor(w/3.5);i<=Math.floor(w/3.5);i++){
      box(steel,x+i*1.44,y,z+w*.4+.04,.91,h-.4,.16)
      for(let j=base+1;j<top;j+=1.86){
        if(!night||Math.cos(i*5+j*4)<.35)put('lit',glass,x+i*1.44,j-lower,z+w*.4+.17,.67,1.12,.18)
      }
    }
    box(steel,x,top-lower,z,w+.48,.5,w*.84)
  }
  for(const [y,h,w] of [[48,3,6],[51,4,3.2],[54,4,1.5],[57,4,.48]])cylinder(stone,x,y-lower,z,w,h)
  put('globe','#ed503b',x,59-lower,z,.87,.87,.87)
  if(night){
    for(const [y,w] of [[44,12],[47,9],[50,4.8]])put('lit','#b8d3ff',x,y-lower,z+w*.425,w,.36,.29)
    put('lit','#ff5839',x,59-lower,z+.4,.65,.66,.48)
  }
  const X=-40,Z=-173,patina='#60ad99',dark='#357970',pale='#a1d1b1'
  const P=(x,y,z=0)=>[X+x,y-19,Z+z]
  for(const [base,h,w] of [[0,14,21],[14,2,17],[16,7,14],[23,1.5,16],[24.5,2,12]]){
    box('#b79e7b',...P(0,base+h/2),w,h,w)
    box('#dfcbaa',...P(0,base+h),w+.5,.42,w+.5)
  }
  for(let i=-2;i<=2;i++)box(steel,...P(i*2.42,20,7.1),1.5,3.8,.3)
  // Offset rings give the robe weight over the planted leg.
  const robe=[],faces=[],n=48
  for(const [j,[y,dx,w,d]] of [[26,0,6.2,4],[30,.3,5.4,3.7],[35,-.4,4,3.1],
    [38,-.9,3.8,3.4],[41,0,4.5,3.4],[44,-.3,5,3],[45,0,2,2.2]].entries()){
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,f=1+.1*Math.cos(a*12+j*.42)
      robe.push(...P(dx+f*w*Math.sin(a),y,f*d*Math.cos(a)))
      const l=j*n+i,m=j*n+(i+1)%n
      if(j)faces.push(l-n,m-n,l,m-n,m,l)
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(robe,3));mesh.setIndex(faces)
  root.add(new T.Mesh(mesh,new T.MeshLambertMaterial({color:patina,flatShading:true,side:T.DoubleSide})))
  const line=(c,a,b,r)=>beam(c,P(...a),P(...b),r)
  for(let i=0;i<5;i++)line(i%2?dark:pale,[-4,43-i*.57,2],[3.7,38-i*.87,2.7],.44)
  line(patina,[-3,43],[-6.6,47],3.45)
  line(patina,[-6.6,46.5],[-8,55],1.98)
  line(dark,[3.8,43],[5,38],3.1)
  box(dark,...P(4.4,41.5,2.6),3.5,7,1.3,-.14,0,-.37)
  line(patina,[5.4,38,1.3],[3.6,40,3.7],1.86)
  cylinder(patina,...P(0,45.4),2.9,3)
  put('globe',patina,...P(0,48),5.6,6.35,5)
  put('rock',patina,...P(-.22,47.6,2.45),.9,1.75,1.05)
  cylinder(dark,...P(0,49.25),6.26,1.23)
  for(let i=-3;i<=3;i++){
    const a=i*.495
    const p=r=>[r*Math.sin(a),49+r*Math.cos(a)]
    line(patina,p(2.6),p(4.5),.62)
    line(patina,p(4.4),p(6.85),.28)
  }
  cylinder(dark,...P(-8,55),1.32,6)
  cylinder(patina,...P(-8,57.7),4.17,.84)
  if(night)put('lit','#ffde7e',...P(-8,59.48,1.1),1.26,2.31,.62)
  put('globe','#ffc239',...P(-8,59.46),2.65,3.28,2.6)
  put('spire','#ff9f21',...P(-8.33,61),2.38,3.62,2.38,0,0,.35)
}

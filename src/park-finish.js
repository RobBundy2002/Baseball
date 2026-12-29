import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {bases,canvasTex,random} from './ground.js'

// One curved shell per seat, including the seats vacated as attendance changes.
// Split the bowl into sectors for frustum culling from the plate and dugouts.
export function bowlSeats(root,team,color){
  const sectors=Array.from({length:8},()=>[])
  const base=new T.Color(color),club=new T.Color(team.primary)
  const colors=[base,base.clone().lerp(club,.35),base.clone().multiplyScalar(.72),
    base.clone().lerp(new T.Color('#c9d2d3'),.095)]
  const vertex=[],shade=[],indices=[]
  for(const [h,z,w,curve,light,round] of [
    [.19,.19,.25,.012,.78,0],[.22,-.19,.26,.014,.47,0],
    [.64,-.245,.269,.064,1,0],[.727,-.24,.235,.06,1.52,.047]
  ]){
    for(const t of [-1,0,1]){
      vertex.push(t*w,h-t*t*round,z+t*t*curve)
      shade.push(light,light,light)
      const k=vertex.length/3-1
      if(k>2&&t!==-1)indices.push(k-4,k-3,k,k-4,k,k-1)
    }
  }
  function add([x,y,z],yaw,row,section,column,upper){
    const index=Math.floor((Math.atan2(x,z+44)+Math.PI)*4/Math.PI)%8
    const band=(row+team.seed)%8===0
    const tone=band?3:(column*37+section*13+row)%11===0?2:upper?1:0
    sectors[index].push(x,y,z,yaw,tone)
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertex,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    const matrix=new T.Matrix4()
    for(const sector of sectors){
      if(!sector.length)continue
      const mesh=new T.InstancedMesh(geometry,material,sector.length/5)
      for(let i=0;i<sector.length;i+=5){
        matrix.makeRotationY(sector[i+3]).setPosition(sector[i],sector[i+1],sector[i+2])
        mesh.setMatrixAt(i/5,matrix)
        mesh.setColorAt(i/5,colors[sector[i+4]])
      }
      mesh.name='Contoured grandstand seats'
      root.add(mesh)
    }
  }
  return {add,finish}
}

// Rounded piping, folds, contact shadows and fine pebbling on the vinyl.
// The existing pressure uniform still displaces the surface on impact.
export function wallVinyl(pressure,color,seed){
  const rng=random(seed+438)
  const grain=canvasTex(256,256,c=>{
    const pixels=c.createImageData(256,256)
    for(let k=0;k<pixels.data.length;k+=4){
      const v=205+50*rng()
      pixels.data.set([v,v,v,255],k)
    }
    c.putImageData(pixels,0,0)
  })
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  const material=new T.MeshLambertMaterial({map:grain,color,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.uniforms.padPressure=pressure
    shader.vertexShader='uniform vec4 padPressure; varying float indent;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      indent=padPressure.w*(1.-smoothstep(.035,.56,distance(position,padPressure.xyz)));
      transformed.xz+=normalize(position.xz)*indent*.128;
    `)
    shader.fragmentShader='varying float indent;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      float u=fract(p.x),edge=min(u,1.-u);
      float aa=clamp(fwidth(p.x),.001,.25);
      float lip=1.-smoothstep(.0,.04+aa,edge);
      float bevel=smoothstep(.0,.052+aa,edge);
      float sheen=.18*(1.-smoothstep(.0,.08+aa,abs(u-.08)));
      float panelTone=fract(sin(floor(p.x)*32.62)*971.16);
      float fleck=texture2D(map,p*vec2(2.,5.)).r;
      float creases=sin(p.y*72.+sin(p.x*42.)*1.7)*lip;
      float rim=smoothstep(.0,.13,min(p.y,1.-p.y));
      float highlight=.19*exp(-45.*abs(p.y-.94));
      diffuseColor.rgb*= (.88+.15*panelTone+sheen+highlight+.065*creases)
        *(.72+.28*rim)*(.62+.38*bevel)*(.67+.43*fleck)*(1.-.35*indent);
    `)
  }
  return material
}

export function diamondHardware(root,team){
  const rand=random(team.seed+334)
  const surface=canvasTex(256,256,c=>{
    c.fillStyle='#fcf7e6';c.fillRect(0,0,256,256)
    c.strokeStyle='#98865e45';c.lineWidth=1.6
    for(let i=-256;i<512;i+=9){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+256,256)
      c.moveTo(i,0);c.lineTo(i-256,256);c.stroke()
    }
    c.lineWidth=3;c.strokeRect(9,9,238,238)
    for(let i=0;i<840;i++){
      c.fillStyle=i%3?'#94603c1e':'#c7763c38'
      c.fillRect(rand()*256,rand()*256,rand()*5,rand()*6)
    }
  })
  const bags=new T.InstancedMesh(new RoundedBoxGeometry(.51,.114,.51,2,.043),
    new T.MeshStandardMaterial({map:surface,roughness:.81}),3)
  const matrix=new T.Matrix4().makeRotationY(Math.PI/4)
  for(let i=1;i<=3;i++)bags.setMatrixAt(i-1,matrix.setPosition(bases[i][0],.055,bases[i][1]))
  bags.name='Quilted base bags'
  root.add(bags)
}

// Shared, opaque curtain wall. Reflected sky, horizon and lit interior bays
// respond to the eye direction without a second render of the ballpark.
export function parkGlass(root,sky){
  const xyz=[],indices=[],uv=[],tints=[],tint=new T.Color()
  function pane(c,a,b,d,e){
    const n=xyz.length/3
    xyz.push(...a,...b,...d,...e)
    tint.set(c)
    for(let j=0;j<4;j++)tints.push(tint.r,tint.g,tint.b)
    uv.push(0,0,1,0,1,1,0,1)
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  function front(c,x,y,z,w,h){
    pane(c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z])
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const {hi,lo,night,sun}=sky.material.uniforms
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,uniforms:{hi,lo,night,sun},
      vertexShader:`
        varying vec3 n,p,tint;
        varying vec2 st;
        void main(){
          n=mat3(modelMatrix)*normal;
          p=(modelMatrix*vec4(position,1.)).xyz;
          st=uv;tint=color;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 n,p,tint;
        varying vec2 st;
        uniform vec3 hi,lo,sun;
        uniform float night;
        void main(){
          vec3 eye=normalize(cameraPosition-p);
          vec3 ray=reflect(-eye,normalize(n));
          float fres=pow(1.-abs(dot(eye,normalize(n))),3.);
          float x=ray.x*3.2+ray.z*2.+p.x*.018+p.z*.009;
          float skyline=.055+.09*sin(5.*x)+.026*cos(16.*x);
          float horizon=smoothstep(skyline-.018,skyline+.017,ray.y);
          vec3 reflected=mix(vec3(.023,.051,.078),mix(lo,hi,smoothstep(.02,.76,ray.y)),horizon);
          float shine=pow(max(0.,dot(sun,ray)),64.)*(1.-night);
          float gleam=smoothstep(.92,1.,sin(5.*x+ray.y*3.));
          float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
          vec3 room=tint*(.54+.41*st.y+night*.6);
          float blind=smoothstep(.77,.79,st.y);
          room*=1.-blind*.4;
          vec3 col=mix(room,reflected,.24+.33*fres);
          col+=vec3(.54,.72,.81)*(.052*gleam+.21*shine);
          col*=.68+.32*smoothstep(.0,.045,edge);
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Press box, suite and pavilion glazing'
    root.add(mesh)
  }
  return {pane,front,finish}
}

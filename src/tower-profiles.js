import * as T from 'three'

// Share a single mesh of lofted buildings between the low and high cameras.
// Each ring keeps a continuous curtain wall around the corners. The crown
// profile and floor lighting follow the building, independent of view angle.
export function towers(group,light,{box,beam,cylinder,put}){
  const position=[],coord=[],colors=[],indices=[]
  const glass=['#365e76','#527e9a','#33475e','#375569','#4b6972','#486685','#476477']
  const trim='#a3b1b5',iron='#314359'
  function build(x,z,w,h,d,key,base=0){
    const style=Math.abs(key)%7
    const rounded=style===0||style===3||style===5
    const corners=rounded?24:8
    const wall=new T.Color(glass[style]),tint=new T.Color(trim)
    const shift=(style===3?.22:style===4?-.16:0)*w
    const floors=Math.max(2,Math.round((h-base)/3.06))
    const level=(h-base)/floors
    const tilt=style===1||style===5?Math.min(9,(h-base)*.32):0
    const bays=Math.max(16,Math.round((w+d)*.94))
    const outline=[]
    for(let j=0;j<=corners;j++){
      const a=(j%corners)/corners*Math.PI*2
      const curve=u=>Math.sign(u)*Math.abs(u)**(style===0?1:.58)
      const [u,v]=rounded?[curve(Math.cos(a)),curve(Math.sin(a))]:
        [[1,.68],[.68,1],[-.68,1],[-1,.68],[-1,-.68],[-.68,-1],[.68,-1],[1,-.68]][j%8]
      outline.push([u*.5,v*.5])
    }
    function ring(y,scale,slope=0){
      return outline.map(([u,v])=>[x+u*w*scale+shift*(y-base)/(h-base),y+slope*u,z+v*d*scale])
    }
    function skin(a,b,material=wall){
      const start=position.length/3
      for(let j=0;j<=corners;j++){
        for(const p of [a[j],b[j]]){
          position.push(...p)
          colors.push(material.r,material.g,material.b)
          coord.push(j/corners*bays,(p[1]-base)/level,material===wall?style:-1)
        }
        if(j===0)continue
        const k=start+2*j
        indices.push(k-2,k-1,k,k,k-1,k+1)
      }
    }
    let prev=ring(base,1)
    function edge(y,k,slope=0,mat=wall){
      const r=ring(y,k,slope)
      skin(prev,r,mat)
      prev=r
    }
    const cap=style===2||style===6
    if(cap){
      for(const [f,k] of [[.58,.84],[.79,.67],[.92,.51]]){
        const y=base+Math.round(f*floors)*level
        if(y<=prev[0][1]||y>=h-.5)continue
        edge(y,k+.16)
        edge(y+.31,k,0,tint)
      }
    }else if(style===3){
      edge(base+(h-base)*.36,.79)
      edge(base+(h-base)*.74,.91)
    }
    const width=cap?.51:style===4?.62:style===3?1:.95
    edge(h-.44,width,tilt)
    edge(h,width,tilt,tint)
    const top=prev
    edge(h,0,0,new T.Color('#34424c'))
    if(style===2||style===4){
      const crown=Math.min(9,w*.63)
      for(let j=0;j<8;j++){
        const point=top[j]
        beam(trim,point,[x+shift,h+crown,z],.2)
      }
      cylinder(iron,x+shift,h+crown*.65,z,.34,crown*1.45)
      put('lit','#f36f57',x+shift,h+crown*1.38,z,.43,.43,.43)
    }else if(!tilt){
      cylinder(iron,x+shift,h+.7,z,Math.min(d,w)*width*.6,1.35)
      cylinder(trim,x+shift,h+1.42,z,Math.min(d,w)*width*.62,.2)
    }
    if(style===4||style===6)for(let j=0;j<8;j++)beam(trim,ring(base,1)[j],top[j],.17)
  }
  function finish(){
    if(!indices.length)return
    const geo=new T.BufferGeometry()
    for(const [name,data] of [['position',position],['bay',coord],['hue',colors]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{night:light.night,sun:light.sun},
      vertexShader:`attribute vec3 bay,hue;
        varying vec3 tile,paint,orientation,viewDir;
        void main(){
          tile=bay;paint=hue;orientation=normal;
          viewDir=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 tile,paint,orientation,viewDir;
        uniform float night;uniform vec3 sun;
        float noiseAt(vec2 p){
          vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        void main(){
          vec3 n=normalize(orientation),ray=normalize(viewDir);
          float facing=.66+.31*dot(n,sun);
          vec3 c=paint*facing*(1.-.81*night);
          vec2 aa=clamp(fwidth(tile.xy)*.45,.005,.27);
          if(tile.z>=0.){
            float r=noiseAt(floor(tile.xy)+tile.z*7.);
            float lit=smoothstep(.51,.67,r)*max(night,.32*(1.-smoothstep(.09,.42,sun.y)));
            vec2 q=abs(fract(tile.xy)-.5);
            vec2 pane=1.-smoothstep(vec2(.455,.377)-aa,vec2(.455,.377)+aa,q);
            vec3 sky=mix(vec3(.06,.12,.2),vec3(.4,.57,.72),smoothstep(-.27,.29,-ray.y));
            vec3 mirror=reflect(-ray,n);
            float shine=pow(max(0.,dot(mirror,normalize(sun))),18.);
            sky+=mix(vec3(1.,.57,.27),vec3(.79,.88,1.),smoothstep(.09,.43,sun.y))*shine*.66;
            vec3 glass=mix(paint*facing,sky,.41+.18*sin(mirror.x*10.));
            glass*=(.74+.34*r)*(1.-night*.89);
            vec3 glow=mix(vec3(.94,.59,.245),vec3(.49,.78,1.),fract(tile.z*.68));
            c=mix(c*.64,mix(glass,glow*(.38+.44*r),lit),pane.x*pane.y);
            c+=.085*(1.-night)*smoothstep(.44,.5,q.y);
          }
          float haze=smoothstep(100.,390.,length(viewDir))*.48;
          gl_FragColor=vec4(mix(c,mix(vec3(.35,.47,.6),vec3(.016,.025,.062),night),haze),1.);
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.name='Skyline towers'
    group.add(mesh)
  }
  return {build,finish}
}

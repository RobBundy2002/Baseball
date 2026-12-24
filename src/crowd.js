import * as T from 'three'
const easeFoul=t=>Math.max(0,Math.sin(Math.min(1,t/1.45)*Math.PI))

// The lower terrace behind home gets seated figures with jointed arms.
// Grouping the rest by section keeps the cost to nine instanced draws.
export function populate(root,fans,tint,hue){
  const clock={value:0},cheers={value:0}
  const target={value:new T.Vector3()},contact={value:0}
  const crowd=[]
  root.userData.animate=(t,cheer=0,g,economy=false)=>{
    for(const {mesh,detail,simple} of crowd)mesh.geometry=economy?simple:detail
    const dt=Math.max(0,Math.min(.1,t-clock.value))
    clock.value=t
    cheers.value+=(Number(cheer)-cheers.value)*(1-Math.exp(-dt*3.6))
    // The nearest sections stand and track the ball over the railing.
    const play=g?.play,ball=g?.ball
    if(play&&ball&&!play.throw&&play.holder<0&&ball[1]>1.7){
      target.value.set(...ball)
      contact.value=1
    }else if(g?.msg?.includes('Foul')&&g.phase==='result'){
      const side=(g.pitch?.x||0)<0?-1:1
      target.value.set(20*side,4,-2)
      contact.value=easeFoul(g.age)
    }else contact.value=Math.max(0,contact.value-3.2*dt)
  }
  const groups=Array.from({length:9},()=>[])
  for(const fan of fans){
    const [[x,,z],,,,,close]=fan
    const section=Math.floor((Math.atan2(z+45,x)+Math.PI)*4/Math.PI)%8
    groups[close?8:section].push(fan)
  }
  const material=new T.MeshLambertMaterial({vertexColors:true})
  material.onBeforeCompile=shader=>{
    shader.uniforms.stadiumTime=clock
    shader.uniforms.cheers=cheers
    shader.uniforms.hitPoint=target
    shader.uniforms.contactStrength=contact
    shader.vertexShader=`
      attribute vec3 skinTone;
      attribute vec4 headwear;
      attribute vec2 part;
      uniform float stadiumTime, cheers, contactStrength;
      uniform vec3 hitPoint;
    `+shader.vertexShader
      .replace('#include <color_vertex>',`
        vec3 accent=part.y>0.5 ? headwear.rgb : vec3(.019,.033,.065);
        vColor=vec4(instanceColor*color.r + skinTone*color.g + accent*color.b,1.);
      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float phase=dot(instanceMatrix[3].xz,vec2(8.21,17.91));
        float wave=sin(phase+stadiumTime*(1.6+fract(phase)));
        float impulse=max(0.,sin(phase+stadiumTime*6.3));
        vec3 toward=hitPoint-instanceMatrix[3].xyz;
        float reach=contactStrength*(1.-smoothstep(3.,12.,length(toward)));
        float energy=max(reach,cheers*smoothstep(.1,.78,fract(phase*.47)));
        if(part.y>1.5 && headwear.a<.5) transformed=vec3(0.,.951,.036);
        if(part.x!=0.){
          // Pivot around the shoulder. Some fans clap, others reach overhead.
          vec3 shoulder=vec3(part.x*.198,.73,.01);
          vec3 arm=transformed-shoulder;
          float clap=sin(phase+stadiumTime*8.)*.5+.5;
          float rise=mix(energy*(2.08+impulse*.45),1.13+clamp(toward.y*.16,-.45,1.12),reach);
          float bend=.15+clap*.22+rise;
          arm.yz=mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*arm.yz;
          arm.x-=part.x*max(0.,arm.z)*(.28+.31*clap)*(1.-energy);
          arm.x+=part.x*max(0.,arm.y)*energy*.28;
          transformed=shoulder+arm;
        }
        float lift=smoothstep(.15,.74,position.y);
        transformed.y+=(wave*.017+energy*(.19+.16*impulse))*lift;
        transformed.x+=wave*(.033+energy*.034)*lift;
        transformed.z+=.043*lift*sin(phase+stadiumTime*1.27);
        transformed.z+=reach*.27*lift;
        transformed.x+=reach*clamp(dot(toward,instanceMatrix[0].xyz)*.08,-.23,.23)*lift;
        transformed.y+=reach*.22*lift;
      `)
  }
  const caps=[hue,'#0c1d32','#f0e8d2','#183359',hue]
  const hair=['#291d17','#261b16','#7a4930','#623321','#cd9c5c','#a6a4a3','#171418']
  for(const [j,rows] of groups.entries()){
    if(!rows.length)continue
    const geometry=spectator(j===8)
    const mesh=new T.InstancedMesh(geometry,material,rows.length)
    const faces=new T.InstancedBufferAttribute(new Float32Array(rows.length*3),3)
    const hats=new T.InstancedBufferAttribute(new Float32Array(rows.length*4),4)
    geometry.setAttribute('skinTone',faces)
    geometry.setAttribute('headwear',hats)
    const transform=new T.Object3D()
    rows.forEach(([pos,rot,size,shirt,skin],i)=>{
      const phase=pos[0]*12.37+pos[2]*6.85
      const cap=Math.cos(phase*2.4)>.04
      const cloth=cap?caps[i%caps.length]:hair[i%hair.length]
      const hat=tint(cloth)
      hats.setXYZW(i,hat.r,hat.g,hat.b,cap?1:0)
      transform.position.set(...pos)
      transform.scale.set(.96+.105*Math.sin(phase),size,.94)
      transform.rotation.y=rot+Math.sin(i*6.86)*.29
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      mesh.setColorAt(i,tint(shirt))
      const {r,g,b}=tint(skin);faces.setXYZ(i,r,g,b)
    })
    // Small projected crowds share the same instance positions and colors.
    const simple=j===8?spectator(false):terrace()
    simple.setAttribute('skinTone',faces)
    simple.setAttribute('headwear',hats)
    crowd.push({mesh,detail:geometry,simple})
    mesh.addEventListener('dispose',()=>{(mesh.geometry===simple?geometry:simple).dispose()})
    root.add(mesh)
  }
}

function spectator(close){
  const points=[],colors=[],indices=[],parts=[]
  const shirt=[1,0,0],face=[0,1,0],navy=[0,0,1],trim=[.18,0,.82]
  // Cross sections allow the chin, elbows and knees to move forward.
  function form(color,rings,n,x=0,arm=0,hat=0){
    const start=points.length/3
    for(const [y,w,d,z=0,dx=0] of rings)for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n
      points.push(x+dx+w*Math.sin(a),y,z+d*Math.cos(a))
      colors.push(...color)
      parts.push(arm,hat)
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
      const a=start+i*n+j,b=start+i*n+(j+1)%n
      indices.push(a,b,b+n,a,b+n,a+n)
    }
  }
  if(close){
    form(shirt,[[.24,.18,.128],[.44,.19,.142],[.68,.23,.143],[.74,.211,.118],[.79,.1,.09]],10)
    form(trim,[[.752,.141,.111],[.794,.099,.094]],9)
    form(face,[[.763,.067,.065],[.86,.073,.072]],8)
    form(face,[[.806,.047,.052,.064],[.844,.084,.088,.045],[.91,.107,.116,.032],[1.014,.109,.11,.026]],10)
    form(face,[[.876,.021,.016,.143],[.899,.018,.023,.148],[.94,.01,.008,.135]],6)
    form([0,.24,.16],[[.846,.022,.006,.134],[.853,.028,.006,.135]],6)
    form(navy,[[.954,.12,.125,.025],[1.016,.119,.129,.025],[1.067,.094,.107,.026],[1.092,.03,.033,.02],[1.093,.001,.001,.02]],10,0,0,1)
    form(navy,[[.959,.126,.084,.147],[.972,.132,.086,.144],[.98,.008,.011,.146]],9,0,0,2)
    form(navy,[[.839,.079,.066,-.028],[.98,.116,.09,-.019]],9,0,0,1)
    for(const s of [-1,1]){
      form(navy,[[.903,.003,.004,.14],[.911,.012,.01,.14],[.924,.004,.003,.14]],5,s*.045)
      form(face,[[.857,.009,.01,.023],[.893,.024,.022,.015],[.922,.008,.007,.02]],5,s*.105)
      form(shirt,[[.537,.073,.077,.036],[.683,.085,.086,.016],[.728,.069,.066],[.757,.016,.02]],7,s*.206,s)
      form(trim,[[.533,.076,.081,.04],[.56,.079,.083,.033]],7,s*.206,s)
      form(face,[[.397,.038,.047,.212,-s*.069],[.433,.051,.069,.158,-s*.044],[.476,.061,.098,.09],[.559,.063,.065,.032]],7,s*.207,s)
      form(face,[[.368,.026,.026,.244],[.402,.055,.071,.235],[.454,.032,.048,.235],[.465,.005,.01,.235]],6,s*.126,s)
      form(navy,[[.04,.058,.06,.32],[.24,.084,.078,.308],[.32,.097,.206,.162],[.385,.079,.184,.146],[.393,.017,.014,.196]],7,s*.112)
      form([.5,0,.28],[[.003,.07,.111,.359],[.049,.072,.116,.353],[.092,.056,.058,.313]],6,s*.116)
    }
  }else{
    form(shirt,[[.06,.188,.16],[.65,.237,.148],[.775,.112,.093]],5)
    form(face,[[.75,.073,.078,.036],[.964,.129,.127,.035]],5)
    form(navy,[[.944,.138,.139,.031],[1.098,.033,.033,.031]],5,0,0,1)
    for(const s of [-1,1]){
      form(face,[[.37,.044,.052,.122,-s*.036],[.566,.067,.072,.044]],4,s*.205,s)
      form(shirt,[[.533,.08,.079,.04],[.71,.063,.08]],4,s*.204,s)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

// Low-detail, forward-facing shirts, faces, ball caps and arms. Retains
// the same color and motion channels as the full spectator mesh.
function terrace(){
  const vertices=[],colors=[],parts=[],indices=[]
  function panel(x,y,z,w,h,color,arm=0,hat=0){
    const n=vertices.length/3
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      vertices.push(x+u*w,y+v*h,z+.012*v)
      colors.push(...color);parts.push(arm,hat)
    }
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  panel(0,.05,0,.206,.71,[1,0,0])
  panel(0,.75,.044,.102,.225,[0,1,0])
  panel(0,.95,.06,.13,.112,[0,0,1],0,1)
  for(const side of [-1,1])panel(side*.209,.398,.08,.047,.33,[0,1,0],side)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

import * as T from 'three'
import {district} from './data/districts.js'
import {random} from './ground.js'
import {waterfront,streetZ,roadLevel,riverfront} from './riverfront.js'

const facades={
  glass:['#47617c','#577d97','#273d55','#738697'],
  iron:['#884939','#995d41','#574b4d','#b38159'],
  north:['#815a45','#ac7d52','#576872','#994c3d'],
  stone:['#858186','#b6987e','#ad9f89','#685656'],
  sand:['#bd7356','#cd9564','#99725d','#b8977b'],
  bay:['#518397','#e4ccaa','#c78666','#678699'],
  neon:['#322454','#754875','#3d426a','#27344b'],
  creole:['#d99060','#dbb567','#58837f','#e1c5a3']
}

// One instanced facade pass. Floor and bay spacing stay in world units and
// window lights switch on individually as the sun sets.
function facadesMesh(root,blocks,sky,glow){
  const {night,sun,drift}=sky.material.uniforms
  const mat=new T.ShaderMaterial({
    uniforms:{night,sun,drift,glow:{value:new T.Color(glow)}},
    vertexShader:`varying vec3 wall,world,n;
      void main(){
        world=(instanceMatrix*vec4(position,1.)).xyz;
        n=normal;wall=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`varying vec3 wall,world,n;uniform float night;uniform vec3 sun,glow;uniform vec2 drift;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      void main(){
        float dusk=max(night,.36*(1.-smoothstep(.1,.46,sun.y)));
        vec2 uv=vec2(abs(n.x)>.5?world.z:world.x,world.y)/vec2(2.55,3.05);
        float r=hash(floor(uv)+floor(world.z)*.17);
        // A few occupied rooms change independently after sundown.
        float late=hash(floor(uv)+vec2(37.,19.));
        float lights=smoothstep(r*.83,r*.83+.24,dusk*.88);
        if(late>.81)lights*=smoothstep(-.52,-.38,cos(drift.x*(.72+late)+r*41.));
        vec2 edge=abs(fract(uv)-.5);
        vec2 m=1.-smoothstep(vec2(.28,.225),vec2(.35,.29)+fwidth(uv)*.33,edge);
        vec3 pane=mix(vec3(.08,.16,.23)*(.55+r*.6)*(1.-night*.86),
          mix(glow,vec3(.95,.81,.54),r)*(.46+.38*r),lights);
        vec3 c=mix(wall*(1.-night*.81),pane,m.x*m.y*(1.-abs(n.y)));
        c*=.88+.15*n.z-.26*n.x;
        c=mix(c,mix(vec3(.34,.46,.59),vec3(.018,.035,.085),night),smoothstep(169.,350.,-world.z)*.63);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,blocks.length)
  blocks.forEach(([x,z,w,h,d,c],i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,h/2,z))
    mesh.setColorAt(i,new T.Color(c))
  })
  mesh.name='District facades'
  root.add(mesh)
}

export function streetscape(root,team,site,sky,parts){
  const {id}=team,{put,box,cylinder,beam}=parts
  const rng=random(team.seed+591),water=waterfront(id)
  const {palette,height,feature}=district(team)
  const colors=facades[palette]||facades.iron
  const glow=({neon:'#f75ed6',bay:'#6be9fc',glass:'#9dcfff',north:'#ffac59',creole:'#ff9452',sand:'#ff9448'})[palette]||'#ffbf75'
  const neon=feature==='neon'||palette==='neon'||feature==='theater'
  const pine=['WA','OR','ME','VT','NH','MT','CO','ID','WY','UT'].includes(id)
  const palm=['HI','CA','FL','SC'].includes(id)
  const scrub=['AZ','NV','NM','SD'].includes(id)
  const mainStreet=['ND','NH','WY','MS','IA','LA','SC','KS','ID'].includes(id)
  const parkland=id==='VA'||id==='DE'||id==='VT'||id==='ME'||id==='MT'
  const blocks=[]
  if(water)riverfront(root,team,site,sky,parts)
  else{
    const y=id==='VA'?4:roadLevel
    box(scrub?'#a97651':'#3e6039',0,y/2-1,-271,480,y+2,126)
    box('#5c6266',0,y,streetZ,430,.52,9)
    for(let x=-208;x<209;x+=8)box('#e2c586',x,y+.275,streetZ,4,.026,.19)
    for(const x of [-175,-109,103,174]){
      box('#555960',x,y+.012,streetZ-52,6,.53,99)
      for(const dx of [-4,4])box('#aeab99',x+dx,y+.25,streetZ-55,.68,.48,96)
    }
    box('#a3a69d',0,y,streetZ+4.52,430,1.25,.5)
    for(let x=-206;x<207;x+=16){
      cylinder('#384350',x,y+2.9,streetZ-4,.2,6)
      put('lit','#ffdc9a',x,y+6,streetZ-4,.65,.61,.62)
    }
  }

  // Two staggered blocks behind the quays. Preserve negative space above
  // the landmark even when the skyline is dense on either side of it.
  const glass=palette==='glass',gable=palette==='north'||palette==='creole'||id==='NH'
  const front=water?-245:-229
  for(let row=0;row<2;row++){
    let left=-210
    while(left<210){
      const w=8+rng()*(row?12:7),x=left+w/2,z=front-30*row-rng()*6,d=10+rng()*7
      left+=w+(row?3:1)+rng()*3
      const a=x/-z
      if(id==='VA'&&Math.abs(a)<.53||parkland&&rng()<.37)continue
      const gap=Math.abs(a-site.x/-site.z)<(site.width||46)/(-site.z*1.67)
      const skyline=(height+(mainStreet?9:0))*(.54+rng()*.69)*(row?1:.59)
      let h=13+skyline*(.85+.2*Math.sin(a*11+team.index))
      if(id==='WI'&&gap)h=36+4*rng()
      else if(gap||id==='NV'&&a>-.34&&a<.04||id==='WA'&&Math.abs(a)<.14)h=Math.min(h,19+rng()*5)
      if(id==='NY'&&(Math.abs(a-54/175)<.085||Math.abs(a+40/173)<.10))h=Math.min(h,19)
      if(!water&&[-175,-109,103,174].some(road=>Math.abs(x-road)<w/2+3))continue
      if(parkland)h=Math.min(h,16+rng()*8)
      if(id==='VA')h=Math.min(h,13)
      if(id==='HI'&&a<-.08)h*=.65
      if(id==='TX'&&row&&a<.06&&a>-.28){
        // Stepped glass along Congress Avenue.
        h=42+10*Math.cos(a*27)
        blocks.push([x+2,z,w*.57,h+6,d*.74,'#2e536a'])
        put('lit','#78dfff',x+2,h+6,z+d*.37,w*.57,.6,.4)
      }
      const c=colors[Math.floor(rng()*colors.length)]
      blocks.push([x,z,w,h,d,id==='TX'&&h>36?'#39617b':c])
      box('#465161',x,h,z,w+.49,.6,d+.6)
      if(gable&&h<30){
        put('pediment',c,x,h,z+d/2,w,3.5,d)
        for(const k of [-1,1])box('#4c4d55',x+k*w/4,h+1.8,z,Math.hypot(w/2,3.5)+.55,.58,d+.8,0,0,-k*Math.atan(7/w))
        box('#895744',x-w*.28,h+2,z,1.3,4,1.4)
      }else{
        box(c,x,h+1.1,z,w*.59,2.2,d*.58)
        if(h>36||glass){
          for(const side of [-1,1])box('#869199',x+w*.475*side,h*.62,z+d*.5,.56,h*.77,.75)
          if(h>44){
            blocks.push([x,z,w*.7,h+4,d*.78,c])
            cylinder('#45546c',x,h+6,z,.35,5)
            put('lit','#fa6e50',x,h+8.5,z,.52,.53,.52)
          }
        }
      }
      if(neon||glass&&h>40){
        const col=neon?['#ff618e','#7aeafa','#ffd25b'][Math.floor(rng()*3)]:glow
        put('lit',col,x,h-.6,z+d/2+.21,w,.45,.4)
        if(neon)put('lit',col,x-w*.46,h-4,z+d/2+.23,.38,7,.45)
      }
      if(row)continue
      if(palette==='creole'||id==='TN'||id==='KY'){
        for(let y=15;y<h-2;y+=4){
          box('#33323a',x,y,z+d/2+1,w,.38,2.4)
          box('#383437',x,y+1.25,z+d/2+2,w,.16,.16)
          for(let j=-2;j<=2;j++)cylinder('#272638',x+j*w*.23,y+.67,z+d/2+2,.16,1.4)
        }
      }else if(palette==='iron'||palette==='stone'){
        for(const side of [-1,1])box('#cab8a4',x+side*w*.43,h*.62,z+d/2,.77,h*.75,.8)
        box('#e6ccb1',x,h-.84,z,w+.68,.52,d+.74)
      }
    }
  }
  facadesMesh(root,blocks,sky,glow)

  for(let i=0;i<(parkland?280:144);i++){
    const x=(rng()-.5)*400,z=water?-232-rng()*3:-196+rng()*13
    // Leave the UVA terraces and the portico clear of background trees.
    if(id==='VA'&&x> -92&&x< -9)continue
    const a=x/-z,near=Math.abs(a-site.x/-site.z)<.166
    const h=mainStreet?8+6*rng():(near&&!parkland?12:14)+rng()*(parkland?12:7)+2*Math.cos(x*.1)
    const shade=['#30553c','#385c33','#285446','#4a6d3a'][i%4]
    if(scrub){
      if(i%3)continue
      put('rock','#975739',x,7,z,14,h*.65,14,rng())
      if(id==='AZ'){
        cylinder('#44684d',x,h/2,z,1.5,h)
        for(const k of [-1,1]){
          beam('#44684d',[x,h-6,z],[x+2*k,h-5,z],1)
          cylinder('#44684d',x+2*k,h-4,z,1.14,3)
        }
      }
    }else if(pine){
      cylinder('#553e31',x,h*.4,z,.68,h*.8)
      for(let j=0;j<3;j++)put('needle',shade,x,h*(.5+j*.16),z,10-j*2,h*.47,10-j*2)
    }else if(palm){
      if(i%4)continue
      cylinder('#776044',x,h*.5,z,.65,h)
      for(let j=0;j<7;j++){
        const t=j*.898
        put('leaf','#247049',x+2*Math.sin(t),h,z+2*Math.cos(t),1.65,1,6.7,t,.35)
      }
    }else{
      cylinder('#574639',x,h*.45,z,.74,h*.86)
      put('leaf',shade,x,h-4,z,10+rng()*4,10,12,rng()*3)
      put('leaf',shade,x+4,h-6,z+2,8,8,8)
    }
  }
}

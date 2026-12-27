import * as T from 'three'
import {random} from './ground.js'

// These are waterways outside the park. The playable home-run coves have
// their own shoreline and physics in neighborhood.js.
export const crossings=new Set(['AR','NE','OH','OR','PA','SC'])
const shores=new Set('CA CT FL HI IL KS LA MA MD ME MI MN MO NH NJ NY RI TN TX VT WA WI WV'.split(' '))
export function waterfront(id){return shores.has(id)||crossings.has(id)}
export const roadLevel=14
export const streetZ=-211

export function riverfront(root,team,site,sky,{box,put,cylinder}){
  const {id}=team,rng=random(team.seed+341)
  const coast=['HI','CA','FL','SC'].includes(id),lake=['VT','ME','NH','WV','OR'].includes(id)
  const {night,drift,lo}=sky.material.uniforms
  const boats=root.userData.boats={value:-1}
  const mat=new T.ShaderMaterial({
    uniforms:{night,drift,lo,boats,base:{value:new T.Color(coast?'#16899a':lake?'#24596b':'#376580')}},
    vertexShader:`varying vec3 pos;
      void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`uniform vec3 base,lo;uniform vec2 drift;uniform float night,boats;varying vec3 pos;
      void main(){
        float t=drift.x*23.;
        float wave=sin(pos.z*4.+sin(pos.x*1.8+t)+t*2.)+.48*cos(pos.z*10.+pos.x*.76-t);
        float x=pos.x+wave*.88;
        float path=pow(max(0.,cos(x*.39)),16.);
        vec3 c=mix(base,lo,.17+.068*wave);
        c=mix(c,vec3(.012,.032,.062)+vec3(1.,.55,.19)*path*(.18+wave*.105),night);
        c+=vec3(.6,.8,.93)*smoothstep(1.3,1.5,wave)*(.34-.26*night);
        if(boats>=0.)for(int i=0;i<3;++i){
          float dir=i==1?1.:-1.;
          float tail=mod(boats*2.2+float(i)*129.,394.)-197.-pos.x*dir;
          float edge=abs(abs(pos.z+197.+float(i)*10.)-tail*.22-.7+wave*.24);
          float foam=(1.-smoothstep(.09,.65,edge))*smoothstep(1.,6.,tail)*(1.-smoothstep(6.,28.,tail));
          c+=vec3(.62,.76,.85)*foam*(.46-.26*night);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  const surface=new T.Mesh(new T.PlaneGeometry(560,90),mat)
  surface.name='Waterfront'
  surface.rotation.x=-Math.PI/2;surface.position.set(0,.26,-190)
  root.add(surface)
  box(lake?'#4a6241':'#867966',0,3,-285,535,9,110)
  for(let x=-200;x<205;x+=8){
    if(lake){
      put('rock','#626557',x,2,-229+rng()*3,14,8+rng()*8,12,rng()*3)
    }else{
      box('#d4c4ae',x,7.5,-231,8.1,.6,3)
      if(x%16===0){
        cylinder('#354052',x,10,-230,.22,5)
        put('lit','#ffe1a0',x,12.6,-230,.75,.6,.75)
      }
    }
  }
  if(crossings.has(id)){
    // The center span and approaches sit on the same axis as the landings.
    for(const side of [-1,1]){
      const end=site.x+side*57
      // The approach continues into the bank instead of ending in the air.
      box('#596061',end+side*4,13.39,site.z,20,.36,4.4)
      for(let j=0;j<7;j++){
        const x=end+side*(10+j*3)
        put('rock','#537144',x,6,site.z+3,19,17+rng()*4,30,rng()*.3)
        put('leaf','#315a3c',x,14,site.z+4,8,7+rng()*7,9)
      }
      box('#62675c',end,6,site.z+6,27,14,36)
      box('#527442',end,13,site.z+6,27,.6,36)
      for(let i=0;i<15;i++){
        const x=end-side*(9+rng()*5)
        put('rock','#77746a',x,3+rng()*3,site.z+rng()*22-11,8,13,7,rng()*3)
      }
      for(let i=0;i<5;i++)put('leaf','#386244',end+side*i*2,14+rng()*3,site.z-6,7,8,7)
    }
  }else{
    // A point of land under the museum, mill or lighthouse. Keep the
    // shipping channel behind it clear all the way across the frame.
    const width=site.width+(id==='NH'?48:8)
    if(id==='NY'){
      for(const x of [-40,54]){
        box('#8c8275',x,1,-168,28,5,31)
        box('#53664a',x,3.54,-168,27.75,.44,30.8)
      }
    }
    box('#6c655e',site.x,0,site.z+6,width,6,31)
    for(let i=0;i<25;i++)put('rock',lake?'#485563':'#867b70',site.x+(rng()-.5)*width,1,site.z-9,8,6+rng()*3,9,rng()*3)
    if(id==='VT'||id==='ME'){
      for(let i=0;i<28;i++)put('rock','#545f66',site.x+i*2-26,2,site.z+Math.sin(i*.18)*3,6,6+rng()*6,8,rng())
    }
  }
}

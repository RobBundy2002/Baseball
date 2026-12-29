import * as T from 'three'
import {grain,terrain,noise} from './alpine.js'
import {landscape} from './park-horizon.js'

// Colors are sampled across the valley, from the farthest ridge to the tree line.
const bands={
  VA:['#99b3cd','#7699bc','#557fa5','#356286','#234b57'],
  pine:['#8199b1','#597993','#355867','#243f44'],
  desert:['#92839d','#a16965','#aa6144','#693e3b'],
  alpine:['#8699b3','#5c7694','#435f79','#264651'],
  coast:['#93abba','#557c84','#32585f']
}
const clamp=v=>Math.min(1,Math.max(0,v))
const peak=(x,origin,width)=>Math.max(0,1-Math.abs(x-origin)/width)

// Height and width here are angular. A distant summit stays the same size
// when moving its base behind a river or a second range.
function crest(id,a,u){
  switch(id){
    case 'WA':return .093+.145*peak(a,.031,.31)+.024*peak(a,-.037,.087)
    case 'OR':return .093+.143*peak(a,-.028,.232)+.033*peak(a,.04,.084)
    case 'UT':return .176+.024*Math.sin(u)+.072*peak(a,-.21,.16)+.045*peak(a,.41,.095)
    case 'CO':return .177+.035*Math.cos(u)+.07*peak(a,-.06,.125)+.06*peak(a,.49,.156)
    case 'MT':return .175+.033*Math.sin(u)+.045*peak(a,.1,.18)
    case 'SD':return .14+.035*Math.cos(1.7*u)+.02*Math.sin(4.8*u)
    default:return 0
  }
}

export function ridgelines(root,team,sky){
  const {id,seed}=team,{relief,dry,alpine}=landscape(team)
  const blue=id==='VA',rocky=alpine||id==='WA'||id==='OR'
  const shades=(blue?bands.VA:dry?bands.desert:rocky?bands.alpine:relief?bands.pine:bands.coast).map(c=>new T.Color(c))
  const xyz=[],colors=[],index=[],layers=[],phase=seed%891*.017
  const crags=rocky||dry,cols=crags?726:blue?640:384
  const earth=new T.Color('#edb982')
  for(let layer=0;layer<shades.length;layer++){
    const stone=crags&&layer===1,rows=stone?39:blue?18:7
    const far=405-layer*(blue?45:36)
    const angle=blue?.174:rocky?.142:relief?relief/209+.03:dry?.147:alpine?.16:.078
    // Extend beyond both foul lines, then roll below the horizon. The
    // original angular samples remain untouched from the field.
    const skirt=Math.ceil(cols*.18)
    for(let i=0;i<=cols+2*skirt;i++){
      const fade=T.MathUtils.smoothstep(Math.max(skirt-i,i-cols-skirt),0,skirt)
      const a=((i-skirt)/cols-.5)*3.48,u=a*(blue?9:13)+phase+layer*4.81
      const fold=blue?Math.sin(u*.82)+.52*Math.sin(1.77*u)+.23*Math.sin(3.39*u)+.09*Math.cos(6.7*u):Math.sin(u)+.56*Math.sin(2.26*u)+.26*Math.sin(3.97*u)+.14*Math.cos(8.41*u)
      const base=angle*(1-layer*(blue?.105:.176)+fold*(blue?.105:.077))
      const summit=stone?crest(id,a,u):0
      const height=(summit||base)+(stone?.012:.003)*noise(a*64,phase+layer)
      for(let j=0;j<=rows;j++){
        const f=j/rows,r=far-f*(stone?62:20)
        const g=u+Math.sin(f*3+u)*.08+f*.37
        const gully=.6*Math.sin(g*4.3)+.46*Math.sin(g*8.6)+.32*Math.cos(g*17)+.21*Math.cos(g*23)
        const spur=Math.sin(7*u+f*4+gully)*1.6+Math.cos(21*u+f*9)+Math.cos(41*u+f*20)*.72
        let y=far*height*(1-f**1.34)+(stone?9:blue?4.3:2)*f*gully-14*f**5+(stone?spur:0)
        if(blue)y+=f*(1-f)*(Math.sin(u*2.07+f*4.6)*1.24+Math.cos(u*3.1-f*6.2)*.58)
        if(stone&&rocky){
          const t=a*320+phase
          const bend=f*23*noise(t*.043,2)+4*noise(t*.079,f*4)
          const cut=t+bend
          const flute=.5-Math.abs(noise(cut*.16,3*f))
          const relief=4.6*noise(cut*.29,f*6)+2.4*noise(cut*.68,f*18)+noise(cut*1.4,f*30)
          y=far*height*(1-f**1.18)+flute*(6+16*f)+relief-11*f
        }
        layers.push(layer)
        xyz.push(r*Math.sin(a),y*(1-fade)-fade*14,-r*Math.cos(a))
        const tint=shades[layer].clone()
        if(stone&&dry)tint.lerp(earth,clamp(.35+.36*Math.sin(y*.59+gully)+.13*Math.cos(y*1.73)))
        const light=stone?.91+.29*Math.sin(4.3*g+1.4)+.18*gully:.96+.04*gully
        tint.multiplyScalar(light).lerp(shades[0],(blue?.6:.32)*f)
        colors.push(...tint.toArray())
        const n=colors.length/3-1
        if(i&&j)index.push(n-rows-2,n-1,n,n-rows-2,n,n-rows-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  if(rocky)geo.setAttribute('layer',new T.Float32BufferAttribute(layers,1))
  geo.computeVertexNormals()
  const {night,sun,cover}=sky.material.uniforms
  const mat=rocky?new T.ShaderMaterial({
    uniforms:{night,cover,altitudeScale:{value:.82},dawn:{value:sun.value.y<.3?1:0}},side:T.DoubleSide,
    vertexShader:`attribute float layer;
      varying vec3 world,axis; varying float band;
      void main(){
        world=position;axis=normal;band=layer;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:terrain
  }):new T.ShaderMaterial({uniforms:{night,sun,cover},side:T.DoubleSide,vertexColors:true,
    vertexShader:`varying vec3 tone,world,axis;
      void main(){world=position;tone=color;axis=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 tone,world,axis;uniform float night,cover;uniform vec3 sun;
      ${grain}
      void main(){
        float light=pow(max(dot(normalize(world),sun),0.),6.)*(1.-smoothstep(.19,.5,sun.y))*(1.-cover*.78);
        float dist=smoothstep(210.,410.,length(world));
        vec2 uv=vec2(atan(world.x,-world.z)*320.,world.y);
        float textureLight=.94+.084*noise(uv*.53)+.055*noise(uv*2.3);
        float reliefLight=.71+.29*max(dot(normalize(axis),normalize(vec3(-.42,.81,.39))),0.);
        vec3 c=tone*textureLight*reliefLight+vec3(.49,.137,.048)*light*(.1+dist*.74);
        ${blue?'c=mix(c,vec3(.50,.64,.79),dist*(.23+.17*cover)*(1.-smoothstep(.06,.185,normalize(world).y)));':''}
        c=mix(c,vec3(.075,.115,.195)*dist+tone*vec3(.03,.06,.115),night);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const range=new T.Mesh(geo,mat)
  range.name='Regional terrain'
  root.add(range)
}

// Piedmont haze and high, wind-stretched clouds. Shared time uniforms keep
// the sunset in sync with the game's existing weather and inning clock.
export const blueRidgeSky=`
  float dusk=1.-smoothstep(.16,.48,sun.y);
  float lane=y+.045*sin(3.4*d.x)+.011*noise(p*4.);
  vec2 wisps=vec2(d.x*5.+drift.x,lane*49.);
  float strand=.52*noise(wisps)+.3*noise(wisps*2.4)+.18*noise(wisps*5.7);
  vec3 haze=mix(vec3(.78,.88,1.),vec3(1.,.41,.22),dusk);
  c=mix(c,haze,(1.-night)*.57*(1.-smoothstep(.1,.32,y)));
  c=mix(c,mix(vec3(1.,.94,.88),vec3(1.,.48,.32),dusk),
    smoothstep(.46,.79,strand)*.68*(1.-night)*(1.-smoothstep(.21,.5,y)));
  c+=night*vec3(.06,.035,.069)*exp(-abs(y-.163)*19.);
  c+=night*vec3(.7,.87,1.)*smoothstep(.9982,1.,hash(floor(d.xy*326.)))*smoothstep(.15,.26,y)*(1.-cover);
`

import {random} from './ground.js'

const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>x*x*(3-2*x)
// Shared deterministic lattice for erosion and snow gullies.
let map
export function noise(x,y){
  if(!map){
    const rng=random(16061)
    map=Float32Array.from({length:65536},()=>rng()*2-1)
  }
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  const k=(i+j*257)&65535
  return mix(mix(map[k],map[(k+1)&65535],u),mix(map[(k+257)&65535],map[(k+258)&65535],u),v)
}

export const grain=`
  float hash(vec2 p){
    vec3 a=fract(p.xyx*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
`
export const terrain=`
  varying vec3 world,axis;
  varying float band;
  uniform float night,dawn,cover,altitudeScale;
  ${grain}
  void main(){
    vec3 n=normalize(axis);
    if(n.y<0.)n=-n;
    vec2 uv=vec2(atan(world.x,-world.z)*300.,world.y);
    float h=uv.y*altitudeScale;
    uv.x+=.39*h+2.2*noise(uv*.11);
    float rock=noise(uv*vec2(.59,.22))*.53+noise(uv*1.51)*.31+noise(uv*4.)*.16;
    float exposure=dot(n,normalize(vec3(-.78,.42,.21)));
    float lit=smoothstep(-.38,.7,exposure+.6*(rock-.5));
    float sunlit=dawn*(1.-night);
    vec3 air=mix(mix(vec3(.31,.53,.74),vec3(.58,.31,.36),dawn),vec3(.022,.055,.118),night);
    vec3 color;
    if(band<1.5){
      float altitude=h+(band<.5?-12.:0.);
      float snow=smoothstep(.34,.57,(altitude-49.)*.031+n.y*.64+rock*.83-.37);
      vec3 stone=mix(vec3(.037,.067,.135),vec3(.24,.27,.31),lit);
      vec3 ice=mix(vec3(.24,.42,.64),vec3(.97,.99,1.),lit);
      vec3 dusk=mix(vec3(.22,.23,.41),vec3(1.,.52,.29),lit);
      ice=mix(ice,dusk,sunlit);
      stone=mix(stone,vec3(.048,.046,.116)+lit*vec3(.29,.115,.054),sunlit);
      ice=mix(ice,mix(vec3(.04,.088,.204),vec3(.41,.68,.86),lit),night);
      stone=mix(stone,mix(vec3(.009,.018,.055),vec3(.057,.113,.19),lit),night);
      #ifdef POLAR_SNOW
        float aurora=.5+.5*sin(uv.x*.05+drift.x*.4+.85*sin(uv.x*.027-drift.x));
        ice+=vec3(.021,.123,.085)*night*aurora*(1.-cover*.74)*(.45+.55*n.y);
      #endif
      color=mix(stone,ice,snow)*(.72+.48*rock);
      float haze=band<.5?.58:.055+.44*(1.-smoothstep(9.,55.,h));
      color=mix(color,air,haze+cover*.075);
    }else{
      color=mix(vec3(.012,.066,.078),vec3(.009,.024,.052),night)*(.72+rock*.58);
      color=mix(color,air,.085+.11*lit);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`

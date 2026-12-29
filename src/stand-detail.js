import * as T from 'three'
import {library} from './athlete-face.js'

// Reuse the same 14 fictional portraits as the field. Encode local *contrast*
// around each person's cheek tone so the face blends into the selected skin.
// Keep the texture out of the material map slot shared by park disposal.
let atlas
export function standPortraits(){
  if(!library)return null
  if(atlas)return atlas
  const w=240,h=228,width=7*w,height=2*h
  const data=new Uint8Array(width*height*4)
  for(let j=0;j<14;j++){
    const start=w*h*3*j,means=[0,0,0]
    for(const y of [76,82,90])for(const x of [61,68,75,165,172,179]){
      for(let c=0;c<3;c++)means[c]+=library[start+3*(y*w+x)+c]/18
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const out=4*((Math.floor(j/7)*h+y)*width+(j%7)*w+x)
      for(let c=0;c<3;c++){
        const channel=library[start+3*(y*w+x)+c]
        data[out+c]=Math.min(255,118*(channel/Math.max(1,means[c]))**1.75)
      }
      data[out+3]=255
    }
  }
  atlas=new T.DataTexture(data,width,height)
  atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
  atlas.generateMipmaps=true
  atlas.needsUpdate=true
  return atlas
}

// Each landing belongs to a visible seat. Keep the hand and the renderer’s
// ball on the same curve as the fan dips for the catch, then lifts the prize.
const ease=x=>T.MathUtils.smoothstep(x,0,1)
export function souvenirHand(pos,yaw,size,age){
  const up=ease((age-.08)/.39),dip=ease((age+.04)/.15)*(1-up)
  const x=.215-.059*up,z=.32+.07*dip-.2*up
  return [pos[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,pos[1]+(1.428-.114*dip+.166*up)*size,pos[2]-Math.sin(yaw)*x+Math.cos(yaw)*z]
}

export function crowdSeat(fans,point,radius,occupied,airborne){
  let closest=null
  for(const [pos,dir,size] of fans){
    const [a,b,c]=pos
    const dx=point[0]-a,dz=point[2]-c
    if(Math.abs(dx)>=radius||Math.abs(dz)>=radius)continue
    const dy=airborne?point[1]-b-1.43*size:0
    const d=Math.hypot(dx,dy,dz)
    if(d>=radius)continue
    const rank=(a*8.21+c*17.91)*13.738
    if(rank-Math.floor(rank)>occupied)continue
    radius=d;closest={pos,dir,size}
  }
  return closest
}

// Resolve mild perspective in the three-dimensional cheek and brow area.
// All up-close heads use the same vertex layout. Vary profile and texture
// selection per seat instead of adding meshes and draw calls per spectator.
export const portraitVertex=`
  shirtTexel=vec4(0.);
  if(color.r>.92&&part.x==0.&&part.y==0.){
    float number=style<.36?favorites.x:style<.7?favorites.y:favorites.z;
    if(visitor>.5)number=3.+floor(78.*style);
    shirtTexel=vec4(position.xy,number,style+.001);
  }
  if(part.y==1.&&position.z>.045&&position.y>.951&&headwear.a>.5)shirtTexel=vec4(position.xy,-1.,.4);
  if(part.y==20.){
    float profile=fract(phase*.913);
    transformed.x*=.92+profile*.14;
    transformed.z+=.012*(profile-.5);
    vec2 local=vec2(position.x/.192+.5,(.961-position.y)/.177);
    float slot=floor(14.*fract(phase*.723));
    if(fract(phase*.147)>.5)local.x=1.-local.x;
    local.x=.5+(local.x-.5)*(.94+.12*profile);
    local.y=.5+(local.y-.5)*(.96+.08*fract(phase*.411));
    float feather=(1.-smoothstep(.29,.47,abs(local.x-.5)))*smoothstep(.023,.081,position.z);
    feather*=smoothstep(.008,.12,local.y)*(1.-smoothstep(.79,.94,local.y));
    portraitUV=vec3((vec2(mod(slot,7.),floor(slot/7.))+clamp(local,.008,.992))/vec2(7.,2.),feather);
    vColor.rgb=skinTone;
  }
`
export const portraitFragment=`
  if(shirtTexel.w>.0001){
    float digit=shirtTexel.z;
    bool cap=digit<0.;
    bool monogram=cap||shirtTexel.w<.35;
    vec3 thread=dot(diffuseColor.rgb,vec3(.21,.72,.07))>.41?vec3(.026,.046,.085):vec3(.97,.90,.79);
    vec2 xy=(shirtTexel.xy-vec2(0.,cap?1.016:.587))/(cap?vec2(.103,.074):vec2(.192,.156))+.5;
    if(all(greaterThan(xy,vec2(0.)))&&all(lessThan(xy,vec2(1.)))){
      float col=xy.x<.5?floor(digit/10.):mod(digit,10.);
      float u=monogram?640.+128.*xy.x:64.*(col+fract(xy.x*2.));
      vec2 slope=vec2(128./768.,1.);
      float ink=textureGrad(lettering,vec2(u/768.,xy.y),dFdx(xy)*slope,dFdy(xy)*slope).r;
      if(!monogram&&digit<10.&&xy.x<.5)ink=0.;
      ink*=smoothstep(.0,.053,min(min(xy.x,xy.y),min(1.-xy.x,1.-xy.y)));
      diffuseColor.rgb=mix(diffuseColor.rgb,thread,ink);
    }
  }
  if(portraitUV.z>.001){
    vec3 detail=texture2D(spectators,portraitUV.xy).rgb*(255./118.);
    diffuseColor.rgb*=mix(vec3(1.),detail,portraitUV.z);
  }
`

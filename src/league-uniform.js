import {Color,Vector3} from 'three'
import {faceKeys} from './appearance.js'
import {loadUniform} from './local-uniform.js'

const outfits={}
if(typeof window!=='undefined'&&import.meta.env){
  const sources={man:new URL('./data/athletes/man.glb',import.meta.url),
    woman:new URL('./data/athletes/woman.glb',import.meta.url)}
  await Promise.all(Object.entries(sources).map(async ([key,url])=>{
    try{
      const response=await fetch(url)
      if(!response.ok)throw Error('missing athlete')
      outfits[key]=await loadUniform(await response.arrayBuffer(),key)
    }catch(error){console.warn('League mesh unavailable',key,error.message)}
  }))
}
export const leagueUniform=woman=>outfits[woman?'woman':'man']

// Mix the stable roster ID so consecutive slots have independent contours.
export function faceTraits(seed){
  return Array.from({length:6},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  })
}

// Preserve the baked fabric detail while sampling team art in the bind pose.
// No roster information is written into either shared GLB.
export function dress(template,kit){
  const {cloth,trim,ink,skin,pants,shirt,armSleeve,hair,facial,mirrored,woman,frame,variant,boxy,round,eyeWear}=kit
  const mat=template.clone()
  mat.roughness=.88
  mat.normalScale.setScalar(.43)
  const rgb=x=>new Color(x)
  const [jaw,chin,nose,brow,bridge,eyes]=faceTraits(kit.seed).map((base,i)=>{
    const change=(kit.features?.[faceKeys[i]]||0)/100
    return base*(1-Math.abs(change))+change
  })
  const uniforms={
    lowerShape:new Vector3(jaw,chin,nose),upperShape:new Vector3(brow,bridge,eyes),
    shirtArt:shirt,jerseyTint:rgb(cloth),trouserTint:rgb(pants),teamTrim:rgb(trim),
    sockTint:rgb(kit.socks||ink),skinTint:rgb(skin),hairTint:rgb(hair),sleeveTint:rgb(armSleeve||skin),
    faceStyle:new Vector3(facial==='Beard'?1:facial==='Stubble'?.48:facial==='Goatee'?.8:0,
      ['Mustache','Goatee','Beard'].includes(facial)?1:0,eyeWear==='Eye black'?1:0),
    bodyStyle:new Vector3(1+frame*.85,(boxy?.08:round?.07:-.04)+.09*(variant-.5),mirrored?-1:1),
    shaved:kit.haircut==='Shaved'?1:0,buildType:woman?1:0
  }
  mat.onBeforeCompile=shader=>{
    for(const [name,value] of Object.entries(uniforms))shader.uniforms[name]={value}
    shader.vertexShader='varying vec4 garment; uniform float buildType; uniform vec3 bodyStyle,lowerShape,upperShape; attribute float sleeveWeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        garment=vec4(position,sleeveWeight);
        // Sculpt the front of the head only, before skeletal deformation.
        if(position.y>.558 && position.y<.741){
          float h=position.y+.009*buildType, side=abs(position.x);
          float front=smoothstep(.016,.084,position.z);
          float jaw=smoothstep(.56,.61,h)*(1.-smoothstep(.62,.681,h));
          float chin=jaw*(1.-smoothstep(.018,.052,side))*front;
          float nose=(1.-smoothstep(.004,.032,side))*(1.-smoothstep(.006,.036,abs(h-.68)))*front;
          float eyes=(1.-smoothstep(.007,.029,abs(h-.707)))*front*(1.-smoothstep(.048,.077,side));
          transformed.x*=1.+jaw*.14*lowerShape.x+nose*.20*upperShape.y+eyes*.089*upperShape.z;
          transformed.y-=.007*lowerShape.y*chin;
          transformed.z+=.006*lowerShape.y*chin+.009*lowerShape.z*nose+.005*upperShape.x*eyes;
        }
        float cheek=smoothstep(.565,.626,position.y)*(1.-smoothstep(.663,.72,position.y));
        transformed.x*=mix(bodyStyle.x,1.+cheek*bodyStyle.y,smoothstep(.4,.58,position.y));
        transformed.z*=mix(bodyStyle.x,1.-.27*cheek*bodyStyle.y,smoothstep(.38,.59,position.y));
      `)
    shader.fragmentShader=`varying vec4 garment;
      uniform sampler2D shirtArt;
      uniform vec3 jerseyTint,trouserTint,teamTrim,sockTint,skinTint,hairTint,sleeveTint,faceStyle,bodyStyle;
      uniform float buildType,shaved;
      `+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`vec3 smoothHead=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,smoothHead,smoothstep(.722,.744,garment.y)));`)
      .replace('#include <map_fragment>',`#include <map_fragment>
      vec3 p=garment.xyz;
      float x=p.x*bodyStyle.z, y=p.y, z=p.z;
      float l=dot(diffuseColor.rgb,vec3(.299,.587,.114));
      float shade=clamp(l*1.13,.37,1.16);
      float dark=clamp(.49+l*6.,.44,1.14);
      if(garment.w>.48){
        if((l<.18&&y<.32)||y<.18)diffuseColor.rgb=sleeveTint*dark;
        else {
          // Project the two sleeve panels in bind space. Their atlas region
          // starts below y=512 on the 1024 x 768 shirt texture.
          float along=(abs(x)-mix(.198,.176,buildType))*.54+(.41-y)*.84;
          float outside=abs(x)*.84+y*.54;
          float mask=smoothstep(mix(.397,.37,buildType),mix(.428,.397,buildType),outside);
          vec2 sleeveUV=vec2(x<0.?.25+z:.75-z,(.245-along)*1.24);
          vec3 sleeve=texture2D(shirtArt,clamp(sleeveUV,vec2(.01,.002),vec2(.99,.330))).rgb;
          diffuseColor.rgb=mix(jerseyTint,sleeve,mask)*shade;
        }
      }else if(y>.58||(y>.49&&abs(x)<.106&&diffuseColor.r>1.14*diffuseColor.b)){
        float face=clamp(l/mix(.30,.44,buildType),.055,1.8);
        float side=abs(x);
        // Keep the hue variation of the lips, brows and eyes. Tint only
        // the skin, without darkening the whites of the eyes.
        vec3 source=diffuseColor.rgb;
        vec3 tone=source/max(.023,l);
        vec3 complexion=skinTint*face*mix(vec3(1.),clamp(tone/vec3(1.53,.82,.52),.48,1.74),.60);
        float eyeY=mix(.711,.701,buildType);
        float eye=(1.-smoothstep(.005,.014,abs(y-eyeY)))*(1.-smoothstep(.012,.024,abs(side-.034)))*smoothstep(.073,.094,z);
        complexion=mix(complexion,source,eye*.92);
        float beard=(1.-smoothstep(.601,.621,y-.52*side))*smoothstep(.56,.60,y);
        float mustache=(1.-smoothstep(.021,.038,side))*(1.-smoothstep(.004,.012,abs(y-.637+side*.21)));
        float hairMask=max(faceStyle.x*beard,faceStyle.y*mustache)*smoothstep(.007,.052,z);
        float detail=1.-smoothstep(.002,.009,abs(y-eyeY+.021+side*.07));
        if(z>.045&&side>.012&&side<.062)complexion*=1.-.65*detail*faceStyle.z;
        float hairline=mix(.655,.743,smoothstep(-.074,.092,z))-.005*smoothstep(.035,.083,side);
        float crown=smoothstep(hairline-.003,hairline+.003,y);
        if(z<-.026&&l<.08)hairMask=1.;
        if(y>.72){
          complexion=mix(complexion,skinTint*.94,smoothstep(.719,.743,y));
          hairMask*=1.-smoothstep(.72,.744,y);
        }
        hairMask=max(hairMask,crown*(1.-shaved));
        dark=mix(dark,.76+.075*sin(1120.*x+43.*z)*cos(y*827.),crown);
        diffuseColor.rgb=mix(complexion,hairTint*dark,hairMask);
      }else if(y>.49){
        diffuseColor.rgb=l<.22?sockTint*dark:jerseyTint*shade;
      }else if(y>.078){
        bool front=z>0.;
        float u=clamp(x/mix(.415,.361,buildType),-.49,.49);
        vec2 uv=vec2(front?.25+u*.49:.75-u*.49,1.-clamp((.525-y)/.447,0.,.996)*.666667);
        vec3 print=texture2D(shirtArt,uv).rgb;
        diffuseColor.rgb=mix(jerseyTint,print,smoothstep(.018,.068,abs(z)))*shade;
      }else if(y>.018&&l<.2)diffuseColor.rgb=sockTint*dark;
      else if(y>-.51)diffuseColor.rgb=trouserTint*shade;
      else if(y>-.845)diffuseColor.rgb=(abs(y+.568)<.014||abs(y+.612)<.009?teamTrim:sockTint)*dark;
      `)
  }
  return mat
}

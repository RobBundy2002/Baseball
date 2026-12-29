import {Color,Vector3} from 'three'
import {faceKeys} from './appearance.js'
import {loadUniform} from './local-uniform.js'

const outfits={}
{
  const sources={man:new URL('./data/athletes/man.glb',import.meta.url),
    woman:new URL('./data/athletes/woman.glb',import.meta.url)}
  await Promise.all(Object.entries(sources).map(async ([key,url])=>{
    let bytes
    if(url.protocol==='file:'&&!import.meta.env){
      // Node simulation uses the identical GLB geometry and bone weights.
      const {readFile}=await import('node:fs/promises')
      const file=await readFile(url)
      bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)
    }else{
      const response=await fetch(url,{cache:'default'})
      if(!response.ok)throw Error('Failed to load '+key+' athlete ('+response.status+')')
      bytes=await response.arrayBuffer()
    }
    outfits[key]=await loadUniform(bytes,key)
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
  const vintage=kit.kitStyle==='throwback'
  mat.roughness=vintage?.96:.86
  mat.normalScale.setScalar(vintage?.57:.43)
  const rgb=x=>new Color(x)
  const [jaw,chin,nose,brow,bridge,eyes]=faceTraits(kit.seed).map((base,i)=>{
    const change=(kit.features?.[faceKeys[i]]||0)/100
    return base*(1-Math.abs(change))+change
  })
  const iris=rgb(({Hazel:'#927440',Green:'#54705a',Blue:'#4f7493',Gray:'#687781'})[kit.features?.eyeColor]??'#694122')
  const expression=mat.userData.expression=new Vector3()
  const uniforms={
    iris,expression,eyeAim:mat.userData.eyeAim=new Vector3(),wearMarks:kit.wearMarks??new Vector3(),
    lowerShape:new Vector3(jaw,chin,nose),upperShape:new Vector3(brow,bridge,eyes),
    shirtArt:shirt,jerseyTint:rgb(cloth),trouserTint:rgb(pants),teamTrim:rgb(trim),
    beltTint:rgb(kit.belt||kit.socks||ink),wool:vintage?1:0,sockTint:rgb(kit.socks||ink),skinTint:rgb(skin),hairTint:rgb(hair),sleeveTint:rgb(armSleeve||skin),
    faceStyle:new Vector3(facial==='Beard'?1:facial==='Stubble'?.48:facial==='Goatee'?.8:0,
      ['Mustache','Goatee','Beard'].includes(facial)?1:0,eyeWear==='Eye black'?1:0),
    bodyStyle:new Vector3(1+frame*.54,(boxy?.08:round?.07:-.04)+.09*(variant-.5),mirrored?-1:1),
    shaved:kit.haircut==='Shaved'?1:0,buildType:woman?1:0
  }
  mat.onBeforeCompile=shader=>{
    for(const [name,value] of Object.entries(uniforms))shader.uniforms[name]={value}
    shader.vertexShader='varying vec4 garment; uniform vec3 eyeAim; uniform float buildType; uniform vec3 bodyStyle,lowerShape,upperShape,expression; attribute float sleeveWeight;\n'+shader.vertexShader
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
          float cheek=front*smoothstep(.017,.046,side)*(1.-smoothstep(.046,.084,side))*(1.-smoothstep(.003,.047,abs(h-.681)));
          transformed.z+=.003*cheek*(upperShape.z+.65*expression.y);
          transformed.y+=.0017*cheek*expression.y;
          transformed.x*=1.+.037*cheek*upperShape.x+jaw*.085*lowerShape.x+nose*.13*upperShape.y+eyes*.062*upperShape.z;
          transformed.y-=.004*lowerShape.y*chin;
          transformed.z+=.006*lowerShape.y*chin+.006*lowerShape.z*nose+.005*upperShape.x*eyes;
          // Follow the eye sockets and lip corners of each scan in bind space.
          float dy=position.y-mix(.708,.699,buildType);
          float lid=(1.-smoothstep(.004,.017,abs(dy)))*eyes;
          transformed.y-=dy*lid*(.09+.10*buildType+.29*expression.x+.08*expression.z);
          float corner=front*smoothstep(.005,.024,side)*(1.-smoothstep(.025,.058,side))*
            (1.-smoothstep(.006,.029,abs(position.y-mix(.649,.634,buildType))));
          transformed.y+=corner*(.0006+.0052*expression.y);
          transformed.x+=position.x*.092*corner*expression.y;
          transformed.z-=corner*.003*expression.y;
        }
        // Soften the transition from the clavicle into the shoulder cap.
        // Weight the adjustment away from the face and the rotating humerus.
        float flank=abs(position.x);
        float upper=smoothstep(.29,.45,position.y)*(1.-smoothstep(.496,.58,position.y));
        float trap=upper*smoothstep(.03,.126,flank)*(1.-smoothstep(.169,.279,flank));
        transformed.y+=trap*mix(.009,.006,buildType);
        float deltoid=upper*smoothstep(.095,.218,flank);
        transformed.y-=.011*deltoid;
        transformed.x-=sign(position.x)*deltoid*mix(.012,.007,buildType);
        transformed.z*=1.+.026*upper*(1.-sleeveWeight);
        float waist=smoothstep(.05,.185,position.y)*(1.-smoothstep(.19,.34,position.y))*(1.-sleeveWeight);
        transformed.z*=1.-.064*waist;
        float fold=103.*position.y+21.*position.x+6.*position.z;
        float pleat=.72*sin(fold+1.2*sin(23.*flank))+.28*sin(1.83*fold-32.*position.x);
        transformed.z+=waist*pleat*(.0014+.001*eyeAim.z);
        transformed.x+=waist*.0022*eyeAim.z;
        transformed.x*=1.-.035*waist;
        float cheek=smoothstep(.565,.626,position.y)*(1.-smoothstep(.663,.72,position.y));
        transformed.x*=mix(bodyStyle.x,1.+cheek*bodyStyle.y,smoothstep(.4,.58,position.y));
        transformed.z*=mix(bodyStyle.x,1.-.27*cheek*bodyStyle.y,smoothstep(.38,.59,position.y));
      `)
    shader.fragmentShader=`varying vec4 garment;
      uniform sampler2D shirtArt;
      uniform vec3 expression,iris,wearMarks,eyeAim;
      uniform vec3 jerseyTint,trouserTint,teamTrim,sockTint,beltTint,skinTint,hairTint,sleeveTint,faceStyle,bodyStyle;
      uniform float buildType,shaved,wool;
      `+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`vec3 smoothHead=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,smoothHead,max(.48*smoothstep(.54,.6,garment.y),smoothstep(.722,.744,garment.y))));`)
      .replace('#include <map_fragment>',`#include <map_fragment>
      float lettering=0.;
      vec3 p=garment.xyz;
      float x=p.x*bodyStyle.z, y=p.y, z=p.z;
      float l=dot(diffuseColor.rgb,vec3(.299,.587,.114));
      float shade=clamp(l*1.13,.37,1.16);
      float dark=clamp(.49+l*6.,.44,1.14);
      // Collar height follows the clavicles and rises around the nape.
      float neckline=mix(.525,.509,buildType)+.047*smoothstep(.0,.097,abs(x))+.032*(1.-smoothstep(-.07,.041,z));
      float collar=y-min(.577,neckline);
      if(garment.w>.48){
        if((l<.18&&y<.32)||y<.18){
          float stretch=.88+.10*smoothstep(.09,.28,y)+.016*sin(234.*y+z*90.)+.03*sin(126.*y-x*32.)*(1.-smoothstep(.03,.11,abs(y-.205)));
          diffuseColor.rgb=sleeveTint*dark*stretch;
        }
        else {
          // Project the two sleeve panels in bind space. Their atlas region
          // starts below y=512 on the 1024 x 768 shirt texture.
          float along=(abs(x)-mix(.198,.176,buildType))*.54+(.41-y)*.84;
          float outside=abs(x)*.84+y*.54;
          float mask=smoothstep(mix(.364,.34,buildType),mix(.402,.379,buildType),outside);
          vec2 sleeveUV=vec2((x<0.?.25:.75)+clamp((x<0.?z:-z)*1.66,-.24,.24),(.245-along)*1.24);
          vec3 sleeve=texture2D(shirtArt,clamp(sleeveUV,vec2(.01,.002),vec2(.99,.330))).rgb;
          float cuff=smoothstep(.182,.185,along)*(1.-smoothstep(.190,.193,along));
          diffuseColor.rgb=mix(mix(jerseyTint,sleeve,mask),teamTrim,cuff)*clamp(shade,.55,1.02);
        }
      }else if(collar>0.){
        float face=clamp(l/mix(.30,.44,buildType),.055,1.8);
        float side=abs(x);
        // Keep the hue variation of the lips, brows and eyes. Tint only
        // the skin, without darkening the whites of the eyes.
        vec3 source=diffuseColor.rgb;
        vec3 tone=source/max(.023,l);
        float features=smoothstep(.02,.086,z)*(1.-smoothstep(.06,.099,side));
        float value=mix(clamp(face,.74,1.13),face,features*smoothstep(.57,.603,y));
        vec3 complexion=skinTint*value*mix(vec3(1.),clamp(tone/vec3(1.53,.82,.52),.66,1.39),.26*features);
        if(y<.59)complexion=mix(skinTint*(.83+.12*smoothstep(.51,.58,y)),complexion,smoothstep(.554,.590,y));
        float eyeY=mix(.708,.699,buildType);
        float lip=mix(.649,.634,buildType);
        float front=smoothstep(.044,.078,z);
        vec2 socket=vec2(side-.031,y-eyeY);
        float eye=(1.-smoothstep(.80,1.25,length(socket/vec2(.016,.0063))))*front;
        vec2 pupil=socket-vec2(sign(x)*eyeAim.x*.0038,eyeAim.y*.00165)*(1.-expression.x);
        float pigment=1.-smoothstep(.0037,.006,length(pupil));
        vec3 eyeDetail=mix(source,iris*(.34+2.7*l),pigment*.48*smoothstep(.005,.024,l));
        eyeDetail*=1.-.54*(1.-smoothstep(.0017,.0029,length(pupil)));
        eyeDetail*=.84+.16*smoothstep(-.005,.001,-socket.y);
        eyeDetail+=vec3(.18)*(1.-smoothstep(.0003,.00095,length(pupil-vec2(-.0012,.0016))));
        float lash=1.-smoothstep(.0005,.0018,abs(socket.y+.0018-8.*socket.x*socket.x));
        eyeDetail=mix(eyeDetail,skinTint*(.83-.61*lash),expression.x);
        complexion=mix(complexion,eyeDetail,eye*.95);
        float warmth=front*(1.-smoothstep(.003,.017,abs(y-lip)))*(1.-smoothstep(.016,.03,side));
        complexion*=mix(vec3(1.),vec3(1.06,.84,.86),warmth);
        float cheekX=(side-.036)/.018;
        float grease=1.-smoothstep(.003,.005,abs(y-eyeY+.017-.002*cheekX*cheekX)+.0017*abs(cheekX));
        complexion*=1.-.82*grease*faceStyle.z*front*(1.-smoothstep(.85,1.04,abs(cheekX)));
        float grain=sin(2041.*x+25.*sin(y*673.))*cos(y*1241.+z*582.);
        grain*=1.-smoothstep(.0004,.002,fwidth(y));
        float edge=lip-.014+.042*smoothstep(.015,.075,side)+.0015*grain;
        float beard=(1.-smoothstep(edge-.005,edge+.005,y))*smoothstep(lip-.057,lip-.041,y);
        float goatee=1.-smoothstep(.024,.033,side);
        if(faceStyle.x>.7&&faceStyle.x<.9)beard*=goatee;
        float upper=abs(y-lip-.011+.008*pow(min(1.,side/.028),2.)+.001*grain);
        float mustache=goatee*(1.-smoothstep(.002,.005,upper))*smoothstep(.0,.006,side+.003);
        float hairMask=max(faceStyle.x*beard,faceStyle.y*mustache)*smoothstep(.013,.058,z);
        hairMask*=clamp(.75+.22*grain+.16*(1.-value),.45,.98);
        float hairline=mix(.655,.743,smoothstep(-.074,.092,z))-.005*smoothstep(.035,.083,side);
        float crown=smoothstep(hairline-.003,hairline+.003,y);
        if(z<-.026&&l<.08)hairMask=1.;
        if(y>.72){
          complexion=mix(complexion,skinTint*.94,smoothstep(.719,.743,y));
          hairMask*=1.-smoothstep(.72,.744,y);
        }
        hairMask=max(hairMask,crown*(1.-shaved));
        dark=mix(dark,.76+.075*sin(1120.*x+43.*z)*cos(y*827.),crown);
        diffuseColor.rgb=mix(complexion,hairTint*dark*mix(.68,1.,crown),hairMask);
      }else if(collar>-.027){
        float rib=.90+.047*cos(1080.*x+z*767.);
        vec3 border=mix(sockTint,teamTrim,smoothstep(-.021,-.019,collar));
        diffuseColor.rgb=mix(jerseyTint,border,smoothstep(-.027,-.024,collar))*rib;
      }else if(y>.078){
        bool front=z>0.;
        // Curve the lettering along the back instead of stretching the
        // outer letters as the jersey wraps around the ribcage.
        float lateral=clamp(x/mix(.415,.361,buildType),-.49,.49);
        float u=front?lateral:asin(lateral*1.86)/1.86;
        vec2 uv=vec2(front?.25+u*.49:.75-u*.49,1.-clamp((.525-y)/.447,0.,.996)*.666667);
        vec3 print=texture2D(shirtArt,uv).rgb;
        float panel=smoothstep(.018,.068,abs(z));
        lettering=smoothstep(.09,.28,length(print-jerseyTint))*panel;
        float shoulder=smoothstep(.402,.494,y);
        float wrinkle=sin(101.*y+10.*sin(16.*x+z*8.));
        float fabric=mix(shade,clamp(shade,.79,1.),shoulder);
        float tuck=(1.-smoothstep(.092,.20,y))*(.05*wrinkle-.042)+.021*sin(76.*y+19.*x*sign(z))*(1.-smoothstep(.17,.35,y));
        diffuseColor.rgb=mix(jerseyTint,print,panel*(1.-shoulder))*fabric*(1.+tuck);
      }else if(y>.018&&l<.2)diffuseColor.rgb=beltTint*dark;
      else if(y>-.51){
        float pipe=(1.-smoothstep(.0016,.0035,abs(z+.016)))*smoothstep(.13,.18,abs(x));
        diffuseColor.rgb=mix(trouserTint,teamTrim,pipe*.88)*clamp(shade,.54,1.04);
      }
      else if(y>-.845)diffuseColor.rgb=(abs(y+.568)<.014||abs(y+.612)<.009?teamTrim:sockTint)*dark;
      else if(y<-.851){
        float outsole=1.-smoothstep(-.973,-.96,y);
        float lace=smoothstep(.76,.94,l)*smoothstep(.028,.079,z);
        diffuseColor.rgb=mix(mix(sockTint,jerseyTint,lace),vec3(.82),outsole)*clamp(shade,.4,1.);
        float scuff=outsole*(.5+.5*sin(318.*x+7.*cos(126.*z)))*clamp(wearMarks.z,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.177,.091),.42*scuff);
      }
      if(y>-.56&&y<.46&&garment.w<.48&&wearMarks.z>0.){
        float streak=.011*sin(93.*x)+.007*cos(370.*z);
        float dirt=max(wearMarks.x*(1.-smoothstep(.05,.25,abs(y+.25+streak))),
          wearMarks.y*smoothstep(.01,.07,z)*(1.-smoothstep(.02,.18,abs(y-.24+streak))));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.10,.041),dirt*wearMarks.z*(.57+.17*sin(259.*x+442.*y)));
      }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(garment.y>.54)roughnessFactor=.74-.12*expression.z*smoothstep(.03,.09,garment.z);
        if(garment.y>.078&&garment.y<.49&&garment.w<.48){
          float weave=.5+.5*cos(garment.x*1260.)*cos(garment.y*990.);
          float attenuation=1.-smoothstep(.0008,.003,fwidth(garment.y));
          float damp=smoothstep(.33,.46,garment.y)*(1.-smoothstep(.046,.14,abs(garment.x)))*clamp(wearMarks.z,0.,1.);
          roughnessFactor=mix(.84+.07*weave*attenuation,.96,wool)-.08*damp;
          roughnessFactor=mix(roughnessFactor,mix(.45,.69,wool),lettering);
        }`)
  }
  return mat
}
